import { Markdown } from '@/components/Markdown';
import { LETTERS, QUESTION_TYPES } from '@/lib/exam';
import { shuffle } from '@/lib/random';
import type { Answer, JudgmentQuestion, MultiQuestion, Question, SingleQuestion } from '@/lib/types';

interface InputProps<Q extends Question> {
  question: Q;
  answer: Answer | undefined;
  onAnswer: (answer: Answer) => void;
  /** `null` berarti urutan pilihan tidak diacak. */
  seed: number | null;
}

const ordered = <T,>(items: T[], seed: number | null, key: string) => (seed === null ? items : shuffle(items, seed, key));

function ChoiceInput({ question, answer, onAnswer, seed }: InputProps<SingleQuestion | MultiQuestion>) {
  const multi = question.type === 'multi';
  const selected = Array.isArray(answer) ? answer : typeof answer === 'string' ? [answer] : [];

  function toggle(id: string) {
    if (!multi) onAnswer(id);
    else onAnswer(selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id]);
  }

  return (
    <div className="space-y-2">
      {ordered(question.options, seed, question.id).map((option, index) => {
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
            <span
              aria-hidden="true"
              className={`grid size-[1.75em] shrink-0 place-items-center border-2 text-[0.9em] font-bold ${multi ? 'rounded-md' : 'rounded-full'} ${
                checked ? 'border-ink bg-ink text-white' : 'border-rose-line text-rose-deep'
              }`}
            >
              {LETTERS[index]}
            </span>
            <span className="min-w-0 pt-[0.1em]">
              <Markdown inline>{option.text}</Markdown>
            </span>
          </label>
        );
      })}
    </div>
  );
}

function JudgmentInput({ question, answer, onAnswer, seed }: InputProps<JudgmentQuestion>) {
  const judged = typeof answer === 'object' && !Array.isArray(answer) ? answer : {};
  return (
    <ul className="divide-y divide-line rounded-lg border border-line bg-white">
      {ordered(question.statements, seed, question.id).map((statement) => (
        <li key={statement.id} className="@container">
          <fieldset className="flex flex-col gap-2 p-3 @md:flex-row @md:items-center @md:justify-between @md:gap-4">
            <legend className="sr-only">Pernyataan</legend>
            <div className="min-w-0">
              <Markdown inline>{statement.text}</Markdown>
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-2 @md:w-56">
              {question.labels.map((label, index) => {
                const value = index === 0;
                const checked = judged[statement.id] === value;
                return (
                  <label
                    key={label}
                    className={`grid min-h-11 place-items-center rounded-lg border-2 px-2 text-center text-[0.92em] leading-tight font-semibold has-focus-visible:outline-3 has-focus-visible:outline-active ${
                      checked ? 'border-ink bg-ink text-white' : 'border-rose-line text-rose-deep hover:bg-rose-wash'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${question.id}-${statement.id}`}
                      checked={checked}
                      onChange={() => onAnswer({ ...judged, [statement.id]: value })}
                      className="sr-only"
                    />
                    {label}
                  </label>
                );
              })}
            </div>
          </fieldset>
        </li>
      ))}
    </ul>
  );
}

export function QuestionView({ question, answer, onAnswer, seed }: InputProps<Question>) {
  return (
    <div className="space-y-4 leading-relaxed">
      <Markdown>{question.prompt}</Markdown>
      {question.image && (
        // Gambar berasal dari data URL, jadi next/image tidak berguna di sini.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={question.image} alt={question.imageAlt ?? 'Gambar soal'} className="max-h-80 max-w-full rounded-lg border border-line" />
      )}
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
