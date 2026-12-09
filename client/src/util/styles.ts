// Shared Tailwind class strings so every page uses the same look.

export const page = 'min-h-[calc(100vh-4rem)] px-4 py-10 sm:px-6';

export const pageCenter =
    'flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-4 py-10';

export const card =
    'rounded-2xl border border-zinc-800 bg-zinc-900 shadow-xl shadow-black/30';

const btn =
    'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100';

export const btnPrimary = `${btn} bg-orange-500 text-white hover:bg-orange-400 disabled:hover:bg-orange-500`;

export const btnSecondary = `${btn} bg-zinc-800 text-zinc-100 hover:bg-zinc-700 disabled:hover:bg-zinc-800`;

export const btnGhost = `${btn} border border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:text-white`;

export const input =
    'w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/30 focus:outline-none disabled:opacity-50';

export const label =
    'mb-1.5 block text-xs font-semibold tracking-wider text-zinc-400 uppercase';

export const alertError =
    'rounded-lg border border-red-900 bg-red-950/60 px-3 py-2 text-sm text-red-300';

export const alertSuccess =
    'rounded-lg border border-emerald-900 bg-emerald-950/60 px-3 py-2 text-sm text-emerald-300';

export const eyebrow =
    'text-xs font-semibold tracking-[0.2em] text-orange-400 uppercase';
