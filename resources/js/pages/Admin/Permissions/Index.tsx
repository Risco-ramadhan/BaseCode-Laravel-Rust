import { Head, router, useForm } from '@inertiajs/react';
import { Edit3, Layers, Plus, Search, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import ConfirmDeleteModal from '../../../components/ConfirmDeleteModal';
import MaterioPagination from '../../../components/MaterioPagination';
import MaterioLayout from '../../../layouts/MaterioLayout';
import { roleBadgeTone, type Paginator, type Permission } from '../../../types/rbac';

interface PermissionsIndexProps {
    permissions: Paginator<Permission>;
    all_groups: string[];
    filters: {
        search?: string | null;
        group?: string | null;
    };
    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
    };
}

const CRUD_ACTIONS = ['view', 'create', 'update', 'delete', 'export'] as const;

export default function PermissionsIndex({ permissions, all_groups, filters, can }: PermissionsIndexProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [groupFilter, setGroupFilter] = useState(filters.group ?? '');

    const [modalOpen, setModalOpen] = useState(false);
    const [batchModalOpen, setBatchModalOpen] = useState(false);
    const [editingPermission, setEditingPermission] = useState<Permission | null>(null);
    const [deletingPermission, setDeletingPermission] = useState<Permission | null>(null);
    const [deleteBusy, setDeleteBusy] = useState(false);

    const form = useForm({
        name: '',
        group_name: 'general',
        guard_name: 'web',
        description: '',
    });

    const batchForm = useForm({
        resource: '',
        actions: ['view', 'create', 'update', 'delete'] as string[],
    });

    function applyFilters(nextSearch = search, nextGroup = groupFilter) {
        router.get(
            '/admin/permissions',
            {
                search: nextSearch || undefined,
                group: nextGroup || undefined,
            },
            { preserveState: true, replace: true },
        );
    }

    function openCreate() {
        setEditingPermission(null);
        form.clearErrors();
        form.setData({
            name: '',
            group_name: groupFilter || 'general',
            guard_name: 'web',
            description: '',
        });
        setModalOpen(true);
    }

    function openEdit(perm: Permission) {
        setEditingPermission(perm);
        form.clearErrors();
        form.setData({
            name: perm.name,
            group_name: perm.group_name,
            guard_name: perm.guard_name,
            description: perm.description ?? '',
        });
        setModalOpen(true);
    }

    function submitSingle(event: FormEvent) {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            description: data.description.trim() === '' ? null : data.description,
        }));

        if (editingPermission) {
            form.put(`/admin/permissions/${editingPermission.id}`, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/admin/permissions', {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    }

    function toggleBatchAction(action: string) {
        const exists = batchForm.data.actions.includes(action);
        batchForm.setData(
            'actions',
            exists ? batchForm.data.actions.filter((a) => a !== action) : [...batchForm.data.actions, action],
        );
    }

    function submitBatch(event: FormEvent) {
        event.preventDefault();
        batchForm.post('/admin/permission-batches', {
            preserveScroll: true,
            onSuccess: () => {
                setBatchModalOpen(false);
                batchForm.reset();
            },
        });
    }

    function confirmDelete() {
        if (!deletingPermission) return;
        setDeleteBusy(true);
        router.delete(`/admin/permissions/${deletingPermission.id}`, {
            preserveScroll: true,
            onFinish: () => {
                setDeleteBusy(false);
                setDeletingPermission(null);
            },
        });
    }

    return (
        <MaterioLayout title="Permissions List" subtitle="Define granular permissions and inspect assigned roles">
            <Head title="Permissions · Materio RBAC" />

            <div className="materio-card overflow-hidden">
                {/* Filter & Actions */}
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
                                placeholder="Search permissions..."
                                className="w-full rounded-md border border-[#2E263D]/18 bg-transparent py-2 pr-3 pl-9 text-sm outline-none focus:border-[#8C57FF] dark:border-[#E7E3FC]/18"
                            />
                        </form>

                        <select
                            value={groupFilter}
                            onChange={(e) => {
                                setGroupFilter(e.target.value);
                                applyFilters(search, e.target.value);
                            }}
                            className="rounded-md border border-[#2E263D]/18 bg-white px-3 py-2 text-sm outline-none focus:border-[#8C57FF] dark:border-[#E7E3FC]/18 dark:bg-[#312D4B]"
                        >
                            <option value="">All Groups</option>
                            {all_groups.map((g) => (
                                <option key={g} value={g}>
                                    {g}
                                </option>
                            ))}
                        </select>
                    </div>

                    {can.create && (
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    batchForm.clearErrors();
                                    setBatchModalOpen(true);
                                }}
                                className="inline-flex items-center gap-2 rounded-md border border-[#8C57FF]/40 px-3.5 py-2 text-sm font-semibold text-[#8C57FF] transition hover:bg-[#8C57FF]/10"
                            >
                                <Layers className="h-4 w-4" />
                                Generate CRUD Batch
                            </button>

                            <button
                                type="button"
                                onClick={openCreate}
                                className="inline-flex items-center gap-2 rounded-md bg-[#8C57FF] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#8C57FF]/35 transition hover:bg-[#7E4EE6]"
                            >
                                <Plus className="h-4 w-4" />
                                Add Permission
                            </button>
                        </div>
                    )}
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-[#F9FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#2E263D]/60 dark:bg-[#28243D]/60 dark:text-[#E7E3FC]/60">
                            <tr>
                                <th className="px-5 py-3.5">Permission</th>
                                <th className="px-5 py-3.5">Group</th>
                                <th className="px-5 py-3.5">Assigned To</th>
                                <th className="px-5 py-3.5">Direct Users</th>
                                {(can.update || can.delete) && <th className="px-5 py-3.5 text-right">Actions</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#2E263D]/10 dark:divide-[#E7E3FC]/10">
                            {permissions.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-5 py-10 text-center text-sm text-[#2E263D]/55 dark:text-[#E7E3FC]/55"
                                    >
                                        No permissions found.
                                    </td>
                                </tr>
                            ) : (
                                permissions.data.map((perm) => (
                                    <tr
                                        key={perm.id}
                                        className="transition hover:bg-[#2E263D]/[0.02] dark:hover:bg-[#E7E3FC]/[0.03]"
                                    >
                                        <td className="px-5 py-3.5">
                                            <div className="font-mono text-xs font-semibold text-[#2E263D] dark:text-white">
                                                {perm.name}
                                            </div>
                                            {perm.description && (
                                                <div className="mt-0.5 text-xs text-[#2E263D]/55 dark:text-[#E7E3FC]/60">
                                                    {perm.description}
                                                </div>
                                            )}
                                        </td>

                                        <td className="px-5 py-3.5">
                                            <span className="rounded bg-[#2E263D]/[0.06] px-2.5 py-0.5 text-xs font-medium capitalize text-[#2E263D]/80 dark:bg-[#E7E3FC]/10 dark:text-[#E7E3FC]/80">
                                                {perm.group_name}
                                            </span>
                                        </td>

                                        <td className="px-5 py-3.5">
                                            <div className="flex flex-wrap gap-1.5">
                                                {perm.roles && perm.roles.length > 0 ? (
                                                    perm.roles.map((r) => (
                                                        <span
                                                            key={r.id}
                                                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${roleBadgeTone(r.name)}`}
                                                        >
                                                            {r.name}
                                                        </span>
                                                    ))
                                                ) : (
                                                    <span className="text-xs text-[#2E263D]/45 dark:text-[#E7E3FC]/45">
                                                        Not assigned to any role
                                                    </span>
                                                )}
                                            </div>
                                        </td>

                                        <td className="px-5 py-3.5 text-xs text-[#2E263D]/70 dark:text-[#E7E3FC]/70">
                                            {perm.users_count ?? 0}
                                        </td>

                                        {(can.update || can.delete) && (
                                            <td className="px-5 py-3.5 text-right">
                                                <div className="inline-flex items-center gap-1">
                                                    {can.update && (
                                                        <button
                                                            type="button"
                                                            onClick={() => openEdit(perm)}
                                                            title="Edit permission"
                                                            className="rounded-md p-1.5 text-[#2E263D]/65 transition hover:bg-[#8C57FF]/12 hover:text-[#8C57FF] dark:text-[#E7E3FC]/70"
                                                        >
                                                            <Edit3 className="h-4 w-4" />
                                                        </button>
                                                    )}
                                                    {can.delete && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeletingPermission(perm)}
                                                            title="Delete permission"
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

                <MaterioPagination paginator={permissions} />
            </div>

            {/* Single Permission Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
                    <div className="materio-card w-full max-w-md border border-[#2E263D]/10 p-6 dark:border-[#E7E3FC]/10">
                        <div className="flex items-center justify-between pb-4">
                            <h2 className="text-lg font-semibold text-[#2E263D] dark:text-white">
                                {editingPermission ? 'Edit Permission' : 'Add New Permission'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="rounded-lg p-1 text-[#2E263D]/55 hover:bg-[#2E263D]/5"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={submitSingle} className="space-y-4">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-[#2E263D]/70 dark:text-[#E7E3FC]/75">
                                    Permission Name
                                </label>
                                <input
                                    type="text"
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    placeholder="e.g. invoices.approve"
                                    required
                                    className="w-full rounded-md border border-[#2E263D]/20 bg-transparent px-3 py-2 font-mono text-sm outline-none focus:border-[#8C57FF] dark:border-[#E7E3FC]/20"
                                />
                                {form.errors.name && <p className="mt-1 text-xs text-[#FF4C51]">{form.errors.name}</p>}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-[#2E263D]/70 dark:text-[#E7E3FC]/75">
                                        Group
                                    </label>
                                    <input
                                        type="text"
                                        value={form.data.group_name}
                                        onChange={(e) => form.setData('group_name', e.target.value)}
                                        required
                                        className="w-full rounded-md border border-[#2E263D]/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-[#8C57FF] dark:border-[#E7E3FC]/20"
                                    />
                                    {form.errors.group_name && (
                                        <p className="mt-1 text-xs text-[#FF4C51]">{form.errors.group_name}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-[#2E263D]/70 dark:text-[#E7E3FC]/75">
                                        Guard
                                    </label>
                                    <input
                                        type="text"
                                        value={form.data.guard_name}
                                        onChange={(e) => form.setData('guard_name', e.target.value)}
                                        required
                                        className="w-full rounded-md border border-[#2E263D]/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-[#8C57FF] dark:border-[#E7E3FC]/20"
                                    />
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
                                    placeholder="What this permission allows"
                                    className="w-full rounded-md border border-[#2E263D]/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-[#8C57FF] dark:border-[#E7E3FC]/20"
                                />
                            </div>

                            <div className="flex justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="rounded-md border border-[#2E263D]/18 px-4 py-2 text-sm font-medium text-[#2E263D]/80 dark:border-[#E7E3FC]/18 dark:text-[#E7E3FC]/80"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="rounded-md bg-[#8C57FF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7E4EE6] disabled:opacity-60"
                                >
                                    {form.processing ? 'Saving...' : editingPermission ? 'Save Changes' : 'Create'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Batch CRUD Generator Modal */}
            {batchModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
                    <div className="materio-card w-full max-w-md border border-[#2E263D]/10 p-6 dark:border-[#E7E3FC]/10">
                        <div className="flex items-center justify-between pb-4">
                            <div>
                                <h2 className="text-lg font-semibold text-[#2E263D] dark:text-white">
                                    Generate CRUD Permissions
                                </h2>
                                <p className="text-xs text-[#2E263D]/55 dark:text-[#E7E3FC]/60">
                                    Quickly scaffold resource permissions like Spatie modules
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setBatchModalOpen(false)}
                                className="rounded-lg p-1 text-[#2E263D]/55 hover:bg-[#2E263D]/5"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={submitBatch} className="space-y-4">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-[#2E263D]/70 dark:text-[#E7E3FC]/75">
                                    Resource / Module Name
                                </label>
                                <input
                                    type="text"
                                    value={batchForm.data.resource}
                                    onChange={(e) => batchForm.setData('resource', e.target.value)}
                                    placeholder="e.g. invoices"
                                    required
                                    className="w-full rounded-md border border-[#2E263D]/20 bg-transparent px-3 py-2 font-mono text-sm outline-none focus:border-[#8C57FF] dark:border-[#E7E3FC]/20"
                                />
                                {batchForm.errors.resource && (
                                    <p className="mt-1 text-xs text-[#FF4C51]">{batchForm.errors.resource}</p>
                                )}
                            </div>

                            <div>
                                <div className="mb-2 text-xs font-medium text-[#2E263D]/70 dark:text-[#E7E3FC]/75">
                                    Actions to Generate
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {CRUD_ACTIONS.map((action) => {
                                        const checked = batchForm.data.actions.includes(action);
                                        return (
                                            <label
                                                key={action}
                                                className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
                                                    checked
                                                        ? 'border-[#8C57FF] bg-[#8C57FF]/12 text-[#8C57FF]'
                                                        : 'border-[#2E263D]/15 dark:border-[#E7E3FC]/15'
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() => toggleBatchAction(action)}
                                                    className="h-3.5 w-3.5 rounded accent-[#8C57FF]"
                                                />
                                                {batchForm.data.resource
                                                    ? `${batchForm.data.resource}.${action}`
                                                    : action}
                                            </label>
                                        );
                                    })}
                                </div>
                                {batchForm.errors.actions && (
                                    <p className="mt-1 text-xs text-[#FF4C51]">{batchForm.errors.actions}</p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setBatchModalOpen(false)}
                                    className="rounded-md border border-[#2E263D]/18 px-4 py-2 text-sm font-medium text-[#2E263D]/80 dark:border-[#E7E3FC]/18 dark:text-[#E7E3FC]/80"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={batchForm.processing}
                                    className="rounded-md bg-[#8C57FF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7E4EE6] disabled:opacity-60"
                                >
                                    {batchForm.processing ? 'Generating...' : 'Generate'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmDeleteModal
                open={Boolean(deletingPermission)}
                title="Delete Permission"
                description={`Delete "${deletingPermission?.name}"? Roles and users holding this permission will lose it immediately.`}
                processing={deleteBusy}
                onClose={() => setDeletingPermission(null)}
                onConfirm={confirmDelete}
            />
        </MaterioLayout>
    );
}
