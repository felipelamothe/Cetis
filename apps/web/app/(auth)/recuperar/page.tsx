import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Recuperar contraseña' };

export default function Page() {
  return <PendingScreen title="Recuperar contraseña" spec="W7" backlog="E3-06" />;
}
