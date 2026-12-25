import { router } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';

import { PaginationBar } from '@/components/common/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { AppLayout } from '@/layouts/app/app-layout';
import type { Clinic, MedicalRecord, Paginated, Visit } from '@/types';

interface DuplicateRecordsProps {
    visits: Paginated<Visit & { clinic?: Clinic }>;
    records: MedicalRecord[];
}

function names(items: { name: string }[] | undefined): string {
    return items?.map((item) => item.name).join(', ') || '-';
}

export default function DuplicateRecords({ visits, records }: DuplicateRecordsProps) {
    const [selected, setSelected] = useState<number[]>([]);

    function toggle(id: number, checked: boolean) {
        setSelected((ids) => (checked ? [...ids, id] : ids.filter((other) => other !== id)));
    }

    function handleDelete() {
        const wholeVisit = visits.data.some((visit) =>
            records.filter((record) => record.visit_id === visit.id).every((record) => selected.includes(record.id)),
        );
        const message = wholeVisit
            ? 'Ada kunjungan yang SEMUA rekam medisnya terpilih, sehingga tidak ada yang tersisa. Tetap hapus?'
            : `Hapus ${selected.length} rekam medis ganda terpilih?`;
        if (!window.confirm(message)) return;
        router.delete('/admin/duplicate-records', {
            data: { record_ids: selected },
            preserveScroll: true,
            onSuccess: () => setSelected([]),
        });
    }

    return (
        <AppLayout title="RM Ganda" breadcrumbs={[{ title: 'Admin' }, { title: 'RM Ganda' }]}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Rekam Medis Ganda</h1>
                        <p className="text-sm text-muted-foreground">
                            Kunjungan yang memiliki lebih dari satu rekam medis.
                        </p>
                    </div>
                    <Button variant="destructive" disabled={selected.length === 0} onClick={handleDelete}>
                        <Trash2 />
                        Hapus Terpilih ({selected.length})
                    </Button>
                </div>

                {visits.data.length === 0 && (
                    <p className="rounded-lg border p-8 text-center text-sm text-muted-foreground">
                        Tidak ada rekam medis ganda.
                    </p>
                )}

                {visits.data.map((visit) => (
                    <Card key={visit.id}>
                        <CardHeader>
                            <CardTitle className="text-base">
                                {visit.patient?.mr} - {visit.patient?.name}
                            </CardTitle>
                            <p className="text-xs text-muted-foreground">
                                {visit.clinic?.name} &middot; Kunjungan {visit.visit_date.slice(0, 10)}
                            </p>
                        </CardHeader>
                        <CardContent className="grid gap-3 md:grid-cols-2">
                            {records
                                .filter((record) => record.visit_id === visit.id)
                                .map((record) => (
                                    <label
                                        key={record.id}
                                        className="flex cursor-pointer gap-3 rounded-lg border p-3 text-sm"
                                    >
                                        <Checkbox
                                            checked={selected.includes(record.id)}
                                            onCheckedChange={(checked) => toggle(record.id, checked === true)}
                                        />
                                        <span className="min-w-0 space-y-1">
                                            <span className="flex flex-wrap items-center gap-2 font-medium">
                                                RM #{record.id}
                                                {record.locked && <Badge variant="secondary">Terkunci</Badge>}
                                            </span>
                                            <span className="block text-xs text-muted-foreground">
                                                {record.doctor?.name ?? '-'} &middot;{' '}
                                                {new Date(record.created_at).toLocaleString('id-ID')}
                                            </span>
                                            <span className="block">S: {record.anamnesis || '-'}</span>
                                            <span className="block">O: {record.physical_exam || '-'}</span>
                                            <span className="block">A: {record.assessment || '-'}</span>
                                            <span className="block">P: {record.plan || '-'}</span>
                                            <span className="block">Diagnosis: {names(record.diagnoses)}</span>
                                            <span className="block">Tindakan: {names(record.procedures)}</span>
                                            <span className="block">
                                                Obat:{' '}
                                                {names([
                                                    ...(record.medications ?? []),
                                                    ...(record.compounds ?? []).flatMap((c) => c.items ?? []),
                                                    ...(record.child_medications ?? []),
                                                ])}
                                            </span>
                                        </span>
                                    </label>
                                ))}
                        </CardContent>
                    </Card>
                ))}
                <PaginationBar
                    currentPage={visits.current_page}
                    lastPage={visits.last_page}
                    total={visits.total}
                    from={visits.from}
                    to={visits.to}
                    prevPageUrl={visits.prev_page_url}
                    nextPageUrl={visits.next_page_url}
                />
            </div>
        </AppLayout>
    );
}
