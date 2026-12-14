import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDeleteModalProps {
    open: boolean;
    title: string;
    description: string;
    processing?: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export default function ConfirmDeleteModal({
    open,
    title,
    description,
    processing = false,
    onClose,
    onConfirm,
}: ConfirmDeleteModalProps) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
            <div className="materio-card w-full max-w-md border border-[#2E263D]/10 p-6 dark:border-[#E7E3FC]/10">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FF4C51]/12 text-[#FF4C51]">
                            <AlertTriangle className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-base font-semibold text-[#2E263D] dark:text-white">{title}</h3>
                            <p className="mt-1 text-sm text-[#2E263D]/65 dark:text-[#E7E3FC]/65">{description}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1 text-[#2E263D]/50 hover:bg-[#2E263D]/5 dark:text-[#E7E3FC]/60"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="mt-6 flex justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={processing}
                        className="rounded-md border border-[#2E263D]/18 px-4 py-2 text-sm font-medium text-[#2E263D]/80 transition hover:bg-[#2E263D]/5 dark:border-[#E7E3FC]/18 dark:text-[#E7E3FC]/80"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={processing}
                        className="rounded-md bg-[#FF4C51] px-4 py-2 text-sm font-medium text-white shadow-sm shadow-[#FF4C51]/35 transition hover:bg-[#E63E43] disabled:opacity-60"
                    >
                        {processing ? 'Deleting...' : 'Delete'}
                    </button>
                </div>
            </div>
        </div>
    );
}
