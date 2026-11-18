# 5 for $20: data and ML pipeline

This folder builds the matchup model for 5 for $20: the player pool, the LLM-labeled training games, the trained model, and the TypeScript code that runs it in the backend.

**Current status:** 240 players, 600 games labeled by Gemini (1,200 verdicts), and a trained matchup model exported to `model_out/model.onnx`.

## Layout

```
five-for-20/
  five-for-20-ml/
    .env                    API key (not committed)
    .gitignore
    README.md
    requirements.txt
    data/
      players.csv           the file we edit (240 players, 80 per category)
      players.json          generated from players.csv; seeds Redis and feeds the model
    scripts/
      csv_to_json.py        validates players.csv and writes players.json
      make_matchups.py      random 5v5 games + LLM prompts
      label_with_api.py     sends the prompts to an LLM API and saves the verdicts
      merge_labels.py       turns the verdicts into training_data.csv
      train.py              compares 3 models, trains one, exports model.onnx
    server/
      matchupModel.ts       runs model.onnx in Node + simulates the game score
    matchups_out/           matchups.csv + 24 prompt files (50 games each)
    labels/                 Gemini's verdicts, one file per batch
    training_data.csv       one labeled row per game (600 rows)
    model_out/              model.onnx, model_info.json, test_vectors.json
```

Only `players.json`, `model.onnx`, `test_vectors.json`, and `matchupModel.ts` get copied into the Express backend.

**Run every command from inside `five-for-20-ml/`**, typed in the terminal (VS Code's Run button can't pass the arguments):

```bash
cd "/Users/michael/Visual Studio Code/Penn/five-for-20/five-for-20-ml"
source .venv/bin/activate
```

---

## Step 0: Set up Python (once)

We used Python 3.12, since PyTorch didn't support 3.14 yet.

```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Run `source .venv/bin/activate` again in every new terminal.

## Step 1: Finalize the player list

Edit `data/players.csv`, then validate and convert it:

```bash
python3 scripts/csv_to_json.py data/players.csv data/players.json
```

It lists any problems (bad role, stat outside 1 to 10, duplicate id, and so on) with line numbers.

- Never change or reuse an id. New players go at the end (`nba_81`, `pkmn_81`, `mtv_81`).
- Changing stats after labeling makes the verdicts for games with that player out of date. Small tweaks are fine; for big changes, relabel.

## Step 2: Generate matchups

```bash
rm -rf matchups_out
python3 scripts/make_matchups.py data/players.csv --batch-size 50
```

This makes 150 games per category (NBA, Pokémon, Movies & TV, All of the Above) = 600 games. Each game also gets a swapped copy with the teams flipped (`m0001` and `m0001s`), so 1,200 matchups in 24 prompt files. Players are listed guards, wings, bigs, best first, the same order the model uses.

Always delete `matchups_out` before regenerating, or old batch files can be left behind. The default seed makes the matchups identical every time.

## Step 3: Label with Gemini

Get a free key at **aistudio.google.com** → **Get API key** and put it in `.env`:

```
GEMINI_API_KEY=your_key_here
```

Test one batch, check it, then run the rest:

```bash
python3 scripts/label_with_api.py --provider gemini --model gemini-3.5-flash-lite --reasoning-effort low --rpm 4 --limit 1
head -5 labels/batch_01.csv
python3 scripts/label_with_api.py --provider gemini --model gemini-3.5-flash-lite --reasoning-effort low --rpm 4
```

All 24 batches took about 10 minutes. It's safe to stop and rerun: finished batches are skipped.

**Things we ran into:**
- `gemini-3.8-flash` returned 503 (overloaded) and `gemini-3.5-flash` hit rate limits on 100-game batches. `gemini-3.5-flash-lite` with 50-game batches worked on the first try.
- Groq (`openai/gpt-oss-120b`) also works, but its free tier caps at 200K tokens per day, which is only about 27 batches of 15 games. It needs `--batch-size 15` in `make_matchups` and `--max-tokens 2000` in `label_with_api.py` to stay under its 8K tokens-per-minute limit.
- GitHub Models returned non-JSON responses, so we didn't use it.
- Use one model for every batch. Mixing models makes the labels inconsistent.

`python3 scripts/label_with_api.py --provider gemini --list-models` shows the current model names (use them without the `models/` prefix).

## Step 4: Merge the labels

```bash
python3 scripts/merge_labels.py matchups_out/matchups.csv labels/ training_data.csv
```

This pairs each game with its swapped copy, averages them into one label (probability that team A wins), and writes `training_data.csv`.

Our result:
```
Read 1200 verdicts from 24 file(s)
Wrote 600 games to training_data.csv
Same winner both ways in 464/600 games (77%)
```

The disagreements are mostly close games. Averaging the two copies turns those into labels near 50/50, which is the right answer for a close game.

## Step 5: Train

```bash
python3 scripts/train.py data/players.json training_data.csv --model matchup
```

It compares three models with 5-fold cross validation, then trains the chosen one on all 600 games and saves `model_out/`.

| Model | What it sees |
|---|---|
| `avg` | Each team's average stats + share of guards and bigs (logistic regression baseline) |
| `team` | All 5 players per team; one shared network scores each team |
| `matchup` | `team` plus a shared network for each slot-vs-slot matchup (guard vs. guard, big vs. big) |

Swapping the teams always gives exactly `1 - p` for all three.

Our results:
```
  model     log_loss  accuracy   brier   accuracy by category
  avg         0.6652    0.8217  0.0065   all 0.79  movies_tv 0.86  nba 0.80  pokemon 0.83
  team        0.6657      0.81  0.0068   all 0.79  movies_tv 0.83  nba 0.79  pokemon 0.83
  matchup     0.6652    0.8217  0.0066   all 0.79  movies_tv 0.85  nba 0.82  pokemon 0.83
```

- **Accuracy 82%:** the model picks the same favorite as Gemini in about 4 of 5 held-out games.
- **Log loss near 0.665** looks close to a coin flip (0.693), but Gemini's confidences were mostly 55 to 70, so the labels themselves are close to 50/50. Even a perfect model can't do much better than that.
- **All three models tie.** Gemini's verdicts are mostly explained by team averages. We ship `matchup` because it performs the same and uses positional matchups.

Baseline weights (what matters most for winning):
```
  avg_defense        +0.849
  avg_rebounding     +0.840
  avg_speed          +0.755
  avg_playmaking     +0.720
  avg_shooting       +0.669
  avg_finishing      +0.662
  share_of_guards    +0.136
  share_of_bigs      +0.058
```

Everything is also saved in `model_out/model_info.json`.

## Step 6: Run the model in Express

In the backend folder:

```bash
npm install onnxruntime-node
```

If it hangs or fails downloading extra files, use `npm install onnxruntime-node --ignore-scripts`.

Copy into the backend (for example `src/ml/`):
- `five-for-20-ml/model_out/model.onnx`
- `five-for-20-ml/model_out/test_vectors.json`
- `five-for-20-ml/data/players.json`

Create `five-for-20-ml/server/matchupModel.ts`

Check that TypeScript matches Python:

```bash
npx tsx src/ml/matchupModel.ts src/ml/model.onnx src/ml/players.json src/ml/test_vectors.json
# PASS: 8 games, max difference from Python ...
```

Use it in the server:

```ts
import { loadMatchupModel, predictWinProbability, simulateGame } from './ml/matchupModel';

// once, before app.listen()
await loadMatchupModel('src/ml/model.onnx', 'src/ml/players.json');

// when both teams have 5 players
const pA = await predictWinProbability(room.teamA, room.teamB);
const game = simulateGame(pA); // { winner, pAWins, quarters: [{a, b} x4], final: {a, b} }
io.to(roomCode).emit('game_result', game);
```

Because the labels are cautious, most predictions land between 0.3 and 0.7, so `simulateGame` produces a lot of close games and upsets. If stronger teams should win more often, sharpen the probability before passing it to `simulateGame` (no retraining needed).

## Step 7: Seed Redis

Write a small seed script that reads `players.json` and stores each player as a hash `player:{id}`, plus a set `category:{category}` of ids (and `category:all`). The draft room builds its queue from the category set.

## Step 8: Deploy

Commit `model.onnx`, `players.json`, and `matchupModel.ts` with the backend. Render runs `npm install`, which installs `onnxruntime-node` for Linux. The Python scripts, labels, and `.venv` never run on Render.

---

## Presentation material

- Model comparison table from Step 5: positional matchups didn't beat simple averages
- Baseline weights: defense and rebounding matter most
- Swap consistency: Gemini picked the same winner both ways in 77% of games
- Accuracy by category: Movies & TV was the most predictable (85%), "All of the Above" the least (79%)

## AI usage

_Fill this in before submitting, following the course's AI policy: which parts were written or generated with AI help (player data, scripts, labels), and what you changed or verified yourselves._
