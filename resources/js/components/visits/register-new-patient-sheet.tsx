import { useForm, usePage } from '@inertiajs/react';
import * as React from 'react';

import { FormField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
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
import type { ClinicMember, SharedProps } from '@/types';

interface RegisterNewPatientSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    doctors: ClinicMember[];
}

const genderItems = [
    { value: 'Laki-Laki', label: 'Laki-Laki' },
    { value: 'Perempuan', label: 'Perempuan' },
];

function todayYMD(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function RegisterNewPatientSheet({
    open,
    onOpenChange,
    doctors,
}: RegisterNewPatientSheetProps) {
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

    const { data, setData, post, processing, errors, reset, clearErrors, transform } = useForm({
        name: '',
        nik: '',
        birth_date: '',
        gender: 'Laki-Laki',
        phone: '',
        email: '',
        occupation: '',
        guardian_name: '',
        address: '',
        allergies: '',
        photo: null as File | null,
        doctor_id: defaultDoctorId,
        visit_date: todayYMD(),
        notes: '',
    });

    React.useEffect(() => {
        if (open) {
            setData('doctor_id', defaultDoctorId);
            setData('visit_date', todayYMD());
            clearErrors();
        }
    }, [open, defaultDoctorId]);

    function submit(addToQueue: boolean) {
        if (!data.name.trim()) return;
        transform((form) => ({
            name: form.name,
            nik: form.nik,
            birth_date: form.birth_date,
            gender: form.gender,
            phone: form.phone,
            email: form.email,
            occupation: form.occupation,
            guardian_name: form.guardian_name,
            address: form.address,
            allergies: form.allergies,
            photo: form.photo,
            doctor_id: form.doctor_id ? Number(form.doctor_id) : null,
            visit_date: form.visit_date,
            notes: form.notes,
            add_to_queue: addToQueue,
        }));
        post('/patients', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onOpenChange(false);
            },
        });
    }

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent side="right" className="overflow-y-auto sm:max-w-xl">
                <SheetHeader>
                    <SheetTitle>Pendaftaran Pasien Baru</SheetTitle>
                </SheetHeader>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        submit(true);
                    }}
                    className="flex flex-1 flex-col gap-4 px-4 pb-6"
                >
                    <p className="text-xs text-muted-foreground">
                        No. Rekam Medis dibuat otomatis dengan format klinik + 6 digit urutan.
                    </p>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <FormField label="Nama Lengkap" htmlFor="new_name" error={errors.name}>
                            <Input
                                id="new_name"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                required
                            />
                        </FormField>
                        <FormField label="No. NIK" htmlFor="new_nik" error={errors.nik}>
                            <Input
                                id="new_nik"
                                value={data.nik}
                                onChange={(e) => setData('nik', e.target.value)}
                                placeholder="16 digit NIK"
                            />
                        </FormField>
                        <FormField label="Tanggal Lahir" htmlFor="new_birth_date" error={errors.birth_date}>
                            <Input
                                id="new_birth_date"
                                type="date"
                                value={data.birth_date}
                                onChange={(e) => setData('birth_date', e.target.value)}
                            />
                        </FormField>
                        <FormField label="Jenis Kelamin" htmlFor="new_gender" error={errors.gender}>
                            <Select
                                items={genderItems}
                                value={data.gender}
                                onValueChange={(val) => setData('gender', val ?? '')}
                            >
                                <SelectTrigger id="new_gender" className="w-full">
                                    <SelectValue placeholder="Pilih jenis kelamin" />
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
                        <FormField label="No. Telepon" htmlFor="new_phone" error={errors.phone}>
                            <Input
                                id="new_phone"
                                value={data.phone}
                                onChange={(e) => setData('phone', e.target.value)}
                            />
                        </FormField>
                        <FormField label="Email" htmlFor="new_email" error={errors.email}>
                            <Input
                                id="new_email"
                                type="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                            />
                        </FormField>
                        <FormField label="Pekerjaan" htmlFor="new_occupation" error={errors.occupation}>
                            <Input
                                id="new_occupation"
                                value={data.occupation}
                                onChange={(e) => setData('occupation', e.target.value)}
                            />
                        </FormField>
                        <FormField label="Penanggung Jawab" htmlFor="new_guardian" error={errors.guardian_name}>
                            <Input
                                id="new_guardian"
                                value={data.guardian_name}
                                onChange={(e) => setData('guardian_name', e.target.value)}
                            />
                        </FormField>
                    </div>

                    <FormField label="Alamat" htmlFor="new_address" error={errors.address}>
                        <Textarea
                            id="new_address"
                            rows={2}
                            value={data.address}
                            onChange={(e) => setData('address', e.target.value)}
                        />
                    </FormField>

                    <FormField label="Riwayat Alergi" htmlFor="new_allergies" error={errors.allergies}>
                        <Textarea
                            id="new_allergies"
                            rows={2}
                            value={data.allergies}
                            onChange={(e) => setData('allergies', e.target.value)}
                        />
                    </FormField>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <FormField label="Dokter Pemeriksa" htmlFor="new_doctor_id" error={errors.doctor_id}>
                            <Select
                                items={doctorItems}
                                value={data.doctor_id}
                                onValueChange={(val) => setData('doctor_id', val ?? '')}
                            >
                                <SelectTrigger id="new_doctor_id" className="w-full">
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
                        <FormField label="Tanggal Kunjungan" htmlFor="new_visit_date" error={errors.visit_date}>
                            <Input
                                id="new_visit_date"
                                type="date"
                                value={data.visit_date}
                                onChange={(e) => setData('visit_date', e.target.value)}
                            />
                        </FormField>
                    </div>

                    <FormField label="Foto Pasien" htmlFor="new_photo" error={errors.photo}>
                        <Input
                            id="new_photo"
                            type="file"
                            accept="image/*"
                            onChange={(e) => setData('photo', e.target.files?.[0] ?? null)}
                        />
                    </FormField>

                    <SheetFooter className="px-0 sm:justify-between">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={processing}
                        >
                            Batal
                        </Button>
                        <div className="flex flex-wrap gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={processing}
                                onClick={() => submit(false)}
                            >
                                {processing ? 'Menyimpan...' : 'Simpan'}
                            </Button>
                            <Button type="submit" disabled={processing}>
                                {processing ? 'Menyimpan...' : 'Simpan dan Tambahkan ke Antrian'}
                            </Button>
                        </div>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
