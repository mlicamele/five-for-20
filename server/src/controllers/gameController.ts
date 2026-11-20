import type { Request, Response } from 'express';
import {
    getGame,
    getUserGames,
    removeUserGame,
} from '../services/gameService.ts';

type GameParams = { id: string };

export async function getGames(req: Request, res: Response) {
    const username = req.user?.username;
    if (!username) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
    }

    try {
        const games = await getUserGames(username);
        res.status(200).json(games);
    } catch {
        res.status(500).json({ error: 'Failed to fetch games' });
    }
}

export async function getGameById(req: Request<GameParams>, res: Response) {
    const username = req.user?.username;
    if (!username) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
    }

    try {
        const game = await getGame(req.params.id);
        if (!game) {
            res.status(404).json({ error: 'Game not found' });
            return;
        }
        if (game.playerA !== username && game.playerB !== username) {
            res.status(403).json({ error: 'You did not play in this game' });
            return;
        }
        res.status(200).json(game);
    } catch {
        res.status(500).json({ error: 'Failed to fetch game' });
    }
}

export async function deleteGame(req: Request<GameParams>, res: Response) {
    const username = req.user?.username;
    if (!username) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
    }

    try {
        const removed = await removeUserGame(username, req.params.id);
        if (!removed) {
            res.status(404).json({ error: 'Game not found in your history' });
            return;
        }
        res.status(200).json({ message: 'Game removed from your history' });
    } catch {
        res.status(500).json({ error: 'Failed to remove game' });
    }
}
