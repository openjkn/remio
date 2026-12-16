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
import type { DrugCategory, Paginated } from '@/types';

interface DrugCategoriesIndexProps {
    categories: Paginated<DrugCategory>;
    filters: { q?: string };
}

export default function AdminDrugCategories({ categories, filters }: DrugCategoriesIndexProps) {
    const [q, setQ] = useState(filters.q ?? '');
    const [sheetOpen, setSheetOpen] = useState(false);
    const [editing, setEditing] = useState<DrugCategory | null>(null);

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get(
            '/admin/drug-categories',
            q ? { q } : {},
            { preserveState: true, replace: true },
        );
    }

    function openCreate() {
        setEditing(null);
        setSheetOpen(true);
    }

    function openEdit(item: DrugCategory) {
        setEditing(item);
        setSheetOpen(true);
    }

    function handleDelete(item: DrugCategory) {
        if (!window.confirm(`Hapus golongan obat "${item.name}"?`)) return;
        router.delete(`/admin/drug-categories/${item.id}`, { preserveScroll: true });
    }

    return (
        <AppLayout
            title="Golongan Obat"
            breadcrumbs={[{ title: 'Admin' }, { title: 'Golongan Obat' }]}
        >
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Golongan Obat</h1>
                        <p className="text-sm text-muted-foreground">
                            Master kategori atau golongan obat untuk data farmasi.
                        </p>
                    </div>
                    <Button type="button" onClick={openCreate}>
                        <Plus />
                        Tambah
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <CardTitle className="text-base">Daftar Golongan Obat</CardTitle>
                            <form onSubmit={handleSearch} className="flex w-full max-w-sm gap-2">
                                <Input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Cari golongan obat..."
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
                                    <TableHead>Nama</TableHead>
                                    <TableHead className="w-24 text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {categories.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={2}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada golongan obat.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    categories.data.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell className="font-medium">{item.name}</TableCell>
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
                            currentPage={categories.current_page}
                            lastPage={categories.last_page}
                            total={categories.total}
                            from={categories.from}
                            to={categories.to}
                            prevPageUrl={categories.prev_page_url}
                            nextPageUrl={categories.next_page_url}
                        />
                    </CardContent>
                </Card>
            </div>

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetContent side="right" className="flex flex-col sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>{editing ? 'Ubah Golongan Obat' : 'Tambah Golongan Obat'}</SheetTitle>
                        <SheetDescription>
                            {editing
                                ? 'Perbarui nama golongan obat.'
                                : 'Tambahkan master golongan obat baru.'}
                        </SheetDescription>
                    </SheetHeader>
                    <Form
                        key={editing ? `edit-${editing.id}` : 'create'}
                        action={
                            editing ? `/admin/drug-categories/${editing.id}` : '/admin/drug-categories'
                        }
                        method={editing ? 'patch' : 'post'}
                        resetOnSuccess={!editing}
                        onSuccess={() => setSheetOpen(false)}
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
                                    <FormField
                                        label="Nama Golongan Obat"
                                        htmlFor="category_name"
                                        error={errors.name}
                                    >
                                        <Input
                                            id="category_name"
                                            name="name"
                                            defaultValue={editing?.name ?? ''}
                                            placeholder="Analgesik"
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
                                              : 'Simpan'}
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
