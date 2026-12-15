import { Form, router } from '@inertiajs/react';
import { Building2, Camera } from 'lucide-react';
import * as React from 'react';

import { FormField } from '@/components/common/form-field';
import { ImageCropDialog } from '@/components/common/image-crop-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { SettingsLayout } from '@/layouts/settings/settings-layout';
import type { Clinic } from '@/types';

interface ClinicsProps {
    clinic: Clinic | null;
    canManage: boolean;
}

export default function Clinics({ clinic, canManage }: ClinicsProps) {
    const fileInputRef = React.useRef<HTMLInputElement | null>(null);
    const [cropOpen, setCropOpen] = React.useState(false);
    const [cropSrc, setCropSrc] = React.useState<string | null>(null);
    const [uploadingLogo, setUploadingLogo] = React.useState(false);

    function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) {
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                setCropSrc(reader.result);
                setCropOpen(true);
            }
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    }

    function handleUploadCroppedLogo(file: File) {
        if (!clinic) {
            return;
        }
        setUploadingLogo(true);
        router.post(
            `/settings/clinics/${clinic.id}/logo`,
            { logo: file },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => setCropOpen(false),
                onFinish: () => setUploadingLogo(false),
            },
        );
    }

    return (
        <SettingsLayout
            title="Klinik"
            description="Kelola identitas dan logo klinik yang sedang aktif."
            breadcrumbs={[
                { title: 'Beranda', href: '/dashboard' },
                { title: 'Pengaturan', href: '/settings/profile' },
                { title: 'Klinik' },
            ]}
        >
            {clinic ? (
                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <CardTitle>Pengaturan Klinik Aktif</CardTitle>
                                <CardDescription>
                                    {clinic.slug} &middot; Kuota RM: {clinic.max_rm}
                                </CardDescription>
                            </div>
                            <Badge variant="outline" className="capitalize">
                                Paket {clinic.plan}
                            </Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                            <Avatar className="size-24 shrink-0 rounded-xl border">
                                {clinic.logo_path && (
                                    <AvatarImage
                                        src={clinic.logo_path}
                                        alt={clinic.name}
                                        className="rounded-xl object-cover"
                                    />
                                )}
                                <AvatarFallback className="rounded-xl bg-primary/10 text-primary">
                                    <Building2 className="size-9" />
                                </AvatarFallback>
                            </Avatar>
                            <div className="space-y-2">
                                <div>
                                    <p className="text-sm font-medium">Logo Klinik</p>
                                    <p className="text-xs text-muted-foreground">
                                        Ditampilkan pada sidebar dan switcher klinik (256x256 px, JPG).
                                    </p>
                                </div>
                                {canManage && (
                                    <>
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp"
                                            onChange={handleFileSelect}
                                            className="hidden"
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => fileInputRef.current?.click()}
                                        >
                                            <Camera className="mr-1.5 size-4" />
                                            {clinic.logo_path ? 'Ganti Logo' : 'Unggah Logo'}
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>

                        <Form
                            action={`/settings/clinics/${clinic.id}`}
                            method="patch"
                            className="space-y-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <FormField label="Nama Klinik" htmlFor="name" error={errors.name}>
                                            <Input
                                                id="name"
                                                name="name"
                                                defaultValue={clinic.name}
                                                disabled={!canManage}
                                                required
                                            />
                                        </FormField>

                                        <FormField
                                            label="Kepala Klinik"
                                            htmlFor="head_of_clinic"
                                            error={errors.head_of_clinic}
                                        >
                                            <Input
                                                id="head_of_clinic"
                                                name="head_of_clinic"
                                                defaultValue={clinic.head_of_clinic ?? ''}
                                                disabled={!canManage}
                                                placeholder="dr. Nama Kepala Klinik"
                                            />
                                        </FormField>

                                        <FormField label="No. Telepon" htmlFor="phone" error={errors.phone}>
                                            <Input
                                                id="phone"
                                                name="phone"
                                                defaultValue={clinic.phone ?? ''}
                                                disabled={!canManage}
                                                placeholder="08xxxxxxxxxx"
                                            />
                                        </FormField>
                                    </div>

                                    <FormField label="Alamat" htmlFor="address" error={errors.address}>
                                        <Textarea
                                            id="address"
                                            name="address"
                                            rows={3}
                                            defaultValue={clinic.address ?? ''}
                                            disabled={!canManage}
                                            placeholder="Alamat lengkap klinik"
                                        />
                                    </FormField>

                                    {canManage ? (
                                        <Button type="submit" disabled={processing}>
                                            {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                        </Button>
                                    ) : (
                                        <p className="text-xs text-muted-foreground">
                                            Hanya pemilik atau admin klinik yang dapat mengubah data klinik.
                                        </p>
                                    )}
                                </>
                            )}
                        </Form>
                    </CardContent>
                </Card>
            ) : (
                <Card>
                    <CardHeader>
                        <CardTitle>Belum Ada Klinik Aktif</CardTitle>
                        <CardDescription>
                            Buat klinik baru melalui menu pilihan klinik di bagian atas sidebar.
                        </CardDescription>
                    </CardHeader>
                </Card>
            )}

            <ImageCropDialog
                open={cropOpen}
                onOpenChange={setCropOpen}
                imageSrc={cropSrc}
                title="Sesuaikan Logo Klinik"
                circularCrop={false}
                fileName="clinic-logo.jpg"
                processing={uploadingLogo}
                onConfirm={handleUploadCroppedLogo}
            />
        </SettingsLayout>
    );
}
