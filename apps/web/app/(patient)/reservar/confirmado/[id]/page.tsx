import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Turno reservado' };

export default function Page() {
  return <PendingScreen title="Turno reservado" spec="W4" backlog="E4.6-05" />;
}
