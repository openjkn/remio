import {
    Activity,
    Building2,
    CalendarClock,
    ClipboardList,
    Copy,
    FileText,
    History,
    Layers,
    LayoutDashboard,
    Megaphone,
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
            {
                title: 'Manajemen',
                icon: Layers,
                children: [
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
                        title: 'Tindakan',
                        href: '/procedures',
                        icon: Activity,
                    },
                    {
                        title: 'Jadwal Pasien',
                        href: '/schedules',
                        icon: CalendarClock,
                    },
                    {
                        title: 'Dokter',
                        ability: 'viewDoctors',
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
        ],
    },
];

export const adminNavGroup: NavGroup = {
    label: 'Admin Platform',
    items: [
        {
            title: 'Admin',
            icon: ShieldAlert,
            children: [
                {
                    title: 'Klinik',
                    href: '/admin/clinics',
                    icon: Building2,
                },
                {
                    title: 'User',
                    href: '/admin/users',
                    icon: Users,
                },
                {
                    title: 'Diagnosis',
                    href: '/admin/diagnoses',
                    icon: FileText,
                },
                {
                    title: 'Golongan Obat',
                    href: '/admin/drug-categories',
                    icon: Pill,
                },
                {
                    title: 'Dokter',
                    href: '/admin/doctors',
                    icon: Stethoscope,
                },
                {
                    title: 'Spesialis',
                    href: '/admin/specialists',
                    icon: Activity,
                },
                {
                    title: 'Berita',
                    href: '/admin/announcements',
                    icon: Megaphone,
                },
                {
                    title: 'RM Ganda',
                    href: '/admin/duplicate-records',
                    icon: Copy,
                },
            ],
        },
        {
            title: 'Histori Akses',
            href: '/settings/access-history',
            icon: History,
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
        title: 'Keamanan',
        href: '/settings/security',
        icon: ShieldCheck,
    },
    {
        title: 'Klinik',
        href: '/settings/clinics',
        icon: Building2,
    },
];
