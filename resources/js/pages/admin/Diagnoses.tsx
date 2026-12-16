import { Form, router } from '@inertiajs/react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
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
import { AppLayout } from '@/layouts/app/app-layout';
import type { Diagnosis, Paginated } from '@/types';

interface DiagnosesIndexProps {
    diagnoses: Paginated<Diagnosis>;
    filters: { q?: string };
}

export default function AdminDiagnoses({ diagnoses, filters }: DiagnosesIndexProps) {
    const [q, setQ] = useState(filters.q ?? '');
    const [sheetOpen, setSheetOpen] = useState(false);
    const [editing, setEditing] = useState<Diagnosis | null>(null);

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/admin/diagnoses', q ? { q } : {}, { preserveState: true, replace: true });
    }

    function openCreate() {
        setEditing(null);
        setSheetOpen(true);
    }

    function openEdit(item: Diagnosis) {
        setEditing(item);
        setSheetOpen(true);
    }

    function handleDelete(item: Diagnosis) {
        if (!window.confirm(`Hapus diagnosis ${item.code} - ${item.name}?`)) return;
        router.delete(`/admin/diagnoses/${item.id}`, { preserveScroll: true });
    }

    return (
        <AppLayout title="Diagnosis" breadcrumbs={[{ title: 'Admin' }, { title: 'Diagnosis' }]}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Diagnosis</h1>
                        <p className="text-sm text-muted-foreground">
                            Master diagnosis ICD-10 yang digunakan pada rekam medis.
                        </p>
                    </div>
                    <Button type="button" onClick={openCreate}>
                        <Plus />
                        Tambah Diagnosis
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <CardTitle className="text-base">Daftar Diagnosis</CardTitle>
                            <form onSubmit={handleSearch} className="flex w-full max-w-sm gap-2">
                                <Input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Cari kode, kode root, atau nama diagnosis..."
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
                                    <TableHead className="w-32">Kode</TableHead>
                                    <TableHead className="w-32">Kode Root</TableHead>
                                    <TableHead>Nama</TableHead>
                                    <TableHead className="w-24 text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {diagnoses.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={4}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            Tidak ada diagnosis ditemukan.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    diagnoses.data.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell className="font-mono text-xs font-medium">
                                                {item.code}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs">
                                                {item.root_code || '-'}
                                            </TableCell>
                                            <TableCell>{item.name}</TableCell>
                                            <TableCell>
                                                <div className="flex justify-end gap-1.5">
                                                    <Button
                                                        size="icon-xs"
                                                        variant="outline"
                                                        title="Ubah"
                                                        onClick={() => openEdit(item)}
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
                        <PaginationBar
                            currentPage={diagnoses.current_page}
                            lastPage={diagnoses.last_page}
                            total={diagnoses.total}
                            from={diagnoses.from}
                            to={diagnoses.to}
                            prevPageUrl={diagnoses.prev_page_url}
                            nextPageUrl={diagnoses.next_page_url}
                        />
                    </CardContent>
                </Card>
            </div>

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetContent side="right" className="flex flex-col sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>{editing ? 'Ubah Diagnosis' : 'Tambah Diagnosis'}</SheetTitle>
                        <SheetDescription>
                            {editing
                                ? 'Perbarui kode, kode root, dan nama diagnosis.'
                                : 'Tambahkan master diagnosis ICD-10 baru.'}
                        </SheetDescription>
                    </SheetHeader>
                    <Form
                        key={editing ? `edit-${editing.id}` : 'create'}
                        action={editing ? `/admin/diagnoses/${editing.id}` : '/admin/diagnoses'}
                        method={editing ? 'patch' : 'post'}
                        resetOnSuccess={!editing}
                        onSuccess={() => setSheetOpen(false)}
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
                                    <FormField label="Kode" htmlFor="code" error={errors.code}>
                                        <Input
                                            id="code"
                                            name="code"
                                            defaultValue={editing?.code ?? ''}
                                            placeholder="J06.9"
                                            required
                                        />
                                    </FormField>
                                    <FormField
                                        label="Kode Root"
                                        htmlFor="root_code"
                                        error={errors.root_code}
                                    >
                                        <Input
                                            id="root_code"
                                            name="root_code"
                                            defaultValue={editing?.root_code ?? ''}
                                            placeholder="J06"
                                        />
                                    </FormField>
                                    <FormField label="Nama" htmlFor="name" error={errors.name}>
                                        <Input
                                            id="name"
                                            name="name"
                                            defaultValue={editing?.name ?? ''}
                                            placeholder="Infeksi saluran napas atas akut"
                                            required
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
                                              : 'Simpan Diagnosis'}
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
