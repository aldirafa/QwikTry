import { Markdown } from '@/components/Markdown';
import { ButtonLink, Logo, ScanLine } from '@/components/ui';
import { allQuestions, LETTERS } from '@/lib/exam';
import { shuffle } from '@/lib/random';
import { scoreExam, scoreQuestion } from '@/lib/scoring';
import type { Answer, Attempt, Exam, Question } from '@/lib/types';

function Tag({ tone, children }: { tone: 'key' | 'right' | 'wrong'; children: string }) {
  const style = { key: 'text-good', right: 'text-good', wrong: 'text-rose-deep' }[tone];
  return <span className={`text-[0.9em] font-semibold ${style}`}>{children}</span>;
}

function Review({ question, answer, seed }: { question: Question; answer: Answer | undefined; seed: number | null }) {
  const order = <T,>(items: T[]) => (seed === null ? items : shuffle(items, seed, question.id));

  if (question.type === 'short') {
    return (
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-soft">Jawabanmu</dt>
        <dd className="font-semibold">{typeof answer === 'string' && answer.trim() ? answer : 'Kosong'}</dd>
        <dt className="text-soft">Kunci</dt>
        <dd className="font-semibold text-good">{question.accepted[0]}</dd>
      </dl>
    );
  }

  if (question.type === 'judgment') {
    const judged = typeof answer === 'object' && !Array.isArray(answer) ? answer : {};
    const label = (value: boolean) => question.labels[value ? 0 : 1];
    return (
      <ul className="divide-y divide-line border-y border-line">
        {order(question.statements).map((s) => {
          const picked = judged[s.id];
          const right = picked === s.answer;
          return (
            <li key={s.id} className="py-2">
              <Markdown inline>{s.text}</Markdown>{' '}
              <Tag tone={right ? 'right' : 'wrong'}>{picked === undefined ? 'Kosong.' : `Jawabanmu: ${label(picked)}.`}</Tag>{' '}
              {!right && <Tag tone="key">{`Kunci: ${label(s.answer)}.`}</Tag>}
            </li>
          );
        })}
      </ul>
    );
  }

  const keys = question.type === 'single' ? [question.correctId] : question.correctIds;
  const picked = Array.isArray(answer) ? answer : typeof answer === 'string' ? [answer] : [];
  return (
    <ul className="space-y-1">
      {order(question.options).map((option, i) => {
        const isKey = keys.includes(option.id);
        const isPicked = picked.includes(option.id);
        return (
          <li key={option.id} className={`flex gap-2 rounded-md px-2 py-1 ${isKey ? 'bg-good-wash' : isPicked ? 'bg-rose-wash' : ''}`}>
            <span className="font-bold">{LETTERS[i]}.</span>
            <span>
              <Markdown inline>{option.text}</Markdown>{' '}
              {isKey && <Tag tone="key">{isPicked ? 'Benar, ini pilihanmu.' : 'Kunci jawaban.'}</Tag>}
              {!isKey && isPicked && <Tag tone="wrong">Pilihanmu.</Tag>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function ResultView({ exam, attempt }: { exam: Exam; attempt: Attempt }) {
  const score = scoreExam(exam, attempt.answers);
  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <Logo />
      <section className="relative mt-6 flex overflow-hidden rounded-2xl border border-rose-line bg-white">
        <ScanLine />
        <div className="timing-marks w-3 shrink-0" aria-hidden="true" />
        <div className="flex-1 p-5 sm:p-7">
          <h1 className="text-2xl">{exam.title}</h1>
          <p className="text-soft">
            {attempt.participant.name}, {attempt.participant.number}
          </p>
          <p className="mt-5 animate-score font-display text-6xl font-extrabold">
            {score.earned.toLocaleString('id-ID')}
            <span className="text-2xl text-soft"> dari {score.total.toLocaleString('id-ID')} poin</span>
          </p>
          {exam.sections.length > 1 && (
            <dl className="mt-5 max-w-md">
              {exam.sections.map((section) => {
                const part = scoreExam(exam, attempt.answers, section.questions);
                return (
                  <div key={section.id} className="flex justify-between border-t border-line py-2">
                    <dt>{section.title}</dt>
                    <dd className="font-semibold tabular-nums">
                      {part.earned.toLocaleString('id-ID')} dari {part.total}
                    </dd>
                  </div>
                );
              })}
            </dl>
          )}
          <p className="mt-4 text-sm text-soft">Ini skor mentah latihan, bukan prediksi skor resmi TKA atau SNBT.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <ButtonLink href="/" tone="ink">Kembali ke halaman utama</ButtonLink>
            <ButtonLink href={`/pengawas/${attempt.sessionId}`}>Lihat di papan pengawas</ButtonLink>
          </div>
        </div>
      </section>

      {exam.showReview && (
        <section className="mt-8">
          <h2 className="text-xl">Pembahasan</h2>
          <ol className="mt-3 space-y-3">
            {allQuestions(exam).map((question, i) => (
              <li key={question.id} className="rounded-xl border border-line bg-white p-4 leading-relaxed">
                <div className="mb-2 flex justify-between gap-4 font-semibold">
                  <h3>Soal {i + 1}</h3>
                  <span className="tabular-nums">
                    {scoreQuestion(question, attempt.answers[question.id], exam.partialCredit).toLocaleString('id-ID')} dari {question.points}
                  </span>
                </div>
                <Markdown>{question.prompt}</Markdown>
                <div className="mt-3">
                  <Review question={question} answer={attempt.answers[question.id]} seed={exam.shuffleOptions ? attempt.seed : null} />
                </div>
                {question.explanation && (
                  <div className="mt-3 border-t border-line pt-3 text-soft">
                    <Markdown>{question.explanation}</Markdown>
                  </div>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}
