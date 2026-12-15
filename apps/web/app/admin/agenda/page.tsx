import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Agendas' };

export default function Page() {
  return <PendingScreen title="Agendas" spec="A2" backlog="E4.8-03" />;
}
