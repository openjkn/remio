import { Form, Link, router, useForm, usePage } from '@inertiajs/react';
import { addDays, format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { CalendarPlus, Eye, History, Plus, Trash2, X } from 'lucide-react';
import { Fragment, useEffect, useMemo, useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Combobox,
    ComboboxChip,
    ComboboxChips,
    ComboboxChipsInput,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
    ComboboxValue,
    useComboboxAnchor,
} from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { PatientPicker, TemplatePicker, useRemoteSearch } from '@/components/medical-records/record-pickers';
import { SoapTextarea } from '@/components/medical-records/soap-textarea';
import { AppLayout } from '@/layouts/app/app-layout';
import type { MedicalRecord, Medication, Patient, Procedure, SharedProps, SoapTemplate, Visit } from '@/types';

interface DiagnosisOption {
    id: number;
    code: string;
    name: string;
}

export interface MedicalRecordFormProps {
    mode: 'create' | 'edit';
    visit: Visit | null;
    patient: Patient | null;
    templates: SoapTemplate[];
    patientHistory: MedicalRecord[];
    latestRecord?: MedicalRecord | null;
    medications: Medication[];
    procedures: Procedure[];
    packagings: number[];
    specialtyType: string;
    record?: MedicalRecord;
}

interface DiagnosisRow {
    code: string;
    name: string;
    type: 'primary' | 'differential';
}

interface MedicationRow {
    key: string;
    medication_id: number | null;
    name: string;
    quantity: string;
    signa: string;
}

interface CompoundItemRow {
    key: string;
    medication_id: number | null;
    name: string;
    quantity: string;
}

interface CompoundRow {
    key: string;
    mf_pulv: string;
    signa: string;
    items: CompoundItemRow[];
}

interface ChildMedicationRow {
    key: string;
    medication_id: number | null;
    name: string;
    dosage: string;
    packaging: string;
    quantity: string;
}

interface RecordFormState {
    visit_id: number | null;
    patient_id: number;
    blood_pressure: string;
    heart_rate: string;
    respiratory_rate: string;
    temperature: string;
    weight_kg: string;
    height_cm: string;
    chief_complaint: string;
    anamnesis: string;
    physical_exam: string;
    assessment: string;
    plan: string;
    allergies: string;
    drug_allergies: string;
    specialty_data: Record<string, string>;
    diagnoses: DiagnosisRow[];
    procedure_ids: number[];
    medications: MedicationRow[];
    compounds: CompoundRow[];
    child_medications: ChildMedicationRow[];
    save_as_template: boolean;
    template_name: string;
}

type TabKey = 'pengecekan' | 'pemeriksaan' | 'lanjut' | 'obat' | 'racik';

function uid(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function toNullableNumber(value: string): number | null {
    const trimmed = value.trim();
    if (trimmed === '') return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
}

function toNullableInt(value: string): number | null {
    const n = toNullableNumber(value);
    return n === null ? null : Math.trunc(n);
}

function getAge(birthDate: string | null | undefined): string {
    if (!birthDate) return '-';
    const birth = new Date(birthDate);
    if (Number.isNaN(birth.getTime())) return '-';
    const age = Math.floor((Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    return age >= 0 ? `${age} Tahun` : '-';
}

function buildInitialState(props: MedicalRecordFormProps): RecordFormState {
    const { patient, visit, latestRecord, record } = props;

    if (record) {
        return {
            visit_id: record.visit_id,
            patient_id: record.patient_id,
            blood_pressure: record.blood_pressure ?? '',
            heart_rate: record.heart_rate !== null ? String(record.heart_rate) : '',
            respiratory_rate: record.respiratory_rate !== null ? String(record.respiratory_rate) : '',
            temperature: record.temperature !== null ? String(record.temperature) : '',
            weight_kg: record.weight_kg !== null ? String(record.weight_kg) : '',
            height_cm: record.height_cm !== null ? String(record.height_cm) : '',
            chief_complaint: record.chief_complaint ?? '',
            anamnesis: record.anamnesis ?? '',
            physical_exam: record.physical_exam ?? '',
            assessment: record.assessment ?? '',
            plan: record.plan ?? '',
            allergies: record.patient?.allergies ?? record.drug_allergies ?? '',
            drug_allergies: record.drug_allergies ?? record.patient?.allergies ?? '',
            specialty_data: Object.fromEntries(
                Object.entries(record.specialty_data ?? {}).map(([k, v]) => [
                    k,
                    typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' ? String(v) : '',
                ]),
            ),
            diagnoses: (record.diagnoses ?? []).map((d) => ({
                code: d.code ?? '',
                name: d.name,
                type: d.type === 'differential' ? 'differential' : 'primary',
            })),
            procedure_ids: (record.procedures ?? [])
                .map((p) => p.procedure_id)
                .filter((id): id is number => typeof id === 'number'),
            medications: (record.medications ?? []).map((m) => ({
                key: uid(),
                medication_id: m.medication_id,
                name: m.medication?.brand_name ?? m.name,
                quantity: String(m.quantity ?? ''),
                signa: m.signa ?? '',
            })),
            compounds: (record.compounds ?? []).map((c) => ({
                key: uid(),
                mf_pulv: c.mf_pulv !== null && c.mf_pulv !== undefined ? String(c.mf_pulv) : '',
                signa: c.signa ?? '',
                items: (c.items ?? []).map((it) => ({
                    key: uid(),
                    medication_id: it.medication_id,
                    name: it.medication?.brand_name ?? it.name,
                    quantity: String(it.quantity ?? ''),
                })),
            })),
            child_medications: (record.child_medications ?? []).map((c) => ({
                key: uid(),
                medication_id: c.medication_id,
                name: c.medication?.brand_name ?? c.name,
                dosage: String(c.dosage ?? ''),
                packaging: String(c.packaging ?? ''),
                quantity: String(c.quantity ?? ''),
            })),
            save_as_template: false,
            template_name: '',
        };
    }

    return {
        visit_id: visit?.id ?? null,
        patient_id: patient?.id ?? visit?.patient_id ?? 0,
        blood_pressure: '',
        heart_rate: '',
        respiratory_rate: '',
        temperature: '',
        weight_kg:
            latestRecord?.weight_kg !== null && latestRecord?.weight_kg !== undefined
                ? String(latestRecord.weight_kg)
                : '',
        height_cm:
            latestRecord?.height_cm !== null && latestRecord?.height_cm !== undefined
                ? String(latestRecord.height_cm)
                : '',
        chief_complaint: '',
        anamnesis: '',
        physical_exam: '',
        assessment: '',
        plan: '',
        allergies: patient?.allergies ?? '',
        drug_allergies: patient?.allergies ?? '',
        specialty_data: {},
        diagnoses: [],
        procedure_ids: [],
        medications: [],
        compounds: [],
        child_medications: [],
        save_as_template: false,
        template_name: '',
    };
}

function buildPayload(
    state: RecordFormState,
    action: 'next' | 'finish',
    nextTab: string | undefined,
    advance: boolean,
) {
    return {
        visit_id: state.visit_id,
        patient_id: state.patient_id,
        blood_pressure: state.blood_pressure,
        heart_rate: toNullableInt(state.heart_rate),
        respiratory_rate: toNullableNumber(state.respiratory_rate),
        temperature: toNullableNumber(state.temperature),
        weight_kg: toNullableNumber(state.weight_kg),
        height_cm: toNullableInt(state.height_cm),
        chief_complaint: state.chief_complaint,
        anamnesis: state.anamnesis,
        physical_exam: state.physical_exam,
        assessment: state.assessment,
        plan: state.plan,
        allergies: state.allergies,
        drug_allergies: state.allergies,
        specialty_data: state.specialty_data,
        diagnoses: state.diagnoses,
        procedure_ids: state.procedure_ids,
        medications: state.medications.map((m) => ({
            medication_id: m.medication_id,
            name: m.name,
            quantity: toNullableNumber(m.quantity) ?? 0,
            signa: m.signa,
        })),
        compounds: state.compounds.map((c) => ({
            mf_pulv: toNullableInt(c.mf_pulv),
            signa: c.signa,
            items: c.items.map((it) => ({
                medication_id: it.medication_id,
                name: it.name,
                quantity: toNullableNumber(it.quantity) ?? 0,
            })),
        })),
        child_medications: state.child_medications.map((c) => ({
            medication_id: c.medication_id,
            name: c.name,
            dosage: toNullableNumber(c.dosage) ?? 0,
            packaging: toNullableNumber(c.packaging) ?? 0,
            quantity: toNullableInt(c.quantity) ?? 0,
        })),
        save_as_template: state.save_as_template,
        template_name: state.template_name,
        action,
        next_tab: nextTab ?? '',
        advance,
    };
}

function hasAdvancedEntries(data: RecordFormState): boolean {
    return [data.diagnoses, data.procedure_ids, data.medications, data.compounds, data.child_medications].some(
        (rows) => rows.length > 0,
    );
}

function tabFromHash(): { tab: TabKey; advanced: boolean } | null {
    if (typeof window === 'undefined') return null;
    const hash = window.location.hash.replace('#', '');
    const map: Record<string, TabKey> = {
        tab_1: 'pengecekan',
        tab_2: 'pemeriksaan',
        tab_5: 'lanjut',
        tab_3: 'obat',
        tab_4: 'racik',
    };
    const tab = map[hash];
    if (!tab) return null;
    return { tab, advanced: tab === 'lanjut' || tab === 'obat' || tab === 'racik' };
}

export function MedicalRecordForm(props: MedicalRecordFormProps) {
    const {
        mode,
        visit,
        patient,
        templates,
        patientHistory,
        medications,
        procedures,
        packagings,
        specialtyType,
        record,
    } = props;

    const { data, setData, post, patch, processing, errors, transform } = useForm<RecordFormState>(
        buildInitialState(props),
    );

    const currentUserId = usePage<SharedProps>().props.auth?.user?.id;
    const canOpen = (item: MedicalRecord) => item.doctor_id === null || item.doctor_id === currentUserId;
    const ownHistory = patientHistory.filter(canOpen);

    const hashState = tabFromHash();
    const [activeTab, setActiveTab] = useState<TabKey>(hashState?.tab ?? 'pengecekan');
    const [advance, setAdvance] = useState(() => Boolean(hashState?.advanced) || hasAdvancedEntries(data));
    const [signaMissing, setSignaMissing] = useState(false);
    const [normalVitals, setNormalVitals] = useState(false);
    const [detailSheetOpen, setDetailSheetOpen] = useState(false);
    const [reminderSheetOpen, setReminderSheetOpen] = useState(false);
    const [historyDialogOpen, setHistoryDialogOpen] = useState(false);

    const activePatient = patient ?? null;

    const bmiPreview = useMemo(() => {
        const w = Number(data.weight_kg);
        const h = Number(data.height_cm);
        if (!w || !h || w <= 0 || h <= 0) return '-';
        return (w / ((h / 100) * (h / 100))).toFixed(2);
    }, [data.weight_kg, data.height_cm]);

    const procedureItems = useMemo(
        () => [
            { value: '', label: 'Tambah Tindakan...' },
            ...procedures
                .filter((p) => !data.procedure_ids.includes(p.id))
                .map((p) => ({ value: String(p.id), label: p.name })),
        ],
        [procedures, data.procedure_ids],
    );

    useEffect(() => {
        function handleHashChange() {
            const next = tabFromHash();
            if (next) {
                setActiveTab(next.tab);
                if (next.advanced) setAdvance(true);
            }
        }
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);

    function copiesVitalText(overrides: Partial<RecordFormState> = {}): string {
        const next = { ...data, ...overrides };
        const bmiText = (() => {
            const w = Number(next.weight_kg);
            const h = Number(next.height_cm);
            if (!w || !h || w <= 0 || h <= 0) return '';
            return (w / ((h / 100) * (h / 100))).toFixed(1);
        })();
        return `TD = ${next.blood_pressure}mmHG; N = ${next.heart_rate}/min; RR = ${next.respiratory_rate}/min; BMI = ${bmiText};`;
    }

    function setVitals(patch: Partial<RecordFormState>, syncExam = true) {
        setData((prev) => {
            const next = { ...prev, ...patch };
            if (syncExam) {
                next.physical_exam = copiesVitalText(patch);
            }
            return next;
        });
    }

    function handleNormalVitals(checked: boolean) {
        setNormalVitals(checked);
        if (checked) {
            setVitals({
                blood_pressure: '120/80',
                heart_rate: '80',
                respiratory_rate: '20',
                temperature: '36',
            });
        }
    }

    function handleChiefComplaint(value: string) {
        setData((prev) => ({
            ...prev,
            chief_complaint: value,
            anamnesis: value,
        }));
    }

    function appendAllergyDate() {
        const stamp = new Date().toISOString().slice(0, 10).split('-').reverse().join('/');
        const prefix = `[${stamp}]: `;
        setData((prev) => ({
            ...prev,
            allergies: prev.allergies ? `${prev.allergies}\n${prefix}` : prefix,
        }));
    }

    function applyTemplate(tpl: SoapTemplate) {
        setData((prev) => ({
            ...prev,
            anamnesis: tpl.subjective ?? prev.anamnesis,
            physical_exam: tpl.objective ?? prev.physical_exam,
            assessment: tpl.assessment ?? prev.assessment,
            plan: tpl.plan ?? prev.plan,
        }));
    }

    function updateSpecialty(key: string, value: string) {
        setData((prev) => ({
            ...prev,
            specialty_data: { ...prev.specialty_data, [key]: value },
        }));
    }

    function handleHpth(value: string) {
        const nextData: Record<string, string> = {
            ...data.specialty_data,
            hpth: value,
            hpl: '',
            mens_hari_ke: '',
            usia_kehamilan: '',
        };
        if (value) {
            const parsed = new Date(`${value}T00:00:00`);
            if (!Number.isNaN(parsed.getTime())) {
                nextData.hpl = format(addDays(parsed, 280), 'yyyy-MM-dd');
                const days = Math.floor((Date.now() - parsed.getTime()) / (1000 * 60 * 60 * 24)) + 1;
                nextData.mens_hari_ke = String(Math.max(0, days));
                nextData.usia_kehamilan = String(Math.max(0, Math.floor((days - 1) / 7)));
            }
        }
        setData((prev) => ({ ...prev, specialty_data: nextData }));
    }

    function setDiagnosisType(type: 'primary' | 'differential', rows: DiagnosisRow[]) {
        const unique = new Map<string, DiagnosisRow>();
        for (const row of rows) {
            const name = row.name.trim();
            if (!name) continue;
            const key = `${row.code.trim()}||${name.toLowerCase()}`;
            if (!unique.has(key)) {
                unique.set(key, { code: row.code.trim(), name, type });
            }
        }
        setData((prev) => ({
            ...prev,
            diagnoses: [...prev.diagnoses.filter((d) => d.type !== type), ...Array.from(unique.values())],
        }));
    }

    function addProcedure(id: string) {
        if (!id) return;
        const numeric = Number(id);
        if (!Number.isFinite(numeric)) return;
        setData((prev) => ({
            ...prev,
            procedure_ids: prev.procedure_ids.includes(numeric) ? prev.procedure_ids : [...prev.procedure_ids, numeric],
        }));
    }

    function removeProcedure(id: number) {
        setData((prev) => ({
            ...prev,
            procedure_ids: prev.procedure_ids.filter((v) => v !== id),
        }));
    }

    function addMedicationRow() {
        setData((prev) => ({
            ...prev,
            medications: [...prev.medications, { key: uid(), medication_id: null, name: '', quantity: '1', signa: '' }],
        }));
    }

    function updateMedicationRow(key: string, patch: Partial<MedicationRow>) {
        setData((prev) => ({
            ...prev,
            medications: prev.medications.map((row) => (row.key === key ? { ...row, ...patch } : row)),
        }));
    }

    function removeMedicationRow(key: string) {
        setData((prev) => ({
            ...prev,
            medications: prev.medications.filter((row) => row.key !== key),
        }));
    }

    function addCompound() {
        setData((prev) => ({
            ...prev,
            compounds: [
                ...prev.compounds,
                {
                    key: uid(),
                    mf_pulv: '',
                    signa: '',
                    items: [{ key: uid(), medication_id: null, name: '', quantity: '1' }],
                },
            ],
        }));
    }

    function updateCompound(key: string, patch: Partial<CompoundRow>) {
        setData((prev) => ({
            ...prev,
            compounds: prev.compounds.map((row) => (row.key === key ? { ...row, ...patch } : row)),
        }));
    }

    function removeCompound(key: string) {
        setData((prev) => ({
            ...prev,
            compounds: prev.compounds.filter((row) => row.key !== key),
        }));
    }

    function addCompoundItem(compoundKey: string) {
        setData((prev) => ({
            ...prev,
            compounds: prev.compounds.map((row) =>
                row.key === compoundKey
                    ? {
                          ...row,
                          items: [...row.items, { key: uid(), medication_id: null, name: '', quantity: '1' }],
                      }
                    : row,
            ),
        }));
    }

    function updateCompoundItem(compoundKey: string, itemKey: string, patch: Partial<CompoundItemRow>) {
        setData((prev) => ({
            ...prev,
            compounds: prev.compounds.map((row) =>
                row.key === compoundKey
                    ? {
                          ...row,
                          items: row.items.map((it) => (it.key === itemKey ? { ...it, ...patch } : it)),
                      }
                    : row,
            ),
        }));
    }

    function removeCompoundItem(compoundKey: string, itemKey: string) {
        setData((prev) => ({
            ...prev,
            compounds: prev.compounds.map((row) =>
                row.key === compoundKey ? { ...row, items: row.items.filter((it) => it.key !== itemKey) } : row,
            ),
        }));
    }

    function addChildMedication() {
        setData((prev) => ({
            ...prev,
            child_medications: [
                ...prev.child_medications,
                {
                    key: uid(),
                    medication_id: null,
                    name: '',
                    dosage: '',
                    packaging: '',
                    quantity: '1',
                },
            ],
        }));
    }

    function updateChildMedication(key: string, patch: Partial<ChildMedicationRow>) {
        setData((prev) => ({
            ...prev,
            child_medications: prev.child_medications.map((row) => (row.key === key ? { ...row, ...patch } : row)),
        }));
    }

    function removeChildMedication(key: string) {
        setData((prev) => ({
            ...prev,
            child_medications: prev.child_medications.filter((row) => row.key !== key),
        }));
    }

    function submit(action: 'next' | 'finish', nextTab?: string) {
        if (!data.patient_id) {
            return;
        }
        const missing = data.medications.some((row) => row.name.trim() && !row.signa.trim());
        setSignaMissing(missing);
        if (missing) {
            setAdvance(true);
            setActiveTab('obat');
            return;
        }
        if (action === 'next' && nextTab) {
            const tabMap: Record<string, TabKey> = {
                tab_1: 'pengecekan',
                tab_2: 'pemeriksaan',
                tab_5: 'lanjut',
                tab_3: 'obat',
                tab_4: 'racik',
            };
            const next = tabMap[nextTab];
            if (next) {
                setActiveTab(next);
                if (next !== 'pengecekan' && next !== 'pemeriksaan') setAdvance(true);
            }
        }
        transform((state) => buildPayload(state, action, nextTab, advance));
        if (mode === 'edit' && record) {
            patch(`/medical-records/${record.id}`, { preserveScroll: true });
        } else {
            post('/medical-records', { preserveScroll: true });
        }
    }

    const breadcrumbs =
        mode === 'edit' && record
            ? [
                  { title: 'Rekam Medis', href: '/medical-records' },
                  { title: `#${record.id}`, href: `/medical-records/${record.id}` },
                  { title: 'Ubah' },
              ]
            : [{ title: 'Rekam Medis', href: '/medical-records' }, { title: 'Pemeriksaan' }];

    const pageTitle = mode === 'edit' && record ? `Ubah Rekam Medis #${record.id}` : 'Pemeriksaan Rekam Medis';

    return (
        <AppLayout title={pageTitle} breadcrumbs={breadcrumbs}>
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">{pageTitle}</h1>
                    <p className="text-sm text-muted-foreground">
                        Catat tanda vital, keluhan utama, pemeriksaan SOAP, diagnosis, tindakan, dan resep pasien.
                    </p>
                </div>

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
                                <Button
                                    size="sm"
                                    variant="outline"
                                    nativeButton={false}
                                    render={<Link href={`/patients/${activePatient.id}/diary`} />}
                                >
                                    Diary Pasien
                                </Button>
                                {specialtyType === 'obgyn' && (
                                    <>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            nativeButton={false}
                                            render={<Link href="/hpl/bulanan" />}
                                        >
                                            Pasien HPL Bulan Ini
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            nativeButton={false}
                                            render={<Link href="/hpl/mingguan" />}
                                        >
                                            Pasien HPL Minggu Ini
                                        </Button>
                                    </>
                                )}
                            </div>
                        )}
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {!visit && mode === 'create' && (
                            <FormField label="Pilih Pasien" htmlFor="patient_id" error={errors.patient_id}>
                                <PatientPicker
                                    onSelect={(p) =>
                                        router.get(
                                            '/medical-records/create',
                                            { patient_id: p.id },
                                            { preserveScroll: true },
                                        )
                                    }
                                />
                            </FormField>
                        )}

                        {activePatient && (
                            <div className="max-w-xl overflow-hidden rounded-lg border">
                                <Table>
                                    <TableBody>
                                        <TableRow>
                                            <TableHead className="w-44 bg-muted/40">No. Rekam Medis</TableHead>
                                            <TableCell className="font-mono font-medium">{activePatient.mr}</TableCell>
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
                                <p className="text-xs text-muted-foreground">
                                    Belum ada histori pemeriksaan sebelumnya.
                                </p>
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
                                                variant={item.id === record?.id ? 'default' : 'outline'}
                                                nativeButton={false}
                                                disabled={!canOpen(item)}
                                                title={canOpen(item) ? undefined : 'Diperiksa dokter lain'}
                                                render={
                                                    canOpen(item) ? (
                                                        <Link href={`/medical-records/${item.id}`} />
                                                    ) : (
                                                        <span />
                                                    )
                                                }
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

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-base">Detail Alergi</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                            {data.allergies || activePatient?.allergies || 'Belum ada catatan alergi obat.'}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                        <CardTitle className="text-base">Rekam Medis</CardTitle>
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="adv_toggle"
                                checked={advance}
                                onCheckedChange={(checked) => {
                                    const next = Boolean(checked);
                                    setAdvance(next);
                                    if (
                                        !next &&
                                        (activeTab === 'lanjut' || activeTab === 'obat' || activeTab === 'racik')
                                    ) {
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
                        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabKey)}>
                            <TabsList>
                                <TabsTrigger value="pengecekan">Pengecekan</TabsTrigger>
                                <TabsTrigger value="pemeriksaan">Pemeriksaan</TabsTrigger>
                                {advance && (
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
                                        id="normal_vitals"
                                        checked={normalVitals}
                                        onCheckedChange={(checked) => handleNormalVitals(Boolean(checked))}
                                    />
                                    <Label htmlFor="normal_vitals" className="cursor-pointer text-sm">
                                        Nilai Normal
                                    </Label>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                    <FormField label="Tekanan Darah (mmHg)" htmlFor="blood_pressure">
                                        <Input
                                            id="blood_pressure"
                                            value={data.blood_pressure}
                                            readOnly={normalVitals}
                                            onChange={(e) => setVitals({ blood_pressure: e.target.value })}
                                            placeholder="120/80"
                                        />
                                    </FormField>
                                    <FormField label="Nadi (/min)" htmlFor="heart_rate">
                                        <Input
                                            id="heart_rate"
                                            type="number"
                                            value={data.heart_rate}
                                            readOnly={normalVitals}
                                            onChange={(e) => setVitals({ heart_rate: e.target.value })}
                                        />
                                    </FormField>
                                    <FormField label="Respirasi Rate (/min)" htmlFor="respiratory_rate">
                                        <Input
                                            id="respiratory_rate"
                                            type="number"
                                            step="0.1"
                                            value={data.respiratory_rate}
                                            readOnly={normalVitals}
                                            onChange={(e) => setVitals({ respiratory_rate: e.target.value })}
                                        />
                                    </FormField>
                                    <FormField label="Suhu (°C)" htmlFor="temperature">
                                        <Input
                                            id="temperature"
                                            type="number"
                                            step="0.1"
                                            value={data.temperature}
                                            readOnly={normalVitals}
                                            onChange={(e) => setVitals({ temperature: e.target.value })}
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
                                            onChange={(e) => setVitals({ weight_kg: e.target.value })}
                                        />
                                    </FormField>
                                    <FormField label="Tinggi Badan (cm)" htmlFor="height_cm">
                                        <Input
                                            id="height_cm"
                                            type="number"
                                            value={data.height_cm}
                                            onChange={(e) => setVitals({ height_cm: e.target.value })}
                                        />
                                    </FormField>
                                    <FormField label="BMI" htmlFor="bmi_preview">
                                        <Input id="bmi_preview" value={bmiPreview} readOnly className="bg-muted" />
                                    </FormField>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="allergies">Daftar Alergi Obat (jika ada)</Label>
                                    <div className="flex gap-2">
                                        <Textarea
                                            id="allergies"
                                            rows={2}
                                            value={data.allergies}
                                            onChange={(e) => setData('allergies', e.target.value)}
                                            className="flex-1"
                                        />
                                        <Button type="button" size="sm" variant="outline" onClick={appendAllergyDate}>
                                            <Plus className="mr-1 size-4" />
                                            Input Tanggal
                                        </Button>
                                    </div>
                                </div>

                                <FormField
                                    label="Keluhan Utama"
                                    htmlFor="chief_complaint"
                                    error={errors.chief_complaint}
                                >
                                    <Textarea
                                        id="chief_complaint"
                                        rows={3}
                                        value={data.chief_complaint}
                                        onChange={(e) => handleChiefComplaint(e.target.value)}
                                    />
                                </FormField>

                                {specialtyType === 'dental' && (
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">Pemeriksaan Gigi</p>
                                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                            {[
                                                ['oklusi', 'Oklusi'],
                                                ['torus_palatinus', 'Torus Palatinus'],
                                                ['torus_mandibularis', 'Torus Mandibularis'],
                                                ['palatum', 'Palatum'],
                                                ['supernumerary_teeth', 'Supernumerary Teeth'],
                                                ['diastema', 'Diastema'],
                                                ['gigi_anomali', 'Gigi Anomali'],
                                                ['lain_lain', 'Lain-lain'],
                                            ].map(([key, label]) => (
                                                <FormField key={key} label={label} htmlFor={`spec_${key}`}>
                                                    <Input
                                                        id={`spec_${key}`}
                                                        value={data.specialty_data[key] ?? ''}
                                                        onChange={(e) => updateSpecialty(key, e.target.value)}
                                                    />
                                                </FormField>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {specialtyType === 'obgyn' && (
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">Pemeriksaan SPOG</p>
                                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                            <FormField label="HPTH" htmlFor="spog_hpth">
                                                <Input
                                                    id="spog_hpth"
                                                    type="date"
                                                    value={data.specialty_data.hpth ?? ''}
                                                    onChange={(e) => handleHpth(e.target.value)}
                                                />
                                            </FormField>
                                            <FormField label="HPL" htmlFor="spog_hpl">
                                                <Input
                                                    id="spog_hpl"
                                                    value={data.specialty_data.hpl ?? ''}
                                                    readOnly
                                                    className="bg-muted"
                                                />
                                            </FormField>
                                            <FormField label="Mens Hari Ke" htmlFor="spog_mens">
                                                <Input
                                                    id="spog_mens"
                                                    value={data.specialty_data.mens_hari_ke ?? ''}
                                                    readOnly
                                                    className="bg-muted"
                                                />
                                            </FormField>
                                            <FormField label="Usia Kehamilan (minggu)" htmlFor="spog_usia">
                                                <Input
                                                    id="spog_usia"
                                                    value={data.specialty_data.usia_kehamilan ?? ''}
                                                    readOnly
                                                    className="bg-muted"
                                                />
                                            </FormField>
                                        </div>
                                    </div>
                                )}

                                <div className="flex justify-end">
                                    <Button type="button" disabled={processing} onClick={() => submit('next', 'tab_2')}>
                                        {processing ? 'Menyimpan...' : 'Simpan & lanjut ke PEMERIKSAAN'}
                                    </Button>
                                </div>
                            </TabsContent>

                            <TabsContent value="pemeriksaan" className="space-y-4 pt-4">
                                <FormField label="Load Template" htmlFor="load_template">
                                    <TemplatePicker templates={templates} onSelect={applyTemplate} />
                                </FormField>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <SoapTextarea
                                        id="anamnesis"
                                        label="S (Subyektif)"
                                        field="s"
                                        value={data.anamnesis}
                                        onChange={(value) => setData('anamnesis', value)}
                                    />
                                    <SoapTextarea
                                        id="physical_exam"
                                        label="O (Obyektif)"
                                        field="o"
                                        value={data.physical_exam}
                                        onChange={(value) => setData('physical_exam', value)}
                                    />
                                    <SoapTextarea
                                        id="assessment"
                                        label="A (Assesment)"
                                        field="a"
                                        value={data.assessment}
                                        onChange={(value) => setData('assessment', value)}
                                    />
                                    <SoapTextarea
                                        id="plan"
                                        label="P (Plan)"
                                        field="p"
                                        value={data.plan}
                                        onChange={(value) => setData('plan', value)}
                                    />
                                </div>

                                {specialtyType === 'pediatric' && (
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <p className="text-sm font-medium">Obat Anak</p>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={addChildMedication}
                                            >
                                                <Plus className="mr-1 size-4" />
                                                Tambah Obat Anak
                                            </Button>
                                        </div>
                                        <datalist id="packagings">
                                            {packagings.map((value) => (
                                                <option key={value} value={value} />
                                            ))}
                                        </datalist>
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Nama Obat</TableHead>
                                                    <TableHead className="w-24">Dosis</TableHead>
                                                    <TableHead className="w-24">Kemasan</TableHead>
                                                    <TableHead className="w-24">Jumlah</TableHead>
                                                    <TableHead className="w-28">Tablet</TableHead>
                                                    <TableHead className="w-12" />
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {data.child_medications.length === 0 ? (
                                                    <TableRow>
                                                        <TableCell
                                                            colSpan={6}
                                                            className="text-center text-muted-foreground"
                                                        >
                                                            Belum ada obat anak.
                                                        </TableCell>
                                                    </TableRow>
                                                ) : (
                                                    data.child_medications.map((row) => {
                                                        const total =
                                                            Number(row.dosage || 0) *
                                                            Number(data.weight_kg || 0) *
                                                            Number(row.quantity || 0);
                                                        const tablets =
                                                            Number(row.packaging || 0) > 0
                                                                ? (total / Number(row.packaging)).toFixed(2)
                                                                : '-';
                                                        return (
                                                            <TableRow key={row.key}>
                                                                <TableCell>
                                                                    <MedicationPicker
                                                                        medications={medications}
                                                                        medicationId={row.medication_id}
                                                                        name={row.name}
                                                                        onChange={(med, text) =>
                                                                            updateChildMedication(row.key, {
                                                                                medication_id: med?.id ?? null,
                                                                                name: med?.brand_name ?? text,
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell>
                                                                    <Input
                                                                        type="number"
                                                                        step="0.1"
                                                                        value={row.dosage}
                                                                        onChange={(e) =>
                                                                            updateChildMedication(row.key, {
                                                                                dosage: e.target.value,
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell>
                                                                    <Input
                                                                        type="number"
                                                                        step="0.1"
                                                                        list="packagings"
                                                                        value={row.packaging}
                                                                        onChange={(e) =>
                                                                            updateChildMedication(row.key, {
                                                                                packaging: e.target.value,
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell>
                                                                    <Input
                                                                        type="number"
                                                                        value={row.quantity}
                                                                        onChange={(e) =>
                                                                            updateChildMedication(row.key, {
                                                                                quantity: e.target.value,
                                                                            })
                                                                        }
                                                                    />
                                                                </TableCell>
                                                                <TableCell className="font-mono text-xs">
                                                                    {tablets}
                                                                </TableCell>
                                                                <TableCell>
                                                                    <Button
                                                                        type="button"
                                                                        size="icon-xs"
                                                                        variant="ghost"
                                                                        onClick={() => removeChildMedication(row.key)}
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
                                    </div>
                                )}

                                <div className="grid gap-4 sm:grid-cols-2 sm:items-center">
                                    <div className="flex items-center gap-2">
                                        <Checkbox
                                            id="save_as_template"
                                            checked={data.save_as_template}
                                            onCheckedChange={(checked) => setData('save_as_template', Boolean(checked))}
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
                                                onChange={(e) => setData('template_name', e.target.value)}
                                                placeholder="Kosongkan untuk memakai Assessment"
                                            />
                                        </FormField>
                                    )}
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <Button type="button" disabled={processing} onClick={() => submit('finish')}>
                                        {processing ? 'Menyimpan...' : 'Simpan & Selesai Periksa'}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={processing}
                                        onClick={() => submit('next', 'tab_5')}
                                    >
                                        Simpan & lanjut ke PEMERIKSAAN LANJUT
                                    </Button>
                                </div>
                            </TabsContent>

                            {advance && (
                                <TabsContent value="lanjut" className="space-y-4 pt-4">
                                    <DiagnosisPicker
                                        label="Diagnosis (ICD-10)"
                                        placeholder="Cari / ketik diagnosis..."
                                        selected={data.diagnoses.filter((d) => d.type === 'primary')}
                                        onChange={(rows) => setDiagnosisType('primary', rows)}
                                    />

                                    <DiagnosisPicker
                                        label="Diagnosis 2 (ICD-10)"
                                        placeholder="Cari / ketik diagnosis banding..."
                                        selected={data.diagnoses.filter((d) => d.type === 'differential')}
                                        onChange={(rows) => setDiagnosisType('differential', rows)}
                                    />

                                    <div className="space-y-2">
                                        <Label>Tindakan</Label>
                                        <Select
                                            items={procedureItems}
                                            value=""
                                            onValueChange={(val) => addProcedure(val ?? '')}
                                        >
                                            <SelectTrigger className="w-full max-w-md">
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
                                        <div className="flex flex-wrap gap-1.5">
                                            {data.procedure_ids.map((id) => {
                                                const proc = procedures.find((p) => p.id === id);
                                                if (!proc) return null;
                                                return (
                                                    <Badge key={id} variant="secondary" className="gap-1">
                                                        {proc.name}
                                                        <button
                                                            type="button"
                                                            className="ml-1 text-xs"
                                                            onClick={() => removeProcedure(id)}
                                                        >
                                                            &times;
                                                        </button>
                                                    </Badge>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <Button type="button" disabled={processing} onClick={() => submit('finish')}>
                                            {processing ? 'Menyimpan...' : 'Simpan & Selesai Periksa'}
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={processing}
                                            onClick={() => submit('next', 'tab_3')}
                                        >
                                            Simpan & lanjut ke OBAT
                                        </Button>
                                    </div>
                                </TabsContent>
                            )}

                            {advance && (
                                <TabsContent value="obat" className="space-y-4 pt-4">
                                    <div className="flex flex-wrap gap-2">
                                        <Button type="button" size="sm" variant="outline" onClick={addMedicationRow}>
                                            <Plus className="mr-1 size-4" />
                                            Obat Stok / Resep
                                        </Button>
                                    </div>

                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Nama Obat</TableHead>
                                                <TableHead className="w-28">Jumlah</TableHead>
                                                <TableHead className="w-40">Signa</TableHead>
                                                <TableHead className="w-12" />
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {data.medications.length === 0 ? (
                                                <TableRow>
                                                    <TableCell
                                                        colSpan={4}
                                                        className="text-center text-muted-foreground"
                                                    >
                                                        Belum ada obat ditambahkan.
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                data.medications.map((row) => (
                                                    <TableRow key={row.key}>
                                                        <TableCell>
                                                            <div className="flex items-center gap-2">
                                                                <MedicationPicker
                                                                    medications={medications}
                                                                    medicationId={row.medication_id}
                                                                    name={row.name}
                                                                    onChange={(med, text) =>
                                                                        updateMedicationRow(row.key, {
                                                                            medication_id: med?.id ?? null,
                                                                            name: med?.brand_name ?? text,
                                                                        })
                                                                    }
                                                                />
                                                                {row.name.trim() !== '' &&
                                                                    row.medication_id === null && (
                                                                        <Badge variant="outline" className="shrink-0">
                                                                            Resep Luar
                                                                        </Badge>
                                                                    )}
                                                            </div>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Input
                                                                type="number"
                                                                step="0.1"
                                                                value={row.quantity}
                                                                onChange={(e) =>
                                                                    updateMedicationRow(row.key, {
                                                                        quantity: e.target.value,
                                                                    })
                                                                }
                                                            />
                                                        </TableCell>
                                                        <TableCell>
                                                            <Input
                                                                value={row.signa}
                                                                onChange={(e) =>
                                                                    updateMedicationRow(row.key, {
                                                                        signa: e.target.value,
                                                                    })
                                                                }
                                                                required
                                                                aria-invalid={signaMissing && !row.signa.trim()}
                                                                placeholder="mis. 3x1"
                                                            />
                                                        </TableCell>
                                                        <TableCell>
                                                            <Button
                                                                type="button"
                                                                size="icon-xs"
                                                                variant="ghost"
                                                                onClick={() => removeMedicationRow(row.key)}
                                                            >
                                                                <Trash2 className="size-3.5 text-destructive" />
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                ))
                                            )}
                                        </TableBody>
                                    </Table>

                                    {signaMissing && (
                                        <p role="alert" className="text-sm text-destructive">
                                            Signa wajib diisi untuk setiap obat.
                                        </p>
                                    )}

                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <Button type="button" disabled={processing} onClick={() => submit('finish')}>
                                            {processing ? 'Menyimpan...' : 'Simpan & Selesai Periksa'}
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={processing}
                                            onClick={() => submit('next', 'tab_4')}
                                        >
                                            Simpan & lanjut ke OBAT RACIK
                                        </Button>
                                    </div>
                                </TabsContent>
                            )}

                            {advance && (
                                <TabsContent value="racik" className="space-y-4 pt-4">
                                    <div className="flex flex-wrap gap-2">
                                        <Button type="button" size="sm" variant="outline" onClick={addCompound}>
                                            <Plus className="mr-1 size-4" />
                                            Racikan
                                        </Button>
                                    </div>

                                    {data.compounds.length === 0 ? (
                                        <p className="text-sm text-muted-foreground">
                                            Belum ada obat racik ditambahkan.
                                        </p>
                                    ) : (
                                        <div className="space-y-4">
                                            {data.compounds.map((compound, index) => (
                                                <div key={compound.key} className="space-y-3 rounded-lg border p-3">
                                                    <div className="flex items-center justify-between">
                                                        <p className="text-sm font-medium">Obat Racik #{index + 1}</p>
                                                        <Button
                                                            type="button"
                                                            size="xs"
                                                            variant="outline"
                                                            onClick={() => removeCompound(compound.key)}
                                                        >
                                                            <Trash2 className="mr-1 size-3.5 text-destructive" />
                                                            Hapus Racikan
                                                        </Button>
                                                    </div>
                                                    <Table>
                                                        <TableHeader>
                                                            <TableRow>
                                                                <TableHead>Nama Obat</TableHead>
                                                                <TableHead className="w-28">Jumlah</TableHead>
                                                                <TableHead className="w-12" />
                                                            </TableRow>
                                                        </TableHeader>
                                                        <TableBody>
                                                            {compound.items.map((item) => (
                                                                <TableRow key={item.key}>
                                                                    <TableCell>
                                                                        <MedicationPicker
                                                                            medications={medications}
                                                                            medicationId={item.medication_id}
                                                                            name={item.name}
                                                                            onChange={(med, text) =>
                                                                                updateCompoundItem(
                                                                                    compound.key,
                                                                                    item.key,
                                                                                    {
                                                                                        medication_id: med?.id ?? null,
                                                                                        name: med?.brand_name ?? text,
                                                                                    },
                                                                                )
                                                                            }
                                                                        />
                                                                    </TableCell>
                                                                    <TableCell>
                                                                        <Input
                                                                            type="number"
                                                                            step="0.1"
                                                                            value={item.quantity}
                                                                            onChange={(e) =>
                                                                                updateCompoundItem(
                                                                                    compound.key,
                                                                                    item.key,
                                                                                    {
                                                                                        quantity: e.target.value,
                                                                                    },
                                                                                )
                                                                            }
                                                                        />
                                                                    </TableCell>
                                                                    <TableCell>
                                                                        <Button
                                                                            type="button"
                                                                            size="icon-xs"
                                                                            variant="ghost"
                                                                            onClick={() =>
                                                                                removeCompoundItem(
                                                                                    compound.key,
                                                                                    item.key,
                                                                                )
                                                                            }
                                                                        >
                                                                            <Trash2 className="size-3.5 text-destructive" />
                                                                        </Button>
                                                                    </TableCell>
                                                                </TableRow>
                                                            ))}
                                                        </TableBody>
                                                    </Table>
                                                    <Button
                                                        type="button"
                                                        size="xs"
                                                        variant="outline"
                                                        onClick={() => addCompoundItem(compound.key)}
                                                    >
                                                        <Plus className="mr-1 size-3.5" />
                                                        Tambah Obat
                                                    </Button>
                                                    <div className="grid gap-4 sm:grid-cols-2">
                                                        <FormField label="M.F.Pulv No." htmlFor={`mf_${compound.key}`}>
                                                            <Input
                                                                id={`mf_${compound.key}`}
                                                                type="number"
                                                                value={compound.mf_pulv}
                                                                onChange={(e) =>
                                                                    updateCompound(compound.key, {
                                                                        mf_pulv: e.target.value,
                                                                    })
                                                                }
                                                            />
                                                        </FormField>
                                                        <FormField label="Signa" htmlFor={`signa_${compound.key}`}>
                                                            <Input
                                                                id={`signa_${compound.key}`}
                                                                value={compound.signa}
                                                                onChange={(e) =>
                                                                    updateCompound(compound.key, {
                                                                        signa: e.target.value,
                                                                    })
                                                                }
                                                            />
                                                        </FormField>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <Button type="button" disabled={processing} onClick={() => submit('finish')}>
                                            {processing ? 'Menyimpan...' : 'Simpan & Selesai Periksa'}
                                        </Button>
                                    </div>
                                </TabsContent>
                            )}
                        </Tabs>
                    </CardContent>
                </Card>
            </div>

            <Sheet open={detailSheetOpen} onOpenChange={setDetailSheetOpen}>
                <SheetContent side="right" className="overflow-y-auto sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>Detail Pasien</SheetTitle>
                        <SheetDescription>Informasi lengkap identitas pasien.</SheetDescription>
                    </SheetHeader>
                    {activePatient && (
                        <div className="space-y-3 px-4 text-sm">
                            <div className="space-y-2 rounded-lg border p-3">
                                <p>
                                    <span className="text-muted-foreground">No. RM:</span>{' '}
                                    <span className="font-mono font-medium">{activePatient.mr}</span>
                                </p>
                                <p>
                                    <span className="text-muted-foreground">Nama:</span>{' '}
                                    <span className="font-medium">{activePatient.name}</span>
                                </p>
                                <p>
                                    <span className="text-muted-foreground">NIK:</span> {activePatient.nik ?? '-'}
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

            <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
                <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-5xl">
                    <DialogHeader>
                        <DialogTitle>Riwayat Rekam Medis — {activePatient?.name}</DialogTitle>
                        <DialogDescription>Daftar rekam medis pasien ({activePatient?.mr}).</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3">
                        {ownHistory.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Belum ada riwayat rekam medis untuk pasien ini.
                            </p>
                        ) : (
                            ownHistory.map((item) => (
                                <div key={item.id} className="rounded-lg border p-3 text-sm">
                                    <div className="mb-2 flex items-center justify-between">
                                        <span className="font-medium">
                                            {format(new Date(item.created_at), 'dd MMMM yyyy', {
                                                locale: idLocale,
                                            })}
                                        </span>
                                        <Button
                                            size="xs"
                                            variant="outline"
                                            nativeButton={false}
                                            render={<Link href={`/medical-records/${item.id}`} />}
                                        >
                                            Lihat
                                        </Button>
                                    </div>
                                    <div className="grid gap-2 sm:grid-cols-2">
                                        <p>
                                            <span className="text-muted-foreground">Keluhan: </span>
                                            {item.chief_complaint || '-'}
                                        </p>
                                        <p>
                                            <span className="text-muted-foreground">S: </span>
                                            {item.anamnesis || '-'}
                                        </p>
                                        <p>
                                            <span className="text-muted-foreground">O: </span>
                                            {item.physical_exam || '-'}
                                        </p>
                                        <p>
                                            <span className="text-muted-foreground">A: </span>
                                            {item.assessment || '-'}
                                        </p>
                                        <p>
                                            <span className="text-muted-foreground">P: </span>
                                            {item.plan || '-'}
                                        </p>
                                        <p>
                                            <span className="text-muted-foreground">Diagnosis: </span>
                                            {(item.diagnoses ?? []).map((d) => d.name).join(', ') || '-'}
                                        </p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}

function MedicationPicker({
    medications,
    medicationId,
    name,
    onChange,
}: {
    medications: Medication[];
    medicationId: number | null;
    name: string;
    onChange: (med: Medication | null, text: string) => void;
}) {
    const matched = medications.find((m) => m.id === medicationId) ?? null;

    return (
        <Combobox
            items={medications}
            value={matched}
            onValueChange={(med) => onChange(med ?? null, med?.brand_name ?? '')}
            itemToStringLabel={(m) => m.brand_name}
            itemToStringValue={(m) => String(m.id)}
            filter={(m, query) => {
                const q = query.trim().toLowerCase();
                if (!q) return true;
                return m.brand_name.toLowerCase().includes(q) || (m.generic_name ?? '').toLowerCase().includes(q);
            }}
        >
            <ComboboxInput
                className="w-full"
                placeholder="Pilih stok atau ketik nama obat..."
                value={name}
                showClear={Boolean(name)}
                onChange={(e) => {
                    const text = e.target.value;
                    const med = medications.find((m) => m.brand_name.toLowerCase() === text.toLowerCase()) ?? null;
                    onChange(med, text);
                }}
            />
            <ComboboxContent className="empty:hidden">
                <ComboboxEmpty>Obat tidak ditemukan.</ComboboxEmpty>
                <ComboboxList>
                    {(m: Medication) => (
                        <ComboboxItem key={m.id} value={m}>
                            <span className="flex-1 truncate">{m.brand_name}</span>
                            <span className="text-xs text-muted-foreground">Stok: {m.stock}</span>
                        </ComboboxItem>
                    )}
                </ComboboxList>
            </ComboboxContent>
        </Combobox>
    );
}

interface DiagnosisChoice {
    key: string;
    code: string;
    name: string;
    custom: boolean;
}

function diagnosisKey(code: string, name: string): string {
    return `${code.trim()}||${name.trim().toLowerCase()}`;
}

function diagnosisLabel(code: string, name: string): string {
    return code.trim() ? `${code.trim()} - ${name.trim()}` : name.trim();
}

function DiagnosisPicker({
    label,
    placeholder,
    selected,
    onChange,
}: {
    label: string;
    placeholder: string;
    selected: DiagnosisRow[];
    onChange: (rows: DiagnosisRow[]) => void;
}) {
    const anchor = useComboboxAnchor();
    const [query, setQuery] = useState('');
    const diagnoses = useRemoteSearch<DiagnosisOption>('/diagnoses/search', query);

    const choiceMap = useMemo(() => {
        const choices = new Map<string, DiagnosisChoice>();
        for (const d of diagnoses) {
            const key = diagnosisKey(d.code, d.name);
            if (!choices.has(key)) {
                choices.set(key, { key, code: d.code, name: d.name, custom: false });
            }
        }
        for (const d of selected) {
            const key = diagnosisKey(d.code, d.name);
            if (!choices.has(key)) {
                choices.set(key, { key, code: d.code, name: d.name, custom: true });
            }
        }
        const trimmed = query.trim();
        if (trimmed) {
            const exact = Array.from(choices.values()).some(
                (c) =>
                    c.code.toLowerCase() === trimmed.toLowerCase() ||
                    c.name.toLowerCase() === trimmed.toLowerCase() ||
                    diagnosisLabel(c.code, c.name).toLowerCase() === trimmed.toLowerCase(),
            );
            if (!exact) {
                const key = diagnosisKey('', trimmed);
                if (!choices.has(key)) {
                    choices.set(key, { key, code: '', name: trimmed, custom: true });
                }
            }
        }
        return choices;
    }, [diagnoses, selected, query]);

    const items = useMemo(() => Array.from(choiceMap.keys()), [choiceMap]);
    const selectedKeys = useMemo(() => selected.map((d) => diagnosisKey(d.code, d.name)), [selected]);

    function labelFor(key: string): string {
        const choice = choiceMap.get(key);
        return choice ? diagnosisLabel(choice.code, choice.name) : key;
    }

    function handleValueChange(keys: string[] | null) {
        const next: DiagnosisRow[] = [];
        for (const key of keys ?? []) {
            const choice = choiceMap.get(key);
            if (!choice) continue;
            if (next.some((r) => diagnosisKey(r.code, r.name) === key)) continue;
            next.push({
                code: choice.code,
                name: choice.name,
                type: 'primary',
            });
        }
        setQuery('');
        onChange(next);
    }

    function clearAll() {
        setQuery('');
        onChange([]);
    }

    return (
        <div className="space-y-2">
            <Label>{label}</Label>
            <Combobox
                multiple
                autoHighlight
                items={items}
                value={selectedKeys}
                onValueChange={handleValueChange}
                inputValue={query}
                onInputValueChange={(value) => setQuery(value)}
                itemToStringLabel={labelFor}
                filter={(key, value) => {
                    const q = value.trim().toLowerCase();
                    if (!q) return true;
                    const choice = choiceMap.get(String(key));
                    if (!choice) return String(key).toLowerCase().includes(q);
                    return !choice.custom || diagnosisLabel(choice.code, choice.name).toLowerCase().includes(q);
                }}
            >
                <ComboboxChips ref={anchor} className="w-full max-w-xl">
                    <ComboboxValue>
                        {(values) => (
                            <Fragment>
                                {(values as string[]).map((value) => (
                                    <ComboboxChip key={value}>{labelFor(value)}</ComboboxChip>
                                ))}
                                <ComboboxChipsInput placeholder={placeholder} />
                            </Fragment>
                        )}
                    </ComboboxValue>
                    {selected.length > 0 && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            className="ml-auto shrink-0"
                            title="Hapus semua diagnosis"
                            onClick={clearAll}
                        >
                            <X className="size-3.5" />
                        </Button>
                    )}
                </ComboboxChips>
                <ComboboxContent anchor={anchor}>
                    <ComboboxEmpty>Ketik kode atau nama diagnosis.</ComboboxEmpty>
                    <ComboboxList>
                        {(key: string) => {
                            const choice = choiceMap.get(key);
                            if (!choice) return null;
                            return (
                                <ComboboxItem key={key} value={key}>
                                    {choice.code ? (
                                        <span className="font-mono text-xs text-muted-foreground">{choice.code}</span>
                                    ) : null}
                                    <span className="truncate">{choice.name}</span>
                                    {choice.custom && (
                                        <Badge variant="outline" className="ml-auto text-[10px]">
                                            Teks Bebas
                                        </Badge>
                                    )}
                                </ComboboxItem>
                            );
                        }}
                    </ComboboxList>
                </ComboboxContent>
            </Combobox>
        </div>
    );
}
