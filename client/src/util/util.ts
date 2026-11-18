export const fetchCurrentUser = async () => {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/me`, {
      credentials: "include",
    });
    return res.ok
      ? ((await res.json()) as { username: string; role: string })
      : null;
  } catch {
    return null;
  }
};