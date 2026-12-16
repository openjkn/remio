import { Form, router } from '@inertiajs/react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { PaginationBar } from '@/components/common/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    NativeSelect,
    NativeSelectOption,
} from '@/components/ui/native-select';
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
import { Textarea } from '@/components/ui/textarea';
import { AppLayout } from '@/layouts/app/app-layout';
import type { ClinicOption, DoctorProfile, Paginated, Specialist } from '@/types';

interface DoctorsIndexProps {
    doctors: Paginated<DoctorProfile>;
    specialists: Specialist[];
    clinics: ClinicOption[];
    filters: { q?: string };
}

export default function AdminDoctors({
    doctors,
    specialists,
    clinics,
    filters,
}: DoctorsIndexProps) {
    const [q, setQ] = useState(filters.q ?? '');
    const [sheetOpen, setSheetOpen] = useState(false);
    const [editing, setEditing] = useState<DoctorProfile | null>(null);

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/admin/doctors', q ? { q } : {}, { preserveState: true, replace: true });
    }

    function openCreate() {
        setEditing(null);
        setSheetOpen(true);
    }

    function openEdit(doctor: DoctorProfile) {
        setEditing(doctor);
        setSheetOpen(true);
    }

    function handleDelete(doctor: DoctorProfile) {
        const label = doctor.user?.name ?? `#${doctor.id}`;
        if (!window.confirm(`Hapus profil dokter "${label}"?`)) return;
        router.delete(`/admin/doctors/${doctor.id}`, { preserveScroll: true });
    }

    return (
        <AppLayout title="Dokter" breadcrumbs={[{ title: 'Admin' }, { title: 'Dokter' }]}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Dokter</h1>
                        <p className="text-sm text-muted-foreground">
                            Direktori profil dokter dan spesialisasinya di platform.
                        </p>
                    </div>
                    <Button type="button" onClick={openCreate}>
                        <Plus />
                        Tambah Dokter
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <CardTitle className="text-base">Daftar Dokter</CardTitle>
                            <form onSubmit={handleSearch} className="flex w-full max-w-sm gap-2">
                                <Input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Cari nama, username, atau email..."
                                />
                                <Button type="submit" variant="outline" size="icon">
                                    <Search />
                                </Button>
                            </form>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-10">#</TableHead>
                                        <TableHead>Nama Lengkap</TableHead>
                                        <TableHead>No Telp</TableHead>
                                        <TableHead>No Telp 2</TableHead>
                                        <TableHead>Spesialis</TableHead>
                                        <TableHead>Alamat</TableHead>
                                        <TableHead className="w-24 text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {doctors.data.length === 0 ? (
                                        <TableRow>
                                            <TableCell
                                                colSpan={7}
                                                className="py-8 text-center text-muted-foreground"
                                            >
                                                Tidak ada data dokter ditemukan.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        doctors.data.map((doctor, index) => (
                                            <TableRow key={doctor.id}>
                                                <TableCell className="text-xs text-muted-foreground">
                                                    {(doctors.from ?? 1) + index}
                                                </TableCell>
                                                <TableCell>
                                                    <p className="font-medium">
                                                        {doctor.user?.name ?? `Dokter #${doctor.id}`}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {doctor.user?.email ?? '-'}
                                                    </p>
                                                </TableCell>
                                                <TableCell>{doctor.phone || '-'}</TableCell>
                                                <TableCell>{doctor.phone_alt || '-'}</TableCell>
                                                <TableCell>
                                                    {doctor.specialist ? (
                                                        <Badge variant="outline">
                                                            {doctor.specialist.name}
                                                        </Badge>
                                                    ) : (
                                                        '-'
                                                    )}
                                                </TableCell>
                                                <TableCell className="max-w-56 whitespace-normal break-words text-xs">
                                                    {doctor.address || '-'}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex justify-end gap-1.5">
                                                        <Button
                                                            size="icon-xs"
                                                            variant="outline"
                                                            title="Ubah"
                                                            onClick={() => openEdit(doctor)}
                                                        >
                                                            <Pencil />
                                                        </Button>
                                                        <Button
                                                            size="icon-xs"
                                                            variant="destructive"
                                                            title="Hapus profil dokter"
                                                            onClick={() => handleDelete(doctor)}
                                                        >
                                                            <Trash2 />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                        <PaginationBar
                            currentPage={doctors.current_page}
                            lastPage={doctors.last_page}
                            total={doctors.total}
                            from={doctors.from}
                            to={doctors.to}
                            prevPageUrl={doctors.prev_page_url}
                            nextPageUrl={doctors.next_page_url}
                        />
                    </CardContent>
                </Card>
            </div>

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetContent
                    side="right"
                    className="flex w-full flex-col overflow-hidden sm:max-w-2xl"
                >
                    <SheetHeader>
                        <SheetTitle>{editing ? 'Ubah Dokter' : 'Tambah Dokter'}</SheetTitle>
                        <SheetDescription>
                            {editing
                                ? 'Perbarui profil dan data akun dokter.'
                                : 'Buat akun dokter baru beserta profilnya.'}
                        </SheetDescription>
                    </SheetHeader>
                    <Form
                        key={editing ? `edit-${editing.id}` : 'create'}
                        action={editing ? `/admin/doctors/${editing.id}` : '/admin/doctors'}
                        method={editing ? 'patch' : 'post'}
                        resetOnSuccess={!editing}
                        onSuccess={() => setSheetOpen(false)}
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <FormField label="Nama Lengkap" htmlFor="doctor_name" error={errors.name}>
                                            <Input
                                                id="doctor_name"
                                                name="name"
                                                defaultValue={editing?.user?.name ?? ''}
                                                required
                                            />
                                        </FormField>
                                        {editing ? (
                                            <FormField label="Email" htmlFor="doctor_email" error={errors.email}>
                                                <Input
                                                    id="doctor_email"
                                                    name="email"
                                                    type="email"
                                                    defaultValue={editing.user?.email ?? ''}
                                                    required
                                                />
                                            </FormField>
                                        ) : (
                                            <>
                                                <FormField
                                                    label="Username"
                                                    htmlFor="doctor_username"
                                                    error={errors.username}
                                                >
                                                    <Input id="doctor_username" name="username" required />
                                                </FormField>
                                                <FormField label="Email" htmlFor="doctor_email" error={errors.email}>
                                                    <Input
                                                        id="doctor_email"
                                                        name="email"
                                                        type="email"
                                                        required
                                                    />
                                                </FormField>
                                                <FormField
                                                    label="Password"
                                                    htmlFor="doctor_password"
                                                    error={errors.password}
                                                >
                                                    <Input
                                                        id="doctor_password"
                                                        name="password"
                                                        type="password"
                                                        minLength={8}
                                                        required
                                                    />
                                                </FormField>
                                                <FormField
                                                    label="Klinik"
                                                    htmlFor="doctor_clinic_id"
                                                    error={errors.clinic_id}
                                                >
                                                    <NativeSelect
                                                        id="doctor_clinic_id"
                                                        name="clinic_id"
                                                        className="w-full"
                                                    >
                                                        <NativeSelectOption value="">
                                                            — Tanpa klinik —
                                                        </NativeSelectOption>
                                                        {clinics.map((item) => (
                                                            <NativeSelectOption
                                                                key={item.id}
                                                                value={item.id}
                                                            >
                                                                {item.name}
                                                            </NativeSelectOption>
                                                        ))}
                                                    </NativeSelect>
                                                </FormField>
                                            </>
                                        )}
                                        <FormField
                                            label="Spesialisasi"
                                            htmlFor="specialist_id"
                                            error={errors.specialist_id}
                                        >
                                            <NativeSelect
                                                id="specialist_id"
                                                name="specialist_id"
                                                className="w-full"
                                                defaultValue={
                                                    editing?.specialist_id
                                                        ? String(editing.specialist_id)
                                                        : ''
                                                }
                                            >
                                                <NativeSelectOption value="">
                                                    — Pilih spesialisasi —
                                                </NativeSelectOption>
                                                {specialists.map((item) => (
                                                    <NativeSelectOption key={item.id} value={item.id}>
                                                        {item.name}
                                                    </NativeSelectOption>
                                                ))}
                                            </NativeSelect>
                                        </FormField>
                                        <FormField label="Jadwal Praktek" htmlFor="practice_schedule">
                                            <Input
                                                id="practice_schedule"
                                                name="practice_schedule"
                                                defaultValue={editing?.practice_schedule ?? ''}
                                            />
                                        </FormField>
                                        <FormField label="No Telp 1" htmlFor="doctor_phone">
                                            <Input
                                                id="doctor_phone"
                                                name="phone"
                                                defaultValue={editing?.phone ?? ''}
                                            />
                                        </FormField>
                                        <FormField label="No Telp 2" htmlFor="doctor_phone_alt">
                                            <Input
                                                id="doctor_phone_alt"
                                                name="phone_alt"
                                                defaultValue={editing?.phone_alt ?? ''}
                                            />
                                        </FormField>
                                        {editing && (
                                            <>
                                                <FormField label="Jenis Kelamin" htmlFor="edit_doctor_gender">
                                                    <NativeSelect
                                                        id="edit_doctor_gender"
                                                        name="gender"
                                                        className="w-full"
                                                        defaultValue={editing.gender ?? ''}
                                                    >
                                                        <NativeSelectOption value="">
                                                            — Pilih —
                                                        </NativeSelectOption>
                                                        <NativeSelectOption value="Laki Laki">
                                                            Laki-Laki
                                                        </NativeSelectOption>
                                                        <NativeSelectOption value="Perempuan">
                                                            Perempuan
                                                        </NativeSelectOption>
                                                    </NativeSelect>
                                                </FormField>
                                                <FormField label="Tanggal Lahir" htmlFor="edit_doctor_birth">
                                                    <Input
                                                        id="edit_doctor_birth"
                                                        name="birth_date"
                                                        type="date"
                                                        defaultValue={
                                                            editing.birth_date
                                                                ? editing.birth_date.slice(0, 10)
                                                                : ''
                                                        }
                                                    />
                                                </FormField>
                                                <FormField label="Alumni" htmlFor="edit_doctor_alumni">
                                                    <Input
                                                        id="edit_doctor_alumni"
                                                        name="alumni"
                                                        defaultValue={editing.alumni ?? ''}
                                                    />
                                                </FormField>
                                                <FormField label="Pekerjaan" htmlFor="edit_doctor_occupation">
                                                    <Input
                                                        id="edit_doctor_occupation"
                                                        name="occupation"
                                                        defaultValue={editing.occupation ?? ''}
                                                    />
                                                </FormField>
                                            </>
                                        )}
                                    </div>
                                    {editing && (
                                        <FormField label="Alamat" htmlFor="edit_doctor_address">
                                            <Textarea
                                                id="edit_doctor_address"
                                                name="address"
                                                rows={2}
                                                defaultValue={editing.address ?? ''}
                                            />
                                        </FormField>
                                    )}
                                </div>
                                <SheetFooter className="flex-row justify-end gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setSheetOpen(false)}
                                        disabled={processing}
                                    >
                                        Batal
                                    </Button>
                                    <Button type="submit" disabled={processing}>
                                        {processing
                                            ? 'Menyimpan...'
                                            : editing
                                              ? 'Simpan Perubahan'
                                              : 'Simpan Dokter'}
                                    </Button>
                                </SheetFooter>
                            </>
                        )}
                    </Form>
                </SheetContent>
            </Sheet>
        </AppLayout>
    );
}
