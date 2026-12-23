import { catchUp, startAttempt } from '@/lib/attempt';
import { allQuestions } from '@/lib/exam';
import { createRandom, hashString } from '@/lib/random';
import type { Answer, Attempt, ExamSession, Participant, Question } from '@/lib/types';
import { VISITOR } from './seed';

function simulateAnswer(question: Question, skill: number, random: () => number): Answer {
  const right = random() < skill;
  const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)];
  switch (question.type) {
    case 'single':
      return right ? question.correctId : pick(question.options).id;
    case 'multi':
      return right ? question.correctIds : [question.correctIds[0], pick(question.options).id].filter((id, i, all) => all.indexOf(id) === i);
    case 'judgment':
      return Object.fromEntries(question.statements.map((s) => [s.id, random() < skill ? s.answer : !s.answer]));
    case 'short':
      return right ? question.accepted[0] : '42';
  }
}

/** Keadaan satu peserta simulasi pada waktu `now`. Fungsi murni: waktu sama, hasil sama. */
function simulateOne(session: ExamSession, participant: Participant, index: number, now: number): Attempt | undefined {
  const { exam } = session;
  const random = createRandom(hashString(participant.number));
  const since = session.simulatedSince ?? now;
  if (index === 17) return undefined; // Satu peserta tidak hadir.

  const startedAt = since + random() * 60_000;
  if (now < startedAt) return undefined;

  const skill = 0.45 + random() * 0.5;
  const pace = 38_000 + random() * 50_000;
  const attempt = startAttempt(session, participant, startedAt, hashString(participant.number));

  let clock = startedAt;
  for (const question of allQuestions(exam)) {
    attempt.currentQuestionId = question.id;
    clock += pace * (0.5 + random());
    const answer = simulateAnswer(question, skill, random);
    const doubtful = random() < 0.14;
    if (clock > now) {
      clock = Infinity;
      break;
    }
    attempt.answers[question.id] = answer;
    if (doubtful) attempt.flagged.push(question.id);
  }
  const doneAt = clock + 20_000;
  if (now >= doneAt) attempt.finishedAt = doneAt;

  const elapsed = now - startedAt;
  // Tiga peserta sesekali membuka aplikasi lain, dua lainnya koneksinya putus-nyambung.
  if (index % 9 === 4) {
    const cycle = 95_000 + index * 1_000;
    attempt.leaves = Math.floor((elapsed + 30_000) / cycle);
    attempt.away = attempt.finishedAt === null && (elapsed + 30_000) % cycle < 14_000 && attempt.leaves > 0;
  }
  const drops = index === 7 || index === 20;
  attempt.lastSeenAt = drops && elapsed % 80_000 > 45_000 ? now - (elapsed % 80_000) + 20_000 : now;
  return catchUp(attempt, exam, now);
}

export function simulateAttempts(session: ExamSession, now: number): Attempt[] {
  if (session.simulatedSince === undefined) return [];
  return session.roster
    .filter((p) => p.number !== VISITOR.number)
    .flatMap((participant, index) => simulateOne(session, participant, index, now) ?? []);
}
