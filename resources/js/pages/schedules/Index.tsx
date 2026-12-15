import { Link, router } from '@inertiajs/react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { AppLayout } from '@/layouts/app/app-layout';
import type { PatientSchedule } from '@/types';

const statusLabel: Record<string, string> = {
    scheduled: 'Terjadwal',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
};

export default function SchedulesIndex({ schedules }: { schedules: PatientSchedule[] }) {
    return (
        <AppLayout
            title="Jadwal Pasien"
            breadcrumbs={[{ title: 'Beranda', href: '/dashboard' }, { title: 'Jadwal Pasien' }]}
        >
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Jadwal Pasien</h1>
                    <p className="text-sm text-muted-foreground">
                        Daftar rencana kunjungan ulang dan kontrol pasien.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Agenda Kontrol</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Tanggal</TableHead>
                                    <TableHead>Pasien</TableHead>
                                    <TableHead>Agenda</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {schedules.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={5}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada jadwal pasien.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    schedules.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell className="font-mono text-xs">
                                                {item.next_visit.slice(0, 10)}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {item.patient ? (
                                                    <Link
                                                        href={`/patients/${item.patient.id}`}
                                                        className="hover:text-primary hover:underline"
                                                    >
                                                        {item.patient.name}
                                                    </Link>
                                                ) : (
                                                    '-'
                                                )}
                                            </TableCell>
                                            <TableCell>{item.agenda}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline">
                                                    {statusLabel[item.status] ?? item.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-2">
                                                    {item.status === 'scheduled' && (
                                                        <>
                                                            <Button
                                                                size="xs"
                                                                variant="outline"
                                                                onClick={() =>
                                                                    router.patch(`/schedules/${item.id}`, {
                                                                        status: 'completed',
                                                                    })
                                                                }
                                                            >
                                                                Selesai
                                                            </Button>
                                                            <Button
                                                                size="xs"
                                                                variant="ghost"
                                                                onClick={() =>
                                                                    router.patch(`/schedules/${item.id}`, {
                                                                        status: 'cancelled',
                                                                    })
                                                                }
                                                            >
                                                                Batalkan
                                                            </Button>
                                                        </>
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
            </div>
        </AppLayout>
    );
}
