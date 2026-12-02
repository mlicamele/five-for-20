export type Stats = {
    speed: number;
    rebounding: number;
    playmaking: number;
    finishing: number;
    shooting: number;
    defense: number;
};

export type Player = {
    id: string;
    category: string;
    name: string;
    role: 'guard' | 'wing' | 'big';
    franchise: string;
    color: string;
    stats: Stats;
    overall: number;
    description: string;
    basketball_traits: string;
};

export type Phase =
    'waiting' | 'bidding' | 'choosing' | 'awarding' | 'finished';

export type Seat = {
    username: string;
    budget: number;
    team: string[];
};

export type Quarter = { a: number; b: number };

export type GameResult = {
    winner: 'A' | 'B';
    pAWins: number;
    quarters: Quarter[];
    final: { a: number; b: number };
};

export type GameState = {
    code: string;
    category: string;
    phase: Phase;
    seats: Seat[];
    queue: string[];
    current: string | null;
    highBid: { username: string; amount: number } | null;
    deadline: number | null;
    skippedInARow: number;
    chooser: string | null;
    result: { gameId: string; game: GameResult } | null;
    rejoinRequested: string | null;
};

export type SavedGame = {
    id: string;
    category: string;
    createdAt: string;
    playerA: string;
    playerB: string;
    teamA: string[];
    teamB: string[];
    moneyLeftA: number;
    moneyLeftB: number;
    pAWins: number;
    winner: 'A' | 'B';
    scoreA: number;
    scoreB: number;
    quarters: Quarter[];
};
