# 5 for $20

A live two-player draft game based on the TikTok trend: you and a friend each get $20, players are revealed one at a time, and you bid against each other until you both have a team of five. Pick from NBA players, Pokémon, movie and TV characters, or all of them mixed together. When both teams are full, a trained ML model predicts the winner and the game plays out on screen.

CIS 1962 (JavaScript) final project, Fall 2026, by Michael Licamele and Lucas Zhang.

## Live demo

Deployed at **https://five-for-20.vercel.app/** (frontend on Vercel, backend on Render, Redis Cloud, ML inference via ONNX Runtime).

## Project layout

```
five-for-20/
  client/           React + Vite + React Router + Tailwind frontend
  server/           Express + TypeScript backend (Redis Cloud, JWT auth in an httpOnly cookie)
  five-for-20-ml/   Python pipeline that builds the player data and trains the matchup model
```

The client and server started from our CIS 1962 HW6/HW7 code (auth and profile); the blog features were removed.

## Running locally

Install dependencies (root, client, and server each have their own):

```bash
npm install
cd client && npm install && cd ..
cd server && npm install && cd ..
```

Create the environment files from the examples and fill in the values:

- `server/.env` (see `server/.env.example`): `REDIS_URL`, `JWT_TOKEN_SECRET`, `CLIENT_ORIGIN`, `NODE_ENV`
- `client/.env` (see `client/.env.example`): `VITE_API_URL`

Seed the player data into Redis (one time, before the first run):

```bash
cd server && npm run seed && cd ..
```

Start both the client and server:

```bash
npm run dev
```

The client runs at http://localhost:5173 and the server at http://localhost:3000.

## ML pipeline

See [`five-for-20-ml/README.md`](five-for-20-ml/README.md) for how the player data, LLM-labeled training games, and matchup model were built.

## Tech

- Frontend: React, Vite, React Router, Tailwind, Motion
- Backend: Express, TypeScript, Redis Cloud, JWT in httpOnly cookie, Socket.io
- ML: PyTorch (training), ONNX Runtime (inference in Node), Gemini (labeling training data)
- Deployment: Vercel (client), Render (server), Redis Cloud (DB)

## Changes since the Dec 3 presentation

The frontend was redesigned from the light theme with blue buttons and plain white cards shown in the deck to a dark, warm palette with orange accents, a "5 for $20" logo mark, and a new headline section at the top of the Home page. All listed features remain in place.
