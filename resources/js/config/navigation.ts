import {
    Activity,
    Building2,
    CalendarClock,
    ClipboardList,
    FileText,
    LayoutDashboard,
    NotebookText,
    Pill,
    Receipt,
    ShieldAlert,
    ShieldCheck,
    Stethoscope,
    UserCog,
    Users,
} from 'lucide-react';

import type { NavGroup, NavItem } from '@/types/navigation';

export const appNavGroups: NavGroup[] = [
    {
        label: 'Pelayanan',
        items: [
            {
                title: 'Beranda',
                href: '/dashboard',
                icon: LayoutDashboard,
            },
            {
                title: 'Pendaftaran',
                href: '/visits',
                icon: ClipboardList,
            },
            {
                title: 'Pemeriksaan',
                href: '/visits?stage=examining',
                icon: Stethoscope,
            },
            {
                title: 'Farmasi',
                href: '/visits?stage=pharmacy',
                icon: Pill,
            },
            {
                title: 'Kasir',
                href: '/visits?stage=billing',
                icon: Receipt,
            },
        ],
    },
    {
        label: 'Manajemen',
        items: [
            {
                title: 'Pasien',
                href: '/patients',
                icon: Users,
            },
            {
                title: 'Obat',
                href: '/medications',
                icon: Pill,
            },
            {
                title: 'Rekam Medis',
                href: '/medical-records',
                icon: FileText,
            },
            {
                title: 'Jadwal Pasien',
                href: '/schedules',
                icon: CalendarClock,
            },
            {
                title: 'Tindakan',
                href: '/procedures',
                icon: Activity,
            },
            {
                title: 'Dokter',
                href: '/doctors',
                icon: Stethoscope,
            },
            {
                title: 'Template SOAP',
                href: '/soap-templates',
                icon: NotebookText,
            },
            {
                title: 'Invoice',
                href: '/invoices',
                icon: Receipt,
            },
        ],
    },
];

export const adminNavGroup: NavGroup = {
    label: 'Admin Platform',
    items: [
        {
            title: 'Panel Admin',
            href: '/admin',
            icon: ShieldAlert,
        },
    ],
};

export const settingsNavItems: NavItem[] = [
    {
        title: 'Profil',
        href: '/settings/profile',
        icon: UserCog,
    },
    {
        title: 'Klinik',
        href: '/settings/clinics',
        icon: Building2,
    },
    {
        title: 'Keamanan',
        href: '/settings/security',
        icon: ShieldCheck,
    },
];
