import { io, type Socket } from 'socket.io-client';
import type { GameState } from '../src/game/type.ts';

// Starts its own server on port 3001 with short timers
process.env.PORT = '3001';
process.env.FIRST_BID_MS = '1500';
process.env.BID_MS = '1000';

await import('../src/index.ts');

const API = `http://localhost:${process.env.PORT}`;
const PASSWORD = 'testpass123';

// Registers users (if needed), logs in, and returns token cookie
async function login(username: string): Promise<string> {
    const headers = { 'Content-Type': 'application/json' };

    // 409 if user already exists (fine)
    await fetch(`${API}/register`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
            username,
            password: PASSWORD,
            email: `${username}@test.com`,
        }),
    });

    const res = await fetch(`${API}/login`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ username, password: PASSWORD }),
    });
    if (!res.ok) {
        throw new Error(`Login failed for ${username}: ${res.status}`);
    }

    const tokenCookie = res.headers
        .getSetCookie()
        .find((cookie) => cookie.startsWith('token='));
    if (!tokenCookie) {
        throw new Error(`No token cookie for ${username}`);
    }
    return tokenCookie.split(';')[0] as string;
}

// Connects a player, sending login cookie like browser
function connect(cookie: string): Promise<Socket> {
    return new Promise((resolve, reject) => {
        const socket = io(API, { extraHeaders: { cookie } });
        socket.on('connect', () => resolve(socket));
        socket.on('connect_error', reject);
    });
}

// Waits for the next game state sent to this socket
function nextState(socket: Socket): Promise<GameState> {
    return new Promise((resolve) => {
        socket.once('room:state', resolve);
    });
}

type Bot = { name: string; socket: Socket };

function randomInt(min: number, max: number): number {
    return min + Math.floor(Math.random() * (max - min + 1));
}

function play(bot: Bot, state: GameState): void {
    const seat = state.seats.find((s) => s.username === bot.name);
    if (!seat) {
        return;
    }

    if (state.phase === 'choosing' && state.chooser === bot.name) {
        bot.socket.emit('choose', { keep: Math.random() < 0.5 });
        return;
    }

    if (state.phase !== 'bidding') {
        return;
    }
    if (seat.team.length >= 5 || state.highBid?.username === bot.name) {
        return;
    }
    if (Math.random() < 0.3) {
        return;
    }

    const high = state.highBid?.amount ?? 0;
    const amount = Math.min(high + randomInt(1, 3), seat.budget);
    if (amount <= high) {
        return;
    }

    bot.socket.emit('bid', { amount });
}

// Full Draft

const cookieA = await login('testplayer1');
const cookieB = await login('testplayer2');
console.log('Logged in both players');

const socketA = await connect(cookieA);
const socketB = await connect(cookieB);
console.log('Both players connected');

const bots: Bot[] = [
    { name: 'testplayer1', socket: socketA },
    { name: 'testplayer2', socket: socketB },
];

for (const bot of bots) {
    bot.socket.on('room:state', (state: GameState) => {
        setTimeout(() => play(bot, state), randomInt(50, 300));
    });
}

socketA.on('room:state', (state: GameState) => {
    if (state.highBid) {
        console.log(
            `\t${state.current}: ${state.highBid.username} bids $${state.highBid.amount}`,
        );
    }
});

socketA.on('room:state', async (state: GameState) => {
    if (!state.result) {
        return;
    }

    const { gameId, game } = state.result;
    console.log('\nGame over');

    state.seats.forEach((seat, i) => {
        const side = i === 0 ? 'A' : 'B';
        console.log(
            `${side} ${seat.username} ($${seat.budget} left): ${seat.team.join(', ')}`,
        );
    });

    console.log(`P(A wins): ${game.pAWins.toFixed(3)}`);
    game.quarters.forEach((quarter, i) => {
        console.log(`\tQ${i + 1}: ${quarter.a} - ${quarter.b}`);
    });
    console.log(
        `Final: ${game.final.a} - ${game.final.b}, winner: ${game.winner}`,
    );

    const res = await fetch(`${API}/games`, { headers: { cookie: cookieA } });
    const games = (await res.json()) as { id: string }[];
    console.log(
        `GET /games: ${res.status}, ${games.length} saved, newest is this game: ${games[0]?.id === gameId}`,
    );

    process.exit(0);
});

socketA.on('room:error', (e: { message: string }) =>
    console.log(`\ttestplayer1: ${e.message}`),
);
socketB.on('room:error', (e: { message: string }) =>
    console.log(`\ttestplayer2: ${e.message}`),
);

// Player A creates room
socketA.emit('room:create', { category: 'nba' });
const created = await nextState(socketA);
console.log(`Room ${created.code} created, phase: ${created.phase}`);

// Player B joins (both players now seated, phase still 'waiting')
const joined = nextState(socketA);
socketB.emit('room:join', { code: created.code });
await joined;

// Host A starts the game
const started = nextState(socketA);
socketA.emit('room:start');
const game = await started;
console.log(
    `Game started, phase: ${game.phase}, first player up: ${game.current}`,
);

setTimeout(() => {
    console.log('Timed out waiting for the game to finish');
    process.exit(1);
}, 180000);
