import { Head, Link } from '@inertiajs/react';

import { AppLogo } from '@/components/common/app-logo';
import { termsSections } from '@/config/terms';

export default function Terms() {
    return (
        <>
            <Head title="Syarat & Ketentuan" />
            <main className="mx-auto max-w-3xl space-y-8 px-4 py-10">
                <header className="space-y-4">
                    <Link href="/">
                        <AppLogo name="REMIO" />
                    </Link>
                    <h1 className="text-2xl font-semibold tracking-tight">Ketentuan Perjanjian (Terms of Agreement)</h1>
                </header>
                {termsSections.map((section) => (
                    <section key={section.title} className="space-y-3">
                        <h2 className="text-lg font-semibold">{section.title}</h2>
                        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
                            {section.items.map((item, index) => {
                                if (Array.isArray(item)) return null;
                                const next = section.items[index + 1];

                                return (
                                    <li key={item}>
                                        {item}
                                        {Array.isArray(next) && (
                                            <ul className="mt-2 list-disc space-y-2 pl-5">
                                                {next.map((sub) => (
                                                    <li key={sub}>{sub}</li>
                                                ))}
                                            </ul>
                                        )}
                                    </li>
                                );
                            })}
                        </ol>
                    </section>
                ))}
            </main>
        </>
    );
}
