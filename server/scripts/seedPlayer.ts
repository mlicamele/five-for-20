import { readFileSync } from 'node:fs';
import redisClient from '../src/config/redis.ts';

type SeedPlayer = {
    id: string;
    category: string;
    name: string;
    role: string;
    franchise: string;
    color: string;
    stats: {
        speed: number;
        rebounding: number;
        playmaking: number;
        finishing: number;
        shooting: number;
        defense: number;
    };
    overall: number;
    description: string;
    basketball_traits: string;
};

const players: SeedPlayer[] = JSON.parse(
    readFileSync(new URL('../src/data/players.json', import.meta.url), 'utf-8'),
);

const oldKeys = [
    ...(await redisClient.keys('player:*')),
    ...(await redisClient.keys('category:*')),
];
if (oldKeys.length > 0) {
    await redisClient.del(oldKeys);
}

for (const player of players) {
    const playerKey = `player:${player.id}`;
    const categoryKey = `category:${player.category}`;

    const { stats, ...info } = player;
    await redisClient.hSet(playerKey, { ...info, ...stats });

    await redisClient.rPush(categoryKey, player.id);
    await redisClient.rPush('category:all', player.id);
}

console.log(`Seeded ${players.length} players`);
await redisClient.close();