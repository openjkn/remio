import { useEffect, useState } from 'react';

import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
} from '@/components/ui/combobox';
import type { Patient, SoapTemplate } from '@/types';

export function useRemoteSearch<T>(url: string, query: string, minLength = 2): T[] {
    const [rows, setRows] = useState<T[]>([]);

    useEffect(() => {
        const trimmed = query.trim();
        if (trimmed.length < minLength) {
            setRows([]);
            return;
        }
        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            try {
                const res = await fetch(`${url}?q=${encodeURIComponent(trimmed)}`, {
                    signal: controller.signal,
                    headers: { Accept: 'application/json' },
                });
                if (res.ok) setRows((await res.json()) as T[]);
            } catch {
                // aborted by newer input
            }
        }, 250);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [url, query, minLength]);

    return rows;
}

export function PatientPicker({ onSelect }: { onSelect: (patient: Patient) => void }) {
    const [query, setQuery] = useState('');
    const patients = useRemoteSearch<Patient>('/patients/search', query);

    return (
        <Combobox
            items={patients}
            onValueChange={(patient: Patient | null) => patient && onSelect(patient)}
            onInputValueChange={setQuery}
            itemToStringLabel={(p: Patient) => `${p.mr} - ${p.name}`}
            itemToStringValue={(p: Patient) => String(p.id)}
            filter={null}
        >
            <ComboboxInput
                id="patient_id"
                className="w-full max-w-md"
                placeholder="Ketik min. 2 huruf nama, No. RM, atau alamat..."
            />
            <ComboboxContent>
                <ComboboxEmpty>
                    {query.trim().length < 2 ? 'Ketik minimal 2 huruf.' : 'Pasien tidak ditemukan.'}
                </ComboboxEmpty>
                <ComboboxList>
                    {(p: Patient) => (
                        <ComboboxItem key={p.id} value={p}>
                            <span className="font-mono text-xs text-muted-foreground">{p.mr}</span>
                            <span className="truncate">{p.name}</span>
                        </ComboboxItem>
                    )}
                </ComboboxList>
            </ComboboxContent>
        </Combobox>
    );
}

export function TemplatePicker({
    templates,
    onSelect,
}: {
    templates: SoapTemplate[];
    onSelect: (template: SoapTemplate) => void;
}) {
    return (
        <Combobox
            items={templates}
            onValueChange={(template: SoapTemplate | null) => template && onSelect(template)}
            itemToStringLabel={(t: SoapTemplate) => t.name}
            itemToStringValue={(t: SoapTemplate) => String(t.id)}
        >
            <ComboboxInput id="load_template" className="w-full max-w-sm" placeholder="Cari template..." />
            <ComboboxContent>
                <ComboboxEmpty>Template tidak ditemukan.</ComboboxEmpty>
                <ComboboxList>
                    {(t: SoapTemplate) => (
                        <ComboboxItem key={t.id} value={t}>
                            <span className="truncate">{t.name}</span>
                        </ComboboxItem>
                    )}
                </ComboboxList>
            </ComboboxContent>
        </Combobox>
    );
}
