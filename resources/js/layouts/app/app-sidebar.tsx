import { Link, usePage } from '@inertiajs/react';
import { ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarRail,
} from '@/components/ui/sidebar';
import { adminNavGroup, appNavGroups } from '@/config/navigation';
import { ClinicSwitcher } from '@/layouts/app/clinic-switcher';
import { NavUser } from '@/layouts/app/nav-user';
import type { SharedProps } from '@/types';
import type { NavItem } from '@/types/navigation';

function isRouteActive(href: string | undefined, url: string): boolean {
    if (!href) return false;
    if (href.includes('?')) {
        return url === href;
    }
    return url === href || (url.startsWith(href + '/') && !url.includes('?'));
}

function ActiveNavItem({ item, url }: { item: NavItem; url: string }) {
    if (item.children && item.children.length > 0) {
        return <CollapsibleNavItem item={item} url={url} />;
    }

    const Icon = item.icon;
    const active = isRouteActive(item.href, url);

    return (
        <SidebarMenuItem>
            <SidebarMenuButton
                isActive={active}
                tooltip={item.title}
                render={<Link href={item.href ?? '#'} />}
            >
                {Icon && <Icon />}
                <span>{item.title}</span>
            </SidebarMenuButton>
        </SidebarMenuItem>
    );
}

function CollapsibleNavItem({ item, url }: { item: NavItem; url: string }) {
    const children = item.children ?? [];
    const hasActiveChild = children.some((child) => isRouteActive(child.href, url));
    const [open, setOpen] = useState(hasActiveChild);

    useEffect(() => {
        if (hasActiveChild) {
            setOpen(true);
        }
    }, [hasActiveChild]);

    const Icon = item.icon;

    return (
        <Collapsible open={open} onOpenChange={setOpen} className="group/collapsible">
            <SidebarMenuItem>
                <CollapsibleTrigger
                    render={
                        <SidebarMenuButton
                            tooltip={item.title}
                            isActive={hasActiveChild}
                            className="w-full"
                        />
                    }
                >
                    {Icon && <Icon />}
                    <span>{item.title}</span>
                    <ChevronDown className="ml-auto size-4 transition-transform group-data-[open]/collapsible:rotate-180" />
                </CollapsibleTrigger>
                <CollapsibleContent>
                    <SidebarMenuSub>
                        {children.map((child) => {
                            const ChildIcon = child.icon;
                            const active = isRouteActive(child.href, url);
                            return (
                                <SidebarMenuSubItem key={child.href ?? child.title}>
                                    <SidebarMenuSubButton
                                        isActive={active}
                                        render={<Link href={child.href ?? '#'} />}
                                    >
                                        {ChildIcon && <ChildIcon />}
                                        <span>{child.title}</span>
                                    </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                            );
                        })}
                    </SidebarMenuSub>
                </CollapsibleContent>
            </SidebarMenuItem>
        </Collapsible>
    );
}

function filterNavItems(items: NavItem[], isAdmin: boolean): NavItem[] {
    return items
        .filter((item) => !item.adminOnly || isAdmin)
        .map((item) =>
            item.children
                ? { ...item, children: filterNavItems(item.children, isAdmin) }
                : item,
        );
}

export function AppSidebar() {
    const { url, props } = usePage<SharedProps>();
    const isAdmin = Boolean(props.auth?.can?.accessAdmin);
    const groups = (isAdmin ? [adminNavGroup] : appNavGroups).map((group) => ({
        ...group,
        items: filterNavItems(group.items, isAdmin),
    }));

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <ClinicSwitcher />
            </SidebarHeader>
            <SidebarContent>
                {groups.map((group) => (
                    <SidebarGroup key={group.label}>
                        <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                        <SidebarMenu>
                            {group.items.map((item) => (
                                <ActiveNavItem
                                    key={item.href ?? item.title}
                                    item={item}
                                    url={url}
                                />
                            ))}
                        </SidebarMenu>
                    </SidebarGroup>
                ))}
            </SidebarContent>
            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
            <SidebarRail />
        </Sidebar>
    );
}
