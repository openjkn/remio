import { Form, router } from '@inertiajs/react';

import { FormField } from '@/components/common/form-field';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AppLayout } from '@/layouts/app/app-layout';
import type { Announcement, Clinic, Diagnosis, Specialist } from '@/types';

interface AdminIndexProps {
    stats: {
        users: number;
        clinics: number;
        patients: number;
    };
    clinics: Clinic[];
    announcements: Announcement[];
    diagnoses: Diagnosis[];
    specialists: Specialist[];
}

export default function AdminIndex({
    stats,
    clinics,
    announcements,
    diagnoses,
    specialists,
}: AdminIndexProps) {
    return (
        <AppLayout
            title="Panel Admin"
            breadcrumbs={[{ title: 'Beranda', href: '/dashboard' }, { title: 'Panel Admin' }]}
        >
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Panel Admin Platform</h1>
                    <p className="text-sm text-muted-foreground">
                        Kelola kuota klinik, pengumuman, dan data master ICD-10 / Spesialis.
                    </p>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Total Pengguna</CardTitle>
                        </CardHeader>
                        <CardContent className="text-2xl font-semibold">{stats.users}</CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Total Klinik</CardTitle>
                        </CardHeader>
                        <CardContent className="text-2xl font-semibold">
                            {stats.clinics}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Total Pasien</CardTitle>
                        </CardHeader>
                        <CardContent className="text-2xl font-semibold">
                            {stats.patients}
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Kelola Klinik &amp; Kuota RM</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {clinics.map((clinic) => (
                            <div
                                key={clinic.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                            >
                                <div>
                                    <p className="font-medium">{clinic.name}</p>
                                    <p className="text-xs text-muted-foreground">
                                        Kuota RM: {clinic.max_rm}
                                    </p>
                                </div>
                                <Button
                                    size="xs"
                                    variant="outline"
                                    onClick={() =>
                                        router.post(`/admin/clinics/${clinic.id}/topup`, {
                                            amount: 100,
                                            cost: 0,
                                        })
                                    }
                                >
                                    +100 Kuota RM
                                </Button>
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <div className="grid gap-6 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Terbitkan Pengumuman</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Form
                                action="/admin/announcements"
                                method="post"
                                resetOnSuccess
                                className="space-y-3"
                            >
                                {({ errors, processing }) => (
                                    <>
                                        <FormField label="Judul" htmlFor="title" error={errors.title}>
                                            <Input id="title" name="title" required />
                                        </FormField>
                                        <FormField label="Isi" htmlFor="body" error={errors.body}>
                                            <Textarea id="body" name="body" rows={2} required />
                                        </FormField>
                                        <Button type="submit" size="sm" disabled={processing}>
                                            Terbitkan
                                        </Button>
                                    </>
                                )}
                            </Form>

                            <div className="space-y-1.5 border-t pt-3 text-xs">
                                {announcements.map((a) => (
                                    <div key={a.id} className="flex justify-between">
                                        <span className="font-medium">{a.title}</span>
                                        <Badge variant="outline">Aktif</Badge>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Master ICD-10 &amp; Spesialis</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Form
                                action="/admin/diagnoses"
                                method="post"
                                resetOnSuccess
                                className="grid gap-2 sm:grid-cols-3"
                            >
                                {({ errors, processing }) => (
                                    <>
                                        <FormField label="Kode" htmlFor="code" error={errors.code}>
                                            <Input id="code" name="code" placeholder="J06.9" required />
                                        </FormField>
                                        <FormField label="Diagnosis" htmlFor="diag_name" error={errors.name}>
                                            <Input id="diag_name" name="name" required />
                                        </FormField>
                                        <div className="flex items-end">
                                            <Button type="submit" size="sm" disabled={processing}>
                                                Tambah ICD-10
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </Form>

                            <Form
                                action="/admin/specialists"
                                method="post"
                                resetOnSuccess
                                className="flex gap-2"
                            >
                                {({ processing }) => (
                                    <>
                                        <Input
                                            name="name"
                                            placeholder="Tambah spesialisasi..."
                                            required
                                        />
                                        <Button type="submit" size="sm" disabled={processing}>
                                            Tambah
                                        </Button>
                                    </>
                                )}
                            </Form>

                            <div className="flex flex-wrap gap-1.5 pt-2">
                                {specialists.map((s) => (
                                    <Badge key={s.id} variant="secondary">
                                        {s.name}
                                    </Badge>
                                ))}
                                {diagnoses.slice(0, 6).map((d) => (
                                    <Badge key={d.id} variant="outline">
                                        {d.code}
                                    </Badge>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
