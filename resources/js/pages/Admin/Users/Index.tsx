import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Check, Edit3, KeyRound, Plus, Search, Shield, Trash2, UserCheck, UserX, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import ConfirmDeleteModal from '../../../components/ConfirmDeleteModal';
import MaterioPagination from '../../../components/MaterioPagination';
import MaterioLayout from '../../../layouts/MaterioLayout';
import {
    initialsFor,
    roleBadgeTone,
    type Paginator,
    type Permission,
    type Role,
    type SharedPageProps,
    type UserRecord,
} from '../../../types/rbac';

interface UsersIndexProps {
    users: Paginator<UserRecord>;
    all_roles: Role[];
    all_permissions: Permission[];
    filters: {
        search?: string | null;
        role?: string | null;
        status?: string | null;
    };
    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
    };
}

export default function UsersIndex({ users, all_roles, all_permissions, filters, can }: UsersIndexProps) {
    const { auth } = usePage<SharedPageProps>().props;
    const [search, setSearch] = useState(filters.search ?? '');
    const [roleFilter, setRoleFilter] = useState(filters.role ?? '');
    const [statusFilter, setStatusFilter] = useState(filters.status ?? 'all');

    const [modalOpen, setModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
    const [deletingUser, setDeletingUser] = useState<UserRecord | null>(null);
    const [deleteBusy, setDeleteBusy] = useState(false);

    const form = useForm({
        name: '',
        email: '',
        password: '',
        is_active: true,
        role_ids: [] as number[],
        permission_ids: [] as number[],
    });

    const groupedPermissions = useMemo(() => {
        const groups = new Map<string, Permission[]>();
        for (const perm of all_permissions) {
            const list = groups.get(perm.group_name) ?? [];
            list.push(perm);
            groups.set(perm.group_name, list);
        }
        return Array.from(groups.entries());
    }, [all_permissions]);

    const inheritedPermissionIds = useMemo(() => {
        const ids = new Set<number>();
        const hasSuperAdmin = all_roles.some((r) => form.data.role_ids.includes(r.id) && r.name === 'super-admin');
        if (hasSuperAdmin) {
            for (const p of all_permissions) ids.add(p.id);
            return ids;
        }
        for (const role of all_roles) {
            if (form.data.role_ids.includes(role.id)) {
                for (const p of role.permissions ?? []) {
                    ids.add(p.id);
                }
            }
        }
        return ids;
    }, [all_permissions, all_roles, form.data.role_ids]);

    function applyFilters(nextSearch = search, nextRole = roleFilter, nextStatus = statusFilter) {
        router.get(
            '/admin/users',
            {
                search: nextSearch || undefined,
                role: nextRole || undefined,
                status: nextStatus !== 'all' ? nextStatus : undefined,
            },
            { preserveState: true, replace: true },
        );
    }

    function openCreate() {
        setEditingUser(null);
        form.clearErrors();
        form.setData({
            name: '',
            email: '',
            password: '',
            is_active: true,
            role_ids: [],
            permission_ids: [],
        });
        setModalOpen(true);
    }

    function openEdit(target: UserRecord) {
        setEditingUser(target);
        form.clearErrors();
        form.setData({
            name: target.name,
            email: target.email,
            password: '',
            is_active: target.is_active,
            role_ids: (target.roles ?? []).map((r) => r.id),
            permission_ids: (target.permissions ?? []).map((p) => p.id),
        });
        setModalOpen(true);
    }

    function toggleRole(id: number) {
        const exists = form.data.role_ids.includes(id);
        form.setData(
            'role_ids',
            exists ? form.data.role_ids.filter((item) => item !== id) : [...form.data.role_ids, id],
        );
    }

    function togglePermission(id: number) {
        const exists = form.data.permission_ids.includes(id);
        form.setData(
            'permission_ids',
            exists ? form.data.permission_ids.filter((item) => item !== id) : [...form.data.permission_ids, id],
        );
    }

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        if (editingUser) {
            form.transform((data) => ({
                ...data,
                password: data.password.trim() === '' ? null : data.password,
            }));
            form.put(`/admin/users/${editingUser.id}`, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.transform((data) => data);
            form.post('/admin/users', {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    }

    function confirmDelete() {
        if (!deletingUser) return;
        setDeleteBusy(true);
        router.delete(`/admin/users/${deletingUser.id}`, {
            preserveScroll: true,
            onFinish: () => {
                setDeleteBusy(false);
                setDeletingUser(null);
            },
        });
    }

    return (
        <MaterioLayout title="Users & Access" subtitle="Assign roles and direct permissions to user accounts">
            <Head title="Users · Materio RBAC" />

            <div className="materio-card overflow-hidden">
                {/* Filter Toolbar */}
                <div className="flex flex-col gap-3 border-b border-[#2E263D]/10 p-5 md:flex-row md:items-center md:justify-between dark:border-[#E7E3FC]/10">
                    <div className="flex flex-1 flex-wrap items-center gap-3">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                applyFilters();
                            }}
                            className="relative min-w-[220px] flex-1 sm:max-w-xs"
                        >
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#2E263D]/45 dark:text-[#E7E3FC]/45" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search name or email..."
                                className="w-full rounded-md border border-[#2E263D]/18 bg-transparent py-2 pr-3 pl-9 text-sm outline-none focus:border-[#8C57FF] dark:border-[#E7E3FC]/18"
                            />
                        </form>

                        <select
                            value={roleFilter}
                            onChange={(e) => {
                                setRoleFilter(e.target.value);
                                applyFilters(search, e.target.value, statusFilter);
                            }}
                            className="rounded-md border border-[#2E263D]/18 bg-white px-3 py-2 text-sm outline-none focus:border-[#8C57FF] dark:border-[#E7E3FC]/18 dark:bg-[#312D4B]"
                        >
                            <option value="">All Roles</option>
                            {all_roles.map((r) => (
                                <option key={r.id} value={r.name}>
                                    {r.name}
                                </option>
                            ))}
                        </select>

                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                applyFilters(search, roleFilter, e.target.value);
                            }}
                            className="rounded-md border border-[#2E263D]/18 bg-white px-3 py-2 text-sm outline-none focus:border-[#8C57FF] dark:border-[#E7E3FC]/18 dark:bg-[#312D4B]"
                        >
                            <option value="all">All Status</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>

                    {can.create && (
                        <button
                            type="button"
                            onClick={openCreate}
                            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#8C57FF] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#8C57FF]/35 transition hover:bg-[#7E4EE6]"
                        >
                            <Plus className="h-4 w-4" />
                            Add New User
                        </button>
                    )}
                </div>

                {/* Data Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-[#F9FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#2E263D]/60 dark:bg-[#28243D]/60 dark:text-[#E7E3FC]/60">
                            <tr>
                                <th className="px-5 py-3.5">User</th>
                                <th className="px-5 py-3.5">Roles</th>
                                <th className="px-5 py-3.5">Direct Permissions</th>
                                <th className="px-5 py-3.5">Status</th>
                                {(can.update || can.delete) && <th className="px-5 py-3.5 text-right">Actions</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#2E263D]/10 dark:divide-[#E7E3FC]/10">
                            {users.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-5 py-10 text-center text-sm text-[#2E263D]/55 dark:text-[#E7E3FC]/55"
                                    >
                                        No users match your current filter.
                                    </td>
                                </tr>
                            ) : (
                                users.data.map((item) => (
                                    <tr
                                        key={item.id}
                                        className="transition hover:bg-[#2E263D]/[0.02] dark:hover:bg-[#E7E3FC]/[0.03]"
                                    >
                                        <td className="px-5 py-3.5">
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

                                        <td className="px-5 py-3.5">
                                            <div className="flex flex-wrap gap-1.5">
                                                {item.roles && item.roles.length > 0 ? (
                                                    item.roles.map((r) => (
                                                        <span
                                                            key={r.id}
                                                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${roleBadgeTone(r.name)}`}
                                                        >
                                                            {r.name}
                                                        </span>
                                                    ))
                                                ) : (
                                                    <span className="text-xs text-[#2E263D]/45 dark:text-[#E7E3FC]/45">
                                                        Unassigned
                                                    </span>
                                                )}
                                            </div>
                                        </td>

                                        <td className="px-5 py-3.5">
                                            {(item.permissions ?? []).length > 0 ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-[#16B1FF]/12 px-2.5 py-0.5 text-xs font-semibold text-[#16B1FF]">
                                                    <KeyRound className="h-3 w-3" />
                                                    {item.permissions?.length} direct
                                                </span>
                                            ) : (
                                                <span className="text-xs text-[#2E263D]/45 dark:text-[#E7E3FC]/45">
                                                    Inherited only
                                                </span>
                                            )}
                                        </td>

                                        <td className="px-5 py-3.5">
                                            {item.is_active ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-[#56CA00]/12 px-2.5 py-0.5 text-xs font-semibold text-[#3C9400] dark:bg-[#56CA00]/20 dark:text-[#7CE82A]">
                                                    <UserCheck className="h-3 w-3" />
                                                    Active
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-[#2E263D]/10 px-2.5 py-0.5 text-xs font-semibold text-[#2E263D]/60 dark:bg-[#E7E3FC]/12 dark:text-[#E7E3FC]/65">
                                                    <UserX className="h-3 w-3" />
                                                    Inactive
                                                </span>
                                            )}
                                        </td>

                                        {(can.update || can.delete) && (
                                            <td className="px-5 py-3.5 text-right">
                                                <div className="inline-flex items-center gap-1">
                                                    {can.update && (
                                                        <button
                                                            type="button"
                                                            onClick={() => openEdit(item)}
                                                            title="Edit user & permissions"
                                                            className="rounded-md p-1.5 text-[#2E263D]/65 transition hover:bg-[#8C57FF]/12 hover:text-[#8C57FF] dark:text-[#E7E3FC]/70"
                                                        >
                                                            <Edit3 className="h-4 w-4" />
                                                        </button>
                                                    )}
                                                    {can.delete && auth.user?.id !== item.id && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeletingUser(item)}
                                                            title="Delete user"
                                                            className="rounded-md p-1.5 text-[#2E263D]/65 transition hover:bg-[#FF4C51]/12 hover:text-[#FF4C51] dark:text-[#E7E3FC]/70"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <MaterioPagination paginator={users} />
            </div>

            {/* Create / Edit User & RBAC Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
                    <div className="materio-card flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden border border-[#2E263D]/10 dark:border-[#E7E3FC]/10">
                        <div className="flex items-center justify-between border-b border-[#2E263D]/10 px-6 py-4 dark:border-[#E7E3FC]/10">
                            <div>
                                <h2 className="text-lg font-semibold text-[#2E263D] dark:text-white">
                                    {editingUser ? `Edit User · ${editingUser.name}` : 'Create New User'}
                                </h2>
                                <p className="text-xs text-[#2E263D]/55 dark:text-[#E7E3FC]/60">
                                    Configure user account, assigned roles, and direct Spatie permissions
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="rounded-lg p-1.5 text-[#2E263D]/55 hover:bg-[#2E263D]/5 dark:text-[#E7E3FC]/65"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="flex-1 space-y-6 overflow-y-auto p-6">
                            {/* Account Details */}
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-[#2E263D]/70 dark:text-[#E7E3FC]/75">
                                        Full Name
                                    </label>
                                    <input
                                        type="text"
                                        value={form.data.name}
                                        onChange={(e) => form.setData('name', e.target.value)}
                                        required
                                        className="w-full rounded-md border border-[#2E263D]/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-[#8C57FF] dark:border-[#E7E3FC]/20"
                                    />
                                    {form.errors.name && (
                                        <p className="mt-1 text-xs text-[#FF4C51]">{form.errors.name}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-[#2E263D]/70 dark:text-[#E7E3FC]/75">
                                        Email Address
                                    </label>
                                    <input
                                        type="email"
                                        value={form.data.email}
                                        onChange={(e) => form.setData('email', e.target.value)}
                                        required
                                        className="w-full rounded-md border border-[#2E263D]/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-[#8C57FF] dark:border-[#E7E3FC]/20"
                                    />
                                    {form.errors.email && (
                                        <p className="mt-1 text-xs text-[#FF4C51]">{form.errors.email}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-[#2E263D]/70 dark:text-[#E7E3FC]/75">
                                        {editingUser ? 'New Password (optional)' : 'Password'}
                                    </label>
                                    <input
                                        type="password"
                                        value={form.data.password}
                                        onChange={(e) => form.setData('password', e.target.value)}
                                        required={!editingUser}
                                        placeholder={editingUser ? 'Leave blank to keep current' : 'Min 8 characters'}
                                        className="w-full rounded-md border border-[#2E263D]/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-[#8C57FF] dark:border-[#E7E3FC]/20"
                                    />
                                    {form.errors.password && (
                                        <p className="mt-1 text-xs text-[#FF4C51]">{form.errors.password}</p>
                                    )}
                                </div>

                                <div className="flex items-end pb-1">
                                    <label className="flex cursor-pointer items-center gap-2.5">
                                        <input
                                            type="checkbox"
                                            checked={form.data.is_active}
                                            onChange={(e) => form.setData('is_active', e.target.checked)}
                                            className="h-4 w-4 rounded accent-[#8C57FF]"
                                        />
                                        <span className="text-sm font-medium text-[#2E263D] dark:text-white">
                                            Account Active
                                        </span>
                                    </label>
                                    {form.errors.is_active && (
                                        <p className="ml-3 text-xs text-[#FF4C51]">{form.errors.is_active}</p>
                                    )}
                                </div>
                            </div>

                            {/* Roles Assignment */}
                            <div>
                                <div className="mb-2 flex items-center gap-2">
                                    <Shield className="h-4 w-4 text-[#8C57FF]" />
                                    <h3 className="text-sm font-semibold text-[#2E263D] dark:text-white">
                                        Assigned Roles
                                    </h3>
                                </div>
                                <div className="grid gap-2.5 sm:grid-cols-2">
                                    {all_roles.map((role) => {
                                        const checked = form.data.role_ids.includes(role.id);
                                        return (
                                            <label
                                                key={role.id}
                                                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                                                    checked
                                                        ? 'border-[#8C57FF] bg-[#8C57FF]/[0.06] dark:bg-[#8C57FF]/15'
                                                        : 'border-[#2E263D]/12 hover:border-[#8C57FF]/40 dark:border-[#E7E3FC]/12'
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() => toggleRole(role.id)}
                                                    className="mt-0.5 h-4 w-4 rounded accent-[#8C57FF]"
                                                />
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-sm font-semibold text-[#2E263D] dark:text-white">
                                                            {role.name}
                                                        </span>
                                                        <span className="text-[11px] text-[#2E263D]/50 dark:text-[#E7E3FC]/55">
                                                            ({(role.permissions ?? []).length} perms)
                                                        </span>
                                                    </div>
                                                    {role.description && (
                                                        <p className="mt-0.5 text-xs text-[#2E263D]/60 dark:text-[#E7E3FC]/60">
                                                            {role.description}
                                                        </p>
                                                    )}
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Direct Permissions Matrix */}
                            <div>
                                <div className="mb-2 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <KeyRound className="h-4 w-4 text-[#16B1FF]" />
                                        <h3 className="text-sm font-semibold text-[#2E263D] dark:text-white">
                                            Direct Permissions (Model Has Permissions)
                                        </h3>
                                    </div>
                                    <span className="text-xs text-[#2E263D]/55 dark:text-[#E7E3FC]/60">
                                        Badge &ldquo;via role&rdquo; = already granted by selected role
                                    </span>
                                </div>

                                <div className="divide-y divide-[#2E263D]/10 rounded-lg border border-[#2E263D]/12 dark:divide-[#E7E3FC]/10 dark:border-[#E7E3FC]/12">
                                    {groupedPermissions.map(([group, perms]) => (
                                        <div key={group} className="p-3.5">
                                            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#2E263D]/60 dark:text-[#E7E3FC]/60">
                                                {group}
                                            </div>
                                            <div className="grid gap-2 sm:grid-cols-2">
                                                {perms.map((perm) => {
                                                    const direct = form.data.permission_ids.includes(perm.id);
                                                    const inherited = inheritedPermissionIds.has(perm.id);
                                                    return (
                                                        <label
                                                            key={perm.id}
                                                            className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-[#2E263D]/[0.04] dark:hover:bg-[#E7E3FC]/[0.05]"
                                                        >
                                                            <div className="flex items-center gap-2">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={direct}
                                                                    onChange={() => togglePermission(perm.id)}
                                                                    className="h-4 w-4 rounded accent-[#8C57FF]"
                                                                />
                                                                <span className="font-mono text-xs text-[#2E263D] dark:text-[#E7E3FC]">
                                                                    {perm.name}
                                                                </span>
                                                            </div>
                                                            {inherited && (
                                                                <span className="inline-flex items-center gap-0.5 rounded bg-[#56CA00]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#3C9400] dark:text-[#7CE82A]">
                                                                    <Check className="h-2.5 w-2.5" />
                                                                    via role
                                                                </span>
                                                            )}
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="flex justify-end gap-2.5 border-t border-[#2E263D]/10 pt-4 dark:border-[#E7E3FC]/10">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="rounded-md border border-[#2E263D]/18 px-4 py-2 text-sm font-medium text-[#2E263D]/80 hover:bg-[#2E263D]/5 dark:border-[#E7E3FC]/18 dark:text-[#E7E3FC]/80"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="rounded-md bg-[#8C57FF] px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-[#8C57FF]/35 hover:bg-[#7E4EE6] disabled:opacity-60"
                                >
                                    {form.processing ? 'Saving...' : editingUser ? 'Save Changes' : 'Create User'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmDeleteModal
                open={Boolean(deletingUser)}
                title="Delete User"
                description={`Are you sure you want to delete "${deletingUser?.name}"? All role and direct permission assignments for this user will also be removed.`}
                processing={deleteBusy}
                onClose={() => setDeletingUser(null)}
                onConfirm={confirmDelete}
            />
        </MaterioLayout>
    );
}
