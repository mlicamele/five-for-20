import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { API_URL, fetchCurrentUser } from '../util/util';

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
        <nav className="bg-blue-600 p-4 flex justify-center space-x-4 shadow">
            <Link
                to="/"
                className="text-white font-semibold hover:bg-blue-700 px-3 py-2 rounded transition"
            >
                Home
            </Link>
            {!loggedIn ? (
                <>
                    <Link
                        to="/register"
                        className="text-white font-semibold hover:bg-blue-700 px-3 py-2 rounded transition"
                    >
                        Register
                    </Link>
                    <Link
                        to="/login"
                        className="text-white font-semibold hover:bg-blue-700 px-3 py-2 rounded transition"
                    >
                        Login
                    </Link>
                </>
            ) : (
                <>
                    <button
                        type="button"
                        className="text-white font-semibold hover:bg-blue-700 px-3 py-2 rounded transition cursor-pointer"
                        onClick={handleLogout}
                    >
                        Logout
                    </button>
                    <span className="mx-8 border-l border-white h-10 inline-block align-middle"></span>
                    <span className="text-white font-semibold px-3 py-2 rounded transition">
                        Logged in as: {currentUser}
                    </span>
                    <span className="mx-8 border-l border-white h-10 inline-block align-middle"></span>
                    <Link
                        to="/history"
                        className="text-white font-semibold hover:bg-blue-700 px-3 py-2 rounded transition"
                    >
                        History
                    </Link>
                    <Link
                        to="/profile"
                        className="text-white font-semibold hover:bg-blue-700 px-3 py-2 rounded transition"
                    >
                        Profile
                    </Link>
                </>
            )}
        </nav>
    );
};

export default Navbar;
