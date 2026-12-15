import { Form, router, usePage } from '@inertiajs/react';
import { Camera } from 'lucide-react';
import * as React from 'react';

import { FormField } from '@/components/common/form-field';
import { ImageCropDialog } from '@/components/common/image-crop-dialog';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { SettingsLayout } from '@/layouts/settings/settings-layout';
import type { DoctorProfile, SharedProps, Specialist } from '@/types';

interface ProfileProps {
    doctorProfile: DoctorProfile | null;
    specialists: Specialist[];
}

export default function Profile({ doctorProfile, specialists }: ProfileProps) {
    const { props } = usePage<SharedProps>();
    const user = props.auth?.user;
    const birthValue = doctorProfile?.birth_date ? doctorProfile.birth_date.slice(0, 10) : '';
    const genderItems = [
        { value: '', label: '-- Pilih --' },
        { value: 'Laki Laki', label: 'Laki-Laki' },
        { value: 'Perempuan', label: 'Perempuan' },
    ];
    const specialistItems = [
        { value: '', label: '-- Umum / Tidak ada --' },
        ...specialists.map((s) => ({ value: String(s.id), label: s.name })),
    ];

    const fileInputRef = React.useRef<HTMLInputElement | null>(null);
    const [cropOpen, setCropOpen] = React.useState(false);
    const [cropSrc, setCropSrc] = React.useState<string | null>(null);
    const [uploadingAvatar, setUploadingAvatar] = React.useState(false);

    function handleAvatarSelect(e: React.ChangeEvent<HTMLInputElement>) {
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

    function handleUploadCroppedAvatar(file: File) {
        setUploadingAvatar(true);
        router.post(
            '/settings/profile/avatar',
            { avatar: file },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => setCropOpen(false),
                onFinish: () => setUploadingAvatar(false),
            },
        );
    }

    return (
        <SettingsLayout
            title="Profil"
            description="Kelola profil dokter dan foto akun Anda."
            breadcrumbs={[
                { title: 'Beranda', href: '/dashboard' },
                { title: 'Pengaturan', href: '/settings/profile' },
                { title: 'Profil' },
            ]}
        >
            <Card>
                <CardHeader>
                    <CardTitle>Profil Dokter</CardTitle>
                    <CardDescription>
                        Mengubah alamat email akan meminta verifikasi ulang.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                        <Avatar className="size-24 shrink-0 border">
                            {user?.avatar && (
                                <AvatarImage
                                    src={user.avatar}
                                    alt={user.name}
                                    className="object-cover"
                                />
                            )}
                            <AvatarFallback className="text-xl font-semibold">
                                {(user?.name ?? 'DR').slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                        <div className="space-y-2">
                            <div>
                                <p className="text-sm font-medium">{user?.name}</p>
                                <p className="text-xs text-muted-foreground">
                                    Foto profil dokter (256x256 px, JPG).
                                </p>
                            </div>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={handleAvatarSelect}
                                className="hidden"
                            />
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <Camera className="mr-1.5 size-4" />
                                {user?.avatar ? 'Ganti Foto' : 'Unggah Foto'}
                            </Button>
                        </div>
                    </div>

                    <Form action="/settings/profile" method="patch" className="space-y-4">
                        {({ errors, processing }) => (
                            <>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <FormField label="Nama Lengkap" htmlFor="name" error={errors.name}>
                                        <Input
                                            id="name"
                                            name="name"
                                            defaultValue={user?.name ?? ''}
                                            required
                                        />
                                    </FormField>

                                    <FormField label="Email" htmlFor="email" error={errors.email}>
                                        <Input
                                            id="email"
                                            name="email"
                                            type="email"
                                            defaultValue={user?.email ?? ''}
                                            required
                                        />
                                    </FormField>

                                    <FormField
                                        label="Jenis Kelamin"
                                        htmlFor="gender"
                                        error={errors.gender}
                                    >
                                        <Select
                                            name="gender"
                                            defaultValue={doctorProfile?.gender ?? ''}
                                            items={genderItems}
                                        >
                                            <SelectTrigger id="gender" className="w-full">
                                                <SelectValue placeholder="-- Pilih --" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectGroup>
                                                    {genderItems.map((item) => (
                                                        <SelectItem key={item.value} value={item.value}>
                                                            {item.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                    </FormField>

                                    <FormField
                                        label="Tanggal Lahir"
                                        htmlFor="birth_date"
                                        error={errors.birth_date}
                                    >
                                        <Input
                                            id="birth_date"
                                            name="birth_date"
                                            type="date"
                                            defaultValue={birthValue}
                                        />
                                    </FormField>

                                    <FormField
                                        label="Spesialis"
                                        htmlFor="specialist_id"
                                        error={errors.specialist_id}
                                    >
                                        <Select
                                            name="specialist_id"
                                            defaultValue={
                                                doctorProfile?.specialist_id
                                                    ? String(doctorProfile.specialist_id)
                                                    : ''
                                            }
                                            items={specialistItems}
                                        >
                                            <SelectTrigger id="specialist_id" className="w-full">
                                                <SelectValue placeholder="-- Umum / Tidak ada --" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectGroup>
                                                    {specialistItems.map((item) => (
                                                        <SelectItem key={item.value} value={item.value}>
                                                            {item.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                    </FormField>

                                    <FormField
                                        label="Waktu Praktek"
                                        htmlFor="practice_schedule"
                                        error={errors.practice_schedule}
                                    >
                                        <Input
                                            id="practice_schedule"
                                            name="practice_schedule"
                                            defaultValue={doctorProfile?.practice_schedule ?? ''}
                                            placeholder="Senin - Jumat, 08:00 - 16:00"
                                        />
                                    </FormField>

                                    <FormField
                                        label="No. Telp 1"
                                        htmlFor="phone"
                                        error={errors.phone}
                                    >
                                        <Input
                                            id="phone"
                                            name="phone"
                                            defaultValue={doctorProfile?.phone ?? ''}
                                        />
                                    </FormField>

                                    <FormField
                                        label="No. Telp 2"
                                        htmlFor="phone_alt"
                                        error={errors.phone_alt}
                                    >
                                        <Input
                                            id="phone_alt"
                                            name="phone_alt"
                                            defaultValue={doctorProfile?.phone_alt ?? ''}
                                        />
                                    </FormField>

                                    <FormField
                                        label="Alumni"
                                        htmlFor="alumni"
                                        error={errors.alumni}
                                    >
                                        <Input
                                            id="alumni"
                                            name="alumni"
                                            defaultValue={doctorProfile?.alumni ?? ''}
                                        />
                                    </FormField>

                                    <FormField
                                        label="Pekerjaan"
                                        htmlFor="occupation"
                                        error={errors.occupation}
                                    >
                                        <Input
                                            id="occupation"
                                            name="occupation"
                                            defaultValue={doctorProfile?.occupation ?? ''}
                                        />
                                    </FormField>
                                </div>

                                <FormField label="Alamat" htmlFor="address" error={errors.address}>
                                    <Textarea
                                        id="address"
                                        name="address"
                                        rows={3}
                                        defaultValue={doctorProfile?.address ?? ''}
                                    />
                                </FormField>

                                <Button type="submit" disabled={processing}>
                                    {processing ? 'Menyimpan...' : 'Simpan Profil'}
                                </Button>
                            </>
                        )}
                    </Form>
                </CardContent>
            </Card>

            <Card className="border-destructive/40">
                <CardHeader>
                    <CardTitle className="text-destructive">Hapus Akun</CardTitle>
                    <CardDescription>
                        Hapus akun Anda secara permanen beserta seluruh data yang terkait.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <AlertDialog>
                        <AlertDialogTrigger
                            render={<Button variant="destructive">Hapus Akun</Button>}
                        />
                        <AlertDialogContent>
                            <Form action="/settings/profile" method="delete" className="space-y-4">
                                {({ errors, processing }) => (
                                    <>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>
                                                Yakin ingin menghapus akun Anda?
                                            </AlertDialogTitle>
                                            <AlertDialogDescription>
                                                Tindakan ini tidak dapat dibatalkan. Data profil dan
                                                klinik milik Anda akan dihapus permanen.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>

                                        {user?.has_password && (
                                            <FormField
                                                label="Konfirmasi kata sandi"
                                                htmlFor="delete_password"
                                                error={errors.password}
                                            >
                                                <Input
                                                    id="delete_password"
                                                    name="password"
                                                    type="password"
                                                    required
                                                />
                                            </FormField>
                                        )}

                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Batal</AlertDialogCancel>
                                            <AlertDialogAction
                                                type="submit"
                                                disabled={processing}
                                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                            >
                                                {processing ? 'Menghapus...' : 'Hapus Akun'}
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </>
                                )}
                            </Form>
                        </AlertDialogContent>
                    </AlertDialog>
                </CardContent>
            </Card>
            <ImageCropDialog
                open={cropOpen}
                onOpenChange={setCropOpen}
                imageSrc={cropSrc}
                title="Sesuaikan Foto Profil"
                circularCrop
                fileName="avatar.jpg"
                processing={uploadingAvatar}
                onConfirm={handleUploadCroppedAvatar}
            />
        </SettingsLayout>
    );
}
