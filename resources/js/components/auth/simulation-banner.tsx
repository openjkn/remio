import { router, usePage } from '@inertiajs/react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type { SharedProps } from '@/types';

export function SimulationBanner() {
    const { props } = usePage<SharedProps>();
    if (!props.auth?.simulating) {
        return null;
    }

    return (
        <Alert className="border-amber-500/40 bg-amber-500/10">
            <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                <span>Anda sedang masuk sebagai {props.auth.user?.name} (simulasi).</span>
                <Button size="sm" variant="outline" onClick={() => router.delete('/simulation')}>
                    Keluar dari Simulasi
                </Button>
            </AlertDescription>
        </Alert>
    );
}
