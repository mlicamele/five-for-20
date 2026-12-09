import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { CATEGORIES, fetchCurrentUser } from '../util/util';
import { btnOrange, btnBlack, card, input, pageCenter } from '../util/styles';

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
        <div className={pageCenter}>
            <motion.div
                className={`${card} w-full max-w-2xl p-8 text-center`}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 120, damping: 16 }}
            >
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-950 text-2xl font-extrabold text-orange-500 shadow-lg shadow-zinc-400/40">
                    5
                </div>
                <h1 className="mb-3 text-4xl font-extrabold tracking-tight">
                    5 for <span className="text-orange-500">$20</span>
                </h1>
                <p className="mx-auto mb-8 max-w-lg text-zinc-600">
                    You and a friend each get $20. Players are revealed one at a
                    time and you bid against each other until you both have a
                    team of 5. Then our model decides who wins, showing you a
                    simulated game.
                </p>
                {loggedIn ? (
                    <div className="grid gap-6 text-left sm:grid-cols-2">
                        <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-4">
                            <h2 className="mb-1 text-xl font-bold">
                                Create a room
                            </h2>
                            <p className="mb-3 text-sm text-zinc-500">
                                Pick a category and share the code.
                            </p>
                            <select
                                className={`${input} mb-3`}
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                aria-label="Category"
                            >
                                {CATEGORIES.map((c) => (
                                    <option key={c.value} value={c.value}>
                                        {c.label}
                                    </option>
                                ))}
                            </select>
                            <button
                                className={`${btnOrange} w-full`}
                                onClick={handleCreate}
                            >
                                Create
                            </button>
                        </div>
                        <form
                            className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-4"
                            onSubmit={handleJoin}
                        >
                            <h2 className="mb-1 text-xl font-bold">
                                Join a room
                            </h2>
                            <p className="mb-3 text-sm text-zinc-500">
                                Enter your friend's 4-letter code.
                            </p>
                            <input
                                className={`${input} mb-3 font-mono tracking-[0.3em] uppercase`}
                                type="text"
                                placeholder="Room code"
                                aria-label="Room code"
                                maxLength={4}
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                required
                            />
                            <button
                                className={`${btnBlack} w-full`}
                                type="submit"
                            >
                                Join
                            </button>
                        </form>
                    </div>
                ) : (
                    <div className="flex justify-center gap-4">
                        <Link to="/login" className={`${btnOrange} px-6`}>
                            Login
                        </Link>
                        <Link to="/register" className={`${btnBlack} px-6`}>
                            Register
                        </Link>
                    </div>
                )}
            </motion.div>
        </div>
    );
};

export default Home;
