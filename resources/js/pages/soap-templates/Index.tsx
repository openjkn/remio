import { Form, router } from '@inertiajs/react';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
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
import type { Paginated, SoapTemplate } from '@/types';

interface SoapTemplatesIndexProps {
    templates: Paginated<SoapTemplate>;
    filters: { q?: string };
}

type SheetMode = 'create' | 'edit' | 'view';

function sanitizeHtml(value: string | null | undefined): string {
    if (!value) return '';
    if (typeof window === 'undefined') return value;

    const doc = new DOMParser().parseFromString(value, 'text/html');
    doc.querySelectorAll('script,style,iframe,object,embed,link,meta').forEach((el) => el.remove());
    doc.querySelectorAll('*').forEach((el) => {
        Array.from(el.attributes).forEach((attr) => {
            if (/^on/i.test(attr.name) || /^\s*javascript:/i.test(attr.value)) {
                el.removeAttribute(attr.name);
            }
        });
    });

    return doc.body.innerHTML;
}

function RichText({ value }: { value: string | null | undefined }) {
    if (!value) {
        return <span className="text-muted-foreground">-</span>;
    }

    return (
        <div
            className="max-w-[280px] whitespace-normal break-words text-xs leading-relaxed [&_hr]:my-2 [&_li]:ml-4 [&_ol]:list-decimal [&_p]:mb-1 [&_ul]:list-disc"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(value) }}
        />
    );
}

export default function SoapTemplatesIndex({ templates, filters }: SoapTemplatesIndexProps) {
    const [q, setQ] = useState(filters.q ?? '');
    const [sheetOpen, setSheetOpen] = useState(false);
    const [sheetMode, setSheetMode] = useState<SheetMode>('create');
    const [active, setActive] = useState<SoapTemplate | null>(null);

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/soap-templates', q ? { q } : {}, { preserveState: true, replace: true });
    }

    function openCreate() {
        setActive(null);
        setSheetMode('create');
        setSheetOpen(true);
    }

    function openEdit(template: SoapTemplate) {
        setActive(template);
        setSheetMode('edit');
        setSheetOpen(true);
    }

    function openView(template: SoapTemplate) {
        setActive(template);
        setSheetMode('view');
        setSheetOpen(true);
    }

    function handleDelete(template: SoapTemplate) {
        if (!window.confirm(`Apakah Anda yakin akan menghapus Template SOAP "${template.name}"?`)) {
            return;
        }
        router.delete(`/soap-templates/${template.id}`, { preserveScroll: true });
    }

    const sheetTitle =
        sheetMode === 'create'
            ? 'Tambah Template SOAP'
            : sheetMode === 'edit'
              ? 'Ubah Template SOAP'
              : 'Detail Template SOAP';

    return (
        <AppLayout
            title="Template SOAP"
            breadcrumbs={[{ title: 'Template SOAP' }]}
        >
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Template SOAP</h1>
                        <p className="text-sm text-muted-foreground">
                            Simpan template isian SOAP untuk mempercepat pemeriksaan.
                        </p>
                    </div>
                    <Button type="button" onClick={openCreate}>
                        <Plus />
                        Tambah Template SOAP
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <CardTitle className="text-base">Daftar Template SOAP</CardTitle>
                            <form onSubmit={handleSearch} className="flex w-full max-w-sm gap-2">
                                <Input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Cari template SOAP..."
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
                                        <TableHead className="min-w-36">Nama Template</TableHead>
                                        <TableHead className="min-w-48">Subject</TableHead>
                                        <TableHead className="min-w-48">Object</TableHead>
                                        <TableHead className="min-w-48">Assesment</TableHead>
                                        <TableHead className="min-w-48">Plan</TableHead>
                                        <TableHead className="w-28 text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {templates.data.length === 0 ? (
                                        <TableRow>
                                            <TableCell
                                                colSpan={7}
                                                className="py-8 text-center text-muted-foreground"
                                            >
                                                Belum ada template SOAP.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        templates.data.map((template, index) => (
                                            <TableRow key={template.id} className="align-top">
                                                <TableCell className="text-xs text-muted-foreground">
                                                    {(templates.from ?? 1) + index}
                                                </TableCell>
                                                <TableCell className="whitespace-normal break-words text-xs font-medium">
                                                    {template.name}
                                                </TableCell>
                                                <TableCell className="align-top">
                                                    <RichText value={template.subjective} />
                                                </TableCell>
                                                <TableCell className="align-top">
                                                    <RichText value={template.objective} />
                                                </TableCell>
                                                <TableCell className="align-top">
                                                    <RichText value={template.assessment} />
                                                </TableCell>
                                                <TableCell className="align-top">
                                                    <RichText value={template.plan} />
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex justify-end gap-1.5">
                                                        <Button
                                                            type="button"
                                                            size="icon-xs"
                                                            variant="outline"
                                                            title="Lihat"
                                                            onClick={() => openView(template)}
                                                        >
                                                            <Eye />
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            size="icon-xs"
                                                            variant="outline"
                                                            title="Ubah"
                                                            onClick={() => openEdit(template)}
                                                        >
                                                            <Pencil />
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            size="icon-xs"
                                                            variant="destructive"
                                                            title="Hapus"
                                                            onClick={() => handleDelete(template)}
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
                            currentPage={templates.current_page}
                            lastPage={templates.last_page}
                            total={templates.total}
                            from={templates.from}
                            to={templates.to}
                            prevPageUrl={templates.prev_page_url}
                            nextPageUrl={templates.next_page_url}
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
                        <SheetTitle>{sheetTitle}</SheetTitle>
                        <SheetDescription>
                            {sheetMode === 'view'
                                ? 'Rincian isi template SOAP.'
                                : 'Template dapat langsung dimuat saat mengisi rekam medis.'}
                        </SheetDescription>
                    </SheetHeader>

                    {sheetMode === 'view' && active ? (
                        <div className="flex min-h-0 flex-1 flex-col">
                            <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
                                <div>
                                    <p className="text-xs font-medium text-muted-foreground">
                                        Nama Template
                                    </p>
                                    <p className="mt-1 text-sm font-medium">{active.name}</p>
                                </div>
                                {(
                                    [
                                        ['S (Subyektif)', active.subjective],
                                        ['O (Obyektif)', active.objective],
                                        ['A (Assesment)', active.assessment],
                                        ['P (Plan)', active.plan],
                                    ] as const
                                ).map(([label, value]) => (
                                    <div key={label}>
                                        <p className="mb-1 text-xs font-medium text-muted-foreground">
                                            {label}
                                        </p>
                                        <div className="rounded-lg border p-3">
                                            <RichText value={value} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <SheetFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setSheetOpen(false)}
                                >
                                    Tutup
                                </Button>
                            </SheetFooter>
                        </div>
                    ) : (
                        <Form
                            key={sheetMode === 'edit' && active ? `edit-${active.id}` : 'create'}
                            action={
                                sheetMode === 'edit' && active
                                    ? `/soap-templates/${active.id}`
                                    : '/soap-templates'
                            }
                            method={sheetMode === 'edit' && active ? 'patch' : 'post'}
                            resetOnSuccess={sheetMode === 'create'}
                            onSuccess={() => setSheetOpen(false)}
                            className="flex min-h-0 flex-1 flex-col"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
                                        <FormField
                                            label="Nama Template"
                                            htmlFor="template_name"
                                            error={errors.name}
                                        >
                                            <Input
                                                id="template_name"
                                                name="name"
                                                defaultValue={active?.name ?? ''}
                                                placeholder="ISPA Dewasa"
                                                required
                                            />
                                        </FormField>

                                        <FormField
                                            label="Subjective"
                                            htmlFor="template_subjective"
                                            error={errors.subjective}
                                        >
                                            <Textarea
                                                id="template_subjective"
                                                name="subjective"
                                                rows={4}
                                                defaultValue={active?.subjective ?? ''}
                                            />
                                        </FormField>

                                        <FormField
                                            label="Objective"
                                            htmlFor="template_objective"
                                            error={errors.objective}
                                        >
                                            <Textarea
                                                id="template_objective"
                                                name="objective"
                                                rows={4}
                                                defaultValue={active?.objective ?? ''}
                                            />
                                        </FormField>

                                        <FormField
                                            label="Assessment"
                                            htmlFor="template_assessment"
                                            error={errors.assessment}
                                        >
                                            <Textarea
                                                id="template_assessment"
                                                name="assessment"
                                                rows={4}
                                                defaultValue={active?.assessment ?? ''}
                                            />
                                        </FormField>

                                        <FormField
                                            label="Plan"
                                            htmlFor="template_plan"
                                            error={errors.plan}
                                        >
                                            <Textarea
                                                id="template_plan"
                                                name="plan"
                                                rows={4}
                                                defaultValue={active?.plan ?? ''}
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
                                                : sheetMode === 'edit'
                                                  ? 'Simpan Perubahan'
                                                  : 'Simpan Template'}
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
