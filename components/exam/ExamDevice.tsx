'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Button, Loading, Logo } from '@/components/ui';
import { browserDevice } from '@/lib/browser-device';
import { createExamClient, isDelivered, type ClientState } from '@/lib/exam-client';
import { cleanToken } from '@/lib/session';
import type { Result } from '@/lib/server/ujian';
import type { Attempt } from '@/lib/types';
import { ExamRunner } from './ExamRunner';
import { JoinForm } from './JoinForm';
import { ResultView } from './ResultView';

const client = createExamClient(browserDevice);
const EMPTY: ClientState = client.getState();

function useClient(): ClientState {
  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js', { scope: '/ujian' }).catch(() => {});
    void client.open();
    const send = () => void client.sync();
    window.addEventListener('online', send);
    window.addEventListener('storage', send);
    // Kirim juga saat halaman ditinggalkan, karena HP bisa langsung menidurkannya.
    document.addEventListener('visibilitychange', send);
    return () => {
      window.removeEventListener('online', send);
      window.removeEventListener('storage', send);
      document.removeEventListener('visibilitychange', send);
      client.stop();
    };
  }, []);
  return useSyncExternalStore(client.subscribe, client.getState, () => EMPTY);
}

function Message({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-8">
      <Logo />
      <h1 className="mt-6 text-3xl">{title}</h1>
      <div role="status" className="mt-3 space-y-4 leading-relaxed">{children}</div>
    </main>
  );
}

function Finished({ title, attempt }: { title: string; attempt: Attempt }) {
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [round, setRound] = useState(0);
  useEffect(() => {
    let current = true;
    client.result<Result>().then(
      (value) => current && setResult(value),
      (cause: Error) => current && setError(cause.message),
    );
    return () => {
      current = false;
    };
  }, [round]);

  const leave = <Button onClick={() => void client.leave()}>Ikut ujian lain</Button>;
  if (!result) {
    return (
      <Message title="Jawabanmu sudah diterima">
        <p>{error ? `Nilainya belum bisa ditampilkan. ${error}` : 'Mengambil nilaimu…'}</p>
        {error && (
          <div className="flex gap-2">
            <Button
              tone="ink"
              onClick={() => {
                setError('');
                setRound(round + 1);
              }}
            >
              Coba lagi
            </Button>
            {leave}
          </div>
        )}
      </Message>
    );
  }
  return (
    <ResultView title={title} attempt={attempt} report={result.report} review={result.review}>
      {leave}
    </ResultView>
  );
}

/** Layar peserta di versi sekolah. Semua langkahnya satu halaman, supaya tidak ada yang perlu dimuat saat internet putus. */
export function ExamDevice() {
  const { loaded, saved, paper, link } = useClient();
  if (!loaded) return <Loading />;
  if (!saved?.attempt) {
    return (
      <JoinForm
        initialToken={cleanToken(new URLSearchParams(window.location.search).get('token') ?? '').slice(0, 6)}
        check={client.check}
        begin={client.begin}
        requestMove={client.requestMove}
        extra={() => (
          <p className="border-t border-line pt-3 text-sm text-soft">
            Guru atau pengawas? <Link href="/masuk" prefetch={false} className="font-semibold text-ink underline decoration-rose-line decoration-2 underline-offset-4">Masuk di sini</Link>
          </p>
        )}
      />
    );
  }

  const { attempt } = saved;
  if (attempt.finishedAt !== null && isDelivered(saved)) return <Finished title={paper?.title ?? saved.sessionName} attempt={attempt} />;

  if (link === 'replaced') {
    return (
      <Message title="Gawai ini tidak lagi terhubung ke ujianmu">
        <p>Panggil pengawas sebelum menekan apa pun. Jawaban terakhirmu masih tersimpan di gawai ini.</p>
        <Button tone="danger" onClick={() => void client.leave()}>Hapus dan masuk lagi</Button>
      </Message>
    );
  }
  if (attempt.finishedAt !== null) {
    return (
      <Message title={link === 'lost' ? 'Jawabanmu belum terkirim' : 'Mengirim jawabanmu…'}>
        <p>
          {link === 'lost'
            ? 'Internet terputus. Jangan tutup halaman ini. Jawabanmu aman di gawai ini dan terkirim sendiri begitu internet kembali.'
            : 'Tunggu sebentar, jangan tutup halaman ini.'}
        </p>
        <Button onClick={() => void client.sync()}>Kirim sekarang</Button>
      </Message>
    );
  }
  if (!paper) {
    return (
      <Message title="Soal belum bisa dibuka">
        <p>Soalnya tidak lagi tersimpan di gawai ini. Sambungkan internet, lalu coba lagi. Jawabanmu tetap ada.</p>
        <Button tone="ink" onClick={() => void client.open()}>Coba lagi</Button>
      </Message>
    );
  }
  return (
    <ExamRunner
      exam={paper}
      attempt={attempt}
      update={client.update}
      offset={saved.offset}
      notice={link === 'lost' && 'Internet terputus. Lanjutkan saja, jawabanmu tersimpan di gawai ini dan akan dikirim nanti.'}
    />
  );
}
