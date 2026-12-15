import { Form, router } from '@inertiajs/react';

import { FormField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AppLayout } from '@/layouts/app/app-layout';
import type { SoapTemplate } from '@/types';

export default function SoapTemplatesIndex({ templates }: { templates: SoapTemplate[] }) {
    return (
        <AppLayout
            title="Template SOAP"
            breadcrumbs={[{ title: 'Beranda', href: '/dashboard' }, { title: 'Template SOAP' }]}
        >
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Template SOAP</h1>
                    <p className="text-sm text-muted-foreground">
                        Simpan template isian SOAP untuk mempercepat pemeriksaan.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Buat Template Baru</CardTitle>
                        <CardDescription>
                            Template dapat langsung dimuat saat mengisi rekam medis.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Form
                            action="/soap-templates"
                            method="post"
                            resetOnSuccess
                            className="space-y-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <FormField
                                        label="Nama Template"
                                        htmlFor="name"
                                        error={errors.name}
                                    >
                                        <Input
                                            id="name"
                                            name="name"
                                            required
                                            placeholder="ISPA Dewasa"
                                        />
                                    </FormField>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <FormField label="Subjective" htmlFor="subjective">
                                            <Textarea id="subjective" name="subjective" rows={2} />
                                        </FormField>
                                        <FormField label="Objective" htmlFor="objective">
                                            <Textarea id="objective" name="objective" rows={2} />
                                        </FormField>
                                        <FormField label="Assessment" htmlFor="assessment">
                                            <Textarea id="assessment" name="assessment" rows={2} />
                                        </FormField>
                                        <FormField label="Plan" htmlFor="plan">
                                            <Textarea id="plan" name="plan" rows={2} />
                                        </FormField>
                                    </div>

                                    <Button type="submit" disabled={processing}>
                                        {processing ? 'Menyimpan...' : 'Simpan Template'}
                                    </Button>
                                </>
                            )}
                        </Form>
                    </CardContent>
                </Card>

                <div className="grid gap-4 md:grid-cols-2">
                    {templates.map((tpl) => (
                        <Card key={tpl.id}>
                            <CardHeader className="flex flex-row items-center justify-between gap-2">
                                <CardTitle className="text-base">{tpl.name}</CardTitle>
                                <Button
                                    size="xs"
                                    variant="destructive"
                                    onClick={() => router.delete(`/soap-templates/${tpl.id}`)}
                                >
                                    Hapus
                                </Button>
                            </CardHeader>
                            <CardContent className="space-y-1 text-xs text-muted-foreground">
                                {tpl.subjective && (
                                    <p>
                                        <strong>S:</strong> {tpl.subjective}
                                    </p>
                                )}
                                {tpl.objective && (
                                    <p>
                                        <strong>O:</strong> {tpl.objective}
                                    </p>
                                )}
                                {tpl.assessment && (
                                    <p>
                                        <strong>A:</strong> {tpl.assessment}
                                    </p>
                                )}
                                {tpl.plan && (
                                    <p>
                                        <strong>P:</strong> {tpl.plan}
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}
