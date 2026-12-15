import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Crear cuenta' };

export default function Page() {
  return <PendingScreen title="Crear cuenta" spec="W7" backlog="E3-06" />;
}
