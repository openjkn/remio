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

const genderItems = [
    { value: 'Laki-Laki', label: 'Laki-Laki' },
    { value: 'Perempuan', label: 'Perempuan' },
];

export default function PatientsCreate() {
    return (
        <AppLayout
            title="Tambah Pasien"
            breadcrumbs={[
                { title: 'Beranda', href: '/dashboard' },
                { title: 'Pasien', href: '/patients' },
                { title: 'Tambah Pasien' },
            ]}
        >
            <Card className="max-w-3xl">
                <CardHeader>
                    <CardTitle>Registrasi Pasien Baru</CardTitle>
                </CardHeader>
                <CardContent>
                    <Form action="/patients" method="post" className="space-y-4">
                        {({ errors, processing }) => (
                            <>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <FormField
                                        label="No. Rekam Medis"
                                        htmlFor="mr"
                                        error={errors.mr}
                                        description="Kosongkan untuk dibuat otomatis."
                                    >
                                        <Input id="mr" name="mr" placeholder="Otomatis" />
                                    </FormField>

                                    <FormField label="No. NIK" htmlFor="nik" error={errors.nik}>
                                        <Input id="nik" name="nik" placeholder="16 digit NIK" />
                                    </FormField>
                                </div>

                                <FormField label="Nama Lengkap" htmlFor="name" error={errors.name}>
                                    <Input id="name" name="name" required placeholder="Nama pasien" />
                                </FormField>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <FormField
                                        label="Jenis Kelamin"
                                        htmlFor="gender"
                                        error={errors.gender}
                                    >
                                        <Select name="gender" defaultValue="Laki-Laki" items={genderItems}>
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
                                        <Input id="birth_date" name="birth_date" type="date" />
                                    </FormField>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <FormField label="No. Telepon" htmlFor="phone" error={errors.phone}>
                                        <Input id="phone" name="phone" placeholder="08..." />
                                    </FormField>

                                    <FormField label="Email" htmlFor="email" error={errors.email}>
                                        <Input id="email" name="email" type="email" />
                                    </FormField>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <FormField
                                        label="Pekerjaan"
                                        htmlFor="occupation"
                                        error={errors.occupation}
                                    >
                                        <Input id="occupation" name="occupation" />
                                    </FormField>

                                    <FormField
                                        label="Penanggung Jawab"
                                        htmlFor="guardian_name"
                                        error={errors.guardian_name}
                                    >
                                        <Input id="guardian_name" name="guardian_name" />
                                    </FormField>
                                </div>

                                <FormField label="Alamat" htmlFor="address" error={errors.address}>
                                    <Textarea id="address" name="address" rows={2} />
                                </FormField>

                                <FormField label="Riwayat Alergi" htmlFor="allergies" error={errors.allergies}>
                                    <Textarea id="allergies" name="allergies" rows={2} />
                                </FormField>

                                <div className="flex gap-2">
                                    <Button type="submit" disabled={processing}>
                                        {processing ? 'Menyimpan...' : 'Simpan Pasien'}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        nativeButton={false}
                                        render={<Link href="/patients" />}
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
