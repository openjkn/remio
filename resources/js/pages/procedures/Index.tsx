import { Form, router } from '@inertiajs/react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { PaginationBar } from '@/components/common/pagination-bar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { AppLayout } from '@/layouts/app/app-layout';
import type { Paginated, Procedure } from '@/types';

interface ProceduresIndexProps {
    procedures: Paginated<Procedure>;
    filters: { q?: string };
}

export default function ProceduresIndex({ procedures, filters }: ProceduresIndexProps) {
    const [q, setQ] = useState(filters.q ?? '');
    const [sheetOpen, setSheetOpen] = useState(false);
    const [active, setActive] = useState<Procedure | null>(null);
    const [isMandatory, setIsMandatory] = useState(false);

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/procedures', q ? { q } : {}, { preserveState: true, replace: true });
    }

    function openCreate() {
        setActive(null);
        setIsMandatory(false);
        setSheetOpen(true);
    }

    function openEdit(proc: Procedure) {
        setActive(proc);
        setIsMandatory(Boolean(proc.is_mandatory));
        setSheetOpen(true);
    }

    function handleDelete(proc: Procedure) {
        if (!window.confirm(`Apakah Anda yakin akan menghapus Tindakan "${proc.name}"?`)) {
            return;
        }
        router.delete(`/procedures/${proc.id}`, { preserveScroll: true });
    }

    return (
        <AppLayout
            title="Tindakan"
            breadcrumbs={[{ title: 'Tindakan' }]}
        >
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Tindakan</h1>
                        <p className="text-sm text-muted-foreground">
                            Kelola daftar layanan tindakan dan tarif klinik.
                        </p>
                    </div>
                    <Button type="button" onClick={openCreate}>
                        <Plus />
                        Tindakan Baru
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <CardTitle className="text-base">Daftar Tindakan</CardTitle>
                            <form onSubmit={handleSearch} className="flex w-full max-w-sm gap-2">
                                <Input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Cari tindakan..."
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
                                    <TableHead className="w-10">#</TableHead>
                                    <TableHead>Nama Tindakan</TableHead>
                                    <TableHead className="text-right">Tarif Dokter</TableHead>
                                    <TableHead className="text-right">Tarif Asisten</TableHead>
                                    <TableHead className="w-24 text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {procedures.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={5}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada data tindakan.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    procedures.data.map((proc, index) => (
                                        <TableRow key={proc.id}>
                                            <TableCell className="text-xs text-muted-foreground">
                                                {(procedures.from ?? 1) + index}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {proc.name}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                Rp {proc.doctor_fee.toLocaleString('id-ID')}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                Rp {proc.assistant_fee.toLocaleString('id-ID')}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex justify-end gap-1.5">
                                                    <Button
                                                        type="button"
                                                        size="icon-xs"
                                                        variant="outline"
                                                        title="Ubah"
                                                        onClick={() => openEdit(proc)}
                                                    >
                                                        <Pencil />
                                                    </Button>
                                                    {!proc.is_mandatory && (
                                                        <Button
                                                            type="button"
                                                            size="icon-xs"
                                                            variant="destructive"
                                                            title="Hapus"
                                                            onClick={() => handleDelete(proc)}
                                                        >
                                                            <Trash2 />
                                                        </Button>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                        <PaginationBar
                            currentPage={procedures.current_page}
                            lastPage={procedures.last_page}
                            total={procedures.total}
                            from={procedures.from}
                            to={procedures.to}
                            prevPageUrl={procedures.prev_page_url}
                            nextPageUrl={procedures.next_page_url}
                        />
                    </CardContent>
                </Card>
            </div>

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetContent side="right" className="flex flex-col sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>{active ? 'Ubah Tindakan' : 'Tindakan Baru'}</SheetTitle>
                        <SheetDescription>
                            {active
                                ? 'Perbarui nama dan tarif tindakan.'
                                : 'Tambahkan layanan tindakan baru.'}
                        </SheetDescription>
                    </SheetHeader>
                    <Form
                        key={active ? `edit-${active.id}` : 'create'}
                        action={active ? `/procedures/${active.id}` : '/procedures'}
                        method={active ? 'patch' : 'post'}
                        resetOnSuccess={!active}
                        onSuccess={() => setSheetOpen(false)}
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        {({ errors, processing }) => (
                            <>
                                <input
                                    type="hidden"
                                    name="is_mandatory"
                                    value={isMandatory ? 'true' : 'false'}
                                />
                                <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
                                    <FormField label="Nama Tindakan" htmlFor="name" error={errors.name}>
                                        <Input
                                            id="name"
                                            name="name"
                                            defaultValue={active?.name ?? ''}
                                            placeholder="Konsultasi Dokter"
                                            required
                                        />
                                    </FormField>
                                    <FormField label="Tarif Dokter (Rp)" htmlFor="doctor_fee">
                                        <Input
                                            id="doctor_fee"
                                            name="doctor_fee"
                                            type="number"
                                            min={0}
                                            defaultValue={active?.doctor_fee ?? 0}
                                        />
                                    </FormField>
                                    <FormField
                                        label="Tarif Asisten (Rp)"
                                        htmlFor="assistant_fee"
                                    >
                                        <Input
                                            id="assistant_fee"
                                            name="assistant_fee"
                                            type="number"
                                            min={0}
                                            defaultValue={active?.assistant_fee ?? 0}
                                        />
                                    </FormField>
                                    <div className="flex items-center gap-2">
                                        <Checkbox
                                            id="is_mandatory"
                                            checked={isMandatory}
                                            onCheckedChange={(checked) =>
                                                setIsMandatory(checked === true)
                                            }
                                        />
                                        <Label htmlFor="is_mandatory" className="font-normal">
                                            Tindakan wajib (tidak dapat dihapus)
                                        </Label>
                                    </div>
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
                                              : 'Simpan Tindakan'}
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
