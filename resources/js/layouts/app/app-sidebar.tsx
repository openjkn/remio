import { Link, usePage } from '@inertiajs/react';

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
    SidebarRail,
} from '@/components/ui/sidebar';
import { adminNavGroup, appNavGroups } from '@/config/navigation';
import { ClinicSwitcher } from '@/layouts/app/clinic-switcher';
import { NavUser } from '@/layouts/app/nav-user';
import type { SharedProps } from '@/types';

export function AppSidebar() {
    const { url, props } = usePage<SharedProps>();
    const groups = props.auth?.can?.accessAdmin
        ? [...appNavGroups, adminNavGroup]
        : appNavGroups;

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
                            {group.items.map((item) => {
                                const Icon = item.icon;
                                const isActive = item.href.includes('?')
                                    ? url === item.href
                                    : url === item.href ||
                                      (url.startsWith(item.href + '/') && !url.includes('?'));

                                return (
                                    <SidebarMenuItem key={item.href}>
                                        <SidebarMenuButton
                                            isActive={isActive}
                                            tooltip={item.title}
                                            render={<Link href={item.href} />}
                                        >
                                            {Icon && <Icon />}
                                            <span>{item.title}</span>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                );
                            })}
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
