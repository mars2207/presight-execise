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
    <div className="selected-filters" aria-label="Active filters">
      {nationalities.map((value) => (
        <Chip key={`nationality-${value}`} label={value} onRemove={() => onRemoveNationality(value)} />
      ))}
      {hobbies.map((value) => (
        <Chip key={`hobby-${value}`} label={value} onRemove={() => onRemoveHobby(value)} />
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="selected-filters__clear"
      >
        Clear all
      </button>
    </div>
  );
}
