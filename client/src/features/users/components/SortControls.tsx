import type { SortField, SortOrder } from "../api/types";

const SORT_OPTIONS: { value: SortField; label: string }[] = [
  { value: "first_name", label: "First name" },
  { value: "last_name", label: "Last name" },
  { value: "age", label: "Age" },
  { value: "nationality", label: "Nationality" },
];

interface SortControlsProps {
  sort: SortField;
  order: SortOrder;
  onSortChange: (sort: SortField) => void;
  onOrderChange: (order: SortOrder) => void;
}

export function SortControls({ sort, order, onSortChange, onOrderChange }: SortControlsProps) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="sort-field" className="sr-only">
        Sort by
      </label>
      <select
        id="sort-field"
        value={sort}
        onChange={(event) => onSortChange(event.target.value as SortField)}
        className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => onOrderChange(order === "asc" ? "desc" : "asc")}
        aria-label={`Currently sorting ${order === "asc" ? "ascending" : "descending"}. Click to reverse.`}
        className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-50"
      >
        {order === "asc" ? "↑ Asc" : "↓ Desc"}
      </button>
    </div>
  );
}
