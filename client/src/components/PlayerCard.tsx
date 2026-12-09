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

const Initial = ({ player, size }: { player: Player; size: string }) => (
    <span
        className={`flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-sm ${size}`}
        style={{ backgroundColor: player.color }}
    >
        {player.name.charAt(0)}
    </span>
);

const PlayerCard = ({ player, id, variant = 'full' }: PlayerCardProps) => {
    if (!player) {
        return (
            <div className="animate-pulse rounded-lg border border-zinc-200 bg-zinc-50 p-2 text-sm text-zinc-400">
                {id}
            </div>
        );
    }

    if (variant === 'compact') {
        return (
            <div
                className="flex items-center gap-2.5 rounded-lg border-l-4 bg-zinc-50 p-2 transition hover:bg-zinc-100"
                style={{ borderLeftColor: player.color }}
            >
                <Initial player={player} size="h-7 w-7 text-xs" />
                <div className="min-w-0">
                    <div className="truncate font-semibold">{player.name}</div>
                    <div className="truncate text-xs text-zinc-500 capitalize">
                        {player.role} · {player.franchise}
                    </div>
                </div>
            </div>
        );
    }

    if (variant === 'stats') {
        return (
            <div
                className="rounded-lg border-l-4 bg-zinc-50 p-2.5"
                style={{ borderLeftColor: player.color }}
            >
                <div className="mb-2 flex items-center gap-2">
                    <Initial player={player} size="h-7 w-7 text-xs" />
                    <div className="min-w-0">
                        <div className="truncate font-semibold">
                            {player.name}
                        </div>
                        <div className="truncate text-xs text-zinc-500 capitalize">
                            {player.role} · {player.franchise}
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                    {STAT_NAMES.map((stat) => (
                        <div key={stat} className="text-xs">
                            <div className="flex justify-between text-zinc-600 capitalize">
                                <span>{stat}</span>
                                <span className="font-semibold text-zinc-800 tabular-nums">
                                    {player.stats[stat]}
                                </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-zinc-200">
                                <div
                                    className={`h-1.5 rounded-full ${player.stats[stat] >= 8 ? 'bg-orange-500' : player.stats[stat] >= 5 ? 'bg-zinc-800' : 'bg-zinc-300'}`}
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
        <div className="overflow-hidden rounded-xl bg-white shadow-lg shadow-zinc-200/60 ring-1 ring-zinc-200">
            <div
                className="relative flex h-28 items-end justify-between px-5 pb-3"
                style={{
                    background: `linear-gradient(135deg, ${player.color}, #18181b)`,
                }}
            >
                <span className="rounded-full bg-black/30 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-white uppercase">
                    {player.role}
                </span>
                <span className="text-xs font-semibold text-white/80">
                    {player.franchise}
                </span>
                <span className="absolute top-2 right-4 text-6xl font-black text-white/20">
                    {player.name.charAt(0)}
                </span>
            </div>
            <div className="p-5">
                <div className="mb-1 text-xs font-semibold tracking-[0.2em] text-orange-500 uppercase">
                    Now up for bid
                </div>
                <h3 className="mb-2 text-2xl font-extrabold tracking-tight">
                    {player.name}
                </h3>
                <p className="text-sm leading-relaxed text-zinc-600">
                    {player.description}
                </p>
                <div className="mt-4 border-t border-zinc-200 pt-4 text-sm text-zinc-700">
                    <span className="font-semibold text-zinc-900">
                        Playstyle:{' '}
                    </span>
                    {player.basketball_traits}
                </div>
            </div>
        </div>
    );
};

export default PlayerCard;
