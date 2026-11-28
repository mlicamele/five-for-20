import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_URL, categoryLabel, fetchCurrentUser } from '../util/util';
import type { SavedGame } from '../util/types';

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
        <div className="flex flex-col items-center min-h-screen bg-gray-100 p-6">
            <div className="bg-white p-6 rounded shadow-md w-full max-w-2xl">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold">Game History</h2>
                    {games.length > 0 && (
                        <span className="text-gray-500">
                            {wins}-{games.length - wins} record
                        </span>
                    )}
                </div>
                {error && <div className="text-red-500 mb-2">{error}</div>}
                {success && (
                    <div className="text-green-500 mb-2">{success}</div>
                )}
                {loading ? (
                    <div className="text-gray-500">Loading games...</div>
                ) : games.length === 0 && !error ? (
                    <div className="text-gray-400">
                        No games yet.{' '}
                        <Link to="/" className="text-blue-500 hover:underline">
                            Start a draft
                        </Link>
                    </div>
                ) : (
                    <ul className="space-y-3">
                        {games.map((game) => {
                            const winnerName =
                                game.winner === 'A'
                                    ? game.playerA
                                    : game.playerB;
                            const won = winnerName === me;
                            return (
                                <li
                                    key={game.id}
                                    className="flex items-center justify-between p-3 border rounded"
                                >
                                    <div>
                                        <div className="font-semibold">
                                            {game.playerA} vs {game.playerB}
                                        </div>
                                        <div className="text-sm text-gray-500">
                                            {categoryLabel(game.category)} ·{' '}
                                            {new Date(
                                                game.createdAt,
                                            ).toLocaleString()}
                                        </div>
                                    </div>
                                    <div className="flex items-center space-x-3">
                                        <span
                                            className={`font-bold ${won ? 'text-green-600' : 'text-red-500'}`}
                                        >
                                            {won ? 'W' : 'L'} {game.scoreA}-
                                            {game.scoreB}
                                        </span>
                                        <Link
                                            to={`/results/${game.id}`}
                                            className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded transition"
                                        >
                                            View
                                        </Link>
                                        <button
                                            className="bg-gray-400 hover:bg-gray-500 text-white px-3 py-1 rounded transition cursor-pointer"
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
