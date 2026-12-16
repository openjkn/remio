import { router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useState } from 'react';

import { PaginationBar } from '@/components/common/pagination-bar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { AppLayout } from '@/layouts/app/app-layout';
import type { AccessHistory, Paginated } from '@/types';

interface AccessHistoryProps {
    histories: Paginated<AccessHistory>;
    filters: { q?: string };
}

function formatTime(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return value;
    }
    return date.toLocaleString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });
}

export default function AccessHistoryIndex({ histories, filters }: AccessHistoryProps) {
    const [q, setQ] = useState(filters.q ?? '');

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get(
            '/settings/access-history',
            q ? { q } : {},
            { preserveState: true, replace: true },
        );
    }

    return (
        <AppLayout
            title="Histori Akses"
            breadcrumbs={[{ title: 'Histori Akses' }]}
        >
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Histori Akses</h1>
                    <p className="text-sm text-muted-foreground">
                        Catatan akses halaman oleh pengguna, khusus Admin Platform.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <CardTitle className="text-base">Catatan Akses</CardTitle>
                            <form onSubmit={handleSearch} className="flex w-full max-w-sm gap-2">
                                <Input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Cari pengguna, IP, URL, atau agent..."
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
                                    <TableHead className="w-44">Waktu</TableHead>
                                    <TableHead className="w-32">Pengguna</TableHead>
                                    <TableHead className="w-40">IP / Host</TableHead>
                                    <TableHead>URL</TableHead>
                                    <TableHead>Agent</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {histories.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={5}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada catatan akses.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    histories.data.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell className="whitespace-nowrap text-xs">
                                                {formatTime(item.time_akses)}
                                            </TableCell>
                                            <TableCell className="text-xs font-medium">
                                                {item.user || '-'}
                                            </TableCell>
                                            <TableCell className="text-xs">
                                                <p>{item.ip_address || '-'}</p>
                                                {item.host && (
                                                    <p className="text-muted-foreground">
                                                        {item.host}
                                                    </p>
                                                )}
                                            </TableCell>
                                            <TableCell className="max-w-xs">
                                                <p className="truncate text-xs" title={item.url ?? ''}>
                                                    {item.url || '-'}
                                                </p>
                                            </TableCell>
                                            <TableCell className="max-w-xs">
                                                <p
                                                    className="truncate text-xs text-muted-foreground"
                                                    title={item.agent ?? ''}
                                                >
                                                    {item.agent || '-'}
                                                </p>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                        <PaginationBar
                            currentPage={histories.current_page}
                            lastPage={histories.last_page}
                            total={histories.total}
                            from={histories.from}
                            to={histories.to}
                            prevPageUrl={histories.prev_page_url}
                            nextPageUrl={histories.next_page_url}
                        />
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
