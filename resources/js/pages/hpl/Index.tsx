import { Link } from '@inertiajs/react';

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

interface HplRow {
    id: number;
    patient_mr: string;
    patient_name: string;
    record_date: string;
    hpl: string;
}

interface HplIndexProps {
    rows: HplRow[];
    period: 'month' | 'week';
    title: string;
}

export default function HplIndex({ rows, period, title }: HplIndexProps) {
    return (
        <AppLayout
            title={title}
            breadcrumbs={[
                { title: 'Rekam Medis', href: '/medical-records' },
                { title: 'Pasien HPL' },
            ]}
        >
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                        <p className="text-sm text-muted-foreground">
                            Daftar pasien dengan perkiraan HPL berdasarkan HPTH pada rekam medis.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            size="sm"
                            variant={period === 'month' ? 'default' : 'outline'}
                            nativeButton={false}
                            render={<Link href="/hpl/bulanan" />}
                        >
                            HPL Bulan ini
                        </Button>
                        <Button
                            size="sm"
                            variant={period === 'week' ? 'default' : 'outline'}
                            nativeButton={false}
                            render={<Link href="/hpl/mingguan" />}
                        >
                            HPL Minggu ini
                        </Button>
                    </div>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Daftar Pasien</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-10">#</TableHead>
                                    <TableHead>No. RM</TableHead>
                                    <TableHead>Nama Pasien</TableHead>
                                    <TableHead>Tanggal RM</TableHead>
                                    <TableHead>HPL</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rows.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={6}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            Tidak ada pasien dengan HPL pada periode ini.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    rows.map((row, index) => (
                                        <TableRow key={row.id}>
                                            <TableCell className="text-xs text-muted-foreground">
                                                {index + 1}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs">
                                                {row.patient_mr || '-'}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {row.patient_name || '-'}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs">
                                                {row.record_date}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs font-medium">
                                                {row.hpl}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-1.5">
                                                    <Button
                                                        size="xs"
                                                        variant="outline"
                                                        nativeButton={false}
                                                        render={
                                                            <Link href={`/medical-records/${row.id}`} />
                                                        }
                                                    >
                                                        Detail RM
                                                    </Button>
                                                    <Button
                                                        size="xs"
                                                        variant="outline"
                                                        nativeButton={false}
                                                        render={
                                                            <Link
                                                                href={`/medical-records/${row.id}/print`}
                                                            />
                                                        }
                                                    >
                                                        Unduh RM
                                                    </Button>
                                                    <Button
                                                        size="xs"
                                                        variant="outline"
                                                        nativeButton={false}
                                                        render={
                                                            <Link
                                                                href={`/medical-records/${row.id}/prescription`}
                                                            />
                                                        }
                                                    >
                                                        Resep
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
