// This file merely makes sure that certain types in the Express Request object are available globally.
// This file should NOT be modified or imported anywhere!

import { JwtPayload } from 'jsonwebtoken';

declare module 'express-serve-static-core' {
    interface Request {
        user?: { username: string; role: string };
    }
}
