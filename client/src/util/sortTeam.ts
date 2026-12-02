import type { Player } from './types';

const STATS: (keyof Player['stats'])[] = [
    'speed',
    'rebounding',
    'playmaking',
    'finishing',
    'shooting',
    'defense',
];
const ROLES: Player['role'][] = ['guard', 'wing', 'big'];

function statTotal(player: Player): number {
    let total = 0;
    for (const stat of STATS) {
        total += player.stats[stat];
    }
    return total;
}

// Same order as server/src/ml/matchupModel.ts sortTeam: guards, wings, bigs, then higher total, then id
export function sortTeamIds(
    ids: string[],
    players: Record<string, Player>,
): string[] {
    return [...ids].sort((a, b) => {
        const pa = players[a];
        const pb = players[b];
        if (!pa || !pb) {
            if (!pa && !pb) return a < b ? -1 : 1;
            return !pa ? 1 : -1;
        }
        const byRole = ROLES.indexOf(pa.role) - ROLES.indexOf(pb.role);
        if (byRole !== 0) return byRole;
        const byTotal = statTotal(pb) - statTotal(pa);
        if (byTotal !== 0) return byTotal;
        return a < b ? -1 : 1;
    });
}
