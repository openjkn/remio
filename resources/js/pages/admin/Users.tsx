import { Form, router, usePage } from '@inertiajs/react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { PaginationBar } from '@/components/common/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AppLayout } from '@/layouts/app/app-layout';
import type { ClinicOption, Paginated, SharedProps, User } from '@/types';

interface UsersIndexProps {
    users: Paginated<User>;
    clinics: ClinicOption[];
    filters: { q?: string };
}

const roleItems = [
    { value: 'staff', label: 'Staf Klinik' },
    { value: 'doctor', label: 'Dokter' },
    { value: 'clinic_admin', label: 'Admin Klinik' },
    { value: 'owner', label: 'Pemilik Klinik' },
    { value: 'admin', label: 'Admin Platform' },
];

const roleLabels: Record<string, string> = {
    staff: 'Staf Klinik',
    doctor: 'Dokter',
    clinic_admin: 'Admin Klinik',
    owner: 'Pemilik Klinik',
    admin: 'Admin Platform',
};

function editRoleFor(user: User): string {
    if (user.role === 'admin') return 'admin';
    return user.clinic_role || 'staff';
}

export default function AdminUsers({ users, clinics, filters }: UsersIndexProps) {
    const { props } = usePage<SharedProps>();
    const currentUserId = props.auth?.user?.id;
    const [q, setQ] = useState(filters.q ?? '');
    const [sheetOpen, setSheetOpen] = useState(false);
    const [editing, setEditing] = useState<User | null>(null);

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/admin/users', q ? { q } : {}, { preserveState: true, replace: true });
    }

    function openCreate() {
        setEditing(null);
        setSheetOpen(true);
    }

    function openEdit(user: User) {
        setEditing(user);
        setSheetOpen(true);
    }

    function handleVerify(user: User) {
        if (!window.confirm(`Verifikasi email "${user.email}" secara manual?`)) return;
        router.post(`/admin/users/${user.id}/verification`, {}, { preserveScroll: true });
    }

    function handleDelete(user: User) {
        if (
            !window.confirm(
                `Nonaktifkan pengguna "${user.name}"? Pengguna tidak dapat masuk lagi, tetapi datanya tetap tersimpan.`,
            )
        )
            return;
        router.delete(`/admin/users/${user.id}`, { preserveScroll: true });
    }

    return (
        <AppLayout title="User" breadcrumbs={[{ title: 'Admin' }, { title: 'User' }]}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">User</h1>
                        <p className="text-sm text-muted-foreground">Kelola akun pengguna dan perannya di klinik.</p>
                    </div>
                    <Button type="button" onClick={openCreate}>
                        <Plus />
                        Buat Pengguna Baru
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <CardTitle className="text-base">Daftar Pengguna</CardTitle>
                            <form onSubmit={handleSearch} className="flex w-full max-w-sm gap-2">
                                <Input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Cari nama, username, atau email..."
                                />
                                <Button type="submit" variant="outline" size="icon">
                                    <Search />
                                </Button>
                            </form>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Username</TableHead>
                                    <TableHead>Nama</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead>Klinik / RS</TableHead>
                                    <TableHead>Role</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {users.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                                            Tidak ada pengguna ditemukan.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    users.data.map((user) => (
                                        <TableRow key={user.id}>
                                            <TableCell className="font-mono text-xs">{user.username ?? '-'}</TableCell>
                                            <TableCell className="font-medium">{user.name}</TableCell>
                                            <TableCell>{user.email}</TableCell>
                                            <TableCell>{user.current_clinic?.name ?? '-'}</TableCell>
                                            <TableCell>
                                                <Badge variant={user.role === 'admin' ? 'default' : 'outline'}>
                                                    {user.role === 'admin'
                                                        ? 'Admin Platform'
                                                        : (roleLabels[user.clinic_role ?? ''] ?? 'Member')}
                                                </Badge>
                                                {!user.email_verified_at && (
                                                    <Badge variant="secondary" className="ml-1.5">
                                                        Belum verifikasi
                                                    </Badge>
                                                )}
                                                {user.suspended_at && (
                                                    <Badge variant="destructive" className="ml-1.5">
                                                        Nonaktif
                                                    </Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-1.5">
                                                    {!user.email_verified_at && (
                                                        <Button
                                                            size="xs"
                                                            variant="outline"
                                                            onClick={() => handleVerify(user)}
                                                        >
                                                            Verifikasi
                                                        </Button>
                                                    )}
                                                    <Button
                                                        size="icon-xs"
                                                        variant="outline"
                                                        title="Ubah"
                                                        onClick={() => openEdit(user)}
                                                    >
                                                        <Pencil />
                                                    </Button>
                                                    <Button
                                                        size="icon-xs"
                                                        variant="destructive"
                                                        title="Hapus"
                                                        disabled={user.id === currentUserId}
                                                        onClick={() => handleDelete(user)}
                                                    >
                                                        <Trash2 />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                        <PaginationBar
                            currentPage={users.current_page}
                            lastPage={users.last_page}
                            total={users.total}
                            from={users.from}
                            to={users.to}
                            prevPageUrl={users.prev_page_url}
                            nextPageUrl={users.next_page_url}
                        />
                    </CardContent>
                </Card>
            </div>

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetContent side="right" className="flex w-full flex-col overflow-hidden sm:max-w-lg">
                    <SheetHeader>
                        <SheetTitle>{editing ? 'Ubah Pengguna' : 'Buat Pengguna'}</SheetTitle>
                        <SheetDescription>
                            {editing
                                ? 'Perbarui akun pengguna, peran, dan kliniknya.'
                                : 'Tambahkan pengguna baru ke platform.'}
                        </SheetDescription>
                    </SheetHeader>
                    <Form
                        key={editing ? `edit-${editing.id}` : 'create'}
                        action={editing ? `/admin/users/${editing.id}` : '/admin/users'}
                        method={editing ? 'patch' : 'post'}
                        resetOnSuccess={!editing}
                        onSuccess={() => setSheetOpen(false)}
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
                                    <FormField label="Username" htmlFor="username" error={errors.username}>
                                        <Input
                                            id="username"
                                            name="username"
                                            defaultValue={editing?.username ?? ''}
                                            required
                                        />
                                    </FormField>
                                    <FormField label="Nama Lengkap" htmlFor="name" error={errors.name}>
                                        <Input id="name" name="name" defaultValue={editing?.name ?? ''} />
                                    </FormField>
                                    <FormField label="Email" htmlFor="email" error={errors.email}>
                                        <Input
                                            id="email"
                                            name="email"
                                            type="email"
                                            defaultValue={editing?.email ?? ''}
                                            required
                                        />
                                    </FormField>
                                    <FormField
                                        label={editing ? 'Password Baru (opsional)' : 'Password'}
                                        htmlFor="password"
                                        error={errors.password}
                                    >
                                        <Input
                                            id="password"
                                            name="password"
                                            type="password"
                                            minLength={8}
                                            required={!editing}
                                            placeholder={editing ? 'Kosongkan jika tidak diubah' : undefined}
                                        />
                                    </FormField>
                                    <FormField label="Peran" htmlFor="role" error={errors.role}>
                                        <NativeSelect
                                            id="role"
                                            name="role"
                                            className="w-full"
                                            defaultValue={editing ? editRoleFor(editing) : 'staff'}
                                        >
                                            {roleItems.map((item) => (
                                                <NativeSelectOption key={item.value} value={item.value}>
                                                    {item.label}
                                                </NativeSelectOption>
                                            ))}
                                        </NativeSelect>
                                    </FormField>
                                    <FormField
                                        label="Klinik"
                                        htmlFor="clinic_id"
                                        error={errors.clinic_id}
                                        description="Wajib untuk peran selain Admin Platform."
                                    >
                                        <NativeSelect
                                            id="clinic_id"
                                            name="clinic_id"
                                            className="w-full"
                                            defaultValue={
                                                editing?.current_clinic_id ? String(editing.current_clinic_id) : ''
                                            }
                                        >
                                            <NativeSelectOption value="">— Tanpa klinik —</NativeSelectOption>
                                            {clinics.map((clinic) => (
                                                <NativeSelectOption key={clinic.id} value={clinic.id}>
                                                    {clinic.name}
                                                </NativeSelectOption>
                                            ))}
                                        </NativeSelect>
                                    </FormField>
                                </div>
                                <SheetFooter className="flex-row justify-end gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setSheetOpen(false)}
                                        disabled={processing}
                                    >
                                        Batal
                                    </Button>
                                    <Button type="submit" disabled={processing}>
                                        {processing ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Pengguna'}
                                    </Button>
                                </SheetFooter>
                            </>
                        )}
                    </Form>
                </SheetContent>
            </Sheet>
        </AppLayout>
    );
}
