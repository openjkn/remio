import { Form, router } from '@inertiajs/react';

import { FormField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import type { Procedure } from '@/types';

export default function ProceduresIndex({ procedures }: { procedures: Procedure[] }) {
    return (
        <AppLayout
            title="Tindakan"
            breadcrumbs={[{ title: 'Beranda', href: '/dashboard' }, { title: 'Tindakan' }]}
        >
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Tindakan Medis</h1>
                    <p className="text-sm text-muted-foreground">
                        Kelola daftar layanan tindakan dan tarif klinik.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Tambah Tindakan</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Form
                            action="/procedures"
                            method="post"
                            resetOnSuccess
                            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <FormField label="Nama Tindakan" htmlFor="name" error={errors.name}>
                                        <Input
                                            id="name"
                                            name="name"
                                            required
                                            placeholder="Konsultasi Dokter"
                                        />
                                    </FormField>
                                    <FormField label="Tarif Dokter (Rp)" htmlFor="doctor_fee">
                                        <Input
                                            id="doctor_fee"
                                            name="doctor_fee"
                                            type="number"
                                            defaultValue="0"
                                        />
                                    </FormField>
                                    <FormField label="Tarif Asisten (Rp)" htmlFor="assistant_fee">
                                        <Input
                                            id="assistant_fee"
                                            name="assistant_fee"
                                            type="number"
                                            defaultValue="0"
                                        />
                                    </FormField>
                                    <div className="flex items-end">
                                        <Button type="submit" className="w-full" disabled={processing}>
                                            {processing ? 'Menyimpan...' : 'Tambah Tindakan'}
                                        </Button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Daftar Tindakan</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nama Tindakan</TableHead>
                                    <TableHead>Tarif Dokter</TableHead>
                                    <TableHead>Tarif Asisten</TableHead>
                                    <TableHead>Total Tarif</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {procedures.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={5}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada data tindakan.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    procedures.map((proc) => (
                                        <TableRow key={proc.id}>
                                            <TableCell className="font-medium">{proc.name}</TableCell>
                                            <TableCell>
                                                Rp {proc.doctor_fee.toLocaleString('id-ID')}
                                            </TableCell>
                                            <TableCell>
                                                Rp {proc.assistant_fee.toLocaleString('id-ID')}
                                            </TableCell>
                                            <TableCell className="font-semibold">
                                                Rp{' '}
                                                {(
                                                    proc.doctor_fee + proc.assistant_fee
                                                ).toLocaleString('id-ID')}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    size="xs"
                                                    variant="destructive"
                                                    onClick={() =>
                                                        router.delete(`/procedures/${proc.id}`)
                                                    }
                                                >
                                                    Hapus
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
