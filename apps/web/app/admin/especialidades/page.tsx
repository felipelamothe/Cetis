import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Especialidades' };

export default function Page() {
  return <PendingScreen title="Especialidades" spec="A6" backlog="E4.1-01" />;
}
