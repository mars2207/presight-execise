interface ChipProps {
  label: string;
  onRemove: () => void;
}

export function Chip({ label, onRemove }: ChipProps) {
  return (
    <span className="chip">
      <span className="chip__label">{label}</span>
      <button
        type="button"
        onClick={onRemove}
        className="chip__remove"
        aria-label={`Remove ${label} filter`}
      >
        ✕
      </button>
    </span>
  );
}
