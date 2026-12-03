"use client";

import { useCallback, useState } from "react";
import Button from "@/components/ui/Button";
import { listContributionTypes } from "@/lib/api/contribution-types";
import { listMemberCategories } from "@/lib/api/member-categories";
import { fieldClass } from "./presentation";
import { ReadError, usePrivateRead } from "./PrivateRead";

export interface Reference { id: string; name: string; code: string; status: "ACTIVE" | "ARCHIVED" }
export const referenceLabel = (reference: Reference) => reference.code + " · " + reference.name +
  (reference.status === "ARCHIVED" ? " (archivé)" : "");

export default function ReferencePicker({ org, kind, activeOnly, onSelect, unavailable }: {
  org: string; kind: "type" | "category"; activeOnly: boolean;
  onSelect: (reference: Reference) => void; unavailable?: Set<string>;
}) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState({ page: 1, search: "" });
  const read = useCallback((signal: AbortSignal) => {
    const options = { ...query, limit: 10, status: activeOnly ? "ACTIVE" as const : "" as const };
    return kind === "type" ? listContributionTypes(org, options, signal) : listMemberCategories(org, options, signal);
  }, [org, kind, activeOnly, query]);
  const { current, refresh } = usePrivateRead(read);
  return <div className="space-y-2 rounded-lg border border-ikbs-border p-3">
    <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
      event.preventDefault();
      setQuery({ search: input.trim(), page: 1 });
    }}>
      <label className="grid min-w-0 flex-1 gap-1 text-sm">
        {kind === "type" ? "Rechercher un type" : "Rechercher une catégorie"}
        <input className={fieldClass} type="search" maxLength={100} value={input} onChange={event => setInput(event.target.value)} />
      </label>
      <Button type="submit" variant="outline">Rechercher</Button>
    </form>
    {!current && <p role="status">Chargement du catalogue…</p>}
    {current?.error && <ReadError message={current.error} retry={refresh} />}
    {current?.data && <>
      {current.data.items.length ? <ul className="grid gap-1">
        {current.data.items.map(reference => <li key={reference.id}>
          <Button type="button" variant="outline" disabled={unavailable?.has(reference.id)} className="max-w-full break-all text-left"
            onClick={() => onSelect(reference)}>{referenceLabel(reference)}</Button>
        </li>)}
      </ul> : <p>Aucun résultat.</p>}
      {current.data.totalPages > 1 && <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" disabled={query.page === 1}
          onClick={() => setQuery(value => ({ ...value, page: value.page - 1 }))}>Précédent</Button>
        <span>Page {query.page} sur {current.data.totalPages}</span>
        <Button type="button" variant="outline" disabled={query.page >= current.data.totalPages}
          onClick={() => setQuery(value => ({ ...value, page: value.page + 1 }))}>Suivant</Button>
      </div>}
    </>}
  </div>;
}
