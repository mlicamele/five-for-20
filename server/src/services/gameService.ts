import redisClient from '../config/redis.ts';
import type { GameResult } from '../ml/matchupModel.ts';

export type SavedGame = {
    id: string;
    category: string;
    createdAt: string;
    playerA: string;
    playerB: string;
    teamA: string[];
    teamB: string[];
    moneyLeftA: number;
    moneyLeftB: number;
    pAWins: number;
    winner: GameResult['winner'];
    scoreA: number;
    scoreB: number;
    quarters: GameResult['quarters'];
};

export async function saveGame(game: SavedGame): Promise<void> {
    const gameKey = `game:${game.id}`;

    await redisClient.hSet(gameKey, {
        ...game,
        teamA: game.teamA.join(', '),
        teamB: game.teamB.join(', '),
        quarters: JSON.stringify(game.quarters),
    });

    // Newest games first in each player's history
    await redisClient.lPush(`user:${game.playerA}:games`, game.id);
    await redisClient.lPush(`user:${game.playerB}:games`, game.id);
}

export async function getGame(gameId: string): Promise<SavedGame | null> {
    const gameKey = `game:${gameId}`;

    const {
        id,
        category,
        createdAt,
        playerA,
        playerB,
        teamA,
        teamB,
        moneyLeftA,
        moneyLeftB,
        pAWins,
        winner,
        scoreA,
        scoreB,
        quarters,
    } = await redisClient.hGetAll(gameKey);
    if (
        !id ||
        !category ||
        !createdAt ||
        !playerA ||
        !playerB ||
        !teamA ||
        !teamB ||
        !moneyLeftA ||
        !moneyLeftB ||
        !pAWins ||
        !winner ||
        !scoreA ||
        !scoreB ||
        !quarters
    ) {
        return null;
    }

    const game = {
        id,
        category,
        createdAt,
        playerA,
        playerB,
        teamA: teamA.split(', '),
        teamB: teamB.split(', '),
        moneyLeftA: Number(moneyLeftA),
        moneyLeftB: Number(moneyLeftB),
        pAWins: Number(pAWins),
        winner: winner as SavedGame['winner'],
        scoreA: Number(scoreA),
        scoreB: Number(scoreB),
        quarters: JSON.parse(quarters) as SavedGame['quarters'],
    };
    return game;
}

export async function getUserGames(username: string): Promise<SavedGame[]> {
    const userGamesKey = `user:${username}:games`;

    const gameIds = await redisClient.lRange(userGamesKey, 0, -1);
    const games: SavedGame[] = [];
    for (const gid of gameIds) {
        const game = await getGame(gid);
        if (!game) {
            continue;
        }
        games.push(game);
    }
    return games;
}

// Removes game from one user's history (other user keeps it)
export async function removeUserGame(
    username: string,
    gameId: string,
): Promise<boolean> {
    const userGamesKey = `user:${username}:games`;
    const removed = await redisClient.lRem(userGamesKey, 0, gameId);
    return removed > 0;
}
