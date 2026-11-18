# Trains the matchup model and exports it to ONNX for the backend
# Usage: python3 scripts/train.py data/players.json training_data.csv [--model matchup]

# Each team = 5 players x 9 features (6 stats / 10 + one-hot role)
# sorted guards -> wings -> bigs, then highest stat total first, then id
# matchupModel.ts has to build the features identically

# Compares 3 potential models with 5-fold cross validation:
    # avg: team averages + share of guards/bigs, using logistic regression (baseline)
    # team: one shared network scores each team, where P(A wins) = sigmoid(score A - score B)
    # matchup: team scores + a shared network for each slot vs slot matchup (innovative)
# All approaches give exactly 1 - p when you swap the teams

import argparse
import csv
import json
import math
import random
import warnings
from pathlib import Path

import torch
import torch.nn as nn

STATS = ['speed', 'rebounding', 'playmaking', 'finishing', 'shooting', 'defense']
ROLES = ['guard', 'wing', 'big']
TEAM_SIZE = 5
FEATURES = len(STATS) + len(ROLES)  # 9 per player


def sort_team(ids, players):
    def sort_key(pid):
        p = players[pid]
        return (ROLES.index(p['role']), -sum(p['stats'][s] for s in STATS), pid)

    return sorted(ids, key=sort_key)


def team_features(ids, players):
    rows = []
    for pid in sort_team(ids, players):
        p = players[pid]
        stats = [p['stats'][s] / 10 for s in STATS]
        role = [1.0 if p['role'] == r else 0.0 for r in ROLES]
        rows.append(stats + role)
    return rows


class AvgModel(nn.Module):
    def __init__(self, hidden=0, dropout=0.0):
        super().__init__()
        # 6 stat averages + share of guards + share of bigs (wings are whatever's left)
        self.linear = nn.Linear(len(STATS) + 2, 1, bias=False)

    def summarize(self, team):
        role_share = team[:, :, 6:].sum(dim=1) / TEAM_SIZE
        return torch.cat([team[:, :, :6].mean(dim=1), role_share[:, [0, 2]]], dim=1)

    def forward(self, a, b):
        score = self.linear(self.summarize(a)) - self.linear(self.summarize(b))
        return torch.sigmoid(score.squeeze(-1))


class TeamModel(nn.Module):
    def __init__(self, hidden=32, dropout=0.2):
        super().__init__()
        self.team = nn.Sequential(
            nn.Flatten(),
            nn.Linear(TEAM_SIZE * FEATURES, hidden),
            nn.ReLU(),
            nn.Dropout(dropout),
            nn.Linear(hidden, 1),
        )

    def team_diff(self, a, b):
        return (self.team(a) - self.team(b)).squeeze(-1)

    def forward(self, a, b):
        return torch.sigmoid(self.team_diff(a, b))


class MatchupModel(TeamModel):
    def __init__(self, hidden=32, dropout=0.2):
        super().__init__(hidden, dropout)
        self.pair = nn.Sequential(
            nn.Linear(2 * FEATURES, hidden // 2),
            nn.ReLU(),
            nn.Dropout(dropout),
            nn.Linear(hidden // 2, 1),
        )

    def forward(self, a, b):
        # Slot i on team A vs slot i on team B, scored both ways so swapping teams flips it
        a_vs_b = self.pair(torch.cat([a, b], dim=-1)).squeeze(-1)
        b_vs_a = self.pair(torch.cat([b, a], dim=-1)).squeeze(-1)
        return torch.sigmoid(self.team_diff(a, b) + (a_vs_b - b_vs_a).sum(dim=1))


MODELS = {'avg': AvgModel, 'team': TeamModel, 'matchup': MatchupModel}


def log_loss(p, y):
    p = p.clamp(1e-6, 1 - 1e-6)
    return -(y * p.log() + (1 - y) * (1 - p).log()).mean()


def scores(p, y):
    p, y = p.detach(), y.detach()
    return {
        'log_loss': round(log_loss(p, y).item(), 4),
        'accuracy': round(((p > 0.5) == (y > 0.5)).float().mean().item(), 4),
        'brier': round(((p - y) ** 2).mean().item(), 4),
    }


def train(name, A, B, Y, val=None, epochs=3000, seed=0, hidden=32, dropout=0.2, patience=200):
    # Full-batch training with val data (stops early and keeps the best epoch)
    torch.manual_seed(seed)
    model = MODELS[name](hidden, dropout)
    decay = 0.0 if name == 'avg' else 1e-3
    optimizer = torch.optim.Adam(model.parameters(), lr=3e-3, weight_decay=decay)

    best_loss, best_state, best_epoch = math.inf, None, epochs
    for epoch in range(1, epochs + 1):
        model.train()
        optimizer.zero_grad()
        loss = log_loss(model(A, B), Y)
        loss.backward()
        optimizer.step()

        if val is None:
            continue
        model.eval()
        with torch.no_grad():
            val_loss = log_loss(model(val[0], val[1]), val[2]).item()
        if val_loss < best_loss - 1e-5:
            best_loss, best_epoch = val_loss, epoch
            best_state = {k: v.clone() for k, v in model.state_dict().items()}
        elif epoch - best_epoch > patience:
            break

    if best_state:
        model.load_state_dict(best_state)
    model.eval()
    return model, best_epoch


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('players_json')
    parser.add_argument('training_csv')
    parser.add_argument('--model', choices=['best', *MODELS], default='best')
    parser.add_argument('--folds', type=int, default=5)
    parser.add_argument('--hidden', type=int, default=32)
    parser.add_argument('--dropout', type=float, default=0.2)
    parser.add_argument('--seed', type=int, default=1962)
    parser.add_argument('--out', default='model_out')
    args = parser.parse_args()
    random.seed(args.seed)

    with open(args.players_json, encoding='utf-8') as f:
        players = {p['id']: p for p in json.load(f)}
    with open(args.training_csv, newline='', encoding='utf-8') as f:
        games = list(csv.DictReader(f))
    for g in games:
        g['a'] = g['team_a_ids'].split(';')
        g['b'] = g['team_b_ids'].split(';')
    games = [g for g in games if all(pid in players for pid in g['a'] + g['b'])]
    if len(games) < 50:
        raise SystemExit(f'Only {len(games)} usable games, label more first.')

    A = torch.tensor([team_features(g['a'], players) for g in games])
    B = torch.tensor([team_features(g['b'], players) for g in games])
    Y = torch.tensor([float(g['p_a_wins']) for g in games])
    categories = [g['category'] for g in games]
    print(f'{len(games)} games\n')

    # Cross val where every game gets predicted once by a model that didn't train on it
    order = list(range(len(games)))
    random.shuffle(order)
    folds = [order[i::args.folds] for i in range(args.folds)]
    results, epochs_for = {}, {}
    for name in MODELS:
        preds = torch.zeros(len(games))
        epochs_used = []
        for k, val_idx in enumerate(folds):
            held_out = set(val_idx)
            tr = torch.tensor([i for i in order if i not in held_out])
            va = torch.tensor(val_idx)
            model, epoch = train(name, A[tr], B[tr], Y[tr], val=(A[va], B[va], Y[va]),
                                 seed=args.seed + k, hidden=args.hidden, dropout=args.dropout)
            with torch.no_grad():
                preds[va] = model(A[va], B[va])
            epochs_used.append(epoch)

        results[name] = scores(preds, Y)
        results[name]['by_category'] = {}
        for c in sorted(set(categories)):
            idx = [i for i, x in enumerate(categories) if x == c]
            results[name]['by_category'][c] = scores(preds[idx], Y[idx])['accuracy']
        epochs_for[name] = sorted(epochs_used)[len(epochs_used) // 2]

    coin_flip = scores(torch.full_like(Y, 0.5), Y)['log_loss']
    print(f'{args.folds}-fold cross validation (lower log loss is better, coin flip = {coin_flip}):')
    print(f"  {'model':8} {'log_loss':>9} {'accuracy':>9} {'brier':>7}   accuracy by category")
    for name, r in results.items():
        by_cat = '  '.join(f'{c} {v:.2f}' for c, v in r['by_category'].items())
        print(f"  {name:8} {r['log_loss']:>9} {r['accuracy']:>9} {r['brier']:>7}   {by_cat}")

    chosen = min(results, key=lambda n: results[n]['log_loss']) if args.model == 'best' else args.model
    print(f"\nTraining '{chosen}' on all {len(games)} games for {epochs_for[chosen]} epochs")
    final, _ = train(chosen, A, B, Y, epochs=epochs_for[chosen], seed=args.seed,
                     hidden=args.hidden, dropout=args.dropout)

    # Baseline's weights are very explainable, so print them
    baseline, _ = train('avg', A, B, Y, epochs=epochs_for['avg'], seed=args.seed)
    w = baseline.linear.weight.detach().squeeze(0).tolist()
    weights = {f'avg_{s}': round(v, 3) for s, v in zip(STATS, w[:6])}
    weights['share_of_guards'] = round(w[6], 3)
    weights['share_of_bigs'] = round(w[7], 3)
    print('\nBaseline weights (role shares are relative to wings):')
    for k, v in sorted(weights.items(), key=lambda kv: -abs(kv[1])):
        print(f'  {k:18} {v:+.3f}')

    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    export_args = dict(
        input_names=['team_a', 'team_b'],
        output_names=['p_a_wins'],
        dynamic_axes={'team_a': {0: 'batch'}, 'team_b': {0: 'batch'}, 'p_a_wins': {0: 'batch'}},
        opset_version=17,
    )
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        try:
            torch.onnx.export(final, (A[:1], B[:1]), out / 'model.onnx', dynamo=False, **export_args)
        except TypeError:
            torch.onnx.export(final, (A[:1], B[:1]), out / 'model.onnx', **export_args)

    info = {
        'model': chosen,
        'stats': STATS,
        'roles': ROLES,
        'sort_rule': 'guard, wing, big; then higher stat total; then id',
        'cv_results': results,
        'coin_flip_log_loss': coin_flip,
        'baseline_weights': weights,
        'n_games': len(games),
    }
    with open(out / 'model_info.json', 'w') as f:
        json.dump(info, f, indent=2)

    # Check that matchupModel.ts gets the same numbers for a few predictions
    samples = random.sample(games, min(8, len(games)))
    sa = torch.tensor([team_features(g['a'], players) for g in samples])
    sb = torch.tensor([team_features(g['b'], players) for g in samples])
    with torch.no_grad():
        sp = final(sa, sb)
        assert torch.allclose(final(sb, sa), 1 - sp, atol=1e-5), 'swapping teams should give 1 - p'
    vectors = [{'team_a': g['a'], 'team_b': g['b'], 'p_a_wins': round(p, 6)} for g, p in zip(samples, sp.tolist())]
    with open(out / 'test_vectors.json', 'w') as f:
        json.dump(vectors, f, indent=2)

    print(f'\nSaved {out}/model.onnx, model_info.json, test_vectors.json')


if __name__ == '__main__':
    main()
