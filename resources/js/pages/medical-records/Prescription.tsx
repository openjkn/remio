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

export default function PrescriptionPrint({ record }: { record: MedicalRecord }) {
    return (
        <>
            <Head title={`Resep - ${record.patient?.name ?? ''}`} />
            <div className="min-h-svh bg-background p-6 text-foreground">
                <div className="mx-auto mb-6 flex max-w-2xl items-center justify-between print:hidden">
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
                        Cetak Resep
                    </Button>
                </div>

                <div className="mx-auto max-w-2xl space-y-5 rounded-lg border bg-card p-8 text-sm print:border-0 print:p-0">
                    <div className="border-b pb-3 text-center">
                        <h1 className="text-lg font-bold uppercase">
                            {record.clinic?.name ?? 'Klinik REMIO'}
                        </h1>
                        <p className="text-xs text-muted-foreground">{record.clinic?.address ?? ''}</p>
                    </div>

                    <table className="w-full text-sm">
                        <tbody>
                            <tr>
                                <th className="w-28 py-1 text-left font-medium">Tgl</th>
                                <td className="py-1">: {formatDate(record.created_at)}</td>
                            </tr>
                            <tr>
                                <th className="py-1 text-left font-medium">Dr.</th>
                                <td className="py-1">: {record.doctor?.name ?? '-'}</td>
                            </tr>
                            <tr>
                                <th className="py-1 text-left font-medium">Nama</th>
                                <td className="py-1">: {record.patient?.name ?? '-'}</td>
                            </tr>
                            <tr>
                                <th className="py-1 text-left font-medium">No. RM</th>
                                <td className="py-1 font-mono">: {record.patient?.mr ?? '-'}</td>
                            </tr>
                            <tr>
                                <th className="py-1 text-left font-medium">Alamat</th>
                                <td className="py-1">: {record.patient?.address ?? '-'}</td>
                            </tr>
                        </tbody>
                    </table>

                    <div>
                        <h2 className="mb-2 border-b pb-1 text-base font-semibold">Obat</h2>
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b">
                                    <th className="py-1 text-left">Nama Obat</th>
                                    <th className="w-20 py-1 text-left">Jumlah</th>
                                    <th className="w-32 py-1 text-left">Signa</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(record.medications ?? []).length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className="py-2 text-muted-foreground">
                                            Tidak ada obat.
                                        </td>
                                    </tr>
                                ) : (
                                    (record.medications ?? []).map((m) => (
                                        <tr key={m.id} className="border-b">
                                            <td className="py-1">
                                                {m.medication?.brand_name ?? m.name}
                                                {!m.medication_id ? ' (Resep)' : ''}
                                            </td>
                                            <td className="py-1">{m.quantity}</td>
                                            <td className="py-1">{m.signa ?? '-'}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {(record.compounds ?? []).map((compound, index) => (
                        <div key={compound.id}>
                            <h2 className="mb-2 text-base font-semibold">
                                Obat Racik #{index + 1}
                            </h2>
                            <table className="w-full text-sm">
                                <tbody>
                                    {(compound.items ?? []).map((it) => (
                                        <tr key={it.id} className="border-b">
                                            <td className="py-1">
                                                {it.medication?.brand_name ?? it.name}
                                                {!it.medication_id ? ' (Resep)' : ''}
                                            </td>
                                            <td className="w-20 py-1">{it.quantity}</td>
                                        </tr>
                                    ))}
                                    <tr className="border-b">
                                        <td colSpan={2} className="py-1">
                                            M.F.Pulv : {compound.mf_pulv ?? '-'}
                                        </td>
                                    </tr>
                                    <tr className="border-b">
                                        <td colSpan={2} className="py-1">
                                            Signa : {compound.signa ?? '-'}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    ))}

                    <div className="flex justify-end pt-8">
                        <div className="text-center">
                            <p>Dokter Pemeriksa</p>
                            <p className="mt-14 font-semibold underline">
                                {record.doctor?.name ?? 'Dokter'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
