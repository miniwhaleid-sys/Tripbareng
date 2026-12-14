import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'TripBareng — Planner Liburan & Split Struk',
  description: 'Itinerary, Deposit, Split Struk AI, dan Galeri Foto Liburan Bersama',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className={`${inter.className} bg-slate-50 text-slate-800 min-h-screen`}>
        {children}
      </body>
    </html>
  );
}
