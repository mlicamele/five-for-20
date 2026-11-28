import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CATEGORIES, fetchCurrentUser } from '../util/util';

const Home = () => {
    const navigate = useNavigate();
    const [loggedIn, setLoggedIn] = useState(false);
    const [category, setCategory] = useState('all');
    const [code, setCode] = useState('');

    useEffect(() => {
        fetchCurrentUser().then((user) => setLoggedIn(user !== null));
    }, []);

    const handleCreate = () => {
        navigate(`/draft/create/${category}`);
    };

    const handleJoin = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        navigate(`/draft/join/${code.trim().toUpperCase()}`);
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
            <div className="bg-white p-8 rounded shadow-md w-full max-w-2xl text-center">
                <h1 className="text-3xl font-bold mb-4">5 for $20</h1>
                <p className="mb-6 text-gray-700">
                    You and a friend each get $20. Players are revealed one at a
                    time and you bid against each other until you both have a
                    team of 5. Then our model decides who wins, showing you a
                    simulated game.
                </p>
                {loggedIn ? (
                    <div className="grid grid-cols-2 gap-6 text-left">
                        <div>
                            <h2 className="text-xl font-bold mb-2">
                                Create a room
                            </h2>
                            <select
                                className="w-full mb-2 p-2 border rounded"
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                            >
                                {CATEGORIES.map((c) => (
                                    <option key={c.value} value={c.value}>
                                        {c.label}
                                    </option>
                                ))}
                            </select>
                            <button
                                className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold p-2 rounded transition cursor-pointer"
                                onClick={handleCreate}
                            >
                                Create
                            </button>
                        </div>
                        <form onSubmit={handleJoin}>
                            <h2 className="text-xl font-bold mb-2">
                                Join a room
                            </h2>
                            <input
                                className="w-full mb-2 p-2 border rounded uppercase"
                                type="text"
                                placeholder="Room code"
                                maxLength={4}
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                required
                            />
                            <button
                                className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold p-2 rounded transition cursor-pointer"
                                type="submit"
                            >
                                Join
                            </button>
                        </form>
                    </div>
                ) : (
                    <div className="flex justify-center space-x-4">
                        <Link
                            to="/login"
                            className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-6 py-2 rounded transition"
                        >
                            Login
                        </Link>
                        <Link
                            to="/register"
                            className="bg-green-500 hover:bg-green-600 text-white font-semibold px-6 py-2 rounded transition"
                        >
                            Register
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Home;
