import { Form, router, usePage } from '@inertiajs/react';
import { Building2, ChevronsUpDown, Plus, Settings2 } from 'lucide-react';
import { useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';

export function ClinicSwitcher() {
    const { isMobile } = useSidebar();
    const { props } = usePage<SharedProps>();
    const currentClinic = props.auth?.currentClinic;
    const clinics = props.auth?.clinics ?? [];
    const [createOpen, setCreateOpen] = useState(false);

    function handleSwitch(clinicId: number) {
        if (clinicId === currentClinic?.id) {
            return;
        }
        router.post(`/settings/clinics/${clinicId}/switch`);
    }

    return (
        <>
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
                            <Avatar className="size-8 shrink-0 rounded-lg">
                                {currentClinic?.logo_path && (
                                    <AvatarImage
                                        src={currentClinic.logo_path}
                                        alt={currentClinic.name}
                                        className="rounded-lg object-cover"
                                    />
                                )}
                                <AvatarFallback className="rounded-lg bg-primary text-primary-foreground">
                                    <Building2 className="size-4" />
                                </AvatarFallback>
                            </Avatar>
                            <div className="grid flex-1 text-left text-sm leading-tight">
                                <span className="truncate font-semibold">
                                    {currentClinic?.name ?? 'Pilih Klinik'}
                                </span>
                                <span className="truncate text-xs text-muted-foreground">
                                    {currentClinic ? `Kuota RM: ${currentClinic.max_rm}` : 'Belum ada klinik'}
                                </span>
                            </div>
                            <ChevronsUpDown className="ml-auto size-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                            className="w-64 rounded-lg"
                            align="start"
                            side={isMobile ? 'bottom' : 'right'}
                            sideOffset={4}
                        >
                            <DropdownMenuGroup>
                                <DropdownMenuLabel className="text-xs text-muted-foreground">
                                    Daftar Klinik
                                </DropdownMenuLabel>
                                {clinics.map((clinic) => {
                                    const isActive = clinic.id === currentClinic?.id;
                                    return (
                                        <DropdownMenuItem
                                            key={clinic.id}
                                            onClick={() => handleSwitch(clinic.id)}
                                            className={cn(
                                                'gap-2 p-2',
                                                isActive && 'bg-accent font-medium text-accent-foreground',
                                            )}
                                        >
                                            <Avatar className="size-6 shrink-0 rounded-md border">
                                                {clinic.logo_path && (
                                                    <AvatarImage
                                                        src={clinic.logo_path}
                                                        alt={clinic.name}
                                                        className="rounded-md object-cover"
                                                    />
                                                )}
                                                <AvatarFallback className="rounded-md bg-transparent">
                                                    <Building2 className="size-3.5 shrink-0" />
                                                </AvatarFallback>
                                            </Avatar>
                                            <span className="flex-1 truncate">{clinic.name}</span>
                                            {isActive && (
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon-xs"
                                                    title="Pengaturan klinik"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        router.visit('/settings/clinics');
                                                    }}
                                                >
                                                    <Settings2 className="size-3.5 text-muted-foreground" />
                                                </Button>
                                            )}
                                        </DropdownMenuItem>
                                    );
                                })}
                            </DropdownMenuGroup>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                onClick={() => setCreateOpen(true)}
                                className="gap-2 p-2"
                            >
                                <div className="flex size-6 items-center justify-center rounded-md border bg-background">
                                    <Plus className="size-3.5" />
                                </div>
                                <span className="font-medium text-muted-foreground">
                                    Tambah klinik baru
                                </span>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </SidebarMenuItem>
            </SidebarMenu>

            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Tambah Klinik Baru</DialogTitle>
                        <DialogDescription>
                            Pisahkan data pasien, antrian, dan staf per klinik.
                        </DialogDescription>
                    </DialogHeader>
                    <Form
                        action="/settings/clinics"
                        method="post"
                        resetOnSuccess
                        onSuccess={() => setCreateOpen(false)}
                        className="space-y-4"
                    >
                        {({ errors, processing }) => (
                            <>
                                <FormField label="Nama Klinik" htmlFor="new_clinic_name" error={errors.name}>
                                    <Input
                                        id="new_clinic_name"
                                        name="name"
                                        placeholder="Klinik Pratama Harapan"
                                        required
                                    />
                                </FormField>
                                <DialogFooter>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setCreateOpen(false)}
                                        disabled={processing}
                                    >
                                        Batal
                                    </Button>
                                    <Button type="submit" disabled={processing}>
                                        {processing ? 'Membuat...' : 'Buat Klinik'}
                                    </Button>
                                </DialogFooter>
                            </>
                        )}
                    </Form>
                </DialogContent>
            </Dialog>
        </>
    );
}
