import { Link, router } from '@inertiajs/react';
import { Download, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AppLayout } from '@/layouts/app/app-layout';
import type { Clinic } from '@/types';

interface ClinicDoctor {
    user_id: number;
    profile_id: number;
    name: string;
    specialist_name: string | null;
    records_count: number;
}

interface ClinicShowProps {
    clinic: Clinic;
    recordsCount: number;
    doctors: ClinicDoctor[];
}

export default function AdminClinicShow({ clinic, recordsCount, doctors }: ClinicShowProps) {
    const details = [
        ['ID', clinic.id],
        ['Nama Klinik', clinic.name],
        ['Pemilik', clinic.owner?.name ?? '-'],
        ['Kepala Klinik', clinic.head_of_clinic || '-'],
        ['Alamat', clinic.address || '-'],
        ['Nomor Telepon', clinic.phone || '-'],
        ['Kuota RM', `${recordsCount} terpakai dari ${clinic.max_rm}`],
        ['Terdaftar', new Date(clinic.created_at).toLocaleDateString('id-ID')],
    ];

    function handleReset() {
        if (!window.confirm(`Anda yakin ingin menghapus seluruh data RM dari klinik ${clinic.name}?`)) return;
        router.delete(`/admin/clinics/${clinic.id}/records`, { preserveScroll: true });
    }

    return (
        <AppLayout
            title={clinic.name}
            breadcrumbs={[{ title: 'Admin' }, { title: 'Klinik', href: '/admin/clinics' }, { title: clinic.name }]}
        >
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h1 className="text-2xl font-semibold tracking-tight">{clinic.name}</h1>
                    <Button variant="destructive" size="sm" onClick={handleReset} disabled={recordsCount === 0}>
                        <Trash2 />
                        Reset RM
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Detail Klinik</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <dl className="grid gap-3 text-sm sm:grid-cols-2">
                            {details.map(([label, value]) => (
                                <div key={label}>
                                    <dt className="text-muted-foreground">{label}</dt>
                                    <dd className="font-medium">{value}</dd>
                                </div>
                            ))}
                        </dl>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Dokter Terdaftar</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nama</TableHead>
                                    <TableHead>Spesialis</TableHead>
                                    <TableHead>Jumlah RM</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {doctors.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                                            Belum ada dokter terdaftar.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    doctors.map((doctor) => (
                                        <TableRow key={doctor.user_id}>
                                            <TableCell className="font-medium">
                                                <Link
                                                    href={`/admin/doctors?q=${encodeURIComponent(doctor.name)}`}
                                                    className="hover:text-primary hover:underline"
                                                >
                                                    {doctor.name}
                                                </Link>
                                            </TableCell>
                                            <TableCell>{doctor.specialist_name ?? '-'}</TableCell>
                                            <TableCell className="tabular-nums">{doctor.records_count}</TableCell>
                                            <TableCell>
                                                <div className="flex justify-end gap-1.5">
                                                    <Button
                                                        size="xs"
                                                        variant="outline"
                                                        nativeButton={false}
                                                        render={
                                                            <a href={`/admin/users/${doctor.user_id}/records.xlsx`} />
                                                        }
                                                    >
                                                        <Download />
                                                        RM (Excel)
                                                    </Button>
                                                    <Button
                                                        size="xs"
                                                        variant="outline"
                                                        nativeButton={false}
                                                        render={
                                                            <a
                                                                href={`/admin/users/${doctor.user_id}/soap-templates.xlsx`}
                                                            />
                                                        }
                                                    >
                                                        <Download />
                                                        Template SOAP (Excel)
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
