import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Turnos' };

export default function Page() {
  return <PendingScreen title="Turnos" spec="A3" backlog="E4.8-04" />;
}
