import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';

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
import type { Medication, MedicationStockLog } from '@/types';

interface StocksProps {
    medication: Medication;
    logs: MedicationStockLog[];
}

const typeLabel: Record<string, string> = {
    in: 'Masuk',
    out: 'Keluar',
};

const reasonLabel: Record<string, string> = {
    add: 'Penambahan',
    adjustment: 'Penyesuaian',
    patient: 'Pasien',
};

function formatDateTime(value: string): string {
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return value;
    return dt.toLocaleString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function MedicationStocks({ medication, logs }: StocksProps) {
    return (
        <AppLayout
            title={`Stok ${medication.brand_name}`}
            breadcrumbs={[
                { title: 'Obat', href: '/medications' },
                { title: 'Stok Obat' },
            ]}
        >
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Stok {medication.brand_name}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Riwayat mutasi stok obat. Stok saat ini: {medication.stock}.
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        nativeButton={false}
                        render={<Link href="/medications" />}
                    >
                        <ArrowLeft />
                        Kembali
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Mutasi Stok</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Tanggal Stok</TableHead>
                                    <TableHead>Tipe</TableHead>
                                    <TableHead>Jenis</TableHead>
                                    <TableHead>Jumlah</TableHead>
                                    <TableHead>Keterangan</TableHead>
                                    <TableHead>Stok Sebelum</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {logs.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={6}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada mutasi stok.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    logs.map((log) => (
                                        <TableRow key={log.id}>
                                            <TableCell className="whitespace-nowrap text-xs">
                                                {formatDateTime(log.created_at)}
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant={
                                                        log.type === 'in' ? 'secondary' : 'outline'
                                                    }
                                                >
                                                    {typeLabel[log.type] ?? log.type}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-xs">
                                                {reasonLabel[log.reason] ?? log.reason}
                                            </TableCell>
                                            <TableCell className="tabular-nums">{log.quantity}</TableCell>
                                            <TableCell className="text-xs">
                                                {log.notes || '-'}
                                            </TableCell>
                                            <TableCell className="tabular-nums">
                                                {log.stock_before}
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
