import type { Player } from '../util/types';

type PlayerCardProps = {
    player: Player | undefined;
    id: string;
    variant?: 'full' | 'compact' | 'stats';
};

const STAT_NAMES: (keyof Player['stats'])[] = [
    'speed',
    'rebounding',
    'playmaking',
    'finishing',
    'shooting',
    'defense',
];

const PlayerCard = ({ player, id, variant = 'full' }: PlayerCardProps) => {
    if (!player) {
        return <div className="p-2 border rounded text-gray-500">{id}</div>;
    }

    if (variant === 'compact') {
        return (
            <div
                className="p-2 border-l-4 bg-gray-50"
                style={{ borderLeftColor: player.color }}
            >
                <div className="font-semibold">{player.name}</div>
                <div className="text-xs text-gray-500 capitalize">
                    {player.role} · {player.franchise}
                </div>
            </div>
        );
    }

    if (variant === 'stats') {
        return (
            <div
                className="p-2 border-l-4 bg-gray-50"
                style={{ borderLeftColor: player.color }}
            >
                <div className="font-semibold">{player.name}</div>
                <div className="text-xs text-gray-500 capitalize mb-1">
                    {player.role} · {player.franchise}
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                    {STAT_NAMES.map((stat) => (
                        <div key={stat} className="text-xs">
                            <div className="flex justify-between capitalize">
                                <span>{stat}</span>
                                <span className="font-semibold">
                                    {player.stats[stat]}
                                </span>
                            </div>
                            <div className="h-1 bg-gray-200 rounded">
                                <div
                                    className="h-1 bg-blue-500 rounded"
                                    style={{
                                        width: `${player.stats[stat] * 10}%`,
                                    }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div
            className="p-4 border-t-8 rounded shadow bg-white"
            style={{ borderTopColor: player.color }}
        >
            <h3 className="text-2xl font-bold">{player.name}</h3>
            <div className="text-sm text-gray-500 capitalize mb-2">
                {player.role} · {player.franchise}
            </div>
            <p className="text-gray-700">{player.description}</p>
            <p className="text-gray-700 mt-2">
                <span className="font-semibold">Playstyle:</span>{' '}
                {player.basketball_traits}
            </p>
        </div>
    );
};

export default PlayerCard;
