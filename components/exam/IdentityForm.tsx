'use client';

import { useMemo, useState, type FormEvent } from 'react';
import type { ExamConfig } from '@/lib/types';
import { useExamState } from '@/hooks/useExamState';

export function IdentityForm({ examPackages }: { examPackages: ExamConfig[] }) {
  const { startExam } = useExamState();
  const subjects = useMemo(
    () => Array.from(new Set(examPackages.map((exam) => exam.subject))),
    [examPackages],
  );

  const [subject, setSubject] = useState(subjects[0] ?? '');
  const topicsForSubject = useMemo(
    () => examPackages.filter((exam) => exam.subject === subject),
    [examPackages, subject],
  );
  const [examId, setExamId] = useState(topicsForSubject[0]?.id ?? '');
  const selectedExam = examPackages.find((exam) => exam.id === examId);

  const [name, setName] = useState('');
  const [kelas, setKelas] = useState('');
  const [error, setError] = useState('');

  function handleSubjectChange(newSubject: string) {
    setSubject(newSubject);
    const firstTopic = examPackages.find((exam) => exam.subject === newSubject);
    setExamId(firstTopic?.id ?? '');
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!examId) {
      setError('Pilih mata pelajaran dan topik terlebih dahulu.');
      return;
    }
    if (!name.trim() || !kelas.trim()) {
      setError('Nama dan kelas wajib diisi.');
      return;
    }
    startExam(examId, { name: name.trim(), kelas: kelas.trim() });
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">
          TKA {selectedExam?.subject} {selectedExam?.title ? `— ${selectedExam.title}` : ''}
        </h1>
        {selectedExam && (
          <p className="mt-1 text-sm text-slate-500">
            {selectedExam.questions.length} soal &middot; {selectedExam.durationMinutes} menit
          </p>
        )}
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="subject" className="block text-sm font-medium text-slate-700">
              Mata Pelajaran
            </label>
            <select
              id="subject"
              value={subject}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
            >
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="topic" className="block text-sm font-medium text-slate-700">
              Topik
            </label>
            <select
              id="topic"
              value={examId}
              onChange={(e) => setExamId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
            >
              {topicsForSubject.map((exam) => (
                <option key={exam.id} value={exam.id}>
                  {exam.title}
                </option>
              ))}
            </select>
          </div>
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
