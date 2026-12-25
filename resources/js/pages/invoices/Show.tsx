import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import { Fragment } from 'react';

import { Button } from '@/components/ui/button';
import type { Invoice } from '@/types';

const itemGroups = [
    { label: 'Obat', matches: (type: string) => type !== 'procedure' },
    { label: 'Tindakan', matches: (type: string) => type === 'procedure' },
];

export default function InvoiceShow({ invoice }: { invoice: Invoice }) {
    return (
        <>
            <Head title={`Struk ${invoice.invoice_number}`} />
            <div className="min-h-svh bg-background p-6 text-foreground">
                <div className="mx-auto mb-6 flex max-w-xl items-center justify-between print:hidden">
                    <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/invoices" />}>
                        <ArrowLeft />
                        Kembali
                    </Button>
                    <Button size="sm" onClick={() => window.print()}>
                        <Printer />
                        Cetak Struk
                    </Button>
                </div>

                <div className="mx-auto max-w-xl space-y-4 rounded-lg border bg-card p-6 text-sm print:border-0 print:p-0">
                    <div className="border-b pb-3 text-center">
                        <h1 className="text-base font-bold uppercase">{invoice.clinic?.name ?? 'Klinik REMIO'}</h1>
                        <p className="font-mono text-xs text-muted-foreground">
                            {invoice.invoice_number} &middot; {invoice.paid_at.slice(0, 10)}
                        </p>
                    </div>

                    <div className="flex justify-between text-xs">
                        <span>Pasien: {invoice.patient?.name ?? '-'}</span>
                        <span>No. RM: {invoice.patient?.mr ?? '-'}</span>
                    </div>

                    <table className="w-full border-y">
                        <tbody>
                            {itemGroups.map((group) => {
                                const items = (invoice.items ?? []).filter((item) => group.matches(item.item_type));
                                if (items.length === 0) return null;

                                return (
                                    <Fragment key={group.label}>
                                        <tr>
                                            <th colSpan={4} scope="colgroup" className="pt-3 pb-1 text-left">
                                                {group.label}
                                            </th>
                                        </tr>
                                        {items.map((item) => (
                                            <tr key={item.id} className="align-top">
                                                <td className="py-0.5 pr-2">{item.name}</td>
                                                <td className="py-0.5 pr-2 text-right whitespace-nowrap">
                                                    Rp {item.unit_price.toLocaleString('id-ID')}
                                                </td>
                                                <td className="w-10 py-0.5 pr-2 text-right">x{item.quantity}</td>
                                                <td className="py-0.5 text-right whitespace-nowrap">
                                                    Rp {item.total_price.toLocaleString('id-ID')}
                                                </td>
                                            </tr>
                                        ))}
                                    </Fragment>
                                );
                            })}
                        </tbody>
                    </table>

                    <div className="space-y-1 text-right">
                        <p className="text-xs text-muted-foreground">
                            Subtotal: Rp {invoice.subtotal.toLocaleString('id-ID')}
                        </p>
                        {invoice.discount > 0 && (
                            <p className="text-xs text-muted-foreground">
                                Diskon: -Rp {invoice.discount.toLocaleString('id-ID')}
                            </p>
                        )}
                        <p className="text-base font-bold">Total: Rp {invoice.total.toLocaleString('id-ID')}</p>
                        <p className="text-xs text-muted-foreground">
                            Bayar: Rp {invoice.paid_amount.toLocaleString('id-ID')} &middot; Kembali: Rp{' '}
                            {invoice.change_amount.toLocaleString('id-ID')}
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
