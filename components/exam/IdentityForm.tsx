'use client';

import { useState, type FormEvent } from 'react';
import type { ExamConfig } from '@/lib/types';
import { useExamState } from '@/hooks/useExamState';

export function IdentityForm({ exam }: { exam: ExamConfig }) {
  const { startExam } = useExamState();
  const [name, setName] = useState('');
  const [kelas, setKelas] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !kelas.trim()) {
      setError('Nama dan kelas wajib diisi.');
      return;
    }
    startExam({ name: name.trim(), kelas: kelas.trim() });
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">{exam.title}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {exam.questions.length} soal &middot; {exam.durationMinutes} menit
        </p>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-slate-700">
              Nama
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
              placeholder="Nama lengkap"
              autoComplete="off"
            />
          </div>
          <div>
            <label htmlFor="kelas" className="block text-sm font-medium text-slate-700">
              Kelas
            </label>
            <input
              id="kelas"
              type="text"
              value={kelas}
              onChange={(e) => setKelas(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
              placeholder="misal: XI IPA 2"
              autoComplete="off"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Mulai Mengerjakan
          </button>
          <p className="text-center text-xs text-slate-400">
            Timer akan mulai berjalan begitu kamu klik &quot;Mulai Mengerjakan&quot;.
          </p>
        </form>
      </div>
    </div>
  );
}
