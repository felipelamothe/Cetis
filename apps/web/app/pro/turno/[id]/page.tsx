import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Turno' };

export default function Page() {
  return <PendingScreen title="Turno" spec="P3" backlog="E4.4-04" />;
}
