import { Link, router } from '@inertiajs/react';
import { Download, Eye, FileText, Lock, Pencil, Pill, Search, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { PaginationBar } from '@/components/common/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AppLayout } from '@/layouts/app/app-layout';
import type { MedicalRecord, Paginated } from '@/types';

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
    records: Paginated<MedicalRecord>;
    filters: { q?: string; date?: string };
}) {
    const [q, setQ] = useState(filters.q ?? '');
    const [date, setDate] = useState(filters.date ?? '');
    const [dateStart, setDateStart] = useState(defaultBackupStartYMD());
    const [dateEnd, setDateEnd] = useState(todayYMD());
    const [backupOpen, setBackupOpen] = useState(false);

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get(
            '/medical-records',
            { ...(q && { q }), ...(date && { date }) },
            { preserveState: true, replace: true },
        );
    }

    function handleDelete(record: MedicalRecord) {
        if (!window.confirm('Apakah Anda Yakin akan menghapus Rekam Medis ini?')) return;
        router.delete(`/medical-records/${record.id}`, { preserveScroll: true });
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
        <AppLayout title="Rekam Medis" breadcrumbs={[{ title: 'Rekam Medis' }]}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Rekam Medis</h1>
                        <p className="text-sm text-muted-foreground">Catatan pemeriksaan SOAP dan diagnosis pasien.</p>
                    </div>
                    <Button type="button" variant="outline" onClick={() => setBackupOpen(true)}>
                        <Download />
                        Backup Rekam Medis
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <CardTitle className="text-base">Daftar Rekam Medis</CardTitle>
                            <form onSubmit={handleSearch} className="flex w-full max-w-lg gap-2">
                                <Input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Cari nama atau No. RM..."
                                />
                                <Input
                                    type="date"
                                    className="w-40 shrink-0"
                                    aria-label="Tanggal periksa"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                />
                                <Button type="submit" variant="outline" size="icon" title="Cari">
                                    <Search />
                                </Button>
                            </form>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Tanggal Periksa</TableHead>
                                    <TableHead>No. RM</TableHead>
                                    <TableHead>Pasien</TableHead>
                                    <TableHead>Poli</TableHead>
                                    <TableHead>Keluhan / Assessment</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {records.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                                            Belum ada rekam medis.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    records.data.map((rec) => (
                                        <TableRow key={rec.id}>
                                            <TableCell className="whitespace-nowrap font-mono text-xs">
                                                {(rec.visit?.visit_date ?? rec.created_at).slice(0, 10)}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs">
                                                {rec.patient?.mr ?? '-'}
                                            </TableCell>
                                            <TableCell className="font-medium">{rec.patient?.name ?? '-'}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline">
                                                    {specialtyLabel[rec.specialty_type] ?? rec.specialty_type}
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
                                                        size="icon-xs"
                                                        variant="outline"
                                                        title="Lihat"
                                                        nativeButton={false}
                                                        render={<Link href={`/medical-records/${rec.id}`} />}
                                                    >
                                                        <Eye />
                                                    </Button>
                                                    {!rec.locked && (
                                                        <Button
                                                            size="icon-xs"
                                                            variant="outline"
                                                            title="Ubah"
                                                            nativeButton={false}
                                                            render={<Link href={`/medical-records/${rec.id}/edit`} />}
                                                        >
                                                            <Pencil />
                                                        </Button>
                                                    )}
                                                    <Button
                                                        size="icon-xs"
                                                        variant="outline"
                                                        title="Upload Penunjang"
                                                        nativeButton={false}
                                                        render={<Link href={`/medical-records/${rec.id}#penunjang`} />}
                                                    >
                                                        <Upload />
                                                    </Button>
                                                    <Button
                                                        size="icon-xs"
                                                        variant="outline"
                                                        title="Unduh RM"
                                                        nativeButton={false}
                                                        render={<Link href={`/medical-records/${rec.id}/print`} />}
                                                    >
                                                        <FileText />
                                                    </Button>
                                                    <Button
                                                        size="icon-xs"
                                                        variant="outline"
                                                        title="Resep"
                                                        nativeButton={false}
                                                        render={
                                                            <Link href={`/medical-records/${rec.id}/prescription`} />
                                                        }
                                                    >
                                                        <Pill />
                                                    </Button>
                                                    {!rec.locked && (
                                                        <Button
                                                            size="icon-xs"
                                                            variant="destructive"
                                                            title="Hapus"
                                                            onClick={() => handleDelete(rec)}
                                                        >
                                                            <Trash2 />
                                                        </Button>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                        <PaginationBar
                            currentPage={records.current_page}
                            lastPage={records.last_page}
                            total={records.total}
                            from={records.from}
                            to={records.to}
                            prevPageUrl={records.prev_page_url}
                            nextPageUrl={records.next_page_url}
                        />
                    </CardContent>
                </Card>
            </div>

            <Dialog open={backupOpen} onOpenChange={setBackupOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Backup Rekam Medis</DialogTitle>
                        <DialogDescription>Rentang tanggal maksimal 2 bulan.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleBackup} className="space-y-6">
                        <div className="grid grid-cols-2 gap-3">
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
                        </div>
                        <DialogFooter>
                            <Button type="submit">Backup Rekam Medis</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
