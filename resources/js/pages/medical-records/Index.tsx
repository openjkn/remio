import { Link, router } from '@inertiajs/react';
import { Lock, Pencil, Search } from 'lucide-react';
import { useState } from 'react';

import { FormField } from '@/components/common/form-field';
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

function ymd(value: Date): string {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function todayYMD(): string {
    return ymd(new Date());
}

function defaultBackupStartYMD(): string {
    const now = new Date();
    return ymd(new Date(now.getFullYear(), now.getMonth() - 2, now.getDate()));
}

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
    filters: { q?: string; date?: string };
}) {
    const [q, setQ] = useState(filters.q ?? '');
    const [dateStart, setDateStart] = useState(defaultBackupStartYMD());
    const [dateEnd, setDateEnd] = useState(todayYMD());

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/medical-records', q ? { q } : {}, { preserveState: true, replace: true });
    }

    function handleBackup(e: React.FormEvent) {
        e.preventDefault();
        const start = new Date(dateStart);
        const end = new Date(dateEnd);
        const diffDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24));

        if (Number.isNaN(diffDays) || dateStart === '' || dateEnd === '') {
            alert('Pilih rentang tanggal backup terlebih dahulu.');
            return;
        }
        if (diffDays > 62) {
            alert('Rentang tanggal tidak boleh melebihi 2 bulan');
            return;
        }
        if (dateEnd > todayYMD()) {
            alert('Tidak dapat memilih tanggal melewati hari ini');
            return;
        }
        if (diffDays < 0) {
            alert('Tanggal mulai tidak boleh setelah tanggal akhir');
            return;
        }

        window.open(
            `/medical-records/backup?date_start=${encodeURIComponent(dateStart)}&date_end=${encodeURIComponent(dateEnd)}`,
            '_blank',
            'noopener',
        );
    }

    return (
        <AppLayout
            title="Rekam Medis"
            breadcrumbs={[{ title: 'Rekam Medis' }]}
        >
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Rekam Medis</h1>
                    <p className="text-sm text-muted-foreground">
                        Catatan pemeriksaan SOAP dan diagnosis pasien.
                    </p>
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
                                    <TableHead>No. RM</TableHead>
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
                                            colSpan={7}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada rekam medis.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    records.map((rec) => (
                                        <TableRow key={rec.id}>
                                            <TableCell className="whitespace-nowrap font-mono text-xs">
                                                {rec.created_at.slice(0, 10)}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs">
                                                {rec.patient?.mr ?? '-'}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {rec.patient?.name ?? '-'}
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
                                                <div className="flex justify-end gap-1.5">
                                                    <Button
                                                        size="xs"
                                                        variant="outline"
                                                        nativeButton={false}
                                                        render={
                                                            <Link href={`/medical-records/${rec.id}`} />
                                                        }
                                                    >
                                                        Detail
                                                    </Button>
                                                    {!rec.locked && (
                                                        <Button
                                                            size="xs"
                                                            variant="outline"
                                                            nativeButton={false}
                                                            render={
                                                                <Link
                                                                    href={`/medical-records/${rec.id}/edit`}
                                                                />
                                                            }
                                                        >
                                                            <Pencil className="mr-1 size-3" />
                                                            Ubah
                                                        </Button>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Backup Rekam Medis</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={handleBackup}
                            className="flex flex-wrap items-end gap-3"
                        >
                            <FormField label="Dari" htmlFor="date_start">
                                <Input
                                    id="date_start"
                                    type="date"
                                    value={dateStart}
                                    max={todayYMD()}
                                    onChange={(e) => setDateStart(e.target.value)}
                                />
                            </FormField>
                            <FormField label="Sampai" htmlFor="date_end">
                                <Input
                                    id="date_end"
                                    type="date"
                                    value={dateEnd}
                                    max={todayYMD()}
                                    onChange={(e) => setDateEnd(e.target.value)}
                                />
                            </FormField>
                            <Button type="submit">Backup Rekam Medis</Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
