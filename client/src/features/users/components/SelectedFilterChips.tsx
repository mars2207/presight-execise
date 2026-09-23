import { Chip } from "@/components/ui/Chip";

interface SelectedFilterChipsProps {
  nationalities: string[];
  hobbies: string[];
  onRemoveNationality: (value: string) => void;
  onRemoveHobby: (value: string) => void;
  onClearAll: () => void;
}

export function SelectedFilterChips({
  nationalities,
  hobbies,
  onRemoveNationality,
  onRemoveHobby,
  onClearAll,
}: SelectedFilterChipsProps) {
  if (nationalities.length === 0 && hobbies.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
      {nationalities.map((value) => (
        <Chip key={`nationality-${value}`} label={value} onRemove={() => onRemoveNationality(value)} />
      ))}
      {hobbies.map((value) => (
        <Chip key={`hobby-${value}`} label={value} onRemove={() => onRemoveHobby(value)} />
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="text-xs font-medium text-slate-500 underline decoration-dotted hover:text-slate-700"
      >
        Clear all
      </button>
    </div>
  );
}
