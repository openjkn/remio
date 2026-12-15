import { Breadcrumbs } from '@/components/common/breadcrumbs';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { BreadcrumbItem } from '@/types/navigation';

export function AppHeader({ breadcrumbs = [] }: { breadcrumbs?: BreadcrumbItem[] }) {
    return (
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
            <div className="flex items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                {breadcrumbs.length > 0 && (
                    <>
                        <Separator orientation="vertical" className="mr-1 h-4" />
                        <Breadcrumbs items={breadcrumbs} />
                    </>
                )}
            </div>
            <div className="flex items-center gap-2">
                <ThemeToggle />
            </div>
        </header>
    );
}
