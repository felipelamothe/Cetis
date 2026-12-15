import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Mis turnos' };

export default function Page() {
  return <PendingScreen title="Mis turnos" spec="W6" backlog="E4.6-06" />;
}
