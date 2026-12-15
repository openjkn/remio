import { Link, useForm } from '@inertiajs/react';

import { FormField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AppLayout } from '@/layouts/app/app-layout';
import type { MedicalRecord } from '@/types';

export default function MedicalRecordsEdit({ record }: { record: MedicalRecord }) {
    const primary = record.diagnoses?.find((d) => d.type === 'primary');

    const { data, setData, patch, processing } = useForm({
        patient_id: record.patient_id,
        blood_pressure: record.blood_pressure ?? '',
        heart_rate: record.heart_rate ?? ('' as string | number),
        respiratory_rate: record.respiratory_rate ?? ('' as string | number),
        temperature: record.temperature ?? ('' as string | number),
        weight_kg: record.weight_kg ?? ('' as string | number),
        height_cm: record.height_cm ?? ('' as string | number),
        chief_complaint: record.chief_complaint ?? '',
        anamnesis: record.anamnesis ?? '',
        physical_exam: record.physical_exam ?? '',
        assessment: record.assessment ?? '',
        plan: record.plan ?? '',
        drug_allergies: record.drug_allergies ?? '',
        specialty_type: record.specialty_type,
        specialty_data: (record.specialty_data ?? {}) as Record<string, string>,
        diagnosis_code: primary?.code ?? '',
        diagnosis_name: primary?.name ?? '',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        patch(`/medical-records/${record.id}`);
    }

    return (
        <AppLayout
            title="Ubah Rekam Medis"
            breadcrumbs={[
                { title: 'Beranda', href: '/dashboard' },
                { title: 'Rekam Medis', href: '/medical-records' },
                { title: `#${record.id}`, href: `/medical-records/${record.id}` },
                { title: 'Ubah' },
            ]}
        >
            <form onSubmit={handleSubmit} className="space-y-6">
                <Card className="max-w-4xl">
                    <CardHeader>
                        <CardTitle>Ubah Rekam Medis #{record.id}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-3">
                            <FormField label="Tensi (mmHg)" htmlFor="blood_pressure">
                                <Input
                                    id="blood_pressure"
                                    value={data.blood_pressure}
                                    onChange={(e) => setData('blood_pressure', e.target.value)}
                                />
                            </FormField>
                            <FormField label="Suhu (°C)" htmlFor="temperature">
                                <Input
                                    id="temperature"
                                    type="number"
                                    step="0.1"
                                    value={data.temperature}
                                    onChange={(e) =>
                                        setData(
                                            'temperature',
                                            e.target.value ? Number(e.target.value) : '',
                                        )
                                    }
                                />
                            </FormField>
                            <FormField label="Alergi Obat" htmlFor="drug_allergies">
                                <Input
                                    id="drug_allergies"
                                    value={data.drug_allergies}
                                    onChange={(e) => setData('drug_allergies', e.target.value)}
                                />
                            </FormField>
                        </div>

                        <FormField label="Keluhan Utama" htmlFor="chief_complaint">
                            <Input
                                id="chief_complaint"
                                value={data.chief_complaint}
                                onChange={(e) => setData('chief_complaint', e.target.value)}
                            />
                        </FormField>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <FormField label="Subjective" htmlFor="anamnesis">
                                <Textarea
                                    id="anamnesis"
                                    rows={3}
                                    value={data.anamnesis}
                                    onChange={(e) => setData('anamnesis', e.target.value)}
                                />
                            </FormField>
                            <FormField label="Objective" htmlFor="physical_exam">
                                <Textarea
                                    id="physical_exam"
                                    rows={3}
                                    value={data.physical_exam}
                                    onChange={(e) => setData('physical_exam', e.target.value)}
                                />
                            </FormField>
                            <FormField label="Assessment" htmlFor="assessment">
                                <Textarea
                                    id="assessment"
                                    rows={3}
                                    value={data.assessment}
                                    onChange={(e) => setData('assessment', e.target.value)}
                                />
                            </FormField>
                            <FormField label="Plan" htmlFor="plan">
                                <Textarea
                                    id="plan"
                                    rows={3}
                                    value={data.plan}
                                    onChange={(e) => setData('plan', e.target.value)}
                                />
                            </FormField>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <FormField label="Kode ICD-10" htmlFor="diagnosis_code">
                                <Input
                                    id="diagnosis_code"
                                    value={data.diagnosis_code}
                                    onChange={(e) => setData('diagnosis_code', e.target.value)}
                                />
                            </FormField>
                            <div className="sm:col-span-2">
                                <FormField label="Diagnosis Utama" htmlFor="diagnosis_name">
                                    <Input
                                        id="diagnosis_name"
                                        value={data.diagnosis_name}
                                        onChange={(e) => setData('diagnosis_name', e.target.value)}
                                    />
                                </FormField>
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <Button type="submit" disabled={processing}>
                                {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                            </Button>
                            <Button
                                variant="outline"
                                nativeButton={false}
                                render={<Link href={`/medical-records/${record.id}`} />}
                            >
                                Batal
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </form>
        </AppLayout>
    );
}
