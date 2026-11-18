import { Router } from 'express';
import { register, login, logout, me } from '../controllers/authController.ts';
import { authenticateToken } from '../util/auth.ts';

const authRoutes = Router();

authRoutes.post('/register', register);
authRoutes.post('/login', login);
authRoutes.post('/logout', logout);
authRoutes.get('/me', authenticateToken, me);

export default authRoutes;
