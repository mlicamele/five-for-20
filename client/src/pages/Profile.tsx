import { useEffect, useState } from 'react';
import { API_URL } from '../util/util';
import {
    alertError,
    alertSuccess,
    btnGhost,
    btnPrimary,
    btnSecondary,
    card,
    input,
    label,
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

    const fields = [
        { label: 'Username', value: profile.username },
        { label: 'Email', value: profile.email },
        { label: 'Role', value: profile.role },
    ];

    return (
        <div className={pageCenter}>
            <div className={`${card} w-full max-w-md p-8`}>
                <div className="mb-6 flex items-center gap-4">
                    <div className="flex shrink-0 items-center justify-center rounded-full font-bold uppercase h-14 w-14 bg-orange-500 text-xl text-zinc-950">
                        {profile.username.charAt(0) || '?'}
                    </div>
                    <div className="min-w-0">
                        <h2 className="truncate text-2xl font-bold tracking-tight">
                            {profile.username || 'Profile'}
                        </h2>
                        <p className="text-sm text-zinc-500 capitalize">
                            {profile.role}
                        </p>
                    </div>
                </div>
                {error && <div className={`${alertError} mb-4`}>{error}</div>}
                {success && (
                    <div className={`${alertSuccess} mb-4`}>{success}</div>
                )}
                {!edit ? (
                    <>
                        <dl className="divide-y divide-zinc-800 border-y border-zinc-800">
                            {fields.map((f) => (
                                <div
                                    key={f.label}
                                    className="flex justify-between gap-4 py-3 text-sm"
                                >
                                    <dt className="text-zinc-500">{f.label}</dt>
                                    <dd className="truncate font-medium">
                                        {f.value}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                        <div className="mt-5">
                            <div className={label}>About</div>
                            <p className="text-sm text-zinc-300">
                                {profile.description || (
                                    <span className="text-zinc-500">
                                        No description yet
                                    </span>
                                )}
                            </p>
                        </div>
                        <button
                            className={`${btnSecondary} mt-6 w-full`}
                            onClick={() => setEdit(true)}
                        >
                            Edit profile
                        </button>
                    </>
                ) : (
                    <>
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
                        />
                        <label className={label} htmlFor="description">
                            About
                        </label>
                        <textarea
                            id="description"
                            className={`${input} mb-6`}
                            name="description"
                            value={form.description}
                            onChange={handleChange}
                            rows={3}
                        />
                        <div className="flex gap-2">
                            <button
                                className={`${btnPrimary} flex-1`}
                                onClick={handleUpdate}
                            >
                                Save
                            </button>
                            <button
                                className={`${btnGhost} flex-1`}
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
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default Profile;
