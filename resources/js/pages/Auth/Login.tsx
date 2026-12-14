import { Head, useForm, usePage } from '@inertiajs/react';
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { SharedPageProps } from '../../types/rbac';

const DEMO_ACCOUNTS = [
    { label: 'Super Admin', email: 'admin@example.com', password: 'password' },
    { label: 'Manager', email: 'manager@example.com', password: 'password' },
    { label: 'Viewer', email: 'viewer@example.com', password: 'password' },
];

export default function Login() {
    const { isLocal, name } = usePage<SharedPageProps>().props;
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        post('/login');
    }

    function fillDemo(email: string, password: string) {
        setData({ email, password, remember: true });
    }

    return (
        <>
            <Head title="Sign In · Materio RBAC" />

            <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F4F5FA] p-4 dark:bg-[#28243D]">
                {/* Materio ambient decorative shapes */}
                <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#8C57FF]/10 blur-3xl" />
                <div className="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-[#16B1FF]/10 blur-3xl" />

                <div className="materio-card relative z-10 w-full max-w-[450px] p-7 sm:p-10">
                    {/* Brand Header */}
                    <div className="mb-7 flex items-center justify-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#8C57FF] to-[#6E35E8] text-white shadow-md shadow-[#8C57FF]/35">
                            <ShieldCheck className="h-5 w-5" />
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-2xl font-bold tracking-tight text-[#2E263D] dark:text-white">
                                Materio
                            </span>
                            <span className="rounded bg-[#8C57FF]/12 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#8C57FF]">
                                RBAC
                            </span>
                        </div>
                    </div>

                    <div className="mb-6">
                        <h1 className="text-xl font-semibold text-[#2E263D] dark:text-white">Welcome to {name}</h1>
                        <p className="mt-1 text-sm text-[#2E263D]/60 dark:text-[#E7E3FC]/65">
                            Sign in to manage roles, permissions, and user access.
                        </p>
                    </div>

                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <label
                                htmlFor="email"
                                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-[#2E263D]/70 dark:text-[#E7E3FC]/75"
                            >
                                Email
                            </label>
                            <div className="relative">
                                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#2E263D]/40 dark:text-[#E7E3FC]/40" />
                                <input
                                    id="email"
                                    type="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    placeholder="admin@example.com"
                                    autoComplete="email"
                                    required
                                    className="w-full rounded-md border border-[#2E263D]/20 bg-transparent py-2.5 pr-3.5 pl-10 text-sm text-[#2E263D] outline-none transition focus:border-[#8C57FF] focus:ring-2 focus:ring-[#8C57FF]/20 dark:border-[#E7E3FC]/20 dark:text-white"
                                />
                            </div>
                            {errors.email && (
                                <p className="mt-1.5 text-xs font-medium text-[#FF4C51]">{errors.email}</p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="password"
                                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-[#2E263D]/70 dark:text-[#E7E3FC]/75"
                            >
                                Password
                            </label>
                            <div className="relative">
                                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#2E263D]/40 dark:text-[#E7E3FC]/40" />
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    placeholder="••••••••"
                                    autoComplete="current-password"
                                    required
                                    className="w-full rounded-md border border-[#2E263D]/20 bg-transparent py-2.5 pr-10 pl-10 text-sm text-[#2E263D] outline-none transition focus:border-[#8C57FF] focus:ring-2 focus:ring-[#8C57FF]/20 dark:border-[#E7E3FC]/20 dark:text-white"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((v) => !v)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    className="absolute top-1/2 right-3 -translate-y-1/2 text-[#2E263D]/50 hover:text-[#8C57FF] dark:text-[#E7E3FC]/55"
                                >
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                            {errors.password && (
                                <p className="mt-1.5 text-xs font-medium text-[#FF4C51]">{errors.password}</p>
                            )}
                        </div>

                        <label className="flex cursor-pointer items-center gap-2 text-sm text-[#2E263D]/75 dark:text-[#E7E3FC]/75">
                            <input
                                type="checkbox"
                                checked={data.remember}
                                onChange={(e) => setData('remember', e.target.checked)}
                                className="h-4 w-4 rounded border-[#2E263D]/25 text-[#8C57FF] accent-[#8C57FF]"
                            />
                            Remember me
                        </label>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full rounded-md bg-[#8C57FF] py-2.5 text-sm font-semibold text-white shadow-md shadow-[#8C57FF]/30 transition hover:bg-[#7E4EE6] disabled:opacity-60"
                        >
                            {processing ? 'Signing in...' : 'Sign In'}
                        </button>
                    </form>

                    {isLocal && (
                        <div className="mt-6 rounded-lg border border-[#8C57FF]/20 bg-[#8C57FF]/[0.06] p-3.5 dark:bg-[#8C57FF]/12">
                            <p className="text-xs font-semibold text-[#8C57FF]">
                                Local Seeded Accounts (password: <code className="font-mono">password</code>)
                            </p>
                            <div className="mt-2.5 flex flex-wrap gap-2">
                                {DEMO_ACCOUNTS.map((acct) => (
                                    <button
                                        key={acct.email}
                                        type="button"
                                        onClick={() => fillDemo(acct.email, acct.password)}
                                        className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-[#2E263D] shadow-xs transition hover:bg-[#8C57FF] hover:text-white dark:bg-[#312D4B] dark:text-[#E7E3FC] dark:hover:bg-[#8C57FF]"
                                    >
                                        {acct.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
