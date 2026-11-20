import { Router } from 'express';
import { getPlayers, getPlayerById } from '../controllers/playerController.ts';

const playerRoutes = Router();

playerRoutes.get('/players', getPlayers);
playerRoutes.get('/players/:id', getPlayerById);

export default playerRoutes;
