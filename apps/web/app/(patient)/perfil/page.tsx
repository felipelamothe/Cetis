import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Perfil' };

export default function Page() {
  return <PendingScreen title="Perfil" spec="W8" backlog="E4.6-07" />;
}
