import { Form, usePage } from '@inertiajs/react';

import { FormField } from '@/components/common/form-field';
import { PasswordInput } from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SettingsLayout } from '@/layouts/settings/settings-layout';
import type { SharedProps } from '@/types';

export default function Password() {
    const { props } = usePage<SharedProps>();
    const hasPassword = props.auth?.user?.has_password ?? true;

    return (
        <SettingsLayout
            title="Kata Sandi"
            description="Gunakan kata sandi yang kuat untuk menjaga keamanan akun."
            breadcrumbs={[
                { title: 'Beranda', href: '/dashboard' },
                { title: 'Pengaturan', href: '/settings/profile' },
                { title: 'Kata Sandi' },
            ]}
        >
            <Card>
                <CardHeader>
                    <CardTitle>{hasPassword ? 'Ubah Kata Sandi' : 'Atur Kata Sandi'}</CardTitle>
                    <CardDescription>
                        {hasPassword
                            ? 'Mengubah kata sandi akan mengeluarkan sesi aktif di perangkat lain.'
                            : 'Anda masuk menggunakan akun Google. Atur kata sandi jika ingin masuk dengan email/username.'}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Form
                        action="/settings/password"
                        method="put"
                        resetOnSuccess
                        className="space-y-4"
                    >
                        {({ errors, processing }) => (
                            <>
                                {hasPassword && (
                                    <FormField
                                        label="Kata Sandi Saat Ini"
                                        htmlFor="current_password"
                                        error={errors.current_password}
                                    >
                                        <PasswordInput
                                            id="current_password"
                                            name="current_password"
                                            autoComplete="current-password"
                                            required
                                        />
                                    </FormField>
                                )}

                                <FormField
                                    label="Kata Sandi Baru"
                                    htmlFor="password"
                                    error={errors.password}
                                >
                                    <PasswordInput
                                        id="password"
                                        name="password"
                                        autoComplete="new-password"
                                        showStrength
                                        required
                                    />
                                </FormField>

                                <FormField
                                    label="Konfirmasi Kata Sandi"
                                    htmlFor="password_confirmation"
                                    error={errors.password_confirmation}
                                >
                                    <PasswordInput
                                        id="password_confirmation"
                                        name="password_confirmation"
                                        autoComplete="new-password"
                                        required
                                    />
                                </FormField>

                                <Button type="submit" disabled={processing}>
                                    {processing ? 'Menyimpan...' : 'Simpan Kata Sandi'}
                                </Button>
                            </>
                        )}
                    </Form>
                </CardContent>
            </Card>
        </SettingsLayout>
    );
}
