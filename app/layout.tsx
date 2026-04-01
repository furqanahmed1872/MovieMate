import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from 'react-hot-toast';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'MovieMate – Find Your Movie Partner',
  description: 'Find someone to watch movies with in your city',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'MovieMate',
    description: 'Find your perfect movie partner in your city',
    type: 'website',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#0a0a0f',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-cinematic-bg text-cinematic-text antialiased`}>
        <div className="min-h-screen max-w-md mx-auto relative">
          {children}
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: '#1a1a2e',
                color: '#f9fafb',
                border: '1px solid #2a2a4a',
              },
              success: {
                iconTheme: { primary: '#f59e0b', secondary: '#0a0a0f' },
              },
            }}
          />
        </div>
      </body>
    </html>
  );
}
