import { Form, Link, router } from '@inertiajs/react';
import { ArrowLeft, BookOpen, CalendarPlus, IdCard, Pencil, Printer, Trash2 } from 'lucide-react';

import { FormField } from '@/components/common/form-field';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AppLayout } from '@/layouts/app/app-layout';
import { patientPhotoUrl } from '@/lib/files';
import type { MedicalRecord, Patient, PatientSchedule } from '@/types';

interface PatientsShowProps {
    patient: Patient;
    schedules: PatientSchedule[];
    records: MedicalRecord[];
}

const scheduleStatusLabels: Record<string, string> = {
    scheduled: 'Terjadwal',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
};

export default function PatientsShow({ patient, schedules, records }: PatientsShowProps) {
    return (
        <AppLayout title={patient.name} breadcrumbs={[{ title: 'Pasien', href: '/patients' }, { title: patient.name }]}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        {patient.photo_path && (
                            <Avatar className="size-14 border">
                                <AvatarImage
                                    src={patientPhotoUrl(patient)}
                                    alt={patient.name}
                                    className="object-cover"
                                />
                                <AvatarFallback>{patient.name.slice(0, 1).toUpperCase()}</AvatarFallback>
                            </Avatar>
                        )}
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-2xl font-semibold tracking-tight">{patient.name}</h1>
                                <Badge variant="secondary" className="font-mono">
                                    {patient.mr}
                                </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {patient.gender ?? 'Jenis kelamin belum diisi'} &middot;{' '}
                                {patient.phone ?? 'Tanpa nomor telepon'}
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/patients" />}>
                            <ArrowLeft />
                            Kembali
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            nativeButton={false}
                            render={<Link href={`/patients/${patient.id}/resume`} />}
                        >
                            <Printer />
                            Resume Medis
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            nativeButton={false}
                            render={<Link href={`/patients/${patient.id}/card`} />}
                        >
                            <IdCard />
                            Kartu Pasien
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            nativeButton={false}
                            render={<Link href={`/patients/${patient.id}/diary`} />}
                        >
                            <BookOpen />
                            Diary Pasien
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            nativeButton={false}
                            render={<Link href={`/patients/${patient.id}/edit`} />}
                        >
                            <Pencil />
                            Ubah
                        </Button>
                        <AlertDialog>
                            <AlertDialogTrigger
                                render={
                                    <Button variant="destructive" size="sm">
                                        <Trash2 />
                                        Hapus
                                    </Button>
                                }
                            />
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Hapus data pasien?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Data pasien {patient.name} beserta jadwal kontrolnya akan dihapus permanen.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Batal</AlertDialogCancel>
                                    <AlertDialogAction
                                        onClick={() => router.delete(`/patients/${patient.id}`)}
                                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    >
                                        Hapus
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Informasi Pasien</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
                            <div>
                                <p className="text-muted-foreground">NIK</p>
                                <p className="font-medium">{patient.nik || '-'}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Tanggal Lahir</p>
                                <p className="font-medium">
                                    {patient.birth_date ? patient.birth_date.slice(0, 10) : '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Pekerjaan</p>
                                <p className="font-medium">{patient.occupation || '-'}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Email</p>
                                <p className="font-medium">{patient.email || '-'}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Penanggung Jawab</p>
                                <p className="font-medium">{patient.guardian_name || '-'}</p>
                            </div>
                            <div className="sm:col-span-2">
                                <p className="text-muted-foreground">Alamat</p>
                                <p className="font-medium">{patient.address || '-'}</p>
                            </div>
                            <div className="sm:col-span-2">
                                <p className="text-muted-foreground">Riwayat Alergi</p>
                                <p className="font-medium">{patient.allergies || 'Tidak ada'}</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <CalendarPlus className="size-4" />
                                Tambah Jadwal Kontrol
                            </CardTitle>
                            <CardDescription>Catat tanggal kunjungan ulang pasien berikutnya.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Form
                                action={`/patients/${patient.id}/schedules`}
                                method="post"
                                resetOnSuccess
                                className="space-y-4"
                            >
                                {({ errors, processing }) => (
                                    <>
                                        <FormField label="Agenda" htmlFor="agenda" error={errors.agenda}>
                                            <Input
                                                id="agenda"
                                                name="agenda"
                                                required
                                                placeholder="Kontrol pasca tindakan"
                                            />
                                        </FormField>

                                        <FormField
                                            label="Tanggal Kunjungan"
                                            htmlFor="next_visit"
                                            error={errors.next_visit}
                                        >
                                            <Input id="next_visit" name="next_visit" type="date" required />
                                        </FormField>

                                        <FormField label="Catatan" htmlFor="notes" error={errors.notes}>
                                            <Textarea id="notes" name="notes" rows={2} />
                                        </FormField>

                                        <Button type="submit" disabled={processing}>
                                            {processing ? 'Menyimpan...' : 'Simpan Jadwal'}
                                        </Button>
                                    </>
                                )}
                            </Form>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Riwayat Rekam Medis</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {records.length === 0 ? (
                            <p className="text-sm text-muted-foreground">Belum ada rekam medis untuk pasien ini.</p>
                        ) : (
                            records.map((record) => (
                                <Link
                                    key={record.id}
                                    href={`/medical-records/${record.id}`}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm hover:bg-accent"
                                >
                                    <span className="font-medium">
                                        {(record.visit?.visit_date ?? record.created_at).slice(0, 10)}
                                    </span>
                                    <span className="min-w-0 flex-1 truncate text-muted-foreground">
                                        {record.assessment || record.chief_complaint || '-'}
                                    </span>
                                    <span className="text-xs text-muted-foreground">{record.doctor?.name}</span>
                                </Link>
                            ))
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Riwayat Jadwal Kontrol</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {schedules.length === 0 ? (
                            <p className="text-sm text-muted-foreground">Belum ada jadwal kontrol untuk pasien ini.</p>
                        ) : (
                            schedules.map((s) => (
                                <div
                                    key={s.id}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                                >
                                    <div>
                                        <p className="font-medium">{s.agenda}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {s.next_visit.slice(0, 10)}
                                            {s.notes ? ` · ${s.notes}` : ''}
                                        </p>
                                    </div>
                                    <Badge variant="outline">{scheduleStatusLabels[s.status] ?? s.status}</Badge>
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
