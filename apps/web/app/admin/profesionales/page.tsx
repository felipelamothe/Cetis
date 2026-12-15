import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Profesionales' };

export default function Page() {
  return <PendingScreen title="Profesionales" spec="A5" backlog="E4.1-03" />;
}
