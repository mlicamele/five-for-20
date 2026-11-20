import redisClient from '../config/redis.ts';

export type Player = {
    id: string;
    category: string;
    name: string;
    role: 'guard' | 'wing' | 'big';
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

export const CATEGORIES = ['nba', 'pokemon', 'movies_tv', 'all'];

export async function getPlayer(playerId: string): Promise<Player | null> {
    const playerKey = `player:${playerId}`;

    const {
        id,
        category,
        name,
        role,
        franchise,
        color,
        speed,
        rebounding,
        playmaking,
        finishing,
        shooting,
        defense,
        overall,
        description,
        basketball_traits,
    } = await redisClient.hGetAll(playerKey);
    if (
        !id ||
        !category ||
        !name ||
        !role ||
        !franchise ||
        !color ||
        !speed ||
        !rebounding ||
        !playmaking ||
        !finishing ||
        !shooting ||
        !defense ||
        !overall ||
        !description ||
        !basketball_traits
    ) {
        return null;
    }

    const player = {
        id,
        category,
        name,
        role: role as Player['role'],
        franchise,
        color,
        stats: {
            speed: Number(speed),
            rebounding: Number(rebounding),
            playmaking: Number(playmaking),
            finishing: Number(finishing),
            shooting: Number(shooting),
            defense: Number(defense),
        },
        overall: Number(overall),
        description,
        basketball_traits,
    };
    return player;
}

export async function getPlayersByCategory(
    category: string,
): Promise<Player[]> {
    const categoryKey = `category:${category}`;

    const playerIds = await redisClient.lRange(categoryKey, 0, -1);
    const players: Player[] = [];
    for (const pid of playerIds) {
        const player = await getPlayer(pid);
        if (!player) {
            continue;
        }
        players.push(player);
    }
    return players;
}

export async function getPlayerIdsByCategory(
    category: string,
): Promise<string[]> {
    const categoryKey = `category:${category}`;
    return await redisClient.lRange(categoryKey, 0, -1);
}
