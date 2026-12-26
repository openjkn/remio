import { Form, Link } from '@inertiajs/react';
import { useState } from 'react';

import { SocialLoginButtons } from '@/components/auth/social-login-buttons';
import { FormField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AuthLayout } from '@/layouts/auth/auth-layout';

export default function Register() {
    const [terms, setTerms] = useState(false);

    return (
        <AuthLayout
            title="Daftar"
            heading="Daftar Sekarang"
            description="Buat akun Anda dan gunakan REMIO"
            footer={
                <span>
                    Sudah memiliki akun REMIO?{' '}
                    <Link href="/login" className="font-medium text-primary hover:underline">
                        Masuk di sini
                    </Link>
                </span>
            }
        >
            <div className="space-y-5">
                <SocialLoginButtons label="Daftar dengan Google" />

                <Form action="/register" method="post" className="space-y-4">
                    {({ errors, processing }) => (
                        <>
                            <FormField label="Nama Lengkap" htmlFor="name" error={errors.name}>
                                <Input
                                    id="name"
                                    name="name"
                                    type="text"
                                    autoComplete="name"
                                    autoFocus
                                    required
                                    placeholder="Nama lengkap"
                                />
                            </FormField>

                            <FormField label="Username" htmlFor="username" error={errors.username}>
                                <Input
                                    id="username"
                                    name="username"
                                    type="text"
                                    autoComplete="username"
                                    required
                                    placeholder="Username"
                                />
                            </FormField>

                            <FormField label="Email" htmlFor="email" error={errors.email}>
                                <Input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    placeholder="Email"
                                />
                            </FormField>

                            <FormField label="Kata Sandi" htmlFor="password" error={errors.password}>
                                <Input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="new-password"
                                    required
                                    placeholder="Kata sandi (min. 8 karakter)"
                                />
                            </FormField>

                            <FormField
                                label="Konfirmasi Kata Sandi"
                                htmlFor="password_confirmation"
                                error={errors.password_confirmation}
                            >
                                <Input
                                    id="password_confirmation"
                                    name="password_confirmation"
                                    type="password"
                                    autoComplete="new-password"
                                    required
                                    placeholder="Konfirmasi kata sandi"
                                />
                            </FormField>

                            <div className="space-y-1.5">
                                <div className="flex items-start gap-2">
                                    <input type="hidden" name="terms" value={terms ? 'true' : 'false'} />
                                    <Checkbox
                                        id="terms"
                                        checked={terms}
                                        onCheckedChange={(checked) => setTerms(checked === true)}
                                    />
                                    <Label
                                        htmlFor="terms"
                                        className="text-sm leading-snug font-normal text-muted-foreground"
                                    >
                                        <span>
                                            Saya menyetujui{' '}
                                            <a
                                                href="/terms"
                                                target="_blank"
                                                rel="noopener"
                                                className="text-primary hover:underline"
                                            >
                                                Syarat &amp; Ketentuan
                                            </a>{' '}
                                            yang berlaku
                                        </span>
                                    </Label>
                                </div>
                                {errors.terms && <FieldError>{errors.terms}</FieldError>}
                            </div>

                            <Button type="submit" className="w-full" disabled={processing}>
                                {processing ? 'Mendaftarkan...' : 'DAFTAR'}
                            </Button>
                        </>
                    )}
                </Form>
            </div>
        </AuthLayout>
    );
}
