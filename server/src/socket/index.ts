import type { Server, Socket } from 'socket.io';
import { parseCookie } from 'cookie';
import { verifyToken } from '../util/auth.ts';
import { CATEGORIES } from '../services/playerService.ts';
import {
    bidInRoom,
    changeCategoryInRoom,
    chooseInRoom,
    closeRoom,
    createRoom,
    getRoom,
    joinRoom,
    onRoomUpdate,
    rejoinInRoom,
    startInRoom,
} from '../game/rooms.ts';

function getUsername(socket: Socket): string {
    return socket.data.username as string;
}

function getRoomCode(socket: Socket): string {
    const code = socket.data.code as string | undefined;
    if (!code) {
        throw new Error('You are not in a room');
    }
    return code;
}

function sendError(socket: Socket, err: unknown): void {
    const message = err instanceof Error ? err.message : 'Something went wrong';
    socket.emit('room:error', { message });
}

export function setupSocket(io: Server): void {
    // Runs once per connection, where only logged-in players can connect
    io.use((socket, next) => {
        const cookies = parseCookie(socket.handshake.headers.cookie ?? '');
        const user = cookies.token ? verifyToken(cookies.token) : null;
        if (!user) {
            next(new Error('Unauthorized'));
            return;
        }
        socket.data.username = user.username;
        next();
    });

    // Send every game change to both players in that room
    onRoomUpdate((state) => {
        io.to(state.code).emit('room:state', state);
    });

    io.on('connection', (socket) => {
        socket.on('room:create', async (data: { category?: string }) => {
            try {
                if (socket.data.code) {
                    throw new Error('You are already in a room');
                }
                const category = data?.category ?? 'all';
                if (!CATEGORIES.includes(category)) {
                    throw new Error('Invalid category');
                }
                const state = await createRoom(category, getUsername(socket));
                socket.data.code = state.code;
                await socket.join(state.code);
                socket.emit('room:state', state);
            } catch (err) {
                sendError(socket, err);
            }
        });

        socket.on('room:join', async (data: { code?: string }) => {
            try {
                if (socket.data.code) {
                    throw new Error('You are already in a room');
                }
                const code = (data?.code ?? '').toUpperCase();
                if (!getRoom(code)) {
                    throw new Error(
                        'This room does not exist. It may have ended or expired.',
                    );
                }
                socket.data.code = code;
                await socket.join(code);
                joinRoom(code, getUsername(socket));
            } catch (err) {
                socket.data.code = undefined;
                sendError(socket, err);
            }
        });

        socket.on('room:start', () => {
            try {
                startInRoom(getRoomCode(socket), getUsername(socket));
            } catch (err) {
                sendError(socket, err);
            }
        });

        socket.on('room:rejoin', async () => {
            try {
                await rejoinInRoom(getRoomCode(socket), getUsername(socket));
            } catch (err) {
                sendError(socket, err);
            }
        });

        socket.on(
            'room:changeCategory',
            async (data: { category?: unknown }) => {
                try {
                    if (typeof data?.category !== 'string') {
                        throw new Error('Category must be a string');
                    }
                    await changeCategoryInRoom(
                        getRoomCode(socket),
                        getUsername(socket),
                        data.category,
                    );
                } catch (err) {
                    sendError(socket, err);
                }
            },
        );

        socket.on('bid', (data: { amount?: unknown }) => {
            try {
                if (typeof data?.amount !== 'number') {
                    throw new Error('Bid amount must be a number');
                }
                bidInRoom(
                    getRoomCode(socket),
                    getUsername(socket),
                    data.amount,
                );
            } catch (err) {
                sendError(socket, err);
            }
        });

        socket.on('choose', (data: { keep?: unknown }) => {
            try {
                if (typeof data?.keep !== 'boolean') {
                    throw new Error('Choice must be keep or give');
                }
                chooseInRoom(
                    getRoomCode(socket),
                    getUsername(socket),
                    data.keep,
                );
            } catch (err) {
                sendError(socket, err);
            }
        });

        socket.on('disconnect', () => {
            const code = socket.data.code as string | undefined;
            const state = code ? getRoom(code) : null;
            if (!code || !state || state.phase === 'finished') {
                return;
            }
            closeRoom(code);
            io.to(code).emit('room:error', {
                message: 'Your opponent left, so the game was ended',
            });
        });
    });
}
