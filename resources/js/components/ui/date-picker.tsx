import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { CalendarIcon } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface DatePickerProps {
    value?: string;
    onChange?: (value: string) => void;
    placeholder?: string;
    className?: string;
}

function parseYMD(value?: string): Date | undefined {
    if (!value) return undefined;
    const parts = value.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return undefined;
    return new Date(parts[0], parts[1] - 1, parts[2]);
}

function formatYMD(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function DatePicker({
    value,
    onChange,
    placeholder = 'Pilih tanggal',
    className,
}: DatePickerProps) {
    const [open, setOpen] = React.useState(false);
    const selectedDate = parseYMD(value);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                render={
                    <Button
                        type="button"
                        variant="outline"
                        data-empty={!selectedDate}
                        className={cn(
                            'w-[210px] justify-start text-left font-normal data-[empty=true]:text-muted-foreground',
                            className,
                        )}
                    />
                }
            >
                <CalendarIcon className="mr-2 size-4" />
                {selectedDate ? (
                    format(selectedDate, 'dd MMM yyyy', { locale: idLocale })
                ) : (
                    <span>{placeholder}</span>
                )}
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => {
                        if (date) {
                            onChange?.(formatYMD(date));
                            setOpen(false);
                        }
                    }}
                    defaultMonth={selectedDate}
                />
            </PopoverContent>
        </Popover>
    );
}
