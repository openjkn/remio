import { Form } from '@inertiajs/react';

import { FormField } from '@/components/common/form-field';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AppLayout } from '@/layouts/app/app-layout';
import type { Announcement, Feedback } from '@/types';

const categoryItems = [
    { value: 'Request Fitur', label: 'Request Fitur' },
    { value: 'Error Aplikasi', label: 'Error Aplikasi' },
    { value: 'Lainnya', label: 'Lainnya' },
];

export default function FeedbacksIndex({
    feedbacks,
    announcements,
}: {
    feedbacks: Feedback[];
    announcements: Announcement[];
}) {
    return (
        <AppLayout
            title="Feedback"
            breadcrumbs={[{ title: 'Feedback' }]}
        >
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Feedback &amp; Pengumuman
                    </h1>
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
                        <Form
                            action="/feedbacks"
                            method="post"
                            resetOnSuccess
                            className="space-y-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <FormField label="Kategori" htmlFor="category" error={errors.category}>
                                        <Select
                                            name="category"
                                            defaultValue="Request Fitur"
                                            items={categoryItems}
                                        >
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
                    {feedbacks.map((fb) => (
                        <Card key={fb.id}>
                            <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle className="text-sm">{fb.category}</CardTitle>
                                <Badge variant="outline">{fb.status}</Badge>
                            </CardHeader>
                            <CardContent className="space-y-3 text-sm">
                                <p>{fb.message}</p>
                                {fb.replies?.map((r) => (
                                    <div key={r.id} className="rounded-md bg-muted p-2.5 text-xs">
                                        <p className="font-semibold">
                                            {r.is_admin ? 'Admin REMIO' : r.user?.name ?? 'User'}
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
                </div>
            </div>
        </AppLayout>
    );
}
