export function WhatsappLink({ children = 'Hubungi kami' }: { children?: React.ReactNode }) {
    return (
        <a
            href="https://api.whatsapp.com/send?phone=6281228944870"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary hover:underline"
        >
            {children}
        </a>
    );
}
