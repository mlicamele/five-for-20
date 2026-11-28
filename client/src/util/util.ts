export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export const CATEGORIES = [
    { value: 'nba', label: 'NBA' },
    { value: 'pokemon', label: 'Pokemon' },
    { value: 'movies_tv', label: 'Children Movies/Shows' },
    { value: 'all', label: 'All of the Above' },
];

export const categoryLabel = (category: string) =>
    CATEGORIES.find((c) => c.value === category)?.label ?? category;

export const fetchCurrentUser = async () => {
    try {
        const res = await fetch(`${API_URL}/me`, {
            credentials: 'include',
        });
        return res.ok
            ? ((await res.json()) as { username: string; role: string })
            : null;
    } catch {
        return null;
    }
};
