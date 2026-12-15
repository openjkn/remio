import * as React from 'react';
import { Check, Eye, EyeOff, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface PasswordInputProps extends Omit<React.ComponentProps<typeof Input>, 'type'> {
    showStrength?: boolean;
}

interface StrengthRule {
    label: string;
    met: boolean;
}

function evaluatePasswordStrength(value: string): {
    score: number;
    label: string;
    barClass: string;
    rules: StrengthRule[];
} {
    const rules: StrengthRule[] = [
        { label: 'Minimal 8 karakter', met: value.length >= 8 },
        { label: 'Huruf besar (A-Z)', met: /[A-Z]/.test(value) },
        { label: 'Huruf kecil (a-z)', met: /[a-z]/.test(value) },
        { label: 'Angka (0-9)', met: /\d/.test(value) },
        { label: 'Simbol (!@#$...)', met: /[^A-Za-z0-9]/.test(value) },
    ];

    const score = rules.filter((r) => r.met).length;

    if (score <= 2) {
        return { score, label: 'Lemah', barClass: 'bg-destructive', rules };
    }
    if (score <= 4) {
        return { score, label: 'Sedang', barClass: 'bg-amber-500', rules };
    }
    return { score, label: 'Kuat', barClass: 'bg-emerald-500', rules };
}

export function PasswordInput({
    className,
    showStrength = false,
    value,
    defaultValue,
    onChange,
    ...props
}: PasswordInputProps) {
    const [visible, setVisible] = React.useState(false);
    const [internalValue, setInternalValue] = React.useState(() =>
        typeof defaultValue === 'string' ? defaultValue : '',
    );

    const currentValue = typeof value === 'string' ? value : internalValue;

    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
        if (value === undefined) {
            setInternalValue(e.target.value);
        }
        onChange?.(e);
    }

    const strength = showStrength ? evaluatePasswordStrength(currentValue) : null;

    return (
        <div className="space-y-2">
            <div className="relative">
                <Input
                    {...props}
                    type={visible ? 'text' : 'password'}
                    value={value}
                    defaultValue={defaultValue}
                    onChange={handleChange}
                    className={cn('pr-10', className)}
                />
                <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setVisible((prev) => !prev)}
                    aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                    {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </Button>
            </div>

            {showStrength && strength && currentValue.length > 0 && (
                <div className="space-y-1.5 rounded-md border bg-muted/30 p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Kekuatan kata sandi</span>
                        <span className="font-medium">{strength.label}</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                        {Array.from({ length: 5 }).map((_, idx) => (
                            <div
                                key={idx}
                                className={cn(
                                    'h-1.5 rounded-full bg-muted transition-colors',
                                    idx < strength.score && strength.barClass,
                                )}
                            />
                        ))}
                    </div>
                    <ul className="grid grid-cols-1 gap-1 pt-1 sm:grid-cols-2">
                        {strength.rules.map((rule) => (
                            <li
                                key={rule.label}
                                className={cn(
                                    'flex items-center gap-1.5',
                                    rule.met ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground',
                                )}
                            >
                                {rule.met ? (
                                    <Check className="size-3 shrink-0" />
                                ) : (
                                    <X className="size-3 shrink-0" />
                                )}
                                <span>{rule.label}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
