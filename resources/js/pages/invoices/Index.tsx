import { Link, router } from '@inertiajs/react';
import { Ban, Eye, Plus } from 'lucide-react';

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
import type { Invoice } from '@/types';

export default function InvoicesIndex({ invoices }: { invoices: Invoice[] }) {
    return (
        <AppLayout
            title="Kasir & Invoice"
            breadcrumbs={[{ title: 'Invoice' }]}
        >
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Kasir &amp; Invoice
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Riwayat transaksi pembayaran tindakan dan obat klinik.
                        </p>
                    </div>
                    <Button nativeButton={false} render={<Link href="/invoices/create" />}>
                        <Plus />
                        Buat Pembayaran
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Daftar Invoice</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>No. Invoice</TableHead>
                                    <TableHead>Tanggal</TableHead>
                                    <TableHead>Pasien</TableHead>
                                    <TableHead>Total</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {invoices.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={5}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada transaksi pembayaran.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    invoices.map((inv) => (
                                        <TableRow key={inv.id}>
                                            <TableCell className="font-mono text-xs">
                                                {inv.invoice_number}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs">
                                                {inv.paid_at.slice(0, 10)}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {inv.patient?.name ?? '-'}
                                            </TableCell>
                                            <TableCell className="font-semibold">
                                                Rp {inv.total.toLocaleString('id-ID')}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-1.5">
                                                    <Button
                                                        size="xs"
                                                        variant="outline"
                                                        nativeButton={false}
                                                        render={<Link href={`/invoices/${inv.id}`} />}
                                                    >
                                                        <Eye className="mr-1 size-3" />
                                                        Struk
                                                    </Button>
                                                    <Button
                                                        size="xs"
                                                        variant="outline"
                                                        onClick={() => {
                                                            if (
                                                                confirm(
                                                                    'Batalkan invoice ini? Status kunjungan kembali ke antri bayar dan rekam medis dibuka kembali.',
                                                                )
                                                            ) {
                                                                router.delete(`/invoices/${inv.id}`, {
                                                                    preserveScroll: true,
                                                                });
                                                            }
                                                        }}
                                                    >
                                                        <Ban className="mr-1 size-3" />
                                                        Batalkan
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
