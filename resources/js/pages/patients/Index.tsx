import { Link, router } from '@inertiajs/react';
import { Plus, Search } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { AppLayout } from '@/layouts/app/app-layout';
import type { Patient } from '@/types';

interface PatientsIndexProps {
    patients: Patient[];
    total: number;
    filters: { q?: string };
}

export default function PatientsIndex({ patients, total, filters }: PatientsIndexProps) {
    const [q, setQ] = useState(filters.q ?? '');

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/patients', q ? { q } : {}, { preserveState: true, replace: true });
    }

    return (
        <AppLayout
            title="Pasien"
            breadcrumbs={[{ title: 'Beranda', href: '/dashboard' }, { title: 'Pasien' }]}
        >
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Pasien</h1>
                        <p className="text-sm text-muted-foreground">
                            Total {total} pasien terdaftar di klinik aktif.
                        </p>
                    </div>
                    <Button nativeButton={false} render={<Link href="/patients/create" />}>
                        <Plus />
                        Tambah Pasien
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <CardTitle className="text-base">Daftar Pasien</CardTitle>
                            <form onSubmit={handleSearch} className="flex w-full max-w-sm gap-2">
                                <Input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Cari No. RM, nama, NIK, atau telepon..."
                                />
                                <Button type="submit" variant="outline" size="icon">
                                    <Search />
                                </Button>
                            </form>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>No. RM</TableHead>
                                    <TableHead>Nama Pasien</TableHead>
                                    <TableHead>Jenis Kelamin</TableHead>
                                    <TableHead>No. Telepon</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {patients.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={5}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada data pasien.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    patients.map((patient) => (
                                        <TableRow key={patient.id}>
                                            <TableCell className="font-mono text-xs">
                                                {patient.mr}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                <Link
                                                    href={`/patients/${patient.id}`}
                                                    className="hover:text-primary hover:underline"
                                                >
                                                    {patient.name}
                                                </Link>
                                            </TableCell>
                                            <TableCell>
                                                {patient.gender ? (
                                                    <Badge variant="outline">{patient.gender}</Badge>
                                                ) : (
                                                    '-'
                                                )}
                                            </TableCell>
                                            <TableCell>{patient.phone || '-'}</TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-2">
                                                    <Button
                                                        size="xs"
                                                        variant="outline"
                                                        nativeButton={false}
                                                        render={<Link href={`/patients/${patient.id}`} />}
                                                    >
                                                        Detail
                                                    </Button>
                                                    <Button
                                                        size="xs"
                                                        variant="ghost"
                                                        nativeButton={false}
                                                        render={<Link href={`/patients/${patient.id}/edit`} />}
                                                    >
                                                        Ubah
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
