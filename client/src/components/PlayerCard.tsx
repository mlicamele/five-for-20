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
        return (
            <div className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-600">
                {id}
            </div>
        );
    }

    if (variant === 'compact') {
        return (
            <div className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2">
                <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: player.color }}
                >
                    {player.name.charAt(0)}
                </span>
                <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-zinc-100">
                        {player.name}
                    </div>
                    <div className="truncate text-xs text-zinc-500 capitalize">
                        {player.role} · {player.franchise}
                    </div>
                </div>
            </div>
        );
    }

    if (variant === 'stats') {
        return (
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
                <div className="mb-3 flex items-center gap-2.5">
                    <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: player.color }}
                    >
                        {player.name.charAt(0)}
                    </span>
                    <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-zinc-100">
                            {player.name}
                        </div>
                        <div className="truncate text-xs text-zinc-500 capitalize">
                            {player.role} · {player.franchise}
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                    {STAT_NAMES.map((stat) => (
                        <div key={stat} className="text-xs">
                            <div className="mb-1 flex justify-between text-zinc-500 capitalize">
                                <span>{stat}</span>
                                <span className="font-semibold text-zinc-200 tabular-nums">
                                    {player.stats[stat]}
                                </span>
                            </div>
                            <div className="h-1 rounded-full bg-zinc-800">
                                <div
                                    className="h-1 rounded-full bg-orange-500"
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
        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-xl shadow-black/30">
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
                <span className="absolute top-2 right-4 text-6xl font-black text-white/15">
                    {player.name.charAt(0)}
                </span>
            </div>
            <div className="p-5">
                <div className="mb-1 text-xs font-semibold tracking-[0.2em] text-orange-400 uppercase">
                    Now up for bid
                </div>
                <h3 className="mb-3 text-2xl font-extrabold tracking-tight text-white">
                    {player.name}
                </h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                    {player.description}
                </p>
                <div className="mt-4 border-t border-zinc-800 pt-4 text-sm text-zinc-300">
                    <span className="font-semibold text-white">
                        Playstyle:{' '}
                    </span>
                    {player.basketball_traits}
                </div>
            </div>
        </div>
    );
};

export default PlayerCard;
