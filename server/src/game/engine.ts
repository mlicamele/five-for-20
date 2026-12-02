import type { GameState, Seat } from './type.ts';

export const STARTING_BUDGET = 20;
export const TEAM_SIZE = 5;
export const POOL_SIZE = TEAM_SIZE * 2;

// How long players have to bid, in ms (making them env vars lets the test script speed things up)
export const FIRST_BID_MS = Number(process.env.FIRST_BID_MS) || 10000;
export const BID_MS = Number(process.env.BID_MS) || 6000;
export const CHOOSE_MS = Number(process.env.CHOOSE_MS) || 10000;
export const AWARD_MS = Number(process.env.AWARD_MS) || 1500;

function shuffle(ids: string[]): string[] {
    return ids
        .map((id) => ({ id, key: Math.random() }))
        .sort((a, b) => a.key - b.key)
        .map((item) => item.id);
}

function newSeat(username: string): Seat {
    return { username, budget: STARTING_BUDGET, team: [] };
}

export function createGame(
    code: string,
    category: string,
    host: string,
    playerIds: string[],
): GameState {
    return {
        code,
        category,
        phase: 'waiting',
        seats: [newSeat(host)],
        queue: shuffle(playerIds).slice(0, POOL_SIZE),
        current: null,
        highBid: null,
        deadline: null,
        skippedInARow: 0,
        chooser: null,
        result: null,
        rejoinRequested: null,
    };
}

export function revealNext(state: GameState, now: number): GameState {
    const [next, ...rest] = state.queue;
    if (!next) {
        throw new Error('No players left in the queue');
    }
    return {
        ...state,
        phase: 'bidding',
        current: next,
        queue: rest,
        highBid: null,
        deadline: now + FIRST_BID_MS,
        chooser: null,
    };
}

export function joinGame(state: GameState, username: string): GameState {
    if (state.phase !== 'waiting') {
        throw new Error('This game has already started');
    }
    if (state.seats.length >= 2) {
        throw new Error('This game is full');
    }
    if (state.seats.some((seat) => seat.username === username)) {
        throw new Error('You are already in this game');
    }
    return { ...state, seats: [...state.seats, newSeat(username)] };
}

export function startGame(
    state: GameState,
    username: string,
    now: number,
): GameState {
    if (state.phase !== 'waiting') {
        throw new Error('This game has already started');
    }
    const [host] = state.seats;
    if (!host || state.seats.length < 2) {
        throw new Error('Need two players to start');
    }
    if (host.username !== username) {
        throw new Error('Only the host can start');
    }
    return revealNext(state, now);
}

export function changeCategory(
    state: GameState,
    username: string,
    category: string,
    freshPlayerIds: string[],
): GameState {
    if (state.phase !== 'waiting') {
        throw new Error('Can only change category while waiting');
    }
    const [host] = state.seats;
    if (!host || host.username !== username) {
        throw new Error('Only the host can change category');
    }
    return {
        ...state,
        category,
        queue: shuffle(freshPlayerIds).slice(0, POOL_SIZE),
    };
}

// First rejoin marks the requester; second rejoin from the opponent resets the room
export function rejoinGame(
    state: GameState,
    username: string,
    freshPlayerIds: string[],
): GameState {
    if (!state.result) {
        throw new Error('No finished game to rejoin');
    }
    if (!state.seats.some((seat) => seat.username === username)) {
        throw new Error('You were not in this game');
    }
    if (state.rejoinRequested === username) {
        throw new Error('You already requested a rejoin');
    }
    if (state.rejoinRequested && state.rejoinRequested !== username) {
        return {
            ...state,
            phase: 'waiting',
            seats: state.seats.map((seat) => ({
                username: seat.username,
                budget: STARTING_BUDGET,
                team: [],
            })),
            queue: shuffle(freshPlayerIds).slice(0, POOL_SIZE),
            current: null,
            highBid: null,
            deadline: null,
            skippedInARow: 0,
            chooser: null,
            result: null,
            rejoinRequested: null,
        };
    }
    return { ...state, rejoinRequested: username };
}

function findSeat(state: GameState, username: string): Seat | undefined {
    return state.seats.find((seat) => seat.username === username);
}

export function placeBid(
    state: GameState,
    username: string,
    amount: number,
    now: number,
): GameState {
    if (state.phase !== 'bidding') {
        throw new Error('There is no player up for bid');
    }
    const seat = findSeat(state, username);
    if (!seat) {
        throw new Error('You are not in this game');
    }
    if (state.deadline !== null && now >= state.deadline) {
        throw new Error('Bidding on this player has closed');
    }
    if (!Number.isInteger(amount) || amount < 1) {
        throw new Error('Bids must be whole dollars, at least $1');
    }
    if (state.highBid && amount <= state.highBid.amount) {
        throw new Error(`Bid must be more than $${state.highBid.amount}`);
    }
    if (amount > seat.budget) {
        throw new Error(`You only have $${seat.budget} left`);
    }
    if (seat.team.length >= TEAM_SIZE) {
        throw new Error('Your team is already full');
    }
    if (state.highBid?.username === username) {
        throw new Error('You already have the high bid');
    }

    return {
        ...state,
        highBid: { username, amount },
        deadline: now + BID_MS,
    };
}

function isFull(seat: Seat): boolean {
    return seat.team.length >= TEAM_SIZE;
}

// Adds a player to someone's team and charges them the price they bid
function giveTo(
    state: GameState,
    username: string,
    playerId: string,
    price: number,
): GameState {
    return {
        ...state,
        seats: state.seats.map((seat) =>
            seat.username === username
                ? {
                      ...seat,
                      team: [...seat.team, playerId],
                      budget: seat.budget - price,
                  }
                : seat,
        ),
    };
}

// Removes next player from the queue
function takeNext(state: GameState): { playerId: string; state: GameState } {
    const [next, ...rest] = state.queue;
    if (!next) {
        throw new Error('No players left in the queue');
    }
    return { playerId: next, state: { ...state, queue: rest } };
}

function finish(state: GameState): GameState {
    return {
        ...state,
        phase: 'finished',
        current: null,
        highBid: null,
        deadline: null,
        chooser: null,
    };
}

// Decides what happens after a player is assigned/skipped
function advance(state: GameState, now: number): GameState {
    const [first, second] = state.seats;
    if (!first || !second) {
        throw new Error('The game needs two players');
    }

    // Both teams full -> game over
    if (isFull(first) && isFull(second)) {
        return finish(state);
    }

    // One team full -> other gets the next player for free, paced by the award timer
    if (isFull(first) || isFull(second)) {
        const open = isFull(first) ? second : first;
        const taken = takeNext(state);
        return {
            ...taken.state,
            phase: 'awarding',
            current: taken.playerId,
            chooser: open.username,
            highBid: null,
            deadline: now + AWARD_MS,
        };
    }

    // One out of money -> other keeps or gives each player
    if (first.budget === 0 || second.budget === 0) {
        const chooser = first.budget === 0 ? second : first;
        const taken = takeNext(state);
        return {
            ...taken.state,
            phase: 'choosing',
            current: taken.playerId,
            chooser: chooser.username,
            highBid: null,
            deadline: now + CHOOSE_MS,
        };
    }

    const fewer =
        first.team.length === second.team.length
            ? Math.random() < 0.5
                ? first
                : second
            : first.team.length < second.team.length
              ? first
              : second;

    // Nobody has bid for a full lap -> award next player to seat with fewer players
    if (state.skippedInARow > 0 && state.skippedInARow >= state.queue.length) {
        const taken = takeNext(state);
        return {
            ...taken.state,
            phase: 'awarding',
            current: taken.playerId,
            chooser: fewer.username,
            highBid: null,
            deadline: now + AWARD_MS,
            skippedInARow: 0,
        };
    }

    // Normal -> auction next player
    return revealNext(state, now);
}

// Bidding timer runs out
export function closeLot(state: GameState, now: number): GameState {
    if (state.phase !== 'bidding' || !state.current) {
        throw new Error('There is no player up for bidding');
    }

    if (state.highBid) {
        const sold = giveTo(
            state,
            state.highBid.username,
            state.current,
            state.highBid.amount,
        );
        return advance(
            { ...sold, current: null, highBid: null, skippedInARow: 0 },
            now,
        );
    }

    // Nobody bid -> send player to back of the line
    return advance(
        {
            ...state,
            queue: [...state.queue, state.current],
            current: null,
            skippedInARow: state.skippedInARow + 1,
        },
        now,
    );
}

// Award timer runs out -> give current player to receiver, continue or finish
export function closeAward(state: GameState, now: number): GameState {
    if (state.phase !== 'awarding' || !state.current || !state.chooser) {
        throw new Error('There is no player to award');
    }
    const given = giveTo(state, state.chooser, state.current, 0);
    return advance({ ...given, current: null, chooser: null }, now);
}

// Choose timer runs out -> award randomly
export function closeChoice(state: GameState, now: number): GameState {
    if (state.phase !== 'choosing' || !state.chooser) {
        throw new Error('There is no choice to close');
    }
    return choose(state, state.chooser, Math.random() < 0.5, now);
}

// Chooser keeps or gives the current player
export function choose(
    state: GameState,
    username: string,
    keep: boolean,
    now: number,
): GameState {
    if (state.phase !== 'choosing' || !state.current) {
        throw new Error('There is no player to choose');
    }
    if (username !== state.chooser) {
        throw new Error('It is not your turn to choose');
    }

    const other = state.seats.find((seat) => seat.username !== username);
    if (!other) {
        throw new Error('The game needs two players');
    }

    const receiver = keep ? username : other.username;
    const given = giveTo(state, receiver, state.current, 0);
    return advance({ ...given, current: null, chooser: null }, now);
}
