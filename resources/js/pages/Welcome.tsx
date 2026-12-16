import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, ExternalLink, FileCheck2, Pill, Printer, Receipt } from 'lucide-react';

import { AppLogo } from '@/components/common/app-logo';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { Button } from '@/components/ui/button';
import type { SharedProps } from '@/types';

interface Props {
    laravelVersion: string;
}

const HIGHLIGHTS = [
    { icon: FileCheck2, label: 'SOAP & ICD-10' },
    { icon: Pill, label: 'Farmasi & Stok' },
    { icon: Receipt, label: 'Kasir Terpadu' },
    { icon: Printer, label: 'Cetak Surat Medis' },
] as const;

export default function Welcome({ laravelVersion }: Props) {
    const { props } = usePage<SharedProps>();
    const user = props.auth?.user;

    return (
        <>
            <Head title="REMIO — Rekam Medis Elektronik oleh OpenJKN" />
            <div className="flex min-h-svh flex-col justify-between bg-background text-foreground">
                <header className="border-b border-border/60">
                    <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
                        <Link href="/">
                            <AppLogo name="REMIO" subtitle="oleh OpenJKN" />
                        </Link>
                        <div className="flex items-center gap-2">
                            <ThemeToggle />
                            {user ? (
                                <Button nativeButton={false} render={<Link href="/dashboard" />}>
                                    Beranda
                                </Button>
                            ) : (
                                <>
                                    <Button variant="ghost" nativeButton={false} render={<Link href="/login" />}>
                                        Masuk
                                    </Button>
                                    <Button nativeButton={false} render={<Link href="/register" />}>
                                        Daftar
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:py-0">
                    <div className="space-y-5 lg:col-span-6">
                        <a
                            href="https://openjkn.org"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                        >
                            <span>OpenJKN &middot; openjkn.org</span>
                            <ExternalLink className="size-3" />
                        </a>

                        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
                            Rekam medis klinik yang cepat, rapi, dan terstruktur.
                        </h1>

                        <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                            Kelola pendaftaran pasien, pemeriksaan SOAP, farmasi, dan kasir klinik dalam satu aplikasi
                            web yang ringan dan siap pakai.
                        </p>

                        <div className="flex flex-wrap gap-3 pt-1">
                            {user ? (
                                <Button size="lg" nativeButton={false} render={<Link href="/dashboard" />}>
                                    Buka Beranda
                                    <ArrowRight className="ml-1.5 size-4" />
                                </Button>
                            ) : (
                                <>
                                    <Button size="lg" nativeButton={false} render={<Link href="/register" />}>
                                        Daftar Sekarang
                                        <ArrowRight className="ml-1.5 size-4" />
                                    </Button>
                                    <Button
                                        size="lg"
                                        variant="outline"
                                        nativeButton={false}
                                        render={<Link href="/login" />}
                                    >
                                        Masuk
                                    </Button>
                                </>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 pt-2 sm:grid-cols-4">
                            {HIGHLIGHTS.map(({ icon: Icon, label }) => (
                                <div
                                    key={label}
                                    className="flex items-center gap-2 rounded-lg border border-border/70 bg-card px-3 py-2 text-xs font-medium text-muted-foreground"
                                >
                                    <Icon className="size-3.5 shrink-0 text-primary" />
                                    <span className="truncate">{label}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="lg:col-span-6">
                        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
                            <img
                                src="/images/landing/hero-banner.jpg"
                                alt="Ilustrasi penggunaan REMIO di klinik"
                                className="aspect-[16/10] w-full object-cover"
                            />
                        </div>
                    </div>
                </main>

                <footer className="border-t border-border/60">
                    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-muted-foreground sm:px-6">
                        <span>
                            &copy; {new Date().getFullYear()} OpenJKN &middot; REMIO (Laravel Go v{laravelVersion})
                        </span>
                        <a
                            href="https://openjkn.org"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-foreground"
                        >
                            openjkn.org
                        </a>
                    </div>
                </footer>
            </div>
        </>
    );
}
