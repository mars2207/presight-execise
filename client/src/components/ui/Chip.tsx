interface ChipProps {
  label: string;
  onRemove: () => void;
}

export function Chip({ label, onRemove }: ChipProps) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 py-1 pl-3 pr-1.5 text-xs font-medium text-indigo-800">
      {label}
      <button
        type="button"
        onClick={onRemove}
        className="rounded-full p-0.5 leading-none hover:bg-indigo-200"
        aria-label={`Remove ${label} filter`}
      >
        ✕
      </button>
    </span>
  );
}
