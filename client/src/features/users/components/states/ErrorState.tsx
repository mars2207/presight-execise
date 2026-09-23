import { Button } from "@/components/ui/Button";

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex h-64 flex-col items-center justify-center gap-3 p-6 text-center" role="alert">
      <p className="text-base font-medium text-rose-700">Something went wrong</p>
      <p className="max-w-sm text-sm text-slate-500">{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
