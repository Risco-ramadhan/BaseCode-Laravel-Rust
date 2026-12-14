import { Link } from '@inertiajs/react';
import type { Paginator } from '../types/rbac';

interface MaterioPaginationProps<T> {
    paginator: Paginator<T>;
}

function decodeLabel(label: string): string {
    return label.replace('&laquo;', '«').replace('&raquo;', '»').replace('&hellip;', '...');
}

export default function MaterioPagination<T>({ paginator }: MaterioPaginationProps<T>) {
    if (paginator.total === 0) {
        return null;
    }

    return (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#2E263D]/10 px-5 py-4 sm:flex-row dark:border-[#E7E3FC]/10">
            <p className="text-xs text-[#2E263D]/60 dark:text-[#E7E3FC]/60">
                Showing <span className="font-semibold">{paginator.from ?? 0}</span> to{' '}
                <span className="font-semibold">{paginator.to ?? 0}</span> of{' '}
                <span className="font-semibold">{paginator.total}</span> entries
            </p>

            {paginator.last_page > 1 && (
                <nav className="flex flex-wrap items-center gap-1" aria-label="Pagination">
                    {paginator.links.map((link, idx) => {
                        const label = decodeLabel(link.label);
                        if (!link.url) {
                            return (
                                <span
                                    key={`${idx}-${label}`}
                                    className="inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs text-[#2E263D]/35 dark:text-[#E7E3FC]/30"
                                >
                                    {label}
                                </span>
                            );
                        }

                        return (
                            <Link
                                key={`${idx}-${label}`}
                                href={link.url}
                                preserveScroll
                                preserveState
                                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2.5 text-xs font-medium transition ${
                                    link.active
                                        ? 'bg-[#8C57FF] text-white shadow-sm shadow-[#8C57FF]/40'
                                        : 'bg-[#2E263D]/[0.05] text-[#2E263D]/80 hover:bg-[#8C57FF]/12 hover:text-[#8C57FF] dark:bg-[#E7E3FC]/[0.08] dark:text-[#E7E3FC]/80 dark:hover:bg-[#8C57FF]/25'
                                }`}
                            >
                                {label}
                            </Link>
                        );
                    })}
                </nav>
            )}
        </div>
    );
}
