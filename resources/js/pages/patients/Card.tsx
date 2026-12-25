import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { Clinic, Patient } from '@/types';

function dayFirst(value: string | null): string {
    return value ? value.slice(0, 10).split('-').reverse().join('-') : '-';
}

export default function PatientCard({ patient }: { patient: Patient & { clinic?: Clinic } }) {
    const rows = [
        ['No. RM', patient.mr],
        ['Nama', patient.name],
        ['Tanggal Lahir', dayFirst(patient.birth_date)],
        ['Alamat', patient.address || '-'],
    ];

    return (
        <>
            <Head title={`Kartu Pasien - ${patient.mr}`} />
            <div className="min-h-svh bg-background p-6 text-foreground">
                <div className="mx-auto mb-6 flex max-w-md items-center justify-between print:hidden">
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
                        Cetak Kartu
                    </Button>
                </div>
                <div className="mx-auto max-w-md rounded-lg border bg-card p-5 text-sm print:mx-0">
                    <h1 className="border-b pb-3 font-semibold">{patient.clinic?.name}</h1>
                    <dl className="mt-3 grid grid-cols-[8rem_1fr] gap-y-2">
                        {rows.map(([label, value]) => (
                            <div key={label} className="contents">
                                <dt className="font-semibold">{label}</dt>
                                <dd>: {value}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </div>
        </>
    );
}
