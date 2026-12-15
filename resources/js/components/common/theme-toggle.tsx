import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';

export function ThemeToggle() {
    const [dark, setDark] = useState(false);

    useEffect(() => {
        const stored = localStorage.getItem('remio-theme');
        const prefersDark =
            stored === 'dark' ||
            (!stored && window.matchMedia('(prefers-color-scheme: dark)').matches);
        setDark(prefersDark);
        document.documentElement.classList.toggle('dark', prefersDark);
    }, []);

    function toggle() {
        const next = !dark;
        setDark(next);
        document.documentElement.classList.toggle('dark', next);
        localStorage.setItem('remio-theme', next ? 'dark' : 'light');
    }

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={toggle}
            aria-label="Toggle color theme"
        >
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>
    );
}
