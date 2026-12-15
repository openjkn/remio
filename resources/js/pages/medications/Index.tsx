import { Form, router } from '@inertiajs/react';

import { FormField } from '@/components/common/form-field';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import type { Medication } from '@/types';

export default function MedicationsIndex({ medications }: { medications: Medication[] }) {
    return (
        <AppLayout
            title="Obat & Stok"
            breadcrumbs={[{ title: 'Beranda', href: '/dashboard' }, { title: 'Obat & Stok' }]}
        >
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Obat &amp; Stok</h1>
                    <p className="text-sm text-muted-foreground">
                        Kelola master obat, harga jual, dan mutasi stok klinik.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Tambah Obat Baru</CardTitle>
                        <CardDescription>
                            Catat obat baru beserta stok awal dan harga jual.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Form
                            action="/medications"
                            method="post"
                            resetOnSuccess
                            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <FormField
                                        label="Nama Merk"
                                        htmlFor="brand_name"
                                        error={errors.brand_name}
                                    >
                                        <Input
                                            id="brand_name"
                                            name="brand_name"
                                            required
                                            placeholder="Paracetamol 500mg"
                                        />
                                    </FormField>

                                    <FormField
                                        label="Nama Generik"
                                        htmlFor="generic_name"
                                        error={errors.generic_name}
                                    >
                                        <Input id="generic_name" name="generic_name" />
                                    </FormField>

                                    <FormField
                                        label="Harga Jual (Rp)"
                                        htmlFor="sell_price"
                                        error={errors.sell_price}
                                    >
                                        <Input
                                            id="sell_price"
                                            name="sell_price"
                                            type="number"
                                            defaultValue="0"
                                        />
                                    </FormField>

                                    <FormField label="Stok Awal" htmlFor="stock" error={errors.stock}>
                                        <Input
                                            id="stock"
                                            name="stock"
                                            type="number"
                                            defaultValue="0"
                                        />
                                    </FormField>

                                    <div className="flex items-end">
                                        <Button type="submit" className="w-full" disabled={processing}>
                                            {processing ? 'Menyimpan...' : 'Tambah Obat'}
                                        </Button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Daftar Obat</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nama Obat</TableHead>
                                    <TableHead>Generik</TableHead>
                                    <TableHead>Harga Jual</TableHead>
                                    <TableHead>Stok</TableHead>
                                    <TableHead className="text-right">Mutasi / Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {medications.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={5}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada data obat.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    medications.map((med) => (
                                        <TableRow key={med.id}>
                                            <TableCell className="font-medium">
                                                {med.brand_name}
                                            </TableCell>
                                            <TableCell>{med.generic_name || '-'}</TableCell>
                                            <TableCell>
                                                Rp {med.sell_price.toLocaleString('id-ID')}
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant={
                                                        med.stock < 30 ? 'destructive' : 'secondary'
                                                    }
                                                >
                                                    {med.stock}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-2">
                                                    <Button
                                                        size="xs"
                                                        variant="outline"
                                                        onClick={() =>
                                                            router.post(
                                                                `/medications/${med.id}/stocks`,
                                                                { type: 'in', quantity: 10 },
                                                            )
                                                        }
                                                    >
                                                        +10 Stok
                                                    </Button>
                                                    <Button
                                                        size="xs"
                                                        variant="destructive"
                                                        onClick={() =>
                                                            router.delete(`/medications/${med.id}`)
                                                        }
                                                    >
                                                        Hapus
                                                    </Button>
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
        </AppLayout>
    );
}
