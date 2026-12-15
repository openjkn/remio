import { Form, router, usePage } from '@inertiajs/react';

import { FormField } from '@/components/common/form-field';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { AppLayout } from '@/layouts/app/app-layout';
import type { ClinicMember, SharedProps } from '@/types';

interface DoctorsIndexProps {
    members: ClinicMember[];
    canManage: boolean;
}

const roleItems = [
    { value: 'doctor', label: 'Dokter' },
    { value: 'admin', label: 'Admin Klinik' },
    { value: 'staff', label: 'Staf' },
];

export default function DoctorsIndex({ members, canManage }: DoctorsIndexProps) {
    const { props } = usePage<SharedProps>();
    const currentUserId = props.auth?.user?.id;

    return (
        <AppLayout
            title="Dokter & Staf"
            breadcrumbs={[{ title: 'Beranda', href: '/dashboard' }, { title: 'Dokter & Staf' }]}
        >
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Dokter &amp; Staf</h1>
                    <p className="text-sm text-muted-foreground">
                        Kelola dokter dan tenaga medis pada klinik aktif.
                    </p>
                </div>

                {canManage && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Tambah Dokter / Staf</CardTitle>
                            <CardDescription>
                                Buat akun baru dan tautkan ke klinik ini.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Form
                                action="/doctors"
                                method="post"
                                resetOnSuccess
                                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                            >
                                {({ errors, processing }) => (
                                    <>
                                        <FormField label="Nama Lengkap" htmlFor="name" error={errors.name}>
                                            <Input id="name" name="name" required />
                                        </FormField>

                                        <FormField
                                            label="Username"
                                            htmlFor="username"
                                            error={errors.username}
                                        >
                                            <Input id="username" name="username" required />
                                        </FormField>

                                        <FormField label="Email" htmlFor="email" error={errors.email}>
                                            <Input id="email" name="email" type="email" required />
                                        </FormField>

                                        <FormField
                                            label="Kata Sandi"
                                            htmlFor="password"
                                            error={errors.password}
                                        >
                                            <Input
                                                id="password"
                                                name="password"
                                                type="password"
                                                required
                                            />
                                        </FormField>

                                        <FormField label="Peran" htmlFor="role" error={errors.role}>
                                            <Select name="role" defaultValue="doctor" items={roleItems}>
                                                <SelectTrigger id="role" className="w-full">
                                                    <SelectValue placeholder="Pilih peran" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectGroup>
                                                        {roleItems.map((item) => (
                                                            <SelectItem key={item.value} value={item.value}>
                                                                {item.label}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectGroup>
                                                </SelectContent>
                                            </Select>
                                        </FormField>

                                        <div className="flex items-end">
                                            <Button type="submit" disabled={processing}>
                                                {processing ? 'Menyimpan...' : 'Tambah Anggota'}
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </Form>
                        </CardContent>
                    </Card>
                )}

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
                                        <TableCell className="font-medium">
                                            {member.user?.name ?? '-'}
                                        </TableCell>
                                        <TableCell className="font-mono text-xs">
                                            {member.user?.username ?? '-'}
                                        </TableCell>
                                        <TableCell>{member.user?.email ?? '-'}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="capitalize">
                                                {member.role}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {canManage &&
                                                member.user_id !== currentUserId &&
                                                member.role !== 'owner' && (
                                                    <Button
                                                        size="xs"
                                                        variant="destructive"
                                                        onClick={() =>
                                                            router.delete(`/doctors/${member.id}`)
                                                        }
                                                    >
                                                        Hapus
                                                    </Button>
                                                )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
