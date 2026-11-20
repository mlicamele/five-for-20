import { Router } from 'express';
import {
    getGames,
    getGameById,
    deleteGame,
} from '../controllers/gameController.ts';
import { authenticateToken } from '../util/auth.ts';

const gameRoutes = Router();

gameRoutes.get('/games', authenticateToken, getGames);
gameRoutes.get('/games/:id', authenticateToken, getGameById);
gameRoutes.delete('/games/:id', authenticateToken, deleteGame);

export default gameRoutes;
