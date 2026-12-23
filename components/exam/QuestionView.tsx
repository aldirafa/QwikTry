import { Figure } from '@/components/Figure';
import { Markdown } from '@/components/Markdown';
import { QUESTION_TYPES } from '@/lib/exam';
import { shuffle } from '@/lib/random';
import type { Answer, PaperQuestion } from '@/lib/types';

type OfType<T extends PaperQuestion['type']> = Extract<PaperQuestion, { type: T }>;

interface InputProps<Q extends PaperQuestion> {
  question: Q;
  answer: Answer | undefined;
  onAnswer: (answer: Answer) => void;
  /** `null` berarti urutan pilihan tidak diacak. */
  seed: number | null;
}

const ordered = <T,>(items: T[], seed: number | null, key: string) => (seed === null ? items : shuffle(items, seed, key));

/** Bulatan untuk satu jawaban, kotak untuk banyak jawaban. Tanpa huruf, sama seperti aplikasi TKA. */
function Mark({ checked, square = false }: { checked: boolean; square?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-[1.6em] shrink-0 place-items-center border-2 transition-colors ${square ? 'rounded-md' : 'rounded-full'} ${
        checked ? 'animate-fill border-ink bg-ink text-white' : 'border-rose-line bg-white'
      }`}
    >
      {checked && (
        <svg viewBox="0 0 16 16" className="size-[1em]" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 8.5l3.2 3.2L13 4.8" pathLength={1} strokeDasharray={1} className="animate-tick" />
        </svg>
      )}
    </span>
  );
}

function ChoiceInput({ question, answer, onAnswer, seed }: InputProps<OfType<'single' | 'multi'>>) {
  const multi = question.type === 'multi';
  const selected = Array.isArray(answer) ? answer : typeof answer === 'string' ? [answer] : [];

  function toggle(id: string) {
    if (!multi) onAnswer(id);
    else onAnswer(selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id]);
  }

  return (
    <div className="space-y-2">
      {ordered(question.options, seed, question.id).map((option) => {
        const checked = selected.includes(option.id);
        return (
          <label
            key={option.id}
            className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 has-focus-visible:outline-3 has-focus-visible:outline-active ${
              checked ? 'border-ink bg-canvas' : 'border-line bg-white hover:border-ink/40'
            }`}
          >
            <input
              type={multi ? 'checkbox' : 'radio'}
              name={question.id}
              checked={checked}
              onChange={() => toggle(option.id)}
              className="sr-only"
            />
            <Mark checked={checked} square={multi} />
            <span className="min-w-0 pt-[0.1em]">
              <Markdown inline>{option.text}</Markdown>
            </span>
          </label>
        );
      })}
    </div>
  );
}

function JudgmentInput({ question, answer, onAnswer, seed }: InputProps<OfType<'judgment'>>) {
  const judged = typeof answer === 'object' && !Array.isArray(answer) ? answer : {};
  // Tabel tiga kolom di layar lebar, tombol besar di bawah tiap pernyataan di layar sempit.
  return (
    <div className="@container">
      <div className="overflow-hidden rounded-lg border border-line bg-white">
        <div aria-hidden="true" className="hidden grid-cols-[1fr_12rem] border-b-2 border-ink font-semibold @md:grid">
          <span className="px-3 py-2">Pernyataan</span>
          <span className="grid grid-cols-2 items-center text-center leading-tight">
            {question.labels.map((label) => <span key={label}>{label}</span>)}
          </span>
        </div>
        <ul className="divide-y divide-line">
          {ordered(question.statements, seed, question.id).map((statement) => (
            <li key={statement.id}>
              <fieldset className="grid gap-2 p-3 @md:grid-cols-[1fr_12rem] @md:items-stretch @md:gap-0 @md:p-0">
                <legend className="sr-only">Pernyataan</legend>
                <div className="min-w-0 @md:px-3 @md:py-2.5">
                  <Markdown inline>{statement.text}</Markdown>
                </div>
                <div className="grid grid-cols-2 gap-2 @md:gap-0">
                  {question.labels.map((label, index) => {
                    const value = index === 0;
                    const checked = judged[statement.id] === value;
                    return (
                      <label
                        key={label}
                        className={`flex min-h-11 items-center justify-center gap-2 rounded-lg border-2 px-2 text-[0.92em] leading-tight font-semibold has-focus-visible:outline-3 has-focus-visible:-outline-offset-2 has-focus-visible:outline-active @md:rounded-none @md:border-0 @md:border-l @md:border-line @md:hover:bg-canvas ${
                          checked ? 'border-ink bg-canvas' : 'border-rose-line'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`${question.id}-${statement.id}`}
                          checked={checked}
                          onChange={() => onAnswer({ ...judged, [statement.id]: value })}
                          className="sr-only"
                        />
                        <Mark checked={checked} />
                        <span className="@md:sr-only">{label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function QuestionView({ question, answer, onAnswer, seed }: InputProps<PaperQuestion>) {
  return (
    <div className="space-y-4 leading-relaxed">
      <Markdown>{question.prompt}</Markdown>
      {question.image && <Figure src={question.image} alt={question.imageAlt} />}
      <p className="text-[0.92em] text-soft">{QUESTION_TYPES[question.type].instruction}</p>
      {(question.type === 'single' || question.type === 'multi') && (
        <ChoiceInput question={question} answer={answer} onAnswer={onAnswer} seed={seed} />
      )}
      {question.type === 'judgment' && <JudgmentInput question={question} answer={answer} onAnswer={onAnswer} seed={seed} />}
      {question.type === 'short' && (
        <input
          aria-label="Jawaban"
          value={typeof answer === 'string' ? answer : ''}
          onChange={(event) => onAnswer(event.target.value)}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="Ketik jawabanmu"
          className="w-full max-w-sm rounded-lg border-2 border-rose-line bg-white px-3 py-2.5 text-[1.1em] font-semibold placeholder:font-normal"
        />
      )}
    </div>
  );
}
