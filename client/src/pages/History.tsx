import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_URL, categoryLabel, fetchCurrentUser } from '../util/util';
import type { SavedGame } from '../util/types';
import { motion } from 'motion/react';
import {
    alertError,
    alertSuccess,
    btnOrange,
    btnGray,
    card,
    page,
} from '../util/styles';

const History = () => {
    const [games, setGames] = useState<SavedGame[]>([]);
    const [me, setMe] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        fetchCurrentUser().then((user) => setMe(user?.username ?? null));
    }, []);

    useEffect(() => {
        const fetchGames = async () => {
            try {
                const res = await fetch(`${API_URL}/games`, {
                    credentials: 'include',
                });

                const data = await res.json();

                if (!res.ok) {
                    setError(data.error || 'Failed to fetch games');
                    return;
                }

                setGames(data);
            } catch (err) {
                setError(
                    (err as Error).message || 'Could not connect to server',
                );
            } finally {
                setLoading(false);
            }
        };

        fetchGames();
    }, []);

    const handleDelete = async (gameId: string) => {
        setError('');
        setSuccess('');
        try {
            const res = await fetch(`${API_URL}/games/${gameId}`, {
                method: 'DELETE',
                credentials: 'include',
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || 'Failed to remove game');
                return;
            }

            setGames(games.filter((game) => game.id !== gameId));
            setSuccess(data.message || 'Game removed');
        } catch (err) {
            setError((err as Error).message || 'Could not connect to server');
        }
    };

    let wins = 0;
    games.forEach((game) => {
        const winnerName = game.winner === 'A' ? game.playerA : game.playerB;
        if (winnerName === me) {
            wins++;
        }
    });

    return (
        <div className={`${page} flex flex-col items-center`}>
            <div className={`${card} w-full max-w-2xl p-6`}>
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-2xl font-bold">Game History</h2>
                    {games.length > 0 && (
                        <span className="text-zinc-500">
                            {wins}-{games.length - wins} record
                        </span>
                    )}
                </div>
                {games.length > 0 && (
                    <div className="mb-5 grid grid-cols-3 gap-3 text-center">
                        {[
                            { label: 'Games', value: games.length },
                            { label: 'Wins', value: wins },
                            {
                                label: 'Win rate',
                                value: `${Math.round((wins / games.length) * 100)}%`,
                            },
                        ].map((stat) => (
                            <div
                                key={stat.label}
                                className="rounded-lg bg-zinc-50 p-3 ring-1 ring-zinc-900/5"
                            >
                                <div className="text-2xl font-bold tabular-nums">
                                    {stat.value}
                                </div>
                                <div className="text-xs text-zinc-500">
                                    {stat.label}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                {error && <div className={`${alertError} mb-3`}>{error}</div>}
                {success && (
                    <div className={`${alertSuccess} mb-3`}>{success}</div>
                )}
                {loading ? (
                    <div className="space-y-3">
                        {[0, 1, 2].map((i) => (
                            <div
                                key={i}
                                className="h-16 animate-pulse rounded-lg bg-zinc-100"
                            />
                        ))}
                    </div>
                ) : games.length === 0 && !error ? (
                    <div className="rounded-lg border-2 border-dashed border-zinc-200 p-8 text-center text-zinc-400">
                        No games yet.{' '}
                        <Link
                            to="/"
                            className="font-semibold text-orange-600 hover:underline"
                        >
                            Start a draft
                        </Link>
                    </div>
                ) : (
                    <ul className="space-y-3">
                        {games.map((game, index) => {
                            const winnerName =
                                game.winner === 'A'
                                    ? game.playerA
                                    : game.playerB;
                            const won = winnerName === me;
                            return (
                                <motion.li
                                    key={game.id}
                                    className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border-l-4 bg-white p-3 ring-1 ring-zinc-900/5 transition hover:shadow-md ${won ? 'border-l-emerald-500' : 'border-l-red-400'}`}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                >
                                    <div>
                                        <div className="font-semibold">
                                            {game.playerA} vs {game.playerB}
                                        </div>
                                        <div className="text-sm text-zinc-500">
                                            {categoryLabel(game.category)} ·{' '}
                                            {new Date(
                                                game.createdAt,
                                            ).toLocaleString()}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`mr-1 rounded-full px-2.5 py-1 text-sm font-bold tabular-nums ${won ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}
                                        >
                                            {won ? 'W' : 'L'} {game.scoreA}-
                                            {game.scoreB}
                                        </span>
                                        <Link
                                            to={`/results/${game.id}`}
                                            className={`${btnOrange} px-3 py-1.5 text-sm`}
                                        >
                                            View
                                        </Link>
                                        <button
                                            className={`${btnGray} px-3 py-1.5 text-sm`}
                                            onClick={() =>
                                                handleDelete(game.id)
                                            }
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </motion.li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </div>
    );
};

export default History;
