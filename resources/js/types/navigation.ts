import type { AuthAbilities } from '@/types';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
    title: string;
    href?: string;
    icon?: LucideIcon;
    badge?: string;
    adminOnly?: boolean;
    ability?: keyof AuthAbilities;
    children?: NavItem[];
}

export interface NavGroup {
    label: string;
    items: NavItem[];
}

export interface BreadcrumbItem {
    title: string;
    href?: string;
}
