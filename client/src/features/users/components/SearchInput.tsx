import { useEffect, useRef, useState } from "react";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  debounceMs?: number;
}

/**
 * Keeps the input snappy (local state updates every keystroke) while only
 * committing to the URL/query 300ms after typing pauses. `lastCommitted`
 * distinguishes "the URL changed because we just committed" from a genuine
 * external change (back/forward navigation, "clear all filters"), so we
 * don't clobber in-flight typing when the debounced value round-trips back
 * through `value`.
 */
export function SearchInput({ value, onChange, debounceMs = 300 }: SearchInputProps) {
  const [draft, setDraft] = useState(value);
  const lastCommitted = useRef(value);
  const debounced = useDebouncedValue(draft, debounceMs);

  useEffect(() => {
    if (value !== lastCommitted.current) {
      setDraft(value);
      lastCommitted.current = value;
    }
  }, [value]);

  useEffect(() => {
    if (debounced !== lastCommitted.current) {
      lastCommitted.current = debounced;
      onChange(debounced);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  return (
    <div className="relative flex-1">
      <label htmlFor="user-search" className="sr-only">
        Search by first or last name
      </label>
      <input
        id="user-search"
        type="search"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="Search by name…"
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
      />
    </div>
  );
}
