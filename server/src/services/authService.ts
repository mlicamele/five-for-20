import bcrypt from 'bcrypt';
import redisClient from '../config/redis.ts';
import { generateToken } from '../util/auth.ts';

export async function registerUser(
    username: string,
    password: string,
    email: string,
): Promise<boolean> {
    const userKey = `user:${username}`;

    const usernameTaken = await redisClient.hExists(userKey, 'username');
    const emailTaken = await redisClient.hExists('emails', email);
    if (usernameTaken || emailTaken) {
        return false;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await redisClient.hSet(userKey, {
        username,
        email,
        passwordHash,
        role: 'user',
    });
    await redisClient.hSet('emails', email, username);

    return true;
}

export async function loginUser(
    username: string,
    password: string,
): Promise<string | null> {
    const userKey = `user:${username}`;

    const user = await redisClient.hGetAll(userKey);

    if (!user.passwordHash) {
        return null;
    }

    const passwordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatch) {
        return null;
    }

    if (!user.username || !user.role) {
        return null;
    }

    return generateToken(user.username, user.role);
}
