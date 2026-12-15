import { Form, router } from '@inertiajs/react';

import { Button } from '@/components/ui/button';
import { AuthLayout } from '@/layouts/auth/auth-layout';

interface VerifyEmailProps {
    email: string;
}

export default function VerifyEmail({ email }: VerifyEmailProps) {
    return (
        <AuthLayout
            title="Verifikasi Email"
            heading="Verifikasi Email Anda"
            description={`Tautan verifikasi telah dikirim ke ${email}.`}
        >
            <div className="space-y-3">
                <Form action="/email/verification-notification" method="post">
                    {({ processing }) => (
                        <Button type="submit" className="w-full" disabled={processing}>
                            {processing ? 'Mengirim...' : 'Kirim Ulang Email Verifikasi'}
                        </Button>
                    )}
                </Form>

                <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => router.post('/logout')}
                >
                    Keluar
                </Button>
            </div>
        </AuthLayout>
    );
}
