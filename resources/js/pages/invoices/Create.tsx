import { Link, router, useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';

import { FormField } from '@/components/common/form-field';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { AppLayout } from '@/layouts/app/app-layout';
import type { MedicalRecord, Medication, Patient, Procedure, Visit } from '@/types';

interface BillLine {
    item_type: string;
    item_id: number | null;
    name: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    is_compound: boolean;
}

interface VisitBill {
    visit: Visit;
    patient: Patient | null;
    record: MedicalRecord | null;
    lines: BillLine[];
    subtotal: number;
}

interface CreateInvoiceProps {
    patients: Patient[];
    procedures: Procedure[];
    medications: Medication[];
    visits: Visit[];
    selectedVisit?: Visit | null;
    bill?: VisitBill | null;
}

export default function InvoicesCreate({
    procedures,
    visits,
    selectedVisit = null,
    bill = null,
}: CreateInvoiceProps) {
    const { data, setData, post, processing, errors, transform } = useForm({
        visit_id: selectedVisit?.id ?? null,
        patient_id: selectedVisit?.patient_id ?? 0,
        discount: 0,
        paid_amount: '',
        extra_procedure_ids: [] as number[],
    });

    const visitItems = [
        { value: '', label: '-- Pilih Antrian Kasir --' },
        ...visits.map((v) => ({
            value: String(v.id),
            label: `#${v.queue_number} - ${v.patient?.mr ?? ''} - ${v.patient?.name ?? ''}`,
        })),
    ];

    const availableProcedureItems = useMemo(
        () => [
            { value: '', label: '-- Tambah Tindakan --' },
            ...procedures
                .filter((p) => !data.extra_procedure_ids.includes(p.id))
                .map((p) => ({
                    value: String(p.id),
                    label: `${p.name} (Rp ${(p.doctor_fee + p.assistant_fee).toLocaleString('id-ID')})`,
                })),
        ],
        [procedures, data.extra_procedure_ids],
    );

    const extraSubtotal = data.extra_procedure_ids.reduce((acc, id) => {
        const proc = procedures.find((p) => p.id === id);
        return acc + (proc ? proc.doctor_fee + proc.assistant_fee : 0);
    }, 0);
    const subtotal = (bill?.subtotal ?? 0) + extraSubtotal;
    const total = Math.max(0, subtotal - Number(data.discount || 0));
    const paid = Number(data.paid_amount || 0);
    const change = paid - total;

    function addProcedure(id: string) {
        if (!id) return;
        const numeric = Number(id);
        if (!Number.isFinite(numeric)) return;
        setData('extra_procedure_ids', [...data.extra_procedure_ids, numeric]);
    }

    function removeProcedure(id: number) {
        setData(
            'extra_procedure_ids',
            data.extra_procedure_ids.filter((v) => v !== id),
        );
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!selectedVisit) return;
        transform((form) => ({
            visit_id: form.visit_id,
            patient_id: form.patient_id,
            discount: Number(form.discount || 0),
            paid_amount: Number(form.paid_amount || 0),
            extra_procedure_ids: form.extra_procedure_ids,
            items: [],
        }));
        post('/invoices', { preserveScroll: true });
    }

    return (
        <AppLayout
            title="Buat Pembayaran"
            breadcrumbs={[
                { title: 'Invoice', href: '/invoices' },
                { title: 'Buat Pembayaran' },
            ]}
        >
            <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Antrian Kasir</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <FormField label="Pilih Pasien Antri Bayar" htmlFor="visit_id">
                            <Select
                                items={visitItems}
                                value={selectedVisit ? String(selectedVisit.id) : ''}
                                onValueChange={(val) => {
                                    if (val) {
                                        router.get('/invoices/create', { visit_id: val });
                                    }
                                }}
                            >
                                <SelectTrigger id="visit_id" className="w-full max-w-xl">
                                    <SelectValue placeholder="-- Pilih Antrian Kasir --" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        {visitItems.map((item) => (
                                            <SelectItem key={item.value} value={item.value}>
                                                {item.label}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </FormField>

                        {!selectedVisit && (
                            <p className="text-sm text-muted-foreground">
                                {visits.length === 0
                                    ? 'Tidak ada pasien dengan status antri bayar saat ini.'
                                    : 'Pilih antrian pasien untuk menampilkan rincian tagihan dari rekam medis.'}
                            </p>
                        )}

                        {selectedVisit && bill && (
                            <div className="grid gap-2 rounded-lg border p-3 text-sm sm:grid-cols-2">
                                <p>
                                    <span className="text-muted-foreground">No. RM: </span>
                                    <span className="font-mono">
                                        {bill.patient?.mr ?? selectedVisit.patient?.mr ?? '-'}
                                    </span>
                                </p>
                                <p>
                                    <span className="text-muted-foreground">Nama: </span>
                                    {bill.patient?.name ?? selectedVisit.patient?.name ?? '-'}
                                </p>
                                <p>
                                    <span className="text-muted-foreground">Alamat: </span>
                                    {bill.patient?.address ?? '-'}
                                </p>
                                <p>
                                    <span className="text-muted-foreground">Jenis Kelamin: </span>
                                    {bill.patient?.gender ?? '-'}
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {selectedVisit && bill && (
                    <>
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">
                                    Rincian Tindakan &amp; Obat dari Rekam Medis
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Jenis</TableHead>
                                            <TableHead>Nama</TableHead>
                                            <TableHead className="w-24 text-right">Jumlah</TableHead>
                                            <TableHead className="w-32 text-right">Harga</TableHead>
                                            <TableHead className="w-36 text-right">Total</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {bill.lines.length === 0 ? (
                                            <TableRow>
                                                <TableCell
                                                    colSpan={5}
                                                    className="text-center text-muted-foreground"
                                                >
                                                    Tidak ada tindakan/obat pada rekam medis kunjungan
                                                    ini.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            bill.lines.map((line, index) => (
                                                <TableRow key={`${line.item_type}-${line.item_id}-${index}`}>
                                                    <TableCell>
                                                        {line.item_type === 'procedure'
                                                            ? 'Tindakan'
                                                            : line.is_compound
                                                              ? 'Obat Racik'
                                                              : 'Obat'}
                                                    </TableCell>
                                                    <TableCell>
                                                        {line.name}
                                                        {line.is_compound && (
                                                            <Badge variant="outline" className="ml-2">
                                                                Racik
                                                            </Badge>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        {line.quantity}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        Rp {line.unit_price.toLocaleString('id-ID')}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        Rp {line.total_price.toLocaleString('id-ID')}
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Tambahan Tindakan</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="flex flex-wrap items-center gap-2">
                                    <div className="w-full max-w-md">
                                        <Select
                                            items={availableProcedureItems}
                                            value=""
                                            onValueChange={(val) => addProcedure(val ?? '')}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Tambah Tindakan" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectGroup>
                                                    {availableProcedureItems.map((item) => (
                                                        <SelectItem key={item.value} value={item.value}>
                                                            {item.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                {data.extra_procedure_ids.length > 0 && (
                                    <div className="space-y-2">
                                        {data.extra_procedure_ids.map((id) => {
                                            const proc = procedures.find((p) => p.id === id);
                                            if (!proc) return null;
                                            return (
                                                <div
                                                    key={id}
                                                    className="flex items-center justify-between rounded-lg border p-2 text-sm"
                                                >
                                                    <span className="flex items-center gap-2">
                                                        <Plus className="size-3.5 text-muted-foreground" />
                                                        {proc.name}
                                                    </span>
                                                    <span className="flex items-center gap-3">
                                                        <span>
                                                            Rp{' '}
                                                            {(
                                                                proc.doctor_fee + proc.assistant_fee
                                                            ).toLocaleString('id-ID')}
                                                        </span>
                                                        <Button
                                                            type="button"
                                                            size="icon-xs"
                                                            variant="ghost"
                                                            onClick={() => removeProcedure(id)}
                                                        >
                                                            <Trash2 className="size-3.5 text-destructive" />
                                                        </Button>
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Pembayaran</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <span>Subtotal</span>
                                        <span>Rp {subtotal.toLocaleString('id-ID')}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Diskon</span>
                                        <span>Rp {Number(data.discount || 0).toLocaleString('id-ID')}</span>
                                    </div>
                                    <div className="flex justify-between border-t pt-2 text-base font-semibold">
                                        <span>Total</span>
                                        <span>Rp {total.toLocaleString('id-ID')}</span>
                                    </div>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <FormField label="Diskon (Rp)" htmlFor="discount" error={errors.discount}>
                                        <Input
                                            id="discount"
                                            type="number"
                                            min="0"
                                            value={data.discount}
                                            onChange={(e) => setData('discount', Number(e.target.value || 0))}
                                        />
                                    </FormField>
                                    <FormField label="Bayar (Rp)" htmlFor="paid_amount" error={errors.paid_amount}>
                                        <Input
                                            id="paid_amount"
                                            type="number"
                                            min="0"
                                            value={data.paid_amount}
                                            onChange={(e) => setData('paid_amount', e.target.value)}
                                            required
                                        />
                                    </FormField>
                                </div>

                                <div className="flex justify-between text-sm">
                                    <span>Kembali</span>
                                    <span
                                        className={
                                            change < 0 ? 'font-medium text-destructive' : 'font-medium'
                                        }
                                    >
                                        Rp {change.toLocaleString('id-ID')}
                                    </span>
                                </div>

                                {errors.visit_id && (
                                    <p className="text-sm text-destructive">{errors.visit_id}</p>
                                )}

                                <div className="flex gap-2">
                                    <Button type="submit" disabled={processing || data.paid_amount === ''}>
                                        {processing ? 'Menyimpan...' : 'Bayar'}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        nativeButton={false}
                                        render={<Link href="/invoices" />}
                                    >
                                        Batal
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </>
                )}
            </form>
        </AppLayout>
    );
}
