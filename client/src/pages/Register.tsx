import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../util/util';
import { useSlowFlag } from '../util/useSlowFlag';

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
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
            <form
                className="bg-white p-6 rounded shadow-md w-80"
                onSubmit={handleSubmit}
            >
                <h2 className="text-2xl font-bold mb-4">Register</h2>
                <input
                    className="w-full mb-2 p-2 border rounded"
                    type="text"
                    name="username"
                    placeholder="Username"
                    value={form.username}
                    onChange={handleChange}
                    required
                />
                <input
                    className="w-full mb-2 p-2 border rounded"
                    type="email"
                    name="email"
                    placeholder="Email"
                    value={form.email}
                    onChange={handleChange}
                    required
                />
                <input
                    className="w-full mb-2 p-2 border rounded"
                    type="password"
                    name="password"
                    placeholder="Password"
                    value={form.password}
                    onChange={handleChange}
                    required
                />
                <button
                    className={`w-full bg-blue-500 text-white p-2 rounded mt-2 transition hover:bg-blue-600 cursor-pointer ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                    type="submit"
                    disabled={loading}
                >
                    {loading ? 'Registering...' : 'Register'}
                </button>
                {error && <div className="text-red-500 mt-2">{error}</div>}
                {success && (
                    <div className="text-green-500 mt-2">{success}</div>
                )}
                {slow && !success && !error && (
                    <div className="text-gray-500 text-sm mt-2">
                        The server may be waking up — this can take ~30 seconds.
                    </div>
                )}
            </form>
        </div>
    );
};

export default Register;
