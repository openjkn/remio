import { Head, Link, usePage } from '@inertiajs/react';
import {
    Activity,
    Building2,
    Check,
    ChevronDown,
    ClipboardList,
    Clock,
    CreditCard,
    FileCheck2,
    FileText,
    Globe,
    HeartPulse,
    Lock,
    Menu,
    Pill,
    Printer,
    ShieldCheck,
    Stethoscope,
    UserCheck,
    Users,
    X,
} from 'lucide-react';
import { useState } from 'react';

import { AppLogo } from '@/components/common/app-logo';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { Button } from '@/components/ui/button';
import type { SharedProps } from '@/types';

interface Props {
    laravelVersion: string;
}

const FEATURES = [
    {
        id: 'integrated',
        title: 'Kemudahan Mendukung Standar RME',
        description:
            'Pengelolaan rekam medis elektronik yang terstruktur untuk membantu fasilitas kesehatan memenuhi standar pelayanan dan regulasi Permenkes No. 24 Tahun 2022.',
        image: '/images/landing/fitur-integrated.jpg',
        alt: 'Ilustrasi standar rekam medis elektronik REMIO',
    },
    {
        id: 'secure',
        title: 'Rekam Medis yang Aman & Terkontrol',
        description:
            'Dilengkapi kontrol akses berbasis peran, pencatatan riwayat akses, serta penguncian rekam medis untuk menjaga kerahasiaan dan integritas data pasien.',
        image: '/images/landing/fitur-secure.jpg',
        alt: 'Ilustrasi keamanan data rekam medis REMIO',
    },
    {
        id: 'print',
        title: 'Cetak Dokumen Medis Sekali Klik',
        description:
            'Buat dan cetak surat rujukan, surat keterangan sakit, surat sehat, resep obat, hingga resume medis pasien secara praktis langsung dari satu sistem.',
        image: '/images/landing/fitur-print.jpg',
        alt: 'Ilustrasi cetak dokumen medis sekali klik',
    },
    {
        id: 'management',
        title: 'Manajemen Klinik, Farmasi & Kasir',
        description:
            'Pantau aktivitas kunjungan harian, kelola template SOAP, atur stok obat di farmasi, hingga proses pembayaran pasien secara terpadu.',
        image: '/images/landing/fitur-management.jpg',
        alt: 'Ilustrasi dashboard manajemen klinik dan farmasi',
    },
] as const;

const TESTIMONIALS = [
    {
        id: 'doctor',
        quotePrefix: 'Pencatatan riwayat pasien menjadi ',
        highlight1: 'jauh lebih rapi dan mudah dibaca',
        quoteMiddle: ' dibandingkan berkas kertas. Melihat riwayat kunjungan dan pemeriksaan sebelumnya ',
        highlight2: 'cukup dalam beberapa detik.',
        quoteSuffix: '',
        name: 'DOKTER PRAKTIK MANDIRI',
        role: 'Layanan Pemeriksaan & SOAP',
        icon: Stethoscope,
    },
    {
        id: 'clinic',
        quotePrefix: '',
        highlight1: 'Alur layanan klinik jadi jauh lebih ringkas!',
        quoteMiddle:
            ' Mulai dari pendaftaran antrian pasien, pencatatan rekam medis online, hingga penyerahan obat tidak lagi bergantung pada lemari berkas kertas.',
        highlight2: '',
        quoteSuffix: '',
        name: 'KLINIK PRATAMA',
        role: 'Operasional Harian Terpadu',
        icon: Building2,
    },
    {
        id: 'pharmacy',
        quotePrefix: 'Resep dari ruang periksa ',
        highlight1: 'langsung terhubung ke farmasi dan kasir',
        quoteMiddle: ', memudahkan pengecekan stok obat serta pembuatan tagihan pasien secara ',
        highlight2: 'cepat dan akurat.',
        quoteSuffix: '',
        name: 'TIM FARMASI & KASIR',
        role: 'Pengelolaan Obat & Tagihan',
        icon: Pill,
    },
    {
        id: 'admin',
        quotePrefix: 'Dengan REMIO, pengelola fasilitas kesehatan dapat memantau ',
        highlight1: 'kunjungan harian dan riwayat layanan',
        quoteMiddle: ' melalui perangkat desktop maupun tablet secara fleksibel, mendukung operasional klinik yang ',
        highlight2: 'lebih paperless.',
        quoteSuffix: '',
        name: 'PENGELOLA KLINIK',
        role: 'Manajemen & Monitoring',
        icon: UserCheck,
    },
] as const;

const PACKAGE_BENEFITS = [
    'Pencatatan Pasien & Rekam Medis SOAP',
    'Manajemen Antrian, Farmasi & Kasir',
    'Berbasis Web & Siap Digunakan',
    'Dukungan Diagnosis ICD-10',
    'Cetak Resep & Surat Keterangan Medis',
    'Dikembangkan oleh OpenJKN (openjkn.org)',
] as const;

export default function Welcome({ laravelVersion }: Props) {
    const { props } = usePage<SharedProps>();
    const user = props.auth?.user;

    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [activeFeatureIndex, setActiveFeatureIndex] = useState(0);
    const [activeTestimonialIndex, setActiveTestimonialIndex] = useState(0);

    const activeFeature = FEATURES[activeFeatureIndex];
    const activeTestimonial = TESTIMONIALS[activeTestimonialIndex];

    return (
        <>
            <Head title="REMIO — Rekam Medis Elektronik oleh OpenJKN" />
            <div className="min-h-svh bg-background text-foreground">
                {/* Sticky Navbar */}
                <nav
                    id="main-navbar"
                    className="sticky top-0 z-50 border-b border-border/60 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85"
                >
                    <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen((prev) => !prev)}
                                className="inline-flex size-9 items-center justify-center rounded-md text-foreground hover:bg-muted md:hidden"
                                aria-label="Toggle navigation"
                                aria-expanded={mobileMenuOpen}
                            >
                                {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
                            </button>
                            <Link href="/" className="shrink-0">
                                <AppLogo name="REMIO" subtitle="oleh OpenJKN" />
                            </Link>
                        </div>

                        <div className="hidden items-center gap-8 text-sm font-medium md:flex">
                            <a href="#benefit" className="text-foreground/80 transition-colors hover:text-[#01bab0]">
                                Keuntungan
                            </a>
                            <a href="#fitur" className="text-foreground/80 transition-colors hover:text-[#01bab0]">
                                Fitur
                            </a>
                            <a href="#paket" className="text-foreground/80 transition-colors hover:text-[#01bab0]">
                                Paket
                            </a>
                            <a href="#testimoni" className="text-foreground/80 transition-colors hover:text-[#01bab0]">
                                Perspektif
                            </a>
                            <a
                                href="https://openjkn.org"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-foreground/80 transition-colors hover:text-[#01bab0]"
                            >
                                OpenJKN
                            </a>
                        </div>

                        <div className="flex items-center gap-2">
                            <ThemeToggle />
                            {user ? (
                                <Button
                                    nativeButton={false}
                                    render={<Link href="/dashboard" />}
                                    className="border-0 bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] font-semibold text-white hover:opacity-90"
                                >
                                    Beranda
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        variant="ghost"
                                        nativeButton={false}
                                        render={<Link href="/login" />}
                                        className="hidden sm:inline-flex"
                                    >
                                        Masuk
                                    </Button>
                                    <Button
                                        nativeButton={false}
                                        render={<Link href="/register" />}
                                        className="border-0 bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] font-semibold text-white hover:opacity-90"
                                    >
                                        Coba Gratis
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>

                    {mobileMenuOpen ? (
                        <div className="border-t border-border/60 bg-background px-4 py-3 md:hidden">
                            <div className="flex flex-col gap-2 text-sm font-medium">
                                <a
                                    href="#benefit"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="rounded-md px-3 py-2 hover:bg-muted"
                                >
                                    Keuntungan
                                </a>
                                <a
                                    href="#fitur"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="rounded-md px-3 py-2 hover:bg-muted"
                                >
                                    Fitur
                                </a>
                                <a
                                    href="#paket"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="rounded-md px-3 py-2 hover:bg-muted"
                                >
                                    Paket
                                </a>
                                <a
                                    href="#testimoni"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="rounded-md px-3 py-2 hover:bg-muted"
                                >
                                    Perspektif
                                </a>
                                <a
                                    href="https://openjkn.org"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="rounded-md px-3 py-2 hover:bg-muted"
                                >
                                    OpenJKN (openjkn.org)
                                </a>
                                {!user ? (
                                    <Link href="/login" className="rounded-md px-3 py-2 hover:bg-muted">
                                        Masuk
                                    </Link>
                                ) : null}
                            </div>
                        </div>
                    ) : null}
                </nav>

                {/* Hero Banner */}
                <header
                    id="home"
                    className="relative flex min-h-[480px] items-center overflow-hidden bg-cover bg-center"
                    style={{ backgroundImage: "url('/images/landing/hero-banner.jpg')" }}
                >
                    <div
                        className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/85 to-white/25 dark:from-background/95 dark:via-background/85 dark:to-background/30"
                        aria-hidden="true"
                    />
                    <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
                        <div className="max-w-lg space-y-5">
                            <h1 className="bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] bg-clip-text text-xl leading-relaxed font-semibold tracking-tight text-transparent sm:text-2xl">
                                Mendukung penerapan Rekam Medis Elektronik sesuai Permenkes No. 24 Tahun 2022,{' '}
                                <span className="font-bold">REMIO</span> hadir sebagai solusi praktis bagi klinik dan
                                praktik mandiri:
                            </h1>
                            <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground sm:text-base">
                                <li>Pencatatan Rekam Medis SOAP yang mudah dan cepat</li>
                                <li>Sistem antrian, farmasi, dan kasir dalam satu alur</li>
                                <li>Pengaturan klinik yang ringkas dan siap digunakan</li>
                                <li>Mendukung standar data kesehatan nasional</li>
                            </ul>
                            <div className="flex flex-wrap gap-3 pt-4">
                                <a
                                    href="https://openjkn.org"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex h-10 min-w-[140px] items-center justify-center rounded-md bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] px-5 text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-90"
                                >
                                    Tentang OpenJKN
                                </a>
                                {user ? (
                                    <Link
                                        href="/dashboard"
                                        className="inline-flex h-10 min-w-[140px] items-center justify-center rounded-md border-2 border-[#01bab0] bg-background/80 px-5 text-sm font-bold text-[#02AC8E] transition-colors hover:bg-gradient-to-br hover:from-[#02AC8E] hover:to-[#00CBD8] hover:text-white"
                                    >
                                        Buka Beranda
                                    </Link>
                                ) : (
                                    <Link
                                        href="/register"
                                        className="inline-flex h-10 min-w-[140px] items-center justify-center rounded-md border-2 border-[#01bab0] bg-background/80 px-5 text-sm font-bold text-[#02AC8E] transition-colors hover:bg-gradient-to-br hover:from-[#02AC8E] hover:to-[#00CBD8] hover:text-white"
                                    >
                                        Coba Gratis
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </header>

                <main>
                    {/* Section Benefit */}
                    <section id="benefit" className="py-12">
                        {/* Benefit 1: Untuk Pasien */}
                        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                            <div className="grid items-center gap-10 md:grid-cols-12">
                                <div className="order-2 space-y-5 md:order-1 md:col-span-6">
                                    <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase sm:text-sm">
                                        Untuk Pasien
                                    </p>
                                    <h2 className="text-2xl font-bold tracking-tight sm:text-4xl">
                                        Standar dan Keamanan Data
                                    </h2>
                                    <p className="text-sm text-muted-foreground sm:text-base">
                                        REMIO merupakan aplikasi rekam medis berbasis web dengan:
                                    </p>
                                    <div className="space-y-4 text-sm text-muted-foreground sm:text-base">
                                        <div className="flex items-start gap-3">
                                            <HeartPulse className="mt-0.5 size-5 shrink-0 text-[#02AC8E]" />
                                            <p>
                                                Dikembangkan selaras dengan standar{' '}
                                                <span className="bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] bg-clip-text font-bold text-transparent">
                                                    Rekam Medis Elektronik
                                                </span>{' '}
                                                nasional
                                            </p>
                                        </div>
                                        <div className="flex items-start gap-3">
                                            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#02AC8E]" />
                                            <p>
                                                Keamanan data terjaga dengan autentikasi modern dan{' '}
                                                <span className="bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] bg-clip-text font-bold text-transparent">
                                                    kontrol akses berbasis peran
                                                </span>
                                            </p>
                                        </div>
                                        <div className="flex items-start gap-3">
                                            <Globe className="mt-0.5 size-5 shrink-0 text-[#02AC8E]" />
                                            <p>Dapat diakses secara fleksibel dari mana saja melalui peramban web</p>
                                        </div>
                                        <div className="flex items-start gap-3">
                                            <Activity className="mt-0.5 size-5 shrink-0 text-[#02AC8E]" />
                                            <p>
                                                Pencatatan riwayat kunjungan, diagnosis ICD-10, dan resume medis yang
                                                terstruktur
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <div className="order-1 flex justify-center md:order-2 md:col-span-6">
                                    <img
                                        src="/images/landing/benefit-patient.jpg"
                                        alt="Keamanan dan standar data pasien REMIO"
                                        className="w-full max-w-md rounded-2xl object-contain transition-transform duration-200 hover:scale-[1.03]"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Benefit 2: Untuk Klinik */}
                        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                            <div className="grid items-center gap-10 md:grid-cols-12">
                                <div className="order-2 space-y-5 md:order-1 md:col-span-6">
                                    <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase sm:text-sm">
                                        Untuk Klinik
                                    </p>
                                    <h2 className="text-2xl font-bold tracking-tight sm:text-4xl">
                                        Rekam Medis Online Terintegrasi dengan Sistem Klinik
                                    </h2>
                                    <p className="text-sm text-muted-foreground sm:text-base">
                                        REMIO menyatukan alur layanan operasional klinik dalam satu aplikasi:
                                    </p>
                                    <div className="space-y-4 text-sm text-muted-foreground sm:text-base">
                                        <div className="flex items-start gap-3">
                                            <Users className="mt-0.5 size-5 shrink-0 text-[#02AC8E]" />
                                            <p>Sistem antrian kunjungan yang terhubung langsung dengan data pasien</p>
                                        </div>
                                        <div className="flex items-start gap-3">
                                            <Pill className="mt-0.5 size-5 shrink-0 text-[#02AC8E]" />
                                            <p>Database obat dan pengelolaan stok farmasi</p>
                                        </div>
                                        <div className="flex items-start gap-3">
                                            <CreditCard className="mt-0.5 size-5 shrink-0 text-[#02AC8E]" />
                                            <p>Integrasi rekam medis dan resep pasien dengan kasir klinik</p>
                                        </div>
                                        <div className="flex items-start gap-3">
                                            <ClipboardList className="mt-0.5 size-5 shrink-0 text-[#02AC8E]" />
                                            <p>Dashboard ringkas untuk memantau aktivitas layanan klinik</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="order-1 flex justify-center md:order-2 md:col-span-6">
                                    <img
                                        src="/images/landing/benefit-clinic.jpg"
                                        alt="Sistem rekam medis terintegrasi untuk klinik"
                                        className="w-full max-w-md rounded-2xl object-contain transition-transform duration-200 hover:scale-[1.03]"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Highlight Grid 1: Kenyamanan yang Anda Dapatkan */}
                        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
                            <h2 className="mb-12 text-center text-2xl font-bold tracking-tight sm:text-4xl">
                                Kenyamanan yang Anda Dapatkan
                            </h2>
                            <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
                                <div className="flex flex-col items-center text-center">
                                    <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#02AC8E]/10 text-[#02AC8E]">
                                        <FileCheck2 className="size-8" />
                                    </div>
                                    <p className="text-sm font-medium sm:text-base">
                                        Pencatatan{' '}
                                        <span className="bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] bg-clip-text font-bold text-transparent">
                                            SOAP &amp; ICD-10
                                        </span>
                                    </p>
                                </div>
                                <div className="flex flex-col items-center text-center">
                                    <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#02AC8E]/10 text-[#02AC8E]">
                                        <Pill className="size-8" />
                                    </div>
                                    <p className="text-sm font-medium sm:text-base">
                                        Manajemen{' '}
                                        <span className="bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] bg-clip-text font-bold text-transparent">
                                            Farmasi &amp; Stok
                                        </span>
                                    </p>
                                </div>
                                <div className="flex flex-col items-center text-center">
                                    <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#02AC8E]/10 text-[#02AC8E]">
                                        <CreditCard className="size-8" />
                                    </div>
                                    <p className="text-sm font-medium sm:text-base">
                                        Kasir klinik dalam{' '}
                                        <span className="bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] bg-clip-text font-bold text-transparent">
                                            satu tempat
                                        </span>
                                    </p>
                                </div>
                                <div className="flex flex-col items-center text-center">
                                    <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#02AC8E]/10 text-[#02AC8E]">
                                        <Lock className="size-8" />
                                    </div>
                                    <p className="text-sm font-medium sm:text-base">
                                        Keamanan data &amp;{' '}
                                        <span className="bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] bg-clip-text font-bold text-transparent">
                                            Akses Terkontrol
                                        </span>
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Highlight Grid 2: Kenapa REMIO? */}
                        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
                            <h2 className="mb-12 text-center text-2xl font-bold tracking-tight sm:text-4xl">
                                Kenapa REMIO ?
                            </h2>
                            <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
                                <div className="flex flex-col items-center text-center">
                                    <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#00CBD8]/10 text-[#02AC8E]">
                                        <Globe className="size-8" />
                                    </div>
                                    <p className="text-sm font-medium sm:text-base">
                                        Dikembangkan oleh <br />
                                        <span className="bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] bg-clip-text font-bold text-transparent">
                                            OpenJKN
                                        </span>
                                    </p>
                                </div>
                                <div className="flex flex-col items-center text-center">
                                    <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#00CBD8]/10 text-[#02AC8E]">
                                        <Building2 className="size-8" />
                                    </div>
                                    <p className="text-sm font-medium sm:text-base">
                                        Dirancang untuk <br />
                                        <span className="bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] bg-clip-text font-bold text-transparent">
                                            Klinik &amp; Praktik Mandiri
                                        </span>
                                    </p>
                                </div>
                                <div className="flex flex-col items-center text-center">
                                    <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#00CBD8]/10 text-[#02AC8E]">
                                        <Clock className="size-8" />
                                    </div>
                                    <p className="text-sm font-medium sm:text-base">
                                        Alur pencatatan <br />
                                        <span className="bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] bg-clip-text font-bold text-transparent">
                                            Cepat &amp; Paperless
                                        </span>
                                    </p>
                                </div>
                                <div className="flex flex-col items-center text-center">
                                    <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#00CBD8]/10 text-[#02AC8E]">
                                        <Printer className="size-8" />
                                    </div>
                                    <p className="text-sm font-medium sm:text-base">
                                        Dokumen &amp; Resep <br />
                                        <span className="bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] bg-clip-text font-bold text-transparent">
                                            Siap Cetak Sekali Klik
                                        </span>
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Section Fitur */}
                    <section id="fitur" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
                        <h2 className="mb-12 text-center text-2xl font-bold tracking-tight sm:text-4xl">
                            Fitur yang Kami Berikan
                        </h2>
                        <div className="grid items-center gap-10 md:grid-cols-12">
                            <div className="flex justify-center md:col-span-6">
                                <img
                                    src={activeFeature.image}
                                    alt={activeFeature.alt}
                                    className="w-full max-w-md rounded-2xl object-contain transition-all duration-300"
                                />
                            </div>
                            <div className="md:col-span-6">
                                <div className="divide-y divide-border border-y border-border">
                                    {FEATURES.map((feature, index) => {
                                        const isOpen = index === activeFeatureIndex;
                                        return (
                                            <div key={feature.id} className="py-1">
                                                <button
                                                    type="button"
                                                    onClick={() => setActiveFeatureIndex(index)}
                                                    aria-expanded={isOpen}
                                                    className="flex w-full items-center justify-between gap-4 py-4 text-left text-base font-semibold transition-colors hover:text-[#02AC8E] sm:text-lg"
                                                >
                                                    <span>{feature.title}</span>
                                                    <ChevronDown
                                                        className={`size-5 shrink-0 text-muted-foreground transition-transform duration-200 ${
                                                            isOpen ? 'rotate-180 text-[#02AC8E]' : ''
                                                        }`}
                                                    />
                                                </button>
                                                {isOpen ? (
                                                    <div className="pb-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
                                                        {feature.description}
                                                    </div>
                                                ) : null}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Section Paket */}
                    <section id="paket" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
                        <h2 className="mb-12 text-center text-2xl font-bold tracking-tight sm:text-4xl">
                            Paket yang Kami Sediakan
                        </h2>
                        <div className="mx-auto max-w-xs rounded-xl border-2 border-[#01bab0] bg-card p-6 shadow-sm">
                            <h3 className="w-fit rounded bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] px-2.5 py-1 text-xs font-bold text-white">
                                OpenJKN — Edisi Klinik
                            </h3>
                            <div className="my-5 text-center">
                                <p className="bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] bg-clip-text text-4xl font-bold text-transparent">
                                    Mulai Gratis
                                </p>
                                <p className="mt-1 text-xs font-medium text-[#02AC8E]">
                                    Untuk Klinik &amp; Praktik Mandiri
                                </p>
                            </div>
                            <div className="mb-8 space-y-3 text-sm text-muted-foreground">
                                {PACKAGE_BENEFITS.map((item) => (
                                    <div key={item} className="flex items-start gap-2.5">
                                        <Check className="mt-0.5 size-4 shrink-0 text-[#02AC8E]" />
                                        <span>{item}</span>
                                    </div>
                                ))}
                            </div>
                            <Link
                                href={user ? '/dashboard' : '/register'}
                                className="mx-auto flex h-10 w-full items-center justify-center rounded-md bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] text-sm font-bold text-white transition-opacity hover:opacity-90"
                            >
                                {user ? 'Buka Aplikasi' : 'Daftar Sekarang'}
                            </Link>
                        </div>
                    </section>

                    {/* Section Testimoni / Perspektif Pengguna */}
                    <section id="testimoni" className="pt-12 pb-8">
                        <h2 className="mb-8 px-4 text-center text-2xl font-bold tracking-tight sm:text-4xl">
                            Apa Kata Mereka?
                        </h2>
                        <div className="bg-muted/50 px-4 py-14 sm:px-6">
                            <div className="mx-auto max-w-2xl">
                                <div className="relative min-h-[240px]">
                                    <span
                                        className="pointer-events-none hidden text-7xl leading-none font-bold text-border select-none sm:float-left sm:mr-4 sm:block"
                                        aria-hidden="true"
                                    >
                                        &ldquo;
                                    </span>
                                    <span
                                        className="pointer-events-none hidden text-7xl leading-none font-bold text-border select-none sm:float-right sm:ml-4 sm:block"
                                        aria-hidden="true"
                                    >
                                        &rdquo;
                                    </span>
                                    <p className="text-center text-base leading-relaxed text-muted-foreground sm:text-xl sm:leading-9">
                                        {activeTestimonial.quotePrefix}
                                        {activeTestimonial.highlight1 ? (
                                            <span className="font-semibold text-foreground">
                                                {activeTestimonial.highlight1}
                                            </span>
                                        ) : null}
                                        {activeTestimonial.quoteMiddle}
                                        {activeTestimonial.highlight2 ? (
                                            <span className="font-semibold text-foreground">
                                                {activeTestimonial.highlight2}
                                            </span>
                                        ) : null}
                                        {activeTestimonial.quoteSuffix}
                                    </p>
                                    <div className="mt-8 text-center">
                                        <p className="text-sm font-bold tracking-wide text-foreground">
                                            {activeTestimonial.name}
                                        </p>
                                        <p className="text-xs text-muted-foreground sm:text-sm">
                                            {activeTestimonial.role}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-8 flex items-center justify-center gap-4">
                                    {TESTIMONIALS.map((item, index) => {
                                        const Icon = item.icon;
                                        const isActive = index === activeTestimonialIndex;
                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                onClick={() => setActiveTestimonialIndex(index)}
                                                aria-label={item.name}
                                                aria-pressed={isActive}
                                                className={`flex size-12 items-center justify-center rounded-full border-2 transition-all sm:size-14 ${
                                                    isActive
                                                        ? 'scale-110 border-[#02AC8E] bg-gradient-to-br from-[#02AC8E] to-[#00CBD8] text-white shadow-md'
                                                        : 'border-border bg-background text-muted-foreground hover:border-[#02AC8E]/60'
                                                }`}
                                            >
                                                <Icon className="size-5 sm:size-6" />
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </section>
                </main>

                {/* Footer */}
                <footer className="mt-12 bg-[#0A192F] px-4 py-12 text-sm text-white sm:px-6">
                    <div className="mx-auto grid max-w-5xl gap-8 sm:grid-cols-3">
                        <div className="space-y-3">
                            <div className="flex items-center gap-2.5">
                                <img
                                    src="/images/remio-icon.jpg"
                                    alt="REMIO"
                                    className="size-8 rounded-lg bg-white object-cover p-0.5"
                                />
                                <span className="text-base font-bold tracking-tight">REMIO</span>
                            </div>
                            <p className="max-w-xs text-xs leading-relaxed text-slate-300">
                                Aplikasi Sistem Informasi Pencatatan Rekam Medis Pasien Berbasis Web untuk klinik dan
                                praktik mandiri.
                            </p>
                        </div>

                        <div className="space-y-2 sm:justify-self-center">
                            <p className="text-xs text-slate-300">Dikembangkan oleh:</p>
                            <a
                                href="https://openjkn.org"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-white transition-colors hover:text-[#00CBD8]"
                            >
                                <Globe className="size-5 text-[#00CBD8]" />
                                OpenJKN
                            </a>
                            <p className="text-xs text-slate-400">openjkn.org</p>
                        </div>

                        <div className="space-y-2.5 sm:justify-self-end">
                            <a
                                href="https://openjkn.org"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 text-xs text-slate-200 hover:text-[#00CBD8]"
                            >
                                <Globe className="size-4 shrink-0 text-[#00CBD8]" />
                                <span>https://openjkn.org</span>
                            </a>
                            <Link
                                href="/login"
                                className="flex items-center gap-2 text-xs text-slate-200 hover:text-[#00CBD8]"
                            >
                                <FileText className="size-4 shrink-0 text-[#00CBD8]" />
                                <span>Masuk ke Aplikasi REMIO</span>
                            </Link>
                            <Link
                                href="/register"
                                className="flex items-center gap-2 text-xs text-slate-200 hover:text-[#00CBD8]"
                            >
                                <UserCheck className="size-4 shrink-0 text-[#00CBD8]" />
                                <span>Daftar Akun Baru</span>
                            </Link>
                        </div>
                    </div>
                    <div className="mx-auto mt-10 max-w-5xl border-t border-white/10 pt-6 text-center text-xs text-slate-400">
                        &copy; {new Date().getFullYear()} OpenJKN &middot; REMIO (Laravel Go v{laravelVersion})
                    </div>
                </footer>
            </div>
        </>
    );
}
