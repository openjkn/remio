import { Link, router } from '@inertiajs/react';
import { FileText, Lock, Pencil, Unlock } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AppLayout } from '@/layouts/app/app-layout';
import type { MedicalRecord } from '@/types';

const letters = [
    { slug: 'sehat', label: 'Surat Sehat' },
    { slug: 'sakit', label: 'Surat Sakit' },
    { slug: 'rujukan', label: 'Surat Rujukan' },
    { slug: 'pengantar-rujukan', label: 'Pengantar Rujukan' },
    { slug: 'keterangan-diagnosis', label: 'Keterangan Diagnosis' },
    { slug: 'pernyataan-medis', label: 'Pernyataan Medis' },
    { slug: 'layak-terbang', label: 'Layak Terbang' },
];

export default function MedicalRecordsShow({ record }: { record: MedicalRecord }) {
    return (
        <AppLayout
            title={`Rekam Medis #${record.id}`}
            breadcrumbs={[
                { title: 'Beranda', href: '/dashboard' },
                { title: 'Rekam Medis', href: '/medical-records' },
                { title: `#${record.id}` },
            ]}
        >
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-semibold tracking-tight">
                                {record.patient?.name ?? `Rekam Medis #${record.id}`}
                            </h1>
                            {record.patient && (
                                <Badge variant="secondary" className="font-mono">
                                    {record.patient.mr}
                                </Badge>
                            )}
                            <Badge variant={record.locked ? 'default' : 'outline'}>
                                {record.locked ? 'Terkunci' : 'Terbuka'}
                            </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Pemeriksa: {record.doctor?.name ?? '-'} &middot;{' '}
                            {record.created_at.slice(0, 10)}
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {!record.locked && (
                            <Button
                                variant="outline"
                                size="sm"
                                nativeButton={false}
                                render={<Link href={`/medical-records/${record.id}/edit`} />}
                            >
                                <Pencil />
                                Ubah SOAP
                            </Button>
                        )}
                        {record.locked ? (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => router.delete(`/medical-records/${record.id}/lock`)}
                            >
                                <Unlock />
                                Buka Kunci
                            </Button>
                        ) : (
                            <Button
                                size="sm"
                                onClick={() => router.post(`/medical-records/${record.id}/lock`)}
                            >
                                <Lock />
                                Kunci RM
                            </Button>
                        )}
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs text-muted-foreground">Tensi</CardTitle>
                        </CardHeader>
                        <CardContent className="text-lg font-semibold">
                            {record.blood_pressure || '-'}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs text-muted-foreground">Suhu</CardTitle>
                        </CardHeader>
                        <CardContent className="text-lg font-semibold">
                            {record.temperature ? `${record.temperature} °C` : '-'}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs text-muted-foreground">
                                Berat / Tinggi
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="text-lg font-semibold">
                            {record.weight_kg ?? '-'} kg / {record.height_cm ?? '-'} cm
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs text-muted-foreground">BMI</CardTitle>
                        </CardHeader>
                        <CardContent className="text-lg font-semibold">
                            {record.bmi ?? '-'}
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Ringkasan SOAP</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
                        <div className="sm:col-span-2">
                            <p className="text-muted-foreground">Keluhan Utama</p>
                            <p className="font-medium">{record.chief_complaint || '-'}</p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">Subjective</p>
                            <p className="whitespace-pre-wrap">{record.anamnesis || '-'}</p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">Objective</p>
                            <p className="whitespace-pre-wrap">{record.physical_exam || '-'}</p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">Assessment</p>
                            <p className="whitespace-pre-wrap">{record.assessment || '-'}</p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">Plan</p>
                            <p className="whitespace-pre-wrap">{record.plan || '-'}</p>
                        </div>
                        <div className="sm:col-span-2">
                            <p className="text-muted-foreground">Diagnosis</p>
                            {record.diagnoses && record.diagnoses.length > 0 ? (
                                <div className="mt-1 flex flex-wrap gap-2">
                                    {record.diagnoses.map((d) => (
                                        <Badge key={d.id} variant="secondary">
                                            {d.code ? `${d.code} - ` : ''}
                                            {d.name}
                                        </Badge>
                                    ))}
                                </div>
                            ) : (
                                <p>-</p>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Cetak Surat Medis</CardTitle>
                        <CardDescription>
                            Pilih jenis surat keterangan medis untuk dicetak.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                        {letters.map((item) => (
                            <Button
                                key={item.slug}
                                size="sm"
                                variant="outline"
                                nativeButton={false}
                                render={
                                    <Link
                                        href={`/medical-records/${record.id}/letters/${item.slug}`}
                                    />
                                }
                            >
                                <FileText />
                                {item.label}
                            </Button>
                        ))}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
