import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Estadísticas' };

export default function Page() {
  return <PendingScreen title="Estadísticas" spec="A8" backlog="E4.8-06" />;
}
