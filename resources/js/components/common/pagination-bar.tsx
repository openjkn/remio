import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface PaginationBarProps {
    currentPage: number;
    lastPage: number;
    total: number;
    from: number | null;
    to: number | null;
    prevPageUrl: string | null;
    nextPageUrl: string | null;
}

export function PaginationBar({
    currentPage,
    lastPage,
    total,
    from,
    to,
    prevPageUrl,
    nextPageUrl,
}: PaginationBarProps) {
    if (total === 0) {
        return null;
    }

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 text-xs text-muted-foreground">
            <span>
                Menampilkan {from ?? 0}–{to ?? 0} dari {total} data
            </span>
            <div className="flex items-center gap-2">
                {prevPageUrl ? (
                    <Button
                        variant="outline"
                        size="sm"
                        nativeButton={false}
                        render={<Link href={prevPageUrl} preserveScroll />}
                    >
                        <ChevronLeft />
                        Sebelumnya
                    </Button>
                ) : (
                    <Button variant="outline" size="sm" disabled>
                        <ChevronLeft />
                        Sebelumnya
                    </Button>
                )}
                <span className="tabular-nums">
                    Hal. {currentPage} / {lastPage}
                </span>
                {nextPageUrl ? (
                    <Button
                        variant="outline"
                        size="sm"
                        nativeButton={false}
                        render={<Link href={nextPageUrl} preserveScroll />}
                    >
                        Berikutnya
                        <ChevronRight />
                    </Button>
                ) : (
                    <Button variant="outline" size="sm" disabled>
                        Berikutnya
                        <ChevronRight />
                    </Button>
                )}
            </div>
        </div>
    );
}
