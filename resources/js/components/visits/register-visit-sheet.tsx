import { useForm, usePage } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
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
import { Separator } from '@/components/ui/separator';
import {
    Sheet,
    SheetContent,
    SheetDescription,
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

const genderItems = [
    { value: '', label: '-- Pilih --' },
    { value: 'L', label: 'Laki-laki' },
    { value: 'P', label: 'Perempuan' },
];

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
            { value: '', label: '-- Bebas / Pilih Nanti --' },
            ...doctors.map((d) => ({
                value: String(d.user_id),
                label: d.user?.name ?? `User #${d.user_id}`,
            })),
        ],
        [doctors],
    );

    const todayStr = React.useMemo(() => new Date().toISOString().slice(0, 10), []);

    const [selectedPatient, setSelectedPatient] = React.useState<Patient | null>(null);

    const { data, setData, post, processing, errors, reset, clearErrors, transform } = useForm({
        patient_id: '' as string,
        doctor_id: defaultDoctorId,
        visit_date: todayStr,
        notes: '',
        name: '',
        nik: '',
        birth_date: '',
        gender: '',
        phone: '',
        address: '',
    });

    React.useEffect(() => {
        if (open) {
            setData('doctor_id', defaultDoctorId);
            setData('visit_date', todayStr);
        }
    }, [open, defaultDoctorId, todayStr]);

    function handlePatientChange(patient: Patient | null) {
        setSelectedPatient(patient);
        if (!patient) {
            setData((prev) => ({
                ...prev,
                patient_id: '',
                name: '',
                nik: '',
                birth_date: '',
                gender: '',
                phone: '',
                address: '',
            }));
            clearErrors();
            return;
        }
        setData((prev) => ({
            ...prev,
            patient_id: String(patient.id),
            name: patient.name ?? '',
            nik: patient.nik ?? '',
            birth_date: patient.birth_date ? patient.birth_date.slice(0, 10) : '',
            gender: patient.gender ?? '',
            phone: patient.phone ?? '',
            address: patient.address ?? '',
        }));
        clearErrors();
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        transform((form) => ({
            patient_id: form.patient_id ? Number(form.patient_id) : null,
            doctor_id: form.doctor_id ? Number(form.doctor_id) : null,
            visit_date: form.visit_date,
            notes: form.notes,
            name: form.name,
            nik: form.nik,
            birth_date: form.birth_date,
            gender: form.gender,
            phone: form.phone,
            address: form.address,
        }));
        post('/visits', {
            preserveScroll: true,
            onSuccess: () => {
                setSelectedPatient(null);
                reset();
                onOpenChange(false);
            },
        });
    }

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent side="right" className="overflow-y-auto sm:max-w-lg">
                <SheetHeader>
                    <SheetTitle>Pendaftaran Pasien</SheetTitle>
                    <SheetDescription>
                        Cari pasien lama berdasarkan No. RM, nama, atau alamat, atau isi form untuk
                        mendaftarkan pasien baru sekaligus ke antrian.
                    </SheetDescription>
                </SheetHeader>

                <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4 px-4 pb-6">
                    <FormField label="Dokter Pemeriksa" htmlFor="reg_doctor_id" error={errors.doctor_id}>
                        <Select
                            items={doctorItems}
                            value={data.doctor_id}
                            onValueChange={(val) => setData('doctor_id', val ?? '')}
                        >
                            <SelectTrigger id="reg_doctor_id" className="w-full">
                                <SelectValue placeholder="-- Bebas / Pilih Nanti --" />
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

                    <FormField label="Cari Pasien Lama" htmlFor="reg_patient_combo">
                        <Combobox
                            items={patients}
                            value={selectedPatient}
                            onValueChange={handlePatientChange}
                            itemToStringLabel={(item) => `${item.mr} — ${item.name}`}
                            itemToStringValue={(item) => String(item.id)}
                            filter={(item, query) => {
                                const q = query.trim().toLowerCase();
                                if (!q) return true;
                                return (
                                    item.mr.toLowerCase().includes(q) ||
                                    item.name.toLowerCase().includes(q) ||
                                    (item.address ?? '').toLowerCase().includes(q)
                                );
                            }}
                        >
                            <ComboboxInput
                                id="reg_patient_combo"
                                className="w-full"
                                placeholder="Cari No. RM, nama, atau alamat..."
                                showClear={Boolean(selectedPatient)}
                            />
                            <ComboboxContent>
                                <ComboboxEmpty>
                                    Pasien tidak ditemukan. Isi form pasien baru di bawah.
                                </ComboboxEmpty>
                                <ComboboxList>
                                    {(item: Patient) => (
                                        <ComboboxItem key={item.id} value={item}>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium">
                                                    {item.mr} — {item.name}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {item.address || 'Alamat belum diisi'}
                                                </p>
                                            </div>
                                        </ComboboxItem>
                                    )}
                                </ComboboxList>
                            </ComboboxContent>
                        </Combobox>
                    </FormField>

                    <Separator />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium">
                            {selectedPatient ? 'Data Pasien Lama' : 'Data Pasien Baru'}
                        </p>
                        {selectedPatient ? (
                            <div className="flex items-center gap-2">
                                <Badge variant="default">Pasien Lama &middot; {selectedPatient.mr}</Badge>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    onClick={() => handlePatientChange(null)}
                                >
                                    Reset ke Pasien Baru
                                </Button>
                            </div>
                        ) : (
                            <Badge variant="outline">
                                <UserPlus className="mr-1 size-3" />
                                Pasien Baru
                            </Badge>
                        )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <FormField label="Nama Lengkap" htmlFor="reg_name" error={errors.name}>
                            <Input
                                id="reg_name"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                readOnly={Boolean(selectedPatient)}
                                required={!selectedPatient}
                            />
                        </FormField>

                        <FormField label="NIK" htmlFor="reg_nik" error={errors.nik}>
                            <Input
                                id="reg_nik"
                                value={data.nik}
                                onChange={(e) => setData('nik', e.target.value)}
                                readOnly={Boolean(selectedPatient)}
                                placeholder="16 digit NIK"
                            />
                        </FormField>

                        <FormField label="Tanggal Lahir" htmlFor="reg_birth_date" error={errors.birth_date}>
                            <Input
                                id="reg_birth_date"
                                type="date"
                                value={data.birth_date}
                                onChange={(e) => setData('birth_date', e.target.value)}
                                readOnly={Boolean(selectedPatient)}
                            />
                        </FormField>

                        <FormField label="Jenis Kelamin" htmlFor="reg_gender" error={errors.gender}>
                            <Select
                                items={genderItems}
                                value={data.gender}
                                onValueChange={(val) => setData('gender', val ?? '')}
                                disabled={Boolean(selectedPatient)}
                            >
                                <SelectTrigger id="reg_gender" className="w-full">
                                    <SelectValue placeholder="-- Pilih --" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        {genderItems.map((item) => (
                                            <SelectItem key={item.value} value={item.value}>
                                                {item.label}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </FormField>

                        <FormField label="No. Telepon" htmlFor="reg_phone" error={errors.phone}>
                            <Input
                                id="reg_phone"
                                value={data.phone}
                                onChange={(e) => setData('phone', e.target.value)}
                                readOnly={Boolean(selectedPatient)}
                                placeholder="08xxxxxxxxxx"
                            />
                        </FormField>

                        <FormField label="Tanggal Kunjungan" htmlFor="reg_visit_date" error={errors.visit_date}>
                            <Input
                                id="reg_visit_date"
                                type="date"
                                value={data.visit_date}
                                onChange={(e) => setData('visit_date', e.target.value)}
                            />
                        </FormField>
                    </div>

                    <FormField label="Alamat" htmlFor="reg_address" error={errors.address}>
                        <Textarea
                            id="reg_address"
                            rows={2}
                            value={data.address}
                            onChange={(e) => setData('address', e.target.value)}
                            readOnly={Boolean(selectedPatient)}
                        />
                    </FormField>

                    <FormField label="Keluhan Awal / Catatan" htmlFor="reg_notes" error={errors.notes}>
                        <Textarea
                            id="reg_notes"
                            rows={2}
                            value={data.notes}
                            onChange={(e) => setData('notes', e.target.value)}
                            placeholder="Keluhan singkat pasien..."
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
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Mendaftarkan...' : 'Daftarkan Antrian'}
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
