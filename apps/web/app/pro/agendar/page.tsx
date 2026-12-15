import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Agendar paciente' };

export default function Page() {
  return <PendingScreen title="Agendar paciente" spec="P2" backlog="E4.4-02" />;
}
