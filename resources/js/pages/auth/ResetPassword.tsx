import { Form } from '@inertiajs/react';

import { FormField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AuthLayout } from '@/layouts/auth/auth-layout';

interface ResetPasswordProps {
    token: string;
    email: string;
}

export default function ResetPassword({ token, email }: ResetPasswordProps) {
    return (
        <AuthLayout
            title="Atur Ulang Kata Sandi"
            heading="Buat Kata Sandi Baru"
            description="Masukkan kata sandi baru untuk akun Anda."
        >
            <Form action="/reset-password" method="post" className="space-y-4">
                {({ errors, processing }) => (
                    <>
                        <input type="hidden" name="token" value={token} />

                        <FormField label="Email" htmlFor="email" error={errors.email}>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                value={email}
                                readOnly
                                autoComplete="username"
                                className="bg-muted"
                            />
                        </FormField>

                        <FormField label="Kata Sandi Baru" htmlFor="password" error={errors.password}>
                            <Input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="new-password"
                                autoFocus
                                required
                            />
                        </FormField>

                        <FormField
                            label="Konfirmasi Kata Sandi"
                            htmlFor="password_confirmation"
                            error={errors.password_confirmation}
                        >
                            <Input
                                id="password_confirmation"
                                name="password_confirmation"
                                type="password"
                                autoComplete="new-password"
                                required
                            />
                        </FormField>

                        <Button type="submit" className="w-full" disabled={processing}>
                            {processing ? 'Menyimpan...' : 'Simpan Kata Sandi'}
                        </Button>
                    </>
                )}
            </Form>
        </AuthLayout>
    );
}
