import type { Metadata } from 'next';
import { DemoJoin } from '@/components/exam/DemoJoin';

export const metadata: Metadata = { title: 'Masuk ujian' };

export default async function Page({ searchParams }: PageProps<'/peserta'>) {
  const { nomor, token } = await searchParams;
  const text = (value: string | string[] | undefined) => (typeof value === 'string' ? value : '');
  return <DemoJoin initialNumber={text(nomor)} initialToken={text(token)} />;
}
