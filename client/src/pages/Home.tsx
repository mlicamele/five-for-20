import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { CATEGORIES, fetchCurrentUser } from '../util/util';
import {
    btnGhost,
    btnPrimary,
    btnSecondary,
    card,
    eyebrow,
    input,
    label,
    page,
} from '../util/styles';

const STEPS = [
    {
        title: 'Get $20',
        text: 'You and a friend each start with the same budget.',
    },
    {
        title: 'Bid on players',
        text: 'Players are revealed one at a time. Outbid each other until both teams have 5.',
    },
    {
        title: 'Watch the game',
        text: 'Our model simulates the matchup quarter by quarter and picks a winner.',
    },
];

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
        <div className={page}>
            <div className="mx-auto max-w-5xl">
                <motion.div
                    className="mb-14 pt-6 text-center"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <div className={`${eyebrow} mb-4`}>
                        Live 1v1 auction draft
                    </div>
                    <h1 className="mb-5 text-5xl font-black tracking-tight text-[#d0c8b6] sm:text-7xl">
                        Build your five.
                        <br />
                        <span className="text-orange-500">Spend $20.</span>
                    </h1>
                    <p className="mx-auto max-w-xl text-lg text-zinc-400">
                        Bid head-to-head against a friend for NBA stars, Pokémon
                        and cartoon legends, then watch our model play out the
                        game.
                    </p>
                    {!loggedIn && (
                        <div className="mt-8 flex justify-center gap-3">
                            <Link
                                to="/register"
                                className={`${btnPrimary} px-6`}
                            >
                                Get started
                            </Link>
                            <Link to="/login" className={`${btnGhost} px-6`}>
                                I have an account
                            </Link>
                        </div>
                    )}
                </motion.div>

                {loggedIn && (
                    <motion.div
                        className="mx-auto mb-16 grid max-w-3xl gap-4 sm:grid-cols-2"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                    >
                        <div
                            className={`${card} flex flex-col p-6 transition hover:border-orange-500/50`}
                        >
                            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/10 text-xl font-bold text-orange-400">
                                +
                            </div>
                            <h2 className="mb-1 text-lg font-bold text-white">
                                Create a room
                            </h2>
                            <p className="mb-5 text-sm text-zinc-500">
                                Pick a player pool and invite a friend.
                            </p>
                            <label className={label} htmlFor="category">
                                Category
                            </label>
                            <select
                                id="category"
                                className={`${input} mb-5`}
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
                                className={`${btnPrimary} mt-auto w-full`}
                                onClick={handleCreate}
                            >
                                Create room
                            </button>
                        </div>
                        <form
                            className={`${card} flex flex-col p-6 transition hover:border-zinc-600`}
                            onSubmit={handleJoin}
                        >
                            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-700 text-xl font-bold text-zinc-200">
                                #
                            </div>
                            <h2 className="mb-1 text-lg font-bold text-white">
                                Join a room
                            </h2>
                            <p className="mb-5 text-sm text-zinc-500">
                                Enter the 4-letter code from your friend.
                            </p>
                            <label className={label} htmlFor="code">
                                Room code
                            </label>
                            <input
                                id="code"
                                className={`${input} mb-5 text-center font-mono text-lg tracking-[0.5em] uppercase`}
                                type="text"
                                placeholder="ABCD"
                                maxLength={4}
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                required
                            />
                            <button
                                className={`${btnSecondary} mt-auto w-full`}
                                type="submit"
                            >
                                Join room
                            </button>
                        </form>
                    </motion.div>
                )}

                <div className="border-t border-zinc-800 pt-10">
                    <div className={`${eyebrow} mb-6 text-center`}>
                        How it works
                    </div>
                    <div className="grid gap-8 sm:grid-cols-3">
                        {STEPS.map((step, i) => (
                            <motion.div
                                key={step.title}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.2 + i * 0.1 }}
                            >
                                <div className="mb-3 text-4xl font-black text-zinc-700">
                                    0{i + 1}
                                </div>
                                <h3 className="mb-1 font-semibold text-white">
                                    {step.title}
                                </h3>
                                <p className="text-sm text-zinc-500">
                                    {step.text}
                                </p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Home;
