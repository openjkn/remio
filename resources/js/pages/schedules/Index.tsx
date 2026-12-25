import { Form, Link, router } from '@inertiajs/react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { PaginationBar } from '@/components/common/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { AppLayout } from '@/layouts/app/app-layout';
import type { Paginated, PatientSchedule } from '@/types';

const statusLabel: Record<string, string> = {
    scheduled: 'Terjadwal',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
};

export default function SchedulesIndex({
    schedules,
    filters,
}: {
    schedules: Paginated<PatientSchedule>;
    filters: { q?: string };
}) {
    const [q, setQ] = useState(filters.q ?? '');
    const [editing, setEditing] = useState<PatientSchedule | null>(null);
    const [sheetOpen, setSheetOpen] = useState(false);

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/schedules', q ? { q } : {}, { preserveState: true, replace: true });
    }

    function handleDelete(item: PatientSchedule) {
        if (!window.confirm('Apakah Anda yakin akan menghapus jadwal kunjungan ini?')) return;
        router.delete(`/schedules/${item.id}`, { preserveScroll: true });
    }

    function addToQueue(item: PatientSchedule) {
        router.post(`/schedules/${item.id}/queue`, {}, { preserveScroll: true });
    }

    function cancelSchedule(item: PatientSchedule) {
        if (!window.confirm('Apakah Anda yakin akan membatalkan jadwal kunjungan ini?')) {
            return;
        }
        router.patch(`/schedules/${item.id}`, { status: 'cancelled' }, { preserveScroll: true });
    }

    return (
        <AppLayout title="Jadwal Pasien" breadcrumbs={[{ title: 'Jadwal Pasien' }]}>
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Jadwal Pasien</h1>
                    <p className="text-sm text-muted-foreground">Daftar rencana kunjungan ulang dan kontrol pasien.</p>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <CardTitle className="text-base">Jadwal Kunjungan Pasien</CardTitle>
                            <form onSubmit={handleSearch} className="flex w-full max-w-sm gap-2">
                                <Input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Cari nama atau No. RM..."
                                />
                                <Button type="submit" variant="outline" size="icon" title="Cari">
                                    <Search />
                                </Button>
                            </form>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-10">#</TableHead>
                                        <TableHead>Rekam Medis</TableHead>
                                        <TableHead>Nama Pasien</TableHead>
                                        <TableHead>Agenda</TableHead>
                                        <TableHead>Waktu Kunjungan Berikutnya</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {schedules.data.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                                                Belum ada jadwal pasien.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        schedules.data.map((item, index) => (
                                            <TableRow key={item.id}>
                                                <TableCell className="text-xs text-muted-foreground">
                                                    {(schedules.from ?? 1) + index}
                                                </TableCell>
                                                <TableCell className="font-mono text-xs">
                                                    {item.patient?.mr ?? '-'}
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
                                                <TableCell>
                                                    <p>{item.agenda}</p>
                                                    {item.notes && (
                                                        <p className="text-xs text-muted-foreground">{item.notes}</p>
                                                    )}
                                                </TableCell>
                                                <TableCell className="whitespace-nowrap text-xs">
                                                    {item.next_visit.slice(0, 10)}
                                                </TableCell>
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
                                                                    onClick={() => addToQueue(item)}
                                                                >
                                                                    Tambahkan ke Antrian
                                                                </Button>
                                                                <Button
                                                                    size="xs"
                                                                    variant="ghost"
                                                                    onClick={() => cancelSchedule(item)}
                                                                >
                                                                    Batalkan
                                                                </Button>
                                                            </>
                                                        )}
                                                        <Button
                                                            size="icon-xs"
                                                            variant="outline"
                                                            title="Ubah"
                                                            onClick={() => {
                                                                setEditing(item);
                                                                setSheetOpen(true);
                                                            }}
                                                        >
                                                            <Pencil />
                                                        </Button>
                                                        <Button
                                                            size="icon-xs"
                                                            variant="destructive"
                                                            title="Hapus"
                                                            onClick={() => handleDelete(item)}
                                                        >
                                                            <Trash2 />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                        <PaginationBar
                            currentPage={schedules.current_page}
                            lastPage={schedules.last_page}
                            total={schedules.total}
                            from={schedules.from}
                            to={schedules.to}
                            prevPageUrl={schedules.prev_page_url}
                            nextPageUrl={schedules.next_page_url}
                        />
                    </CardContent>
                </Card>
            </div>

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetContent side="right" className="flex w-full flex-col sm:max-w-lg">
                    <SheetHeader>
                        <SheetTitle>Ubah Jadwal</SheetTitle>
                        <SheetDescription>{editing?.patient?.name}</SheetDescription>
                    </SheetHeader>
                    {editing && (
                        <Form
                            key={editing.id}
                            action={`/schedules/${editing.id}`}
                            method="patch"
                            onSuccess={() => setSheetOpen(false)}
                            className="flex min-h-0 flex-1 flex-col"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
                                        <FormField label="Agenda" htmlFor="agenda" error={errors.agenda}>
                                            <Input id="agenda" name="agenda" defaultValue={editing.agenda} required />
                                        </FormField>
                                        <FormField
                                            label="Tanggal Kunjungan"
                                            htmlFor="next_visit"
                                            error={errors.next_visit}
                                        >
                                            <Input
                                                id="next_visit"
                                                name="next_visit"
                                                type="date"
                                                defaultValue={editing.next_visit.slice(0, 10)}
                                                required
                                            />
                                        </FormField>
                                        <FormField label="Catatan" htmlFor="notes" error={errors.notes}>
                                            <Textarea
                                                id="notes"
                                                name="notes"
                                                rows={3}
                                                defaultValue={editing.notes ?? ''}
                                            />
                                        </FormField>
                                    </div>
                                    <SheetFooter className="flex-row justify-end gap-2">
                                        <Button type="button" variant="outline" onClick={() => setSheetOpen(false)}>
                                            Batal
                                        </Button>
                                        <Button type="submit" disabled={processing}>
                                            {processing ? 'Menyimpan...' : 'Simpan'}
                                        </Button>
                                    </SheetFooter>
                                </>
                            )}
                        </Form>
                    )}
                </SheetContent>
            </Sheet>
        </AppLayout>
    );
}
