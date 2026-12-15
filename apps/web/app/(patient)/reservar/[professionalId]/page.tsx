import type { Metadata } from 'next';
import { PendingScreen } from '@/components/pending-screen';

export const metadata: Metadata = { title: 'Elegí fecha y horario' };

export default function Page() {
  return <PendingScreen title="Elegí fecha y horario" spec="W3" backlog="E4.6-04" />;
}
