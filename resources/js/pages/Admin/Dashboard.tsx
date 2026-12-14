import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, CheckCircle2, KeyRound, Shield, ShieldCheck, UserCheck, Users } from 'lucide-react';
import MaterioLayout from '../../layouts/MaterioLayout';
import {
    hasPermission,
    initialsFor,
    roleBadgeTone,
    type Role,
    type SharedPageProps,
    type UserRecord,
} from '../../types/rbac';

interface DashboardProps {
    stats: {
        users: number;
        activeUsers: number;
        roles: number;
        permissions: number;
    };
    roles: Role[];
    recent_users: UserRecord[];
}

export default function Dashboard({ stats, roles, recent_users }: DashboardProps) {
    const { auth } = usePage<SharedPageProps>().props;

    const kpis = [
        {
            label: 'Total Users',
            value: stats.users,
            icon: Users,
            tone: 'bg-[#8C57FF]/12 text-[#8C57FF]',
            href: hasPermission(auth, 'users.view') ? '/admin/users' : null,
        },
        {
            label: 'Active Accounts',
            value: stats.activeUsers,
            icon: UserCheck,
            tone: 'bg-[#56CA00]/12 text-[#56CA00]',
            href: hasPermission(auth, 'users.view') ? '/admin/users?status=active' : null,
        },
        {
            label: 'Defined Roles',
            value: stats.roles,
            icon: ShieldCheck,
            tone: 'bg-[#16B1FF]/12 text-[#16B1FF]',
            href: hasPermission(auth, 'roles.view') ? '/admin/roles' : null,
        },
        {
            label: 'Permissions',
            value: stats.permissions,
            icon: KeyRound,
            tone: 'bg-[#FFB400]/14 text-[#D99600] dark:text-[#FFB400]',
            href: hasPermission(auth, 'permissions.view') ? '/admin/permissions' : null,
        },
    ];

    return (
        <MaterioLayout title="RBAC Dashboard" subtitle="Spatie-style Roles, Permissions & Access Control Overview">
            <Head title="Dashboard · Materio RBAC" />

            <div className="space-y-6">
                {/* Materio Hero Banner + KPIs */}
                <div className="grid gap-6 xl:grid-cols-12">
                    <div className="materio-card relative overflow-hidden p-6 xl:col-span-5">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div>
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8C57FF]/12 px-2.5 py-0.5 text-xs font-semibold text-[#8C57FF]">
                                    <Shield className="h-3.5 w-3.5" />
                                    Access Control Ready
                                </span>
                                <h2 className="mt-3 text-xl font-semibold text-[#2E263D] dark:text-white">
                                    Hello, {auth.user?.name}!
                                </h2>
                                <p className="mt-1 text-sm text-[#2E263D]/65 dark:text-[#E7E3FC]/70">
                                    You are signed in with{' '}
                                    <span className="font-semibold text-[#8C57FF]">
                                        {auth.roles.join(', ') || 'no assigned roles'}
                                    </span>{' '}
                                    and <span className="font-semibold">{auth.permissions.length}</span> effective
                                    permissions.
                                </p>
                                <div className="mt-5 flex flex-wrap gap-2.5">
                                    {hasPermission(auth, 'roles.view') && (
                                        <Link
                                            href="/admin/roles"
                                            className="inline-flex items-center gap-1.5 rounded-md bg-[#8C57FF] px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#8C57FF]/35 transition hover:bg-[#7E4EE6]"
                                        >
                                            Manage Roles
                                            <ArrowRight className="h-3.5 w-3.5" />
                                        </Link>
                                    )}
                                    {hasPermission(auth, 'users.view') && (
                                        <Link
                                            href="/admin/users"
                                            className="inline-flex items-center gap-1.5 rounded-md border border-[#8C57FF]/35 px-4 py-2 text-xs font-semibold text-[#8C57FF] transition hover:bg-[#8C57FF]/10"
                                        >
                                            Manage Users
                                        </Link>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 xl:col-span-7 xl:grid-cols-4">
                        {kpis.map((kpi) => {
                            const Icon = kpi.icon;
                            const content = (
                                <div className="materio-card flex h-full flex-col justify-between p-5 transition hover:-translate-y-0.5">
                                    <div className="flex items-center justify-between">
                                        <div
                                            className={`flex h-11 w-11 items-center justify-center rounded-lg ${kpi.tone}`}
                                        >
                                            <Icon className="h-5 w-5" />
                                        </div>
                                    </div>
                                    <div className="mt-4">
                                        <div className="text-2xl font-bold text-[#2E263D] dark:text-white">
                                            {kpi.value}
                                        </div>
                                        <div className="mt-0.5 text-xs font-medium text-[#2E263D]/60 dark:text-[#E7E3FC]/65">
                                            {kpi.label}
                                        </div>
                                    </div>
                                </div>
                            );

                            return kpi.href ? (
                                <Link key={kpi.label} href={kpi.href} className="block">
                                    {content}
                                </Link>
                            ) : (
                                <div key={kpi.label}>{content}</div>
                            );
                        })}
                    </div>
                </div>

                {/* Role Distribution & Recent Users */}
                <div className="grid gap-6 lg:grid-cols-12">
                    <div className="materio-card p-6 lg:col-span-5">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-base font-semibold text-[#2E263D] dark:text-white">
                                    Roles Matrix Summary
                                </h3>
                                <p className="text-xs text-[#2E263D]/55 dark:text-[#E7E3FC]/60">
                                    Assigned users & permissions per role
                                </p>
                            </div>
                            {hasPermission(auth, 'roles.view') && (
                                <Link
                                    href="/admin/roles"
                                    className="text-xs font-semibold text-[#8C57FF] hover:underline"
                                >
                                    View all
                                </Link>
                            )}
                        </div>

                        <div className="mt-5 space-y-3">
                            {roles.map((role) => (
                                <div
                                    key={role.id}
                                    className="flex items-center justify-between rounded-lg border border-[#2E263D]/10 px-4 py-3 dark:border-[#E7E3FC]/10"
                                >
                                    <div className="min-w-0 pr-3">
                                        <div className="flex items-center gap-2">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${roleBadgeTone(role.name)}`}
                                            >
                                                {role.name}
                                            </span>
                                            <span className="text-[11px] text-[#2E263D]/45 dark:text-[#E7E3FC]/45">
                                                guard: {role.guard_name}
                                            </span>
                                        </div>
                                        {role.description && (
                                            <p className="mt-1 truncate text-xs text-[#2E263D]/60 dark:text-[#E7E3FC]/60">
                                                {role.description}
                                            </p>
                                        )}
                                    </div>
                                    <div className="shrink-0 text-right">
                                        <div className="text-sm font-semibold text-[#2E263D] dark:text-white">
                                            {role.users_count ?? 0} users
                                        </div>
                                        <div className="text-[11px] text-[#2E263D]/55 dark:text-[#E7E3FC]/55">
                                            {role.permissions_count ?? 0} perms
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="materio-card overflow-hidden lg:col-span-7">
                        <div className="flex items-center justify-between border-b border-[#2E263D]/10 px-6 py-4 dark:border-[#E7E3FC]/10">
                            <div>
                                <h3 className="text-base font-semibold text-[#2E263D] dark:text-white">Recent Users</h3>
                                <p className="text-xs text-[#2E263D]/55 dark:text-[#E7E3FC]/60">
                                    Latest accounts and their RBAC assignments
                                </p>
                            </div>
                            {hasPermission(auth, 'users.view') && (
                                <Link
                                    href="/admin/users"
                                    className="text-xs font-semibold text-[#8C57FF] hover:underline"
                                >
                                    Manage users
                                </Link>
                            )}
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-[#F9FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#2E263D]/60 dark:bg-[#28243D]/60 dark:text-[#E7E3FC]/60">
                                    <tr>
                                        <th className="px-6 py-3">User</th>
                                        <th className="px-6 py-3">Roles</th>
                                        <th className="px-6 py-3">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#2E263D]/10 dark:divide-[#E7E3FC]/10">
                                    {recent_users.map((item) => (
                                        <tr
                                            key={item.id}
                                            className="transition hover:bg-[#2E263D]/[0.02] dark:hover:bg-[#E7E3FC]/[0.03]"
                                        >
                                            <td className="px-6 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#8C57FF]/12 text-xs font-bold text-[#8C57FF]">
                                                        {initialsFor(item.name)}
                                                    </div>
                                                    <div>
                                                        <div className="font-medium text-[#2E263D] dark:text-white">
                                                            {item.name}
                                                        </div>
                                                        <div className="text-xs text-[#2E263D]/55 dark:text-[#E7E3FC]/60">
                                                            {item.email}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-3.5">
                                                <div className="flex flex-wrap gap-1">
                                                    {item.roles && item.roles.length > 0 ? (
                                                        item.roles.map((r) => (
                                                            <span
                                                                key={r.id}
                                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${roleBadgeTone(r.name)}`}
                                                            >
                                                                {r.name}
                                                            </span>
                                                        ))
                                                    ) : (
                                                        <span className="text-xs text-[#2E263D]/45 dark:text-[#E7E3FC]/45">
                                                            None
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-3.5">
                                                {item.is_active ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#56CA00]/12 px-2.5 py-0.5 text-xs font-semibold text-[#3C9400] dark:bg-[#56CA00]/20 dark:text-[#7CE82A]">
                                                        <CheckCircle2 className="h-3 w-3" />
                                                        Active
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex rounded-full bg-[#2E263D]/10 px-2.5 py-0.5 text-xs font-semibold text-[#2E263D]/60 dark:bg-[#E7E3FC]/12 dark:text-[#E7E3FC]/65">
                                                        Inactive
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </MaterioLayout>
    );
}
