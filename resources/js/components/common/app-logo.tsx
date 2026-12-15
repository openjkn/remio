interface AppLogoProps {
    name?: string;
    subtitle?: string;
}

export function AppLogo({ name = 'REMIO', subtitle }: AppLogoProps) {
    return (
        <div className="flex items-center gap-2.5">
            <img
                src="/images/remio-icon.jpg"
                alt={name}
                className="size-8 shrink-0 rounded-lg bg-white object-cover p-0.5 ring-1 ring-border"
            />
            <div className="grid text-left text-sm leading-tight">
                <span className="truncate font-semibold tracking-tight">{name}</span>
                {subtitle ? (
                    <span className="truncate text-xs text-muted-foreground">{subtitle}</span>
                ) : null}
            </div>
        </div>
    );
}
