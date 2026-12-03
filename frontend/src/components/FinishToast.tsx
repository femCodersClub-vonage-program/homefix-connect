// E4-01: el texto lo decide useFinishToast según el estado real.
export function FinishToast({ message }: { message: string | null }) {
  if (!message) {
    return null;
  }

  return (
    <p className="toast" role="status" aria-live="polite">
      {message}
    </p>
  );
}
