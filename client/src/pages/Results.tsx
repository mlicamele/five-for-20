import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { API_URL, fetchCurrentUser } from '../util/util';
import { usePlayers } from '../util/usePlayers';
import type { SavedGame } from '../util/types';
import GameResultView from '../components/GameResultView';
import {
    alertError,
    btnSecondary,
    card,
    page,
    pageCenter,
} from '../util/styles';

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
                <div className={`${card} w-full max-w-sm p-8 text-center`}>
                    <div className={`${alertError} mb-6`}>{error}</div>
                    <Link to="/history" className={btnSecondary}>
                        Back to History
                    </Link>
                </div>
            </div>
        );
    }

    if (!game) {
        return (
            <div className={pageCenter}>
                <div className="text-zinc-500">Loading game...</div>
            </div>
        );
    }

    return (
        <div className={page}>
            <div className="mx-auto max-w-6xl">
                <GameResultView result={game} players={players} me={me} />
            </div>
        </div>
    );
};

export default Results;
