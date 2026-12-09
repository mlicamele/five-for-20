import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Socket } from 'socket.io-client';
import { motion } from 'motion/react';
import { createSocket } from '../util/socket';
import { CATEGORIES, categoryLabel, fetchCurrentUser } from '../util/util';
import { usePlayers } from '../util/usePlayers';
import { sortTeamIds } from '../util/sortTeam';
import { useSlowFlag } from '../util/useSlowFlag';
import type { GameState, Player, Seat } from '../util/types';
import PlayerCard from '../components/PlayerCard';
import GameResultView from '../components/GameResultView';
import {
    alertError,
    btnGhost,
    btnPrimary,
    btnSecondary,
    card,
    input,
    label,
    page,
    pageCenter,
} from '../util/styles';

const TEAM_SIZE = 5;
const BID_STEPS = [1, 2, 5];

type DraftRoomProps = {
    mode: 'create' | 'join';
};

type TeamPanelProps = {
    seat: Seat;
    isMe: boolean;
    hasHighBid: boolean;
    players: Record<string, Player>;
};

const TeamPanel = ({ seat, isMe, hasHighBid, players }: TeamPanelProps) => {
    const emptySlots = TEAM_SIZE - seat.team.length;

    return (
        <div
            className={`${card} p-5 transition ${hasHighBid ? 'border-orange-500 shadow-orange-500/10' : ''}`}
        >
            <div className="mb-3 flex items-center justify-between">
                <div className="flex min-w-0 items-center gap-3">
                    <span
                        className={`flex shrink-0 items-center justify-center rounded-full font-bold uppercase h-9 w-9 text-sm ${isMe ? 'bg-orange-500 text-white' : 'bg-zinc-800 text-zinc-400'}`}
                    >
                        {seat.username.charAt(0)}
                    </span>
                    <div className="min-w-0">
                        <h2 className="truncate text-lg font-bold text-white">
                            {seat.username}
                        </h2>
                        <div className="text-xs text-zinc-500">
                            {isMe ? 'You' : 'Opponent'} · {seat.team.length}/
                            {TEAM_SIZE} players
                        </div>
                    </div>
                </div>
                <div className="text-right">
                    <div className="text-2xl font-black text-white tabular-nums">
                        ${seat.budget}
                    </div>
                    <div className="text-[11px] tracking-wider text-zinc-500 uppercase">
                        left
                    </div>
                </div>
            </div>
            <div className="mb-4 h-1 rounded-full bg-zinc-800">
                <motion.div
                    className="h-1 rounded-full bg-emerald-500"
                    animate={{ width: `${(seat.budget / 20) * 100}%` }}
                />
            </div>
            <div className="space-y-2">
                {sortTeamIds(seat.team, players).map((id) => (
                    <motion.div
                        key={id}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        <PlayerCard
                            id={id}
                            player={players[id]}
                            variant="compact"
                        />
                    </motion.div>
                ))}
                {Array.from({ length: emptySlots }, (_, i) => (
                    <div
                        key={`empty-${i}`}
                        className="rounded-lg border border-dashed border-zinc-700 py-3 text-center text-xs text-zinc-500"
                    >
                        Open slot
                    </div>
                ))}
            </div>
        </div>
    );
};

const DraftRoom = ({ mode }: DraftRoomProps) => {
    const { value = '' } = useParams();
    const socketRef = useRef<Socket | null>(null);
    const [state, setState] = useState<GameState | null>(null);
    const [me, setMe] = useState<string | null>(null);
    const [error, setError] = useState('');
    const [customBid, setCustomBid] = useState('');
    const [now, setNow] = useState(() => Date.now());
    const [frozen, setFrozen] = useState(false);
    const players = usePlayers(
        state
            ? [state.current ?? '', ...state.seats.flatMap((seat) => seat.team)]
            : [],
    );

    useEffect(() => {
        fetchCurrentUser().then((user) => setMe(user?.username ?? null));
    }, []);

    useEffect(() => {
        const socket = createSocket();
        socketRef.current = socket;

        socket.on('room:state', (newState: GameState) => {
            setState(newState);
            setError('');
        });
        socket.on('room:error', (data: { message: string }) => {
            setError(data.message);
        });
        socket.on('connect_error', (err) => {
            setError(
                err.message === 'Unauthorized'
                    ? 'You need to be logged in to play'
                    : 'Could not connect to server',
            );
        });

        socket.once('connect', () => {
            if (mode === 'create') {
                socket.emit('room:create', { category: value });
            } else {
                socket.emit('room:join', { code: value });
            }
        });

        socket.connect();

        return () => {
            socket.disconnect();
            socketRef.current = null;
        };
    }, [mode, value]);

    useEffect(() => {
        const interval = setInterval(() => setNow(Date.now()), 100);
        return () => clearInterval(interval);
    }, []);

    const highBidAmount = state?.highBid?.amount;
    const currentPlayerId = state?.current;
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setFrozen(true);
        const timer = setTimeout(() => setFrozen(false), 500);
        return () => clearTimeout(timer);
    }, [highBidAmount, currentPlayerId]);

    const slowConnect = useSlowFlag(!state && !error);

    const start = () => {
        socketRef.current?.emit('room:start');
    };

    const rejoin = () => {
        socketRef.current?.emit('room:rejoin');
    };

    const changeCategory = (category: string) => {
        socketRef.current?.emit('room:changeCategory', { category });
    };

    const placeBid = (amount: number) => {
        socketRef.current?.emit('bid', { amount });
    };

    const handleCustomBid = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        placeBid(Number(customBid));
        setCustomBid('');
    };

    const choose = (keep: boolean) => {
        socketRef.current?.emit('choose', { keep });
    };

    if (!state) {
        return (
            <div className={pageCenter}>
                <div className={`${card} w-full max-w-sm p-8 text-center`}>
                    {error ? (
                        <>
                            <div className={`${alertError} mb-6`}>{error}</div>
                            <Link to="/" className={btnSecondary}>
                                Back to Home
                            </Link>
                        </>
                    ) : (
                        <>
                            <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-zinc-800 border-t-orange-500" />
                            <div className="text-zinc-400">
                                Connecting to room...
                            </div>
                            {slowConnect && (
                                <div className="mt-2 text-sm text-zinc-500">
                                    The server may be waking up — this can take
                                    ~30 seconds.
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        );
    }

    const [seatA, seatB] = state.seats;
    if (state.result && seatA && seatB) {
        return (
            <div className={page}>
                <div className="mx-auto max-w-6xl">
                    {error && (
                        <div className={`${alertError} mb-4`}>{error}</div>
                    )}
                    <GameResultView
                        result={{
                            category: state.category,
                            playerA: seatA.username,
                            playerB: seatB.username,
                            teamA: seatA.team,
                            teamB: seatB.team,
                            moneyLeftA: seatA.budget,
                            moneyLeftB: seatB.budget,
                            winner: state.result.game.winner,
                            quarters: state.result.game.quarters,
                        }}
                        players={players}
                        me={me}
                        rejoinRequested={state.rejoinRequested}
                        onRejoin={rejoin}
                    />
                </div>
            </div>
        );
    }

    const mySeat = state.seats.find((seat) => seat.username === me);
    const highAmount = state.highBid?.amount ?? 0;
    const secondsLeft =
        state.deadline !== null
            ? Math.max(0, (state.deadline - now) / 1000)
            : 0;
    const iHaveHighBid = state.highBid?.username === me;
    const canBid =
        state.phase === 'bidding' &&
        mySeat !== undefined &&
        mySeat.team.length < TEAM_SIZE &&
        !iHaveHighBid &&
        secondsLeft > 0;

    return (
        <div className={page}>
            <div className="mx-auto max-w-6xl">
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900 px-5 py-4">
                    <div>
                        <div className={`${label} mb-0.5`}>Room code</div>
                        <div className="font-mono text-2xl font-black tracking-[0.3em] text-orange-400">
                            {state.code}
                        </div>
                    </div>
                    <div className="flex gap-8 text-right">
                        <div>
                            <div className={`${label} mb-0.5`}>Pool</div>
                            <div className="font-semibold text-white">
                                {categoryLabel(state.category)}
                            </div>
                        </div>
                        <div>
                            <div className={`${label} mb-0.5`}>In queue</div>
                            <div className="font-semibold text-white tabular-nums">
                                {state.queue.length}
                            </div>
                        </div>
                    </div>
                </div>

                {error && <div className={`${alertError} mb-4`}>{error}</div>}

                <div className="grid gap-6 lg:grid-cols-3">
                    {state.seats[0] && (
                        <TeamPanel
                            seat={state.seats[0]}
                            isMe={state.seats[0].username === me}
                            hasHighBid={
                                state.highBid?.username ===
                                state.seats[0].username
                            }
                            players={players}
                        />
                    )}

                    <div className="space-y-4">
                        {state.phase === 'waiting' && (
                            <div className={`${card} p-6 text-center`}>
                                {state.seats[0]?.username === me && (
                                    <div className="mb-4 text-left">
                                        <label className={label}>
                                            Category
                                        </label>
                                        <select
                                            className={input}
                                            value={state.category}
                                            onChange={(e) =>
                                                changeCategory(e.target.value)
                                            }
                                        >
                                            {CATEGORIES.map((c) => (
                                                <option
                                                    key={c.value}
                                                    value={c.value}
                                                >
                                                    {c.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                                {state.seats.length < 2 ? (
                                    <>
                                        <h2 className="text-xl font-bold mb-2">
                                            Waiting for an opponent
                                        </h2>
                                        <p className="text-zinc-400">
                                            Share the code{' '}
                                            <span className="font-mono font-bold">
                                                {state.code}
                                            </span>{' '}
                                            with a friend.
                                        </p>
                                    </>
                                ) : state.seats[0]?.username === me ? (
                                    <>
                                        <h2 className="text-xl font-bold mb-2">
                                            Ready to start
                                        </h2>
                                        <p className="text-zinc-400 mb-3">
                                            Your opponent is in. Click to begin
                                            the draft.
                                        </p>
                                        <button
                                            className={`${btnPrimary} px-6`}
                                            onClick={start}
                                        >
                                            Start Game
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <h2 className="text-xl font-bold mb-2">
                                            Waiting for{' '}
                                            {state.seats[0]?.username} to start
                                        </h2>
                                        <p className="text-zinc-400">
                                            The host will begin the draft any
                                            moment.
                                        </p>
                                    </>
                                )}
                            </div>
                        )}

                        {state.current && (
                            <motion.div
                                key={state.current}
                                initial={{ opacity: 0, y: 30 }}
                                animate={{ opacity: 1, y: 0 }}
                            >
                                <PlayerCard
                                    id={state.current}
                                    player={players[state.current]}
                                />
                            </motion.div>
                        )}

                        {state.phase === 'bidding' && (
                            <div className={`${card} p-4`}>
                                <div className="mb-4 flex items-center justify-between">
                                    <div>
                                        {state.highBid ? (
                                            <>
                                                <div
                                                    className={`${label} mb-0`}
                                                >
                                                    High bid
                                                </div>
                                                <div className="text-lg">
                                                    <span className="font-extrabold text-orange-400">
                                                        ${state.highBid.amount}
                                                    </span>{' '}
                                                    <span className="text-zinc-500">
                                                        by{' '}
                                                        {state.highBid.username}
                                                    </span>
                                                </div>
                                            </>
                                        ) : (
                                            <span className="text-zinc-500">
                                                No bids yet
                                            </span>
                                        )}
                                    </div>
                                    <div
                                        className={`rounded-lg px-2.5 py-1 font-mono text-2xl font-bold tabular-nums ${secondsLeft <= 3 ? 'animate-pulse bg-red-500/10 text-red-400' : 'bg-zinc-800 text-zinc-100'}`}
                                    >
                                        {secondsLeft.toFixed(1)}s
                                    </div>
                                </div>
                                <div className="grid grid-cols-3 gap-2 mb-2">
                                    {BID_STEPS.map((step) => {
                                        const amount = highAmount + step;
                                        const disabled =
                                            !canBid ||
                                            amount > (mySeat?.budget ?? 0) ||
                                            frozen;
                                        return (
                                            <button
                                                key={step}
                                                className={`${btnPrimary} text-base`}
                                                disabled={disabled}
                                                onClick={() => placeBid(amount)}
                                            >
                                                ${amount}
                                            </button>
                                        );
                                    })}
                                </div>
                                <form
                                    className="flex space-x-2"
                                    onSubmit={handleCustomBid}
                                >
                                    <input
                                        className={`${input} flex-1`}
                                        type="number"
                                        min={highAmount + 1}
                                        max={mySeat?.budget ?? 0}
                                        placeholder="Custom bid"
                                        value={customBid}
                                        onChange={(e) =>
                                            setCustomBid(e.target.value)
                                        }
                                        disabled={!canBid}
                                        required
                                    />
                                    <button
                                        className={btnSecondary}
                                        type="submit"
                                        disabled={!canBid || frozen}
                                    >
                                        Bid
                                    </button>
                                </form>
                                {iHaveHighBid && (
                                    <div className="mt-3 text-sm font-medium text-orange-400">
                                        You have the high bid
                                    </div>
                                )}
                            </div>
                        )}

                        {state.phase === 'choosing' && (
                            <div className={`${card} p-5 text-center`}>
                                <div
                                    className={`mb-2 font-mono text-2xl font-bold tabular-nums ${secondsLeft <= 3 ? 'text-red-400' : 'text-zinc-100'}`}
                                >
                                    {secondsLeft.toFixed(1)}s
                                </div>
                                {state.chooser === me ? (
                                    <>
                                        <p className="mb-3 text-zinc-400">
                                            Your opponent is out of money. Keep
                                            this player or give them away?
                                        </p>
                                        <div className="flex justify-center space-x-2">
                                            <button
                                                className={`${btnPrimary} px-6`}
                                                onClick={() => choose(true)}
                                            >
                                                Keep
                                            </button>
                                            <button
                                                className={`${btnGhost} px-6`}
                                                onClick={() => choose(false)}
                                            >
                                                Give
                                            </button>
                                        </div>
                                    </>
                                ) : (
                                    <p className="text-zinc-400">
                                        {state.chooser} is deciding whether to
                                        keep or give this player...
                                    </p>
                                )}
                            </div>
                        )}

                        {state.phase === 'awarding' && (
                            <div className={`${card} p-5 text-center`}>
                                <h2 className="text-lg font-bold">
                                    {state.seats.some(
                                        (s) => s.team.length >= TEAM_SIZE,
                                    )
                                        ? `Awarded to ${state.chooser}`
                                        : `No bids — awarded to ${state.chooser}`}
                                </h2>
                            </div>
                        )}

                        {state.phase === 'finished' && (
                            <div className={`${card} p-6 text-center`}>
                                <h2 className="mb-2 text-xl font-bold">
                                    Teams are set!
                                </h2>
                                <p className="text-zinc-500">
                                    Simulating the game...
                                </p>
                            </div>
                        )}
                    </div>

                    {state.seats[1] ? (
                        <TeamPanel
                            seat={state.seats[1]}
                            isMe={state.seats[1].username === me}
                            hasHighBid={
                                state.highBid?.username ===
                                state.seats[1].username
                            }
                            players={players}
                        />
                    ) : (
                        <div className="flex min-h-48 items-center justify-center rounded-xl border-2 border-dashed border-zinc-700 text-sm text-zinc-500">
                            Waiting for opponent...
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default DraftRoom;
