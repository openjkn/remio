import { Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { RegisterVisitSheet } from '@/components/visits/register-visit-sheet';
import { AppLayout } from '@/layouts/app/app-layout';
import type { ClinicMember, Patient, Visit } from '@/types';

interface VisitsIndexProps {
    visits: Visit[];
    patients: Patient[];
    members: ClinicMember[];
    filters: {
        stage: string;
        date: string;
    };
}

const stageTabs = [
    { key: 'all', label: 'Semua' },
    { key: 'queued', label: 'Antri' },
    { key: 'examining', label: 'Diperiksa' },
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

const nextAction: Record<string, { next: string; label: string }> = {
    queued: { next: 'examining', label: 'Periksa' },
    examining: { next: 'pharmacy', label: 'Ke Farmasi' },
    pharmacy: { next: 'billing', label: 'Ke Kasir' },
    billing: { next: 'completed', label: 'Selesai' },
};

export default function VisitsIndex({ visits, patients, members, filters }: VisitsIndexProps) {
    const [registerSheetOpen, setRegisterSheetOpen] = useState(false);

    function changeFilter(nextStage: string, nextDate: string) {
        router.get(
            '/visits',
            { stage: nextStage, date: nextDate },
            { preserveState: true, replace: true },
        );
    }

    return (
        <AppLayout
            title="Pendaftaran & Antrian"
            breadcrumbs={[{ title: 'Beranda', href: '/dashboard' }, { title: 'Antrian' }]}
        >
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Pendaftaran &amp; Antrian
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Alur pelayanan pasien: Antri &rarr; Diperiksa &rarr; Farmasi &rarr;
                            Kasir &rarr; Selesai.
                        </p>
                    </div>
                    <Button type="button" onClick={() => setRegisterSheetOpen(true)}>
                        <Plus className="mr-1 size-4" />
                        Tambah Pasien
                    </Button>
                </div>

                <Card>
                    <CardHeader className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap gap-1.5">
                                {stageTabs.map((tab) => (
                                    <Button
                                        key={tab.key}
                                        size="xs"
                                        variant={filters.stage === tab.key ? 'default' : 'outline'}
                                        onClick={() => changeFilter(tab.key, filters.date)}
                                    >
                                        {tab.label}
                                    </Button>
                                ))}
                            </div>
                            <Input
                                type="date"
                                className="w-auto"
                                value={filters.date}
                                onChange={(e) => changeFilter(filters.stage, e.target.value)}
                            />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>No.</TableHead>
                                    <TableHead>No. RM</TableHead>
                                    <TableHead>Nama Pasien</TableHead>
                                    <TableHead>Dokter</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {visits.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={6}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            Tidak ada antrian pada tanggal dan tahap ini.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    visits.map((visit) => {
                                        const action = nextAction[visit.status];

                                        return (
                                            <TableRow key={visit.id}>
                                                <TableCell className="font-semibold">
                                                    #{visit.queue_number}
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
                                                    <div className="flex justify-end gap-2">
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
                                                                Periksa SOAP
                                                            </Button>
                                                        )}
                                                        {visit.status === 'billing' && (
                                                            <Button
                                                                size="xs"
                                                                nativeButton={false}
                                                                render={
                                                                    <Link
                                                                        href={`/invoices/create`}
                                                                    />
                                                                }
                                                            >
                                                                Bayar / Invoice
                                                            </Button>
                                                        )}
                                                        {action && (
                                                            <Button
                                                                size="xs"
                                                                variant="outline"
                                                                onClick={() =>
                                                                    router.patch(
                                                                        `/visits/${visit.id}/status`,
                                                                        { status: action.next },
                                                                    )
                                                                }
                                                            >
                                                                {action.label}
                                                            </Button>
                                                        )}
                                                        {visit.status === 'queued' && (
                                                            <Button
                                                                size="xs"
                                                                variant="ghost"
                                                                onClick={() =>
                                                                    router.delete(`/visits/${visit.id}`)
                                                                }
                                                            >
                                                                Hapus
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
                    </CardContent>
                </Card>
            </div>

            <RegisterVisitSheet
                open={registerSheetOpen}
                onOpenChange={setRegisterSheetOpen}
                patients={patients}
                doctors={members}
            />
        </AppLayout>
    );
}
