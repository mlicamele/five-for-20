import type { Request, Response } from 'express';
import {
    CATEGORIES,
    getPlayer,
    getPlayersByCategory,
} from '../services/playerService.ts';

type GetPlayersQuery = { category?: string };
type GetPlayerParams = { id: string };

export async function getPlayers(
    req: Request<object, object, object, GetPlayersQuery>,
    res: Response,
) {
    const category = req.query.category ?? 'all';
    if (!CATEGORIES.includes(category)) {
        res.status(400).json({ error: 'Invalid category' });
        return;
    }

    try {
        const players = await getPlayersByCategory(category);
        res.status(200).json(players);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch players' });
    }
}

export async function getPlayerById(
    req: Request<GetPlayerParams>,
    res: Response,
) {
    const { id } = req.params;
    if (!id) {
        res.status(400).json({ error: 'Missing player id' });
        return;
    }

    try {
        const player = await getPlayer(id);
        if (!player) {
            res.status(404).json({ error: 'Player not found' });
            return;
        }
        res.status(200).json(player);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch player' });
    }
}
