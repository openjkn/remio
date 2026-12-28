import { Form, Link, usePage } from '@inertiajs/react';
import { ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';

import { SocialLoginButtons } from '@/components/auth/social-login-buttons';
import { FormField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AuthLayout } from '@/layouts/auth/auth-layout';
import type { Announcement, SharedProps } from '@/types';

interface LoginProps {
    canResetPassword?: boolean;
    announcements?: Announcement[];
}

function AnnouncementRotator({ announcements }: { announcements: Announcement[] }) {
    const [index, setIndex] = useState(0);

    useEffect(() => {
        if (announcements.length < 2) return;
        const timer = window.setInterval(() => setIndex((i) => (i + 1) % announcements.length), 5000);
        return () => window.clearInterval(timer);
    }, [announcements.length]);

    const current = announcements[index];
    if (!current) return null;

    return (
        <div className="rounded-lg border bg-card p-4 text-sm shadow-sm">
            <p className="font-medium">{current.title}</p>
            <p className="mt-1 whitespace-pre-line text-muted-foreground">{current.body}</p>
        </div>
    );
}

export default function Login({ canResetPassword = true, announcements = [] }: LoginProps) {
    const [remember, setRemember] = useState(true);
    const [expanded, setExpanded] = useState(false);
    const { socialProviders, errors: pageErrors } = usePage<SharedProps & { errors: Record<string, string> }>().props;

    // Google leads when it is available, so the password form waits until asked for.
    const showForm =
        expanded || !socialProviders?.includes('google') || Boolean(pageErrors?.login || pageErrors?.password);

    return (
        <AuthLayout
            title="Masuk"
            aside={announcements.length > 0 && <AnnouncementRotator announcements={announcements} />}
            heading="Masuk ke REMIO"
        >
            <div className="space-y-5">
                <SocialLoginButtons label="Masuk dengan Google" />

                {showForm ? (
                    <Form action="/login" method="post" className="space-y-4">
                        {({ errors, processing }) => (
                            <>
                                <FormField
                                    className="gap-1.5"
                                    label="Email atau Username"
                                    htmlFor="login"
                                    error={errors.login}
                                >
                                    <Input
                                        id="login"
                                        name="login"
                                        type="text"
                                        autoComplete="username"
                                        autoFocus
                                        required
                                        placeholder="Email atau username"
                                    />
                                </FormField>

                                <FormField
                                    className="gap-1.5"
                                    label="Kata Sandi"
                                    htmlFor="password"
                                    error={errors.password}
                                >
                                    <Input
                                        id="password"
                                        name="password"
                                        type="password"
                                        autoComplete="current-password"
                                        required
                                        placeholder="Kata sandi"
                                    />
                                </FormField>

                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <input type="hidden" name="remember" value={remember ? 'true' : 'false'} />
                                        <Checkbox
                                            id="remember"
                                            checked={remember}
                                            onCheckedChange={(checked) => setRemember(checked === true)}
                                        />
                                        <Label htmlFor="remember" className="font-normal text-muted-foreground">
                                            Ingat saya
                                        </Label>
                                    </div>

                                    {canResetPassword && (
                                        <Link
                                            href="/forgot-password"
                                            className="text-xs text-muted-foreground hover:text-primary hover:underline"
                                        >
                                            Lupa kata sandi?
                                        </Link>
                                    )}
                                </div>

                                <Button type="submit" className="w-full" disabled={processing}>
                                    {processing ? 'Memproses...' : 'MASUK'}
                                </Button>
                            </>
                        )}
                    </Form>
                ) : (
                    <Button variant="ghost" className="w-full" onClick={() => setExpanded(true)}>
                        Masuk dengan email atau username
                        <ChevronDown />
                    </Button>
                )}

                <p className="text-center text-sm text-muted-foreground">
                    Belum memiliki akun?{' '}
                    <Link href="/register" className="font-medium text-primary hover:underline">
                        Daftar REMIO
                    </Link>
                </p>

                <div className="md:hidden">
                    <AnnouncementRotator announcements={announcements} />
                </div>
            </div>
        </AuthLayout>
    );
}
