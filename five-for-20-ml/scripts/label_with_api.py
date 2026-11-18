# Sends the prompts in matchups_out/batches to a free LLM API and saves the replies in labels/
# Usage:
    # python3 scripts/label_with_api.py --provider cerebras --list-models
    # python3 scripts/label_with_api.py --provider cerebras --limit 2
    # python3 scripts/label_with_api.py --provider cerebras

# Put the API key in five-for-20-ml/.env
# Safe to stop and rerun, since batches that are already fully labeled get skipped
# All of these providers use the OpenAI request format

import argparse
import os
import re
import sys
import time
from pathlib import Path

# Provider: (base url, env var for the key, default model, requests per minute)
PROVIDERS = {
    'cerebras': ('https://api.cerebras.ai/v1', 'CEREBRAS_API_KEY', 'llama-3.3-70b', 20),
    'groq': ('https://api.groq.com/openai/v1', 'GROQ_API_KEY', 'llama-3.3-70b-versatile', 2),
    'github': ('https://models.github.ai/inference', 'GITHUB_TOKEN', 'openai/gpt-4.1-mini', 10),
    'openrouter': ('https://openrouter.ai/api/v1', 'OPENROUTER_API_KEY', 'meta-llama/llama-3.3-70b-instruct:free', 15),
    'gemini': ('https://generativelanguage.googleapis.com/v1beta/openai/', 'GEMINI_API_KEY', 'gemini-3.5-flash-lite', 8),
}

ID_IN_PROMPT = re.compile(r'^(m\d{4,}s?) \(', re.MULTILINE)
REPLY_LINE = re.compile(r'^\s*`*\s*(m\d{4,}s?)\s*,\s*([AaBb])\s*,\s*(\d{1,3})\s*`*\s*$')


def load_env():
    # Check the current folder first, then five-for-20-ml/
    for path in [Path.cwd() / '.env', Path(__file__).resolve().parent.parent / '.env']:
        if not path.exists():
            continue
        for line in path.read_text(encoding='utf-8').splitlines():
            line = line.strip()
            if not line or line.startswith('#') or '=' not in line:
                continue
            key, value = line.split('=', 1)
            key = key.strip().removeprefix('export ').strip()
            os.environ.setdefault(key, value.strip().strip('"').strip("'"))


def read_verdicts(text, wanted):
    found = {}
    for line in text.splitlines():
        match = REPLY_LINE.match(line)
        if match and match.group(1) in wanted:
            mid, winner, conf = match.groups()
            found[mid] = f'{mid},{winner.upper()},{conf}'
    return found


def saved_verdicts(path, wanted):
    if not path.exists():
        return {}
    return read_verdicts(path.read_text(encoding='utf-8'), wanted)


def list_models(client, provider, api_key):
    if provider == 'github':
        # GitHub lists its models at a separate catalog endpoint
        import json
        import urllib.request

        req = urllib.request.Request(
            'https://models.github.ai/catalog/models',
            headers={'Authorization': f'Bearer {api_key}', 'Accept': 'application/vnd.github+json'},
        )
        with urllib.request.urlopen(req) as response:
            models = json.load(response)
        for name in sorted(m['id'] for m in models):
            print(name)
        return

    for name in sorted(m.id for m in client.models.list()):
        print(name)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--provider', choices=PROVIDERS, required=True)
    parser.add_argument('--model')
    parser.add_argument('--rpm', type=float, help='max requests per minute')
    parser.add_argument('--batches', default='matchups_out/batches')
    parser.add_argument('--labels', default='labels')
    parser.add_argument('--limit', type=int, help='only do this many batches (for testing)')
    parser.add_argument('--attempts', type=int, default=3)
    parser.add_argument('--list-models', action='store_true')
    parser.add_argument('--reasoning-effort', choices=['low', 'medium', 'high'])
    parser.add_argument('--max-tokens', type=int)
    args = parser.parse_args()
    load_env()

    try:
        from openai import OpenAI, APIConnectionError, APIStatusError, RateLimitError
    except ImportError:
        sys.exit('Run: pip install openai')

    base_url, key_name, default_model, default_rpm = PROVIDERS[args.provider]
    api_key = os.environ.get(key_name)
    if not api_key:
        sys.exit(f'No API key found. Add this line to five-for-20-ml/.env:\n    {key_name}=your_key_here')

    model = args.model or default_model
    seconds_between = 60 / (args.rpm or default_rpm)
    client = OpenAI(base_url=base_url, api_key=api_key, max_retries=6, timeout=180)  # retries handle 429s

    if args.list_models:
        list_models(client, args.provider, api_key)
        return

    batch_files = sorted(Path(args.batches).glob('*.txt'))
    if not batch_files:
        sys.exit(f'No prompts in {args.batches}. Run make_matchups.py first.')
    labels_dir = Path(args.labels)
    labels_dir.mkdir(parents=True, exist_ok=True)

    todo = []
    for f in batch_files:
        wanted = set(ID_IN_PROMPT.findall(f.read_text(encoding='utf-8')))
        if len(saved_verdicts(labels_dir / f'{f.stem}.csv', wanted)) < len(wanted):
            todo.append(f)
        done = len(batch_files) - len(todo)
    if args.limit:
        todo = todo[:args.limit]

    print(f'{args.provider} / {model}: {done} batches done, {len(todo)} to go')

    start = time.time()
    last_call = 0
    for n, f in enumerate(todo, start=1):
        prompt = f.read_text(encoding='utf-8')
        wanted = set(ID_IN_PROMPT.findall(prompt))
        out_path = labels_dir / f'{f.stem}.csv'
        found = saved_verdicts(out_path, wanted)

        for _ in range(args.attempts):
            missing = sorted(wanted - set(found))
            if not missing:
                break
            text = prompt
            if found:  # It skipped some last time, so only ask for those
                text += '\nYou already answered some of these. Reply ONLY for these matchup ids: ' + ', '.join(missing) + '\n'

            wait = seconds_between - (time.time() - last_call)
            if wait > 0:
                time.sleep(wait)
            last_call = time.time()

            try:
                extra = {'reasoning_effort': args.reasoning_effort} if args.reasoning_effort else {}
                if args.max_tokens:
                    extra['max_tokens'] = args.max_tokens
                response = client.chat.completions.create(
                    model=model,
                    temperature=0,
                    messages=[{'role': 'user', 'content': text}],
                    **extra,
                )
            except RateLimitError as e:
                print(f'\n{e.message}')
                sys.exit('\nStill rate limited after retries, probably out of free quota for today. Rerun later.')
            except APIConnectionError:
                sys.exit(f"\nCouldn't reach {base_url}. Check your internet and rerun.")
            except APIStatusError as e:
                print(f'\n{f.name}: error {e.status_code}: {e.message}')
                if e.status_code in (400, 413):
                    print('Prompt might be too long for this model. Try make_matchups.py with a smaller --batch-size.')
                if e.status_code in (401, 403, 404):
                    print(f'Check {key_name} and that the model "{model}" exists (--list-models).')
                sys.exit(1)

            found.update(read_verdicts(response.choices[0].message.content or '', wanted))
            out_path.write_text('\n'.join(found[k] for k in sorted(found)) + '\n', encoding='utf-8')

        minutes_left = (time.time() - start) / n * (len(todo) - n) / 60
        status = 'ok' if len(found) == len(wanted) else f'{len(wanted) - len(found)} missing'
        print(f'[{n}/{len(todo)}] {f.name}: {len(found)}/{len(wanted)} {status} (~{minutes_left:.0f} min left)')

    print('\nDone. Next: python3 scripts/merge_labels.py matchups_out/matchups.csv labels/ training_data.csv')


if __name__ == '__main__':
    main()
