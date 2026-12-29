import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.ORCA_PUBLIC_URL || 'http://localhost:3000'),
  title: 'ORCA — Nền tảng Tin tức AI, Tri thức Học thuật & Kho Tài nguyên Agent',
  description:
    'Không gian Tin tức Công nghệ, Dự án Open Source, Bài giảng Học thuật, Kho Tài nguyên MCP 3 lớp, Sảnh Q&A và ORCA Messenger thời gian thực trên PostgreSQL 16.',
  icons: {
    icon: '/orca-logo.jpg',
  },
  openGraph: {
    title: 'ORCA TECHNOLOGY GROUP',
    description: 'AI & Software Knowledge, Open Source Links, MCP Packages, Q&A Forum & Real-time Community.',
    images: ['/og-orca.jpg'],
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className="dark" suppressHydrationWarning>
      <body className="min-h-screen antialiased selection:bg-sky-400/30">{children}</body>
    </html>
  );
}
