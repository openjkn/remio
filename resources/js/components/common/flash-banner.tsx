import { usePage } from '@inertiajs/react';
import { CheckCircle2 } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import type { SharedProps } from '@/types';

export function FlashBanner({ message }: { message?: string | null }) {
    const page = usePage<SharedProps>();
    const flashStatus = typeof page.flash?.status === 'string' ? page.flash.status : null;
    const propStatus = typeof page.props.status === 'string' ? page.props.status : null;
    const text = message ?? flashStatus ?? propStatus;

    if (!text) {
        return null;
    }

    return (
        <Alert className="border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200">
            <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
            <AlertDescription>{text}</AlertDescription>
        </Alert>
    );
}
