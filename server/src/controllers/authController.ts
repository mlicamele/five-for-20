import type { Request, Response } from 'express';
import { registerUser, loginUser } from '../services/authService.ts';

type RegisterBody = { username?: string; password?: string; email?: string };
type LoginBody = { username?: string; password?: string };

const isProd = process.env.NODE_ENV === 'production';

const baseCookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
    partitioned: isProd,
};
const cookieOptions = { ...baseCookieOptions, maxAge: 24 * 60 * 60 * 1000 };

function isDigit(c: string): boolean {
    return c >= '0' && c <= '9';
}

function isLetter(c: string): boolean {
    return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
}

function isValidUsername(username: string): boolean {
    return (
        username.length >= 3 &&
        username.length <= 20 &&
        username.split('').every((c) => isLetter(c) || isDigit(c))
    );
}

function isValidPassword(password: string): boolean {
    return (
        password.length >= 8 &&
        password.split('').some(isLetter) &&
        password.split('').some(isDigit)
    );
}

export function isValidEmail(email: string): boolean {
    const parts = email.split('@');
    if (parts.length !== 2 || email.includes(' ')) {
        return false;
    }
    const [user = '', domain = ''] = parts;
    return (
        user.length > 0 &&
        domain.includes('.') &&
        !domain.startsWith('.') &&
        !domain.endsWith('.')
    );
}

export async function register(
    req: Request<object, object, RegisterBody>,
    res: Response,
) {
    const { username, password, email } = req.body;
    if (!username || !password || !email) {
        const missing = [];
        if (!username) {
            missing.push('username');
        }
        if (!password) {
            missing.push('password');
        }
        if (!email) {
            missing.push('email');
        }
        res.status(400).json({
            error: `Missing fields: ${missing.join(', ')}`,
        });
        return;
    }

    if (!isValidUsername(username)) {
        res.status(400).json({
            error: 'Username must be 3-20 characters, letters and digits only',
        });
        return;
    }
    if (!isValidPassword(password)) {
        res.status(400).json({
            error: 'Password must be at least 8 characters and include a letter and a digit',
        });
        return;
    }
    if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Email is not a valid address' });
        return;
    }

    try {
        const created = await registerUser(username, password, email);
        if (!created) {
            res.status(409).json({
                error: 'Username or email already exists.',
            });
            return;
        }
        res.status(201).json({ message: 'Account created' });
    } catch {
        res.status(500).json({ error: 'Failed to create account' });
    }
}

export async function login(
    req: Request<object, object, LoginBody>,
    res: Response,
) {
    const { username, password } = req.body;
    if (!username || !password) {
        res.status(400).json({ error: 'Missing username or password' });
        return;
    }

    try {
        const token = await loginUser(username, password);
        if (!token) {
            res.status(401).json({ error: 'Invalid credentials' });
            return;
        }
        res.cookie('token', token, cookieOptions);
        res.status(200).json({ message: 'Login successful', username });
    } catch {
        res.status(500).json({ error: 'Failed to log in' });
    }
}

export function logout(_req: Request, res: Response) {
    res.clearCookie('token', baseCookieOptions);
    res.status(200).json({ message: 'Logged out' });
}

export function me(req: Request, res: Response) {
    if (!req.user || typeof req.user === 'string') {
        res.status(401).json({ error: 'Unauthorized' });
        return;
    }
    res.status(200).json({ username: req.user.username, role: req.user.role });
}
