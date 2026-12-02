import type { GameResult } from '../ml/matchupModel.ts';

// waiting: one player in room, waiting for an opponent
// bidding: a player is up for auction
// choosing: one side out of money, other keeps or gives each remaining player
// awarding: one team full, other is being handed the rest one at a time (chooser = receiver)
// finished: both teams have 5 players
export type Phase =
    'waiting' | 'bidding' | 'choosing' | 'awarding' | 'finished';

export type Seat = {
    username: string;
    budget: number;
    team: string[];
};

export type Bid = {
    username: string;
    amount: number;
};

export type GameState = {
    code: string; // 4 digit room code
    category: string;
    phase: Phase;
    seats: Seat[];
    queue: string[]; // Player ids still to come, in order
    current: string | null;
    highBid: Bid | null;
    deadline: number | null; // Deadline to bid on current player (ms timestamp)
    skippedInARow: number;
    chooser: string | null; // Username deciding keep/give in the choosing phase
    result: { gameId: string; game: GameResult } | null;
    rejoinRequested: string | null; // Username who clicked rejoin first, waiting for opponent
};
