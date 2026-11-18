# Validates players.csv and writes players.json (used to seed Redis and by the model)
# Usage: python3 scripts/csv_to_json.py data/players.csv data/players.json

import csv
import json
import re
import sys

STATS = ['speed', 'rebounding', 'playmaking', 'finishing', 'shooting', 'defense']
ROLES = ['guard', 'wing', 'big']
PREFIXES = {'nba': 'nba_', 'pokemon': 'pkmn_', 'movies_tv': 'mtv_'}
COLUMNS = ['id', 'category', 'name', 'role', 'franchise', 'color'] + STATS + ['description', 'basketball_traits']


def check_row(row, line, seen_ids, seen_names):
    errors = []
    label = f"line {line} ({row['name'] or row['id']})"

    if row['id'] in seen_ids:
        errors.append(f"{label}: duplicate id {row['id']}")
    seen_ids.add(row['id'])

    name_key = (row['category'], row['name'].lower())
    if name_key in seen_names:
        errors.append(f'{label}: duplicate name in {row["category"]}')
    seen_names.add(name_key)

    if row['category'] not in PREFIXES:
        errors.append(f"{label}: unknown category '{row['category']}'")
    elif not row['id'].startswith(PREFIXES[row['category']]):
        errors.append(f"{label}: id should start with {PREFIXES[row['category']]}")

    if row['role'] not in ROLES:
        errors.append(f"{label}: role should be guard, wing, or big (got '{row['role']}')")

    if not re.fullmatch(r'#[0-9A-Fa-f]{6}', row['color']):
        errors.append(f"{label}: color should look like #1A2B3C (got '{row['color']}')")

    for field in ['name', 'franchise', 'description', 'basketball_traits']:
        if not row[field]:
            errors.append(f'{label}: {field} is empty')

    for stat in STATS:
        if not row[stat].isdigit() or not 1 <= int(row[stat]) <= 10:
            errors.append(f"{label}: {stat} should be 1-10 (got '{row[stat]}')")

    return errors


def to_player(row):
    stats = {s: int(row[s]) for s in STATS}
    return {
        'id': row['id'],
        'category': row['category'],
        'name': row['name'],
        'role': row['role'],
        'franchise': row['franchise'],
        'color': row['color'].upper(),
        'stats': stats,
        'overall': round(sum(stats.values()) / len(STATS), 1),
        'description': row['description'],
        'basketball_traits': row['basketball_traits'],
    }


def main():
    if len(sys.argv) != 3:
        sys.exit('Usage: python3 scripts/csv_to_json.py data/players.csv data/players.json')
    csv_path, json_path = sys.argv[1], sys.argv[2]

    with open(csv_path, newline='', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        missing = [c for c in COLUMNS if c not in (reader.fieldnames or [])]
        if missing:
            sys.exit(f"Missing columns: {', '.join(missing)}")
        rows = [{k: (v or '').strip() for k, v in r.items()} for r in reader]

    errors = []
    seen_ids, seen_names = set(), set()
    for i, row in enumerate(rows):
        errors += check_row(row, i + 2, seen_ids, seen_names)  # +2 for header + 1-based lines

    if errors:
        print(f'Found {len(errors)} problem(s):')
        for e in errors:
            print('  -', e)
        sys.exit(1)

    players = [to_player(r) for r in rows]
    with open(json_path, 'w', encoding='utf-8') as f:
        json.dump(players, f, indent=2, ensure_ascii=False)

    counts = {c: sum(p['category'] == c for p in players) for c in PREFIXES}
    print(f'OK: {len(players)} players written to {json_path} {counts}')


if __name__ == '__main__':
    main()
