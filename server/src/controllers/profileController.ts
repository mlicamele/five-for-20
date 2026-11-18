import type { Request, Response } from 'express';
import {
    getUserProfile,
    updateUserProfile,
} from '../services/profileService.ts';

export type UpdateBody = {
    email?: string;
    role?: string;
    description?: string;
};

export async function getProfile(req: Request, res: Response) {
    const user = req.user;
    if (!user || typeof user === 'string') {
        res.status(401).json({ error: 'Unauthorized' });
        return;
    }

    const username = user.username;
    if (typeof username !== 'string' || !username) {
        res.status(400).json({ error: 'Missing username in token' });
        return;
    }

    try {
        const profile = await getUserProfile(username);
        if (!profile) {
            res.status(500).json({ error: 'Failed to fetch profile' });
            return;
        }
        res.status(200).json(profile);
    } catch {
        res.status(500).json({ error: 'Failed to fetch profile' });
    }
}

export async function updateProfile(
    req: Request<object, object, UpdateBody>,
    res: Response,
) {
    const user = req.user;
    if (!user || typeof user === 'string') {
        res.status(401).json({ error: 'Unauthorized' });
        return;
    }

    const username = user.username;
    if (typeof username !== 'string' || !username) {
        res.status(400).json({ error: 'Missing username in token' });
        return;
    }

    try {
        const { email, role, description } = req.body ?? {};
        const profile = await updateUserProfile(username, {
            email,
            role,
            description,
        });
        if (!profile) {
            res.status(500).json({ error: 'Failed to update profile' });
            return;
        }
        res.status(200).json(profile);
    } catch {
        res.status(500).json({ error: 'Failed to update profile' });
    }
}
