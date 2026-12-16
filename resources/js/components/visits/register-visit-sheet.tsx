import { useForm, usePage } from '@inertiajs/react';
import * as React from 'react';

import { FormField } from '@/components/common/form-field';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
} from '@/components/ui/combobox';
import { Input } from '@/components/ui/input';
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
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import type { ClinicMember, Patient, SharedProps } from '@/types';

interface RegisterVisitSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    patients: Patient[];
    doctors: ClinicMember[];
}

function todayYMD(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function patientLabel(patient: Patient | null): string {
    if (!patient) return '';
    return `${patient.mr} — ${patient.name}`;
}

export function RegisterVisitSheet({
    open,
    onOpenChange,
    patients,
    doctors,
}: RegisterVisitSheetProps) {
    const { props } = usePage<SharedProps>();
    const currentUser = props.auth?.user;

    const defaultDoctorId = React.useMemo(() => {
        if (currentUser && doctors.some((d) => d.user_id === currentUser.id)) {
            return String(currentUser.id);
        }
        return '';
    }, [currentUser, doctors]);

    const doctorItems = React.useMemo(
        () => [
            { value: '', label: '-- Pilih Dokter --' },
            ...doctors.map((d) => ({
                value: String(d.user_id),
                label: d.user?.name ?? `User #${d.user_id}`,
            })),
        ],
        [doctors],
    );

    const [query, setQuery] = React.useState('');
    const [results, setResults] = React.useState<Patient[]>(patients.slice(0, 20));
    const [selectedPatient, setSelectedPatient] = React.useState<Patient | null>(null);

    const { data, setData, post, processing, errors, reset, clearErrors, transform } = useForm({
        patient_id: '',
        doctor_id: defaultDoctorId,
        visit_date: todayYMD(),
        notes: '',
    });

    React.useEffect(() => {
        if (open) {
            setData('patient_id', '');
            setData('doctor_id', defaultDoctorId);
            setData('visit_date', todayYMD());
            setData('notes', '');
            setSelectedPatient(null);
            setQuery('');
            setResults(patients.slice(0, 20));
            clearErrors();
        }
    }, [open, defaultDoctorId]);

    React.useEffect(() => {
        if (!open) return;

        const trimmed = query.trim();
        if (selectedPatient && trimmed === patientLabel(selectedPatient)) {
            setResults([selectedPatient]);
            return;
        }
        if (trimmed.length < 2) {
            setResults(patients.slice(0, 20));
            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            try {
                const res = await fetch(`/patients/search?q=${encodeURIComponent(trimmed)}`, {
                    signal: controller.signal,
                    headers: { Accept: 'application/json' },
                });
                if (!res.ok) return;
                const rows = (await res.json()) as Patient[];
                setResults(Array.isArray(rows) ? rows : []);
            } catch {
                // ignore aborted requests
            }
        }, 250);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [query, open, patients, selectedPatient]);

    function handleValueChange(patient: Patient | null) {
        setSelectedPatient(patient);
        setData('patient_id', patient ? String(patient.id) : '');
        setQuery(patientLabel(patient));
        clearErrors();
    }

    function handleInputValueChange(value: string) {
        if (selectedPatient && value === patientLabel(selectedPatient)) {
            return;
        }
        if (selectedPatient) {
            setSelectedPatient(null);
            setData('patient_id', '');
        }
        setQuery(value);
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!selectedPatient) {
            return;
        }
        transform((form) => ({
            patient_id: Number(form.patient_id),
            doctor_id: form.doctor_id ? Number(form.doctor_id) : null,
            visit_date: form.visit_date,
            notes: form.notes,
        }));
        post('/visits', {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setSelectedPatient(null);
                setQuery('');
                onOpenChange(false);
            },
        });
    }

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent side="right" className="overflow-y-auto sm:max-w-lg">
                <SheetHeader>
                    <SheetTitle>Pendaftaran Pasien Lama</SheetTitle>
                </SheetHeader>

                <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4 px-4 pb-6">
                    <FormField label="Dokter Pemeriksa" htmlFor="old_doctor_id" error={errors.doctor_id}>
                        <Select
                            items={doctorItems}
                            value={data.doctor_id}
                            onValueChange={(val) => setData('doctor_id', val ?? '')}
                        >
                            <SelectTrigger id="old_doctor_id" className="w-full">
                                <SelectValue placeholder="-- Pilih Dokter --" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    {doctorItems.map((item) => (
                                        <SelectItem key={item.value} value={item.value}>
                                            {item.label}
                                        </SelectItem>
                                    ))}
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </FormField>

                    <FormField
                        label="Cari Pasien (No RM / Nama / Alamat)"
                        htmlFor="old_patient_search"
                        error={errors.patient_id}
                    >
                        <Combobox
                            items={results}
                            value={selectedPatient}
                            onValueChange={handleValueChange}
                            inputValue={query}
                            onInputValueChange={handleInputValueChange}
                            itemToStringLabel={(patient: Patient) => patientLabel(patient)}
                            itemToStringValue={(patient: Patient) => String(patient.id)}
                            filter={() => true}
                            autoHighlight
                        >
                            <ComboboxInput
                                id="old_patient_search"
                                className="w-full"
                                placeholder="Ketik No. RM, nama, atau alamat..."
                                showClear={Boolean(selectedPatient || query)}
                            />
                            <ComboboxContent>
                                <ComboboxEmpty>
                                    Pasien tidak ditemukan. Gunakan menu Pasien Baru bila pasien
                                    belum terdaftar.
                                </ComboboxEmpty>
                                <ComboboxList>
                                    {(patient: Patient) => (
                                        <ComboboxItem key={patient.id} value={patient}>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate font-medium">
                                                    <span className="font-mono">{patient.mr}</span> —{' '}
                                                    {patient.name}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {patient.address || 'Alamat belum diisi'}
                                                </p>
                                            </div>
                                        </ComboboxItem>
                                    )}
                                </ComboboxList>
                            </ComboboxContent>
                        </Combobox>
                    </FormField>

                    {selectedPatient && (
                        <div className="flex items-center justify-between gap-2 rounded-lg border p-3 text-xs">
                            <div className="min-w-0">
                                <p className="truncate font-medium">
                                    {selectedPatient.name}
                                </p>
                                <p className="truncate text-muted-foreground">
                                    {selectedPatient.address || 'Alamat belum diisi'}
                                </p>
                            </div>
                            <Badge variant="secondary" className="shrink-0 font-mono">
                                {selectedPatient.mr}
                            </Badge>
                        </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2">
                        <FormField label="Tanggal Kunjungan" htmlFor="old_visit_date" error={errors.visit_date}>
                            <Input
                                id="old_visit_date"
                                type="date"
                                value={data.visit_date}
                                onChange={(e) => setData('visit_date', e.target.value)}
                                required
                            />
                        </FormField>
                    </div>

                    <FormField label="Keluhan Awal / Catatan" htmlFor="old_notes" error={errors.notes}>
                        <Textarea
                            id="old_notes"
                            rows={2}
                            value={data.notes}
                            onChange={(e) => setData('notes', e.target.value)}
                        />
                    </FormField>

                    <SheetFooter className="px-0">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={processing}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={processing || !selectedPatient}>
                            {processing ? 'Mendaftarkan...' : 'Daftarkan Antrian'}
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
