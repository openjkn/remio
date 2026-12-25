import { Form } from '@inertiajs/react';
import { useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { RegionFields } from '@/components/common/region-fields';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import type { ClinicMember, DoctorProfile, Province, Regency, Specialist } from '@/types';

export interface MemberFormOptions {
    specialists: Specialist[];
    provinces: Province[];
    regencies: Regency[];
}

interface MemberDialogProps extends MemberFormOptions {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    member: ClinicMember | null;
    profile: DoctorProfile | null;
}

export function MemberDialog({
    open,
    onOpenChange,
    member,
    profile,
    specialists,
    provinces,
    regencies,
}: MemberDialogProps) {
    const [role, setRole] = useState<string>(member?.role ?? 'doctor');
    const hasProfile = role !== 'staff';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[90vh] flex-col overflow-hidden sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>{member ? 'Ubah Dokter / Staf' : 'Tambah Dokter / Staf'}</DialogTitle>
                    <DialogDescription>
                        {member ? 'Perbarui data anggota klinik.' : 'Buat akun baru dan tautkan ke klinik ini.'}
                    </DialogDescription>
                </DialogHeader>
                <Form
                    action={member ? `/doctors/${member.id}` : '/doctors'}
                    method={member ? 'patch' : 'post'}
                    onSuccess={() => onOpenChange(false)}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    {({ errors, processing }) => (
                        <>
                            <div className="grid flex-1 content-start gap-4 overflow-y-auto p-1 sm:grid-cols-2">
                                {!member && (
                                    <>
                                        <FormField label="Peran" htmlFor="role" error={errors.role}>
                                            <NativeSelect
                                                id="role"
                                                name="role"
                                                className="w-full"
                                                value={role}
                                                onChange={(e) => setRole(e.target.value)}
                                            >
                                                <NativeSelectOption value="doctor">Dokter</NativeSelectOption>
                                                <NativeSelectOption value="admin">Admin Klinik</NativeSelectOption>
                                                <NativeSelectOption value="staff">Staf</NativeSelectOption>
                                            </NativeSelect>
                                        </FormField>
                                        <div className="hidden sm:block" />
                                        <FormField label="Username" htmlFor="username" error={errors.username}>
                                            <Input id="username" name="username" required />
                                        </FormField>
                                        <FormField label="Kata Sandi" htmlFor="password" error={errors.password}>
                                            <Input id="password" name="password" type="password" required />
                                        </FormField>
                                    </>
                                )}
                                <FormField label="Nama Lengkap" htmlFor="name" error={errors.name}>
                                    <Input id="name" name="name" required defaultValue={member?.user?.name ?? ''} />
                                </FormField>
                                {hasProfile && (
                                    <>
                                        <FormField label="Tanggal Lahir" htmlFor="birth_date" error={errors.birth_date}>
                                            <Input
                                                id="birth_date"
                                                name="birth_date"
                                                type="date"
                                                defaultValue={profile?.birth_date?.slice(0, 10) ?? ''}
                                            />
                                        </FormField>
                                        <FormField label="No Telp" htmlFor="phone" error={errors.phone}>
                                            <Input id="phone" name="phone" defaultValue={profile?.phone ?? ''} />
                                        </FormField>
                                        <FormField label="No Telp 2" htmlFor="phone_alt" error={errors.phone_alt}>
                                            <Input
                                                id="phone_alt"
                                                name="phone_alt"
                                                defaultValue={profile?.phone_alt ?? ''}
                                            />
                                        </FormField>
                                        <FormField
                                            label="Spesialis"
                                            htmlFor="specialist_id"
                                            error={errors.specialist_id}
                                        >
                                            <NativeSelect
                                                id="specialist_id"
                                                name="specialist_id"
                                                className="w-full"
                                                defaultValue={profile?.specialist_id ?? ''}
                                            >
                                                <NativeSelectOption value="">-- Pilih Spesialis --</NativeSelectOption>
                                                {specialists.map((item) => (
                                                    <NativeSelectOption key={item.id} value={item.id}>
                                                        {item.name}
                                                    </NativeSelectOption>
                                                ))}
                                            </NativeSelect>
                                        </FormField>
                                        <RegionFields
                                            provinces={provinces}
                                            regencies={regencies}
                                            profile={profile}
                                            errors={errors}
                                        />
                                        <FormField label="Alamat" htmlFor="address" error={errors.address}>
                                            <Textarea
                                                id="address"
                                                name="address"
                                                rows={3}
                                                defaultValue={profile?.address ?? ''}
                                            />
                                        </FormField>
                                        <FormField
                                            label="Waktu Praktek"
                                            htmlFor="practice_schedule"
                                            error={errors.practice_schedule}
                                        >
                                            <Input
                                                id="practice_schedule"
                                                name="practice_schedule"
                                                defaultValue={profile?.practice_schedule ?? ''}
                                            />
                                        </FormField>
                                    </>
                                )}
                                {!member && (
                                    <FormField label="Email" htmlFor="email" error={errors.email}>
                                        <Input id="email" name="email" type="email" required />
                                    </FormField>
                                )}
                                {hasProfile && (
                                    <>
                                        <FormField label="Alumni" htmlFor="alumni" error={errors.alumni}>
                                            <Input id="alumni" name="alumni" defaultValue={profile?.alumni ?? ''} />
                                        </FormField>
                                        <FormField label="Pekerjaan" htmlFor="occupation" error={errors.occupation}>
                                            <Input
                                                id="occupation"
                                                name="occupation"
                                                defaultValue={profile?.occupation ?? ''}
                                            />
                                        </FormField>
                                        <FormField label="Jenis Kelamin" htmlFor="gender" error={errors.gender}>
                                            <NativeSelect
                                                id="gender"
                                                name="gender"
                                                className="w-full"
                                                defaultValue={profile?.gender ?? 'Laki Laki'}
                                            >
                                                <NativeSelectOption value="Laki Laki">Laki-Laki</NativeSelectOption>
                                                <NativeSelectOption value="Perempuan">Perempuan</NativeSelectOption>
                                            </NativeSelect>
                                        </FormField>
                                    </>
                                )}
                                <FormField label="Foto" htmlFor="photo" error={errors.photo}>
                                    <Input
                                        id="photo"
                                        name="photo"
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                    />
                                </FormField>
                            </div>
                            <DialogFooter className="pt-4">
                                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                    Batal
                                </Button>
                                <Button type="submit" disabled={processing}>
                                    {processing ? 'Menyimpan...' : member ? 'Simpan Perubahan' : 'Tambah Anggota'}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
