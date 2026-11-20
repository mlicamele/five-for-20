import { readFileSync } from 'node:fs';
import redisClient from '../src/config/redis.ts';
import {
    loadMatchupModel,
    predictWinProbability,
    simulateGame,
} from '../src/ml/matchupModel.ts';

type TestVector = { team_a: string[]; team_b: string[]; p_a_wins: number };

const vectors: TestVector[] = JSON.parse(
    readFileSync(new URL('../src/ml/test_vectors.json', import.meta.url), 'utf-8'),
);

await loadMatchupModel();

// Check preds match pythons
let maxDiff = 0;
for (const v of vectors) {
    const p = await predictWinProbability(v.team_a, v.team_b);
    maxDiff = Math.max(maxDiff, Math.abs(p - v.p_a_wins));
    console.log(`python: ${v.p_a_wins}\ntypescript: ${p}`);
}
console.log(maxDiff < 1e-4 ? 'PASS' : 'FAIL', `(max difference ${maxDiff})`);

// Check simulated games win rate match probability
const first = vectors[0];
if (first) {
    const p = await predictWinProbability(first.team_a, first.team_b);
    let aWins = 0;
    for (let i = 0; i < 10000; i++) {
        if (simulateGame(p).winner === 'A') {
            aWins++;
        }
    }
    console.log(`\nPredicted ${p}, team A won ${(aWins / 10000)} of 10000 simulated games`);
    console.log('Example game:', JSON.stringify(simulateGame(p)));
}

await redisClient.close();