import { Link, router } from '@inertiajs/react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
} from '@/components/ui/combobox';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { AppLayout } from '@/layouts/app/app-layout';
import type { MedicalRecord, Medication, Visit } from '@/types';

interface PrescriptionProps {
    visit: Visit;
    record: MedicalRecord;
    medications: Medication[];
}

interface MedRow {
    key: string;
    medication_id: number | null;
    name: string;
    quantity: string;
    signa: string;
}

interface CompoundItemRow {
    key: string;
    medication_id: number | null;
    name: string;
    quantity: string;
}

interface CompoundRow {
    key: string;
    mf_pulv: string;
    signa: string;
    items: CompoundItemRow[];
}

function uid(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function PrescriptionShow({ visit, record, medications }: PrescriptionProps) {
    const [medRows, setMedRows] = useState<MedRow[]>(
        (record.medications ?? []).map((m) => ({
            key: uid(),
            medication_id: m.medication_id,
            name: m.medication?.brand_name ?? m.name,
            quantity: String(m.quantity ?? ''),
            signa: m.signa ?? '',
        })),
    );
    const [compounds, setCompounds] = useState<CompoundRow[]>(
        (record.compounds ?? []).map((c) => ({
            key: uid(),
            mf_pulv: c.mf_pulv !== null && c.mf_pulv !== undefined ? String(c.mf_pulv) : '',
            signa: c.signa ?? '',
            items: (c.items ?? []).map((it) => ({
                key: uid(),
                medication_id: it.medication_id,
                name: it.medication?.brand_name ?? it.name,
                quantity: String(it.quantity ?? ''),
            })),
        })),
    );
    const [saving, setSaving] = useState(false);

    function updateMed(key: string, patch: Partial<MedRow>) {
        setMedRows((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
    }

    function addMed() {
        setMedRows((prev) => [
            ...prev,
            { key: uid(), medication_id: null, name: '', quantity: '1', signa: '3x1' },
        ]);
    }

    function updateCompound(key: string, patch: Partial<CompoundRow>) {
        setCompounds((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
    }

    function addCompound() {
        setCompounds((prev) => [
            ...prev,
            {
                key: uid(),
                mf_pulv: '',
                signa: '3x1',
                items: [{ key: uid(), medication_id: null, name: '', quantity: '1' }],
            },
        ]);
    }

    function addCompoundItem(compoundKey: string) {
        setCompounds((prev) =>
            prev.map((row) =>
                row.key === compoundKey
                    ? {
                          ...row,
                          items: [
                              ...row.items,
                              { key: uid(), medication_id: null, name: '', quantity: '1' },
                          ],
                      }
                    : row,
            ),
        );
    }

    function updateCompoundItem(
        compoundKey: string,
        itemKey: string,
        patch: Partial<CompoundItemRow>,
    ) {
        setCompounds((prev) =>
            prev.map((row) =>
                row.key === compoundKey
                    ? {
                          ...row,
                          items: row.items.map((it) =>
                              it.key === itemKey ? { ...it, ...patch } : it,
                          ),
                      }
                    : row,
            ),
        );
    }

    function removeCompoundItem(compoundKey: string, itemKey: string) {
        setCompounds((prev) =>
            prev.map((row) =>
                row.key === compoundKey
                    ? { ...row, items: row.items.filter((it) => it.key !== itemKey) }
                    : row,
            ),
        );
    }

    function save(finish: boolean) {
        setSaving(true);
        router.patch(
            `/visits/${visit.id}/prescription`,
            {
                medications: medRows.map((row) => ({
                    medication_id: row.medication_id,
                    name: row.name,
                    quantity: Number(row.quantity || 0),
                    signa: row.signa,
                })),
                compounds: compounds.map((c) => ({
                    mf_pulv: c.mf_pulv === '' ? null : Number(c.mf_pulv),
                    signa: c.signa,
                    items: c.items.map((it) => ({
                        medication_id: it.medication_id,
                        name: it.name,
                        quantity: Number(it.quantity || 0),
                    })),
                })),
                action: finish ? 'finish' : 'save',
            },
            {
                preserveScroll: true,
                onFinish: () => setSaving(false),
            },
        );
    }

    return (
        <AppLayout
            title={`Farmasi - ${visit.patient?.name ?? 'Pasien'}`}
            breadcrumbs={[
                { title: 'Farmasi', href: '/visits?stage=pharmacy' },
                { title: visit.patient?.name ?? `Kunjungan #${visit.id}` },
            ]}
        >
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-semibold tracking-tight">
                                Pemeriksaan Farmasi
                            </h1>
                            <Badge variant="outline">{visit.patient?.mr ?? '-'}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            {visit.patient?.name} &middot; {visit.patient?.address ?? '-'}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            nativeButton={false}
                            render={<Link href="/visits?stage=pharmacy" />}
                        >
                            <ArrowLeft />
                            Kembali
                        </Button>
                        <Button variant="outline" disabled={saving} onClick={() => save(false)}>
                            {saving ? 'Menyimpan...' : 'Simpan'}
                        </Button>
                        <Button disabled={saving} onClick={() => save(true)}>
                            {saving ? 'Menyimpan...' : 'Simpan & Selesai'}
                        </Button>
                    </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Identitas Pasien</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p>
                                <span className="text-muted-foreground">No. RM: </span>
                                <span className="font-mono">{visit.patient?.mr ?? '-'}</span>
                            </p>
                            <p>
                                <span className="text-muted-foreground">Nama: </span>
                                {visit.patient?.name ?? '-'}
                            </p>
                            <p>
                                <span className="text-muted-foreground">Jenis Kelamin: </span>
                                {visit.patient?.gender ?? '-'}
                            </p>
                            <p>
                                <span className="text-muted-foreground">Alamat: </span>
                                {visit.patient?.address ?? '-'}
                            </p>
                            <p>
                                <span className="text-muted-foreground">Alergi Obat: </span>
                                <span className="font-semibold text-destructive">
                                    {record.patient?.allergies || record.drug_allergies || '-'}
                                </span>
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Ringkasan Pemeriksaan</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <p className="text-muted-foreground">(S) Subyektif</p>
                                    <p className="whitespace-pre-wrap">{record.anamnesis || '-'}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">(O) Obyektif</p>
                                    <p className="whitespace-pre-wrap">{record.physical_exam || '-'}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">(A) Assesment</p>
                                    <p className="whitespace-pre-wrap">{record.assessment || '-'}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">(P) Plan</p>
                                    <p className="whitespace-pre-wrap">{record.plan || '-'}</p>
                                </div>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Diagnosis</p>
                                <div className="mt-1 flex flex-wrap gap-1.5">
                                    {(record.diagnoses ?? []).length === 0 ? (
                                        <span>-</span>
                                    ) : (
                                        (record.diagnoses ?? []).map((d) => (
                                            <Badge key={d.id} variant="secondary">
                                                {d.code ? `${d.code} - ` : ''}
                                                {d.name}
                                            </Badge>
                                        ))
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between gap-2">
                        <CardTitle className="text-base">Obat</CardTitle>
                        <Button type="button" size="sm" variant="outline" onClick={addMed}>
                            <Plus className="mr-1 size-4" />
                            Tambah Obat
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nama Obat</TableHead>
                                    <TableHead className="w-28">Jumlah</TableHead>
                                    <TableHead className="w-40">Signa</TableHead>
                                    <TableHead className="w-12" />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {medRows.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center text-muted-foreground">
                                            Belum ada obat.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    medRows.map((row) => (
                                        <TableRow key={row.key}>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <MedicationPicker
                                                        medications={medications}
                                                        medicationId={row.medication_id}
                                                        name={row.name}
                                                        onChange={(med, text) =>
                                                            updateMed(row.key, {
                                                                medication_id: med?.id ?? null,
                                                                name: med?.brand_name ?? text,
                                                            })
                                                        }
                                                    />
                                                    {row.name.trim() !== '' && row.medication_id === null && (
                                                        <Badge variant="outline" className="shrink-0">
                                                            Resep Luar
                                                        </Badge>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Input
                                                    type="number"
                                                    step="0.1"
                                                    value={row.quantity}
                                                    onChange={(e) =>
                                                        updateMed(row.key, { quantity: e.target.value })
                                                    }
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Input
                                                    value={row.signa}
                                                    onChange={(e) =>
                                                        updateMed(row.key, { signa: e.target.value })
                                                    }
                                                    placeholder="3x1"
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Button
                                                    type="button"
                                                    size="icon-xs"
                                                    variant="ghost"
                                                    onClick={() =>
                                                        setMedRows((prev) =>
                                                            prev.filter((r) => r.key !== row.key),
                                                        )
                                                    }
                                                >
                                                    <Trash2 className="size-3.5 text-destructive" />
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
                    <CardHeader className="flex flex-row items-center justify-between gap-2">
                        <CardTitle className="text-base">Obat Racik</CardTitle>
                        <Button type="button" size="sm" variant="outline" onClick={addCompound}>
                            <Plus className="mr-1 size-4" />
                            Tambah Racikan
                        </Button>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {compounds.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Belum ada obat racik.
                            </p>
                        ) : (
                            compounds.map((compound, index) => (
                                <div key={compound.key} className="space-y-3 rounded-lg border p-3">
                                    <div className="flex items-center justify-between">
                                        <p className="text-sm font-medium">Obat Racik #{index + 1}</p>
                                        <Button
                                            type="button"
                                            size="xs"
                                            variant="outline"
                                            onClick={() =>
                                                setCompounds((prev) =>
                                                    prev.filter((c) => c.key !== compound.key),
                                                )
                                            }
                                        >
                                            <Trash2 className="mr-1 size-3.5 text-destructive" />
                                            Hapus Racikan
                                        </Button>
                                    </div>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Nama Obat</TableHead>
                                                <TableHead className="w-28">Jumlah</TableHead>
                                                <TableHead className="w-12" />
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {compound.items.map((item) => (
                                                <TableRow key={item.key}>
                                                    <TableCell>
                                                        <MedicationPicker
                                                            medications={medications}
                                                            medicationId={item.medication_id}
                                                            name={item.name}
                                                            onChange={(med, text) =>
                                                                updateCompoundItem(
                                                                    compound.key,
                                                                    item.key,
                                                                    {
                                                                        medication_id: med?.id ?? null,
                                                                        name: med?.brand_name ?? text,
                                                                    },
                                                                )
                                                            }
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <Input
                                                            type="number"
                                                            step="0.1"
                                                            value={item.quantity}
                                                            onChange={(e) =>
                                                                updateCompoundItem(
                                                                    compound.key,
                                                                    item.key,
                                                                    { quantity: e.target.value },
                                                                )
                                                            }
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <Button
                                                            type="button"
                                                            size="icon-xs"
                                                            variant="ghost"
                                                            onClick={() =>
                                                                removeCompoundItem(compound.key, item.key)
                                                            }
                                                        >
                                                            <Trash2 className="size-3.5 text-destructive" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                    <Button
                                        type="button"
                                        size="xs"
                                        variant="outline"
                                        onClick={() => addCompoundItem(compound.key)}
                                    >
                                        <Plus className="mr-1 size-3.5" />
                                        Tambah Obat
                                    </Button>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <FormField label="M.F.Pulv No." htmlFor={`mf_${compound.key}`}>
                                            <Input
                                                id={`mf_${compound.key}`}
                                                type="number"
                                                value={compound.mf_pulv}
                                                onChange={(e) =>
                                                    updateCompound(compound.key, {
                                                        mf_pulv: e.target.value,
                                                    })
                                                }
                                            />
                                        </FormField>
                                        <FormField label="Signa" htmlFor={`signa_${compound.key}`}>
                                            <Input
                                                id={`signa_${compound.key}`}
                                                value={compound.signa}
                                                onChange={(e) =>
                                                    updateCompound(compound.key, {
                                                        signa: e.target.value,
                                                    })
                                                }
                                            />
                                        </FormField>
                                    </div>
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}

function MedicationPicker({
    medications,
    medicationId,
    name,
    onChange,
}: {
    medications: Medication[];
    medicationId: number | null;
    name: string;
    onChange: (med: Medication | null, text: string) => void;
}) {
    const matched = medications.find((m) => m.id === medicationId) ?? null;

    return (
        <Combobox
            items={medications}
            value={matched}
            onValueChange={(med) => onChange(med ?? null, med?.brand_name ?? '')}
            itemToStringLabel={(m) => m.brand_name}
            itemToStringValue={(m) => String(m.id)}
            filter={(m, query) => {
                const q = query.trim().toLowerCase();
                if (!q) return true;
                return (
                    m.brand_name.toLowerCase().includes(q) ||
                    (m.generic_name ?? '').toLowerCase().includes(q)
                );
            }}
        >
            <ComboboxInput
                className="w-full"
                placeholder="Pilih stok atau ketik nama obat..."
                value={name}
                showClear={Boolean(name)}
                onChange={(e) => {
                    const text = e.target.value;
                    const med =
                        medications.find((m) => m.brand_name.toLowerCase() === text.toLowerCase()) ??
                        null;
                    onChange(med, text);
                }}
            />
            <ComboboxContent className="empty:hidden">
                <ComboboxEmpty>Obat tidak ditemukan.</ComboboxEmpty>
                <ComboboxList>
                    {(m: Medication) => (
                        <ComboboxItem key={m.id} value={m}>
                            <span className="flex-1 truncate">{m.brand_name}</span>
                            <span className="text-xs text-muted-foreground">Stok: {m.stock}</span>
                        </ComboboxItem>
                    )}
                </ComboboxList>
            </ComboboxContent>
        </Combobox>
    );
}
