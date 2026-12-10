"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import { configurationError } from "./presentation";

export function usePrivateRead<T>(read: (signal: AbortSignal) => Promise<T>, revision = 0) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ read: typeof read; attempt: number; revision: number; data?: T; error?: string }>();
  useEffect(() => {
    const request = new AbortController();
    void read(request.signal).then(
      data => { if (!request.signal.aborted) setResult({ read, attempt, revision, data }); },
      error => { if (!request.signal.aborted) setResult({ read, attempt, revision, error: configurationError(error) }); },
    );
    return () => request.abort();
  }, [read, attempt, revision]);
  return { current: result?.read === read && result.attempt === attempt && result.revision === revision ? result : undefined,
    refresh: () => setAttempt(value => value + 1) };
}

export function ReadError({ message, retry }: { message: string; retry: () => void }) {
  return <div className="space-y-2"><p role="alert">{message}</p>
    <Button type="button" variant="outline" onClick={retry}>Relancer la lecture</Button></div>;
}
