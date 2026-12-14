import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

export default function Error({ error }: Props) {
    return (
        <>
            <Head title={`${error.status} · Error`} />
            <div className="flex min-h-screen items-center justify-center bg-[#F4F5FA] p-6 text-[#2E263D] dark:bg-[#28243D] dark:text-[#E7E3FC]">
                <div className="materio-card w-full max-w-md p-8 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FF4C51]/12 text-[#FF4C51]">
                        <ShieldAlert className="h-7 w-7" />
                    </div>
                    <div className="mt-4 text-4xl font-bold text-[#2E263D] dark:text-white">{error.status}</div>
                    <p className="mt-2 text-sm text-[#2E263D]/65 dark:text-[#E7E3FC]/70">{error.message}</p>
                    <Link
                        href="/admin"
                        className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#8C57FF] px-5 py-2.5 text-sm font-medium text-white shadow-sm shadow-[#8C57FF]/35 transition hover:bg-[#7E4EE6]"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Dashboard
                    </Link>
                </div>
            </div>
        </>
    );
}
