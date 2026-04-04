
import type {Metadata} from 'next';
import './globals.css';
import { SidebarLayout } from '@/components/SidebarLayout';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase/client-provider';

export const metadata: Metadata = {
  title: 'עזר קישור - ניהול מרכז כפרי עזר',
  description: 'מערכת ניהול תקציב וקהילה למרכז כפרי עזר',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="he" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased bg-background">
        <FirebaseClientProvider>
          <SidebarLayout>
            {children}
          </SidebarLayout>
          <Toaster />
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
