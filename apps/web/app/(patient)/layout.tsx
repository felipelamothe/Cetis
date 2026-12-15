import type { ReactNode } from 'react';
import { BottomNav } from '@/components/nav/bottom-nav';

export default function PatientLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <main className="pb-24">{children}</main>
      <BottomNav area="patient" />
    </>
  );
}
