import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_URL } from '../util/util';
import { useSlowFlag } from '../util/useSlowFlag';
import { motion } from 'motion/react';
import {
    alertError,
    alertSuccess,
    btnOrange,
    card,
    input,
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
                className={`${card} w-full max-w-sm p-7`}
                onSubmit={handleSubmit}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
            >
                <h2 className="mb-1 text-2xl font-bold">Register</h2>
                <p className="mb-5 text-sm text-zinc-500">
                    Create an account to start drafting.
                </p>
                <input
                    className={`${input} mb-3`}
                    type="text"
                    name="username"
                    placeholder="Username"
                    value={form.username}
                    onChange={handleChange}
                    required
                />
                <input
                    className={`${input} mb-3`}
                    type="email"
                    name="email"
                    placeholder="Email"
                    value={form.email}
                    onChange={handleChange}
                    required
                />
                <input
                    className={`${input} mb-3`}
                    type="password"
                    name="password"
                    placeholder="Password"
                    value={form.password}
                    onChange={handleChange}
                    required
                />
                <button
                    className={`${btnOrange} mt-1 w-full`}
                    type="submit"
                    disabled={loading}
                >
                    {loading ? 'Registering...' : 'Register'}
                </button>
                {error && <div className={`${alertError} mt-3`}>{error}</div>}
                {success && (
                    <div className={`${alertSuccess} mt-3`}>{success}</div>
                )}
                <p className="mt-5 text-center text-sm text-zinc-500">
                    Already have an account?{' '}
                    <Link
                        to="/login"
                        className="font-semibold text-orange-600 hover:underline"
                    >
                        Login
                    </Link>
                </p>
                {slow && !success && !error && (
                    <div className="mt-3 text-sm text-zinc-500">
                        The server may be waking up — this can take ~30 seconds.
                    </div>
                )}
            </motion.form>
        </div>
    );
};

export default Register;
