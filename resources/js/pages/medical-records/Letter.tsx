import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import type { MedicalRecord } from '@/types';

interface LetterProps {
    record: MedicalRecord;
    letterType?: string;
    title: string;
}

function formatDateID(value: string | null | undefined): string {
    if (!value) return '-';
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return value;
    return dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
}

function formatDateShort(value: string | null | undefined): string {
    if (!value) return '-';
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return value;
    const d = String(dt.getDate()).padStart(2, '0');
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    return `${d}-${m}-${dt.getFullYear()}`;
}

function getAge(birthDate: string | null | undefined): string {
    if (!birthDate) return '-';
    const birth = new Date(birthDate);
    if (Number.isNaN(birth.getTime())) return '-';
    const age = Math.floor((Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    return age >= 0 ? `${age} Tahun` : '-';
}

function letterNumber(mr: string | undefined): string {
    const now = new Date();
    const stamp = `${String(now.getDate()).padStart(2, '0')}${String(now.getMonth() + 1).padStart(2, '0')}${now.getFullYear()}`;
    return `${stamp}-${mr ?? '-'}`;
}

function addDaysDate(value: string | null | undefined, days: number): string | null {
    if (!value) return null;
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return null;
    dt.setDate(dt.getDate() + days);
    return formatDateShort(dt.toISOString());
}

export default function MedicalRecordLetter({ record, letterType, title }: LetterProps) {
    const patient = record.patient;
    const doctor = record.doctor;
    const clinic = record.clinic;
    const rawHpth = record.specialty_data?.hpth;
    const hpth = typeof rawHpth === 'string' && rawHpth !== '' ? rawHpth : null;
    const today = `__________, ${formatDateID(new Date().toISOString())}`;
    const number = letterNumber(patient?.mr);
    const type = letterType ?? 'sehat';

    const header = (
        <div className="border-b pb-4 text-center">
            <h1 className="text-lg font-bold uppercase">{clinic?.name ?? 'Klinik REMIO'}</h1>
            {clinic?.address && <p className="text-xs text-muted-foreground">{clinic.address}</p>}
            {clinic?.phone && <p className="text-xs text-muted-foreground">Telp: {clinic.phone}</p>}
        </div>
    );

    const identityRows = [
        ['Nama', patient?.name ?? '-'],
        ['Jenis Kelamin', patient?.gender ?? '-'],
        ['Usia', getAge(patient?.birth_date)],
        ['Alamat', patient?.address ?? '-'],
        ['Pekerjaan', patient?.occupation ?? '-'],
    ];

    const signature = (
        <div className="flex justify-end pt-10">
            <div className="text-center">
                <p>{today}</p>
                <p className="mt-14 font-semibold underline">{doctor?.name ?? 'Dokter Pemeriksa'}</p>
            </div>
        </div>
    );

    let body: ReactNode;

    if (type === 'sakit') {
        body = (
            <>
                <p>
                    No. Surat Keterangan Sakit: <strong>{number}</strong>
                </p>
                <h2 className="text-center text-base font-bold underline">SURAT KETERANGAN SAKIT</h2>
                <p>Saya yang bertandatangan di bawah ini menerangkan bahwa:</p>
                <table className="ml-4 text-sm">
                    <tbody>
                        {identityRows.map(([label, value]) => (
                            <tr key={label}>
                                <td className="pr-2">{label}</td>
                                <td className="pr-2">:</td>
                                <td>{value}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p>
                    Berdasarkan hasil anamnesis atau pemeriksaan yang kami lakukan, pasien tersebut memerlukan istirahat
                    selama ____ Hari, dari tanggal ______________ s/d ______________.
                </p>
                <p>Demikian surat keterangan ini diberikan untuk diketahui dan digunakan sebagaimana mestinya.</p>
                <div className="flex justify-between gap-4 pt-6">
                    <div className="max-w-xs text-xs">
                        Diagnosis Pasien adalah: _______________
                        <br />
                        Diagnosis tersebut ditulis telah seijin pasien
                    </div>
                    <div className="text-center">
                        <p>{today}</p>
                        <p className="mt-10 font-semibold underline">{doctor?.name ?? 'Dokter Pemeriksa'}</p>
                    </div>
                </div>
            </>
        );
    } else if (type === 'rujukan') {
        body = (
            <>
                <p>
                    No. Surat Rujukan: <strong>{number}</strong>
                </p>
                <div className="flex justify-between text-sm">
                    <span />
                    <div className="text-right">
                        <p>{today}</p>
                        <p className="mt-2">Kepada :</p>
                        <p>__________________________</p>
                        <p>__________</p>
                    </div>
                </div>
                <p>Dengan Hormat,</p>
                <p>Bersama ini kami mohon pemeriksaan dan penanganan lebih lanjut atas penderita:</p>
                <table className="ml-4 text-sm">
                    <tbody>
                        {[
                            ['Nama', patient?.name ?? '-'],
                            ['Usia', getAge(patient?.birth_date)],
                            ['Alamat', patient?.address ?? '-'],
                            [
                                'Hasil Pemeriksaan',
                                [record.anamnesis, record.physical_exam].filter(Boolean).join(', ') || '-',
                            ],
                            ['Diagnosis', record.assessment || '-'],
                            ['Terapi Sementara', record.plan || '-'],
                        ].map(([label, value]) => (
                            <tr key={label}>
                                <td className="pr-2">{label}</td>
                                <td className="pr-2">:</td>
                                <td>{value}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p>Atas penanganan dan penerimaannya kami sampaikan banyak terimakasih.</p>
                {signature}
            </>
        );
    } else if (type === 'keterangan-diagnosis') {
        body = (
            <>
                <h2 className="text-center text-base font-bold">SURAT KETERANGAN DIAGNOSIS</h2>
                <p>
                    <strong>Yang bertanda tangan dibawah ini menerangkan bahwa:</strong>
                </p>
                <table className="ml-4 text-sm">
                    <tbody>
                        <tr>
                            <td className="pr-2">Nama Ibu</td>
                            <td className="pr-2">: {patient?.name ?? '-'}</td>
                            <td className="pr-2">No. RM</td>
                            <td>: {patient?.mr ?? '-'}</td>
                        </tr>
                        <tr>
                            <td className="pr-2">Suami</td>
                            <td colSpan={3}>: _______________________________________</td>
                        </tr>
                        <tr>
                            <td className="pr-2">Tanggal Lahir</td>
                            <td className="pr-2">: {formatDateShort(patient?.birth_date ?? null)}</td>
                            <td className="pr-2">Umur :</td>
                            <td>{getAge(patient?.birth_date)}</td>
                        </tr>
                        <tr>
                            <td className="pr-2">Alamat</td>
                            <td colSpan={3}>: {patient?.address ?? '-'}</td>
                        </tr>
                    </tbody>
                </table>
                <p>
                    Pada pemeriksaan yang dilakukan pada tanggal {formatDateShort(record.created_at)} didapatkan dengan:
                </p>
                <p>Diagnosis : {record.assessment || '-'}</p>
                <p className="pt-3">HT : </p>
                <p>HP : </p>
                <p>
                    <strong>Saat ini ibu dan bayi dalam keadaan </strong>
                    _________________________________
                </p>
                <p>Demikian surat keterangan ini dibuat agar dapat dipergunakan sebagaimana mestinya</p>
            </>
        );
    } else if (type === 'pengantar-rujukan') {
        body = (
            <>
                <h2 className="text-center text-base font-bold">SURAT PENGANTAR RUJUKAN</h2>
                <p>
                    <strong>Kepada Yth.</strong>
                </p>
                <p>Di --</p>
                <p>Dengan Hormat,</p>
                <p>Mohon perawatan pasien sebagai berikut:</p>
                <table className="ml-4 text-sm">
                    <tbody>
                        <tr>
                            <td className="pr-2">Nama</td>
                            <td colSpan={3}>: {patient?.name ?? '-'}</td>
                        </tr>
                        <tr>
                            <td className="pr-2">Umur</td>
                            <td className="pr-2">: {getAge(patient?.birth_date)}</td>
                            <td className="pr-2">DOB</td>
                            <td>: {formatDateShort(patient?.birth_date ?? null)}</td>
                        </tr>
                        <tr>
                            <td className="pr-2">Alamat</td>
                            <td colSpan={3}>: {patient?.address ?? '-'}</td>
                        </tr>
                    </tbody>
                </table>
                <p>Dengan Diagnosis : {record.assessment || '-'}</p>
                <p>Rencana Tindakan : </p>
                <p>
                    <strong>
                        <em>*Mohon Hubungi Dokter Bila Pasien Masuk</em>
                    </strong>
                </p>
                <p>Terimakasih</p>
            </>
        );
    } else if (type === 'pernyataan-medis') {
        const lmp = hpth ? formatDateShort(hpth) : '-';
        const edd = addDaysDate(hpth, 280) ?? '-';
        body = (
            <>
                <p>
                    Letter Number : <strong>{number}</strong>
                </p>
                <h2 className="text-center text-base font-bold">MEDICAL STATEMENT LETTER</h2>
                <p>I hereby to certify</p>
                <table className="ml-4 text-sm">
                    <tbody>
                        <tr>
                            <td className="pr-2">Patient&apos;s Name</td>
                            <td className="pr-2">: {patient?.name ?? '-'}</td>
                            <td className="pr-2">MR No.</td>
                            <td>: {patient?.mr ?? '-'}</td>
                        </tr>
                        <tr>
                            <td className="pr-2">DOB</td>
                            <td colSpan={3}>: {formatDateShort(patient?.birth_date ?? null)}</td>
                        </tr>
                        <tr>
                            <td className="pr-2">Spouse Name</td>
                            <td colSpan={3}>: ____________________________________</td>
                        </tr>
                        <tr>
                            <td className="pr-2">Address</td>
                            <td colSpan={3}>: {patient?.address ?? '-'}</td>
                        </tr>
                    </tbody>
                </table>
                <p>By the examination made on {formatDateShort(record.created_at)}</p>
                <p>We found the patient is with</p>
                <table className="ml-4 text-sm">
                    <tbody>
                        <tr>
                            <td className="pr-2">Diagnosis</td>
                            <td>: {record.assessment || '-'}</td>
                        </tr>
                        <tr>
                            <td className="pr-2">LMP</td>
                            <td>: {lmp}</td>
                        </tr>
                        <tr>
                            <td className="pr-2">EDD</td>
                            <td>: {edd}</td>
                        </tr>
                    </tbody>
                </table>
                <p>Thank you for your kind attention and cooperation</p>
                <div className="flex justify-end pt-8">
                    <div className="text-center">
                        <p>Best Regards,</p>
                        <p className="mt-14 font-semibold underline">{doctor?.name ?? 'Dokter'}</p>
                    </div>
                </div>
            </>
        );
    } else if (type === 'layak-terbang') {
        body = (
            <>
                <p>
                    Letter Number : <strong>{number}</strong>
                </p>
                <h2 className="text-center text-base font-bold">TO WHOM IT MAY CONCERN</h2>
                <table className="ml-4 text-sm">
                    <tbody>
                        <tr>
                            <td rowSpan={3} className="pr-2 align-top">
                                <strong>Re:</strong>
                            </td>
                            <td className="pr-2">Patient&apos;s Name</td>
                            <td className="pr-2">: {patient?.name ?? '-'}</td>
                            <td className="pr-2">MR No.</td>
                            <td>: {patient?.mr ?? '-'}</td>
                        </tr>
                        <tr>
                            <td className="pr-2">DOB</td>
                            <td colSpan={3}>(DD/MM/YYYY) : {formatDateShort(patient?.birth_date ?? null)}</td>
                        </tr>
                        <tr>
                            <td className="pr-2">EDD</td>
                            <td colSpan={3}>: ____/____/________ (DD/MM/YYYY)</td>
                        </tr>
                    </tbody>
                </table>
                <p>Proposed dates of air travel</p>
                <table className="w-full border-collapse text-xs">
                    <thead>
                        <tr>
                            {['Date', 'Flight No.', 'From', 'To', 'Status'].map((h) => (
                                <th key={h} className="border px-2 py-1 text-left">
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {[1, 2, 3].map((row) => (
                            <tr key={row}>
                                {[1, 2, 3, 4, 5].map((cell) => (
                                    <td key={cell} className="h-6 border px-2">
                                        &nbsp;
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p>Additional Remarks: _____________________________________________</p>
                <p>In my medical opinion this person has:</p>
                <p>☐ An uncomplicated single pregnancy of ______ weeks gestation or</p>
                <p>☐ A multiple / complicated pregnancy of ______ weeks gestation and</p>
                <p>
                    is <strong>&ldquo;Fit to Travel&rdquo;</strong> for the time covering the entire journey with no
                    intended / voluntary stopover at the transit point with your airline.
                </p>
                <div className="flex justify-end pt-8">
                    <div className="text-center">
                        <p>Yours Sincerely,</p>
                        <p className="mt-14 font-semibold underline">{doctor?.name ?? 'Dokter'}</p>
                    </div>
                </div>
            </>
        );
    } else {
        body = (
            <>
                <p>
                    No. Surat Keterangan Sehat: <strong>{number}</strong>
                </p>
                <h2 className="text-center text-base font-bold underline">SURAT KETERANGAN SEHAT</h2>
                <p>Saya yang bertandatangan di bawah ini menerangkan bahwa:</p>
                <table className="ml-4 text-sm">
                    <tbody>
                        {identityRows.map(([label, value]) => (
                            <tr key={label}>
                                <td className="pr-2">{label}</td>
                                <td className="pr-2">:</td>
                                <td>{value}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p>
                    Berdasarkan hasil anamnesis atau pemeriksaan yang kami lakukan, pasien tersebut dinyatakan{' '}
                    <strong>sehat</strong>.
                </p>
                <p>Surat keterangan ini dipergunakan untuk : Melengkapi Persyaratan _________________________.</p>
                <p>Demikian surat keterangan ini diberikan untuk diketahui dan digunakan sebagaimana mestinya.</p>
                <table className="ml-4 text-sm">
                    <tbody>
                        <tr>
                            <td className="pr-2">TB/BB</td>
                            <td className="pr-2">:</td>
                            <td>
                                {record.height_cm ?? '-'}/{record.weight_kg ?? '-'}
                            </td>
                        </tr>
                        <tr>
                            <td className="pr-2">TD</td>
                            <td className="pr-2">:</td>
                            <td>{record.blood_pressure || '-'}</td>
                        </tr>
                        <tr>
                            <td className="pr-2">N</td>
                            <td className="pr-2">:</td>
                            <td>{record.heart_rate ?? '-'}</td>
                        </tr>
                        <tr>
                            <td className="pr-2">Golongan Darah</td>
                            <td className="pr-2">:</td>
                            <td />
                        </tr>
                        <tr>
                            <td className="pr-2">Buta Warna</td>
                            <td className="pr-2">:</td>
                            <td>Tidak / Ada</td>
                        </tr>
                    </tbody>
                </table>
                {signature}
            </>
        );
    }

    return (
        <>
            <Head title={title} />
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
                        Cetak Surat
                    </Button>
                </div>

                <div className="mx-auto max-w-3xl space-y-5 rounded-lg border bg-card p-8 text-sm leading-relaxed print:border-0 print:p-0">
                    {header}
                    {body}
                </div>
            </div>
        </>
    );
}
