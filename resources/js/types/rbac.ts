export interface Permission {
    id: number;
    name: string;
    guard_name: string;
    group_name: string;
    description: string | null;
    created_at: string;
    updated_at: string;
    roles?: Role[];
    users_count?: number;
}

export interface Role {
    id: number;
    name: string;
    guard_name: string;
    description: string | null;
    created_at: string;
    updated_at: string;
    permissions?: Permission[];
    permissions_count?: number;
    users_count?: number;
}

export interface UserRecord {
    id: number;
    name: string;
    email: string;
    email_verified_at: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    roles?: Role[];
    permissions?: Permission[];
}

export interface PaginationLink {
    url: string | null;
    label: string;
    page?: number | null;
    active: boolean;
}

export interface Paginator<T> {
    current_page: number;
    data: T[];
    first_page_url: string | null;
    from: number | null;
    last_page: number;
    last_page_url: string | null;
    links: PaginationLink[];
    next_page_url: string | null;
    path: string;
    per_page: number;
    prev_page_url: string | null;
    to: number | null;
    total: number;
}

export interface AuthContext {
    user: UserRecord | null;
    roles: string[];
    permissions: string[];
}

export interface SharedPageProps {
    name: string;
    isLocal?: boolean;
    status?: string | null;
    auth: AuthContext;
    [key: string]: unknown;
}

export function hasRole(auth: AuthContext | undefined, role: string): boolean {
    return Boolean(auth?.roles?.includes(role));
}

export function hasPermission(auth: AuthContext | undefined, permission: string): boolean {
    if (!auth?.user) return false;
    if (auth.roles?.includes('super-admin')) return true;
    return Boolean(auth.permissions?.includes(permission));
}

export function roleBadgeTone(roleName: string): string {
    switch (roleName) {
        case 'super-admin':
            return 'bg-[#FF4C51]/12 text-[#FF4C51] dark:bg-[#FF4C51]/20';
        case 'admin':
            return 'bg-[#8C57FF]/12 text-[#8C57FF] dark:bg-[#8C57FF]/22';
        case 'manager':
            return 'bg-[#16B1FF]/12 text-[#16B1FF] dark:bg-[#16B1FF]/20';
        case 'viewer':
            return 'bg-[#56CA00]/12 text-[#56CA00] dark:bg-[#56CA00]/20';
        default:
            return 'bg-[#FFB400]/12 text-[#D99600] dark:bg-[#FFB400]/20 dark:text-[#FFB400]';
    }
}

export function initialsFor(name: string): string {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}
