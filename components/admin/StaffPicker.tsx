import { ROLE_LABELS, type Person } from '@/lib/school';

interface PickerProps {
  label: string;
  hint: string;
  people: Person[];
  chosen: string[];
  onChange: (ids: string[]) => void;
}

export function StaffPicker({ label, hint, people, chosen, onChange }: PickerProps) {
  return (
    <fieldset>
      <legend className="font-semibold">{label}</legend>
      <p className="text-sm text-soft">{hint}</p>
      <div className="mt-1 max-h-48 overflow-y-auto rounded-lg border border-line">
        {people.map((person) => (
          <label key={person.id} className="flex min-h-11 items-center gap-3 px-3 hover:bg-canvas">
            <input
              type="checkbox"
              checked={chosen.includes(person.id)}
              onChange={(e) => onChange(e.target.checked ? [...chosen, person.id] : chosen.filter((id) => id !== person.id))}
              className="size-5 accent-ink"
            />
            <span className="min-w-0 flex-1 truncate">{person.name}</span>
            <span className="text-sm text-soft">{ROLE_LABELS[person.role]}</span>
          </label>
        ))}
        {people.length === 0 && <p className="p-3 text-soft">Belum ada akun lain.</p>}
      </div>
    </fieldset>
  );
}
