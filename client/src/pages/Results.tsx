import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { API_URL, fetchCurrentUser } from '../util/util';
import { usePlayers } from '../util/usePlayers';
import type { SavedGame } from '../util/types';
import GameResultView from '../components/GameResultView';

const Results = () => {
    const { id } = useParams();
    const [game, setGame] = useState<SavedGame | null>(null);
    const [me, setMe] = useState<string | null>(null);
    const [error, setError] = useState('');
    const players = usePlayers(game ? [...game.teamA, ...game.teamB] : []);

    useEffect(() => {
        fetchCurrentUser().then((user) => setMe(user?.username ?? null));
    }, []);

    useEffect(() => {
        const fetchGame = async () => {
            try {
                const res = await fetch(`${API_URL}/games/${id}`, {
                    credentials: 'include',
                });

                const data = await res.json();

                if (!res.ok) {
                    setError(data.error || 'Failed to load game');
                    return;
                }

                setGame(data);
            } catch (err) {
                setError(
                    (err as Error).message || 'Could not connect to server',
                );
            }
        };

        fetchGame();
    }, [id]);

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
                <div className="bg-white p-6 rounded shadow-md w-96 text-center">
                    <div className="text-red-500 mb-4">{error}</div>
                    <Link
                        to="/history"
                        className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
                    >
                        Back to History
                    </Link>
                </div>
            </div>
        );
    }

    if (!game) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
                <div className="text-gray-500">Loading game...</div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-100 p-6">
            <div className="max-w-5xl mx-auto">
                <GameResultView result={game} players={players} me={me} />
            </div>
        </div>
    );
};

export default Results;
