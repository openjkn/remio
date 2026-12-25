import { Link, router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Eye, Plus, Search, Stethoscope, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { PaginationBar } from '@/components/common/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RegisterNewPatientSheet } from '@/components/visits/register-new-patient-sheet';
import { RegisterVisitSheet } from '@/components/visits/register-visit-sheet';
import { AppLayout } from '@/layouts/app/app-layout';
import type { ClinicMember, Paginated, Patient, Visit } from '@/types';

interface VisitsIndexProps {
    visits: Paginated<Visit>;
    patients: Patient[];
    members: ClinicMember[];
    statusCounts: Record<string, number>;
    filters: {
        stage: string;
        date: string;
        q: string;
    };
}

const stageTabs = [
    { key: 'all', label: 'Semua' },
    { key: 'queued', label: 'Antri' },
    { key: 'examining', label: 'Antri & Diperiksa' },
    { key: 'pharmacy', label: 'Antri Obat' },
    { key: 'billing', label: 'Antri Bayar' },
    { key: 'completed', label: 'Selesai' },
];

const statusLabel: Record<string, string> = {
    queued: 'Antri',
    examining: 'Diperiksa',
    pharmacy: 'Antri Obat',
    billing: 'Antri Bayar',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
};

function shiftYMD(ymd: string, deltaDays: number): string {
    const now = new Date();
    const [year, month, day] = ymd
        ? ymd.split('-').map(Number)
        : [now.getFullYear(), now.getMonth() + 1, now.getDate()];
    const dt = new Date(year, month - 1, day + deltaDays);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export default function VisitsIndex({ visits, patients, members, statusCounts, filters }: VisitsIndexProps) {
    const [registerSheetOpen, setRegisterSheetOpen] = useState(false);
    const [newPatientSheetOpen, setNewPatientSheetOpen] = useState(false);
    const [searchText, setSearchText] = useState(filters.q ?? '');
    const isFirstRender = useRef(true);

    function changeFilter(nextStage: string, nextDate: string, nextQ: string = searchText) {
        router.get(
            '/visits',
            { stage: nextStage, ...(nextDate && { date: nextDate }), ...(nextQ && { q: nextQ }) },
            { preserveState: true, replace: true },
        );
    }

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        const timer = window.setTimeout(() => {
            if (searchText !== (filters.q ?? '')) {
                changeFilter(filters.stage, filters.date, searchText);
            }
        }, 250);
        return () => window.clearTimeout(timer);
    }, [searchText]);

    const statusItems = stageTabs.map((tab) => ({
        value: tab.key,
        label: `${tab.label} (${statusCounts[tab.key] ?? 0})`,
        count: statusCounts[tab.key] ?? 0,
        text: tab.label,
    }));

    const stageTitles: Record<string, string> = {
        queued: 'Pendaftaran',
        all: 'Pendaftaran',
        examining: 'Pemeriksaan',
        pharmacy: 'Farmasi',
        billing: 'Kasir',
        completed: 'Pasien Selesai',
    };
    const stageTitle = stageTitles[filters.stage] ?? 'Pendaftaran';

    return (
        <AppLayout title={stageTitle} breadcrumbs={[{ title: stageTitle }]}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">{stageTitle}</h1>
                        <p className="text-sm text-muted-foreground">
                            Alur pelayanan pasien: Antri &rarr; Diperiksa &rarr; Farmasi &rarr; Kasir &rarr; Selesai.
                        </p>
                    </div>
                    {(filters.stage === 'queued' || filters.stage === 'all') && (
                        <div className="flex flex-wrap gap-2">
                            <Button type="button" variant="outline" onClick={() => setRegisterSheetOpen(true)}>
                                <Plus className="mr-1 size-4" />
                                Pasien Lama
                            </Button>
                            <Button type="button" onClick={() => setNewPatientSheetOpen(true)}>
                                <Plus className="mr-1 size-4" />
                                Pasien Baru
                            </Button>
                        </div>
                    )}
                </div>

                <Card>
                    <CardHeader className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                                <Select
                                    items={statusItems}
                                    value={filters.stage}
                                    onValueChange={(val) => changeFilter(val ?? 'all', filters.date, searchText)}
                                >
                                    <SelectTrigger className="w-48" aria-label="Filter status">
                                        <SelectValue placeholder="Pilih status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectGroup>
                                            {statusItems.map((item) => (
                                                <SelectItem key={item.value} value={item.value}>
                                                    <span>
                                                        {item.text}{' '}
                                                        <strong className="font-bold">({item.count})</strong>
                                                    </span>
                                                </SelectItem>
                                            ))}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>

                                <InputGroup className="w-64">
                                    <InputGroupAddon align="inline-start">
                                        <Search className="size-4 text-muted-foreground" />
                                    </InputGroupAddon>
                                    <InputGroupInput
                                        type="search"
                                        value={searchText}
                                        onChange={(e) => setSearchText(e.target.value)}
                                        placeholder="Cari nama atau No. RM..."
                                    />
                                </InputGroup>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                {filters.date && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={() => changeFilter(filters.stage, '')}
                                    >
                                        Semua tanggal
                                    </Button>
                                )}
                                <ButtonGroup>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        title="Hari sebelumnya"
                                        onClick={() => changeFilter(filters.stage, shiftYMD(filters.date, -1))}
                                    >
                                        <ChevronLeft className="size-4" />
                                    </Button>
                                    <DatePicker
                                        value={filters.date}
                                        placeholder="Semua tanggal"
                                        onChange={(nextDate) => changeFilter(filters.stage, nextDate)}
                                        className="w-40 justify-center"
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        title="Hari berikutnya"
                                        onClick={() => changeFilter(filters.stage, shiftYMD(filters.date, 1))}
                                    >
                                        <ChevronRight className="size-4" />
                                    </Button>
                                </ButtonGroup>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>No.</TableHead>
                                    <TableHead>Tanggal</TableHead>
                                    <TableHead>No. RM</TableHead>
                                    <TableHead>Nama Pasien</TableHead>
                                    <TableHead>Dokter</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {visits.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                                            Tidak ada antrian pada tahap ini.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    visits.data.map((visit) => {
                                        return (
                                            <TableRow key={visit.id}>
                                                <TableCell className="font-semibold">#{visit.queue_number}</TableCell>
                                                <TableCell className="whitespace-nowrap font-mono text-xs">
                                                    {visit.visit_date.slice(0, 10)}
                                                </TableCell>
                                                <TableCell className="font-mono text-xs">
                                                    {visit.patient?.mr ?? '-'}
                                                </TableCell>
                                                <TableCell className="font-medium">
                                                    {visit.patient ? (
                                                        <Link
                                                            href={`/patients/${visit.patient.id}`}
                                                            className="hover:text-primary hover:underline"
                                                        >
                                                            {visit.patient.name}
                                                        </Link>
                                                    ) : (
                                                        '-'
                                                    )}
                                                </TableCell>
                                                <TableCell>{visit.doctor?.name ?? '-'}</TableCell>
                                                <TableCell>
                                                    <Badge variant="outline">
                                                        {statusLabel[visit.status] ?? visit.status}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex justify-end gap-1.5">
                                                        {(visit.status === 'queued' ||
                                                            visit.status === 'examining') && (
                                                            <Button
                                                                size="xs"
                                                                nativeButton={false}
                                                                render={
                                                                    <Link
                                                                        href={`/medical-records/create?visit_id=${visit.id}`}
                                                                    />
                                                                }
                                                            >
                                                                <Stethoscope className="mr-1 size-3.5" />
                                                                Proses RM
                                                            </Button>
                                                        )}
                                                        {visit.status === 'pharmacy' && (
                                                            <Button
                                                                size="xs"
                                                                nativeButton={false}
                                                                render={
                                                                    <Link href={`/visits/${visit.id}/prescription`} />
                                                                }
                                                            >
                                                                Resep
                                                            </Button>
                                                        )}
                                                        {visit.status === 'billing' && (
                                                            <Button
                                                                size="xs"
                                                                nativeButton={false}
                                                                render={
                                                                    <Link
                                                                        href={`/invoices/create?visit_id=${visit.id}`}
                                                                    />
                                                                }
                                                            >
                                                                Bayar / Invoice
                                                            </Button>
                                                        )}
                                                        {visit.patient && (
                                                            <Button
                                                                size="icon-xs"
                                                                variant="ghost"
                                                                title="Lihat pasien"
                                                                nativeButton={false}
                                                                render={<Link href={`/patients/${visit.patient.id}`} />}
                                                            >
                                                                <Eye className="size-3.5" />
                                                            </Button>
                                                        )}
                                                        {visit.status === 'queued' && (
                                                            <Button
                                                                size="icon-xs"
                                                                variant="ghost"
                                                                title="Hapus antrian"
                                                                onClick={() => {
                                                                    if (
                                                                        confirm(
                                                                            'Apakah Anda yakin akan menghapus antrian ini?',
                                                                        )
                                                                    ) {
                                                                        router.delete(`/visits/${visit.id}`);
                                                                    }
                                                                }}
                                                            >
                                                                <Trash2 className="size-3.5 text-destructive" />
                                                            </Button>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
                                )}
                            </TableBody>
                        </Table>
                        <PaginationBar
                            currentPage={visits.current_page}
                            lastPage={visits.last_page}
                            total={visits.total}
                            from={visits.from}
                            to={visits.to}
                            prevPageUrl={visits.prev_page_url}
                            nextPageUrl={visits.next_page_url}
                        />
                    </CardContent>
                </Card>
            </div>

            <RegisterVisitSheet
                open={registerSheetOpen}
                onOpenChange={setRegisterSheetOpen}
                patients={patients}
                doctors={members}
            />
            <RegisterNewPatientSheet
                open={newPatientSheetOpen}
                onOpenChange={setNewPatientSheetOpen}
                doctors={members}
            />
        </AppLayout>
    );
}
