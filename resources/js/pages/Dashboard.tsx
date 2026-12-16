import { Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircleIcon,
    CalendarClock,
    ClipboardList,
    FileText,
    Pill,
    Plus,
    Receipt,
    Stethoscope,
    Trash2,
    UserCheck,
    Users,
    Wallet,
    type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    XAxis,
    YAxis,
} from 'recharts';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from '@/components/ui/chart';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { RegisterNewPatientSheet } from '@/components/visits/register-new-patient-sheet';
import { RegisterVisitSheet } from '@/components/visits/register-visit-sheet';
import { AppLayout } from '@/layouts/app/app-layout';
import type { ClinicMember, Patient, PatientSchedule, SharedProps } from '@/types';

interface QueueRow {
    visit_id: number;
    queue_number: number;
    status: string;
    patient_id: number;
    patient_mr: string;
    patient_name: string;
    patient_address: string;
    medical_record_id: number | null;
    invoice_id: number | null;
    doctor_name: string | null;
}

interface DiagnosisSlice {
    name: string;
    count: number;
}

interface MonthlyPoint {
    month: string;
    count: number;
}

interface LowStockPoint {
    id: number;
    name: string;
    stock: number;
}

interface DashboardProps {
    remainingRM: number;
    isRMFull: boolean;
    isObgyn: boolean;
    completeProfile: boolean;
    stats: {
        patientsLast90Days: number;
        patientsToday: number;
        revenueToday: number;
        revenueMonth: number;
        pharmacyToday: number;
        pharmacyMonth: number;
        procedureToday: number;
        procedureMonth: number;
    };
    examQueue: QueueRow[];
    pharmacyQueue: QueueRow[];
    billingQueue: QueueRow[];
    completedQueue: QueueRow[];
    doctorDiagnoses: DiagnosisSlice[];
    clinicDiagnoses: DiagnosisSlice[];
    monthlyPatients: MonthlyPoint[];
    lowStockMeds: LowStockPoint[];
    upcomingSchedules: PatientSchedule[];
    patients: Patient[];
    doctors: ClinicMember[];
}

const PIE_COLORS = [
    'var(--chart-1)',
    'var(--chart-2)',
    'var(--chart-3)',
    'var(--chart-4)',
    'var(--chart-5)',
    '#0284c7',
];

const monthlyChartConfig: ChartConfig = {
    count: {
        label: 'Jumlah Pasien',
        color: 'var(--chart-1)',
    },
};

const lowStockChartConfig: ChartConfig = {
    stock: {
        label: 'Sisa Stok',
        color: 'var(--destructive)',
    },
};

function buildPieConfig(items: DiagnosisSlice[]): ChartConfig {
    const cfg: ChartConfig = {};
    items.forEach((item, index) => {
        cfg[`diag_${index}`] = {
            label: item.name,
            color: PIE_COLORS[index % PIE_COLORS.length],
        };
    });
    return cfg;
}

function formatRupiah(value: number): string {
    return `Rp ${(value ?? 0).toLocaleString('id-ID')}`;
}

function KpiCard({
    icon: Icon,
    label,
    value,
    hint,
}: {
    icon: LucideIcon;
    label: string;
    value: string | number;
    hint: string;
}) {
    return (
        <Card
            size="sm"
            className="flex-row items-center gap-2.5 px-2.5 py-2 [--card-spacing:0px]"
        >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="size-6" />
            </div>
            <div className="min-w-0 flex-1">
                <p className="truncate text-[10px] font-medium text-muted-foreground">{label}</p>
                <p className="truncate text-lg font-semibold leading-tight">{value}</p>
                <p className="truncate text-[10px] text-muted-foreground">{hint}</p>
            </div>
        </Card>
    );
}

export default function Dashboard({
    remainingRM,
    isRMFull,
    isObgyn,
    completeProfile,
    stats,
    examQueue,
    pharmacyQueue,
    billingQueue,
    completedQueue,
    doctorDiagnoses,
    clinicDiagnoses,
    monthlyPatients,
    lowStockMeds,
    upcomingSchedules,
    patients,
    doctors,
}: DashboardProps) {
    const { props } = usePage<SharedProps>();
    const clinic = props.auth?.currentClinic;

    const [registerSheetOpen, setRegisterSheetOpen] = useState(false);
    const [newPatientSheetOpen, setNewPatientSheetOpen] = useState(false);

    function handleCancelVisit(visitId: number) {
        if (!confirm('Apakah Anda yakin akan menghapus antrian ini?')) {
            return;
        }
        router.delete(`/visits/${visitId}`, { preserveScroll: true });
    }

    const doctorPieData = doctorDiagnoses.map((d, i) => ({
        key: `diag_${i}`,
        name: d.name,
        count: d.count,
        fill: PIE_COLORS[i % PIE_COLORS.length],
    }));

    const clinicPieData = clinicDiagnoses.map((d, i) => ({
        key: `diag_${i}`,
        name: d.name,
        count: d.count,
        fill: PIE_COLORS[i % PIE_COLORS.length],
    }));

    return (
        <AppLayout title="Beranda" breadcrumbs={[]}>
            <div className="space-y-6">
                {/* Alerts Shadcn Default */}
                {isRMFull && (
                    <Alert variant="destructive">
                        <AlertCircleIcon />
                        <AlertTitle>Rekam Medis Penuh!</AlertTitle>
                        <AlertDescription>
                            Hubungi Administrator untuk menambah kapasitas Rekam Medis klinik Anda.
                        </AlertDescription>
                    </Alert>
                )}

                {!completeProfile && (
                    <Alert variant="destructive">
                        <AlertCircleIcon />
                        <AlertTitle>Lengkapi Profil Dokter!</AlertTitle>
                        <AlertDescription>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <span>
                                    Harap lengkapi profil dokter Anda (nomor telepon, jenis kelamin, tanggal
                                    lahir, dan alamat).
                                </span>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => router.visit('/settings/profile')}
                                >
                                    Lengkapi
                                </Button>
                            </div>
                        </AlertDescription>
                    </Alert>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            {clinic ? clinic.name : 'Beranda REMIO'}
                        </h1>
                        <p
                            className={`text-sm ${
                                remainingRM <= 10
                                    ? 'font-semibold text-destructive'
                                    : 'text-muted-foreground'
                            }`}
                        >
                            Sisa Deposit RM Anda: {remainingRM}
                            {remainingRM <= 10 ? ' — Segera lakukan TOPUP RM.' : ''}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            size="sm"
                            variant="outline"
                            nativeButton={false}
                            render={<Link href="/schedules" />}
                        >
                            <Plus className="mr-1 size-4" />
                            Janjian
                        </Button>
                        <Button
                            size="sm"
                            type="button"
                            variant="outline"
                            onClick={() => setRegisterSheetOpen(true)}
                        >
                            <Plus className="mr-1 size-4" />
                            Pasien Lama
                        </Button>
                        <Button size="sm" type="button" onClick={() => setNewPatientSheetOpen(true)}>
                            <Plus className="mr-1 size-4" />
                            Pasien Baru
                        </Button>
                    </div>
                </div>

                {/* 8 KPI Cards di Atas Card Antrian */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <KpiCard
                        icon={Users}
                        label="Pasien 3 Bulan Terakhir"
                        value={stats.patientsLast90Days}
                        hint="90 hari terakhir"
                    />
                    <KpiCard
                        icon={ClipboardList}
                        label="Pasien Hari Ini"
                        value={stats.patientsToday}
                        hint="Kunjungan hari ini"
                    />
                    <KpiCard
                        icon={Receipt}
                        label="Total Pendapatan Hari Ini"
                        value={formatRupiah(stats.revenueToday)}
                        hint="Invoice dibayar hari ini"
                    />
                    <KpiCard
                        icon={Wallet}
                        label="Total Pendapatan Bulan Ini"
                        value={formatRupiah(stats.revenueMonth)}
                        hint="Akumulasi bulan berjalan"
                    />
                    <KpiCard
                        icon={Pill}
                        label="Pendapatan Farmasi Hari Ini"
                        value={formatRupiah(stats.pharmacyToday)}
                        hint="Penjualan obat hari ini"
                    />
                    <KpiCard
                        icon={Pill}
                        label="Pendapatan Farmasi Bulan Ini"
                        value={formatRupiah(stats.pharmacyMonth)}
                        hint="Penjualan obat bulan ini"
                    />
                    <KpiCard
                        icon={FileText}
                        label="Pendapatan Tindakan Hari Ini"
                        value={formatRupiah(stats.procedureToday)}
                        hint="Tindakan medis hari ini"
                    />
                    <KpiCard
                        icon={FileText}
                        label="Pendapatan Tindakan Bulan Ini"
                        value={formatRupiah(stats.procedureMonth)}
                        hint="Tindakan medis bulan ini"
                    />
                </div>

                {/* 4 Tabel Antrian & Pelayanan */}
                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-3">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Stethoscope className="size-4 text-primary" />
                                    Antrian Pemeriksaan
                                </CardTitle>
                                <CardDescription>Pasien menunggu dan sedang diperiksa hari ini.</CardDescription>
                            </div>
                            <Badge variant="outline">{examQueue.length}</Badge>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-16">Antrian</TableHead>
                                        <TableHead>MR</TableHead>
                                        <TableHead>Nama</TableHead>
                                        <TableHead>Alamat</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {examQueue.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={5} className="text-center text-muted-foreground">
                                                Belum ada antrian pemeriksaan.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        examQueue.map((row) => (
                                            <TableRow key={row.visit_id}>
                                                <TableCell className="font-medium">#{row.queue_number}</TableCell>
                                                <TableCell className="font-mono text-xs">{row.patient_mr}</TableCell>
                                                <TableCell className="font-medium">{row.patient_name}</TableCell>
                                                <TableCell className="max-w-36 truncate text-xs text-muted-foreground">
                                                    {row.patient_address || '-'}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="inline-flex items-center gap-1">
                                                        <Button
                                                            size="xs"
                                                            variant="outline"
                                                            nativeButton={false}
                                                            render={
                                                                <Link
                                                                    href={
                                                                        row.medical_record_id
                                                                            ? `/medical-records/${row.medical_record_id}/edit`
                                                                            : `/medical-records/create?visit_id=${row.visit_id}`
                                                                    }
                                                                />
                                                            }
                                                        >
                                                            Proses
                                                        </Button>
                                                        {row.status === 'queued' && (
                                                            <Button
                                                                size="icon-xs"
                                                                variant="ghost"
                                                                onClick={() => handleCancelVisit(row.visit_id)}
                                                                title="Hapus antrian"
                                                            >
                                                                <Trash2 className="size-3.5 text-destructive" />
                                                            </Button>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                            {isObgyn && (
                                <div className="flex flex-wrap gap-2 pt-3">
                                    <Button
                                        size="xs"
                                        variant="outline"
                                        nativeButton={false}
                                        render={<Link href="/hpl/bulanan" />}
                                    >
                                        Pasien HPL Bulan ini
                                    </Button>
                                    <Button
                                        size="xs"
                                        variant="outline"
                                        nativeButton={false}
                                        render={<Link href="/hpl/mingguan" />}
                                    >
                                        Pasien HPL Minggu ini
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-3">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Pill className="size-4 text-primary" />
                                    Antrian Farmasi
                                </CardTitle>
                                <CardDescription>Pasien menunggu penyiapan resep obat.</CardDescription>
                            </div>
                            <Badge variant="outline">{pharmacyQueue.length}</Badge>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>MR</TableHead>
                                        <TableHead>Nama</TableHead>
                                        <TableHead>Alamat</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {pharmacyQueue.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={4} className="text-center text-muted-foreground">
                                                Belum ada antrian farmasi.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        pharmacyQueue.map((row) => (
                                            <TableRow key={row.visit_id}>
                                                <TableCell className="font-mono text-xs">{row.patient_mr}</TableCell>
                                                <TableCell className="font-medium">{row.patient_name}</TableCell>
                                                <TableCell className="max-w-40 truncate text-xs text-muted-foreground">
                                                    {row.patient_address || '-'}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Button
                                                        size="xs"
                                                        variant="outline"
                                                        nativeButton={false}
                                                        render={
                                                            <Link
                                                                href={`/visits/${row.visit_id}/prescription`}
                                                            />
                                                        }
                                                    >
                                                        Resep
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-3">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Wallet className="size-4 text-primary" />
                                    Antrian Pembayaran
                                </CardTitle>
                                <CardDescription>Pasien menunggu penyelesaian tagihan kasir.</CardDescription>
                            </div>
                            <Badge variant="outline">{billingQueue.length}</Badge>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>MR</TableHead>
                                        <TableHead>Nama</TableHead>
                                        <TableHead>Alamat</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {billingQueue.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={4} className="text-center text-muted-foreground">
                                                Belum ada antrian pembayaran.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        billingQueue.map((row) => (
                                            <TableRow key={row.visit_id}>
                                                <TableCell className="font-mono text-xs">{row.patient_mr}</TableCell>
                                                <TableCell className="font-medium">{row.patient_name}</TableCell>
                                                <TableCell className="max-w-40 truncate text-xs text-muted-foreground">
                                                    {row.patient_address || '-'}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Button
                                                        size="xs"
                                                        variant="outline"
                                                        nativeButton={false}
                                                        render={
                                                            <Link
                                                                href={`/invoices/create?visit_id=${row.visit_id}`}
                                                            />
                                                        }
                                                    >
                                                        Bayar
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-3">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <UserCheck className="size-4 text-primary" />
                                    Pasien Selesai
                                </CardTitle>
                                <CardDescription>5 kunjungan terakhir yang telah selesai.</CardDescription>
                            </div>
                            <Badge variant="secondary">5 Terakhir</Badge>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>MR</TableHead>
                                        <TableHead>Nama</TableHead>
                                        <TableHead>Alamat</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {completedQueue.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={4} className="text-center text-muted-foreground">
                                                Belum ada pasien selesai.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        completedQueue.map((row) => (
                                            <TableRow key={row.visit_id}>
                                                <TableCell className="font-mono text-xs">{row.patient_mr}</TableCell>
                                                <TableCell className="font-medium">{row.patient_name}</TableCell>
                                                <TableCell className="max-w-36 truncate text-xs text-muted-foreground">
                                                    {row.patient_address || '-'}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="inline-flex items-center gap-1">
                                                        {row.invoice_id && (
                                                            <Button
                                                                size="xs"
                                                                variant="outline"
                                                                nativeButton={false}
                                                                render={
                                                                    <Link href={`/invoices/${row.invoice_id}`} />
                                                                }
                                                            >
                                                                Invoice
                                                            </Button>
                                                        )}
                                                        {row.medical_record_id && (
                                                            <Button
                                                                size="xs"
                                                                variant="outline"
                                                                nativeButton={false}
                                                                render={
                                                                    <Link
                                                                        href={`/medical-records/${row.medical_record_id}`}
                                                                    />
                                                                }
                                                            >
                                                                RM
                                                            </Button>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>

                {/* 4 Chart Shadcn */}
                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Persentase Hasil Diagnosis Dokter</CardTitle>
                            <CardDescription>Distribusi diagnosis terbanyak yang Anda tangani.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {doctorPieData.length === 0 ? (
                                <p className="py-12 text-center text-sm text-muted-foreground">
                                    Belum ada data diagnosis dokter.
                                </p>
                            ) : (
                                <ChartContainer
                                    config={buildPieConfig(doctorDiagnoses)}
                                    className="mx-auto aspect-square max-h-64"
                                >
                                    <PieChart>
                                        <ChartTooltip content={<ChartTooltipContent nameKey="name" />} />
                                        <Pie
                                            data={doctorPieData}
                                            dataKey="count"
                                            nameKey="key"
                                            innerRadius={45}
                                            strokeWidth={2}
                                        >
                                            {doctorPieData.map((entry) => (
                                                <Cell key={entry.key} fill={entry.fill} />
                                            ))}
                                        </Pie>
                                        <ChartLegend content={<ChartLegendContent nameKey="key" />} />
                                    </PieChart>
                                </ChartContainer>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Persentase Hasil Diagnosis Klinik</CardTitle>
                            <CardDescription>Distribusi diagnosis terbanyak di klinik aktif.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {clinicPieData.length === 0 ? (
                                <p className="py-12 text-center text-sm text-muted-foreground">
                                    Belum ada data diagnosis klinik.
                                </p>
                            ) : (
                                <ChartContainer
                                    config={buildPieConfig(clinicDiagnoses)}
                                    className="mx-auto aspect-square max-h-64"
                                >
                                    <PieChart>
                                        <ChartTooltip content={<ChartTooltipContent nameKey="name" />} />
                                        <Pie
                                            data={clinicPieData}
                                            dataKey="count"
                                            nameKey="key"
                                            innerRadius={45}
                                            strokeWidth={2}
                                        >
                                            {clinicPieData.map((entry) => (
                                                <Cell key={entry.key} fill={entry.fill} />
                                            ))}
                                        </Pie>
                                        <ChartLegend content={<ChartLegendContent nameKey="key" />} />
                                    </PieChart>
                                </ChartContainer>
                            )}
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Pasien 12 Bulan Terakhir</CardTitle>
                        <CardDescription>Jumlah pasien tertangani per bulan selama 12 bulan terakhir.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ChartContainer config={monthlyChartConfig} className="h-64 w-full">
                            <BarChart data={monthlyPatients}>
                                <CartesianGrid vertical={false} />
                                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                                <ChartTooltip content={<ChartTooltipContent />} />
                                <Bar dataKey="count" fill="var(--color-count)" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ChartContainer>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="text-base text-destructive">
                                Stok Obat Kurang dari 30 Sediaan
                            </CardTitle>
                            <CardDescription>Daftar obat dengan stok menipis (mis. &lt; 30 tablet).</CardDescription>
                        </div>
                        <Button
                            size="xs"
                            variant="outline"
                            nativeButton={false}
                            render={<Link href="/medications" />}
                        >
                            Kelola Obat
                        </Button>
                    </CardHeader>
                    <CardContent>
                        {lowStockMeds.length === 0 ? (
                            <p className="py-10 text-center text-sm text-muted-foreground">
                                Semua stok obat aman (&ge; 30 sediaan).
                            </p>
                        ) : (
                            <ChartContainer config={lowStockChartConfig} className="h-64 w-full">
                                <BarChart data={lowStockMeds}>
                                    <CartesianGrid vertical={false} />
                                    <XAxis dataKey="name" tickLine={false} axisLine={false} />
                                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                                    <ChartTooltip content={<ChartTooltipContent />} />
                                    <Bar dataKey="stock" fill="var(--color-stock)" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ChartContainer>
                        )}
                    </CardContent>
                </Card>

                {/* Pengingat Jadwal Pasien (Notif Canvas Legacy) */}
                {upcomingSchedules.length > 0 && (
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <CalendarClock className="size-4 text-primary" />
                                    Pengingat Jadwal Kontrol Pasien
                                </CardTitle>
                                <CardDescription>
                                    Jadwal kontrol yang sudah jatuh tempo dan belum diproses.
                                </CardDescription>
                            </div>
                            <Button
                                size="xs"
                                variant="outline"
                                nativeButton={false}
                                render={<Link href="/schedules" />}
                            >
                                Lihat Semua
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Tanggal</TableHead>
                                        <TableHead>Pasien</TableHead>
                                        <TableHead>Agenda</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {upcomingSchedules.map((sch) => (
                                        <TableRow key={sch.id}>
                                            <TableCell className="text-xs font-medium">
                                                {sch.next_visit.slice(0, 10)}
                                            </TableCell>
                                            <TableCell>{sch.patient?.name ?? '-'}</TableCell>
                                            <TableCell className="text-muted-foreground">{sch.agenda}</TableCell>
                                            <TableCell>
                                                <div className="flex justify-end gap-2">
                                                    <Button
                                                        size="xs"
                                                        variant="outline"
                                                        onClick={() =>
                                                            router.post(
                                                                `/schedules/${sch.id}/queue`,
                                                                {},
                                                                { preserveScroll: true },
                                                            )
                                                        }
                                                    >
                                                        Tambahkan ke Antrian
                                                    </Button>
                                                    <Button
                                                        size="xs"
                                                        variant="ghost"
                                                        onClick={() => {
                                                            if (
                                                                window.confirm(
                                                                    'Batalkan jadwal kontrol ini?',
                                                                )
                                                            ) {
                                                                router.patch(
                                                                    `/schedules/${sch.id}`,
                                                                    { status: 'cancelled' },
                                                                    { preserveScroll: true },
                                                                );
                                                            }
                                                        }}
                                                    >
                                                        Batalkan
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                )}
            </div>

            <RegisterVisitSheet
                open={registerSheetOpen}
                onOpenChange={setRegisterSheetOpen}
                patients={patients}
                doctors={doctors}
            />
            <RegisterNewPatientSheet
                open={newPatientSheetOpen}
                onOpenChange={setNewPatientSheetOpen}
                doctors={doctors}
            />
        </AppLayout>
    );
}
