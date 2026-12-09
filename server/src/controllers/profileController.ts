import type { Request, Response } from 'express';
import {
    getUserProfile,
    updateUserProfile,
} from '../services/profileService.ts';
import { isValidEmail } from './authController.ts';

export type UpdateBody = {
    email?: string;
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
        const { email, description } = req.body ?? {};
        if (email !== undefined && !isValidEmail(email)) {
            res.status(400).json({ error: 'Email is not a valid address' });
            return;
        }
        const result = await updateUserProfile(username, {
            email,
            description,
        });
        if (result === 'email_taken') {
            res.status(409).json({ error: 'Email already in use' });
            return;
        }
        if (!result) {
            res.status(500).json({ error: 'Failed to update profile' });
            return;
        }
        res.status(200).json(result);
    } catch {
        res.status(500).json({ error: 'Failed to update profile' });
    }
}
