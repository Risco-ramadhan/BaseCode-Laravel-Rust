import { Link, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    KeyRound,
    LayoutDashboard,
    LogOut,
    Menu,
    Moon,
    ShieldCheck,
    Sun,
    Users,
    X,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { hasPermission, initialsFor, roleBadgeTone, type SharedPageProps } from '../types/rbac';

interface MaterioLayoutProps {
    title: string;
    subtitle?: string;
    children: ReactNode;
}

interface NavItem {
    label: string;
    href: string;
    permission: string;
    icon: typeof LayoutDashboard;
    matchPrefix?: boolean;
}

const NAV_ITEMS: NavItem[] = [
    {
        label: 'Dashboard',
        href: '/admin',
        permission: 'dashboard.view',
        icon: LayoutDashboard,
    },
    {
        label: 'Users',
        href: '/admin/users',
        permission: 'users.view',
        icon: Users,
        matchPrefix: true,
    },
    {
        label: 'Roles',
        href: '/admin/roles',
        permission: 'roles.view',
        icon: ShieldCheck,
        matchPrefix: true,
    },
    {
        label: 'Permissions',
        href: '/admin/permissions',
        permission: 'permissions.view',
        icon: KeyRound,
        matchPrefix: true,
    },
];

export default function MaterioLayout({ title, subtitle, children }: MaterioLayoutProps) {
    const page = usePage<SharedPageProps>();
    const { auth, name, status } = page.props;
    const toast = typeof page.flash?.toast === 'string' ? page.flash.toast : null;
    const currentPath = page.url.split('?')[0];

    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [darkMode, setDarkMode] = useState(false);
    const [dismissedToast, setDismissedToast] = useState<string | null>(null);

    useEffect(() => {
        const stored = window.localStorage.getItem('materio-theme');
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const isDark = stored ? stored === 'dark' : prefersDark;
        setDarkMode(isDark);
        document.documentElement.classList.toggle('dark', isDark);
    }, []);

    useEffect(() => {
        setDismissedToast(null);
        setMobileOpen(false);
    }, [page.url, toast]);

    function toggleTheme() {
        const next = !darkMode;
        setDarkMode(next);
        document.documentElement.classList.toggle('dark', next);
        window.localStorage.setItem('materio-theme', next ? 'dark' : 'light');
    }

    const activeMessage = toast ?? (typeof status === 'string' ? status : null);
    const showToast = Boolean(activeMessage && activeMessage !== dismissedToast);

    const visibleNav = NAV_ITEMS.filter((item) => hasPermission(auth, item.permission));
    const user = auth?.user;

    return (
        <div className="min-h-screen bg-[#F4F5FA] text-[#2E263D]/90 transition-colors dark:bg-[#28243D] dark:text-[#E7E3FC]/90">
            {/* Mobile backdrop */}
            {mobileOpen && (
                <button
                    type="button"
                    aria-label="Close navigation"
                    onClick={() => setMobileOpen(false)}
                    className="fixed inset-0 z-30 bg-black/40 backdrop-blur-[1px] lg:hidden"
                />
            )}

            {/* Vertical Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-white shadow-[0_4px_18px_-4px_rgba(46,38,61,0.12)] transition-all duration-200 dark:bg-[#312D4B] dark:shadow-[0_4px_18px_-4px_rgba(19,17,32,0.45)] ${
                    sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[260px]'
                } w-[260px] ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
            >
                {/* Brand */}
                <div className="flex h-16 items-center justify-between px-5">
                    <Link href="/admin" className="flex items-center gap-3 overflow-hidden">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#8C57FF] to-[#6E35E8] text-white shadow-sm shadow-[#8C57FF]/40">
                            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none">
                                <path
                                    d="M4 18V6l4.5 5.5L12 6l3.5 5.5L20 6v12"
                                    stroke="currentColor"
                                    strokeWidth="2.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                        </div>
                        {!sidebarCollapsed && (
                            <div className="flex items-center gap-2 truncate">
                                <span className="text-[19px] font-bold tracking-tight text-[#2E263D] dark:text-white">
                                    Materio
                                </span>
                                <span className="rounded bg-[#8C57FF]/12 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#8C57FF]">
                                    RBAC
                                </span>
                            </div>
                        )}
                    </Link>

                    <button
                        type="button"
                        onClick={() => setSidebarCollapsed((v) => !v)}
                        title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                        className="hidden h-7 w-7 items-center justify-center rounded-full border border-[#2E263D]/12 text-[#2E263D]/60 transition hover:border-[#8C57FF] hover:text-[#8C57FF] lg:flex dark:border-[#E7E3FC]/15 dark:text-[#E7E3FC]/70"
                    >
                        {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                    </button>

                    <button
                        type="button"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-lg p-1 text-[#2E263D]/60 lg:hidden dark:text-[#E7E3FC]/70"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Nav List */}
                <nav className="flex-1 space-y-1 overflow-y-auto py-3 pr-3">
                    {!sidebarCollapsed && (
                        <div className="mb-2 flex items-center gap-2 px-5 pt-1">
                            <span className="h-px w-3 bg-[#2E263D]/20 dark:bg-[#E7E3FC]/20" />
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2E263D]/45 dark:text-[#E7E3FC]/45">
                                Access Control
                            </span>
                        </div>
                    )}

                    {visibleNav.map((item) => {
                        const Icon = item.icon;
                        const active = item.matchPrefix ? currentPath.startsWith(item.href) : currentPath === item.href;

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                prefetch
                                className={`flex items-center gap-3 rounded-r-full py-2.5 pl-5 pr-4 text-[15px] font-medium transition-all ${
                                    active
                                        ? 'materio-nav-active'
                                        : 'text-[#2E263D]/80 hover:bg-[#2E263D]/[0.05] dark:text-[#E7E3FC]/80 dark:hover:bg-[#E7E3FC]/[0.06]'
                                }`}
                            >
                                <Icon className="h-[19px] w-[19px] shrink-0" />
                                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                            </Link>
                        );
                    })}
                </nav>

                {/* Sidebar footer role badge */}
                {!sidebarCollapsed && user && (
                    <div className="m-3 rounded-lg bg-[#8C57FF]/[0.08] p-3.5 dark:bg-[#8C57FF]/15">
                        <div className="text-xs font-medium text-[#2E263D]/60 dark:text-[#E7E3FC]/70">Active Roles</div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {auth.roles.length > 0 ? (
                                auth.roles.map((role) => (
                                    <span
                                        key={role}
                                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${roleBadgeTone(role)}`}
                                    >
                                        {role}
                                    </span>
                                ))
                            ) : (
                                <span className="text-xs text-[#2E263D]/50 dark:text-[#E7E3FC]/50">No roles</span>
                            )}
                        </div>
                    </div>
                )}
            </aside>

            {/* Main Container */}
            <div
                className={`flex min-h-screen flex-col transition-all duration-200 ${sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[260px]'}`}
            >
                {/* Floating Top App Bar */}
                <header className="sticky top-0 z-20 px-4 pt-3 sm:px-6">
                    <div className="materio-card flex h-16 items-center justify-between bg-white/90 px-4 backdrop-blur-md sm:px-6 dark:bg-[#312D4B]/90">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setMobileOpen(true)}
                                className="rounded-lg p-2 text-[#2E263D]/70 hover:bg-[#2E263D]/5 lg:hidden dark:text-[#E7E3FC]/80"
                            >
                                <Menu className="h-5 w-5" />
                            </button>
                            <div>
                                <h1 className="text-base font-semibold text-[#2E263D] sm:text-lg dark:text-white">
                                    {title}
                                </h1>
                                {subtitle && (
                                    <p className="hidden text-xs text-[#2E263D]/55 sm:block dark:text-[#E7E3FC]/60">
                                        {subtitle}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-3">
                            <span className="hidden rounded-full bg-[#8C57FF]/10 px-2.5 py-1 text-xs font-medium text-[#8C57FF] md:inline-flex">
                                {name} · {auth.permissions.length} permissions
                            </span>

                            <button
                                type="button"
                                onClick={toggleTheme}
                                title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                                className="flex h-9 w-9 items-center justify-center rounded-full text-[#2E263D]/75 transition hover:bg-[#2E263D]/5 dark:text-[#E7E3FC]/80 dark:hover:bg-[#E7E3FC]/10"
                            >
                                {darkMode ? (
                                    <Sun className="h-[19px] w-[19px]" />
                                ) : (
                                    <Moon className="h-[19px] w-[19px]" />
                                )}
                            </button>

                            {user && (
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => setUserMenuOpen((v) => !v)}
                                        className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 transition hover:bg-[#2E263D]/5 dark:hover:bg-[#E7E3FC]/10"
                                    >
                                        <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-[#8C57FF]/15 text-xs font-bold text-[#8C57FF]">
                                            {initialsFor(user.name)}
                                            <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#56CA00] dark:border-[#312D4B]" />
                                        </div>
                                        <div className="hidden text-left sm:block">
                                            <div className="text-sm font-semibold leading-tight text-[#2E263D] dark:text-white">
                                                {user.name}
                                            </div>
                                            <div className="text-[11px] text-[#2E263D]/55 dark:text-[#E7E3FC]/60">
                                                {auth.roles[0] ?? 'user'}
                                            </div>
                                        </div>
                                    </button>

                                    {userMenuOpen && (
                                        <>
                                            <button
                                                type="button"
                                                aria-label="Close user menu"
                                                onClick={() => setUserMenuOpen(false)}
                                                className="fixed inset-0 z-10 cursor-default"
                                            />
                                            <div className="materio-card absolute right-0 z-20 mt-2 w-60 border border-[#2E263D]/10 p-2 dark:border-[#E7E3FC]/10">
                                                <div className="border-b border-[#2E263D]/10 px-3 py-2.5 dark:border-[#E7E3FC]/10">
                                                    <div className="text-sm font-semibold text-[#2E263D] dark:text-white">
                                                        {user.name}
                                                    </div>
                                                    <div className="truncate text-xs text-[#2E263D]/60 dark:text-[#E7E3FC]/60">
                                                        {user.email}
                                                    </div>
                                                </div>
                                                <div className="pt-1.5">
                                                    <Link
                                                        href="/logout"
                                                        method="post"
                                                        as="button"
                                                        className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium text-[#FF4C51] transition hover:bg-[#FF4C51]/10"
                                                    >
                                                        <LogOut className="h-4 w-4" />
                                                        Sign Out
                                                    </Link>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                {/* Flash Toast */}
                {showToast && activeMessage && (
                    <div className="px-4 pt-4 sm:px-6">
                        <div className="flex items-center justify-between gap-3 rounded-lg border border-[#56CA00]/30 bg-[#56CA00]/12 px-4 py-3 text-sm font-medium text-[#3C9400] dark:bg-[#56CA00]/20 dark:text-[#7CE82A]">
                            <div className="flex items-center gap-2.5">
                                <CheckCircle2 className="h-4 w-4 shrink-0" />
                                <span>{activeMessage}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDismissedToast(activeMessage)}
                                className="rounded p-0.5 opacity-70 hover:opacity-100"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                )}

                {/* Page Content */}
                <main className="flex-1 p-4 sm:p-6">{children}</main>
            </div>
        </div>
    );
}
