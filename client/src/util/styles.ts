// Shared Tailwind class strings so every page uses the same look.

export const page = 'min-h-[calc(100vh-4rem)] px-4 py-8 sm:px-6';

export const pageCenter =
    'flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-4 py-8';

export const card =
    'rounded-xl bg-white shadow-lg shadow-zinc-200/60 ring-1 ring-zinc-200';

const btn =
    'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-sm';

export const btnOrange = `${btn} bg-orange-500 hover:bg-orange-600 disabled:hover:bg-orange-500`;

export const btnBlack = `${btn} bg-zinc-900 hover:bg-zinc-800 disabled:hover:bg-zinc-900`;

export const btnGray = `${btn} bg-zinc-400 hover:bg-zinc-500 disabled:hover:bg-zinc-400`;

export const input =
    'w-full rounded-lg border border-zinc-300 bg-white p-2.5 text-sm transition placeholder:text-zinc-400 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15 focus:outline-none disabled:bg-zinc-100';

export const label = 'mb-1 block text-sm font-medium text-zinc-600';

export const alertError =
    'rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600';

export const alertSuccess =
    'rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700';
