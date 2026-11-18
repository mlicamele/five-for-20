# Combines the LLM verdicts in labels/ into training_data.csv
# Usage: python3 scripts/merge_labels.py matchups_out/matchups.csv labels/ training_data.csv

# A verdict like "m0001,A,72" becomes P(team A wins) = 0.72 ("B,72" -> 0.28)
# The swapped copy (m0001s) gets flipped back, then the two are averaged into one label

import csv
import re
import sys
from pathlib import Path

LINE = re.compile(r'^\s*(m\d{4,}s?)\s*,\s*([AaBb])\s*,\s*(\d{1,3})\s*$')


def read_verdicts(labels_dir, matchups):
    verdicts = {}
    bad_lines = []
    files = sorted(p for p in labels_dir.iterdir() if p.is_file())
    for path in files:
        for line_num, raw in enumerate(path.read_text(encoding='utf-8').splitlines(), start=1):
            text = raw.strip().strip('`')
            if not text or text.lower().startswith('matchup_id'):
                continue
            match = LINE.match(text)
            if not match:
                if any(c.isdigit() for c in text):
                    bad_lines.append(f'{path.name}:{line_num}: {text[:60]}')
                continue
            mid, winner, conf = match.group(1), match.group(2).upper(), int(match.group(3))
            if mid not in matchups:
                continue
            conf = min(max(conf, 50), 100)
            verdicts[mid] = conf / 100 if winner == 'A' else 1 - conf / 100
    return verdicts, bad_lines, len(files)


def main():
    if len(sys.argv) != 4:
        sys.exit('Usage: python3 scripts/merge_labels.py matchups_out/matchups.csv labels/ training_data.csv')
    matchups_path, labels_dir, out_path = sys.argv[1], Path(sys.argv[2]), sys.argv[3]

    with open(matchups_path, newline='', encoding='utf-8') as f:
        matchups = {r['matchup_id']: r for r in csv.DictReader(f)}

    verdicts, bad_lines, file_count = read_verdicts(labels_dir, matchups)
    if not verdicts:
        sys.exit(f'No verdicts found in {labels_dir}')

    # Group by game, flipping swapped copies back to the original team order
    by_game = {}
    for mid, p_a in verdicts.items():
        row = matchups[mid]
        by_game.setdefault(row['base_id'], []).append(1 - p_a if row['swapped'] == '1' else p_a)

    originals = {r['base_id']: r for r in matchups.values() if r['swapped'] == '0'}
    rows = []
    pairs = agree = 0
    for game_id, probs in sorted(by_game.items()):
        if len(probs) == 2:
            pairs += 1
            agree += (probs[0] > 0.5) == (probs[1] > 0.5)
        r = originals[game_id]
        rows.append({
            'base_id': game_id,
            'category': r['category'],
            'team_a_ids': r['team_a_ids'],
            'team_b_ids': r['team_b_ids'],
            'p_a_wins': round(sum(probs) / len(probs), 4),
            'n_verdicts': len(probs),
        })

    with open(out_path, 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)

    print(f'Read {len(verdicts)} verdicts from {file_count} file(s)')
    print(f'Wrote {len(rows)} games to {out_path}')
    if pairs:
        print(f'Same winner both ways in {agree}/{pairs} games ({100 * agree / pairs:.0f}%)')

    missing = sorted(mid for mid in matchups if mid not in verdicts)
    if missing:
        print(f"{len(missing)} matchups have no verdict yet (e.g. {', '.join(missing[:8])})")
    if bad_lines:
        print(f"{len(bad_lines)} lines couldn't be read:")
        for line in bad_lines[:10]:
            print('  ', line)


if __name__ == '__main__':
    main()
