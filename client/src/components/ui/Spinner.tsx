interface SpinnerProps {
  /** `small` is used inline next to text; `medium` is the standalone default. */
  size?: "small" | "medium";
}

export function Spinner({ size = "medium" }: SpinnerProps) {
  return (
    <svg
      className={size === "small" ? "spinner spinner--small" : "spinner"}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle className="spinner__track" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="spinner__head" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}
