import { Head, Link, usePage } from '@inertiajs/react';

import { AppLogo } from '@/components/common/app-logo';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { Button } from '@/components/ui/button';
import type { SharedProps } from '@/types';

interface Props {
    laravelVersion: string;
}

export default function Welcome({ laravelVersion }: Props) {
    const { props } = usePage<SharedProps>();
    const user = props.auth?.user;

    return (
        <>
            <Head title="REMIO" />
            <div className="flex min-h-svh flex-col bg-background text-foreground">
                <header className="border-b border-border/60">
                    <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
                        <Link href="/">
                            <AppLogo name="REMIO" subtitle="Rekam Medis Klinik" />
                        </Link>
                        <div className="flex items-center gap-2">
                            <ThemeToggle />
                            {user ? (
                                <Button nativeButton={false} render={<Link href="/dashboard" />}>
                                    Beranda
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        variant="ghost"
                                        nativeButton={false}
                                        render={<Link href="/login" />}
                                    >
                                        Masuk
                                    </Button>
                                    <Button
                                        nativeButton={false}
                                        render={<Link href="/register" />}
                                    >
                                        Daftar
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-6 px-6 py-16">
                    <div className="max-w-2xl space-y-4">
                        <span className="inline-flex rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground">
                            REMIO &middot; Laravel Go v{laravelVersion}
                        </span>
                        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
                            Sistem rekam medis klinik yang cepat dan terstruktur.
                        </h1>
                        <p className="text-base leading-relaxed text-muted-foreground">
                            Kelola pendaftaran, pemeriksaan SOAP, farmasi, dan kasir klinik dalam
                            satu sistem terpadu.
                        </p>
                        <div className="flex flex-wrap gap-3 pt-2">
                            {user ? (
                                <Button
                                    size="lg"
                                    nativeButton={false}
                                    render={<Link href="/dashboard" />}
                                >
                                    Buka Beranda
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        size="lg"
                                        nativeButton={false}
                                        render={<Link href="/register" />}
                                    >
                                        Daftar Sekarang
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
                </main>
            </div>
        </>
    );
}
