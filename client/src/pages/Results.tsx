import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { API_URL, fetchCurrentUser } from '../util/util';
import { usePlayers } from '../util/usePlayers';
import type { SavedGame } from '../util/types';
import GameResultView from '../components/GameResultView';
import { alertError, btnOrange, card, page, pageCenter } from '../util/styles';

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
            <div className={pageCenter}>
                <div className={`${card} w-96 p-6 text-center`}>
                    <div className={`${alertError} mb-4`}>{error}</div>
                    <Link to="/history" className={btnOrange}>
                        Back to History
                    </Link>
                </div>
            </div>
        );
    }

    if (!game) {
        return (
            <div className={pageCenter}>
                <div className="mb-3 h-8 w-8 animate-spin rounded-full border-4 border-zinc-200 border-t-orange-500" />
                <div className="text-zinc-500">Loading game...</div>
            </div>
        );
    }

    return (
        <div className={page}>
            <div className="max-w-5xl mx-auto">
                <GameResultView result={game} players={players} me={me} />
            </div>
        </div>
    );
};

export default Results;
