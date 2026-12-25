import { Link, router } from '@inertiajs/react';
import { Ban, Eye, Plus, Search } from 'lucide-react';
import { useState } from 'react';

import { PaginationBar } from '@/components/common/pagination-bar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AppLayout } from '@/layouts/app/app-layout';
import type { Invoice, Paginated } from '@/types';

export default function InvoicesIndex({
    invoices,
    filters,
}: {
    invoices: Paginated<Invoice>;
    filters: { invoice?: string; q?: string; date?: string };
}) {
    const [number, setNumber] = useState(filters.invoice ?? '');
    const [q, setQ] = useState(filters.q ?? '');
    const [date, setDate] = useState(filters.date ?? '');

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get(
            '/invoices',
            { ...(number && { invoice: number }), ...(q && { q }), ...(date && { date }) },
            { preserveState: true, replace: true },
        );
    }

    return (
        <AppLayout title="Kasir & Invoice" breadcrumbs={[{ title: 'Invoice' }]}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Kasir &amp; Invoice</h1>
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
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <CardTitle className="text-base">Daftar Invoice</CardTitle>
                            <form onSubmit={handleSearch} className="flex w-full max-w-2xl gap-2">
                                <Input
                                    value={number}
                                    onChange={(e) => setNumber(e.target.value)}
                                    placeholder="No. Invoice"
                                />
                                <Input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Nama atau No. RM"
                                />
                                <Input
                                    type="date"
                                    className="w-40 shrink-0"
                                    aria-label="Tanggal bayar"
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
                                    <TableHead>No. Invoice</TableHead>
                                    <TableHead>Tanggal</TableHead>
                                    <TableHead>No. RM</TableHead>
                                    <TableHead>Pasien</TableHead>
                                    <TableHead>Alamat</TableHead>
                                    <TableHead>Total</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {invoices.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                                            Belum ada transaksi pembayaran.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    invoices.data.map((inv) => (
                                        <TableRow key={inv.id}>
                                            <TableCell className="font-mono text-xs">{inv.invoice_number}</TableCell>
                                            <TableCell className="font-mono text-xs">
                                                {inv.paid_at.slice(0, 10)}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs">
                                                {inv.patient?.mr ?? '-'}
                                            </TableCell>
                                            <TableCell className="font-medium">{inv.patient?.name ?? '-'}</TableCell>
                                            <TableCell className="max-w-56 truncate">
                                                {inv.patient?.address || '-'}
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
                        <PaginationBar
                            currentPage={invoices.current_page}
                            lastPage={invoices.last_page}
                            total={invoices.total}
                            from={invoices.from}
                            to={invoices.to}
                            prevPageUrl={invoices.prev_page_url}
                            nextPageUrl={invoices.next_page_url}
                        />
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
