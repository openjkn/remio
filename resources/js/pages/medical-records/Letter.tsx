import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { MedicalRecord } from '@/types';

interface LetterProps {
    record: MedicalRecord;
    title: string;
}

export default function MedicalRecordLetter({ record, title }: LetterProps) {
    const primary = record.diagnoses?.find((d) => d.type === 'primary');

    return (
        <>
            <Head title={title} />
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
                        Cetak Surat
                    </Button>
                </div>

                <div className="mx-auto max-w-2xl space-y-6 rounded-lg border bg-card p-8 text-sm print:border-0 print:p-0">
                    <div className="border-b pb-4 text-center">
                        <h1 className="text-lg font-bold uppercase">
                            {record.clinic?.name ?? 'Klinik REMIO'}
                        </h1>
                        {record.clinic?.address && (
                            <p className="text-xs text-muted-foreground">{record.clinic.address}</p>
                        )}
                        {record.clinic?.phone && (
                            <p className="text-xs text-muted-foreground">
                                Telp: {record.clinic.phone}
                            </p>
                        )}
                    </div>

                    <div className="text-center">
                        <h2 className="text-base font-semibold underline">{title}</h2>
                        <p className="text-xs text-muted-foreground">
                            No. RM: {record.patient?.mr ?? '-'}
                        </p>
                    </div>

                    <div className="space-y-3 leading-relaxed">
                        <p>Yang bertanda tangan di bawah ini menerangkan bahwa:</p>
                        <div className="grid grid-cols-3 gap-2 pl-4">
                            <span className="text-muted-foreground">Nama</span>
                            <span className="col-span-2 font-medium">
                                : {record.patient?.name ?? '-'}
                            </span>
                            <span className="text-muted-foreground">Jenis Kelamin</span>
                            <span className="col-span-2">
                                : {record.patient?.gender ?? '-'}
                            </span>
                            <span className="text-muted-foreground">Alamat</span>
                            <span className="col-span-2">
                                : {record.patient?.address ?? '-'}
                            </span>
                            <span className="text-muted-foreground">Hasil Pemeriksaan</span>
                            <span className="col-span-2">
                                : TD {record.blood_pressure || '-'}, Suhu{' '}
                                {record.temperature ?? '-'} °C
                            </span>
                            {primary && (
                                <>
                                    <span className="text-muted-foreground">Diagnosis</span>
                                    <span className="col-span-2">
                                        : {primary.code ? `${primary.code} - ` : ''}
                                        {primary.name}
                                    </span>
                                </>
                            )}
                        </div>
                        <p className="pt-2">
                            Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana
                            mestinya.
                        </p>
                    </div>

                    <div className="flex justify-end pt-8">
                        <div className="text-center">
                            <p>{record.created_at.slice(0, 10)}</p>
                            <p className="mt-14 font-semibold underline">
                                {record.doctor?.name ?? 'Dokter Pemeriksa'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
