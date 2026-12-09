import './globals.css';
import { Figtree, JetBrains_Mono, Caveat } from 'next/font/google';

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

// Self-hosted via next/font: no render-blocking Google Fonts <link>, automatic
// size-adjusted fallbacks, and the CSS variables below pick the families up.
const figtree = Figtree({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700'],
    variable: '--font-figtree',
    display: 'swap',
});
const jetbrainsMono = JetBrains_Mono({
    subsets: ['latin'],
    weight: ['400', '500'],
    variable: '--font-jetbrains-mono',
    display: 'swap',
});
const caveat = Caveat({
    subsets: ['latin'],
    weight: ['600'],
    variable: '--font-caveat',
    display: 'swap',
});

export default function RootLayout({ children }) {
    return (
        <html
            lang="en"
            className={`${figtree.variable} ${jetbrainsMono.variable} ${caveat.variable}`}
        >
            <body>{children}</body>
        </html>
    );
}
