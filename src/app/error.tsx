"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/error-state";
import { api } from "@/lib/client";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    api("/api/client-error", { method: "POST", body: { path: window.location.pathname, message: error.message.slice(0, 1000) } }).catch(() => {});
  }, [error]);

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <ErrorState message="Algo deu errado nesta página." onRetry={reset} />
    </main>
  );
}
