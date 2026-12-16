import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { Clinic, MedicalRecord } from '@/types';

interface BackupProps {
    clinic: Clinic | null;
    records: MedicalRecord[];
    dateStart: string;
    dateEnd: string;
}

function formatDate(value: string | null | undefined): string {
    if (!value) return '-';
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return value;
    return dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'numeric', year: 'numeric' });
}

function ageFromBirth(birth: string | null | undefined): string {
    if (!birth) return '-';
    const b = new Date(birth);
    if (Number.isNaN(b.getTime())) return '-';
    const now = new Date();
    let age = now.getFullYear() - b.getFullYear();
    if (
        now.getMonth() < b.getMonth() ||
        (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())
    ) {
        age--;
    }
    return `${age} Tahun`;
}

export default function MedicalRecordBackup({
    clinic,
    records,
    dateStart,
    dateEnd,
}: BackupProps) {
    return (
        <>
            <Head title={`Backup Rekam Medis ${dateStart} s/d ${dateEnd}`} />
            <div className="min-h-svh bg-background p-6 text-foreground">
                <div className="mx-auto mb-6 flex max-w-4xl items-center justify-between print:hidden">
                    <Button
                        variant="outline"
                        size="sm"
                        nativeButton={false}
                        render={<Link href="/medical-records" />}
                    >
                        <ArrowLeft />
                        Kembali
                    </Button>
                    <Button size="sm" onClick={() => window.print()}>
                        <Printer />
                        Cetak / Simpan PDF
                    </Button>
                </div>

                {records.length === 0 ? (
                    <div className="mx-auto max-w-4xl rounded-lg border bg-card p-8 text-center text-sm">
                        Rekam Medis tidak ditemukan.
                    </div>
                ) : (
                    records.map((record) => {
                        const primary = (record.diagnoses ?? []).filter(
                            (d) => d.type === 'primary',
                        );
                        const differential = (record.diagnoses ?? []).filter(
                            (d) => d.type === 'differential',
                        );

                        return (
                            <div
                                key={record.id}
                                className="mx-auto mb-8 max-w-4xl space-y-4 rounded-lg border bg-card p-8 text-xs break-after-page print:mb-0 print:border-0 print:p-0"
                            >
                                <div className="border-b pb-2 text-center">
                                    <h1 className="text-base font-bold uppercase">
                                        {clinic?.name ?? record.clinic?.name ?? 'Klinik REMIO'}
                                    </h1>
                                    <p className="text-[11px]">{clinic?.address ?? ''}</p>
                                    <p className="mt-2 text-sm font-semibold underline">
                                        REKAM MEDIS
                                    </p>
                                </div>

                                <table className="w-full border-collapse">
                                    <tbody>
                                        <tr className="border">
                                            <th className="w-1/4 border px-2 py-1 text-left">
                                                No. RM
                                            </th>
                                            <td className="border px-2 py-1">
                                                {record.patient?.mr ?? '-'}
                                            </td>
                                        </tr>
                                        <tr className="border">
                                            <th className="border px-2 py-1 text-left">
                                                Tanggal Periksa
                                            </th>
                                            <td className="border px-2 py-1">
                                                {formatDate(record.created_at)}
                                            </td>
                                        </tr>
                                        <tr className="border">
                                            <th className="border px-2 py-1 text-left">
                                                Nama &amp; Umur Pasien
                                            </th>
                                            <td className="border px-2 py-1">
                                                {record.patient?.name ?? '-'} (
                                                {ageFromBirth(record.patient?.birth_date)})
                                            </td>
                                        </tr>
                                        <tr className="border">
                                            <th className="border px-2 py-1 text-left">
                                                Alamat Pasien
                                            </th>
                                            <td className="border px-2 py-1">
                                                {record.patient?.address ?? '-'}
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>

                                <table className="w-full border-collapse">
                                    <thead>
                                        <tr className="border">
                                            {['TD', 'Nadi', 'RR', 'Suhu', 'BB', 'TB', 'BMI'].map(
                                                (label) => (
                                                    <th
                                                        key={label}
                                                        className="border px-2 py-1 text-left"
                                                    >
                                                        {label}
                                                    </th>
                                                ),
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr className="border">
                                            <td className="border px-2 py-1">
                                                {record.blood_pressure || '-'}
                                            </td>
                                            <td className="border px-2 py-1">
                                                {record.heart_rate ?? '-'}
                                            </td>
                                            <td className="border px-2 py-1">
                                                {record.respiratory_rate ?? '-'}
                                            </td>
                                            <td className="border px-2 py-1">
                                                {record.temperature != null
                                                    ? `${record.temperature} C`
                                                    : '-'}
                                            </td>
                                            <td className="border px-2 py-1">
                                                {record.weight_kg != null
                                                    ? `${record.weight_kg} Kg`
                                                    : '-'}
                                            </td>
                                            <td className="border px-2 py-1">
                                                {record.height_cm != null
                                                    ? `${record.height_cm} cm`
                                                    : '-'}
                                            </td>
                                            <td className="border px-2 py-1">
                                                {record.bmi != null
                                                    ? Number(record.bmi).toFixed(2)
                                                    : '-'}
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>

                                <table className="w-full border-collapse">
                                    <tbody>
                                        {[
                                            ['Keluhan Utama', record.chief_complaint],
                                            ['Subjective', record.anamnesis],
                                            ['Objective', record.physical_exam],
                                            ['Assessment', record.assessment],
                                            ['Plan', record.plan],
                                            [
                                                'Diagnosis 1 (ICD-10)',
                                                primary
                                                    .map((d) =>
                                                        d.code
                                                            ? `${d.code} - ${d.name}`
                                                            : d.name,
                                                    )
                                                    .join('; '),
                                            ],
                                            [
                                                'Diagnosis 2 (ICD-10)',
                                                differential
                                                    .map((d) =>
                                                        d.code
                                                            ? `${d.code} - ${d.name}`
                                                            : d.name,
                                                    )
                                                    .join('; '),
                                            ],
                                            [
                                                'Tindakan',
                                                (record.procedures ?? [])
                                                    .map((p) => p.name)
                                                    .join('; '),
                                            ],
                                            [
                                                'Alergi Obat',
                                                record.patient?.allergies ??
                                                    record.drug_allergies,
                                            ],
                                        ].map(([label, value]) => (
                                            <tr key={String(label)} className="border">
                                                <th className="w-1/4 border px-2 py-1 text-left align-top">
                                                    {label}
                                                </th>
                                                <td className="whitespace-pre-wrap border px-2 py-1 align-top">
                                                    {value || '-'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                                <div>
                                    <h2 className="mb-1 font-semibold">Obat</h2>
                                    <table className="w-full border-collapse">
                                        <thead>
                                            <tr className="border">
                                                <th className="border px-2 py-1 text-left">
                                                    Nama Obat
                                                </th>
                                                <th className="border px-2 py-1 text-left">
                                                    Jumlah
                                                </th>
                                                <th className="border px-2 py-1 text-left">
                                                    Signa
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {(record.medications ?? []).length === 0 ? (
                                                <tr className="border">
                                                    <td
                                                        colSpan={3}
                                                        className="border px-2 py-1 text-muted-foreground"
                                                    >
                                                        Tidak ada obat.
                                                    </td>
                                                </tr>
                                            ) : (
                                                (record.medications ?? []).map((m) => (
                                                    <tr key={m.id} className="border">
                                                        <td className="border px-2 py-1">
                                                            {m.medication?.brand_name ?? m.name}
                                                        </td>
                                                        <td className="border px-2 py-1">
                                                            {m.quantity}
                                                        </td>
                                                        <td className="border px-2 py-1">
                                                            {m.signa ?? '-'}
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                {(record.compounds ?? []).map((compound, index) => (
                                    <div key={compound.id}>
                                        <h2 className="mb-1 font-semibold">
                                            Obat Racik #{index + 1}
                                        </h2>
                                        <table className="w-full border-collapse">
                                            <tbody>
                                                {(compound.items ?? []).map((it) => (
                                                    <tr key={it.id} className="border">
                                                        <td className="border px-2 py-1">
                                                            {it.medication?.brand_name ?? it.name}
                                                        </td>
                                                        <td className="w-24 border px-2 py-1">
                                                            {it.quantity}
                                                        </td>
                                                    </tr>
                                                ))}
                                                <tr className="border">
                                                    <td
                                                        colSpan={2}
                                                        className="border px-2 py-1"
                                                    >
                                                        M.F.Pulv : {compound.mf_pulv ?? '-'}{' '}
                                                        &middot; Signa : {compound.signa ?? '-'}
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                ))}

                                {(record.child_medications ?? []).length > 0 && (
                                    <table className="w-full border-collapse">
                                        <thead>
                                            <tr className="border">
                                                <th className="border px-2 py-1 text-left">
                                                    Nama Obat Anak
                                                </th>
                                                <th className="border px-2 py-1 text-left">
                                                    Dosis
                                                </th>
                                                <th className="border px-2 py-1 text-left">
                                                    Kemasan
                                                </th>
                                                <th className="border px-2 py-1 text-left">
                                                    Jumlah
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {(record.child_medications ?? []).map((c) => (
                                                <tr key={c.id} className="border">
                                                    <td className="border px-2 py-1">
                                                        {c.medication?.brand_name ?? c.name}
                                                    </td>
                                                    <td className="border px-2 py-1">
                                                        {c.dosage}
                                                    </td>
                                                    <td className="border px-2 py-1">
                                                        {c.packaging}
                                                    </td>
                                                    <td className="border px-2 py-1">
                                                        {c.quantity}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}

                                <div className="flex justify-end pt-8">
                                    <div className="w-56 text-center">
                                        <p className="font-semibold">
                                            ({record.doctor?.name ?? '-'})
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </>
    );
}
