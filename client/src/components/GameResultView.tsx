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
import {
    btnGhost,
    btnPrimary,
    btnSecondary,
    card,
    label,
} from '../util/styles';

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
        className={`${card} p-5 ${showWinner && won ? 'border-orange-500' : ''}`}
        initial={{ opacity: 0, x: fromLeft ? -80 : 80 }}
        animate={{
            opacity: showWinner && !won ? 0.6 : 1,
            x: 0,
            scale: showWinner && won ? 1.03 : 1,
        }}
        transition={{ type: 'spring', stiffness: 120, damping: 15 }}
    >
        <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 truncate text-lg font-bold text-white">
                {username}
                {showWinner && won && (
                    <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[11px] font-bold tracking-wider text-zinc-950 uppercase">
                        Winner
                    </span>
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
            <div className="mb-6 text-center text-sm text-zinc-500">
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

                <div className="rounded-2xl border border-zinc-800 bg-gradient-to-b from-zinc-900 to-zinc-950 p-6 text-center shadow-2xl shadow-black/40 lg:sticky lg:top-24">
                    <div className={`${label} mb-2`}>
                        {showWinner
                            ? 'Final'
                            : step === 0
                              ? 'Tip-off'
                              : `End of Q${step}`}
                    </div>
                    <div className="mb-6 flex items-center justify-center gap-5 font-mono text-6xl font-black tracking-tight text-white tabular-nums">
                        <span>
                            <CountUp value={scoreA} />
                        </span>
                        <span className="text-zinc-600">–</span>
                        <span>
                            <CountUp value={scoreB} />
                        </span>
                    </div>

                    <table className="mb-6 w-full text-sm tabular-nums">
                        <thead>
                            <tr className="border-b border-zinc-800 text-xs text-zinc-500">
                                <th></th>
                                {result.quarters.map((_, i) => (
                                    <th key={i} className="pb-2 font-semibold">
                                        Q{i + 1}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {(['a', 'b'] as const).map((side) => (
                                <tr
                                    key={side}
                                    className="border-b border-zinc-800 last:border-0"
                                >
                                    <td className="max-w-24 truncate py-2 text-left font-semibold">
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
                                                <span className="text-zinc-600">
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
                                className={`text-2xl font-extrabold tracking-tight ${me === winnerName ? 'text-orange-400' : ''}`}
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

                    <div className="mt-6 flex flex-wrap justify-center gap-2">
                        {onRejoin &&
                            (rejoinRequested === me ? (
                                <button
                                    type="button"
                                    className={btnGhost}
                                    disabled
                                >
                                    Waiting for opponent to accept...
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className={btnPrimary}
                                    onClick={onRejoin}
                                >
                                    {rejoinRequested
                                        ? `Accept ${rejoinRequested}'s rematch`
                                        : 'Rejoin'}
                                </button>
                            ))}
                        <Link to="/history" className={btnGhost}>
                            History
                        </Link>
                        <Link to="/" className={btnSecondary}>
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
