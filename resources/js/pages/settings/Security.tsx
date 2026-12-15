import { Form, usePage } from '@inertiajs/react';
import { useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { PasswordInput } from '@/components/password-input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SettingsLayout } from '@/layouts/settings/settings-layout';
import type { SharedProps } from '@/types';

export default function Security() {
    const { props } = usePage<SharedProps>();
    const user = props.auth?.user;
    const hasPassword = user?.has_password ?? true;
    const [showPasswordForm, setShowPasswordForm] = useState(false);

    return (
        <SettingsLayout
            title="Keamanan"
            description="Kelola kata sandi, akun sosial, dan sesi aktif perangkat lain."
            breadcrumbs={[
                { title: 'Beranda', href: '/dashboard' },
                { title: 'Pengaturan', href: '/settings/profile' },
                { title: 'Keamanan' },
            ]}
        >
            <Card>
                <CardHeader>
                    <CardTitle>Metode Autentikasi</CardTitle>
                    <CardDescription>
                        Ringkasan metode masuk yang aktif pada akun Anda.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                    <div className="space-y-4 rounded-lg border p-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <div className="flex items-center gap-2">
                                    <p className="text-sm font-medium">Kata sandi</p>
                                    <Badge variant={hasPassword ? 'default' : 'secondary'}>
                                        {hasPassword ? 'Aktif' : 'Belum diatur'}
                                    </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {hasPassword
                                        ? 'Aktif untuk masuk via email atau username.'
                                        : 'Anda masuk menggunakan akun Google. Atur kata sandi jika ingin masuk dengan email/username.'}
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setShowPasswordForm((prev) => !prev)}
                            >
                                {showPasswordForm
                                    ? 'Tutup'
                                    : hasPassword
                                      ? 'Ubah Kata Sandi'
                                      : 'Atur Kata Sandi'}
                            </Button>
                        </div>

                        {showPasswordForm && (
                            <Form
                                action="/settings/password"
                                method="put"
                                resetOnSuccess
                                onSuccess={() => setShowPasswordForm(false)}
                                className="space-y-4 border-t pt-4"
                            >
                                {({ errors, processing }) => (
                                    <>
                                        {hasPassword && (
                                            <FormField
                                                label="Kata Sandi Saat Ini"
                                                htmlFor="sec_current_password"
                                                error={errors.current_password}
                                            >
                                                <PasswordInput
                                                    id="sec_current_password"
                                                    name="current_password"
                                                    autoComplete="current-password"
                                                    required
                                                />
                                            </FormField>
                                        )}

                                        <FormField
                                            label="Kata Sandi Baru"
                                            htmlFor="sec_new_password"
                                            error={errors.password}
                                        >
                                            <PasswordInput
                                                id="sec_new_password"
                                                name="password"
                                                autoComplete="new-password"
                                                showStrength
                                                required
                                            />
                                        </FormField>

                                        <FormField
                                            label="Konfirmasi Kata Sandi"
                                            htmlFor="sec_password_confirmation"
                                            error={errors.password_confirmation}
                                        >
                                            <PasswordInput
                                                id="sec_password_confirmation"
                                                name="password_confirmation"
                                                autoComplete="new-password"
                                                required
                                            />
                                        </FormField>

                                        <div className="flex items-center gap-2">
                                            <Button type="submit" disabled={processing}>
                                                {processing ? 'Menyimpan...' : 'Simpan Kata Sandi'}
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                onClick={() => setShowPasswordForm(false)}
                                                disabled={processing}
                                            >
                                                Batal
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </Form>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                        <div>
                            <p className="text-sm font-medium">Akun Sosial</p>
                            <p className="text-xs text-muted-foreground">
                                {user?.provider
                                    ? `Terhubung dengan ${user.provider}.`
                                    : 'Belum terhubung dengan Google.'}
                            </p>
                        </div>
                        {user?.provider ? (
                            <Badge variant="default" className="capitalize">
                                {user.provider}
                            </Badge>
                        ) : (
                            <Button
                                variant="outline"
                                size="sm"
                                nativeButton={false}
                                render={<a href="/auth/google/redirect" />}
                            >
                                <svg viewBox="0 0 24 24" className="mr-1.5 size-4" aria-hidden="true">
                                    <path
                                        fill="#4285F4"
                                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                                    />
                                    <path
                                        fill="#34A853"
                                        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.08.72-2.45 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.14H1.02v3.14C3.05 21.2 7.24 24 12 24Z"
                                    />
                                    <path
                                        fill="#FBBC05"
                                        d="M5.03 14.01c-.25-.72-.39-1.49-.39-2.29s.14-1.57.39-2.29V6.29H1.02C.37 7.58 0 9.04 0 10.72s.37 3.14 1.02 4.43l4.01-3.14Z"
                                    />
                                    <path
                                        fill="#EA4335"
                                        d="M12 4.75c1.79 0 3.4.62 4.67 1.83l3.5-3.5C18.07 1.19 15.3 0 12 0 7.24 0 3.05 2.8 1.02 6.86l4.01 3.14c.98-2.95 3.73-5.25 6.97-5.25Z"
                                    />
                                </svg>
                                Hubungkan dengan Google
                            </Button>
                        )}
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Keluar dari Sesi Perangkat Lain</CardTitle>
                    <CardDescription>
                        Akhiri seluruh sesi aktif dan cookie masuk di browser perangkat lain.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {hasPassword ? (
                        <Form
                            action="/settings/security/logout-others"
                            method="post"
                            resetOnSuccess
                            className="space-y-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <FormField
                                        label="Kata Sandi Saat Ini"
                                        htmlFor="password"
                                        error={errors.password}
                                    >
                                        <PasswordInput
                                            id="password"
                                            name="password"
                                            autoComplete="current-password"
                                            required
                                        />
                                    </FormField>

                                    <Button type="submit" variant="outline" disabled={processing}>
                                        {processing
                                            ? 'Memproses...'
                                            : 'Keluar dari Sesi Lain'}
                                    </Button>
                                </>
                            )}
                        </Form>
                    ) : (
                        <div className="space-y-3">
                            <p className="text-sm text-muted-foreground">
                                Atur kata sandi terlebih dahulu untuk mengelola sesi perangkat lain.
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setShowPasswordForm(true)}
                            >
                                Atur Kata Sandi
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </SettingsLayout>
    );
}
