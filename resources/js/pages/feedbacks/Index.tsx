import { Form, router, usePage } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { PaginationBar } from '@/components/common/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AppLayout } from '@/layouts/app/app-layout';
import type { Announcement, Feedback, Paginated, SharedProps } from '@/types';

const categoryItems = [
    { value: 'Request Fitur', label: 'Request Fitur' },
    { value: 'Error Aplikasi', label: 'Error Aplikasi' },
    { value: 'Lainnya', label: 'Lainnya' },
];

export default function FeedbacksIndex({
    feedbacks,
    announcements,
}: {
    feedbacks: Paginated<Feedback>;
    announcements: Announcement[];
}) {
    const isAdmin = Boolean(usePage<SharedProps>().props.auth?.can?.accessAdmin);
    const [editingId, setEditingId] = useState<number | null>(null);

    function handleDelete(feedback: Feedback) {
        if (!window.confirm('Hapus masukan ini beserta balasannya?')) return;
        router.delete(`/feedbacks/${feedback.id}`, { preserveScroll: true });
    }

    return (
        <AppLayout title="Feedback" breadcrumbs={[{ title: 'Feedback' }]}>
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Feedback &amp; Pengumuman</h1>
                    <p className="text-sm text-muted-foreground">
                        Kirim laporan kendala atau permintaan fitur ke tim REMIO.
                    </p>
                </div>

                {announcements.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Pengumuman Terbaru</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {announcements.map((a) => (
                                <div key={a.id} className="rounded-lg border p-3 text-sm">
                                    <p className="font-medium">{a.title}</p>
                                    <p className="mt-1 text-xs text-muted-foreground">{a.body}</p>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Kirim Masukan</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Form action="/feedbacks" method="post" resetOnSuccess className="space-y-4">
                            {({ errors, processing }) => (
                                <>
                                    <FormField label="Kategori" htmlFor="category" error={errors.category}>
                                        <Select name="category" defaultValue="Request Fitur" items={categoryItems}>
                                            <SelectTrigger id="category" className="w-full">
                                                <SelectValue placeholder="Pilih kategori" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectGroup>
                                                    {categoryItems.map((item) => (
                                                        <SelectItem key={item.value} value={item.value}>
                                                            {item.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                    </FormField>

                                    <FormField label="Pesan" htmlFor="message" error={errors.message}>
                                        <Textarea id="message" name="message" rows={3} required />
                                    </FormField>

                                    <Button type="submit" disabled={processing}>
                                        {processing ? 'Mengirim...' : 'Kirim Masukan'}
                                    </Button>
                                </>
                            )}
                        </Form>
                    </CardContent>
                </Card>

                <div className="space-y-3">
                    {feedbacks.data.map((fb) => (
                        <Card
                            key={fb.id}
                            className={!isAdmin && fb.status === 'replied' ? 'border-primary' : undefined}
                        >
                            <CardHeader className="flex flex-row items-center justify-between">
                                <div>
                                    <CardTitle className="text-sm">{fb.category}</CardTitle>
                                    <p className="text-xs text-muted-foreground">
                                        {fb.user?.username ?? fb.user?.name} &middot;{' '}
                                        {new Date(fb.created_at).toLocaleString('id-ID')}
                                    </p>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Badge variant={fb.status === 'replied' ? 'default' : 'outline'}>
                                        {fb.status === 'replied' ? 'Sudah dibalas' : 'Menunggu balasan'}
                                    </Badge>
                                    <Button
                                        size="icon-xs"
                                        variant="outline"
                                        title="Ubah"
                                        onClick={() => setEditingId(editingId === fb.id ? null : fb.id)}
                                    >
                                        <Pencil />
                                    </Button>
                                    <Button
                                        size="icon-xs"
                                        variant="destructive"
                                        title="Hapus"
                                        onClick={() => handleDelete(fb)}
                                    >
                                        <Trash2 />
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-3 text-sm">
                                {editingId === fb.id ? (
                                    <Form
                                        action={`/feedbacks/${fb.id}`}
                                        method="patch"
                                        options={{ preserveScroll: true }}
                                        onSuccess={() => setEditingId(null)}
                                        className="space-y-2"
                                    >
                                        {({ errors, processing }) => (
                                            <>
                                                <input type="hidden" name="category" value={fb.category} />
                                                <FormField
                                                    label="Ubah Pesan"
                                                    htmlFor={`message_${fb.id}`}
                                                    error={errors.message}
                                                >
                                                    <Textarea
                                                        id={`message_${fb.id}`}
                                                        name="message"
                                                        rows={3}
                                                        defaultValue={fb.message}
                                                        required
                                                    />
                                                </FormField>
                                                <Button type="submit" size="sm" disabled={processing}>
                                                    Simpan
                                                </Button>
                                            </>
                                        )}
                                    </Form>
                                ) : (
                                    <p className="whitespace-pre-line">{fb.message}</p>
                                )}
                                {fb.replies?.map((r) => (
                                    <div key={r.id} className="rounded-md bg-muted p-2.5 text-xs">
                                        <p className="font-semibold">
                                            {r.is_admin ? 'Admin REMIO' : (r.user?.name ?? 'User')}
                                        </p>
                                        <p className="mt-0.5">{r.message}</p>
                                    </div>
                                ))}
                                <Form
                                    action={`/feedbacks/${fb.id}/replies`}
                                    method="post"
                                    resetOnSuccess
                                    className="space-y-2 border-t pt-3"
                                >
                                    {({ errors, processing }) => (
                                        <>
                                            <FormField
                                                label="Kirim Balasan"
                                                htmlFor={`reply_${fb.id}`}
                                                error={errors.message}
                                            >
                                                <Textarea
                                                    id={`reply_${fb.id}`}
                                                    name="message"
                                                    rows={2}
                                                    placeholder="Tulis balasan..."
                                                    required
                                                />
                                            </FormField>
                                            <Button type="submit" size="sm" disabled={processing}>
                                                {processing ? 'Mengirim...' : 'Kirim Balasan'}
                                            </Button>
                                        </>
                                    )}
                                </Form>
                            </CardContent>
                        </Card>
                    ))}
                    <PaginationBar
                        currentPage={feedbacks.current_page}
                        lastPage={feedbacks.last_page}
                        total={feedbacks.total}
                        from={feedbacks.from}
                        to={feedbacks.to}
                        prevPageUrl={feedbacks.prev_page_url}
                        nextPageUrl={feedbacks.next_page_url}
                    />
                </div>
            </div>
        </AppLayout>
    );
}
