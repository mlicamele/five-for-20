import { Router } from 'express';
import { getProfile, updateProfile } from '../controllers/profileController.ts';
import { authenticateToken } from '../util/auth.ts';

const profileRoutes = Router();

profileRoutes.get('/profile', authenticateToken, getProfile);
profileRoutes.patch('/profile', authenticateToken, updateProfile);

export default profileRoutes;
