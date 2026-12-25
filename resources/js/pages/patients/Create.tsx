import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';

import { FormField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AppLayout } from '@/layouts/app/app-layout';
import type { ClinicMember } from '@/types';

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

export default function PatientsCreate({ members = [] }: { members?: ClinicMember[] }) {
    const doctorItems = [
        { value: '', label: '-- Pilih Dokter --' },
        ...members.map((m) => ({
            value: String(m.user_id),
            label: m.user?.name ?? `User #${m.user_id}`,
        })),
    ];

    const { data, setData, post, processing, errors, reset, transform } = useForm({
        mr: '',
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
        doctor_id: '',
        visit_date: todayYMD(),
        notes: '',
    });

    function submit(addToQueue: boolean) {
        transform((form) => ({
            mr: form.mr,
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
            onSuccess: () => reset(),
        });
    }

    return (
        <AppLayout
            title="Tambah Pasien"
            breadcrumbs={[{ title: 'Pasien', href: '/patients' }, { title: 'Tambah Pasien' }]}
        >
            <div className="max-w-3xl space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h1 className="text-2xl font-semibold tracking-tight">Registrasi Pasien Baru</h1>
                    <Button variant="outline" nativeButton={false} render={<Link href="/patients" />}>
                        <ArrowLeft />
                        Kembali
                    </Button>
                </div>
                <Card>
                    <CardContent>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                submit(false);
                            }}
                            className="space-y-4"
                        >
                            <div className="grid gap-4 sm:grid-cols-2">
                                <FormField
                                    label="No. Rekam Medis"
                                    htmlFor="mr"
                                    error={errors.mr}
                                    description="Kosongkan untuk dibuat otomatis."
                                >
                                    <Input
                                        id="mr"
                                        value={data.mr}
                                        onChange={(e) => setData('mr', e.target.value)}
                                        placeholder="Otomatis"
                                    />
                                </FormField>
                                <FormField label="No. NIK" htmlFor="nik" error={errors.nik}>
                                    <Input
                                        id="nik"
                                        value={data.nik}
                                        onChange={(e) => setData('nik', e.target.value)}
                                        placeholder="16 digit NIK"
                                    />
                                </FormField>
                            </div>

                            <FormField label="Nama Lengkap" htmlFor="name" error={errors.name}>
                                <Input
                                    id="name"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    required
                                />
                            </FormField>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <FormField label="Jenis Kelamin" htmlFor="gender" error={errors.gender}>
                                    <Select
                                        items={genderItems}
                                        value={data.gender}
                                        onValueChange={(val) => setData('gender', val ?? '')}
                                    >
                                        <SelectTrigger id="gender" className="w-full">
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
                                <FormField label="Tanggal Lahir" htmlFor="birth_date" error={errors.birth_date}>
                                    <Input
                                        id="birth_date"
                                        required
                                        type="date"
                                        value={data.birth_date}
                                        onChange={(e) => setData('birth_date', e.target.value)}
                                    />
                                </FormField>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <FormField label="No. Telepon" htmlFor="phone" error={errors.phone}>
                                    <Input
                                        id="phone"
                                        value={data.phone}
                                        onChange={(e) => setData('phone', e.target.value)}
                                        placeholder="08..."
                                    />
                                </FormField>
                                <FormField label="Email" htmlFor="email" error={errors.email}>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                    />
                                </FormField>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <FormField label="Pekerjaan" htmlFor="occupation" error={errors.occupation}>
                                    <Input
                                        id="occupation"
                                        value={data.occupation}
                                        onChange={(e) => setData('occupation', e.target.value)}
                                    />
                                </FormField>
                                <FormField
                                    label="Penanggung Jawab"
                                    htmlFor="guardian_name"
                                    error={errors.guardian_name}
                                >
                                    <Input
                                        id="guardian_name"
                                        value={data.guardian_name}
                                        onChange={(e) => setData('guardian_name', e.target.value)}
                                    />
                                </FormField>
                            </div>

                            <FormField label="Alamat" htmlFor="address" error={errors.address}>
                                <Textarea
                                    id="address"
                                    rows={2}
                                    value={data.address}
                                    onChange={(e) => setData('address', e.target.value)}
                                />
                            </FormField>

                            <FormField label="Riwayat Alergi" htmlFor="allergies" error={errors.allergies}>
                                <Textarea
                                    id="allergies"
                                    rows={2}
                                    value={data.allergies}
                                    onChange={(e) => setData('allergies', e.target.value)}
                                />
                            </FormField>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <FormField label="Dokter Pemeriksa" htmlFor="doctor_id" error={errors.doctor_id}>
                                    <Select
                                        items={doctorItems}
                                        value={data.doctor_id}
                                        onValueChange={(val) => setData('doctor_id', val ?? '')}
                                    >
                                        <SelectTrigger id="doctor_id" className="w-full">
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
                                <FormField label="Tanggal Kunjungan" htmlFor="visit_date" error={errors.visit_date}>
                                    <Input
                                        id="visit_date"
                                        type="date"
                                        value={data.visit_date}
                                        onChange={(e) => setData('visit_date', e.target.value)}
                                    />
                                </FormField>
                            </div>

                            <FormField label="Foto Pasien" htmlFor="photo" error={errors.photo}>
                                <Input
                                    id="photo"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setData('photo', e.target.files?.[0] ?? null)}
                                />
                            </FormField>

                            <FormField label="Keluhan Awal / Catatan" htmlFor="notes" error={errors.notes}>
                                <Textarea
                                    id="notes"
                                    rows={2}
                                    value={data.notes}
                                    onChange={(e) => setData('notes', e.target.value)}
                                />
                            </FormField>

                            <div className="flex flex-wrap gap-2">
                                <Button type="submit" disabled={processing}>
                                    {processing ? 'Menyimpan...' : 'Simpan'}
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={processing}
                                    onClick={() => submit(true)}
                                >
                                    {processing ? 'Menyimpan...' : 'Simpan dan Tambahkan ke Antrian'}
                                </Button>
                                <Button variant="outline" nativeButton={false} render={<Link href="/patients" />}>
                                    Batal
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
