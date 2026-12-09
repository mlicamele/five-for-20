import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    AnimatePresence,
    animate,
    motion,
    useMotionValue,
    useTransform,
} from 'motion/react';
import { categoryLabel } from '../util/util';
import { sortTeamIds } from '../util/sortTeam';
import type { Player, Quarter } from '../util/types';
import PlayerCard from './PlayerCard';
import { btnBlack, btnGray, btnOrange, card } from '../util/styles';

const QUARTER_MS = 1800;

export type ResultData = {
    category: string;
    createdAt?: string;
    playerA: string;
    playerB: string;
    teamA: string[];
    teamB: string[];
    moneyLeftA: number;
    moneyLeftB: number;
    winner: 'A' | 'B';
    quarters: Quarter[];
};

type GameResultViewProps = {
    result: ResultData;
    players: Record<string, Player>;
    me: string | null;
    rejoinRequested?: string | null;
    onRejoin?: () => void;
};

const CountUp = ({ value }: { value: number }) => {
    const count = useMotionValue(0);
    const rounded = useTransform(() => Math.round(count.get()));

    useEffect(() => {
        const controls = animate(count, value, { duration: 1 });
        return () => controls.stop();
    }, [count, value]);

    return <motion.span>{rounded}</motion.span>;
};

type TeamColumnProps = {
    username: string;
    team: string[];
    moneyLeft: number;
    players: Record<string, Player>;
    fromLeft: boolean;
    won: boolean;
    showWinner: boolean;
};

const TeamColumn = ({
    username,
    team,
    moneyLeft,
    players,
    fromLeft,
    won,
    showWinner,
}: TeamColumnProps) => (
    <motion.div
        className={`${card} border-2 p-4 ${showWinner && won ? 'border-orange-500 shadow-orange-200' : 'border-transparent'}`}
        initial={{ opacity: 0, x: fromLeft ? -80 : 80 }}
        animate={{
            opacity: showWinner && !won ? 0.6 : 1,
            x: 0,
            scale: showWinner && won ? 1.03 : 1,
        }}
        transition={{ type: 'spring', stiffness: 120, damping: 15 }}
    >
        <div className="flex justify-between items-center mb-3">
            <h2 className="flex min-w-0 items-center gap-2 text-xl font-bold">
                <span className="truncate">{username}</span>
                {showWinner && won && (
                    <motion.span
                        className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-700"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                    >
                        🏆 Winner
                    </motion.span>
                )}
            </h2>
            <span className="shrink-0 text-sm text-zinc-500">
                ${moneyLeft} left
            </span>
        </div>
        <div className="space-y-2">
            {sortTeamIds(team, players).map((id, i) => (
                <motion.div
                    key={id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + i * 0.1 }}
                >
                    <PlayerCard id={id} player={players[id]} variant="stats" />
                </motion.div>
            ))}
        </div>
    </motion.div>
);

const GameResultView = ({
    result,
    players,
    me,
    rejoinRequested,
    onRejoin,
}: GameResultViewProps) => {
    const [step, setStep] = useState(0);

    const quarterCount = result.quarters.length;
    useEffect(() => {
        if (step > quarterCount) {
            return;
        }
        const timer = setTimeout(() => setStep((s) => s + 1), QUARTER_MS);
        return () => clearTimeout(timer);
    }, [quarterCount, step]);

    const played = result.quarters.slice(0, step);
    let scoreA = 0;
    let scoreB = 0;
    played.forEach((q) => {
        scoreA += q.a;
        scoreB += q.b;
    });

    const showWinner = step > result.quarters.length;
    const winnerName = result.winner === 'A' ? result.playerA : result.playerB;

    let headline = `${winnerName} wins!`;
    if (me === winnerName) {
        headline = 'You win!';
    } else if (me === result.playerA || me === result.playerB) {
        headline = `${winnerName} wins. Better luck next time!`;
    }

    return (
        <>
            <div className="mb-4 text-center text-zinc-500">
                {categoryLabel(result.category)}
                {result.createdAt &&
                    ` · ${new Date(result.createdAt).toLocaleString()}`}
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-3">
                <TeamColumn
                    username={result.playerA}
                    team={result.teamA}
                    moneyLeft={result.moneyLeftA}
                    players={players}
                    fromLeft
                    won={result.winner === 'A'}
                    showWinner={showWinner}
                />

                <div className={`${card} p-5 text-center lg:sticky lg:top-24`}>
                    <div className="mb-3 flex justify-center gap-1.5">
                        {result.quarters.map((_, i) => (
                            <span
                                key={i}
                                className={`h-1.5 w-8 rounded-full transition-colors duration-500 ${i < step ? 'bg-orange-500' : 'bg-zinc-200'}`}
                            />
                        ))}
                    </div>
                    <div className="mb-1 text-sm font-medium tracking-wide text-zinc-500 uppercase">
                        {showWinner
                            ? 'Final'
                            : step === 0
                              ? 'Tip-off'
                              : `End of Q${step}`}
                    </div>
                    <div className="mb-4 flex items-center justify-center space-x-4 text-5xl font-extrabold tabular-nums">
                        <span
                            className={
                                showWinner && result.winner === 'A'
                                    ? 'text-orange-500'
                                    : ''
                            }
                        >
                            <CountUp value={scoreA} />
                        </span>
                        <span className="text-zinc-300">-</span>
                        <span
                            className={
                                showWinner && result.winner === 'B'
                                    ? 'text-orange-500'
                                    : ''
                            }
                        >
                            <CountUp value={scoreB} />
                        </span>
                    </div>

                    <table className="mb-4 w-full text-sm tabular-nums">
                        <thead>
                            <tr className="border-b border-zinc-200 text-zinc-500">
                                <th></th>
                                {result.quarters.map((_, i) => (
                                    <th key={i}>Q{i + 1}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {(['a', 'b'] as const).map((side) => (
                                <tr key={side}>
                                    <td className="max-w-24 truncate py-1.5 text-left font-semibold">
                                        {side === 'a'
                                            ? result.playerA
                                            : result.playerB}
                                    </td>
                                    {result.quarters.map((q, i) => (
                                        <td key={i}>
                                            {i < step ? (
                                                <motion.span
                                                    initial={{
                                                        opacity: 0,
                                                        y: -10,
                                                    }}
                                                    animate={{
                                                        opacity: 1,
                                                        y: 0,
                                                    }}
                                                >
                                                    {q[side]}
                                                </motion.span>
                                            ) : (
                                                <span className="text-zinc-300">
                                                    -
                                                </span>
                                            )}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <AnimatePresence>
                        {showWinner && (
                            <motion.h2
                                className={`text-2xl font-bold ${me === winnerName ? 'text-orange-500' : ''}`}
                                initial={{ opacity: 0, scale: 0.5 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.5 }}
                                transition={{
                                    type: 'spring',
                                    stiffness: 200,
                                    damping: 12,
                                }}
                            >
                                {headline}
                            </motion.h2>
                        )}
                    </AnimatePresence>

                    <div className="flex justify-center flex-wrap gap-2 mt-4">
                        {onRejoin &&
                            (rejoinRequested === me ? (
                                <button
                                    type="button"
                                    className={btnGray}
                                    disabled
                                >
                                    Waiting for opponent to accept...
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className={btnBlack}
                                    onClick={onRejoin}
                                >
                                    {rejoinRequested
                                        ? `Accept ${rejoinRequested}'s rematch`
                                        : 'Rejoin'}
                                </button>
                            ))}
                        <Link to="/history" className={btnGray}>
                            Back to History
                        </Link>
                        <Link to="/" className={btnOrange}>
                            Home
                        </Link>
                    </div>
                </div>

                <TeamColumn
                    username={result.playerB}
                    team={result.teamB}
                    moneyLeft={result.moneyLeftB}
                    players={players}
                    fromLeft={false}
                    won={result.winner === 'B'}
                    showWinner={showWinner}
                />
            </div>
        </>
    );
};

export default GameResultView;
