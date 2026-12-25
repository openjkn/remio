import { Link } from '@inertiajs/react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AppLayout } from '@/layouts/app/app-layout';

interface MonthlyTotal {
    month: string;
    total: number;
}

interface AdminIndexProps {
    stats: {
        users: number;
        clinics: number;
        patients: number;
    };
    monthlyRecords: MonthlyTotal[];
    monthlyUsers: MonthlyTotal[];
    clinicQuotas: { id: number; name: string; max_rm: number; used: number }[];
}

function monthLabel(month: string): string {
    return new Date(`${month}-01T00:00:00`).toLocaleDateString('id-ID', { month: 'short', year: '2-digit' });
}

function MonthlyChart({
    title,
    description,
    label,
    data,
}: {
    title: string;
    description: string;
    label: string;
    data: MonthlyTotal[];
}) {
    const config: ChartConfig = { total: { label, color: 'var(--chart-3)' } };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent>
                <ChartContainer config={config} className="h-64 w-full">
                    <BarChart data={data}>
                        <CartesianGrid vertical={false} />
                        <XAxis dataKey="month" tickFormatter={monthLabel} tickLine={false} axisLine={false} />
                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={40} />
                        <ChartTooltip
                            content={<ChartTooltipContent labelFormatter={(value) => monthLabel(String(value))} />}
                        />
                        <Bar dataKey="total" fill="var(--color-total)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ChartContainer>
            </CardContent>
        </Card>
    );
}

export default function AdminIndex({ stats, monthlyRecords, monthlyUsers, clinicQuotas }: AdminIndexProps) {
    return (
        <AppLayout title="Panel Admin" breadcrumbs={[{ title: 'Panel Admin' }]}>
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Panel Admin Platform</h1>
                    <p className="text-sm text-muted-foreground">Ringkasan pemakaian seluruh klinik.</p>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                    {[
                        ['Total Pengguna', stats.users],
                        ['Total Klinik', stats.clinics],
                        ['Total Pasien', stats.patients],
                    ].map(([label, value]) => (
                        <Card key={label}>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium">{label}</CardTitle>
                            </CardHeader>
                            <CardContent className="text-2xl font-semibold">
                                {Number(value).toLocaleString('id-ID')}
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    <MonthlyChart
                        title="Rekam Medis per Bulan"
                        description="Rekam medis yang dibuat di semua klinik, 12 bulan terakhir."
                        label="Rekam medis"
                        data={monthlyRecords}
                    />
                    <MonthlyChart
                        title="Pengguna Baru per Bulan"
                        description="Akun yang dibuat, 12 bulan terakhir."
                        label="Pengguna baru"
                        data={monthlyUsers}
                    />
                </div>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="text-base">Sisa Kuota RM Paling Sedikit</CardTitle>
                            <CardDescription>Klinik yang paling dekat dengan batas rekam medisnya.</CardDescription>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            nativeButton={false}
                            render={<Link href="/admin/clinics" />}
                        >
                            Kelola Klinik
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Klinik</TableHead>
                                    <TableHead className="text-right">Terpakai</TableHead>
                                    <TableHead className="text-right">Kuota</TableHead>
                                    <TableHead className="text-right">Sisa</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {clinicQuotas.map((clinic) => (
                                    <TableRow key={clinic.id}>
                                        <TableCell className="font-medium">
                                            <Link href={`/admin/clinics/${clinic.id}`} className="hover:underline">
                                                {clinic.name}
                                            </Link>
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">{clinic.used}</TableCell>
                                        <TableCell className="text-right tabular-nums">{clinic.max_rm}</TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {Math.max(0, clinic.max_rm - clinic.used)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
