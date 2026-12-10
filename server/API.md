# 5 for $20 API

Base URL: `http://localhost:3000` in development.

## Auth

Login sets an httpOnly cookie named `token` (valid for 24 hours). The browser sends it automatically, so
the client never reads or stores the token. Every fetch needs `credentials: 'include'`, and the socket
connection needs `withCredentials: true`.

Routes marked **Login required** return `401 { "error": "Unauthorized" }` if the cookie is missing or
invalid. Other failures return `{ "error": "..." }`; successful mutations return `{ "message": "..." }`.

### `POST /register`

Public. Body: `{ "username", "password", "email" }`.

- Username: 3 to 20 characters, letters and digits only.
- Password: at least 8 characters, with at least one letter and one digit.
- Email: must look like `user@domain.tld`.

Responses: `201` created · `400` missing or invalid fields · `409` username or email taken.

### `POST /login`

Public. Body: `{ "username", "password" }`. On success sets the `token` cookie.

- `200`: `{ "message": "Login successful", "username": "..." }`
- `400`: missing fields · `401`: invalid credentials

### `POST /logout`

Public. Clears the `token` cookie. Always `200`.

### `GET /me`

**Login required.** Returns `{ "username", "role" }` from the token.

## Profile

### `GET /profile`

**Login required.** Returns `{ "username", "email", "role", "description" }` for the logged-in user.

### `PATCH /profile`

**Login required.** Body: any of `{ "email", "description" }`. Returns the updated profile.

- `200`: updated profile
- `400`: `{ "error": "Email is not a valid address" }`
- `409`: `{ "error": "Email already in use" }`

`role` is set once at registration and cannot be changed through this endpoint.

## Players

### `GET /players?category=nba`

Public. `category` is one of `nba`, `pokemon`, `movies_tv`, `all` (default `all`).

- `200`: array of players
- `400`: `{ "error": "Invalid category" }`

Player shape:

```json
{
    "id": "nba_42",
    "category": "nba",
    "name": "...",
    "role": "guard",
    "franchise": "...",
    "color": "#1D428A",
    "stats": { "speed": 8, "rebounding": 4, "playmaking": 9, "finishing": 7, "shooting": 9, "defense": 6 },
    "overall": 82,
    "description": "...",
    "basketball_traits": "..."
}
```

`role` is `"guard" | "wing" | "big"`.

### `GET /players/:id`

Public.

- `200`: one player
- `404`: `{ "error": "Player not found" }`

## Games

All game routes require login, and a user only sees games they played in.

### `GET /games`

- `200`: array of the logged-in user's saved games, newest first.

Saved game shape:

```json
{
    "id": "tz4a98xxat96iws9zmbrgj3a",
    "category": "nba",
    "createdAt": "2026-11-20T09:06:00.000Z",
    "playerA": "testplayer1",
    "playerB": "testplayer2",
    "teamA": ["nba_01", "nba_44", "nba_70", "nba_26", "nba_65"],
    "teamB": ["nba_47", "nba_68", "nba_69", "nba_63", "nba_13"],
    "moneyLeftA": 0,
    "moneyLeftB": 12,
    "pAWins": 0.476,
    "winner": "A",
    "scoreA": 107,
    "scoreB": 106,
    "quarters": [{ "a": 23, "b": 26 }, { "a": 28, "b": 21 }, { "a": 30, "b": 32 }, { "a": 26, "b": 27 }]
}
```

### `GET /games/:id`

- `200`: one saved game
- `403`: `{ "error": "You did not play in this game" }`
- `404`: `{ "error": "Game not found" }`

### `DELETE /games/:id`

Removes the game from the caller's history only; the other player keeps it.

- `200`: `{ "message": "Game removed from your history" }`
- `404`: `{ "error": "Game not found in your history" }`

## Socket.IO (live games)

Same origin and port as HTTP. Connect with `withCredentials: true`. The `token` cookie authenticates
the socket, and an unauthenticated connection is rejected with `Error: Unauthorized`.

### Client → server

| Event                 | Payload                 | Notes                                                                                            |
| --------------------- | ----------------------- | ------------------------------------------------------------------------------------------------ |
| `room:create`         | `{ category?: string }` | Creates a room (default category `"all"`); caller becomes host.                                  |
| `room:join`           | `{ code: string }`      | Joins a room by its 4-char code (case-insensitive). Does not start the game.                     |
| `room:start`          | none                    | Host starts the game once both players are in. Phase goes from `waiting` to `bidding`.           |
| `room:changeCategory` | `{ category: string }`  | Host switches the room's category while still in `waiting`.                                      |
| `room:rejoin`         | none                    | After a finished game, either player can request a rematch. First click waits, second starts it. |
| `bid`                 | `{ amount: number }`    | Places a bid on the current player during the `bidding` phase.                                   |
| `choose`              | `{ keep: boolean }`     | Keep or give the current player during the `choosing` phase.                                     |

### Server → client

- `room:state`: full `GameState` snapshot. Emitted to every socket in the room on every change.
- `room:error`: `{ message: string }`. Emitted to the socket whose action failed, or to the whole
    room when the opponent disconnects mid-game.

Common `room:error` messages (useful for the UI):

- `"You are already in a room"`: socket tried `room:create` or `room:join` while already in one.
- `"Invalid category"`: unknown category on `room:create`.
- `"This room does not exist. It may have ended or expired."`: `room:join` with a code that doesn't exist.
- `"Bidding on this player has closed"`: bid arrived after the deadline.
- `"Bid must be more than $X"`: bid was not higher than the current high bid.
- `"You only have $X left"`: bid exceeds remaining budget.
- `"Bids must be whole dollars, at least $1"`: non-integer or sub-$1 bid.
- `"You already have the high bid"`: redundant bid on top of your own.
- `"It is not your turn to choose"`: `choose` sent by the non-chooser during the `choosing` phase.
- `"Your opponent left, so the game was ended"`: broadcast to the room on mid-game disconnect.

If a player disconnects before the game finishes, the room is closed, the other socket receives the
"opponent left" `room:error`, and nothing is saved. Disconnects after `phase === 'finished'` are
ignored, and the finished room stays in memory for 10 minutes so the result stays visible.

`GameState` shape:

```ts
{
    code: string;           // 4-char room code
    category: string;
    phase: "waiting" | "bidding" | "choosing" | "awarding" | "finished";
    seats: { username: string; budget: number; team: string[] }[];
    queue: string[];        // player ids still to auction
    current: string | null; // player id currently up
    highBid: { username: string; amount: number } | null;
    deadline: number | null;   // ms epoch; bidding timer
    skippedInARow: number;
    chooser: string | null;    // username deciding keep/give (or receiving in awarding phase)
    result: { gameId: string; game: GameResult } | null; // set once simulated
    rejoinRequested: string | null; // username who requested a rematch, waiting for opponent
}
```

`GameResult` shape (inside `result.game` once the game finishes):

```ts
{
    winner: "A" | "B";     // A is seats[0], the room creator
    pAWins: number;        // model's probability that A wins, 0..1
    quarters: { a: number; b: number }[]; // length 4
    final: { a: number; b: number };
}
```

When both teams reach 5 players the server simulates the game, saves it, and emits a final `room:state`
with `result` populated.
