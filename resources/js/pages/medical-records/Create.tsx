import { Form, Link, useForm } from '@inertiajs/react';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { CalendarPlus, Eye, History, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
} from '@/components/ui/combobox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { AppLayout } from '@/layouts/app/app-layout';
import type { MedicalRecord, Medication, Patient, Procedure, SoapTemplate, Visit } from '@/types';

interface DiagnosisOption {
    id: number;
    code: string;
    name: string;
}

interface CreateMedicalRecordProps {
    visit: Visit | null;
    patient: Patient | null;
    patients: Patient[];
    templates: SoapTemplate[];
    patientHistory: MedicalRecord[];
    medications: Medication[];
    procedures: Procedure[];
    diagnoses: DiagnosisOption[];
}

interface PrescriptionRow {
    id: string;
    name: string;
    qty: string;
    signa: string;
}

interface CompoundRow {
    id: string;
    items: { name: string; qty: string }[];
    m_f_pulv: string;
    signa: string;
}

function getAge(birthDate: string | null | undefined): string {
    if (!birthDate) return '-';
    const birth = new Date(birthDate);
    if (Number.isNaN(birth.getTime())) return '-';
    const age = Math.floor((Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    return age >= 0 ? `${age} Tahun` : '-';
}

export default function MedicalRecordsCreate({
    visit,
    patient,
    patients,
    templates,
    patientHistory = [],
    medications = [],
    procedures = [],
    diagnoses = [],
}: CreateMedicalRecordProps) {
    const { data, setData, post, processing, errors, transform } = useForm({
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
        assessment: '',
        plan: '',
        drug_allergies: patient?.allergies ?? '',
        diagnosis_code: '',
        diagnosis_name: '',
        diagnosis2_code: '',
        diagnosis2_name: '',
        procedure_id: '',
        next_visit_status: 'pharmacy',
        save_as_template: false,
        template_name: '',
    });

    const [activeTab, setActiveTab] = useState<'pengecekan' | 'pemeriksaan' | 'lanjut' | 'obat' | 'racik'>('pengecekan');
    const [showAdvanced, setShowAdvanced] = useState(true);
    const [useNormalVitals, setUseNormalVitals] = useState(false);

    const [detailSheetOpen, setDetailSheetOpen] = useState(false);
    const [reminderSheetOpen, setReminderSheetOpen] = useState(false);
    const [historyDialogOpen, setHistoryDialogOpen] = useState(false);

    const [prescriptions, setPrescriptions] = useState<PrescriptionRow[]>([]);
    const [compounds, setCompounds] = useState<CompoundRow[]>([]);
    const [selectedDiag1, setSelectedDiag1] = useState<DiagnosisOption | null>(null);
    const [selectedDiag2, setSelectedDiag2] = useState<DiagnosisOption | null>(null);

    const activePatient = useMemo(
        () => patient ?? patients.find((p) => p.id === data.patient_id) ?? null,
        [patient, patients, data.patient_id],
    );

    const bmiPreview = useMemo(() => {
        const w = Number(data.weight_kg);
        const h = Number(data.height_cm);
        if (!w || !h || w <= 0 || h <= 0) {
            return '-';
        }
        return (w / ((h / 100) * (h / 100))).toFixed(2);
    }, [data.weight_kg, data.height_cm]);

    function handleToggleNormalVitals(checked: boolean) {
        setUseNormalVitals(checked);
        if (checked) {
            setData((prev) => ({
                ...prev,
                blood_pressure: '120/80',
                heart_rate: 80,
                respiratory_rate: 20,
                temperature: 36,
            }));
        }
    }

    const templateItems = [
        { value: '', label: 'Pilih' },
        ...templates.map((t) => ({ value: String(t.id), label: t.name })),
    ];
    const patientItems = [
        { value: '0', label: '-- Pilih Pasien --' },
        ...patients.map((p) => ({ value: String(p.id), label: `${p.mr} - ${p.name}` })),
    ];
    const procedureItems = [
        { value: '', label: 'Pilih Tindakan' },
        ...procedures.map((p) => ({ value: String(p.id), label: p.name })),
    ];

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

    function addPrescriptionRow(defaultName = '') {
        setPrescriptions((prev) => [
            ...prev,
            { id: `${Date.now()}-${prev.length}`, name: defaultName, qty: '1', signa: '3x1' },
        ]);
    }

    function addCompoundRow() {
        setCompounds((prev) => [
            ...prev,
            {
                id: `${Date.now()}-${prev.length}`,
                items: [{ name: medications[0]?.brand_name ?? '', qty: '1' }],
                m_f_pulv: 'No. X',
                signa: '3x1',
            },
        ]);
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        transform((form) => {
            const diagnoses: { code: string; name: string; type: string }[] = [];
            if (form.diagnosis_name.trim()) {
                diagnoses.push({
                    code: form.diagnosis_code.trim(),
                    name: form.diagnosis_name.trim(),
                    type: 'primary',
                });
            }
            if (form.diagnosis2_name.trim()) {
                diagnoses.push({
                    code: form.diagnosis2_code.trim(),
                    name: form.diagnosis2_name.trim(),
                    type: 'differential',
                });
            }
            const selectedProc = procedures.find((p) => String(p.id) === form.procedure_id);
            return {
                ...form,
                procedure_notes: selectedProc ? selectedProc.name : '',
                diagnoses,
            };
        });
        post('/medical-records');
    }

    return (
        <AppLayout
            title="Pemeriksaan Rekam Medis"
            breadcrumbs={[
                { title: 'Beranda', href: '/dashboard' },
                { title: 'Rekam Medis', href: '/medical-records' },
                { title: 'Pemeriksaan' },
            ]}
        >
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Pemeriksaan Rekam Medis</h1>
                    <p className="text-sm text-muted-foreground">
                        Catat tanda vital, keluhan utama, pemeriksaan SOAP, dan diagnosis pasien.
                    </p>
                </div>

                {/* Card 1: Informasi Pasien & Histori Pemeriksaan (Layout Legacy _form.php) */}
                <Card>
                    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                        <div>
                            <CardTitle className="text-base">Informasi Pasien</CardTitle>
                            <CardDescription>Identitas pasien dan akses riwayat pemeriksaan.</CardDescription>
                        </div>
                        {activePatient && (
                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setDetailSheetOpen(true)}
                                >
                                    <Eye className="mr-1.5 size-4" />
                                    Detail Pasien
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setHistoryDialogOpen(true)}
                                >
                                    <History className="mr-1.5 size-4" />
                                    Riwayat RM
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setReminderSheetOpen(true)}
                                >
                                    <CalendarPlus className="mr-1.5 size-4" />
                                    Kunjungan Selanjutnya
                                </Button>
                            </div>
                        )}
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {!visit && (
                            <FormField label="Pilih Pasien" htmlFor="patient_id" error={errors.patient_id}>
                                <Select
                                    items={patientItems}
                                    value={String(data.patient_id)}
                                    onValueChange={(val) => setData('patient_id', Number(val ?? 0))}
                                    required
                                >
                                    <SelectTrigger id="patient_id" className="w-full max-w-md">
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
                        )}

                        {activePatient && (
                            <div className="max-w-xl overflow-hidden rounded-lg border">
                                <Table>
                                    <TableBody>
                                        <TableRow>
                                            <TableHead className="w-44 bg-muted/40">No. Rekam Medis</TableHead>
                                            <TableCell className="font-mono font-medium">
                                                {activePatient.mr}
                                            </TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableHead className="bg-muted/40">Nama</TableHead>
                                            <TableCell className="font-medium">{activePatient.name}</TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableHead className="bg-muted/40">Alamat</TableHead>
                                            <TableCell>{activePatient.address ?? '-'}</TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableHead className="bg-muted/40">Jenis Kelamin</TableHead>
                                            <TableCell>{activePatient.gender ?? '-'}</TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableHead className="bg-muted/40">Umur</TableHead>
                                            <TableCell>{getAge(activePatient.birth_date)}</TableCell>
                                        </TableRow>
                                    </TableBody>
                                </Table>
                            </div>
                        )}

                        <div className="space-y-2">
                            <p className="text-sm font-medium">Histori Pemeriksaan :</p>
                            {patientHistory.length === 0 ? (
                                <p className="text-xs text-muted-foreground">Belum ada histori pemeriksaan sebelumnya.</p>
                            ) : (
                                <div className="flex flex-wrap gap-1.5">
                                    {patientHistory.map((item) => {
                                        const dt = new Date(item.created_at);
                                        const label = Number.isNaN(dt.getTime())
                                            ? item.created_at.slice(0, 10)
                                            : format(dt, 'dd MMMM yyyy', { locale: idLocale });
                                        return (
                                            <Button
                                                key={item.id}
                                                size="xs"
                                                variant="outline"
                                                nativeButton={false}
                                                render={<Link href={`/medical-records/${item.id}`} />}
                                            >
                                                {label}
                                            </Button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Card 2: Detail Alergi */}
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-base">Detail Alergi</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">
                            {data.drug_allergies || activePatient?.allergies || 'Belum ada catatan alergi obat.'}
                        </p>
                    </CardContent>
                </Card>

                {/* Card 3: Rekam Medis (Tabs sesuai Legacy _formTabUmum.php) */}
                <form onSubmit={handleSubmit}>
                    <Card>
                        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                            <CardTitle className="text-base">Rekam Medis</CardTitle>
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id="adv_toggle"
                                    checked={showAdvanced}
                                    onCheckedChange={(checked) => {
                                        const next = Boolean(checked);
                                        setShowAdvanced(next);
                                        if (!next && (activeTab === 'lanjut' || activeTab === 'obat' || activeTab === 'racik')) {
                                            setActiveTab('pemeriksaan');
                                        }
                                    }}
                                />
                                <Label htmlFor="adv_toggle" className="cursor-pointer text-sm">
                                    ICD-10 dan farmasi
                                </Label>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <Tabs
                                value={activeTab}
                                onValueChange={(v) =>
                                    setActiveTab(v as 'pengecekan' | 'pemeriksaan' | 'lanjut' | 'obat' | 'racik')
                                }
                            >
                                <TabsList>
                                    <TabsTrigger value="pengecekan">Pengecekan</TabsTrigger>
                                    <TabsTrigger value="pemeriksaan">Pemeriksaan</TabsTrigger>
                                    {showAdvanced && (
                                        <>
                                            <TabsTrigger value="lanjut">Pemeriksaan Lanjut</TabsTrigger>
                                            <TabsTrigger value="obat">Obat</TabsTrigger>
                                            <TabsTrigger value="racik">Obat Racik</TabsTrigger>
                                        </>
                                    )}
                                </TabsList>

                                <TabsContent value="pengecekan" className="space-y-4 pt-4">
                                    <div className="flex items-center gap-2">
                                        <Checkbox
                                            id="use_normal_vitals"
                                            checked={useNormalVitals}
                                            onCheckedChange={(checked) =>
                                                handleToggleNormalVitals(Boolean(checked))
                                            }
                                        />
                                        <Label htmlFor="use_normal_vitals" className="cursor-pointer text-sm">
                                            Nilai Normal (TD 120/80, Nadi 80, RR 20, Suhu 36°C)
                                        </Label>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                        <FormField label="Tekanan Darah" htmlFor="blood_pressure">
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
                                        <FormField label="Respirasi Rate" htmlFor="respiratory_rate">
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
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-3">
                                        <FormField label="Berat Badan (kg)" htmlFor="weight_kg">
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
                                        <FormField label="Tinggi Badan (cm)" htmlFor="height_cm">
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
                                            <Input
                                                id="bmi_preview"
                                                value={bmiPreview}
                                                readOnly
                                                className="bg-muted"
                                            />
                                        </FormField>
                                    </div>

                                    <FormField
                                        label="Daftar Alergi Obat (jika ada)"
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

                                    <FormField
                                        label="Keluhan Utama"
                                        htmlFor="chief_complaint"
                                        error={errors.chief_complaint}
                                    >
                                        <Textarea
                                            id="chief_complaint"
                                            rows={3}
                                            value={data.chief_complaint}
                                            onChange={(e) => setData('chief_complaint', e.target.value)}
                                        />
                                    </FormField>

                                    <div className="flex justify-end">
                                        <Button
                                            type="button"
                                            onClick={() => setActiveTab('pemeriksaan')}
                                        >
                                            Lanjut ke Pemeriksaan
                                        </Button>
                                    </div>
                                </TabsContent>

                                <TabsContent value="pemeriksaan" className="space-y-4 pt-4">
                                    <FormField label="Load Template" htmlFor="load_template">
                                        <Select
                                            items={templateItems}
                                            value=""
                                            onValueChange={(val) => {
                                                if (val) applyTemplate(val);
                                            }}
                                        >
                                            <SelectTrigger id="load_template" className="w-full max-w-sm">
                                                <SelectValue placeholder="Pilih" />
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
                                    </FormField>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <FormField label="S (Subyektif)" htmlFor="anamnesis">
                                            <Textarea
                                                id="anamnesis"
                                                rows={3}
                                                value={data.anamnesis}
                                                onChange={(e) => setData('anamnesis', e.target.value)}
                                            />
                                        </FormField>

                                        <FormField label="O (Obyektif)" htmlFor="physical_exam">
                                            <Textarea
                                                id="physical_exam"
                                                rows={3}
                                                value={data.physical_exam}
                                                onChange={(e) => setData('physical_exam', e.target.value)}
                                            />
                                        </FormField>

                                        <FormField label="A (Assesment)" htmlFor="assessment">
                                            <Textarea
                                                id="assessment"
                                                rows={3}
                                                value={data.assessment}
                                                onChange={(e) => setData('assessment', e.target.value)}
                                            />
                                        </FormField>

                                        <FormField label="P (Plan)" htmlFor="plan">
                                            <Textarea
                                                id="plan"
                                                rows={3}
                                                value={data.plan}
                                                onChange={(e) => setData('plan', e.target.value)}
                                            />
                                        </FormField>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2 sm:items-center">
                                        <div className="flex items-center gap-2">
                                            <Checkbox
                                                id="save_as_template"
                                                checked={data.save_as_template}
                                                onCheckedChange={(checked) =>
                                                    setData('save_as_template', Boolean(checked))
                                                }
                                            />
                                            <Label htmlFor="save_as_template" className="cursor-pointer text-sm">
                                                Tambah ke Daftar Template SOAP?
                                            </Label>
                                        </div>
                                        {data.save_as_template && (
                                            <FormField label="Nama Template" htmlFor="template_name">
                                                <Input
                                                    id="template_name"
                                                    value={data.template_name}
                                                    onChange={(e) =>
                                                        setData('template_name', e.target.value)
                                                    }
                                                    placeholder="Contoh: ISPA Dewasa"
                                                    required
                                                />
                                            </FormField>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <Button type="submit" disabled={processing}>
                                                {processing ? 'Menyimpan...' : 'Simpan & Selesai Periksa'}
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => setActiveTab('racik')}
                                            >
                                                Lanjut ke Obat Racik
                                            </Button>
                                        </div>
                                    </div>
                                </TabsContent>

                                {showAdvanced && (
                                    <TabsContent value="lanjut" className="space-y-4 pt-4">
                                        <FormField label="Diagnosis (ICD-10)" htmlFor="diag1_combo">
                                            <Combobox
                                                items={diagnoses}
                                                value={selectedDiag1}
                                                onValueChange={(item) => {
                                                    setSelectedDiag1(item);
                                                    setData((prev) => ({
                                                        ...prev,
                                                        diagnosis_code: item?.code ?? '',
                                                        diagnosis_name: item?.name ?? '',
                                                    }));
                                                }}
                                                itemToStringLabel={(item) =>
                                                    `${item.code} — ${item.name}`
                                                }
                                                itemToStringValue={(item) => String(item.id)}
                                                filter={(item, query) => {
                                                    const q = query.trim().toLowerCase();
                                                    if (!q) return true;
                                                    return (
                                                        item.code.toLowerCase().includes(q) ||
                                                        item.name.toLowerCase().includes(q)
                                                    );
                                                }}
                                            >
                                                <ComboboxInput
                                                    id="diag1_combo"
                                                    className="w-full"
                                                    placeholder="Pilih Diagnosis (ICD-10)..."
                                                    showClear={Boolean(selectedDiag1)}
                                                    onChange={(e) => {
                                                        if (!selectedDiag1) {
                                                            setData('diagnosis_name', e.target.value);
                                                        }
                                                    }}
                                                />
                                                <ComboboxContent>
                                                    <ComboboxEmpty>
                                                        Diagnosis tidak ditemukan di master ICD-10.
                                                    </ComboboxEmpty>
                                                    <ComboboxList>
                                                        {(item: DiagnosisOption) => (
                                                            <ComboboxItem key={item.id} value={item}>
                                                                <span className="font-mono text-xs text-muted-foreground">
                                                                    {item.code}
                                                                </span>
                                                                <span className="truncate">{item.name}</span>
                                                            </ComboboxItem>
                                                        )}
                                                    </ComboboxList>
                                                </ComboboxContent>
                                            </Combobox>
                                        </FormField>

                                        <FormField label="Diagnosis 2 (ICD-10)" htmlFor="diag2_combo">
                                            <Combobox
                                                items={diagnoses}
                                                value={selectedDiag2}
                                                onValueChange={(item) => {
                                                    setSelectedDiag2(item);
                                                    setData((prev) => ({
                                                        ...prev,
                                                        diagnosis2_code: item?.code ?? '',
                                                        diagnosis2_name: item?.name ?? '',
                                                    }));
                                                }}
                                                itemToStringLabel={(item) =>
                                                    `${item.code} — ${item.name}`
                                                }
                                                itemToStringValue={(item) => String(item.id)}
                                                filter={(item, query) => {
                                                    const q = query.trim().toLowerCase();
                                                    if (!q) return true;
                                                    return (
                                                        item.code.toLowerCase().includes(q) ||
                                                        item.name.toLowerCase().includes(q)
                                                    );
                                                }}
                                            >
                                                <ComboboxInput
                                                    id="diag2_combo"
                                                    className="w-full"
                                                    placeholder="Pilih Diagnosis Banding (ICD-10)..."
                                                    showClear={Boolean(selectedDiag2)}
                                                    onChange={(e) => {
                                                        if (!selectedDiag2) {
                                                            setData('diagnosis2_name', e.target.value);
                                                        }
                                                    }}
                                                />
                                                <ComboboxContent>
                                                    <ComboboxEmpty>
                                                        Diagnosis tidak ditemukan di master ICD-10.
                                                    </ComboboxEmpty>
                                                    <ComboboxList>
                                                        {(item: DiagnosisOption) => (
                                                            <ComboboxItem key={item.id} value={item}>
                                                                <span className="font-mono text-xs text-muted-foreground">
                                                                    {item.code}
                                                                </span>
                                                                <span className="truncate">{item.name}</span>
                                                            </ComboboxItem>
                                                        )}
                                                    </ComboboxList>
                                                </ComboboxContent>
                                            </Combobox>
                                        </FormField>

                                        <FormField label="Tindakan" htmlFor="procedure_id">
                                            <Select
                                                items={procedureItems}
                                                value={data.procedure_id}
                                                onValueChange={(val) =>
                                                    setData('procedure_id', val ?? '')
                                                }
                                            >
                                                <SelectTrigger id="procedure_id" className="w-full max-w-md">
                                                    <SelectValue placeholder="Pilih Tindakan" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectGroup>
                                                        {procedureItems.map((item) => (
                                                            <SelectItem key={item.value} value={item.value}>
                                                                {item.label}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectGroup>
                                                </SelectContent>
                                            </Select>
                                        </FormField>

                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <Button type="submit" disabled={processing}>
                                                {processing ? 'Menyimpan...' : 'Simpan & Selesai Periksa'}
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => setActiveTab('obat')}
                                            >
                                                Lanjut ke Obat
                                            </Button>
                                        </div>
                                    </TabsContent>
                                )}

                                {showAdvanced && (
                                    <TabsContent value="obat" className="space-y-4 pt-4">
                                        <div className="flex flex-wrap gap-2">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => addPrescriptionRow('')}
                                            >
                                                <Plus className="mr-1 size-4" />
                                                Tambah Obat
                                            </Button>
                                        </div>

                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Nama Obat</TableHead>
                                                    <TableHead className="w-28">Jumlah</TableHead>
                                                    <TableHead className="w-40">Signa</TableHead>
                                                    <TableHead className="w-16" />
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {prescriptions.length === 0 ? (
                                                    <TableRow>
                                                        <TableCell
                                                            colSpan={4}
                                                            className="text-center text-muted-foreground"
                                                        >
                                                            Belum ada obat ditambahkan.
                                                        </TableCell>
                                                    </TableRow>
                                                ) : (
                                                    prescriptions.map((row) => {
                                                        const matchedMed =
                                                            medications.find(
                                                                (m) => m.brand_name === row.name,
                                                            ) ?? null;
                                                        return (
                                                            <TableRow key={row.id}>
                                                                <TableCell>
                                                                    <div className="flex items-center gap-2">
                                                                        <Combobox
                                                                            items={medications}
                                                                            value={matchedMed}
                                                                            onValueChange={(med) =>
                                                                                setPrescriptions((prev) =>
                                                                                    prev.map((r) =>
                                                                                        r.id === row.id
                                                                                            ? {
                                                                                                  ...r,
                                                                                                  name: med?.brand_name ?? '',
                                                                                              }
                                                                                            : r,
                                                                                    ),
                                                                                )
                                                                            }
                                                                            itemToStringLabel={(m) =>
                                                                                m.brand_name
                                                                            }
                                                                            itemToStringValue={(m) =>
                                                                                String(m.id)
                                                                            }
                                                                            filter={(m, q) =>
                                                                                m.brand_name
                                                                                    .toLowerCase()
                                                                                    .includes(
                                                                                        q.trim().toLowerCase(),
                                                                                    )
                                                                            }
                                                                        >
                                                                            <ComboboxInput
                                                                                className="w-full"
                                                                                placeholder="Pilih dari stok atau ketik nama obat..."
                                                                                value={row.name}
                                                                                onChange={(e) =>
                                                                                    setPrescriptions(
                                                                                        (prev) =>
                                                                                            prev.map((r) =>
                                                                                                r.id ===
                                                                                                row.id
                                                                                                    ? {
                                                                                                          ...r,
                                                                                                          name: e
                                                                                                              .target
                                                                                                              .value,
                                                                                                      }
                                                                                                    : r,
                                                                                            ),
                                                                                    )
                                                                                }
                                                                            />
                                                                            <ComboboxContent className="empty:hidden">
                                                                                <ComboboxList>
                                                                                    {(m: Medication) => (
                                                                                        <ComboboxItem
                                                                                            key={m.id}
                                                                                            value={m}
                                                                                        >
                                                                                            <span className="flex-1 truncate">
                                                                                                {m.brand_name}
                                                                                            </span>
                                                                                            <span className="text-xs text-muted-foreground">
                                                                                                Stok: {m.stock}
                                                                                            </span>
                                                                                        </ComboboxItem>
                                                                                    )}
                                                                                </ComboboxList>
                                                                            </ComboboxContent>
                                                                        </Combobox>
                                                                        {row.name.trim() !== '' && !matchedMed && (
                                                                            <Badge variant="outline" className="shrink-0">
                                                                                Resep Luar
                                                                            </Badge>
                                                                        )}
                                                                    </div>
                                                                </TableCell>
                                                                <TableCell>
                                                                    <Input
                                                                        type="number"
                                                                        value={row.qty}
                                                                        onChange={(e) =>
                                                                            setPrescriptions((prev) =>
                                                                                prev.map((r) =>
                                                                                    r.id === row.id
                                                                                        ? {
                                                                                              ...r,
                                                                                              qty: e
                                                                                                  .target
                                                                                                  .value,
                                                                                          }
                                                                                        : r,
                                                                                ),
                                                                            )
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell>
                                                                    <Input
                                                                        value={row.signa}
                                                                        onChange={(e) =>
                                                                            setPrescriptions((prev) =>
                                                                                prev.map((r) =>
                                                                                    r.id === row.id
                                                                                        ? {
                                                                                              ...r,
                                                                                              signa: e
                                                                                                  .target
                                                                                                  .value,
                                                                                          }
                                                                                        : r,
                                                                                ),
                                                                            )
                                                                        }
                                                                        placeholder="3x1"
                                                                    />
                                                                </TableCell>
                                                                <TableCell>
                                                                    <Button
                                                                        type="button"
                                                                        size="icon-xs"
                                                                        variant="ghost"
                                                                        onClick={() =>
                                                                            setPrescriptions((prev) =>
                                                                                prev.filter(
                                                                                    (r) =>
                                                                                        r.id !== row.id,
                                                                                ),
                                                                            )
                                                                        }
                                                                    >
                                                                        <Trash2 className="size-3.5 text-destructive" />
                                                                    </Button>
                                                                </TableCell>
                                                            </TableRow>
                                                        );
                                                    })
                                                )}
                                            </TableBody>
                                        </Table>

                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <Button type="submit" disabled={processing}>
                                                {processing ? 'Menyimpan...' : 'Simpan & Selesai Periksa'}
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => setActiveTab('racik')}
                                            >
                                                Lanjut ke Obat Racik
                                            </Button>
                                        </div>
                                    </TabsContent>
                                )}

                                {showAdvanced && (
                                    <TabsContent value="racik" className="space-y-4 pt-4">
                                        <div className="flex flex-wrap gap-2">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={addCompoundRow}
                                            >
                                                <Plus className="mr-1 size-4" />
                                                Racikan
                                            </Button>
                                        </div>

                                        {compounds.length === 0 ? (
                                            <p className="text-sm text-muted-foreground">
                                                Belum ada obat racik ditambahkan.
                                            </p>
                                        ) : (
                                            <div className="space-y-4">
                                                {compounds.map((comp, idx) => (
                                                    <div key={comp.id} className="space-y-3 rounded-lg border p-3">
                                                        <div className="flex items-center justify-between">
                                                            <p className="text-sm font-medium">Racikan #{idx + 1}</p>
                                                            <Button
                                                                type="button"
                                                                size="icon-xs"
                                                                variant="ghost"
                                                                onClick={() =>
                                                                    setCompounds((prev) =>
                                                                        prev.filter((c) => c.id !== comp.id),
                                                                    )
                                                                }
                                                            >
                                                                <Trash2 className="size-3.5 text-destructive" />
                                                            </Button>
                                                        </div>
                                                        <div className="grid gap-3 sm:grid-cols-2">
                                                            <FormField label="M.F.Pulv No.">
                                                                <Input
                                                                    value={comp.m_f_pulv}
                                                                    onChange={(e) =>
                                                                        setCompounds((prev) =>
                                                                            prev.map((c) =>
                                                                                c.id === comp.id
                                                                                    ? { ...c, m_f_pulv: e.target.value }
                                                                                    : c,
                                                                            ),
                                                                        )
                                                                    }
                                                                />
                                                            </FormField>
                                                            <FormField label="Signa">
                                                                <Input
                                                                    value={comp.signa}
                                                                    onChange={(e) =>
                                                                        setCompounds((prev) =>
                                                                            prev.map((c) =>
                                                                                c.id === comp.id
                                                                                    ? { ...c, signa: e.target.value }
                                                                                    : c,
                                                                            ),
                                                                        )
                                                                    }
                                                                />
                                                            </FormField>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <Button type="submit" disabled={processing}>
                                                {processing ? 'Menyimpan...' : 'Simpan & Selesai Periksa'}
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => setActiveTab('racik')}
                                            >
                                                Lanjut ke Obat Racik
                                            </Button>
                                        </div>
                                    </TabsContent>
                                )}
                            </Tabs>
                        </CardContent>
                    </Card>
                </form>
            </div>

            {/* Sheet Detail Pasien */}
            <Sheet open={detailSheetOpen} onOpenChange={setDetailSheetOpen}>
                <SheetContent side="right" className="overflow-y-auto sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>Detail Pasien</SheetTitle>
                        <SheetDescription>Informasi lengkap identitas pasien.</SheetDescription>
                    </SheetHeader>
                    {activePatient && (
                        <div className="space-y-3 px-4 text-sm">
                            <div className="rounded-lg border p-3 space-y-2">
                                <p>
                                    <span className="text-muted-foreground">No. RM:</span>{' '}
                                    <span className="font-mono font-medium">{activePatient.mr}</span>
                                </p>
                                <p>
                                    <span className="text-muted-foreground">Nama:</span>{' '}
                                    <span className="font-medium">{activePatient.name}</span>
                                </p>
                                <p>
                                    <span className="text-muted-foreground">NIK:</span>{' '}
                                    {activePatient.nik ?? '-'}
                                </p>
                                <p>
                                    <span className="text-muted-foreground">Jenis Kelamin:</span>{' '}
                                    {activePatient.gender ?? '-'}
                                </p>
                                <p>
                                    <span className="text-muted-foreground">Umur:</span>{' '}
                                    {getAge(activePatient.birth_date)}
                                </p>
                                <p>
                                    <span className="text-muted-foreground">No. Telp:</span>{' '}
                                    {activePatient.phone ?? '-'}
                                </p>
                                <p>
                                    <span className="text-muted-foreground">Alamat:</span>{' '}
                                    {activePatient.address ?? '-'}
                                </p>
                                <p>
                                    <span className="text-muted-foreground">Alergi:</span>{' '}
                                    {activePatient.allergies ?? '-'}
                                </p>
                            </div>
                        </div>
                    )}
                </SheetContent>
            </Sheet>

            {/* Sheet Tambah Reminder Pasien (Kunjungan Selanjutnya) */}
            <Sheet open={reminderSheetOpen} onOpenChange={setReminderSheetOpen}>
                <SheetContent side="right" className="overflow-y-auto sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>Tambah Reminder Pasien</SheetTitle>
                        <SheetDescription>
                            Jadwalkan kontrol kunjungan berikutnya untuk {activePatient?.name}.
                        </SheetDescription>
                    </SheetHeader>
                    {activePatient && (
                        <Form
                            action={`/patients/${activePatient.id}/schedules`}
                            method="post"
                            resetOnSuccess
                            onSuccess={() => setReminderSheetOpen(false)}
                            className="flex flex-1 flex-col gap-4 px-4"
                        >
                            {({ errors: remErrors, processing: remProcessing }) => (
                                <>
                                    <FormField
                                        label="Tanggal Kunjungan Berikutnya"
                                        htmlFor="next_visit"
                                        error={remErrors.next_visit}
                                    >
                                        <Input id="next_visit" name="next_visit" type="date" required />
                                    </FormField>
                                    <FormField label="Agenda Kontrol" htmlFor="agenda" error={remErrors.agenda}>
                                        <Input
                                            id="agenda"
                                            name="agenda"
                                            placeholder="Contoh: Kontrol hasil lab"
                                            required
                                        />
                                    </FormField>
                                    <FormField label="Catatan" htmlFor="notes" error={remErrors.notes}>
                                        <Textarea id="notes" name="notes" rows={3} />
                                    </FormField>
                                    <SheetFooter className="px-0">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setReminderSheetOpen(false)}
                                        >
                                            Batal
                                        </Button>
                                        <Button type="submit" disabled={remProcessing}>
                                            {remProcessing ? 'Menyimpan...' : 'Simpan Reminder'}
                                        </Button>
                                    </SheetFooter>
                                </>
                            )}
                        </Form>
                    )}
                </SheetContent>
            </Sheet>

            {/* Dialog Riwayat RM (Lebar 7xl, Konten Tabel Seperti Legacy index-by-mr) */}
            <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
                <DialogContent className="sm:max-w-7xl max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Riwayat Rekam Medis — {activePatient?.name}</DialogTitle>
                        <DialogDescription>
                            Daftar rekam medis pasien ({activePatient?.mr}).
                        </DialogDescription>
                    </DialogHeader>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Tanggal</TableHead>
                                <TableHead>Keluhan Utama</TableHead>
                                <TableHead>Subjective (S)</TableHead>
                                <TableHead>Objective (O)</TableHead>
                                <TableHead>Assessment (A)</TableHead>
                                <TableHead>Plan (P)</TableHead>
                                <TableHead className="text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {patientHistory.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                                        Belum ada riwayat rekam medis untuk pasien ini.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                patientHistory.map((item) => (
                                    <TableRow key={item.id}>
                                        <TableCell className="whitespace-nowrap text-xs">
                                            {item.created_at.slice(0, 10)}
                                        </TableCell>
                                        <TableCell>{item.chief_complaint ?? '-'}</TableCell>
                                        <TableCell>{item.anamnesis ?? '-'}</TableCell>
                                        <TableCell>{item.physical_exam ?? '-'}</TableCell>
                                        <TableCell>{item.assessment ?? '-'}</TableCell>
                                        <TableCell>{item.plan ?? '-'}</TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                size="xs"
                                                variant="outline"
                                                nativeButton={false}
                                                render={<Link href={`/medical-records/${item.id}`} />}
                                            >
                                                Lihat
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
