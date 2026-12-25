import { Form, router } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { PaginationBar } from '@/components/common/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { AppLayout } from '@/layouts/app/app-layout';
import type { Announcement, Paginated } from '@/types';

export default function AdminAnnouncements({ announcements }: { announcements: Paginated<Announcement> }) {
    const [sheetOpen, setSheetOpen] = useState(false);
    const [editing, setEditing] = useState<Announcement | null>(null);

    function openSheet(item: Announcement | null) {
        setEditing(item);
        setSheetOpen(true);
    }

    function handleDelete(item: Announcement) {
        if (!window.confirm(`Hapus berita "${item.title}"?`)) return;
        router.delete(`/admin/announcements/${item.id}`, { preserveScroll: true });
    }

    return (
        <AppLayout title="Berita" breadcrumbs={[{ title: 'Admin' }, { title: 'Berita' }]}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Berita</h1>
                        <p className="text-sm text-muted-foreground">
                            Berita aktif tampil di halaman masuk dan halaman Feedback.
                        </p>
                    </div>
                    <Button type="button" onClick={() => openSheet(null)}>
                        <Plus />
                        Berita Baru
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Daftar Berita</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Judul</TableHead>
                                    <TableHead>Isi</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {announcements.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                                            Belum ada berita.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    announcements.data.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell className="font-medium">{item.title}</TableCell>
                                            <TableCell className="max-w-md truncate">{item.body}</TableCell>
                                            <TableCell>
                                                <Badge variant={item.is_active ? 'default' : 'outline'}>
                                                    {item.is_active ? 'AKTIF' : 'TIDAK AKTIF'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex justify-end gap-1.5">
                                                    <Button
                                                        size="icon-xs"
                                                        variant="outline"
                                                        title="Ubah"
                                                        onClick={() => openSheet(item)}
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
                            currentPage={announcements.current_page}
                            lastPage={announcements.last_page}
                            total={announcements.total}
                            from={announcements.from}
                            to={announcements.to}
                            prevPageUrl={announcements.prev_page_url}
                            nextPageUrl={announcements.next_page_url}
                        />
                    </CardContent>
                </Card>
            </div>

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetContent side="right" className="flex w-full flex-col sm:max-w-lg">
                    <SheetHeader>
                        <SheetTitle>{editing ? 'Ubah Berita' : 'Berita Baru'}</SheetTitle>
                        <SheetDescription>Tulis judul, isi, dan status tayang berita.</SheetDescription>
                    </SheetHeader>
                    <Form
                        key={editing?.id ?? 'create'}
                        action={editing ? `/admin/announcements/${editing.id}` : '/admin/announcements'}
                        method={editing ? 'patch' : 'post'}
                        transform={(data) => ({ ...data, is_active: data.is_active === '1' })}
                        resetOnSuccess={!editing}
                        onSuccess={() => setSheetOpen(false)}
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
                                    <FormField label="Judul" htmlFor="title" error={errors.title}>
                                        <Input id="title" name="title" defaultValue={editing?.title} required />
                                    </FormField>
                                    <FormField label="Isi" htmlFor="body" error={errors.body}>
                                        <Textarea
                                            id="body"
                                            name="body"
                                            rows={6}
                                            defaultValue={editing?.body}
                                            required
                                        />
                                    </FormField>
                                    <FormField label="Status" htmlFor="is_active" error={errors.is_active}>
                                        <NativeSelect
                                            id="is_active"
                                            name="is_active"
                                            className="w-full"
                                            defaultValue={editing && !editing.is_active ? '0' : '1'}
                                        >
                                            <NativeSelectOption value="1">AKTIF</NativeSelectOption>
                                            <NativeSelectOption value="0">TIDAK AKTIF</NativeSelectOption>
                                        </NativeSelect>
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
                </SheetContent>
            </Sheet>
        </AppLayout>
    );
}
