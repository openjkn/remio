import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { Invoice } from '@/types';

export default function InvoiceShow({ invoice }: { invoice: Invoice }) {
    return (
        <>
            <Head title={`Struk ${invoice.invoice_number}`} />
            <div className="min-h-svh bg-background p-6 text-foreground">
                <div className="mx-auto mb-6 flex max-w-xl items-center justify-between print:hidden">
                    <Button
                        variant="outline"
                        size="sm"
                        nativeButton={false}
                        render={<Link href="/invoices" />}
                    >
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
                        <h1 className="text-base font-bold uppercase">
                            {invoice.clinic?.name ?? 'Klinik REMIO'}
                        </h1>
                        <p className="font-mono text-xs text-muted-foreground">
                            {invoice.invoice_number} &middot; {invoice.paid_at.slice(0, 10)}
                        </p>
                    </div>

                    <div className="flex justify-between text-xs">
                        <span>Pasien: {invoice.patient?.name ?? '-'}</span>
                        <span>No. RM: {invoice.patient?.mr ?? '-'}</span>
                    </div>

                    <div className="space-y-1.5 border-y py-3">
                        {invoice.items?.map((item) => (
                            <div key={item.id} className="flex justify-between">
                                <span>
                                    {item.name} &times; {item.quantity}
                                </span>
                                <span>Rp {item.total_price.toLocaleString('id-ID')}</span>
                            </div>
                        ))}
                    </div>

                    <div className="space-y-1 text-right">
                        <p className="text-xs text-muted-foreground">
                            Subtotal: Rp {invoice.subtotal.toLocaleString('id-ID')}
                        </p>
                        {invoice.discount > 0 && (
                            <p className="text-xs text-muted-foreground">
                                Diskon: -Rp {invoice.discount.toLocaleString('id-ID')}
                            </p>
                        )}
                        <p className="text-base font-bold">
                            Total: Rp {invoice.total.toLocaleString('id-ID')}
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Bayar: Rp {invoice.paid_amount.toLocaleString('id-ID')} &middot; Kembali:
                            Rp {invoice.change_amount.toLocaleString('id-ID')}
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
