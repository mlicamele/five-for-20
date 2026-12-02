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
        className={`bg-white p-4 rounded shadow-md border-2 ${showWinner && won ? 'border-yellow-400' : 'border-transparent'}`}
        initial={{ opacity: 0, x: fromLeft ? -80 : 80 }}
        animate={{
            opacity: showWinner && !won ? 0.6 : 1,
            x: 0,
            scale: showWinner && won ? 1.03 : 1,
        }}
        transition={{ type: 'spring', stiffness: 120, damping: 15 }}
    >
        <div className="flex justify-between items-center mb-3">
            <h2 className="text-xl font-bold">{username}</h2>
            <span className="text-sm text-gray-500">${moneyLeft} left</span>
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
            <div className="text-center text-gray-500 mb-4">
                {categoryLabel(result.category)}
                {result.createdAt &&
                    ` · ${new Date(result.createdAt).toLocaleString()}`}
            </div>

            <div className="grid grid-cols-3 gap-6 items-start">
                <TeamColumn
                    username={result.playerA}
                    team={result.teamA}
                    moneyLeft={result.moneyLeftA}
                    players={players}
                    fromLeft
                    won={result.winner === 'A'}
                    showWinner={showWinner}
                />

                <div className="bg-white p-4 rounded shadow-md text-center">
                    <div className="text-sm text-gray-500 mb-1">
                        {showWinner
                            ? 'Final'
                            : step === 0
                              ? 'Tip-off'
                              : `End of Q${step}`}
                    </div>
                    <div className="flex justify-center items-center space-x-4 text-5xl font-bold mb-4">
                        <span>
                            <CountUp value={scoreA} />
                        </span>
                        <span className="text-gray-300">-</span>
                        <span>
                            <CountUp value={scoreB} />
                        </span>
                    </div>

                    <table className="w-full text-sm mb-4">
                        <thead>
                            <tr className="text-gray-500">
                                <th></th>
                                {result.quarters.map((_, i) => (
                                    <th key={i}>Q{i + 1}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {(['a', 'b'] as const).map((side) => (
                                <tr key={side}>
                                    <td className="text-left font-semibold">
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
                                                <span className="text-gray-300">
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
                                className="text-2xl font-bold"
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
                                    className="bg-gray-300 text-white px-4 py-2 rounded opacity-70"
                                    disabled
                                >
                                    Waiting for opponent to accept...
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className="bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded transition cursor-pointer"
                                    onClick={onRejoin}
                                >
                                    {rejoinRequested
                                        ? `Accept ${rejoinRequested}'s rematch`
                                        : 'Rejoin'}
                                </button>
                            ))}
                        <Link
                            to="/history"
                            className="bg-gray-400 hover:bg-gray-500 text-white px-4 py-2 rounded transition"
                        >
                            Back to History
                        </Link>
                        <Link
                            to="/"
                            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded transition"
                        >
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
