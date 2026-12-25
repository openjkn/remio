import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { MedicalRecord } from '@/types';

function formatDate(value: string | null | undefined): string {
    if (!value) return '-';
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return value;
    return dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
}

export default function MedicalRecordPrint({ record }: { record: MedicalRecord }) {
    const primary = (record.diagnoses ?? []).filter((d) => d.type === 'primary');
    const differential = (record.diagnoses ?? []).filter((d) => d.type === 'differential');

    return (
        <>
            <Head title={`Rekam Medis - ${record.patient?.mr ?? record.id}`} />
            <div className="min-h-svh bg-background p-6 text-foreground">
                <div className="mx-auto mb-6 flex max-w-3xl items-center justify-between print:hidden">
                    <Button
                        variant="outline"
                        size="sm"
                        nativeButton={false}
                        render={<Link href={`/medical-records/${record.id}`} />}
                    >
                        <ArrowLeft />
                        Kembali
                    </Button>
                    <Button size="sm" onClick={() => window.print()}>
                        <Printer />
                        Cetak / Unduh
                    </Button>
                </div>

                <div className="mx-auto max-w-3xl space-y-5 rounded-lg border bg-card p-8 text-sm print:border-0 print:p-0">
                    <div className="border-b pb-3 text-center">
                        <h1 className="text-lg font-bold uppercase">{record.clinic?.name ?? 'Klinik REMIO'}</h1>
                        <p className="text-xs text-muted-foreground">{record.clinic?.address ?? ''}</p>
                        <p className="mt-2 text-base font-semibold underline">REKAM MEDIS</p>
                    </div>

                    <table className="w-full border-collapse text-sm">
                        <tbody>
                            {[
                                ['No. RM', record.patient?.mr ?? '-'],
                                ['Nama', record.patient?.name ?? '-'],
                                ['Jenis Kelamin', record.patient?.gender ?? '-'],
                                ['Alamat', record.patient?.address ?? '-'],
                                ['Tanggal Periksa', formatDate(record.created_at)],
                                ['Dokter', record.doctor?.name ?? '-'],
                            ].map(([label, value]) => (
                                <tr key={String(label)} className="border">
                                    <th className="w-1/3 border px-2 py-1 text-left">{label}</th>
                                    <td className="border px-2 py-1">{value}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <table className="w-full border-collapse text-center text-sm">
                        <thead>
                            <tr>
                                {['TD', 'Nadi', 'RR', 'Suhu', 'BB', 'TB', 'BMI'].map((label) => (
                                    <th key={label} className="border px-2 py-1">
                                        {label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td className="border px-2 py-1">{record.blood_pressure || '-'}</td>
                                <td className="border px-2 py-1">
                                    {record.heart_rate ? `${record.heart_rate}/min` : '-'}
                                </td>
                                <td className="border px-2 py-1">
                                    {record.respiratory_rate ? `${record.respiratory_rate}/min` : '-'}
                                </td>
                                <td className="border px-2 py-1">
                                    {record.temperature ? `${record.temperature} °C` : '-'}
                                </td>
                                <td className="border px-2 py-1">
                                    {record.weight_kg ? `${record.weight_kg} kg` : '-'}
                                </td>
                                <td className="border px-2 py-1">
                                    {record.height_cm ? `${record.height_cm} cm` : '-'}
                                </td>
                                <td className="border px-2 py-1">{record.bmi ?? '-'}</td>
                            </tr>
                        </tbody>
                    </table>

                    <div className="space-y-2">
                        <h2 className="font-semibold">Keluhan Utama</h2>
                        <p className="whitespace-pre-wrap border-b pb-2">{record.chief_complaint || '-'}</p>
                    </div>

                    <table className="w-full border-collapse text-sm">
                        <tbody>
                            {[
                                ['(S) Subyektif', record.anamnesis],
                                ['(O) Obyektif', record.physical_exam],
                                ['(A) Assesment', record.assessment],
                                ['(P) Plan', record.plan],
                            ].map(([label, value]) => (
                                <tr key={String(label)} className="border">
                                    <th className="w-1/4 border px-2 py-2 text-left align-top">{label}</th>
                                    <td className="whitespace-pre-wrap border px-2 py-2">{value || '-'}</td>
                                </tr>
                            ))}
                            <tr className="border">
                                <th className="border px-2 py-2 text-left align-top">Diagnosis 1 (ICD-10)</th>
                                <td className="border px-2 py-2">
                                    {primary.length === 0
                                        ? '-'
                                        : primary.map((d) => `${d.code ? `${d.code} - ` : ''}${d.name}`).join('; ')}
                                </td>
                            </tr>
                            <tr className="border">
                                <th className="border px-2 py-2 text-left align-top">Diagnosis 2 (ICD-10)</th>
                                <td className="border px-2 py-2">
                                    {differential.length === 0
                                        ? '-'
                                        : differential
                                              .map((d) => `${d.code ? `${d.code} - ` : ''}${d.name}`)
                                              .join('; ')}
                                </td>
                            </tr>
                            <tr className="border">
                                <th className="border px-2 py-2 text-left align-top">Tindakan</th>
                                <td className="border px-2 py-2">
                                    {(record.procedures ?? []).length === 0
                                        ? '-'
                                        : (record.procedures ?? []).map((p) => p.name).join('; ')}
                                </td>
                            </tr>
                            <tr className="border">
                                <th className="border px-2 py-2 text-left align-top">Alergi Obat</th>
                                <td className="border px-2 py-2">
                                    {record.patient?.allergies || record.drug_allergies || '-'}
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    <div>
                        <h2 className="mb-1 font-semibold">Obat</h2>
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr className="border">
                                    <th className="border px-2 py-1 text-left">Nama Obat</th>
                                    <th className="border px-2 py-1 text-left">Jumlah</th>
                                    <th className="border px-2 py-1 text-left">Signa</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(record.medications ?? []).length === 0 ? (
                                    <tr className="border">
                                        <td colSpan={3} className="border px-2 py-1 text-muted-foreground">
                                            Tidak ada obat.
                                        </td>
                                    </tr>
                                ) : (
                                    (record.medications ?? []).map((m) => (
                                        <tr key={m.id} className="border">
                                            <td className="border px-2 py-1">
                                                {m.medication?.brand_name ?? m.name}
                                                {!m.medication_id ? ' (Resep)' : ''}
                                            </td>
                                            <td className="border px-2 py-1">{m.quantity}</td>
                                            <td className="border px-2 py-1">{m.signa ?? '-'}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {(record.compounds ?? []).map((compound, index) => (
                        <div key={compound.id}>
                            <h2 className="mb-1 font-semibold">Obat Racik #{index + 1}</h2>
                            <table className="w-full border-collapse text-sm">
                                <tbody>
                                    {(compound.items ?? []).map((it) => (
                                        <tr key={it.id} className="border">
                                            <td className="border px-2 py-1">{it.medication?.brand_name ?? it.name}</td>
                                            <td className="w-24 border px-2 py-1">{it.quantity}</td>
                                        </tr>
                                    ))}
                                    <tr className="border">
                                        <td colSpan={2} className="border px-2 py-1">
                                            M.F.Pulv : {compound.mf_pulv ?? '-'} &middot; Signa :{' '}
                                            {compound.signa ?? '-'}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    ))}

                    {(record.child_medications ?? []).length > 0 && (
                        <div>
                            <h2 className="mb-1 font-semibold">Obat Anak</h2>
                            <table className="w-full border-collapse text-sm">
                                <thead>
                                    <tr className="border">
                                        <th className="border px-2 py-1 text-left">Nama Obat</th>
                                        <th className="border px-2 py-1 text-left">Dosis</th>
                                        <th className="border px-2 py-1 text-left">Kemasan</th>
                                        <th className="border px-2 py-1 text-left">Jumlah</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(record.child_medications ?? []).map((c) => (
                                        <tr key={c.id} className="border">
                                            <td className="border px-2 py-1">{c.medication?.brand_name ?? c.name}</td>
                                            <td className="border px-2 py-1">{c.dosage}</td>
                                            <td className="border px-2 py-1">{c.packaging}</td>
                                            <td className="border px-2 py-1">{c.quantity}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <div className="flex justify-end pt-8">
                        <div className="text-center">
                            <p>{formatDate(record.created_at)}</p>
                            <p className="mt-14 font-semibold underline">{record.doctor?.name ?? 'Dokter Pemeriksa'}</p>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
