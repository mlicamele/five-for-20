import * as ort from 'onnxruntime-node';
import { fileURLToPath } from 'node:url';
import { getPlayer } from '../services/playerService.ts';

let session: ort.InferenceSession | null = null;

export async function loadMatchupModel(): Promise<void> {
    const modelPath = fileURLToPath(new URL('./model.onnx', import.meta.url));
    session = await ort.InferenceSession.create(modelPath);
}

import type { Player } from '../services/playerService.ts';

const STATS: (keyof Player['stats'])[] = [
    'speed',
    'rebounding',
    'playmaking',
    'finishing',
    'shooting',
    'defense',
];
const ROLES = ['guard', 'wing', 'big'];

function statTotal(player: Player): number {
    let total = 0;
    for (const stat of STATS) {
        total += player.stats[stat];
    }
    return total;
}

// Same order as train.py: guards, wings, bigs, then best first, then id
function sortTeam(team: Player[]): Player[] {
    return [...team].sort((a, b) => {
        const byRole = ROLES.indexOf(a.role) - ROLES.indexOf(b.role);
        if (byRole !== 0) {
            return byRole;
        }
        const byTotal = statTotal(b) - statTotal(a);
        if (byTotal !== 0) {
            return byTotal;
        }
        return a.id < b.id ? -1 : 1;
    });
}

// 5 players * 6 stats + 5 players * 3 roles = 45 features
function teamFeatures(team: Player[]): number[] {
    const features: number[] = [];
    for (const player of sortTeam(team)) {
        for (const stat of STATS) {
            features.push(player.stats[stat] / 10);
        }
        for (const role of ROLES) {
            features.push(player.role === role ? 1 : 0);
        }
    }
    return features;
}

const TEAM_SIZE = 5;
const FEATURES_PER_PLAYER = 9;

async function loadTeam(playerIds: string[]): Promise<Player[]> {
    if (playerIds.length !== TEAM_SIZE) {
        throw new Error(`A team needs exactly ${TEAM_SIZE} players`);
    }
    const team: Player[] = [];
    for (const pid of playerIds) {
        const player = await getPlayer(pid);
        if (!player) {
            throw new Error(`Unknown player id: ${pid}`);
        }
        team.push(player);
    }
    return team;
}

// Probability (0 to 1) that team A beats team B
export async function predictWinProbability(
    teamAIds: string[],
    teamBIds: string[],
): Promise<number> {
    if (!session) {
        throw new Error('Call loadMatchupModel() first');
    }

    const teamA = await loadTeam(teamAIds);
    const teamB = await loadTeam(teamBIds);
    const shape = [1, TEAM_SIZE, FEATURES_PER_PLAYER];

    const result = await session.run({
        team_a: new ort.Tensor(
            'float32',
            Float32Array.from(teamFeatures(teamA)),
            shape,
        ),
        team_b: new ort.Tensor(
            'float32',
            Float32Array.from(teamFeatures(teamB)),
            shape,
        ),
    });

    const pAWins = result.p_a_wins?.data[0];
    if (typeof pAWins !== 'number') {
        throw new Error('Model returned no prediction');
    }
    return pAWins;
}

export type GameResult = {
    winner: 'A' | 'B';
    pAWins: number;
    quarters: { a: number; b: number }[];
    final: { a: number; b: number };
};

const MARGIN_SCALE = 5; // Bigger -> more spread out margins (tweak this to liking)

// Random point margin for team A (negative -> B won) chosen so that team A ends up ahead exactly pAWins of the time
function randomMargin(pAWins: number): number {
    const p = Math.min(Math.max(pAWins, 0.01), 0.99);
    const center = MARGIN_SCALE * Math.log(p / (1 - p));

    let margin = 0;
    while (margin === 0) {
        let u = Math.random();
        while (u === 0) {
            u = Math.random();
        }
        margin = Math.round(center + MARGIN_SCALE * Math.log(u / (1 - u)));
    }
    return margin;
}

// Splits total score into 4 quarters (should be uneven)
function splitIntoQuarters(total: number): number[] {
    const weights = [0, 0, 0, 0].map(() => 0.75 + Math.random() * 0.5);
    let weightSum = 0;
    weights.forEach((w) => {
        weightSum += w;
    });
    const quarters = weights.map((w) => Math.floor((w / weightSum) * total));

    // Account for points lost when rounding down
    let counted = 0;
    quarters.forEach((q) => {
        counted += q;
    });
    quarters[3] = (quarters[3] ?? 0) + (total - counted);
    return quarters;
}

export function simulateGame(pAWins: number): GameResult {
    const margin = randomMargin(pAWins);
    const winner = margin > 0 ? 'A' : 'B';

    const loserTotal = 80 + Math.floor(Math.random() * 46);
    const winnerTotal = loserTotal + Math.abs(margin);

    const winnerQuarters = splitIntoQuarters(winnerTotal);
    const loserQuarters = splitIntoQuarters(loserTotal);

    const quarters: { a: number; b: number }[] = [];
    for (let i = 0; i < 4; i++) {
        const w = winnerQuarters[i] ?? 0;
        const l = loserQuarters[i] ?? 0;
        quarters.push(winner === 'A' ? { a: w, b: l } : { a: l, b: w });
    }

    const final =
        winner === 'A'
            ? { a: winnerTotal, b: loserTotal }
            : { a: loserTotal, b: winnerTotal };

    return { winner, pAWins, quarters, final };
}
