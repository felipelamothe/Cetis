import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Configuración' };

export default function Page() {
  return <PendingScreen title="Configuración" spec="A10" backlog="E4.1-06" />;
}
