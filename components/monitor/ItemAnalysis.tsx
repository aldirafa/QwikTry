'use client';

import { useState } from 'react';
import { Markdown } from '@/components/Markdown';
import { Button, ButtonLink } from '@/components/ui';
import { downloadFile, fileSlug } from '@/lib/download';
import { QUESTION_TYPES } from '@/lib/exam';
import { discriminationLabel, easeLabel, MIN_PARTICIPANTS, RELIABLE_PARTICIPANTS, type Analysis, type ItemStats } from '@/lib/item-analysis';
import { toCsv } from '@/lib/results-csv';

const percent = (value: number) => `${Math.round(value * 100)}%`;
const decimal = (value: number) => value.toFixed(2).replace('-0.00', '0.00').replace('.', ',');

function analysisCsv({ items }: Analysis): string {
  return toCsv([
    ['Nomor', 'Tipe', 'Soal', 'Tingkat kesukaran', 'Kategori', 'Daya pembeda', 'Kategori', 'Kosong', 'Rincian jawaban', 'Catatan'],
    ...items.map((i) => [
      i.number, QUESTION_TYPES[i.type].label, i.prompt, decimal(i.ease), easeLabel(i.ease),
      i.discrimination === null ? '' : decimal(i.discrimination), i.discrimination === null ? '' : discriminationLabel(i.discrimination),
      i.blank, i.choices.map((c) => `${c.label || c.text}${c.isKey && i.type !== 'judgment' ? '*' : ''}: ${c.count}`).join('; '), i.notes.join(' '),
    ]),
  ]);
}

function Bar({ value, tone }: { value: number; tone: string }) {
  return (
    <span className="block h-2 w-full overflow-hidden rounded-r bg-line/60" aria-hidden="true">
      <span className={`block h-full rounded-r ${tone}`} style={{ width: percent(value) }} />
    </span>
  );
}

function Item({ item, participants }: { item: ItemStats; participants: number }) {
  return (
    <li>
      <details>
        <summary className="grid list-none grid-cols-[2rem_1fr] items-center gap-x-3 gap-y-2 px-4 py-3 hover:bg-canvas sm:grid-cols-[2rem_1fr_9rem_9rem]">
          <b className="text-right tabular-nums">{item.number}</b>
          <span className="min-w-0">
            <span className="line-clamp-2"><Markdown inline>{item.prompt}</Markdown></span>
            <span className="block text-sm">
              <span className="font-semibold text-active">Lihat jawabannya</span>
              {item.notes.length > 0 && <span className="ml-3 font-semibold text-rose-deep">Perlu dicek</span>}
            </span>
          </span>
          <span className="col-start-2 text-sm sm:col-start-auto">
            <span className="flex justify-between gap-2"><span className="text-soft">{easeLabel(item.ease)}</span> <b className="tabular-nums">{percent(item.ease)}</b></span>
            <Bar value={item.ease} tone="bg-ink" />
          </span>
          <span className="col-start-2 text-sm sm:col-start-auto sm:text-right">
            <span className="text-soft sm:hidden">Daya pembeda: </span>
            {item.discrimination === null ? <span className="text-soft">Belum dihitung</span> : <>{discriminationLabel(item.discrimination)} <b className="tabular-nums">{decimal(item.discrimination)}</b></>}
          </span>
        </summary>
        <div className="border-t border-line bg-canvas px-4 py-4 sm:pl-15">
          {item.notes.map((note) => <p key={note} className="mb-3 font-semibold text-rose-deep">{note}</p>)}
          <p className="text-sm text-soft">
            {item.type === 'judgment' ? 'Peserta yang benar di setiap pernyataan' : item.type === 'short' ? 'Jawaban yang paling sering ditulis' : 'Peserta yang memilih'}
          </p>
          <ul className="mt-2 space-y-2">
            {item.choices.map((c, i) => (
              <li key={i} className="grid grid-cols-[1fr_auto] items-end gap-x-4 gap-y-1 text-sm sm:grid-cols-[1fr_12rem_5.5rem]">
                <span className={`min-w-0 ${c.isKey && item.type !== 'judgment' ? 'font-semibold' : ''}`}>
                  {c.label && `${c.label}. `}<Markdown inline>{c.text}</Markdown>
                  {c.isKey && item.type !== 'judgment' && <span className="text-good"> (kunci)</span>}
                </span>
                <span className="order-last col-span-2 sm:order-none sm:col-span-1 sm:pb-1.5"><Bar value={c.count / participants} tone={c.isKey ? 'bg-good' : 'bg-soft'} /></span>
                <span className="text-right tabular-nums">{c.count} ({percent(c.count / participants)})</span>
              </li>
            ))}
            {item.choices.length === 0 && <li className="text-sm">Belum ada yang menjawab.</li>}
          </ul>
          {item.blank > 0 && <p className="mt-3 text-sm">Tidak dijawab: {item.blank} peserta.</p>}
        </div>
      </details>
    </li>
  );
}

export function ItemAnalysis({ name, analysis, backHref }: { name: string; analysis: Analysis; backHref: string }) {
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const { participants, average, items } = analysis;
  const flagged = items.filter((i) => i.notes.length > 0);
  const caution =
    participants < MIN_PARTICIPANTS
      ? `Daya pembeda baru dihitung mulai ${MIN_PARTICIPANTS} peserta.`
      : participants < RELIABLE_PARTICIPANTS && `Dengan kurang dari ${RELIABLE_PARTICIPANTS} peserta, anggap hasil ini petunjuk awal saja.`;
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl">Analisis soal</h1>
          <p>{name}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={backHref}>Kembali ke papan</ButtonLink>
          {participants > 0 && <Button onClick={() => downloadFile(`analisis-${fileSlug(name)}.csv`, analysisCsv(analysis), 'text/csv;charset=utf-8')}>Unduh (CSV)</Button>}
        </div>
      </div>
      {participants === 0 ? (
        <p className="mt-6 rounded-xl border border-line bg-white p-8 text-center text-soft">Belum ada peserta yang selesai. Analisisnya muncul setelah ada jawaban yang dikumpulkan.</p>
      ) : (
        <>
          <p className="mt-4">
            <b>{participants}</b> peserta selesai, rata-rata nilai <b>{average}%</b>. {caution}
          </p>
          <details className="mt-2 max-w-prose text-soft">
            <summary className="font-semibold text-ink">Cara membacanya</summary>
            <p className="mt-2"><b>Tingkat kesukaran</b> adalah rata-rata nilai peserta di soal itu. Di bawah 30% sukar, di atas 70% mudah.</p>
            <p className="mt-2"><b>Daya pembeda</b> membandingkan 27% peserta bernilai tertinggi dengan 27% terendah. Mulai 0,40 baik, di bawah 0,20 lemah. Kalau terbalik, biasanya kuncinya salah atau kalimatnya membingungkan.</p>
          </details>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button tone={flaggedOnly ? 'plain' : 'ink'} aria-pressed={!flaggedOnly} onClick={() => setFlaggedOnly(false)}>Semua soal <b>{items.length}</b></Button>
            <Button tone={flaggedOnly ? 'ink' : 'plain'} aria-pressed={flaggedOnly} onClick={() => setFlaggedOnly(true)}>Perlu dicek <b>{flagged.length}</b></Button>
          </div>
          <div className="mt-4 overflow-hidden rounded-xl border border-line bg-white">
            <div aria-hidden="true" className="hidden grid-cols-[2rem_1fr_9rem_9rem] gap-x-3 border-b border-line px-4 py-2 text-sm font-semibold sm:grid">
              <span /><span>Soal</span><span>Tingkat kesukaran</span><span className="text-right">Daya pembeda</span>
            </div>
            <ul className="divide-y divide-line">
              {(flaggedOnly ? flagged : items).map((item) => <Item key={item.number} item={item} participants={participants} />)}
              {flaggedOnly && flagged.length === 0 && <li className="p-8 text-center text-soft">Tidak ada soal yang mencurigakan.</li>}
            </ul>
          </div>
        </>
      )}
    </>
  );
}
