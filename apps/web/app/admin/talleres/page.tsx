import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Talleres' };

export default function Page() {
  return <PendingScreen title="Talleres" spec="A12" backlog="E4.1-07" />;
}
