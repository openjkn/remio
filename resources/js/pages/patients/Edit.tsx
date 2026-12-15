import { Form, Link } from '@inertiajs/react';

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
import { Textarea } from '@/components/ui/textarea';
import { AppLayout } from '@/layouts/app/app-layout';
import type { Patient } from '@/types';

const genderItems = [
    { value: 'Laki-Laki', label: 'Laki-Laki' },
    { value: 'Perempuan', label: 'Perempuan' },
];

export default function PatientsEdit({ patient }: { patient: Patient }) {
    const birthDateValue = patient.birth_date ? patient.birth_date.slice(0, 10) : '';

    return (
        <AppLayout
            title={`Ubah Pasien - ${patient.name}`}
            breadcrumbs={[
                { title: 'Beranda', href: '/dashboard' },
                { title: 'Pasien', href: '/patients' },
                { title: patient.name, href: `/patients/${patient.id}` },
                { title: 'Ubah' },
            ]}
        >
            <Card className="max-w-3xl">
                <CardHeader>
                    <CardTitle>Ubah Data Pasien</CardTitle>
                </CardHeader>
                <CardContent>
                    <Form action={`/patients/${patient.id}`} method="patch" className="space-y-4">
                        {({ errors, processing }) => (
                            <>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <FormField label="No. Rekam Medis" htmlFor="mr" error={errors.mr}>
                                        <Input id="mr" name="mr" defaultValue={patient.mr} required />
                                    </FormField>

                                    <FormField label="No. NIK" htmlFor="nik" error={errors.nik}>
                                        <Input id="nik" name="nik" defaultValue={patient.nik ?? ''} />
                                    </FormField>
                                </div>

                                <FormField label="Nama Lengkap" htmlFor="name" error={errors.name}>
                                    <Input
                                        id="name"
                                        name="name"
                                        defaultValue={patient.name}
                                        required
                                    />
                                </FormField>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <FormField
                                        label="Jenis Kelamin"
                                        htmlFor="gender"
                                        error={errors.gender}
                                    >
                                        <Select
                                            name="gender"
                                            defaultValue={patient.gender ?? 'Laki-Laki'}
                                            items={genderItems}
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

                                    <FormField
                                        label="Tanggal Lahir"
                                        htmlFor="birth_date"
                                        error={errors.birth_date}
                                    >
                                        <Input
                                            id="birth_date"
                                            name="birth_date"
                                            type="date"
                                            defaultValue={birthDateValue}
                                        />
                                    </FormField>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <FormField label="No. Telepon" htmlFor="phone" error={errors.phone}>
                                        <Input
                                            id="phone"
                                            name="phone"
                                            defaultValue={patient.phone ?? ''}
                                        />
                                    </FormField>

                                    <FormField label="Email" htmlFor="email" error={errors.email}>
                                        <Input
                                            id="email"
                                            name="email"
                                            type="email"
                                            defaultValue={patient.email ?? ''}
                                        />
                                    </FormField>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <FormField
                                        label="Pekerjaan"
                                        htmlFor="occupation"
                                        error={errors.occupation}
                                    >
                                        <Input
                                            id="occupation"
                                            name="occupation"
                                            defaultValue={patient.occupation ?? ''}
                                        />
                                    </FormField>

                                    <FormField
                                        label="Penanggung Jawab"
                                        htmlFor="guardian_name"
                                        error={errors.guardian_name}
                                    >
                                        <Input
                                            id="guardian_name"
                                            name="guardian_name"
                                            defaultValue={patient.guardian_name ?? ''}
                                        />
                                    </FormField>
                                </div>

                                <FormField label="Alamat" htmlFor="address" error={errors.address}>
                                    <Textarea
                                        id="address"
                                        name="address"
                                        rows={2}
                                        defaultValue={patient.address ?? ''}
                                    />
                                </FormField>

                                <FormField
                                    label="Riwayat Alergi"
                                    htmlFor="allergies"
                                    error={errors.allergies}
                                >
                                    <Textarea
                                        id="allergies"
                                        name="allergies"
                                        rows={2}
                                        defaultValue={patient.allergies ?? ''}
                                    />
                                </FormField>

                                <div className="flex gap-2">
                                    <Button type="submit" disabled={processing}>
                                        {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        nativeButton={false}
                                        render={<Link href={`/patients/${patient.id}`} />}
                                    >
                                        Batal
                                    </Button>
                                </div>
                            </>
                        )}
                    </Form>
                </CardContent>
            </Card>
        </AppLayout>
    );
}
