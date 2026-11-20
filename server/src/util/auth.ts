import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';

export function generateToken(username: string, role: string): string {
    return jwt.sign(
        { username, role },
        process.env.JWT_TOKEN_SECRET as string,
        {
            expiresIn: '24h',
        },
    );
}

export function verifyToken(
    token: string,
): { username: string; role: string } | null {
    try {
        return jwt.verify(token, process.env.JWT_TOKEN_SECRET as string) as {
            username: string;
            role: string;
        };
    } catch {
        return null;
    }
}

export function authenticateToken(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const token: string | undefined = req.cookies?.token;
    const user = token ? verifyToken(token) : null;
    if (!user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
    }
    req.user = user;
    next();
}
