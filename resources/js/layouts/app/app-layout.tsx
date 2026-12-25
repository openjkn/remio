import type { ReactNode } from 'react';
import { Head } from '@inertiajs/react';

import { VerificationBanner } from '@/components/auth/verification-banner';
import { SimulationBanner } from '@/components/auth/simulation-banner';
import { FlashBanner } from '@/components/common/flash-banner';
import { WhatsappLink } from '@/components/common/whatsapp-link';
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
                        <SimulationBanner />
                        <VerificationBanner />
                        <FlashBanner />
                        {children}
                        <footer className="mt-auto pt-6 text-center text-xs text-muted-foreground print:hidden">
                            REMIO &middot; <WhatsappLink />
                        </footer>
                    </main>
                </SidebarInset>
            </SidebarProvider>
        </TooltipProvider>
    );
}
