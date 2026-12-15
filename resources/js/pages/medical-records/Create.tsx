import { Link, useForm } from '@inertiajs/react';
import { useMemo } from 'react';

import { FormField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { AppLayout } from '@/layouts/app/app-layout';
import type { Patient, SoapTemplate, Visit } from '@/types';

interface CreateMedicalRecordProps {
    visit: Visit | null;
    patient: Patient | null;
    patients: Patient[];
    templates: SoapTemplate[];
}

export default function MedicalRecordsCreate({
    visit,
    patient,
    patients,
    templates,
}: CreateMedicalRecordProps) {
    const { data, setData, post, processing, errors } = useForm({
        visit_id: visit?.id ?? (null as number | null),
        patient_id: patient?.id ?? visit?.patient_id ?? (patients[0]?.id ?? 0),
        blood_pressure: '',
        heart_rate: '' as string | number,
        respiratory_rate: '' as string | number,
        temperature: '' as string | number,
        weight_kg: '' as string | number,
        height_cm: '' as string | number,
        chief_complaint: '',
        anamnesis: '',
        physical_exam: '',
        supporting_results: '',
        assessment: '',
        plan: '',
        procedure_notes: '',
        follow_up_advice: '',
        drug_allergies: patient?.allergies ?? '',
        specialty_type: 'general',
        specialty_data: {} as Record<string, string>,
        diagnosis_code: '',
        diagnosis_name: '',
        next_visit_status: 'pharmacy',
    });

    const templateItems = [
        { value: '', label: '-- Muat Template SOAP --' },
        ...templates.map((t) => ({ value: String(t.id), label: t.name })),
    ];
    const patientItems = [
        { value: '0', label: '-- Pilih Pasien --' },
        ...patients.map((p) => ({ value: String(p.id), label: `${p.mr} - ${p.name}` })),
    ];
    const nextStatusItems = [
        { value: 'examining', label: 'Tetap di Pemeriksaan' },
        { value: 'pharmacy', label: 'Kirim ke Farmasi (Antri Obat)' },
        { value: 'billing', label: 'Langsung ke Kasir (Antri Bayar)' },
    ];

    const bmiPreview = useMemo(() => {
        const w = Number(data.weight_kg);
        const h = Number(data.height_cm);
        if (!w || !h || w <= 0 || h <= 0) {
            return '-';
        }
        return (w / ((h / 100) * (h / 100))).toFixed(2);
    }, [data.weight_kg, data.height_cm]);

    function applyTemplate(templateId: string) {
        const tpl = templates.find((t) => String(t.id) === templateId);
        if (!tpl) {
            return;
        }
        setData((prev) => ({
            ...prev,
            anamnesis: tpl.subjective ?? prev.anamnesis,
            physical_exam: tpl.objective ?? prev.physical_exam,
            assessment: tpl.assessment ?? prev.assessment,
            plan: tpl.plan ?? prev.plan,
        }));
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        post('/medical-records');
    }

    return (
        <AppLayout
            title="Buat Rekam Medis"
            breadcrumbs={[
                { title: 'Beranda', href: '/dashboard' },
                { title: 'Rekam Medis', href: '/medical-records' },
                { title: 'Pemeriksaan SOAP' },
            ]}
        >
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Pemeriksaan SOAP</h1>
                        <p className="text-sm text-muted-foreground">
                            Catat tanda vital, pemeriksaan SOAP, dan diagnosis pasien.
                        </p>
                    </div>
                    {templates.length > 0 && (
                        <div className="w-64">
                            <Select
                                items={templateItems}
                                value=""
                                onValueChange={(val) => {
                                    if (val) applyTemplate(val);
                                }}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="-- Muat Template SOAP --" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        {templateItems.map((item) => (
                                            <SelectItem key={item.value} value={item.value}>
                                                {item.label}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Pasien &amp; Tanda Vital</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <FormField label="Pasien" htmlFor="patient_id" error={errors.patient_id}>
                                <Select
                                    items={patientItems}
                                    value={String(data.patient_id)}
                                    onValueChange={(val) => setData('patient_id', Number(val ?? 0))}
                                    disabled={Boolean(visit)}
                                    required
                                >
                                    <SelectTrigger id="patient_id" className="w-full">
                                        <SelectValue placeholder="-- Pilih Pasien --" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectGroup>
                                            {patientItems.map((item) => (
                                                <SelectItem key={item.value} value={item.value}>
                                                    {item.label}
                                                </SelectItem>
                                            ))}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </FormField>

                            <FormField
                                label="Alergi Obat"
                                htmlFor="drug_allergies"
                                error={errors.drug_allergies}
                            >
                                <Input
                                    id="drug_allergies"
                                    value={data.drug_allergies}
                                    onChange={(e) => setData('drug_allergies', e.target.value)}
                                    placeholder="Contoh: Penisilin"
                                />
                            </FormField>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-7">
                            <FormField label="Tensi (mmHg)" htmlFor="blood_pressure">
                                <Input
                                    id="blood_pressure"
                                    value={data.blood_pressure}
                                    onChange={(e) => setData('blood_pressure', e.target.value)}
                                    placeholder="120/80"
                                />
                            </FormField>
                            <FormField label="Nadi (/mnt)" htmlFor="heart_rate">
                                <Input
                                    id="heart_rate"
                                    type="number"
                                    value={data.heart_rate}
                                    onChange={(e) =>
                                        setData(
                                            'heart_rate',
                                            e.target.value ? Number(e.target.value) : '',
                                        )
                                    }
                                />
                            </FormField>
                            <FormField label="Respirasi (/mnt)" htmlFor="respiratory_rate">
                                <Input
                                    id="respiratory_rate"
                                    type="number"
                                    step="0.1"
                                    value={data.respiratory_rate}
                                    onChange={(e) =>
                                        setData(
                                            'respiratory_rate',
                                            e.target.value ? Number(e.target.value) : '',
                                        )
                                    }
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
                            <FormField label="Berat (kg)" htmlFor="weight_kg">
                                <Input
                                    id="weight_kg"
                                    type="number"
                                    step="0.1"
                                    value={data.weight_kg}
                                    onChange={(e) =>
                                        setData(
                                            'weight_kg',
                                            e.target.value ? Number(e.target.value) : '',
                                        )
                                    }
                                />
                            </FormField>
                            <FormField label="Tinggi (cm)" htmlFor="height_cm">
                                <Input
                                    id="height_cm"
                                    type="number"
                                    value={data.height_cm}
                                    onChange={(e) =>
                                        setData(
                                            'height_cm',
                                            e.target.value ? Number(e.target.value) : '',
                                        )
                                    }
                                />
                            </FormField>
                            <FormField label="BMI" htmlFor="bmi_preview">
                                <Input id="bmi_preview" value={bmiPreview} readOnly className="bg-muted" />
                            </FormField>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Catatan SOAP &amp; Poli</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Tabs
                            value={data.specialty_type}
                            onValueChange={(v) => setData('specialty_type', v)}
                        >
                            <TabsList>
                                <TabsTrigger value="general">Umum</TabsTrigger>
                                <TabsTrigger value="obgyn">SPOG</TabsTrigger>
                                <TabsTrigger value="pediatric">Anak</TabsTrigger>
                                <TabsTrigger value="dental">Gigi</TabsTrigger>
                            </TabsList>

                            <TabsContent value="obgyn" className="pt-4">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <FormField label="HPHT" htmlFor="hpth">
                                        <Input
                                            id="hpth"
                                            type="date"
                                            value={data.specialty_data.hpth ?? ''}
                                            onChange={(e) =>
                                                setData('specialty_data', {
                                                    ...data.specialty_data,
                                                    hpth: e.target.value,
                                                })
                                            }
                                        />
                                    </FormField>
                                    <FormField label="Catatan Kehamilan" htmlFor="obgyn_notes">
                                        <Input
                                            id="obgyn_notes"
                                            value={data.specialty_data.obgyn_notes ?? ''}
                                            onChange={(e) =>
                                                setData('specialty_data', {
                                                    ...data.specialty_data,
                                                    obgyn_notes: e.target.value,
                                                })
                                            }
                                        />
                                    </FormField>
                                </div>
                            </TabsContent>

                            <TabsContent value="dental" className="pt-4">
                                <div className="grid gap-4 sm:grid-cols-3">
                                    <FormField label="Oklusi" htmlFor="oklusi">
                                        <Input
                                            id="oklusi"
                                            value={data.specialty_data.oklusi ?? ''}
                                            onChange={(e) =>
                                                setData('specialty_data', {
                                                    ...data.specialty_data,
                                                    oklusi: e.target.value,
                                                })
                                            }
                                        />
                                    </FormField>
                                    <FormField label="Palatum" htmlFor="palatum">
                                        <Input
                                            id="palatum"
                                            value={data.specialty_data.palatum ?? ''}
                                            onChange={(e) =>
                                                setData('specialty_data', {
                                                    ...data.specialty_data,
                                                    palatum: e.target.value,
                                                })
                                            }
                                        />
                                    </FormField>
                                    <FormField label="Gigi Anomali / Lainnya" htmlFor="dental_notes">
                                        <Input
                                            id="dental_notes"
                                            value={data.specialty_data.dental_notes ?? ''}
                                            onChange={(e) =>
                                                setData('specialty_data', {
                                                    ...data.specialty_data,
                                                    dental_notes: e.target.value,
                                                })
                                            }
                                        />
                                    </FormField>
                                </div>
                            </TabsContent>

                            <TabsContent value="general" />
                            <TabsContent value="pediatric" />
                        </Tabs>

                        <FormField label="Keluhan Utama" htmlFor="chief_complaint">
                            <Input
                                id="chief_complaint"
                                value={data.chief_complaint}
                                onChange={(e) => setData('chief_complaint', e.target.value)}
                            />
                        </FormField>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <FormField label="Subjective (Anamnesis)" htmlFor="anamnesis">
                                <Textarea
                                    id="anamnesis"
                                    rows={3}
                                    value={data.anamnesis}
                                    onChange={(e) => setData('anamnesis', e.target.value)}
                                />
                            </FormField>

                            <FormField label="Objective (Pemeriksaan Fisik)" htmlFor="physical_exam">
                                <Textarea
                                    id="physical_exam"
                                    rows={3}
                                    value={data.physical_exam}
                                    onChange={(e) => setData('physical_exam', e.target.value)}
                                />
                            </FormField>

                            <FormField label="Assessment (Penilaian)" htmlFor="assessment">
                                <Textarea
                                    id="assessment"
                                    rows={3}
                                    value={data.assessment}
                                    onChange={(e) => setData('assessment', e.target.value)}
                                />
                            </FormField>

                            <FormField label="Plan (Rencana Terapi)" htmlFor="plan">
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
                                    placeholder="J06.9"
                                />
                            </FormField>

                            <div className="sm:col-span-2">
                                <FormField label="Diagnosis Utama" htmlFor="diagnosis_name">
                                    <Input
                                        id="diagnosis_name"
                                        value={data.diagnosis_name}
                                        onChange={(e) => setData('diagnosis_name', e.target.value)}
                                        placeholder="Infeksi saluran pernapasan akut"
                                    />
                                </FormField>
                            </div>
                        </div>

                        {visit && (
                            <FormField label="Tahap Antrian Berikutnya" htmlFor="next_visit_status">
                                <Select
                                    items={nextStatusItems}
                                    value={data.next_visit_status}
                                    onValueChange={(val) =>
                                        setData('next_visit_status', val ?? 'pharmacy')
                                    }
                                >
                                    <SelectTrigger id="next_visit_status" className="w-full">
                                        <SelectValue placeholder="Pilih tahap" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectGroup>
                                            {nextStatusItems.map((item) => (
                                                <SelectItem key={item.value} value={item.value}>
                                                    {item.label}
                                                </SelectItem>
                                            ))}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </FormField>
                        )}
                    </CardContent>
                </Card>

                <div className="flex gap-2">
                    <Button type="submit" disabled={processing}>
                        {processing ? 'Menyimpan...' : 'Simpan Rekam Medis'}
                    </Button>
                    <Button
                        variant="outline"
                        nativeButton={false}
                        render={<Link href="/medical-records" />}
                    >
                        Batal
                    </Button>
                </div>
            </form>
        </AppLayout>
    );
}
