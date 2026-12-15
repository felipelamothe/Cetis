import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Equipo' };

export default function Page() {
  return <PendingScreen title="Equipo" spec="W9" backlog="E4.6-02" />;
}
