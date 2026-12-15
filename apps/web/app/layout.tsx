import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: { default: 'Cetis · Turnos', template: '%s · Cetis' },
  description: 'Reservá tu turno en Cetis, Centro Terapéutico de Intervención en Salud.',
};

// Sin maximumScale: bloquear el zoom deja afuera a quien lo necesita para leer.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#F4505A',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-AR">
      <body className="min-h-dvh antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
