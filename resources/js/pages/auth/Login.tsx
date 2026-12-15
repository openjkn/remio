import { Form, Link } from '@inertiajs/react';
import { useState } from 'react';

import { SocialLoginButtons } from '@/components/auth/social-login-buttons';
import { FormField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AuthLayout } from '@/layouts/auth/auth-layout';

interface LoginProps {
    canResetPassword?: boolean;
}

export default function Login({ canResetPassword = true }: LoginProps) {
    const [remember, setRemember] = useState(true);

    return (
        <AuthLayout
            title="Masuk"
            heading="Masuk ke REMIO"
            footer={
                <span>
                    Belum memiliki akun?{' '}
                    <Link href="/register" className="font-medium text-primary hover:underline">
                        Daftar REMIO
                    </Link>
                </span>
            }
        >
            <div className="space-y-5">
                <Form action="/login" method="post" className="space-y-4">
                    {({ errors, processing }) => (
                        <>
                            <FormField
                                label="Email atau Username"
                                htmlFor="login"
                                error={errors.login}
                            >
                                <Input
                                    id="login"
                                    name="login"
                                    type="text"
                                    autoComplete="username"
                                    autoFocus
                                    required
                                    placeholder="Email atau username"
                                />
                            </FormField>

                            <FormField
                                label="Kata Sandi"
                                htmlFor="password"
                                error={errors.password}
                            >
                                <Input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    placeholder="Kata sandi"
                                />
                            </FormField>

                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <input
                                        type="hidden"
                                        name="remember"
                                        value={remember ? 'true' : 'false'}
                                    />
                                    <Checkbox
                                        id="remember"
                                        checked={remember}
                                        onCheckedChange={(checked) => setRemember(checked === true)}
                                    />
                                    <Label
                                        htmlFor="remember"
                                        className="font-normal text-muted-foreground"
                                    >
                                        Ingat saya
                                    </Label>
                                </div>

                                {canResetPassword && (
                                    <Link
                                        href="/forgot-password"
                                        className="text-xs text-muted-foreground hover:text-primary hover:underline"
                                    >
                                        Lupa kata sandi?
                                    </Link>
                                )}
                            </div>

                            <Button type="submit" className="w-full" disabled={processing}>
                                {processing ? 'Memproses...' : 'MASUK'}
                            </Button>
                        </>
                    )}
                </Form>

                <SocialLoginButtons label="Masuk dengan Google" />
            </div>
        </AuthLayout>
    );
}
