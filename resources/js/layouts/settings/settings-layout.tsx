import type { ReactNode } from 'react';
import { Link, usePage } from '@inertiajs/react';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { settingsNavItems } from '@/config/navigation';
import { AppLayout } from '@/layouts/app/app-layout';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types/navigation';

interface SettingsLayoutProps {
    title: string;
    description: string;
    breadcrumbs: BreadcrumbItem[];
    children: ReactNode;
}

export function SettingsLayout({
    title,
    description,
    breadcrumbs,
    children,
}: SettingsLayoutProps) {
    const { url } = usePage();

    return (
        <AppLayout title={title} breadcrumbs={breadcrumbs}>
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                    <p className="text-sm text-muted-foreground">{description}</p>
                </div>
                <Separator />
                <div className="flex flex-col gap-8 lg:flex-row">
                    <aside className="w-full lg:w-52 shrink-0">
                        <nav className="flex flex-row flex-wrap gap-1 lg:flex-col">
                            {settingsNavItems.map((item) => {
                                const Icon = item.icon;
                                const href = item.href ?? '';
                                const active = url === href || (href !== '' && url.startsWith(href + '/'));

                                return (
                                    <Button
                                        key={href}
                                        variant={active ? 'secondary' : 'ghost'}
                                        className={cn(
                                            'justify-start gap-2',
                                            active && 'font-medium',
                                        )}
                                        nativeButton={false}
                                        render={<Link href={href} />}
                                    >
                                        {Icon && <Icon className="size-4" />}
                                        <span>{item.title}</span>
                                    </Button>
                                );
                            })}
                        </nav>
                    </aside>
                    <div className="flex-1 max-w-2xl space-y-6">{children}</div>
                </div>
            </div>
        </AppLayout>
    );
}
