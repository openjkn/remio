import type { ReactNode } from 'react';
import { Head } from '@inertiajs/react';

import { VerificationBanner } from '@/components/auth/verification-banner';
import { FlashBanner } from '@/components/common/flash-banner';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppHeader } from '@/layouts/app/app-header';
import { AppSidebar } from '@/layouts/app/app-sidebar';
import type { BreadcrumbItem } from '@/types/navigation';

interface AppLayoutProps {
    title?: string;
    breadcrumbs?: BreadcrumbItem[];
    children: ReactNode;
}

export function AppLayout({ title, breadcrumbs = [], children }: AppLayoutProps) {
    return (
        <TooltipProvider>
            {title && <Head title={title} />}
            <SidebarProvider>
                <AppSidebar />
                <SidebarInset>
                    <AppHeader breadcrumbs={breadcrumbs} />
                    <main className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                        <VerificationBanner />
                        <FlashBanner />
                        {children}
                    </main>
                </SidebarInset>
            </SidebarProvider>
        </TooltipProvider>
    );
}
