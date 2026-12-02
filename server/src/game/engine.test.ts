import test from 'node:test';
import assert from 'node:assert/strict';
import type { GameState } from './type.ts';
import {
    AWARD_MS,
    BID_MS,
    CHOOSE_MS,
    FIRST_BID_MS,
    POOL_SIZE,
    changeCategory,
    choose,
    closeAward,
    closeChoice,
    closeLot,
    createGame,
    joinGame,
    placeBid,
    rejoinGame,
    startGame,
} from './engine.ts';

const IDS = Array.from({ length: 30 }, (_, i) => `p${i}`);

// Game in the middle of bidding: Lebron vs MJ, p0 on the block
function gameWith(overrides: Partial<GameState> = {}): GameState {
    return {
        code: 'TEST',
        category: 'nba',
        phase: 'bidding',
        seats: [
            { username: 'Lebron', budget: 20, team: [] },
            { username: 'MJ', budget: 20, team: [] },
        ],
        queue: IDS.slice(1),
        current: 'p0',
        highBid: null,
        deadline: 10000,
        skippedInARow: 0,
        chooser: null,
        result: null,
        rejoinRequested: null,
        ...overrides,
    };
}

// Start

test('Second player joining fills the room but waits for host to start', () => {
    const game = joinGame(createGame('TEST', 'nba', 'Lebron', IDS), 'MJ');
    assert.equal(game.phase, 'waiting');
    assert.equal(game.seats.length, 2);
    assert.equal(game.current, null);
    assert.equal(game.deadline, null);
});

test('Cannot join own game or a full game', () => {
    const waiting = createGame('TEST', 'nba', 'Lebron', IDS);
    assert.throws(() => joinGame(waiting, 'Lebron'));
    const full = joinGame(waiting, 'MJ');
    assert.throws(() => joinGame(full, 'SGA'));
});

test('Host can start a full room, non-host cannot', () => {
    const full = joinGame(createGame('TEST', 'nba', 'Lebron', IDS), 'MJ');
    assert.throws(() => startGame(full, 'MJ', 0));
    const started = startGame(full, 'Lebron', 0);
    assert.equal(started.phase, 'bidding');
    assert.ok(started.current);
    assert.equal(started.queue.length, POOL_SIZE - 1);
    assert.equal(started.deadline, FIRST_BID_MS);
});

test('Cannot start with only one player', () => {
    const waiting = createGame('TEST', 'nba', 'Lebron', IDS);
    assert.throws(() => startGame(waiting, 'Lebron', 0));
});

test('Host can change category while waiting', () => {
    const state = createGame('TEST', 'nba', 'Lebron', IDS);
    const changed = changeCategory(state, 'Lebron', 'pokemon', IDS);
    assert.equal(changed.category, 'pokemon');
    assert.equal(changed.queue.length, POOL_SIZE);
});

test('Non-host cannot change category', () => {
    const full = joinGame(createGame('TEST', 'nba', 'Lebron', IDS), 'MJ');
    assert.throws(() => changeCategory(full, 'MJ', 'pokemon', IDS));
});

test('Cannot change category after game has started', () => {
    const started = startGame(
        joinGame(createGame('TEST', 'nba', 'Lebron', IDS), 'MJ'),
        'Lebron',
        0,
    );
    assert.throws(() => changeCategory(started, 'Lebron', 'pokemon', IDS));
});

// Bidding

test('Valid bid becomes high bid and resets clock', () => {
    const game = placeBid(gameWith(), 'Lebron', 3, 5000);
    assert.deepEqual(game.highBid, { username: 'Lebron', amount: 3 });
    assert.equal(game.deadline, 5000 + BID_MS);
});

test('Invalid bids rejected', () => {
    const withBid = placeBid(gameWith(), 'Lebron', 5, 0);
    assert.throws(() => placeBid(withBid, 'MJ', 5, 0)); // Not higher
    assert.throws(() => placeBid(withBid, 'Lebron', 6, 0)); // Outbidding yourself
    assert.throws(() => placeBid(gameWith(), 'Lebron', 21, 0)); // Over budget
    assert.throws(() => placeBid(gameWith(), 'Lebron', 0, 0)); // Under $1
    assert.throws(() => placeBid(gameWith(), 'Lebron', 2.5, 0)); // Not whole dollars
    assert.throws(() => placeBid(gameWith(), 'SGA', 3, 0)); // Not in game
    assert.throws(() => placeBid(gameWith(), 'Lebron', 3, 10000)); // After deadline
});

test('Full team cannot bid', () => {
    const game = gameWith({
        seats: [
            {
                username: 'Lebron',
                budget: 20,
                team: ['x1', 'x2', 'x3', 'x4', 'x5'],
            },
            { username: 'MJ', budget: 20, team: [] },
        ],
    });
    assert.throws(() => placeBid(game, 'Lebron', 1, 0));
});

// Bidding Timer Expires

test('High bidder gets the player and pays', () => {
    const game = closeLot(placeBid(gameWith(), 'Lebron', 7, 0), 100);
    const lebron = game.seats[0];
    assert.deepEqual(lebron?.team, ['p0']);
    assert.equal(lebron?.budget, 13);
    assert.equal(game.current, 'p1'); // Next player up
    assert.equal(game.highBid, null);
});

test('Player nobody bids on goes to the back of the line', () => {
    const game = closeLot(gameWith(), 100);
    assert.equal(game.queue.at(-1), 'p0');
    assert.equal(game.skippedInARow, 1);
    assert.equal(game.current, 'p1');
});

test('After a full lap with no bids, next player is awarded to team with fewer', () => {
    // p0 skipped now, p1 and p2 already skipped, so everyone left has been passed on
    const game = closeLot(
        gameWith({
            queue: ['p1', 'p2'],
            skippedInARow: 2,
            seats: [
                { username: 'Lebron', budget: 20, team: ['x1'] },
                { username: 'MJ', budget: 20, team: [] },
            ],
        }),
        100,
    );
    assert.equal(game.phase, 'awarding');
    assert.equal(game.chooser, 'MJ'); // MJ had fewer
    assert.equal(game.current, 'p1');
    assert.equal(game.skippedInARow, 0);

    const awarded = closeAward(game, 100 + AWARD_MS);
    assert.deepEqual(awarded.seats[1]?.team, ['p1']); // MJ got p1
    assert.equal(awarded.current, 'p2'); // next up for bidding
    assert.equal(awarded.phase, 'bidding');
});

// Full Team

test('When one team fills up, the other is paced the rest of the players for free', () => {
    const almostFull = gameWith({
        seats: [
            { username: 'Lebron', budget: 10, team: ['x1', 'x2', 'x3', 'x4'] },
            { username: 'MJ', budget: 20, team: [] },
        ],
    });
    let game = closeLot(placeBid(almostFull, 'Lebron', 2, 0), 100);
    assert.equal(game.phase, 'awarding');
    assert.equal(game.chooser, 'MJ');
    assert.equal(game.current, 'p1');
    assert.equal(game.deadline, 100 + AWARD_MS);

    const expected = ['p1', 'p2', 'p3', 'p4', 'p5'];
    for (let i = 0; i < 5; i++) {
        assert.equal(game.current, expected[i]);
        game = closeAward(game, 100 + (i + 1) * AWARD_MS);
    }
    assert.equal(game.phase, 'finished');
    assert.equal(game.seats[0]?.team.length, 5);
    assert.deepEqual(game.seats[1]?.team, expected);
    assert.equal(game.seats[1]?.budget, 20); // Check that it was for free
});

// Out of Money / Choosing Phase

test('Spending your last dollar starts the choosing phase', () => {
    const game = closeLot(
        placeBid(
            gameWith({
                seats: [
                    { username: 'Lebron', budget: 4, team: [] },
                    { username: 'MJ', budget: 20, team: [] },
                ],
            }),
            'Lebron',
            4,
            0,
        ),
        100,
    );
    assert.equal(game.phase, 'choosing');
    assert.equal(game.chooser, 'MJ');
    assert.equal(game.current, 'p1');
    assert.equal(game.deadline, 100 + CHOOSE_MS);
});

function choosingGame(): GameState {
    return gameWith({
        phase: 'choosing',
        chooser: 'MJ',
        seats: [
            { username: 'Lebron', budget: 0, team: ['x1'] },
            { username: 'MJ', budget: 12, team: ['y1', 'y2', 'y3'] },
        ],
    });
}

test('Keep adds the player to the chooser, while give sends it to the opponent', () => {
    const kept = choose(choosingGame(), 'MJ', true, 0);
    assert.deepEqual(kept.seats[1]?.team, ['y1', 'y2', 'y3', 'p0']);
    assert.equal(kept.phase, 'choosing');
    assert.equal(kept.current, 'p1');

    const given = choose(choosingGame(), 'MJ', false, 0);
    assert.deepEqual(given.seats[0]?.team, ['x1', 'p0']);
});

test('Only the chooser can choose', () => {
    assert.throws(() => choose(choosingGame(), 'Lebron', true, 0));
});

test('Choose timer closes by randomly awarding the player', () => {
    const result = closeChoice(choosingGame(), 100);
    const lebronHas = result.seats[0]?.team.includes('p0');
    const mjHas = result.seats[1]?.team.includes('p0');
    assert.ok(lebronHas !== mjHas, 'p0 should land on exactly one team');
    assert.equal(result.phase, 'choosing');
    assert.equal(result.current, 'p1');
    assert.equal(result.deadline, 100 + CHOOSE_MS);
});

test('Once the chooser is full, the rest are awarded to the player with no money', () => {
    const afterOne = choose(choosingGame(), 'MJ', true, 0); // MJ 4
    let game = choose(afterOne, 'MJ', true, 0); // MJ 5, triggers awarding
    assert.equal(game.phase, 'awarding');
    assert.equal(game.chooser, 'Lebron');
    for (let i = 0; i < 4; i++) {
        game = closeAward(game, 100 + (i + 1) * AWARD_MS);
    }
    assert.equal(game.phase, 'finished');
    assert.equal(game.seats[1]?.team.length, 5);
    assert.equal(game.seats[0]?.team.length, 5); // Lebron filled for free
});

// Rejoin

function finishedGame(): GameState {
    return gameWith({
        phase: 'finished',
        deadline: null,
        current: null,
        seats: [
            {
                username: 'Lebron',
                budget: 5,
                team: ['p1', 'p2', 'p3', 'p4', 'p5'],
            },
            {
                username: 'MJ',
                budget: 10,
                team: ['p6', 'p7', 'p8', 'p9', 'p10'],
            },
        ],
        result: {
            gameId: 'g1',
            game: {
                winner: 'A',
                pAWins: 0.6,
                quarters: [],
                final: { a: 100, b: 90 },
            },
        },
    });
}

test('First rejoin request marks the requester', () => {
    const game = rejoinGame(finishedGame(), 'Lebron', IDS);
    assert.equal(game.rejoinRequested, 'Lebron');
    assert.equal(game.phase, 'finished');
    assert.ok(game.result);
});

test('Second rejoin from opponent resets to a fresh waiting game', () => {
    const first = rejoinGame(finishedGame(), 'Lebron', IDS);
    const reset = rejoinGame(first, 'MJ', IDS);
    assert.equal(reset.phase, 'waiting');
    assert.equal(reset.result, null);
    assert.equal(reset.rejoinRequested, null);
    assert.equal(reset.seats[0]?.team.length, 0);
    assert.equal(reset.seats[1]?.team.length, 0);
    assert.equal(reset.seats[0]?.budget, 20);
    assert.equal(reset.queue.length, POOL_SIZE);
});

test('Cannot rejoin before game is finished', () => {
    assert.throws(() => rejoinGame(gameWith(), 'Lebron', IDS));
});

test('Cannot rejoin twice as the same player', () => {
    const once = rejoinGame(finishedGame(), 'Lebron', IDS);
    assert.throws(() => rejoinGame(once, 'Lebron', IDS));
});
