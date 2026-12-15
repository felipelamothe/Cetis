import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Auditoría' };

export default function Page() {
  return <PendingScreen title="Auditoría" spec="A11" backlog="E4.3-06" />;
}
