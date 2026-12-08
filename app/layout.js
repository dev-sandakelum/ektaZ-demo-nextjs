import './globals.css';

export const metadata = {
    title: {
        default: 'Ektazept ERP — Business Management',
        template: '%s · Ektazept ERP',
    },
    description: 'Ektazept ERP: CRM, sales, orders, finance, projects, HR, and support in one workspace.',
    icons: { icon: '/images/favicon.png' },
};

export const viewport = {
    width: 'device-width',
    initialScale: 1,
};

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <head>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Caveat:wght@600&display=swap"
                    rel="stylesheet"
                />
            </head>
            <body>{children}</body>
        </html>
    );
}
