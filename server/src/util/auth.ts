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

export function authenticateToken(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const token: string | undefined = req.cookies?.token;
    if (!token) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
    }
    try {
        req.user = jwt.verify(
            token,
            process.env.JWT_TOKEN_SECRET as string,
        ) as { username: string; role: string };
        next();
    } catch {
        res.status(401).json({ error: 'Unauthorized' });
    }
}
