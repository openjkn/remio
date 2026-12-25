import { Link, router } from '@inertiajs/react';
import { Plus, Search } from 'lucide-react';
import { useState } from 'react';

import { PaginationBar } from '@/components/common/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AppLayout } from '@/layouts/app/app-layout';
import type { Paginated, Patient } from '@/types';

interface PatientsIndexProps {
    patients: Paginated<Patient>;
    filters: { q?: string };
}

export default function PatientsIndex({ patients, filters }: PatientsIndexProps) {
    const [q, setQ] = useState(filters.q ?? '');

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/patients', q ? { q } : {}, { preserveState: true, replace: true });
    }

    return (
        <AppLayout title="Pasien" breadcrumbs={[{ title: 'Pasien' }]}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Pasien</h1>
                        <p className="text-sm text-muted-foreground">
                            Total {patients.total} pasien terdaftar di klinik aktif.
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
                                    placeholder="Cari No. RM, nama, NIK, alamat, atau telepon..."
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
                                    <TableHead>NIK</TableHead>
                                    <TableHead>Tanggal Lahir</TableHead>
                                    <TableHead>Jenis Kelamin</TableHead>
                                    <TableHead>Alamat</TableHead>
                                    <TableHead>No. Telepon</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {patients.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                                            Belum ada data pasien.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    patients.data.map((patient) => (
                                        <TableRow key={patient.id}>
                                            <TableCell className="font-mono text-xs">{patient.mr}</TableCell>
                                            <TableCell className="font-medium">
                                                <Link
                                                    href={`/patients/${patient.id}`}
                                                    className="hover:text-primary hover:underline"
                                                >
                                                    {patient.name}
                                                </Link>
                                            </TableCell>
                                            <TableCell className="font-mono text-xs">{patient.nik || '-'}</TableCell>
                                            <TableCell className="whitespace-nowrap font-mono text-xs">
                                                {patient.birth_date?.slice(0, 10) ?? '-'}
                                            </TableCell>
                                            <TableCell>
                                                {patient.gender ? (
                                                    <Badge variant="outline">{patient.gender}</Badge>
                                                ) : (
                                                    '-'
                                                )}
                                            </TableCell>
                                            <TableCell
                                                className="max-w-56 truncate"
                                                title={patient.address ?? undefined}
                                            >
                                                {patient.address || '-'}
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
                        <PaginationBar
                            currentPage={patients.current_page}
                            lastPage={patients.last_page}
                            total={patients.total}
                            from={patients.from}
                            to={patients.to}
                            prevPageUrl={patients.prev_page_url}
                            nextPageUrl={patients.next_page_url}
                        />
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
