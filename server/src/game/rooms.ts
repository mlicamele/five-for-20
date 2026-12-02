import type { GameState } from './type.ts';
import {
    changeCategory,
    createGame,
    choose,
    closeAward,
    closeChoice,
    closeLot,
    joinGame,
    placeBid,
    rejoinGame,
    startGame,
} from './engine.ts';
import {
    CATEGORIES,
    getPlayerIdsByCategory,
} from '../services/playerService.ts';
import { createId } from '@paralleldrive/cuid2';
import { predictWinProbability, simulateGame } from '../ml/matchupModel.ts';
import { saveGame } from '../services/gameService.ts';

type Room = {
    state: GameState;
    timer: ReturnType<typeof setTimeout> | null;
};

// Map of live games, room code it key, Room object is value
const rooms = new Map<string, Room>();

// Alphanumeric characters for room codes
const CODE_CHARACTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function newRoomCode(): string {
    let code = '';
    for (let i = 0; i < 4; i++) {
        const index = Math.floor(Math.random() * CODE_CHARACTERS.length);
        code += CODE_CHARACTERS[index];
    }
    while (rooms.has(code)) {
        code = '';
        for (let i = 0; i < 4; i++) {
            const index = Math.floor(Math.random() * CODE_CHARACTERS.length);
            code += CODE_CHARACTERS[index];
        }
    }
    return code;
}

export async function createRoom(
    category: string,
    host: string,
): Promise<GameState> {
    const playerIds = await getPlayerIdsByCategory(category);
    if (playerIds.length < 10) {
        throw new Error('Not enough players in this category');
    }

    const code = newRoomCode();
    const state = createGame(code, category, host, playerIds);
    rooms.set(code, { state, timer: null });
    return state;
}

export function getRoom(code: string): GameState | null {
    return rooms.get(code)?.state ?? null;
}

// Socket layer registers how to send state to players
let broadcast: (state: GameState) => void = () => {};

export function onRoomUpdate(listener: (state: GameState) => void): void {
    broadcast = listener;
}

// Cancels old timer and schedules closeLot for new deadline
function resetTimer(code: string): void {
    const room = rooms.get(code);
    if (!room) {
        return;
    }
    if (room.timer) {
        clearTimeout(room.timer);
        room.timer = null;
    }
    const action =
        room.state.phase === 'bidding'
            ? closeLot
            : room.state.phase === 'choosing'
              ? closeChoice
              : room.state.phase === 'awarding'
                ? closeAward
                : null;
    if (action && room.state.deadline !== null) {
        const delay = Math.max(0, room.state.deadline - Date.now());
        room.timer = setTimeout(() => {
            try {
                updateRoom(code, action);
            } catch {
                // Room changed or closed before the timer fired
            }
        }, delay);
    }
}

// Every change to a game must be done by this function
function updateRoom(
    code: string,
    action: (state: GameState, now: number) => GameState,
): GameState {
    const room = rooms.get(code);
    if (!room) {
        throw new Error('Room not found');
    }

    room.state = action(room.state, Date.now());
    resetTimer(code);
    broadcast(room.state);
    if (room.state.phase === 'finished' && !room.state.result) {
        void finishGame(code);
    }
    return room.state;
}

export function joinRoom(code: string, username: string): GameState {
    return updateRoom(code, (state) => joinGame(state, username));
}

export function startInRoom(code: string, username: string): GameState {
    return updateRoom(code, (state, now) => startGame(state, username, now));
}

export async function changeCategoryInRoom(
    code: string,
    username: string,
    category: string,
): Promise<GameState> {
    if (!CATEGORIES.includes(category)) {
        throw new Error('Invalid category');
    }
    const freshIds = await getPlayerIdsByCategory(category);
    if (freshIds.length < 10) {
        throw new Error('Not enough players in this category');
    }
    return updateRoom(code, (state) =>
        changeCategory(state, username, category, freshIds),
    );
}

export async function rejoinInRoom(
    code: string,
    username: string,
): Promise<GameState> {
    const room = rooms.get(code);
    if (!room) {
        throw new Error('This room no longer exists. It may have expired.');
    }
    const freshIds = await getPlayerIdsByCategory(room.state.category);
    if (freshIds.length < 10) {
        throw new Error('Not enough players in this category');
    }
    return updateRoom(code, (state) => rejoinGame(state, username, freshIds));
}

export function bidInRoom(
    code: string,
    username: string,
    amount: number,
): GameState {
    return updateRoom(code, (state, now) =>
        placeBid(state, username, amount, now),
    );
}

export function chooseInRoom(
    code: string,
    username: string,
    keep: boolean,
): GameState {
    return updateRoom(code, (state, now) => choose(state, username, keep, now));
}

// Maintain finished rooms for a while so players can see the result
const FINISHED_ROOM_MS = 10 * 60 * 1000;

async function finishGame(code: string): Promise<void> {
    const room = rooms.get(code);
    if (!room) {
        return;
    }
    const [seatA, seatB] = room.state.seats;
    if (!seatA || !seatB) {
        return;
    }

    try {
        const [pAWins] = await Promise.all([
            predictWinProbability(seatA.team, seatB.team),
            new Promise<void>((resolve) => setTimeout(resolve, 1000)),
        ]);
        const game = simulateGame(pAWins);
        const gameId = createId();

        await saveGame({
            id: gameId,
            category: room.state.category,
            createdAt: new Date().toISOString(),
            playerA: seatA.username,
            playerB: seatB.username,
            teamA: seatA.team,
            teamB: seatB.team,
            moneyLeftA: seatA.budget,
            moneyLeftB: seatB.budget,
            pAWins,
            winner: game.winner,
            scoreA: game.final.a,
            scoreB: game.final.b,
            quarters: game.quarters,
        });

        room.state = { ...room.state, result: { gameId, game } };
        broadcast(room.state);
    } catch (err) {
        console.error(err);
    }

    setTimeout(() => {
        const current = rooms.get(code);
        if (current?.state.phase === 'finished') {
            rooms.delete(code);
        }
    }, FINISHED_ROOM_MS);
}

export function closeRoom(code: string): void {
    const room = rooms.get(code);
    if (room?.timer) {
        clearTimeout(room.timer);
    }
    rooms.delete(code);
}
