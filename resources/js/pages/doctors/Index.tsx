import { router, usePage } from '@inertiajs/react';
import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AppLayout } from '@/layouts/app/app-layout';
import type { ClinicMember, DoctorProfile, SharedProps } from '@/types';

import { MemberDialog, type MemberFormOptions } from '@/components/doctors/member-dialog';

interface DoctorsIndexProps extends Partial<MemberFormOptions> {
    members: ClinicMember[];
    canManage: boolean;
    profiles?: DoctorProfile[];
}

const memberRoleLabels: Record<string, string> = {
    owner: 'Pemilik Klinik',
    admin: 'Admin Klinik',
    clinic_admin: 'Admin Klinik',
    doctor: 'Dokter',
    staff: 'Staf',
};

export default function DoctorsIndex({
    members,
    canManage,
    profiles = [],
    specialists = [],
    provinces = [],
    regencies = [],
}: DoctorsIndexProps) {
    const { props } = usePage<SharedProps>();
    const currentUserId = props.auth?.user?.id;
    const [dialog, setDialog] = useState<{ open: boolean; member: ClinicMember | null; key: number }>({
        open: false,
        member: null,
        key: 0,
    });

    function openDialog(member: ClinicMember | null) {
        setDialog((current) => ({ open: true, member, key: current.key + 1 }));
    }

    return (
        <AppLayout title="Dokter & Staf" breadcrumbs={[{ title: 'Dokter & Staf' }]}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Dokter &amp; Staf</h1>
                        <p className="text-sm text-muted-foreground">
                            Kelola dokter dan tenaga medis pada klinik aktif.
                        </p>
                    </div>
                    {canManage && (
                        <Button type="button" onClick={() => openDialog(null)}>
                            <Plus />
                            Tambah Dokter / Staf
                        </Button>
                    )}
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Anggota Klinik</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nama</TableHead>
                                    <TableHead>Username</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead>Peran</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {members.map((member) => (
                                    <TableRow key={member.id}>
                                        <TableCell className="font-medium">{member.user?.name ?? '-'}</TableCell>
                                        <TableCell className="font-mono text-xs">
                                            {member.user?.username ?? '-'}
                                        </TableCell>
                                        <TableCell>{member.user?.email ?? '-'}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline">
                                                {memberRoleLabels[member.role] ?? member.role}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-1.5">
                                                {canManage &&
                                                    (member.user_id === currentUserId || member.role !== 'owner') && (
                                                        <Button
                                                            size="icon-xs"
                                                            variant="outline"
                                                            title="Ubah"
                                                            onClick={() => openDialog(member)}
                                                        >
                                                            <Pencil />
                                                        </Button>
                                                    )}
                                                {canManage &&
                                                    member.user_id !== currentUserId &&
                                                    member.role !== 'owner' && (
                                                        <Button
                                                            size="xs"
                                                            variant="destructive"
                                                            onClick={() => router.delete(`/doctors/${member.id}`)}
                                                        >
                                                            Hapus
                                                        </Button>
                                                    )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>

            {canManage && (
                <MemberDialog
                    key={dialog.key}
                    open={dialog.open}
                    onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
                    member={dialog.member}
                    profile={profiles.find((profile) => profile.user_id === dialog.member?.user_id) ?? null}
                    specialists={specialists}
                    provinces={provinces}
                    regencies={regencies}
                />
            )}
        </AppLayout>
    );
}
