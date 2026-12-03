"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import { listMemberCategories } from "@/lib/api/member-categories";
import type { MemberCategory, MemberCategoryPage } from "@/types/member-categories";
import { categoryError } from "./presentation";

export default function CategoryPicker({ org, currentId, selected, onSelect, disabled }: {
  org: string; currentId?: string; selected?: MemberCategory; onSelect: (item: MemberCategory) => void; disabled: boolean;
}) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState({ page: 1, search: "" });
  const [result, setResult] = useState<{ query: typeof query; data?: MemberCategoryPage; error?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    void listMemberCategories(org, { ...query, limit: 10, status: "ACTIVE" }, controller.signal).then(
      data => { if (!controller.signal.aborted) setResult({ query, data }); },
      error => { if (!controller.signal.aborted) setResult({ query, error: categoryError(error) }); },
    );
    return () => controller.abort();
  }, [org, query]);
  const current = result?.query === query ? result : undefined;
  return <div className="space-y-3">
    <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
      event.preventDefault();
      setQuery({ page: 1, search: input.trim() });
    }}>
      <label className="grid min-w-0 flex-1 gap-1 text-sm">Rechercher une catégorie
        <input type="search" maxLength={100} className="min-w-0 rounded-lg border border-ikbs-border bg-background px-3 py-2"
          value={input} onChange={event => setInput(event.target.value)} disabled={disabled} />
      </label>
      <Button type="submit" variant="outline" disabled={disabled}>Rechercher</Button>
    </form>
    {!current && <p role="status">Chargement des catégories…</p>}
    {current?.error && <>
      <p role="alert">{current.error}</p>
      <Button variant="outline" onClick={() => setQuery(value => ({ ...value }))}>Relancer la lecture</Button>
    </>}
    {current?.data && <>
      <fieldset className="space-y-1" disabled={disabled}>
        <legend className="sr-only">Catégories actives</legend>
        {!current.data.items.length && <p>Aucune catégorie active disponible.</p>}
        {current.data.items.map(item => <label className="flex min-w-0 items-start gap-2 rounded border border-ikbs-border p-2" key={item.id}>
          <input type="radio" name="category" className="mt-1" checked={item.id === selected?.id}
            disabled={item.id === currentId} onChange={() => onSelect(item)} />
          <span className="min-w-0 break-words">{item.code} · {item.name}{item.id === currentId && " (actuelle)"}</span>
        </label>)}
      </fieldset>
      {current.data.totalPages > 1 && <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" disabled={disabled || query.page <= 1} onClick={() => setQuery(value => ({ ...value, page: value.page - 1 }))}>Précédent</Button>
        <span>Page {query.page} sur {current.data.totalPages}</span>
        <Button variant="outline" disabled={disabled || query.page >= current.data.totalPages}
          onClick={() => setQuery(value => ({ ...value, page: value.page + 1 }))}>Suivant</Button>
      </div>}
    </>}
  </div>;
}
