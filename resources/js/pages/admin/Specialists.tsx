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
import type { Paginated, Specialist } from '@/types';

interface SpecialistsIndexProps {
    specialists: Paginated<Specialist>;
    filters: { q?: string };
}

export default function AdminSpecialists({ specialists, filters }: SpecialistsIndexProps) {
    const [q, setQ] = useState(filters.q ?? '');
    const [sheetOpen, setSheetOpen] = useState(false);
    const [editing, setEditing] = useState<Specialist | null>(null);

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/admin/specialists', q ? { q } : {}, { preserveState: true, replace: true });
    }

    function openCreate() {
        setEditing(null);
        setSheetOpen(true);
    }

    function openEdit(item: Specialist) {
        setEditing(item);
        setSheetOpen(true);
    }

    function handleDelete(item: Specialist) {
        if (!window.confirm(`Hapus spesialisasi "${item.name}"?`)) return;
        router.delete(`/admin/specialists/${item.id}`, { preserveScroll: true });
    }

    return (
        <AppLayout
            title="Spesialis"
            breadcrumbs={[{ title: 'Admin' }, { title: 'Spesialis' }]}
        >
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Spesialis</h1>
                        <p className="text-sm text-muted-foreground">
                            Master spesialisasi dokter pada platform.
                        </p>
                    </div>
                    <Button type="button" onClick={openCreate}>
                        <Plus />
                        Tambah Spesialis
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <CardTitle className="text-base">Daftar Spesialis</CardTitle>
                            <form onSubmit={handleSearch} className="flex w-full max-w-sm gap-2">
                                <Input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Cari spesialisasi..."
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
                                    <TableHead className="w-28">Spesialis ID</TableHead>
                                    <TableHead>Nama</TableHead>
                                    <TableHead className="w-24 text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {specialists.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={3}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada spesialisasi.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    specialists.data.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell className="font-mono text-xs">
                                                {item.id}
                                            </TableCell>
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
                            currentPage={specialists.current_page}
                            lastPage={specialists.last_page}
                            total={specialists.total}
                            from={specialists.from}
                            to={specialists.to}
                            prevPageUrl={specialists.prev_page_url}
                            nextPageUrl={specialists.next_page_url}
                        />
                    </CardContent>
                </Card>
            </div>

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetContent side="right" className="flex flex-col sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>{editing ? 'Ubah Spesialis' : 'Tambah Spesialis'}</SheetTitle>
                        <SheetDescription>
                            {editing
                                ? 'Perbarui nama spesialisasi dokter.'
                                : 'Tambahkan master spesialisasi baru.'}
                        </SheetDescription>
                    </SheetHeader>
                    <Form
                        key={editing ? `edit-${editing.id}` : 'create'}
                        action={editing ? `/admin/specialists/${editing.id}` : '/admin/specialists'}
                        method={editing ? 'patch' : 'post'}
                        resetOnSuccess={!editing}
                        onSuccess={() => setSheetOpen(false)}
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
                                    <FormField
                                        label="Nama Spesialisasi"
                                        htmlFor="specialist_name"
                                        error={errors.name}
                                    >
                                        <Input
                                            id="specialist_name"
                                            name="name"
                                            defaultValue={editing?.name ?? ''}
                                            placeholder="Dokter Umum"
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
                                              : 'Simpan Spesialis'}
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
