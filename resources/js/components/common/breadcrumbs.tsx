import { Fragment } from 'react';
import { Link } from '@inertiajs/react';

import {
    Breadcrumb,
    BreadcrumbItem as UIBreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import type { BreadcrumbItem } from '@/types/navigation';

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
    if (items.length === 0) {
        return null;
    }

    return (
        <Breadcrumb>
            <BreadcrumbList>
                {items.map((item, index) => {
                    const isLast = index === items.length - 1;

                    return (
                        <Fragment key={`${item.title}-${index}`}>
                            <UIBreadcrumbItem>
                                {isLast || !item.href ? (
                                    <BreadcrumbPage>{item.title}</BreadcrumbPage>
                                ) : (
                                    <BreadcrumbLink render={<Link href={item.href} />}>
                                        {item.title}
                                    </BreadcrumbLink>
                                )}
                            </UIBreadcrumbItem>
                            {!isLast && <BreadcrumbSeparator />}
                        </Fragment>
                    );
                })}
            </BreadcrumbList>
        </Breadcrumb>
    );
}
