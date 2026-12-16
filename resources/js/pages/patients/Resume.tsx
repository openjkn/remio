import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { Clinic, MedicalRecord, Patient, PatientSchedule } from '@/types';

interface ResumeProps {
    patient: Patient;
    clinic: Clinic;
    records: MedicalRecord[];
    nextSchedule?: PatientSchedule | null;
}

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
    return dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
}

export default function PatientResume({ patient, clinic, records, nextSchedule }: ResumeProps) {
    const lastDoctor = records.length > 0 ? records[records.length - 1].doctor?.name : null;

    return (
        <>
            <Head title={`Resume Medis - ${patient.mr}`} />
            <div className="min-h-svh bg-background p-6 text-foreground">
                <div className="mx-auto mb-6 flex max-w-3xl items-center justify-between print:hidden">
                    <Button
                        variant="outline"
                        size="sm"
                        nativeButton={false}
                        render={<Link href={`/patients/${patient.id}`} />}
                    >
                        <ArrowLeft />
                        Kembali
                    </Button>
                    <Button size="sm" onClick={() => window.print()}>
                        <Printer />
                        Cetak Resume
                    </Button>
                </div>

                <div className="mx-auto max-w-3xl space-y-5 rounded-lg border bg-card p-8 text-sm print:border-0 print:p-0">
                    <div className="border-b pb-3 text-center">
                        <h1 className="text-lg font-bold uppercase">{clinic.name}</h1>
                        {clinic.address && (
                            <p className="text-xs text-muted-foreground">{clinic.address}</p>
                        )}
                        <h2 className="mt-2 font-semibold underline">
                            RESUME MEDIS {patient.mr}
                        </h2>
                    </div>

                    <table className="w-full border-collapse text-sm">
                        <tbody>
                            {[
                                ['No. RM', patient.mr],
                                ['Nama & Umur Pasien', `${patient.name} (${getAge(patient.birth_date)})`],
                                ['Jenis Kelamin Pasien', patient.gender ?? '-'],
                                ['Alamat Pasien', patient.address ?? '-'],
                            ].map(([label, value]) => (
                                <tr key={String(label)} className="border">
                                    <th className="w-2/5 border px-2 py-1 text-left">{label}</th>
                                    <td className="border px-2 py-1">{value}</td>
                                </tr>
                            ))}
                            {nextSchedule && (
                                <tr className="border">
                                    <th className="border px-2 py-1 text-left">
                                        Kunjungan Selanjutnya
                                    </th>
                                    <td className="border px-2 py-1">
                                        {formatDate(nextSchedule.next_visit)} ({nextSchedule.agenda})
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>

                    <table className="w-full border-collapse text-sm">
                        <tbody>
                            {records.length === 0 ? (
                                <tr className="border">
                                    <td className="border px-2 py-2 text-muted-foreground">
                                        Belum ada rekam medis.
                                    </td>
                                </tr>
                            ) : (
                                records.map((record) => (
                                    <tr key={record.id} className="border align-top">
                                        <td className="w-1/4 border px-2 py-2">
                                            <div>{formatDate(record.created_at)}</div>
                                            <div className="text-xs text-muted-foreground">
                                                {record.doctor?.name ?? '-'}
                                            </div>
                                        </td>
                                        <td className="border px-2 py-2">
                                            <p>
                                                <span className="font-medium">Diagnosis: </span>
                                                {record.assessment || '-'}
                                            </p>
                                            <p>
                                                <span className="font-medium">Terapi: </span>
                                                {record.plan || '-'}
                                            </p>
                                            <p>
                                                <span className="font-medium">Riwayat: </span>
                                                {[record.anamnesis, record.physical_exam]
                                                    .filter(Boolean)
                                                    .join(' ') || '-'}
                                            </p>
                                            {record.specialty_type === 'obgyn' &&
                                                Boolean(record.specialty_data?.hpth) && (
                                                    <p>
                                                        <span className="font-medium">HPHT: </span>
                                                        {String(record.specialty_data?.hpth ?? '')}
                                                        {record.specialty_data?.hpl
                                                            ? ` · HPL: ${String(record.specialty_data?.hpl)}`
                                                            : ''}
                                                    </p>
                                                )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>

                    <div className="flex justify-end pt-10">
                        <div className="text-center">
                            <p>Dokter Pemeriksa</p>
                            <p className="mt-14 font-semibold underline">
                                {lastDoctor ?? 'Dokter'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
