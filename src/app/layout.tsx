import type { Metadata } from 'next';
import { Anton, Cairo, JetBrains_Mono, Rubik } from 'next/font/google';
import { Header, MainContent, Sidebar } from '@/components/layout';
import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { ToastContainer } from '@/components/ui';
import './globals.css';

const rubik = Rubik({
  subsets: ['latin'],
  variable: '--font-rubik',
  display: 'swap',
});

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  variable: '--font-cairo',
  display: 'swap',
});

const anton = Anton({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-anton',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Fox Company — Fuel Analytics Dashboard',
  description: 'Fox Company — fleet fuel analytics, reporting, and real-time monitoring platform',
  icons: {
    icon: '/live-monitoring-dashboard/fox-logo.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${rubik.variable} ${cairo.variable} ${anton.variable} ${jetbrainsMono.variable}`}
    >
      <body className="h-screen overflow-hidden bg-offwhite text-ink font-sans antialiased">
        <LanguageProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ocean-strong focus:px-4 focus:py-2 text-sm font-semibold text-white shadow-lift"
          >
            Skip to main content
          </a>

          <div className="flex h-screen overflow-hidden">
            <Sidebar />
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
              <Header />
              <MainContent>{children}</MainContent>
            </div>
          </div>
          <ToastContainer />
        </LanguageProvider>
      </body>
    </html>
  );
}
