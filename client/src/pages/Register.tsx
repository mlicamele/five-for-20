import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_URL } from '../util/util';
import { useSlowFlag } from '../util/useSlowFlag';
import { motion } from 'motion/react';
import {
    alertError,
    alertSuccess,
    btnPrimary,
    input,
    label,
    pageCenter,
} from '../util/styles';

const Register = () => {
    const navigate = useNavigate();
    const [form, setForm] = useState({ username: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);
    const slow = useSlowFlag(loading);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setLoading(true);

        try {
            const res = await fetch(`${API_URL}/register`, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(form),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || 'Registration failed');
                setLoading(false);
                return;
            }

            setSuccess('Registration successful! Redirecting to login...');

            setTimeout(() => {
                navigate('/login');
            }, 1000);
        } catch (err) {
            setError((err as Error).message || 'Could not connect to server');
            setLoading(false);
        }
    };

    return (
        <div className={pageCenter}>
            <motion.form
                className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-8 shadow-2xl shadow-black/40"
                onSubmit={handleSubmit}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
            >
                <div className="mb-6 flex h-10 w-10 items-center justify-center rounded-full bg-orange-500 text-lg font-black text-zinc-950">
                    5
                </div>
                <h2 className="mb-1 text-2xl font-bold tracking-tight text-white">
                    Create an account
                </h2>
                <p className="mb-8 text-sm text-zinc-500">
                    It only takes a second.
                </p>
                <label className={label} htmlFor="username">
                    Username
                </label>
                <input
                    id="username"
                    className={`${input} mb-4`}
                    type="text"
                    name="username"
                    value={form.username}
                    onChange={handleChange}
                    required
                />
                <label className={label} htmlFor="email">
                    Email
                </label>
                <input
                    id="email"
                    className={`${input} mb-4`}
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    required
                />
                <label className={label} htmlFor="password">
                    Password
                </label>
                <input
                    id="password"
                    className={`${input} mb-6`}
                    type="password"
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    required
                />
                <button
                    className={`${btnPrimary} w-full`}
                    type="submit"
                    disabled={loading}
                >
                    {loading ? 'Creating account...' : 'Sign up'}
                </button>
                {error && <div className={`${alertError} mt-4`}>{error}</div>}
                {success && (
                    <div className={`${alertSuccess} mt-4`}>{success}</div>
                )}
                {slow && !success && !error && (
                    <div className="mt-4 text-sm text-zinc-500">
                        The server may be waking up — this can take ~30 seconds.
                    </div>
                )}
                <p className="mt-8 text-center text-sm text-zinc-500">
                    Already have an account?{' '}
                    <Link
                        to="/login"
                        className="font-semibold text-orange-400 hover:text-orange-300"
                    >
                        Log in
                    </Link>
                </p>
            </motion.form>
        </div>
    );
};

export default Register;
