interface RankedBarsProps {
    items: { key: string | number; name: string; value: number }[];
    unit: string;
    showShare?: boolean;
    tone?: 'primary' | 'destructive';
}

export function RankedBars({ items, unit, showShare = false, tone = 'primary' }: RankedBarsProps) {
    const max = Math.max(1, ...items.map((item) => item.value));
    const total = items.reduce((sum, item) => sum + item.value, 0);

    return (
        <ul className="max-h-96 space-y-2.5 overflow-y-auto pr-2">
            {items.map((item) => (
                <li key={item.key} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-3 text-xs">
                        <span className="min-w-0 break-words">{item.name}</span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                            {item.value.toLocaleString('id-ID')} {unit}
                            {showShare && total > 0 && ` · ${((item.value / total) * 100).toFixed(1)}%`}
                        </span>
                    </div>
                    <div className="h-2 rounded-sm bg-muted" aria-hidden="true">
                        <div
                            className={`h-full rounded-r-sm ${tone === 'destructive' ? 'bg-destructive' : 'bg-primary'}`}
                            style={{ width: `${Math.max(0, (item.value / max) * 100)}%` }}
                        />
                    </div>
                </li>
            ))}
        </ul>
    );
}
