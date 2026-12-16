import { Form, Link, router } from '@inertiajs/react';
import { History, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { PaginationBar } from '@/components/common/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    NativeSelect,
    NativeSelectOption,
} from '@/components/ui/native-select';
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
import type { DrugCategory, Medication, Paginated } from '@/types';

interface MedicationsIndexProps {
    medications: Paginated<Medication>;
    categories: DrugCategory[];
    filters: { q?: string };
}

function dateValue(value: string | null | undefined): string {
    return value ? value.slice(0, 10) : '';
}

export default function MedicationsIndex({
    medications,
    categories,
    filters,
}: MedicationsIndexProps) {
    const [q, setQ] = useState(filters.q ?? '');
    const [sheetOpen, setSheetOpen] = useState(false);
    const [active, setActive] = useState<Medication | null>(null);

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/medications', q ? { q } : {}, { preserveState: true, replace: true });
    }

    function openCreate() {
        setActive(null);
        setSheetOpen(true);
    }

    function openEdit(med: Medication) {
        setActive(med);
        setSheetOpen(true);
    }

    function handleDelete(med: Medication) {
        if (!window.confirm(`Apakah Anda yakin akan menghapus Obat "${med.brand_name}"?`)) {
            return;
        }
        router.delete(`/medications/${med.id}`, { preserveScroll: true });
    }

    const selectClass =
        'w-full [&_select]:rounded-lg [&_select]:border [&_select]:border-border [&_select]:bg-card [&_select]:py-1.5';

    return (
        <AppLayout
            title="Obat"
            breadcrumbs={[{ title: 'Obat' }]}
        >
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Obat</h1>
                        <p className="text-sm text-muted-foreground">
                            Kelola master obat, harga, dan stok klinik.
                        </p>
                    </div>
                    <Button type="button" onClick={openCreate}>
                        <Plus />
                        Obat Baru
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <CardTitle className="text-base">Daftar Obat</CardTitle>
                            <form onSubmit={handleSearch} className="flex w-full max-w-sm gap-2">
                                <Input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Cari nama, generik, atau pabrikan..."
                                />
                                <Button type="submit" variant="outline" size="icon">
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
                                        <TableHead className="min-w-40">Nama Merk</TableHead>
                                        <TableHead>Pabrikan</TableHead>
                                        <TableHead>Nama Generik</TableHead>
                                        <TableHead>Golongan</TableHead>
                                        <TableHead>Tanggal Kadaluarsa</TableHead>
                                        <TableHead className="text-right">Harga Jual</TableHead>
                                        <TableHead className="text-right">Stok</TableHead>
                                        <TableHead className="w-28 text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {medications.data.length === 0 ? (
                                        <TableRow>
                                            <TableCell
                                                colSpan={9}
                                                className="py-8 text-center text-muted-foreground"
                                            >
                                                Belum ada data obat.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        medications.data.map((med, index) => (
                                            <TableRow key={med.id}>
                                                <TableCell className="text-xs text-muted-foreground">
                                                    {(medications.from ?? 1) + index}
                                                </TableCell>
                                                <TableCell className="font-medium">
                                                    {med.brand_name}
                                                </TableCell>
                                                <TableCell>{med.manufacturer || '-'}</TableCell>
                                                <TableCell>{med.generic_name || '-'}</TableCell>
                                                <TableCell>
                                                    {med.category?.name ?? '-'}
                                                </TableCell>
                                                <TableCell className="whitespace-nowrap text-xs">
                                                    {med.expires_at
                                                        ? dateValue(med.expires_at)
                                                        : '-'}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    Rp {med.sell_price.toLocaleString('id-ID')}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Badge
                                                        variant={
                                                            med.stock < 30
                                                                ? 'destructive'
                                                                : 'secondary'
                                                        }
                                                    >
                                                        {med.stock}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex justify-end gap-1.5">
                                                        <Button
                                                            size="icon-xs"
                                                            variant="outline"
                                                            title="Stok"
                                                            nativeButton={false}
                                                            render={
                                                                <Link
                                                                    href={`/medications/${med.id}/stocks`}
                                                                />
                                                            }
                                                        >
                                                            <History />
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            size="icon-xs"
                                                            variant="outline"
                                                            title="Ubah"
                                                            onClick={() => openEdit(med)}
                                                        >
                                                            <Pencil />
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            size="icon-xs"
                                                            variant="destructive"
                                                            title="Hapus"
                                                            onClick={() => handleDelete(med)}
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
                            currentPage={medications.current_page}
                            lastPage={medications.last_page}
                            total={medications.total}
                            from={medications.from}
                            to={medications.to}
                            prevPageUrl={medications.prev_page_url}
                            nextPageUrl={medications.next_page_url}
                        />
                    </CardContent>
                </Card>
            </div>

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetContent
                    side="right"
                    className="flex w-full flex-col overflow-hidden sm:max-w-2xl"
                >
                    <SheetHeader>
                        <SheetTitle>{active ? 'Ubah Obat' : 'Obat Baru'}</SheetTitle>
                        <SheetDescription>
                            {active
                                ? 'Perbarui data obat. Perubahan stok tercatat sebagai penyesuaian.'
                                : 'Catat obat baru beserta stok awal dan harga.'}
                        </SheetDescription>
                    </SheetHeader>
                    <Form
                        key={active ? `edit-${active.id}` : 'create'}
                        action={active ? `/medications/${active.id}` : '/medications'}
                        method={active ? 'patch' : 'post'}
                        resetOnSuccess={!active}
                        onSuccess={() => setSheetOpen(false)}
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <FormField
                                            label="Nama Merk"
                                            htmlFor="brand_name"
                                            error={errors.brand_name}
                                        >
                                            <Input
                                                id="brand_name"
                                                name="brand_name"
                                                defaultValue={active?.brand_name ?? ''}
                                                required
                                            />
                                        </FormField>
                                        <FormField
                                            label="Pabrikan"
                                            htmlFor="manufacturer"
                                            error={errors.manufacturer}
                                        >
                                            <Input
                                                id="manufacturer"
                                                name="manufacturer"
                                                defaultValue={active?.manufacturer ?? ''}
                                            />
                                        </FormField>
                                        <FormField
                                            label="Nama Generik"
                                            htmlFor="generic_name"
                                            error={errors.generic_name}
                                        >
                                            <Input
                                                id="generic_name"
                                                name="generic_name"
                                                defaultValue={active?.generic_name ?? ''}
                                            />
                                        </FormField>
                                        <FormField
                                            label="Golongan"
                                            htmlFor="category_id"
                                            error={errors.category_id}
                                        >
                                            <NativeSelect
                                                id="category_id"
                                                name="category_id"
                                                className={selectClass}
                                                defaultValue={
                                                    active?.category_id
                                                        ? String(active.category_id)
                                                        : ''
                                                }
                                            >
                                                <NativeSelectOption value="">
                                                    -- Pilih Golongan --
                                                </NativeSelectOption>
                                                {categories.map((cat) => (
                                                    <NativeSelectOption
                                                        key={cat.id}
                                                        value={cat.id}
                                                    >
                                                        {cat.name}
                                                    </NativeSelectOption>
                                                ))}
                                            </NativeSelect>
                                        </FormField>
                                        <FormField label="Dosis" htmlFor="dosage" error={errors.dosage}>
                                            <Input
                                                id="dosage"
                                                name="dosage"
                                                type="number"
                                                step="any"
                                                min={0}
                                                defaultValue={active?.dosage ?? 0}
                                            />
                                        </FormField>
                                        <FormField
                                            label="Kemasan"
                                            htmlFor="packaging"
                                            error={errors.packaging}
                                        >
                                            <Input
                                                id="packaging"
                                                name="packaging"
                                                type="number"
                                                step="any"
                                                min={0}
                                                defaultValue={active?.packaging ?? 0}
                                            />
                                        </FormField>
                                        <FormField
                                            label="Tanggal Beli"
                                            htmlFor="purchased_at"
                                            error={errors.purchased_at}
                                        >
                                            <Input
                                                id="purchased_at"
                                                name="purchased_at"
                                                type="date"
                                                defaultValue={dateValue(active?.purchased_at)}
                                            />
                                        </FormField>
                                        <FormField
                                            label="Tanggal Kadaluarsa"
                                            htmlFor="expires_at"
                                            error={errors.expires_at}
                                        >
                                            <Input
                                                id="expires_at"
                                                name="expires_at"
                                                type="date"
                                                defaultValue={dateValue(active?.expires_at)}
                                            />
                                        </FormField>
                                        <FormField
                                            label="Harga Beli (Rp)"
                                            htmlFor="buy_price"
                                            error={errors.buy_price}
                                        >
                                            <Input
                                                id="buy_price"
                                                name="buy_price"
                                                type="number"
                                                min={0}
                                                defaultValue={active?.buy_price ?? 0}
                                            />
                                        </FormField>
                                        <FormField
                                            label="Harga Jual (Rp)"
                                            htmlFor="sell_price"
                                            error={errors.sell_price}
                                        >
                                            <Input
                                                id="sell_price"
                                                name="sell_price"
                                                type="number"
                                                min={0}
                                                defaultValue={active?.sell_price ?? 0}
                                            />
                                        </FormField>
                                        <FormField label="Stok" htmlFor="stock" error={errors.stock}>
                                            <Input
                                                id="stock"
                                                name="stock"
                                                type="number"
                                                min={0}
                                                defaultValue={active?.stock ?? 0}
                                            />
                                        </FormField>
                                    </div>
                                    <FormField
                                        label="Spesifikasi"
                                        htmlFor="specification"
                                        error={errors.specification}
                                    >
                                        <Textarea
                                            id="specification"
                                            name="specification"
                                            rows={2}
                                            defaultValue={active?.specification ?? ''}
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
                                            : active
                                              ? 'Simpan Perubahan'
                                              : 'Simpan Obat'}
                                    </Button>
                                </SheetFooter>
                            </>
                        )}
                    </Form>
                </SheetContent>
            </Sheet>
        </AppLayout>
    );
}
