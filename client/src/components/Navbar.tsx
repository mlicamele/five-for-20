import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { API_URL, fetchCurrentUser } from '../util/util';
import { btnPrimary } from '../util/styles';

const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-2 text-sm font-medium transition ${
        isActive ? 'text-white' : 'text-zinc-400 hover:text-white'
    }`;

const Navbar = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [currentUser, setCurrentUser] = useState<string | null>(null);
    const loggedIn = currentUser !== null;

    useEffect(() => {
        fetchCurrentUser().then((user) =>
            setCurrentUser(user?.username ?? null),
        );
    }, [location.pathname]);

    const handleLogout = async () => {
        await fetch(`${API_URL}/logout`, {
            method: 'POST',
            credentials: 'include',
        });

        setCurrentUser(null);

        if (location.pathname === '/') {
            window.location.reload();
        } else {
            navigate('/');
        }
    };

    return (
        <nav className="sticky top-0 z-20 h-16 border-b border-zinc-800 bg-zinc-950">
            <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 sm:px-6">
                <Link to="/" className="group flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500 text-sm font-black text-zinc-950 transition group-hover:rotate-12">
                        5
                    </span>
                    <span className="text-base font-bold tracking-tight text-white">
                        5 for <span className="text-orange-400">$20</span>
                    </span>
                </Link>

                <div className="flex items-center gap-1">
                    <NavLink to="/" end className={linkClass}>
                        Play
                    </NavLink>
                    {!loggedIn ? (
                        <>
                            <NavLink to="/login" className={linkClass}>
                                Log in
                            </NavLink>
                            <Link
                                to="/register"
                                className={`${btnPrimary} ml-2 py-2`}
                            >
                                Sign up
                            </Link>
                        </>
                    ) : (
                        <>
                            <NavLink to="/history" className={linkClass}>
                                History
                            </NavLink>
                            <NavLink
                                to="/profile"
                                className="ml-3 flex items-center gap-2 rounded-full border border-zinc-800 py-1 pr-3 pl-1 text-sm font-medium text-zinc-200 transition hover:border-zinc-600"
                            >
                                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-800 text-xs font-bold text-orange-400 uppercase">
                                    {currentUser.charAt(0)}
                                </span>
                                <span className="hidden sm:inline">
                                    {currentUser}
                                </span>
                            </NavLink>
                            <button
                                type="button"
                                className="ml-1 cursor-pointer rounded-md px-3 py-2 text-sm font-medium text-zinc-500 transition hover:text-white"
                                onClick={handleLogout}
                            >
                                Log out
                            </button>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
