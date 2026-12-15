import { Link, router } from '@inertiajs/react';
import { Lock, Plus, Search } from 'lucide-react';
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
import type { MedicalRecord } from '@/types';

const specialtyLabel: Record<string, string> = {
    general: 'Umum',
    obgyn: 'SPOG',
    pediatric: 'Anak',
    dental: 'Gigi',
};

export default function MedicalRecordsIndex({
    records,
    filters,
}: {
    records: MedicalRecord[];
    filters: { q?: string };
}) {
    const [q, setQ] = useState(filters.q ?? '');

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/medical-records', q ? { q } : {}, { preserveState: true, replace: true });
    }

    return (
        <AppLayout
            title="Rekam Medis"
            breadcrumbs={[{ title: 'Beranda', href: '/dashboard' }, { title: 'Rekam Medis' }]}
        >
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Rekam Medis</h1>
                        <p className="text-sm text-muted-foreground">
                            Catatan pemeriksaan SOAP dan diagnosis pasien.
                        </p>
                    </div>
                    <Button nativeButton={false} render={<Link href="/medical-records/create" />}>
                        <Plus />
                        Buat Rekam Medis
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <CardTitle className="text-base">Daftar Rekam Medis</CardTitle>
                            <form onSubmit={handleSearch} className="flex w-full max-w-sm gap-2">
                                <Input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Cari nama atau No. RM..."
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
                                    <TableHead>Tanggal</TableHead>
                                    <TableHead>Pasien</TableHead>
                                    <TableHead>Poli</TableHead>
                                    <TableHead>Keluhan / Assessment</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {records.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={6}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada rekam medis.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    records.map((rec) => (
                                        <TableRow key={rec.id}>
                                            <TableCell className="font-mono text-xs">
                                                {rec.created_at.slice(0, 10)}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {rec.patient ? (
                                                    <span>
                                                        {rec.patient.name}{' '}
                                                        <span className="text-xs text-muted-foreground">
                                                            ({rec.patient.mr})
                                                        </span>
                                                    </span>
                                                ) : (
                                                    '-'
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline">
                                                    {specialtyLabel[rec.specialty_type] ??
                                                        rec.specialty_type}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="max-w-xs truncate">
                                                {rec.assessment || rec.chief_complaint || '-'}
                                            </TableCell>
                                            <TableCell>
                                                {rec.locked ? (
                                                    <Badge variant="secondary" className="gap-1">
                                                        <Lock className="size-3" />
                                                        Terkunci
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="outline">Terbuka</Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    size="xs"
                                                    variant="outline"
                                                    nativeButton={false}
                                                    render={<Link href={`/medical-records/${rec.id}`} />}
                                                >
                                                    Detail
                                                </Button>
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
