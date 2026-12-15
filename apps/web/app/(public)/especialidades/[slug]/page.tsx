import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Profesionales de la especialidad' };

export default function Page() {
  return <PendingScreen title="Profesionales de la especialidad" spec="W5" backlog="E4.6-02" />;
}
