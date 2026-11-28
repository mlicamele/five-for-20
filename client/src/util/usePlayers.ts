import { useEffect, useRef, useState } from 'react';
import { API_URL } from './util';
import type { Player } from './types';

export function usePlayers(ids: string[]) {
    const [players, setPlayers] = useState<Record<string, Player>>({});
    const requested = useRef(new Set<string>());
    const idsKey = ids.join(',');

    useEffect(() => {
        const missing = idsKey
            .split(',')
            .filter((id) => id && !requested.current.has(id));
        if (missing.length === 0) {
            return;
        }
        missing.forEach((id) => requested.current.add(id));

        const fetchPlayers = async () => {
            const results = await Promise.all(
                missing.map(async (id) => {
                    try {
                        const res = await fetch(`${API_URL}/players/${id}`);
                        return res.ok ? ((await res.json()) as Player) : null;
                    } catch {
                        return null;
                    }
                }),
            );

            missing.forEach((id, i) => {
                if (!results[i]) {
                    requested.current.delete(id);
                }
            });

            setPlayers((prev) => {
                const next = { ...prev };
                results.forEach((player) => {
                    if (player) {
                        next[player.id] = player;
                    }
                });
                return next;
            });
        };

        fetchPlayers();
    }, [idsKey]);

    return players;
}
