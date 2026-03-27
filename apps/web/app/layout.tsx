import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'TTMFlow — Pilotage Time-To-Market',
  description: 'Plateforme intelligente de gouvernance et de pilotage du Time-To-Market',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#F8FAFC] text-[#1E293B] font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
