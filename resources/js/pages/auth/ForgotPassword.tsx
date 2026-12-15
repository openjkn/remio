import { Form, Link } from '@inertiajs/react';

import { FormField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AuthLayout } from '@/layouts/auth/auth-layout';

export default function ForgotPassword() {
    return (
        <AuthLayout
            title="Lupa Kata Sandi"
            heading="Pulihkan Kata Sandi"
            description="Masukkan email Anda dan instruksi pengaturan ulang akan dikirimkan."
            footer={
                <Link href="/login" className="font-medium text-primary hover:underline">
                    Kembali ke halaman masuk
                </Link>
            }
        >
            <Form action="/forgot-password" method="post" className="space-y-4">
                {({ errors, processing }) => (
                    <>
                        <FormField label="Email" htmlFor="email" error={errors.email}>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                autoFocus
                                required
                                placeholder="Email"
                            />
                        </FormField>

                        <Button type="submit" className="w-full" disabled={processing}>
                            {processing ? 'Mengirim...' : 'RESET'}
                        </Button>
                    </>
                )}
            </Form>
        </AuthLayout>
    );
}
