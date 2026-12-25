import { Link, router, usePage } from '@inertiajs/react';
import { ChevronsUpDown, HelpCircle, LogOut, MessageSquare, UserCog } from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar';
import type { SharedProps } from '@/types';
import { avatarUrl } from '@/lib/files';

function getInitials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}

export function NavUser() {
    const { isMobile } = useSidebar();
    const { props } = usePage<SharedProps>();
    const user = props.auth?.user;
    const simulating = Boolean(props.auth?.simulating);

    if (!user) {
        return null;
    }

    function handleLogout() {
        router.post('/logout');
    }

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger
                        render={
                            <SidebarMenuButton
                                size="lg"
                                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                            />
                        }
                    >
                        <Avatar className="size-8 rounded-lg">
                            {user.avatar && <AvatarImage src={avatarUrl(user.avatar)} alt={user.name} />}
                            <AvatarFallback className="rounded-lg">{getInitials(user.name)}</AvatarFallback>
                        </Avatar>
                        <div className="grid flex-1 text-left text-sm leading-tight">
                            <span className="truncate font-semibold">
                                {user.name}
                                {simulating && ' (simulasi)'}
                            </span>
                            <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                        </div>
                        <ChevronsUpDown className="ml-auto size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        className="w-56 rounded-lg"
                        side={isMobile ? 'bottom' : 'right'}
                        align="end"
                        sideOffset={4}
                    >
                        <DropdownMenuGroup>
                            <DropdownMenuLabel className="p-0 font-normal">
                                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                                    <Avatar className="size-8 rounded-lg">
                                        {user.avatar && <AvatarImage src={avatarUrl(user.avatar)} alt={user.name} />}
                                        <AvatarFallback className="rounded-lg">{getInitials(user.name)}</AvatarFallback>
                                    </Avatar>
                                    <div className="grid flex-1 text-left text-sm leading-tight">
                                        <span className="truncate font-semibold">{user.name}</span>
                                        <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                                    </div>
                                </div>
                            </DropdownMenuLabel>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                            <DropdownMenuItem render={<Link href="/settings/profile" />}>
                                <UserCog />
                                Profil
                            </DropdownMenuItem>
                            <DropdownMenuItem render={<Link href="/bantuan" />}>
                                <HelpCircle />
                                Bantuan
                            </DropdownMenuItem>
                            <DropdownMenuItem render={<Link href="/feedbacks" />}>
                                <MessageSquare />
                                Feedback
                            </DropdownMenuItem>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        {simulating && (
                            <DropdownMenuItem onClick={() => router.delete('/simulation')}>
                                <LogOut />
                                Keluar dari Simulasi
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={handleLogout} variant="destructive">
                            <LogOut />
                            Keluar
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
