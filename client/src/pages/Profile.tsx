import { useEffect, useState } from 'react';
import { API_URL } from '../util/util';
import { motion } from 'motion/react';
import {
    alertError,
    alertSuccess,
    btnOrange,
    btnGray,
    btnBlack,
    card,
    input,
    pageCenter,
} from '../util/styles';

const Profile = () => {
    const [profile, setProfile] = useState({
        username: '',
        email: '',
        role: '',
        description: '',
    });
    const [edit, setEdit] = useState(false);
    const [form, setForm] = useState({
        username: '',
        email: '',
        description: '',
    });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await fetch(`${API_URL}/profile`, {
                    credentials: 'include',
                });

                const data = await res.json();

                if (!res.ok) {
                    setError(data.error || 'Failed to fetch profile');
                    return;
                }

                setProfile({
                    username: data.username,
                    email: data.email,
                    role: data.role,
                    description: data.description ?? '',
                });
                setForm({
                    username: data.username,
                    email: data.email,
                    description: data.description ?? '',
                });
            } catch (err) {
                setError(
                    (err as Error).message || 'Could not connect to server',
                );
            }
        };

        fetchProfile();
    }, []);

    const handleUpdate = async () => {
        setError('');
        setSuccess('');
        try {
            const res = await fetch(`${API_URL}/profile`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({
                    email: form.email,
                    description: form.description,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || 'Failed to update profile');
                return;
            }

            setProfile({
                username: data.username,
                email: data.email,
                role: data.role,
                description: data.description ?? '',
            });
            setForm({
                username: data.username,
                email: data.email,
                description: data.description ?? '',
            });
            setSuccess('Profile updated successfully');
            setEdit(false);
        } catch (err) {
            setError((err as Error).message || 'Could not connect to server');
        }
    };

    return (
        <div className={pageCenter}>
            <motion.div
                className={`${card} w-full max-w-md overflow-hidden`}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
            >
                <div className="h-20 bg-zinc-950" />
                <div className="px-6 pb-6">
                    <div className="-mt-8 mb-4 flex items-end gap-3">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-orange-500 text-2xl font-bold text-white uppercase shadow-md">
                            {profile.username.charAt(0) || '?'}
                        </div>
                        <h2 className="pb-1 text-2xl font-bold">Profile</h2>
                    </div>
                    {error && (
                        <div className={`${alertError} mb-3`}>{error}</div>
                    )}
                    {success && (
                        <div className={`${alertSuccess} mb-3`}>{success}</div>
                    )}
                    {!edit ? (
                        <>
                            <div className="flex justify-between gap-4 border-b border-zinc-100 py-2.5">
                                <span className="font-semibold text-zinc-500">
                                    Username:
                                </span>{' '}
                                {profile.username}
                            </div>
                            <div className="flex justify-between gap-4 border-b border-zinc-100 py-2.5">
                                <span className="font-semibold text-zinc-500">
                                    Email:
                                </span>{' '}
                                {profile.email}
                            </div>
                            <div className="flex justify-between gap-4 border-b border-zinc-100 py-2.5">
                                <span className="font-semibold text-zinc-500">
                                    Role:
                                </span>{' '}
                                {profile.role}
                            </div>
                            <div className="flex justify-between gap-4 border-b border-zinc-100 py-2.5">
                                <span className="font-semibold text-zinc-500">
                                    Description:
                                </span>{' '}
                                {profile.description || (
                                    <span className="text-zinc-400">
                                        No description
                                    </span>
                                )}
                            </div>
                            <button
                                className={`${btnOrange} mt-4`}
                                onClick={() => setEdit(true)}
                            >
                                Update Profile
                            </button>
                        </>
                    ) : (
                        <>
                            <input
                                className={`${input} mb-3`}
                                type="text"
                                name="username"
                                value={form.username}
                                onChange={handleChange}
                                placeholder="Username"
                            />
                            <input
                                className={`${input} mb-3`}
                                type="email"
                                name="email"
                                value={form.email}
                                onChange={handleChange}
                                placeholder="Email"
                            />
                            <textarea
                                className={`${input} mb-3`}
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                placeholder="Description"
                                rows={3}
                            />
                            <button
                                className={`${btnBlack} mt-2`}
                                onClick={handleUpdate}
                            >
                                Save
                            </button>
                            <button
                                className={`${btnGray} mt-2 ml-2`}
                                onClick={() => {
                                    setForm({
                                        username: profile.username,
                                        email: profile.email,
                                        description: profile.description,
                                    });
                                    setEdit(false);
                                }}
                            >
                                Cancel
                            </button>
                        </>
                    )}
                </div>
            </motion.div>
        </div>
    );
};

export default Profile;
