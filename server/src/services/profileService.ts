import type { UpdateBody } from '../controllers/profileController.ts';
import redisClient from '../config/redis.ts';

type UserBody = {
    username: string;
    email: string;
    role: string;
    description?: string;
};

export async function getUserProfile(
    username: string,
): Promise<UserBody | null> {
    const userKey = `user:${username}`;

    const user = await redisClient.hGetAll(userKey);

    if (!user.username || !user.role || !user.email) {
        return null;
    }

    return {
        username: user.username,
        email: user.email,
        role: user.role,
        description: user.description,
    };
}

export async function updateUserProfile(
    username: string,
    update: UpdateBody,
): Promise<UserBody | null> {
    const userKey = `user:${username}`;

    const user = await redisClient.hGetAll(userKey);

    if (!user.username || !user.role || !user.email) {
        return null;
    }

    if (update.email) {
        await redisClient.hSet(userKey, {
            email: update.email,
        });
        await redisClient.hDel('emails', user.email);
        await redisClient.hSet('emails', update.email, username);
    }
    if (update.role) {
        await redisClient.hSet(userKey, {
            role: update.role,
        });
    }
    if (update.description !== undefined) {
        await redisClient.hSet(userKey, {
            description: update.description,
        });
    }

    return getUserProfile(username);
}
