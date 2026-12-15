import { Link } from '@inertiajs/react';

import { Button } from '@/components/ui/button';
import { AuthLayout } from '@/layouts/auth/auth-layout';

export default function ResetLinkExpired() {
    return (
        <AuthLayout
            title="Tautan Kedaluwarsa"
            heading="Tautan Tidak Valid"
            description="Tautan atur ulang kata sandi ini sudah kedaluwarsa atau pernah digunakan."
        >
            <Button
                className="w-full"
                nativeButton={false}
                render={<Link href="/forgot-password" />}
            >
                Minta Tautan Baru
            </Button>
        </AuthLayout>
    );
}
