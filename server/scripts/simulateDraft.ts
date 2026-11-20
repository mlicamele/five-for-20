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

const cookieA = await login('testplayer1');
const cookieB = await login('testplayer2');
console.log('Logged in both players');

const socketA = await connect(cookieA);
const socketB = await connect(cookieB);
console.log('Both players connected');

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

// Player B joins
const started = nextState(socketA);
socketB.emit('room:join', { code: created.code });
const game = await started;
console.log(`Game started, phase: ${game.phase}, first player up: ${game.current}`);

process.exit(0);