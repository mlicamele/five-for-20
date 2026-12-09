import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { API_URL, fetchCurrentUser } from '../util/util';

const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 font-semibold transition ${
        isActive
            ? 'bg-white/10 text-orange-400'
            : 'text-white hover:bg-white/10'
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
        <nav className="sticky top-0 z-20 flex h-16 items-center justify-center gap-2 bg-zinc-950 px-4 shadow-lg shadow-black/10">
            <NavLink to="/" end className={linkClass}>
                Home
            </NavLink>
            {!loggedIn ? (
                <>
                    <NavLink to="/register" className={linkClass}>
                        Register
                    </NavLink>
                    <NavLink to="/login" className={linkClass}>
                        Login
                    </NavLink>
                </>
            ) : (
                <>
                    <button
                        type="button"
                        className="cursor-pointer rounded-lg px-3 py-2 font-semibold text-white transition hover:bg-white/10"
                        onClick={handleLogout}
                    >
                        Logout
                    </button>
                    <span className="mx-4 hidden h-8 border-l border-white/30 sm:inline-block"></span>
                    <span className="hidden items-center gap-2 rounded-full bg-white/10 py-1 pr-3 pl-1 font-semibold text-white sm:flex">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-500 text-sm font-bold text-white uppercase">
                            {currentUser.charAt(0)}
                        </span>
                        <span className="text-sm">
                            <span className="font-normal text-zinc-400">
                                Logged in as{' '}
                            </span>
                            {currentUser}
                        </span>
                    </span>
                    <span className="mx-4 hidden h-8 border-l border-white/30 sm:inline-block"></span>
                    <NavLink to="/history" className={linkClass}>
                        History
                    </NavLink>
                    <NavLink to="/profile" className={linkClass}>
                        Profile
                    </NavLink>
                </>
            )}
        </nav>
    );
};

export default Navbar;
