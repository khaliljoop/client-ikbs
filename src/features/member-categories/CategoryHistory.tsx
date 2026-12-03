"use client";

import { useEffect, useState, type ReactNode } from "react";
import Button from "@/components/ui/Button";
import { categoryError } from "./presentation";
import type { CategoryHistoryPage } from "@/types/member-categories";

export default function CategoryHistory<T, Cursor extends string | number>({ load, render, rowKey, empty }: {
  load: (signal: AbortSignal, before?: Cursor) => Promise<CategoryHistoryPage<T, Cursor>>;
  render: (item: T) => ReactNode;
  rowKey: (item: T) => string;
  empty: string;
}) {
  const [request, setRequest] = useState<{ before?: Cursor; attempt: number }>({ attempt: 0 });
  const [result, setResult] = useState<{ attempt: number; items: T[]; next?: Cursor | null; error?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal, request.before).then(
      ({ items, nextBefore }) => {
        if (!controller.signal.aborted) setResult(previous => ({
          attempt: request.attempt,
          items: [...new Map([...(previous?.items ?? []), ...items].map(item => [rowKey(item), item])).values()],
          next: nextBefore,
        }));
      },
      error => {
        if (!controller.signal.aborted) setResult(previous => ({ attempt: request.attempt,
          items: previous?.items ?? [], error: categoryError(error) }));
      },
    );
    return () => controller.abort();
  }, [load, request, rowKey]);

  const loading = result?.attempt !== request.attempt;
  return <div className="space-y-3">
    {result?.items.length ? <ul className="divide-y divide-ikbs-border">
      {result.items.map(item => <li className="min-w-0 break-words py-2" key={rowKey(item)}>{render(item)}</li>)}
    </ul> : null}
    {loading ? <p role="status">Chargement…</p> : result?.error ? <>
      <p role="alert">{result.error}</p>
      <Button variant="outline" onClick={() => setRequest(value => ({ ...value, attempt: value.attempt + 1 }))}>Relancer la lecture</Button>
    </> : <>
      {!result?.items.length && <p className="text-ikbs-muted">{empty}</p>}
      {result?.next != null && <Button variant="outline" onClick={() => setRequest(value => ({
        before: result.next ?? undefined, attempt: value.attempt + 1,
      }))}>Charger la suite</Button>}
    </>}
  </div>;
}
