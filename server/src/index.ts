import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import authRoutes from './routes/authRoutes.ts';
import profileRoutes from './routes/profileRoutes.ts';
import cookieParser from 'cookie-parser';
import playerRoutes from './routes/playerRoutes.ts';
import gameRoutes from './routes/gameRoutes.ts';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { setupSocket } from './socket/index.ts';
import { loadMatchupModel } from './ml/matchupModel.ts';
// import redisClient from "./config/redis.ts";
dotenv.config();

for (const name of ['REDIS_URL', 'JWT_TOKEN_SECRET', 'CLIENT_ORIGIN']) {
    if (!process.env[name]) throw new Error(`Missing ${name} in .env`);
}

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN, credentials: true }));
app.use(express.json());
app.use(cookieParser());

const PORT = process.env.PORT || 3000;

app.use(authRoutes);
app.use(profileRoutes);
app.use(playerRoutes);
app.use(gameRoutes);

await loadMatchupModel();
// eslint-disable-next-line no-console
console.log('Matchup model loaded');

const server = createServer(app);

const io = new Server(server, {
    cors: { origin: process.env.CLIENT_ORIGIN, credentials: true },
});
setupSocket(io);

server.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Server running on http://localhost:${PORT}`);
});
