import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../util/util';

const Login = () => {
    const navigate = useNavigate();
    const [form, setForm] = useState({ username: '', password: '' });
    const [success, setSuccess] = useState('');
    const [error, setError] = useState('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            const res = await fetch(`${API_URL}/login`, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(form),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || 'Login failed');
                return;
            }

            setSuccess('Login successful! Redirecting...');

            setTimeout(() => {
                navigate('/');
            }, 1000);
        } catch (err) {
            setError((err as Error).message || 'Could not connect to server');
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
            <form
                className="bg-white p-6 rounded shadow-md w-80"
                onSubmit={handleSubmit}
            >
                <h2 className="text-2xl font-bold mb-4">Login</h2>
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
                    type="password"
                    name="password"
                    placeholder="Password"
                    value={form.password}
                    onChange={handleChange}
                    required
                />
                <button
                    className="w-full bg-blue-500 text-white p-2 rounded mt-2"
                    type="submit"
                >
                    Login
                </button>
                {error && <div className="text-red-500 mt-2">{error}</div>}
                {success && (
                    <div className="text-green-500 mt-2">{success}</div>
                )}
            </form>
        </div>
    );
};

export default Login;
