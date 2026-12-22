"use client";

import { ErrorState } from "@/components/ui/error-state";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <ErrorState message="Algo deu errado nesta página." onRetry={reset} />
    </main>
  );
}
