import { Link } from '@inertiajs/react';
import {
    BookOpen,
    ClipboardList,
    FileText,
    Headphones,
    Pill,
    Receipt,
    ShieldCheck,
    Users,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AppLayout } from '@/layouts/app/app-layout';

const workflow = [
    {
        icon: ClipboardList,
        title: 'Pendaftaran',
        description:
            'Daftarkan pasien baru atau pilih pasien lama, lalu masukkan ke antrian kunjungan.',
    },
    {
        icon: FileText,
        title: 'Pemeriksaan',
        description:
            'Dokter mengisi tanda vital, SOAP, diagnosis ICD-10, tindakan, serta resep obat dan racik.',
    },
    {
        icon: Pill,
        title: 'Farmasi',
        description:
            'Petugas farmasi menyiapkan obat sesuai resep, lalu meneruskan kunjungan ke kasir.',
    },
    {
        icon: Receipt,
        title: 'Kasir',
        description:
            'Proses pembayaran tindakan dan obat, cetak invoice, dan selesaikan kunjungan pasien.',
    },
];

const guides = [
    {
        icon: Users,
        title: 'Manajemen Pasien & Master Data',
        items: [
            'Gunakan menu Manajemen untuk mengelola pasien, obat, tindakan, jadwal kontrol, dan template SOAP.',
            'Data rekam medis dapat dibuka kembali melalui menu Rekam Medis.',
            'Semua perubahan langsung tersimpan di basis data klinik.',
        ],
    },
    {
        icon: ShieldCheck,
        title: 'Akun & Keamanan',
        items: [
            'Ubah data profil dan kata sandi melalui submenu Akun.',
            'Kelola sesi login aktif pada halaman Keamanan.',
            'Sesi yang tidak dikenal dapat dikeluarkan dari perangkat ini.',
        ],
    },
];

export default function HelpIndex() {
    return (
        <AppLayout title="Bantuan" breadcrumbs={[{ title: 'Bantuan' }]}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Bantuan</h1>
                        <p className="text-sm text-muted-foreground">
                            Panduan singkat penggunaan REMIO untuk alur pelayanan klinik.
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        nativeButton={false}
                        render={<Link href="/feedbacks" />}
                    >
                        <Headphones />
                        Kirim Masukan
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <BookOpen className="size-4" />
                            Alur Pelayanan Pasien
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            {workflow.map((step, index) => {
                                const Icon = step.icon;
                                return (
                                    <div key={step.title} className="rounded-lg border p-4">
                                        <div className="mb-3 flex items-center gap-2">
                                            <span className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold text-primary">
                                                {index + 1}
                                            </span>
                                            <Icon className="size-4 text-primary" />
                                        </div>
                                        <p className="text-sm font-semibold">{step.title}</p>
                                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                            {step.description}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>

                <div className="grid gap-6 lg:grid-cols-2">
                    {guides.map((guide) => {
                        const Icon = guide.icon;
                        return (
                            <Card key={guide.title}>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <Icon className="size-4" />
                                        {guide.title}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <ul className="space-y-2 text-sm text-muted-foreground">
                                        {guide.items.map((item) => (
                                            <li key={item} className="flex gap-2">
                                                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                                                <span>{item}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Butuh Bantuan Lain?</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center justify-between gap-3 text-sm">
                        <p className="text-muted-foreground">
                            Hubungi tim REMIO melalui email{' '}
                            <a
                                href="mailto:rekmed.indonesia@gmail.com"
                                className="font-medium text-primary hover:underline"
                            >
                                rekmed.indonesia@gmail.com
                            </a>{' '}
                            atau kirim laporan melalui menu Feedback.
                        </p>
                        <Button
                            size="sm"
                            nativeButton={false}
                            render={<Link href="/feedbacks" />}
                        >
                            Buka Feedback
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
