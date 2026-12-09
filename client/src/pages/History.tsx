import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_URL, categoryLabel, fetchCurrentUser } from '../util/util';
import type { SavedGame } from '../util/types';
import {
    alertError,
    alertSuccess,
    btnGhost,
    btnSecondary,
    card,
    label,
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
        <div className={page}>
            <div className="mx-auto w-full max-w-3xl">
                <div className="mb-6 flex items-end justify-between">
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight">
                            Game History
                        </h2>
                        <p className="text-sm text-zinc-500">
                            Your past drafts and results.
                        </p>
                    </div>
                    {games.length > 0 && (
                        <div className={`${card} px-4 py-2 text-right`}>
                            <div className={`${label} mb-0`}>Record</div>
                            <div className="text-lg font-bold tabular-nums">
                                {wins}-{games.length - wins}
                            </div>
                        </div>
                    )}
                </div>
                {error && <div className={`${alertError} mb-4`}>{error}</div>}
                {success && (
                    <div className={`${alertSuccess} mb-4`}>{success}</div>
                )}
                {loading ? (
                    <div className="text-zinc-500">Loading games...</div>
                ) : games.length === 0 && !error ? (
                    <div className={`${card} p-10 text-center text-zinc-500`}>
                        No games yet.{' '}
                        <Link
                            to="/"
                            className="font-semibold text-orange-400 hover:underline"
                        >
                            Start a draft
                        </Link>
                    </div>
                ) : (
                    <ul className={`${card} divide-y divide-zinc-800`}>
                        {games.map((game) => {
                            const winnerName =
                                game.winner === 'A'
                                    ? game.playerA
                                    : game.playerB;
                            const won = winnerName === me;
                            return (
                                <li
                                    key={game.id}
                                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                                >
                                    <div>
                                        <div className="font-semibold">
                                            {game.playerA} vs {game.playerB}
                                        </div>
                                        <div className="text-xs text-zinc-500">
                                            {categoryLabel(game.category)} ·{' '}
                                            {new Date(
                                                game.createdAt,
                                            ).toLocaleString()}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`mr-2 rounded-md px-2 py-1 text-sm font-bold tabular-nums ${won ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}
                                        >
                                            {won ? 'W' : 'L'} {game.scoreA}-
                                            {game.scoreB}
                                        </span>
                                        <Link
                                            to={`/results/${game.id}`}
                                            className={`${btnSecondary} px-3 py-1.5`}
                                        >
                                            View
                                        </Link>
                                        <button
                                            className={`${btnGhost} px-3 py-1.5`}
                                            onClick={() =>
                                                handleDelete(game.id)
                                            }
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </div>
    );
};

export default History;
