import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Perfil profesional' };

export default function Page() {
  return <PendingScreen title="Perfil profesional" spec="W2" backlog="E4.6-03" />;
}
