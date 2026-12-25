import { Form, Link, router, usePage } from '@inertiajs/react';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { FileText, Lock, Pencil, Printer, Trash2, Unlock, Upload } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AppLayout } from '@/layouts/app/app-layout';
import type { MedicalRecord, SharedProps } from '@/types';

const letters = [
    { slug: 'sehat', label: 'Surat Sehat' },
    { slug: 'sakit', label: 'Surat Sakit' },
    { slug: 'rujukan', label: 'Surat Rujukan' },
    { slug: 'pengantar-rujukan', label: 'Pengantar Rujukan' },
    { slug: 'keterangan-diagnosis', label: 'Keterangan Diagnosis' },
    { slug: 'pernyataan-medis', label: 'Pernyataan Medis' },
    { slug: 'layak-terbang', label: 'Layak Terbang' },
];

function getAge(birthDate: string | null | undefined): string {
    if (!birthDate) return '-';
    const birth = new Date(birthDate);
    if (Number.isNaN(birth.getTime())) return '-';
    const age = Math.floor((Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    return age >= 0 ? `${age} Tahun` : '-';
}

function formatDate(value: string | null | undefined): string {
    if (!value) return '-';
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return value;
    return format(dt, 'dd MMMM yyyy', { locale: idLocale });
}

const specialtyLabels: Record<string, string> = {
    hpth: 'HPHT',
    hpl: 'HPL',
    mens_hari_ke: 'Mens Hari Ke',
    usia_kehamilan: 'Usia Kehamilan (minggu)',
    oklusi: 'Oklusi',
    torus_palatinus: 'Torus Palatinus',
    torus_mandibularis: 'Torus Mandibularis',
    palatum: 'Palatum',
    supernumerary_teeth: 'Supernumerary Teeth',
    diastema: 'Diastema',
    gigi_anomali: 'Gigi Anomali',
    lain_lain: 'Lain-lain',
};

export default function MedicalRecordsShow({
    record,
    patientHistory = [],
}: {
    record: MedicalRecord;
    patientHistory?: MedicalRecord[];
}) {
    const currentUserId = usePage<SharedProps>().props.auth?.user?.id;
    const canOpen = (item: MedicalRecord) => item.doctor_id === null || item.doctor_id === currentUserId;
    const primaryDiagnoses = (record.diagnoses ?? []).filter((d) => d.type === 'primary');
    const differentialDiagnoses = (record.diagnoses ?? []).filter((d) => d.type === 'differential');
    const specialtyEntries = Object.entries(record.specialty_data ?? {}).filter(
        ([, value]) =>
            (typeof value === 'string' && value.trim() !== '') ||
            typeof value === 'number' ||
            typeof value === 'boolean',
    );

    return (
        <AppLayout
            title={`Rekam Medis #${record.id}`}
            breadcrumbs={[{ title: 'Rekam Medis', href: '/medical-records' }, { title: `#${record.id}` }]}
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
                            Pemeriksa: {record.doctor?.name ?? '-'} &middot; Tanggal Periksa:{' '}
                            {formatDate(record.created_at)}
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
                                Edit
                            </Button>
                        )}
                        {record.patient && (
                            <Button
                                variant="outline"
                                size="sm"
                                nativeButton={false}
                                render={<Link href={`/patients/${record.patient_id}`} />}
                            >
                                Detail Pasien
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
                            <Button size="sm" onClick={() => router.post(`/medical-records/${record.id}/lock`)}>
                                <Lock />
                                Kunci RM
                            </Button>
                        )}
                        {!record.locked && (
                            <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => {
                                    if (window.confirm('Apakah Anda Yakin akan menghapus Rekam Medis ini?')) {
                                        router.delete(`/medical-records/${record.id}`);
                                    }
                                }}
                            >
                                <Trash2 />
                                Hapus
                            </Button>
                        )}
                    </div>
                </div>

                {patientHistory.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm text-muted-foreground">Histori Pemeriksaan:</span>
                        {patientHistory.map((item) => (
                            <Button
                                key={item.id}
                                size="xs"
                                variant={item.id === record.id ? 'default' : 'outline'}
                                nativeButton={false}
                                disabled={!canOpen(item)}
                                title={canOpen(item) ? undefined : 'Diperiksa dokter lain'}
                                render={canOpen(item) ? <Link href={`/medical-records/${item.id}`} /> : <span />}
                            >
                                {format(new Date(item.created_at), 'dd MMMM yyyy', {
                                    locale: idLocale,
                                })}
                            </Button>
                        ))}
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
                    <div className="space-y-4">
                        <Card>
                            <CardContent className="space-y-3 pt-6 text-center">
                                {record.patient?.photo_path ? (
                                    <img
                                        src={record.patient.photo_path}
                                        alt={record.patient.name}
                                        className="mx-auto size-24 rounded-full object-cover"
                                    />
                                ) : (
                                    <div className="mx-auto flex size-24 items-center justify-center rounded-full bg-muted text-2xl font-semibold text-muted-foreground">
                                        {(record.patient?.name ?? '?').slice(0, 1).toUpperCase()}
                                    </div>
                                )}
                                <div>
                                    <p className="font-semibold">{record.patient?.name ?? '-'}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {getAge(record.patient?.birth_date ?? null)}
                                    </p>
                                    <p className="text-xs text-muted-foreground">{record.patient?.address ?? '-'}</p>
                                </div>
                                <div className="space-y-1 text-left text-xs">
                                    <p>
                                        <span className="text-muted-foreground">No. RM: </span>
                                        <span className="font-mono">{record.patient?.mr ?? '-'}</span>
                                    </p>
                                    <p>
                                        <span className="text-muted-foreground">Jenis Kelamin: </span>
                                        {record.patient?.gender ?? '-'}
                                    </p>
                                    <p>
                                        <span className="text-muted-foreground">Alergi: </span>
                                        <span className="font-medium text-destructive">
                                            {record.patient?.allergies ?? record.drug_allergies ?? '-'}
                                        </span>
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm">Unduh / Cetak Berkas</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="w-full justify-start"
                                    nativeButton={false}
                                    render={<Link href={`/medical-records/${record.id}/print`} />}
                                >
                                    <FileText />
                                    Unduh Rekam Medis
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="w-full justify-start"
                                    nativeButton={false}
                                    render={<Link href={`/medical-records/${record.id}/prescription`} />}
                                >
                                    <FileText />
                                    Cetak Resep
                                </Button>
                                {record.patient && (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="w-full justify-start"
                                        nativeButton={false}
                                        render={
                                            <Link
                                                href={`/patients/${record.patient_id}/resume?record_id=${record.id}`}
                                            />
                                        }
                                    >
                                        <FileText />
                                        Resume Medis
                                    </Button>
                                )}
                                {letters.map((item) => (
                                    <Button
                                        key={item.slug}
                                        size="sm"
                                        variant="outline"
                                        className="w-full justify-start"
                                        nativeButton={false}
                                        render={<Link href={`/medical-records/${record.id}/letters/${item.slug}`} />}
                                    >
                                        <FileText />
                                        {item.label}
                                    </Button>
                                ))}
                            </CardContent>
                        </Card>
                    </div>

                    <div className="space-y-4">
                        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
                            {[
                                ['TD', record.blood_pressure || '-'],
                                ['Nadi', record.heart_rate ? `${record.heart_rate} x/min` : '-'],
                                ['Resp Rate', record.respiratory_rate ? `${record.respiratory_rate} x/min` : '-'],
                                ['Suhu', record.temperature ? `${record.temperature} °C` : '-'],
                                ['BB', record.weight_kg ? `${record.weight_kg} kg` : '-'],
                                ['TB', record.height_cm ? `${record.height_cm} cm` : '-'],
                                ['BMI', record.bmi ?? '-'],
                            ].map(([label, value]) => (
                                <Card key={String(label)}>
                                    <CardContent className="pt-4">
                                        <p className="text-xs text-muted-foreground">{label}</p>
                                        <p className="text-base font-semibold">{value}</p>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>

                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-base">Keluhan Utama</CardTitle>
                            </CardHeader>
                            <CardContent className="whitespace-pre-wrap text-sm">
                                {record.chief_complaint || '-'}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Rekam Medis (SOAP)</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableBody>
                                        <TableRow>
                                            <TableHead className="w-48">(S) Subyektif</TableHead>
                                            <TableCell className="whitespace-pre-wrap">
                                                {record.anamnesis || '-'}
                                            </TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableHead>(O) Obyektif</TableHead>
                                            <TableCell className="whitespace-pre-wrap">
                                                {record.physical_exam || '-'}
                                            </TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableHead>(A) Assesment</TableHead>
                                            <TableCell className="whitespace-pre-wrap">
                                                {record.assessment || '-'}
                                            </TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableHead>(P) Plan</TableHead>
                                            <TableCell className="whitespace-pre-wrap">{record.plan || '-'}</TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableHead>Diagnosis 1 (ICD-10)</TableHead>
                                            <TableCell>
                                                {primaryDiagnoses.length === 0 ? (
                                                    '-'
                                                ) : (
                                                    <ul className="list-disc pl-4">
                                                        {primaryDiagnoses.map((d) => (
                                                            <li key={d.id}>
                                                                {d.code ? `${d.code} - ` : ''}
                                                                {d.name}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableHead>Diagnosis 2 (ICD-10)</TableHead>
                                            <TableCell>
                                                {differentialDiagnoses.length === 0 ? (
                                                    '-'
                                                ) : (
                                                    <ul className="list-disc pl-4">
                                                        {differentialDiagnoses.map((d) => (
                                                            <li key={d.id}>
                                                                {d.code ? `${d.code} - ` : ''}
                                                                {d.name}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableHead>Tindakan</TableHead>
                                            <TableCell>
                                                {(record.procedures ?? []).length === 0 ? (
                                                    '-'
                                                ) : (
                                                    <ul className="list-disc pl-4">
                                                        {(record.procedures ?? []).map((p) => (
                                                            <li key={p.id}>{p.name}</li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableHead>Alergi Obat</TableHead>
                                            <TableCell>
                                                {record.patient?.allergies || record.drug_allergies || '-'}
                                            </TableCell>
                                        </TableRow>
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>

                        {specialtyEntries.length > 0 && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        Pemeriksaan Spesialis ({record.specialty_type})
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
                                    {specialtyEntries.map(([key, value]) => (
                                        <p key={key}>
                                            <span className="text-muted-foreground">
                                                {specialtyLabels[key] ?? key}:{' '}
                                            </span>
                                            {String(value)}
                                        </p>
                                    ))}
                                </CardContent>
                            </Card>
                        )}

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Obat</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Nama Obat</TableHead>
                                            <TableHead className="w-28">Jumlah</TableHead>
                                            <TableHead className="w-40">Signa</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {(record.medications ?? []).length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={3} className="text-center text-muted-foreground">
                                                    Tidak ada obat.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            (record.medications ?? []).map((m) => (
                                                <TableRow key={m.id}>
                                                    <TableCell>
                                                        {m.medication?.brand_name ?? m.name}
                                                        {!m.medication_id && (
                                                            <Badge variant="outline" className="ml-2">
                                                                Resep
                                                            </Badge>
                                                        )}
                                                    </TableCell>
                                                    <TableCell>{m.quantity}</TableCell>
                                                    <TableCell>{m.signa ?? '-'}</TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>

                        {(record.compounds ?? []).length > 0 && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">Obat Racik</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {(record.compounds ?? []).map((compound, index) => (
                                        <div key={compound.id} className="rounded-lg border p-3">
                                            <p className="mb-2 text-sm font-medium">Obat Racik #{index + 1}</p>
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Nama Obat</TableHead>
                                                        <TableHead className="w-28">Jumlah</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {(compound.items ?? []).map((item) => (
                                                        <TableRow key={item.id}>
                                                            <TableCell>
                                                                {item.medication?.brand_name ?? item.name}
                                                            </TableCell>
                                                            <TableCell>{item.quantity}</TableCell>
                                                        </TableRow>
                                                    ))}
                                                    <TableRow>
                                                        <TableCell colSpan={2}>
                                                            M.F.Pulv : {compound.mf_pulv ?? '-'}
                                                        </TableCell>
                                                    </TableRow>
                                                    <TableRow>
                                                        <TableCell colSpan={2}>
                                                            Signa : {compound.signa ?? '-'}
                                                        </TableCell>
                                                    </TableRow>
                                                </TableBody>
                                            </Table>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>
                        )}

                        {(record.child_medications ?? []).length > 0 && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">Obat Anak</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Nama Obat</TableHead>
                                                <TableHead>Dosis</TableHead>
                                                <TableHead>Kemasan</TableHead>
                                                <TableHead>Jumlah</TableHead>
                                                <TableHead>Tablet</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {(record.child_medications ?? []).map((c) => (
                                                <TableRow key={c.id}>
                                                    <TableCell>{c.medication?.brand_name ?? c.name}</TableCell>
                                                    <TableCell>{c.dosage}</TableCell>
                                                    <TableCell>{c.packaging}</TableCell>
                                                    <TableCell>{c.quantity}</TableCell>
                                                    <TableCell>
                                                        {c.packaging > 0
                                                            ? (
                                                                  (c.dosage * (record.weight_kg ?? 0) * c.quantity) /
                                                                  c.packaging
                                                              ).toFixed(2)
                                                            : '-'}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        )}

                        <Card id="penunjang" className="scroll-mt-20">
                            <CardHeader>
                                <CardTitle className="text-base">File Penunjang</CardTitle>
                                <CardDescription>Unggah hasil penunjang (maksimal 2 MB per file).</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {!record.locked && (
                                    <Form
                                        action={`/medical-records/${record.id}/attachments`}
                                        method="post"
                                        resetOnSuccess
                                        className="flex flex-wrap items-center gap-2"
                                    >
                                        <Input
                                            type="file"
                                            name="file"
                                            required
                                            accept=".jpeg,.jpg,.gif,.png,.bmp,.pdf,.xls,.xlsx,.csv,.doc,.docx,.txt,.rtf"
                                            className="max-w-sm"
                                        />
                                        <Button type="submit" size="sm">
                                            <Upload className="mr-1 size-4" />
                                            Unggah
                                        </Button>
                                    </Form>
                                )}
                                {(record.attachments ?? []).length === 0 ? (
                                    <p className="text-sm text-muted-foreground">Belum ada file penunjang.</p>
                                ) : (
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        {(record.attachments ?? []).map((att) => (
                                            <div
                                                key={att.id}
                                                className="flex items-center justify-between gap-2 rounded-lg border p-2 text-sm"
                                            >
                                                <a
                                                    href={att.path}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="truncate text-primary hover:underline"
                                                >
                                                    {att.original_name ?? att.path}
                                                </a>
                                                {!record.locked && (
                                                    <Button
                                                        type="button"
                                                        size="icon-xs"
                                                        variant="ghost"
                                                        onClick={() =>
                                                            router.delete(
                                                                `/medical-records/${record.id}/attachments/${att.id}`,
                                                                { preserveScroll: true },
                                                            )
                                                        }
                                                    >
                                                        <Trash2 className="size-3.5 text-destructive" />
                                                    </Button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Cetak Surat Medis</CardTitle>
                                <CardDescription>Pilih jenis surat keterangan medis untuk dicetak.</CardDescription>
                            </CardHeader>
                            <CardContent className="flex flex-wrap gap-2">
                                {letters.map((item) => (
                                    <Button
                                        key={item.slug}
                                        size="sm"
                                        variant="outline"
                                        nativeButton={false}
                                        render={<Link href={`/medical-records/${record.id}/letters/${item.slug}`} />}
                                    >
                                        <Printer />
                                        {item.label}
                                    </Button>
                                ))}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
