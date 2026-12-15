import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Salas' };

export default function Page() {
  return <PendingScreen title="Salas" spec="A7" backlog="E4.1-02" />;
}
