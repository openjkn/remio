import { useEffect, useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { Textarea } from '@/components/ui/textarea';

interface SoapTextareaProps {
    id: string;
    label: string;
    field: 's' | 'o' | 'a' | 'p';
    value: string;
    onChange: (value: string) => void;
}

/** Suggests texts the clinic already used, like the legacy S/O/A/P autocomplete. */
export function SoapTextarea({ id, label, field, value, onChange }: SoapTextareaProps) {
    const [query, setQuery] = useState('');
    const [suggestions, setSuggestions] = useState<string[]>([]);

    useEffect(() => {
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            setSuggestions([]);
            return;
        }
        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            try {
                const res = await fetch(
                    `/medical-records/autocomplete?field=${field}&q=${encodeURIComponent(trimmed)}`,
                    { signal: controller.signal, headers: { Accept: 'application/json' } },
                );
                if (!res.ok) return;
                const rows = (await res.json()) as string[];
                setSuggestions(rows.filter((row) => row !== query).slice(0, 8));
            } catch {
                // aborted by newer input
            }
        }, 300);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [query, field]);

    return (
        <FormField label={label} htmlFor={id}>
            <div className="relative">
                <Textarea
                    id={id}
                    rows={3}
                    value={value}
                    onChange={(e) => {
                        onChange(e.target.value);
                        setQuery(e.target.value);
                    }}
                    onKeyDown={(e) => {
                        if (e.key === 'Escape') setSuggestions([]);
                    }}
                    onBlur={() => setSuggestions([])}
                />
                {suggestions.length > 0 && (
                    <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-lg border bg-popover p-1 text-sm text-popover-foreground shadow-md">
                        {suggestions.map((text) => (
                            <li key={text}>
                                <button
                                    type="button"
                                    className="line-clamp-2 w-full rounded-md px-2 py-1.5 text-left hover:bg-accent"
                                    onMouseDown={(e) => {
                                        e.preventDefault();
                                        onChange(text);
                                        setQuery('');
                                    }}
                                >
                                    {text}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </FormField>
    );
}
