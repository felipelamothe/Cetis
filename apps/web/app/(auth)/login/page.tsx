import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Ingresar' };

export default function Page() {
  return <PendingScreen title="Ingresar" spec="W7" backlog="E3-06" />;
}
