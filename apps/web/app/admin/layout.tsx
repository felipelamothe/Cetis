import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AdminNav } from '@/components/nav/admin-nav';

export const metadata: Metadata = {
  title: { absolute: 'Administración · Cetis', template: '%s · Cetis Administración' },
  robots: { index: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-bg-admin lg:grid lg:grid-cols-[15.5rem_1fr]">
      <div className="border-b border-line bg-surface lg:border-r lg:border-b-0">
        <div className="px-6 py-5">
          <p className="font-display text-2xl leading-none font-bold text-coral-strong">Cetis</p>
          <p className="text-sm font-bold text-muted">Administración</p>
        </div>
        <AdminNav />
      </div>
      <main className="min-w-0">{children}</main>
    </div>
  );
}
