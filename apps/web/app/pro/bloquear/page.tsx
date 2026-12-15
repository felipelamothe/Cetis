import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Bloquear horario' };

export default function Page() {
  return <PendingScreen title="Bloquear horario" spec="P5" backlog="E4.4-05" />;
}
