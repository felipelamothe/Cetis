import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { BottomNav } from '@/components/nav/bottom-nav';

export const metadata: Metadata = {
  title: { absolute: 'Mi agenda · Cetis Profesionales', template: '%s · Cetis Profesionales' },
  // Solo /pro se instala como app en el celular.
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Cetis', statusBarStyle: 'default' },
  icons: { apple: '/icons/apple-touch-icon.png' },
  robots: { index: false },
};

/** Letra base de 18 px: la usan personas grandes, en el celular y entre sesión y sesión. */
export default function ProLayout({ children }: { children: ReactNode }) {
  return (
    <div className="text-lg">
      <main className="pb-28">{children}</main>
      <BottomNav area="pro" />
    </div>
  );
}
