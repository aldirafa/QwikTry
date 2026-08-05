import type { ExamScore } from '@/lib/scoring';
import type { ExamConfig, StudentIdentity } from '@/lib/types';

export function ScoreSummary({
  exam,
  identity,
  score,
  onStartNewTest,
}: {
  exam: ExamConfig;
  identity: StudentIdentity | null;
  score: ExamScore;
  onStartNewTest: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
        TKA {exam.subject} — {exam.title}
      </p>
      <p className="mt-1 text-sm text-slate-500">
        {identity?.name} &middot; {identity?.kelas}
      </p>
      <p className="mt-2 text-5xl font-bold text-slate-900">
        {score.earnedPoints}
        <span className="text-2xl font-medium text-slate-400">/{score.totalPoints}</span>
      </p>
      <p className="mt-1 text-sm font-medium text-slate-500">{score.percent}% benar</p>
      <p className="mt-1 text-xs text-slate-400">
        Poin MCMA dan tabel dihitung sebagian (partial credit) sesuai jumlah pernyataan/opsi yang benar.
      </p>
      <p className="mt-4 text-xs text-slate-400">
        Kunci jawaban ditampilkan di bawah. Pembahasan akan disampaikan langsung oleh guru di kelas.
      </p>
      <button
        type="button"
        onClick={onStartNewTest}
        className="mt-5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
      >
        Mulai Tes Baru
      </button>
    </div>
  );
}
