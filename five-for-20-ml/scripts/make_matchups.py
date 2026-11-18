# Makes random 5v5 matchups and the prompts we send to the LLM for labeling
# Usage: python3 scripts/make_matchups.py data/players.csv --batch-size 20

# Every game is added twice: m0001 and m0001s (teams swapped)
# merge_labels.py averages the two so the LLM's bias toward the first team seen cancels out

import argparse
import csv
import random
from pathlib import Path

STATS = ['speed', 'rebounding', 'playmaking', 'finishing', 'shooting', 'defense']
SHORT = {'speed': 'SPD', 'rebounding': 'REB', 'playmaking': 'PLY', 'finishing': 'FIN', 'shooting': 'SHT', 'defense': 'DEF'}
ROLES = ['guard', 'wing', 'big']
TEAM_SIZE = 5

PROMPT = """You are judging imaginary 5v5 basketball games between two teams.
Each player has a position (guard, wing, or big), six ratings from 1 to 10: speed (SPD),
rebounding (REB), playmaking (PLY), finishing (FIN), shooting (SHT), and defense (DEF),
plus a short note on their traits.
Players can be NBA players, Pokemon, or movie and TV characters. Judge each game as a
basketball game, using the ratings and traits. Consider team balance as well as talent:
a team needs ball handling, shooting, rebounding, and defense, not just one star.
Also consider positional matchups: how each team's guards, wings, and bigs match up
against the other team's, and whether a team with no bigs or no guards gets exploited.

For each matchup, decide which team wins and how confident you are (50 = coin flip,
100 = certain). Reply with ONLY CSV rows in this exact format, one per matchup, no header,
no extra text:

matchup_id,winner,confidence

where winner is A or B. Example: m0001,A,72

"""

def sort_team(ids, players):
    # Same order as the model's features in train.py: guards, wings, bigs; then best first; then id
    def sort_key(pid):
        p = players[pid]
        return (ROLES.index(p['role']), -sum(int(p[s]) for s in STATS), pid)

    return sorted(ids, key=sort_key)


def player_line(p):
    stats = ' '.join(f'{SHORT[s]} {p[s]}' for s in STATS)
    return f"  - {p['name']}, {p['role']} ({stats}): {p['basketball_traits']}"


def matchup_text(m, players):
    lines = [f"{m['id']} ({m['category']})", ' Team A:']
    lines += [player_line(players[pid]) for pid in m['a']]
    lines.append(' Team B:')
    lines += [player_line(players[pid]) for pid in m['b']]
    return '\n'.join(lines)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('players_csv')
    parser.add_argument('--per-category', type=int, default=150)
    parser.add_argument('--batch-size', type=int, default=20)
    parser.add_argument('--seed', type=int, default=1962)  # Keep the same so we both get identical files
    parser.add_argument('--no-swap', action='store_true')
    parser.add_argument('--out', default='matchups_out')
    args = parser.parse_args()

    rng = random.Random(args.seed)
    with open(args.players_csv, newline='', encoding='utf-8') as f:
        player_list = list(csv.DictReader(f))
    players = {p['id']: p for p in player_list}

    pools = {}
    for p in player_list:
        pools.setdefault(p['category'], []).append(p['id'])
    pools = dict(sorted(pools.items()))
    pools['all'] = [p['id'] for p in player_list]

    matchups = []
    count = 0
    for category, pool in pools.items():
        seen = set()
        made = 0
        while made < args.per_category:
            picks = rng.sample(pool, TEAM_SIZE * 2)
            a = sort_team(picks[:TEAM_SIZE], players)
            b = sort_team(picks[TEAM_SIZE:], players)
            key = frozenset([frozenset(a), frozenset(b)])
            if key in seen:
                continue
            seen.add(key)
            made += 1
            count += 1
            base = f'm{count:04d}'
            matchups.append({'id': base, 'base': base, 'swapped': 0, 'category': category, 'a': a, 'b': b})
            if not args.no_swap:
                matchups.append({'id': base + 's', 'base': base, 'swapped': 1, 'category': category, 'a': b, 'b': a})

    # Shuffle so a game and its swapped copy usually end up in different batches
    rng.shuffle(matchups)

    out = Path(args.out)
    (out / 'batches').mkdir(parents=True, exist_ok=True)

    with open(out / 'matchups.csv', 'w', newline='', encoding='utf-8') as f:
        writer = csv.writer(f)
        writer.writerow(['matchup_id', 'base_id', 'swapped', 'category', 'team_a_ids', 'team_b_ids', 'team_a_names', 'team_b_names'])
        for m in matchups:
            writer.writerow([
                m['id'], m['base'], m['swapped'], m['category'],
                ';'.join(m['a']), ';'.join(m['b']),
                ';'.join(players[pid]['name'] for pid in m['a']),
                ';'.join(players[pid]['name'] for pid in m['b']),
            ])

    batches = [matchups[i:i + args.batch_size] for i in range(0, len(matchups), args.batch_size)]
    for i, batch in enumerate(batches, start=1):
        text = PROMPT + '\n\n'.join(matchup_text(m, players) for m in batch) + '\n'
        (out / 'batches' / f'batch_{i:02d}.txt').write_text(text, encoding='utf-8')

    print(f'{len(matchups)} matchups ({args.per_category} per category x {len(pools)} categories)')
    print(f'{len(batches)} prompt files in {out / "batches"}')


if __name__ == '__main__':
    main()
