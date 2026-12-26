import type { ReactNode } from 'react';
import { Head, Link } from '@inertiajs/react';

import { AppLogo } from '@/components/common/app-logo';
import { FlashBanner } from '@/components/common/flash-banner';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { WhatsappLink } from '@/components/common/whatsapp-link';

interface AuthLayoutProps {
    title: string;
    heading?: string;
    description?: string;
    children: ReactNode;
    footer?: ReactNode;
    /** Shown over the bottom of the image column, which small screens hide. */
    aside?: ReactNode;
}

export function AuthLayout({ title, heading, description, children, footer, aside }: AuthLayoutProps) {
    return (
        <>
            <Head title={title} />
            <div className="grid min-h-svh bg-background md:grid-cols-2 lg:grid-cols-3">
                <div className="relative hidden overflow-hidden border-r border-border md:col-span-1 md:block lg:col-span-2">
                    <img src="/images/auth-bg.jpg" alt="REMIO" className="h-full w-full object-cover" />
                    {aside && <div className="absolute bottom-8 left-8 w-full max-w-md pr-8">{aside}</div>}
                </div>

                <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-1">
                    <div className="flex items-center justify-end">
                        <ThemeToggle />
                    </div>

                    <div className="mx-auto flex w-full max-w-sm flex-col gap-6 py-6">
                        <div className="flex flex-col items-center gap-3 text-center">
                            <Link href="/">
                                <AppLogo name="REMIO" />
                            </Link>
                            {heading && (
                                <div className="space-y-1">
                                    <h1 className="text-xl font-semibold tracking-tight">{heading}</h1>
                                    {description && <p className="text-sm text-muted-foreground">{description}</p>}
                                </div>
                            )}
                        </div>

                        <FlashBanner />

                        {children}

                        {footer && <div className="text-center text-sm text-muted-foreground">{footer}</div>}
                    </div>

                    <p className="text-center text-xs text-muted-foreground">
                        Butuh bantuan? <WhatsappLink />
                    </p>
                </div>
            </div>
        </>
    );
}
