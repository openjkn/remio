import { Form, router } from '@inertiajs/react';
import { Coins, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { PaginationBar } from '@/components/common/pagination-bar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { AppLayout } from '@/layouts/app/app-layout';
import type { Clinic, Paginated } from '@/types';

interface ClinicsIndexProps {
    clinics: Paginated<Clinic>;
    filters: { q?: string };
}

export default function AdminClinics({ clinics, filters }: ClinicsIndexProps) {
    const [q, setQ] = useState(filters.q ?? '');
    const [sheetOpen, setSheetOpen] = useState(false);
    const [editing, setEditing] = useState<Clinic | null>(null);
    const [topupClinic, setTopupClinic] = useState<Clinic | null>(null);

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/admin/clinics', q ? { q } : {}, { preserveState: true, replace: true });
    }

    function openCreate() {
        setEditing(null);
        setSheetOpen(true);
    }

    function openEdit(clinic: Clinic) {
        setEditing(clinic);
        setSheetOpen(true);
    }

    function handleDelete(clinic: Clinic) {
        if (!window.confirm(`Hapus klinik "${clinic.name}"?`)) return;
        router.delete(`/admin/clinics/${clinic.id}`, { preserveScroll: true });
    }

    return (
        <AppLayout title="Klinik" breadcrumbs={[{ title: 'Admin' }, { title: 'Klinik' }]}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Klinik</h1>
                        <p className="text-sm text-muted-foreground">
                            Kelola data klinik dan kuota rekam medis di platform.
                        </p>
                    </div>
                    <Button type="button" onClick={openCreate}>
                        <Plus />
                        Klinik Baru
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <CardTitle className="text-base">Daftar Klinik</CardTitle>
                            <form onSubmit={handleSearch} className="flex w-full max-w-sm gap-2">
                                <Input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Cari nama, kepala klinik, alamat..."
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
                                    <TableHead className="w-16">ID</TableHead>
                                    <TableHead>Nama Klinik</TableHead>
                                    <TableHead>Pemilik</TableHead>
                                    <TableHead>Kontak</TableHead>
                                    <TableHead>Kuota RM</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {clinics.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={6}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada data klinik.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    clinics.data.map((clinic) => (
                                        <TableRow key={clinic.id}>
                                            <TableCell className="font-mono text-xs">
                                                {clinic.id}
                                            </TableCell>
                                            <TableCell>
                                                <p className="font-medium">{clinic.name}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    {clinic.head_of_clinic || clinic.slug}
                                                </p>
                                            </TableCell>
                                            <TableCell>{clinic.owner?.name ?? '-'}</TableCell>
                                            <TableCell>
                                                <p>{clinic.phone || '-'}</p>
                                                {clinic.address && (
                                                    <p className="max-w-xs truncate text-xs text-muted-foreground">
                                                        {clinic.address}
                                                    </p>
                                                )}
                                            </TableCell>
                                            <TableCell className="tabular-nums">{clinic.max_rm}</TableCell>
                                            <TableCell>
                                                <div className="flex justify-end gap-1.5">
                                                    <Button
                                                        size="xs"
                                                        variant="outline"
                                                        onClick={() =>
                                                            router.post(
                                                                `/admin/clinics/${clinic.id}/topup`,
                                                                { amount: 100, cost: 0 },
                                                                { preserveScroll: true },
                                                            )
                                                        }
                                                    >
                                                        +100
                                                    </Button>
                                                    <Button
                                                        size="icon-xs"
                                                        variant="outline"
                                                        title="Tambah Credit RM"
                                                        onClick={() => setTopupClinic(clinic)}
                                                    >
                                                        <Coins />
                                                    </Button>
                                                    <Button
                                                        size="icon-xs"
                                                        variant="outline"
                                                        title="Ubah"
                                                        onClick={() => openEdit(clinic)}
                                                    >
                                                        <Pencil />
                                                    </Button>
                                                    <Button
                                                        size="icon-xs"
                                                        variant="destructive"
                                                        title="Hapus"
                                                        onClick={() => handleDelete(clinic)}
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
                        <PaginationBar
                            currentPage={clinics.current_page}
                            lastPage={clinics.last_page}
                            total={clinics.total}
                            from={clinics.from}
                            to={clinics.to}
                            prevPageUrl={clinics.prev_page_url}
                            nextPageUrl={clinics.next_page_url}
                        />
                    </CardContent>
                </Card>
            </div>

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetContent side="right" className="flex flex-col overflow-hidden sm:max-w-lg">
                    <SheetHeader>
                        <SheetTitle>{editing ? 'Ubah Klinik' : 'Klinik Baru'}</SheetTitle>
                        <SheetDescription>
                            {editing
                                ? 'Perbarui informasi klinik.'
                                : 'Tambahkan data klinik baru ke platform.'}
                        </SheetDescription>
                    </SheetHeader>
                    <Form
                        key={editing ? `edit-${editing.id}` : 'create'}
                        action={editing ? `/admin/clinics/${editing.id}` : '/admin/clinics'}
                        method={editing ? 'patch' : 'post'}
                        resetOnSuccess={!editing}
                        onSuccess={() => setSheetOpen(false)}
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
                                    <FormField label="Nama Klinik" htmlFor="clinic_name" error={errors.name}>
                                        <Input
                                            id="clinic_name"
                                            name="name"
                                            defaultValue={editing?.name ?? ''}
                                            required
                                        />
                                    </FormField>
                                    <FormField label="Kepala Klinik" htmlFor="clinic_head">
                                        <Input
                                            id="clinic_head"
                                            name="head_of_clinic"
                                            defaultValue={editing?.head_of_clinic ?? ''}
                                        />
                                    </FormField>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <FormField label="Nomor Telepon" htmlFor="clinic_phone">
                                            <Input
                                                id="clinic_phone"
                                                name="phone"
                                                defaultValue={editing?.phone ?? ''}
                                            />
                                        </FormField>
                                        <FormField label="Kuota RM" htmlFor="clinic_max_rm">
                                            <Input
                                                id="clinic_max_rm"
                                                name="max_rm"
                                                type="number"
                                                min={0}
                                                defaultValue={editing?.max_rm ?? 100}
                                            />
                                        </FormField>
                                    </div>
                                    <FormField label="Alamat" htmlFor="clinic_address" error={errors.address}>
                                        <Textarea
                                            id="clinic_address"
                                            name="address"
                                            rows={3}
                                            defaultValue={editing?.address ?? ''}
                                        />
                                    </FormField>
                                </div>
                                <SheetFooter className="flex-row justify-end gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setSheetOpen(false)}
                                        disabled={processing}
                                    >
                                        Batal
                                    </Button>
                                    <Button type="submit" disabled={processing}>
                                        {processing
                                            ? 'Menyimpan...'
                                            : editing
                                              ? 'Simpan Perubahan'
                                              : 'Simpan Klinik'}
                                    </Button>
                                </SheetFooter>
                            </>
                        )}
                    </Form>
                </SheetContent>
            </Sheet>

            <Sheet
                open={topupClinic !== null}
                onOpenChange={(open) => !open && setTopupClinic(null)}
            >
                <SheetContent side="right" className="flex flex-col sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>Tambah Credit RM</SheetTitle>
                        <SheetDescription>
                            {topupClinic
                                ? `${topupClinic.name} · Kuota saat ini: ${topupClinic.max_rm}`
                                : ''}
                        </SheetDescription>
                    </SheetHeader>
                    {topupClinic && (
                        <Form
                            key={topupClinic.id}
                            action={`/admin/clinics/${topupClinic.id}/topup`}
                            method="post"
                            onSuccess={() => setTopupClinic(null)}
                            className="flex min-h-0 flex-1 flex-col"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
                                        <FormField
                                            label="Penambahan Kuota RM"
                                            htmlFor="topup_amount"
                                            error={errors.amount}
                                        >
                                            <Input
                                                id="topup_amount"
                                                name="amount"
                                                type="number"
                                                min={1}
                                                required
                                            />
                                        </FormField>
                                        <FormField
                                            label="Biaya (Rp)"
                                            htmlFor="topup_cost"
                                            error={errors.cost}
                                        >
                                            <Input
                                                id="topup_cost"
                                                name="cost"
                                                type="number"
                                                min={0}
                                                defaultValue={0}
                                            />
                                        </FormField>
                                    </div>
                                    <SheetFooter className="flex-row justify-end gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setTopupClinic(null)}
                                        >
                                            Batal
                                        </Button>
                                        <Button type="submit" disabled={processing}>
                                            {processing ? 'Menyimpan...' : 'Simpan Credit'}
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
