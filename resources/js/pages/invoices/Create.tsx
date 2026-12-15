import { Link, useForm } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { useMemo } from 'react';

import { FormField } from '@/components/common/form-field';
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
import { AppLayout } from '@/layouts/app/app-layout';
import type { Medication, Patient, Procedure, Visit } from '@/types';

interface CreateInvoiceProps {
    patients: Patient[];
    procedures: Procedure[];
    medications: Medication[];
    visits: Visit[];
}

interface DraftItem {
    item_type: 'procedure' | 'medication';
    item_id: number | null;
    name: string;
    quantity: number;
    unit_price: number;
}

export default function InvoicesCreate({
    patients,
    procedures,
    medications,
    visits,
}: CreateInvoiceProps) {
    const { data, setData, post, processing, errors } = useForm({
        visit_id: null as number | null,
        patient_id: visits[0]?.patient_id ?? patients[0]?.id ?? 0,
        discount: 0,
        paid_amount: 0,
        items: [] as DraftItem[],
    });

    const visitItems = [
        { value: '', label: '-- Pilih Antrian (Opsional) --' },
        ...visits.map((v) => ({
            value: String(v.id),
            label: `#${v.queue_number} - ${v.patient?.name ?? ''}`,
        })),
    ];
    const patientItems = [
        { value: '0', label: '-- Pilih Pasien --' },
        ...patients.map((p) => ({ value: String(p.id), label: `${p.mr} - ${p.name}` })),
    ];
    const procedureItems = [
        { value: '', label: '-- Pilih Tindakan --' },
        ...procedures.map((p) => ({
            value: String(p.id),
            label: `${p.name} (Rp ${(p.doctor_fee + p.assistant_fee).toLocaleString('id-ID')})`,
        })),
    ];
    const medicationItems = [
        { value: '', label: '-- Pilih Obat --' },
        ...medications.map((m) => ({
            value: String(m.id),
            label: `${m.brand_name} (Rp ${m.sell_price.toLocaleString('id-ID')})`,
        })),
    ];

    const subtotal = useMemo(
        () => data.items.reduce((acc, it) => acc + it.quantity * it.unit_price, 0),
        [data.items],
    );
    const total = Math.max(0, subtotal - Number(data.discount || 0));
    const change = Math.max(0, Number(data.paid_amount || 0) - total);

    function addProcedure(id: string) {
        const proc = procedures.find((p) => String(p.id) === id);
        if (!proc) return;
        setData('items', [
            ...data.items,
            {
                item_type: 'procedure',
                item_id: proc.id,
                name: proc.name,
                quantity: 1,
                unit_price: proc.doctor_fee + proc.assistant_fee,
            },
        ]);
    }

    function addMedication(id: string) {
        const med = medications.find((m) => String(m.id) === id);
        if (!med) return;
        setData('items', [
            ...data.items,
            {
                item_type: 'medication',
                item_id: med.id,
                name: med.brand_name,
                quantity: 1,
                unit_price: med.sell_price,
            },
        ]);
    }

    function removeItem(idx: number) {
        setData(
            'items',
            data.items.filter((_, i) => i !== idx),
        );
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        post('/invoices');
    }

    return (
        <AppLayout
            title="Buat Pembayaran"
            breadcrumbs={[
                { title: 'Beranda', href: '/dashboard' },
                { title: 'Kasir', href: '/invoices' },
                { title: 'Buat Pembayaran' },
            ]}
        >
            <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Data Tagihan</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-2">
                        {visits.length > 0 && (
                            <FormField label="Dari Antrian Kasir" htmlFor="visit_id">
                                <Select
                                    items={visitItems}
                                    value={data.visit_id ? String(data.visit_id) : ''}
                                    onValueChange={(val) => {
                                        const v = visits.find((item) => String(item.id) === val);
                                        setData((prev) => ({
                                            ...prev,
                                            visit_id: v ? v.id : null,
                                            patient_id: v ? v.patient_id : prev.patient_id,
                                        }));
                                    }}
                                >
                                    <SelectTrigger id="visit_id" className="w-full">
                                        <SelectValue placeholder="-- Pilih Antrian (Opsional) --" />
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
                        )}

                        <FormField label="Pasien" htmlFor="patient_id" error={errors.patient_id}>
                            <Select
                                items={patientItems}
                                value={String(data.patient_id)}
                                onValueChange={(val) => setData('patient_id', Number(val ?? 0))}
                                required
                            >
                                <SelectTrigger id="patient_id" className="w-full">
                                    <SelectValue placeholder="-- Pilih Pasien --" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        {patientItems.map((item) => (
                                            <SelectItem key={item.value} value={item.value}>
                                                {item.label}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </FormField>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Rincian Tindakan &amp; Obat</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <FormField label="Tambah Tindakan" htmlFor="add_proc">
                                <Select
                                    items={procedureItems}
                                    value=""
                                    onValueChange={(val) => {
                                        if (val) addProcedure(val);
                                    }}
                                >
                                    <SelectTrigger id="add_proc" className="w-full">
                                        <SelectValue placeholder="-- Pilih Tindakan --" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectGroup>
                                            {procedureItems.map((item) => (
                                                <SelectItem key={item.value} value={item.value}>
                                                    {item.label}
                                                </SelectItem>
                                            ))}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </FormField>

                            <FormField label="Tambah Obat" htmlFor="add_med">
                                <Select
                                    items={medicationItems}
                                    value=""
                                    onValueChange={(val) => {
                                        if (val) addMedication(val);
                                    }}
                                >
                                    <SelectTrigger id="add_med" className="w-full">
                                        <SelectValue placeholder="-- Pilih Obat --" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectGroup>
                                            {medicationItems.map((item) => (
                                                <SelectItem key={item.value} value={item.value}>
                                                    {item.label}
                                                </SelectItem>
                                            ))}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </FormField>
                        </div>

                        {data.items.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Belum ada item ditambahkan.
                            </p>
                        ) : (
                            <div className="space-y-2">
                                {data.items.map((item, idx) => (
                                    <div
                                        key={`${item.item_type}-${idx}`}
                                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                                    >
                                        <div>
                                            <p className="font-medium">{item.name}</p>
                                            <p className="text-xs text-muted-foreground">
                                                Rp {item.unit_price.toLocaleString('id-ID')} &times;{' '}
                                                {item.quantity}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <Input
                                                type="number"
                                                min={1}
                                                className="w-20"
                                                value={item.quantity}
                                                onChange={(e) => {
                                                    const qty = Math.max(
                                                        1,
                                                        Number(e.target.value) || 1,
                                                    );
                                                    const next = [...data.items];
                                                    next[idx] = { ...item, quantity: qty };
                                                    setData('items', next);
                                                }}
                                            />
                                            <span className="w-28 text-right font-semibold">
                                                Rp{' '}
                                                {(item.quantity * item.unit_price).toLocaleString(
                                                    'id-ID',
                                                )}
                                            </span>
                                            <Button
                                                type="button"
                                                size="icon-xs"
                                                variant="ghost"
                                                onClick={() => removeItem(idx)}
                                            >
                                                <Trash2 className="size-4 text-destructive" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                        {errors.items && <p className="text-sm text-destructive">{errors.items}</p>}

                        <div className="grid gap-4 border-t pt-4 sm:grid-cols-4">
                            <div>
                                <p className="text-xs text-muted-foreground">Subtotal</p>
                                <p className="text-lg font-semibold">
                                    Rp {subtotal.toLocaleString('id-ID')}
                                </p>
                            </div>
                            <FormField label="Diskon (Rp)" htmlFor="discount">
                                <Input
                                    id="discount"
                                    type="number"
                                    min={0}
                                    value={data.discount}
                                    onChange={(e) => setData('discount', Number(e.target.value) || 0)}
                                />
                            </FormField>
                            <FormField
                                label="Jumlah Bayar (Rp)"
                                htmlFor="paid_amount"
                                error={errors.paid_amount}
                            >
                                <Input
                                    id="paid_amount"
                                    type="number"
                                    min={0}
                                    value={data.paid_amount}
                                    onChange={(e) =>
                                        setData('paid_amount', Number(e.target.value) || 0)
                                    }
                                    required
                                />
                            </FormField>
                            <div>
                                <p className="text-xs text-muted-foreground">Total / Kembali</p>
                                <p className="text-base font-semibold">
                                    Rp {total.toLocaleString('id-ID')}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    Kembali: Rp {change.toLocaleString('id-ID')}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="flex gap-2">
                    <Button type="submit" disabled={processing}>
                        {processing ? 'Memproses...' : 'Simpan & Cetak Struk'}
                    </Button>
                    <Button
                        variant="outline"
                        nativeButton={false}
                        render={<Link href="/invoices" />}
                    >
                        Batal
                    </Button>
                </div>
            </form>
        </AppLayout>
    );
}
