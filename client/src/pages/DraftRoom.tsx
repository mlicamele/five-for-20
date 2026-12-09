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
    btnOrange,
    btnGray,
    btnBlack,
    card,
    input,
    page,
    pageCenter,
} from '../util/styles';

const TEAM_SIZE = 5;
const BID_STEPS = [1, 2, 5];
const STARTING_BUDGET = 20;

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
            className={`${card} border-2 p-4 transition ${hasHighBid ? 'border-orange-500 shadow-orange-200' : 'border-transparent'}`}
        >
            <div className="mb-2 flex items-center justify-between">
                <h2 className="flex min-w-0 items-center gap-2 text-xl font-bold">
                    <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm text-white uppercase ${isMe ? 'bg-orange-500' : 'bg-zinc-900'}`}
                    >
                        {seat.username.charAt(0)}
                    </span>
                    <span className="truncate">{seat.username}</span>
                    {isMe && (
                        <span className="text-sm font-normal text-zinc-500">
                            (you)
                        </span>
                    )}
                </h2>
                <motion.span
                    key={seat.budget}
                    className="text-lg font-bold text-zinc-900 tabular-nums"
                    initial={{ scale: 1.3 }}
                    animate={{ scale: 1 }}
                >
                    ${seat.budget}
                </motion.span>
            </div>
            <div className="mb-1 h-1.5 rounded-full bg-zinc-100">
                <motion.div
                    className="h-1.5 rounded-full bg-orange-500"
                    animate={{
                        width: `${(seat.budget / STARTING_BUDGET) * 100}%`,
                    }}
                />
            </div>
            <div className="mb-3 text-xs text-zinc-500">
                {seat.team.length}/{TEAM_SIZE} players
                {hasHighBid && (
                    <span className="ml-2 font-semibold text-orange-600">
                        · Winning bid
                    </span>
                )}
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
                        className="rounded-lg border-2 border-dashed border-zinc-200 p-2 text-center text-sm text-zinc-400"
                    >
                        Empty slot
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
    const [copied, setCopied] = useState(false);
    const [timerTotal, setTimerTotal] = useState(1);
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

    const deadline = state?.deadline ?? null;
    useEffect(() => {
        if (deadline !== null) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setTimerTotal(Math.max(1, deadline - Date.now()));
        }
    }, [deadline]);

    const slowConnect = useSlowFlag(!state && !error);

    const copyCode = async () => {
        if (!state) {
            return;
        }
        try {
            await navigator.clipboard.writeText(state.code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            setCopied(false);
        }
    };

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
                <div className={`${card} w-96 p-6 text-center`}>
                    {error ? (
                        <>
                            <div className={`${alertError} mb-4`}>{error}</div>
                            <Link to="/" className={btnOrange}>
                                Back to Home
                            </Link>
                        </>
                    ) : (
                        <>
                            <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-zinc-200 border-t-orange-500" />
                            <div className="text-zinc-500">
                                Connecting to room...
                            </div>
                            {slowConnect && (
                                <div className="mt-2 text-sm text-zinc-400">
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
                <div className="max-w-5xl mx-auto">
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
            <div className="max-w-5xl mx-auto">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <span className="text-zinc-500">Room code: </span>
                        <span className="rounded-lg bg-white px-3 py-1 font-mono text-2xl font-bold tracking-widest shadow-sm ring-1 ring-zinc-900/5">
                            {state.code}
                        </span>
                        <button
                            type="button"
                            className="cursor-pointer rounded-lg px-2 py-1 text-sm font-medium text-orange-600 transition hover:bg-orange-50"
                            onClick={copyCode}
                        >
                            {copied ? 'Copied!' : 'Copy'}
                        </button>
                    </div>
                    <div className="rounded-full bg-white px-3 py-1 text-sm text-zinc-500 shadow-sm ring-1 ring-zinc-900/5">
                        {categoryLabel(state.category)} · {state.queue.length}{' '}
                        players left in queue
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
                                        <label className="mb-1 block text-sm text-zinc-600">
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
                                        <div className="mx-auto mb-3 flex w-fit gap-1.5">
                                            {[0, 1, 2].map((i) => (
                                                <motion.span
                                                    key={i}
                                                    className="h-2.5 w-2.5 rounded-full bg-orange-500"
                                                    animate={{ y: [0, -6, 0] }}
                                                    transition={{
                                                        repeat: Infinity,
                                                        duration: 0.8,
                                                        delay: i * 0.15,
                                                    }}
                                                />
                                            ))}
                                        </div>
                                        <h2 className="mb-2 text-xl font-bold">
                                            Waiting for an opponent
                                        </h2>
                                        <p className="text-zinc-600">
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
                                        <p className="text-zinc-600 mb-3">
                                            Your opponent is in. Click to begin
                                            the draft.
                                        </p>
                                        <button
                                            className={`${btnOrange} px-6`}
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
                                        <p className="text-zinc-600">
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
                                <div className="mb-2 flex items-center justify-between">
                                    <div>
                                        {state.highBid ? (
                                            <motion.div
                                                key={state.highBid.amount}
                                                initial={{ opacity: 0, y: -8 }}
                                                animate={{ opacity: 1, y: 0 }}
                                            >
                                                <span className="font-semibold">
                                                    {state.highBid.username}
                                                </span>{' '}
                                                bid{' '}
                                                <span className="font-bold text-orange-600">
                                                    ${state.highBid.amount}
                                                </span>
                                            </motion.div>
                                        ) : (
                                            <span className="text-zinc-500">
                                                No bids yet
                                            </span>
                                        )}
                                    </div>
                                    <div
                                        className={`text-2xl font-bold tabular-nums ${secondsLeft <= 3 ? 'animate-pulse text-red-500' : 'text-zinc-700'}`}
                                    >
                                        {secondsLeft.toFixed(1)}s
                                    </div>
                                </div>
                                <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                                    <div
                                        className={`h-full rounded-full transition-[width] duration-100 ease-linear ${secondsLeft <= 3 ? 'bg-red-500' : 'bg-orange-500'}`}
                                        style={{
                                            width: `${Math.min(100, ((secondsLeft * 1000) / timerTotal) * 100)}%`,
                                        }}
                                    />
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
                                                className={btnOrange}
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
                                        className={btnBlack}
                                        type="submit"
                                        disabled={!canBid || frozen}
                                    >
                                        Bid
                                    </button>
                                </form>
                                {iHaveHighBid && (
                                    <div className="mt-2 text-sm font-medium text-orange-600">
                                        You have the high bid
                                    </div>
                                )}
                            </div>
                        )}

                        {state.phase === 'choosing' && (
                            <div className={`${card} p-4 text-center`}>
                                <div
                                    className={`mb-2 text-2xl font-bold tabular-nums ${secondsLeft <= 3 ? 'animate-pulse text-red-500' : 'text-zinc-700'}`}
                                >
                                    {secondsLeft.toFixed(1)}s
                                </div>
                                {state.chooser === me ? (
                                    <>
                                        <p className="mb-3 text-zinc-600">
                                            Your opponent is out of money. Keep
                                            this player or give them away?
                                        </p>
                                        <div className="flex justify-center space-x-2">
                                            <button
                                                className={`${btnBlack} px-6`}
                                                onClick={() => choose(true)}
                                            >
                                                Keep
                                            </button>
                                            <button
                                                className={`${btnGray} px-6`}
                                                onClick={() => choose(false)}
                                            >
                                                Give
                                            </button>
                                        </div>
                                    </>
                                ) : (
                                    <p className="text-zinc-600">
                                        {state.chooser} is deciding whether to
                                        keep or give this player...
                                    </p>
                                )}
                            </div>
                        )}

                        {state.phase === 'awarding' && (
                            <motion.div
                                className={`${card} p-4 text-center`}
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                            >
                                <h2 className="text-xl font-bold">
                                    {state.seats.some(
                                        (s) => s.team.length >= TEAM_SIZE,
                                    )
                                        ? `Awarded to ${state.chooser}`
                                        : `No bids — awarded to ${state.chooser}`}
                                </h2>
                            </motion.div>
                        )}

                        {state.phase === 'finished' && (
                            <div className={`${card} p-6 text-center`}>
                                <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-zinc-200 border-t-orange-500" />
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
                        <div className="flex min-h-48 items-center justify-center rounded-xl border-2 border-dashed border-zinc-300 bg-white/50 text-zinc-400">
                            Waiting for opponent...
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default DraftRoom;
