import { Button } from "./button";

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex h-64 flex-col items-center justify-center gap-4 text-center text-gray-500">
      <p>{message}</p>
      <Button variant="outline" onClick={onRetry}>Tentar novamente</Button>
    </div>
  );
}
