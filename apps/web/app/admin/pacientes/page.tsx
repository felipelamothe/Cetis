import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Pacientes' };

export default function Page() {
  return <PendingScreen title="Pacientes" spec="A4" backlog="E4.8-05" />;
}
