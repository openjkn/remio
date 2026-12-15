import type { ReactNode } from 'react';

import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';

interface FormFieldProps {
    label: string;
    htmlFor?: string;
    error?: string;
    description?: string;
    children: ReactNode;
    labelAction?: ReactNode;
}

export function FormField({
    label,
    htmlFor,
    error,
    description,
    children,
    labelAction,
}: FormFieldProps) {
    return (
        <Field data-invalid={error ? true : undefined}>
            <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor={htmlFor}>{label}</FieldLabel>
                {labelAction}
            </div>
            {children}
            {description && !error && <FieldDescription>{description}</FieldDescription>}
            {error && <FieldError>{error}</FieldError>}
        </Field>
    );
}
