import { Link } from '@inertiajs/react';
import { AlertTriangle } from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AppLayout } from '@/layouts/app/app-layout';

export default function MedicalRecordMaxRm() {
    return (
        <AppLayout
            title="Rekam Medis Penuh"
            breadcrumbs={[
                { title: 'Rekam Medis', href: '/medical-records' },
                { title: 'Rekam Medis Penuh' },
            ]}
        >
            <Card className="max-w-xl">
                <CardContent className="space-y-4 pt-6">
                    <Alert variant="destructive">
                        <AlertTriangle className="size-4" />
                        <AlertTitle>Rekam Medis Penuh!</AlertTitle>
                        <AlertDescription>
                            Kuota rekam medis klinik sudah habis. Hubungi Administrator untuk
                            menambah kapasitas RM.
                        </AlertDescription>
                    </Alert>
                    <div className="flex flex-wrap gap-2">
                        <Button nativeButton={false} render={<Link href="/dashboard" />}>
                            Kembali ke Beranda
                        </Button>
                        <Button
                            variant="outline"
                            nativeButton={false}
                            render={<Link href="/medical-records" />}
                        >
                            Daftar Rekam Medis
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </AppLayout>
    );
}
