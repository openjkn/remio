import { Form, usePage } from '@inertiajs/react';
import { MailWarning } from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type { SharedProps } from '@/types';

export function VerificationBanner() {
    const { props } = usePage<SharedProps>();
    const user = props.auth?.user;

    if (!user || user.email_verified_at) {
        return null;
    }

    return (
        <Alert className="border-amber-500/30 bg-amber-500/10 text-amber-950 dark:text-amber-200">
            <MailWarning className="size-4 text-amber-600 dark:text-amber-400" />
            <AlertTitle>Verifikasi alamat email Anda</AlertTitle>
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>
                    Silakan verifikasi <strong>{user.email}</strong> untuk mengaktifkan semua fitur.
                </span>
                <Form action="/email/verification-notification" method="post">
                    {({ processing }) => (
                        <Button type="submit" size="xs" variant="outline" disabled={processing}>
                            {processing ? 'Mengirim...' : 'Kirim ulang tautan'}
                        </Button>
                    )}
                </Form>
            </AlertDescription>
        </Alert>
    );
}
