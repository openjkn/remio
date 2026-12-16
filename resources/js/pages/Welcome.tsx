import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';

import { AppLogo } from '@/components/common/app-logo';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { Button } from '@/components/ui/button';
import type { SharedProps } from '@/types';

interface Props {
    laravelVersion: string;
}

const CAPABILITIES = [
    'Pendaftaran & antrian pasien',
    'Catatan pemeriksaan dokter',
    'Stok obat & resep farmasi',
    'Pembayaran & cetak surat medis',
] as const;

export default function Welcome(_props: Props) {
    const { props } = usePage<SharedProps>();
    const user = props.auth?.user;

    return (
        <>
            <Head title="REMIO — Rekam Medis Klinik" />
            <div className="flex min-h-svh flex-col justify-between bg-background text-foreground">
                <header className="border-b border-border/60">
                    <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
                        <Link href="/">
                            <AppLogo name="REMIO" subtitle="OpenJKN" />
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

                <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:py-0">
                    <div className="space-y-6 lg:col-span-6">
                        <div className="space-y-3">
                            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                Dikembangkan oleh{' '}
                                <a
                                    href="https://openjkn.org"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
                                >
                                    OpenJKN
                                </a>
                            </p>

                            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl lg:text-[2.75rem] lg:leading-[1.15]">
                                Catatan medis klinik yang rapi dan siap pakai.
                            </h1>

                            <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                                Satu aplikasi web untuk membantu operasional harian klinik dan praktik mandiri tanpa
                                menumpuk berkas kertas.
                            </p>
                        </div>

                        <ul className="grid grid-cols-1 gap-2 text-sm text-foreground/85 sm:grid-cols-2">
                            {CAPABILITIES.map((item) => (
                                <li key={item} className="flex items-center gap-2.5">
                                    <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>

                        <div className="flex flex-wrap gap-3 pt-1">
                            {user ? (
                                <Button size="lg" nativeButton={false} render={<Link href="/dashboard" />}>
                                    Buka Beranda
                                    <ArrowRight className="ml-1.5 size-4" />
                                </Button>
                            ) : (
                                <>
                                    <Button size="lg" nativeButton={false} render={<Link href="/register" />}>
                                        Buat Akun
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
                    </div>

                    <div className="lg:col-span-6">
                        <div className="overflow-hidden rounded-xl ring-1 ring-border">
                            <img
                                src="/images/landing/hero-banner.jpg"
                                alt="Dokter menggunakan aplikasi REMIO di klinik"
                                className="aspect-[16/10] w-full object-cover"
                            />
                        </div>
                    </div>
                </main>

                <footer className="border-t border-border/60">
                    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-muted-foreground sm:px-6">
                        <span>&copy; {new Date().getFullYear()} OpenJKN &middot; REMIO</span>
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
