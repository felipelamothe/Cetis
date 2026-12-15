import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Usuarios y permisos' };

export default function Page() {
  return <PendingScreen title="Usuarios y permisos" spec="A9" backlog="E4.1-05" />;
}
