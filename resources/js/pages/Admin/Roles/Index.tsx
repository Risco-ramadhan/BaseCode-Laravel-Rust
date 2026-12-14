import { Head, router, useForm } from '@inertiajs/react';
import { Edit3, Plus, Search, ShieldCheck, Trash2, Users, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import ConfirmDeleteModal from '../../../components/ConfirmDeleteModal';
import MaterioLayout from '../../../layouts/MaterioLayout';
import { roleBadgeTone, type Permission, type Role } from '../../../types/rbac';

interface RolesIndexProps {
    roles: Role[];
    all_permissions: Permission[];
    filters: {
        search?: string | null;
    };
    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
    };
}

export default function RolesIndex({ roles, all_permissions, filters, can }: RolesIndexProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<Role | null>(null);
    const [deletingRole, setDeletingRole] = useState<Role | null>(null);
    const [deleteBusy, setDeleteBusy] = useState(false);

    const form = useForm({
        name: '',
        guard_name: 'web',
        description: '',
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

    const allSelected = all_permissions.length > 0 && form.data.permission_ids.length === all_permissions.length;

    function handleSearch(event: FormEvent) {
        event.preventDefault();
        router.get('/admin/roles', { search: search || undefined }, { preserveState: true, replace: true });
    }

    function openCreate() {
        setEditingRole(null);
        form.clearErrors();
        form.setData({
            name: '',
            guard_name: 'web',
            description: '',
            permission_ids: [],
        });
        setModalOpen(true);
    }

    function openEdit(role: Role) {
        setEditingRole(role);
        form.clearErrors();
        form.setData({
            name: role.name,
            guard_name: role.guard_name,
            description: role.description ?? '',
            permission_ids: (role.permissions ?? []).map((p) => p.id),
        });
        setModalOpen(true);
    }

    function toggleAll() {
        form.setData('permission_ids', allSelected ? [] : all_permissions.map((p) => p.id));
    }

    function toggleGroup(perms: Permission[]) {
        const groupIds = perms.map((p) => p.id);
        const everyChecked = groupIds.every((id) => form.data.permission_ids.includes(id));
        if (everyChecked) {
            form.setData(
                'permission_ids',
                form.data.permission_ids.filter((id) => !groupIds.includes(id)),
            );
        } else {
            const merged = Array.from(new Set([...form.data.permission_ids, ...groupIds]));
            form.setData('permission_ids', merged);
        }
    }

    function togglePermission(id: number) {
        const exists = form.data.permission_ids.includes(id);
        form.setData(
            'permission_ids',
            exists ? form.data.permission_ids.filter((item) => item !== id) : [...form.data.permission_ids, id],
        );
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            description: data.description.trim() === '' ? null : data.description,
        }));

        if (editingRole) {
            form.put(`/admin/roles/${editingRole.id}`, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/admin/roles', {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    }

    function confirmDelete() {
        if (!deletingRole) return;
        setDeleteBusy(true);
        router.delete(`/admin/roles/${deletingRole.id}`, {
            preserveScroll: true,
            onFinish: () => {
                setDeleteBusy(false);
                setDeletingRole(null);
            },
        });
    }

    return (
        <MaterioLayout title="Roles List" subtitle="Manage Spatie-style roles and their permission matrix">
            <Head title="Roles · Materio RBAC" />

            <div className="space-y-6">
                {/* Search + Action Bar */}
                <div className="materio-card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <form onSubmit={handleSearch} className="relative w-full sm:max-w-xs">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#2E263D]/45 dark:text-[#E7E3FC]/45" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search roles..."
                            className="w-full rounded-md border border-[#2E263D]/18 bg-transparent py-2 pr-3 pl-9 text-sm outline-none focus:border-[#8C57FF] dark:border-[#E7E3FC]/18"
                        />
                    </form>

                    {can.create && (
                        <button
                            type="button"
                            onClick={openCreate}
                            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#8C57FF] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#8C57FF]/35 transition hover:bg-[#7E4EE6]"
                        >
                            <Plus className="h-4 w-4" />
                            Add New Role
                        </button>
                    )}
                </div>

                {/* Materio Role Cards Grid */}
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {roles.map((role) => {
                        const perms = role.permissions ?? [];
                        const isProtected = role.name === 'super-admin';

                        return (
                            <div
                                key={role.id}
                                className="materio-card flex flex-col justify-between p-6 transition hover:-translate-y-0.5"
                            >
                                <div>
                                    <div className="flex items-center justify-between text-xs text-[#2E263D]/60 dark:text-[#E7E3FC]/65">
                                        <span className="inline-flex items-center gap-1.5">
                                            <Users className="h-3.5 w-3.5 text-[#8C57FF]" />
                                            Total {role.users_count ?? 0} users
                                        </span>
                                        <span className="rounded bg-[#2E263D]/[0.06] px-2 py-0.5 font-mono text-[11px] dark:bg-[#E7E3FC]/10">
                                            guard: {role.guard_name}
                                        </span>
                                    </div>

                                    <div className="mt-4 flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2.5">
                                            <h3 className="text-lg font-semibold text-[#2E263D] dark:text-white">
                                                {role.name}
                                            </h3>
                                            <span
                                                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${roleBadgeTone(role.name)}`}
                                            >
                                                {isProtected ? 'Bypass All' : `${perms.length} perms`}
                                            </span>
                                        </div>
                                    </div>

                                    <p className="mt-1.5 min-h-[36px] text-xs leading-relaxed text-[#2E263D]/60 dark:text-[#E7E3FC]/65">
                                        {role.description ?? 'No description provided for this role.'}
                                    </p>

                                    <div className="mt-4 flex flex-wrap gap-1.5">
                                        {perms.slice(0, 5).map((perm) => (
                                            <span
                                                key={perm.id}
                                                className="rounded bg-[#8C57FF]/[0.08] px-2 py-0.5 font-mono text-[11px] text-[#8C57FF] dark:bg-[#8C57FF]/18"
                                            >
                                                {perm.name}
                                            </span>
                                        ))}
                                        {perms.length > 5 && (
                                            <span className="rounded bg-[#2E263D]/[0.06] px-2 py-0.5 text-[11px] font-medium text-[#2E263D]/60 dark:bg-[#E7E3FC]/10 dark:text-[#E7E3FC]/65">
                                                +{perms.length - 5} more
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="mt-5 flex items-center justify-between border-t border-[#2E263D]/10 pt-4 dark:border-[#E7E3FC]/10">
                                    {can.update ? (
                                        <button
                                            type="button"
                                            onClick={() => openEdit(role)}
                                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8C57FF] hover:underline"
                                        >
                                            <Edit3 className="h-4 w-4" />
                                            Edit Role
                                        </button>
                                    ) : (
                                        <span className="text-xs text-[#2E263D]/45">Read only</span>
                                    )}

                                    {can.delete && !isProtected && (
                                        <button
                                            type="button"
                                            onClick={() => setDeletingRole(role)}
                                            title="Delete role"
                                            className="rounded-md p-1.5 text-[#2E263D]/55 transition hover:bg-[#FF4C51]/12 hover:text-[#FF4C51] dark:text-[#E7E3FC]/60"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}

                    {/* Materio "Add New Role" Card */}
                    {can.create && (
                        <button
                            type="button"
                            onClick={openCreate}
                            className="materio-card flex min-h-[210px] flex-col items-center justify-center gap-3 border-2 border-dashed border-[#8C57FF]/30 p-6 text-center transition hover:border-[#8C57FF] hover:bg-[#8C57FF]/[0.04]"
                        >
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#8C57FF]/12 text-[#8C57FF]">
                                <ShieldCheck className="h-6 w-6" />
                            </div>
                            <div>
                                <div className="text-base font-semibold text-[#2E263D] dark:text-white">
                                    Add New Role
                                </div>
                                <p className="mt-1 text-xs text-[#2E263D]/60 dark:text-[#E7E3FC]/65">
                                    Create a role if it doesn&apos;t exist yet
                                </p>
                            </div>
                        </button>
                    )}
                </div>
            </div>

            {/* Role + Permission Matrix Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
                    <div className="materio-card flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden border border-[#2E263D]/10 dark:border-[#E7E3FC]/10">
                        <div className="flex items-center justify-between border-b border-[#2E263D]/10 px-6 py-4 dark:border-[#E7E3FC]/10">
                            <div>
                                <h2 className="text-lg font-semibold text-[#2E263D] dark:text-white">
                                    {editingRole ? `Edit Role · ${editingRole.name}` : 'Add New Role'}
                                </h2>
                                <p className="text-xs text-[#2E263D]/55 dark:text-[#E7E3FC]/60">
                                    Set role metadata and toggle permissions across modules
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

                        <form onSubmit={submit} className="flex-1 space-y-5 overflow-y-auto p-6">
                            <div className="grid gap-4 sm:grid-cols-3">
                                <div className="sm:col-span-2">
                                    <label className="mb-1 block text-xs font-medium text-[#2E263D]/70 dark:text-[#E7E3FC]/75">
                                        Role Name
                                    </label>
                                    <input
                                        type="text"
                                        value={form.data.name}
                                        onChange={(e) => form.setData('name', e.target.value)}
                                        disabled={editingRole?.name === 'super-admin'}
                                        placeholder="e.g. content-editor"
                                        required
                                        className="w-full rounded-md border border-[#2E263D]/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-[#8C57FF] disabled:opacity-60 dark:border-[#E7E3FC]/20"
                                    />
                                    {form.errors.name && (
                                        <p className="mt-1 text-xs text-[#FF4C51]">{form.errors.name}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-[#2E263D]/70 dark:text-[#E7E3FC]/75">
                                        Guard Name
                                    </label>
                                    <input
                                        type="text"
                                        value={form.data.guard_name}
                                        onChange={(e) => form.setData('guard_name', e.target.value)}
                                        required
                                        className="w-full rounded-md border border-[#2E263D]/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-[#8C57FF] dark:border-[#E7E3FC]/20"
                                    />
                                    {form.errors.guard_name && (
                                        <p className="mt-1 text-xs text-[#FF4C51]">{form.errors.guard_name}</p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-[#2E263D]/70 dark:text-[#E7E3FC]/75">
                                    Description
                                </label>
                                <input
                                    type="text"
                                    value={form.data.description}
                                    onChange={(e) => form.setData('description', e.target.value)}
                                    placeholder="Describe what users with this role can manage"
                                    className="w-full rounded-md border border-[#2E263D]/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-[#8C57FF] dark:border-[#E7E3FC]/20"
                                />
                                {form.errors.description && (
                                    <p className="mt-1 text-xs text-[#FF4C51]">{form.errors.description}</p>
                                )}
                            </div>

                            {/* Role Permissions Matrix */}
                            <div>
                                <div className="mb-2 flex items-center justify-between">
                                    <h3 className="text-sm font-semibold text-[#2E263D] dark:text-white">
                                        Role Permissions Matrix
                                    </h3>
                                    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#8C57FF]">
                                        <input
                                            type="checkbox"
                                            checked={allSelected}
                                            onChange={toggleAll}
                                            className="h-4 w-4 rounded accent-[#8C57FF]"
                                        />
                                        Select All ({all_permissions.length})
                                    </label>
                                </div>

                                <div className="divide-y divide-[#2E263D]/10 rounded-lg border border-[#2E263D]/12 dark:divide-[#E7E3FC]/10 dark:border-[#E7E3FC]/12">
                                    {groupedPermissions.map(([group, perms]) => {
                                        const groupAllChecked = perms.every((p) =>
                                            form.data.permission_ids.includes(p.id),
                                        );
                                        return (
                                            <div
                                                key={group}
                                                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                                            >
                                                <label className="flex w-44 shrink-0 cursor-pointer items-center gap-2 pt-0.5 text-sm font-semibold capitalize text-[#2E263D] dark:text-white">
                                                    <input
                                                        type="checkbox"
                                                        checked={groupAllChecked}
                                                        onChange={() => toggleGroup(perms)}
                                                        className="h-4 w-4 rounded accent-[#8C57FF]"
                                                    />
                                                    {group}
                                                </label>

                                                <div className="flex flex-1 flex-wrap gap-3">
                                                    {perms.map((perm) => {
                                                        const checked = form.data.permission_ids.includes(perm.id);
                                                        return (
                                                            <label
                                                                key={perm.id}
                                                                className="flex cursor-pointer items-center gap-2 rounded-md border border-[#2E263D]/12 px-2.5 py-1.5 text-xs transition hover:border-[#8C57FF]/50 dark:border-[#E7E3FC]/12"
                                                            >
                                                                <input
                                                                    type="checkbox"
                                                                    checked={checked}
                                                                    onChange={() => togglePermission(perm.id)}
                                                                    className="h-3.5 w-3.5 rounded accent-[#8C57FF]"
                                                                />
                                                                <span className="font-mono text-[#2E263D] dark:text-[#E7E3FC]">
                                                                    {perm.name}
                                                                </span>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    })}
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
                                    {form.processing ? 'Saving...' : editingRole ? 'Save Role' : 'Create Role'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmDeleteModal
                open={Boolean(deletingRole)}
                title="Delete Role"
                description={`Delete role "${deletingRole?.name}"? Users assigned to this role will lose permissions inherited from it.`}
                processing={deleteBusy}
                onClose={() => setDeletingRole(null)}
                onConfirm={confirmDelete}
            />
        </MaterioLayout>
    );
}
