import type { Metadata } from 'next';
import { JoinForm } from '@/components/exam/JoinForm';

export const metadata: Metadata = { title: 'Masuk ujian' };

export default async function Page({ searchParams }: PageProps<'/peserta'>) {
  const { nomor, token } = await searchParams;
  const text = (value: string | string[] | undefined) => (typeof value === 'string' ? value : '');
  return <JoinForm initialNumber={text(nomor)} initialToken={text(token)} />;
}
