"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { ApiError } from "@/lib/api/client";
import { getCommission } from "@/lib/api/commissions";
import { getContributionType } from "@/lib/api/contribution-types";
import { getMemberCategory } from "@/lib/api/member-categories";
import { listMembers } from "@/lib/api/members";
import { usePrivateRead } from "./PrivateRead";
import { referenceLabel, type Reference, type ReferenceKind } from "./reference-label";
import Button from "@/components/ui/Button";

type Result = { reference: Reference } | { message: string };
type ReadTask = () => void;

function createResolver(org: string) {
  let controller = new AbortController();
  let active = 0;
  let directory: ReturnType<typeof listMembers> | undefined;
  const cache = new Map<string, Promise<Result>>();
  const queue: ReadTask[] = [];
  const key = (kind: ReferenceKind, id: string) => kind + ":" + id;

  function resume() {
    while (active < 4 && queue.length) queue.shift()?.();
  }

  return {
    remember(kind: ReferenceKind, reference: Reference) {
      cache.set(key(kind, reference.id), Promise.resolve({ reference }));
    },
    read(kind: ReferenceKind, id: string) {
      const previous = cache.get(key(kind, id));
      if (previous) return previous;
      const signal = controller.signal;
      const pending = new Promise<Result>(resolve => {
        queue.push(() => {
          if (signal.aborted) { resolve({ message: "Lecture interrompue" }); return; }
          active++;
          void (async () => {
            if (kind === "category") return { reference: await getMemberCategory(org, id, signal) };
            if (kind === "commission") return { reference: await getCommission(org, id, signal) };
            if (kind === "type") return { reference: await getContributionType(org, id, signal) };
            // The detail endpoint can return personal data. The directory returns the business label only.
            const page = await (directory ??= listMembers(org, 1, 20, "", signal));
            const member = page.items.find(item => item.id === id);
            return member ? { reference: { id, code: member.code, name: member.firstName + " " + member.lastName, status: member.status } } :
              { message: page.total <= page.items.length ? "Fiche non visible dans l’annuaire" : "Libellé non disponible dans la page d’annuaire consultée" };
          })().then(resolve, error => resolve({ message: error instanceof ApiError && error.status === 403 ?
            "Informations non accessibles" : error instanceof ApiError && error.status === 404 ?
              "Référence indisponible" : "Lecture de la référence indisponible" })).finally(() => {
            active--;
            resume();
          });
        });
        resume();
      });
      cache.set(key(kind, id), pending);
      return pending;
    },
    dispose() {
      controller.abort();
      controller = new AbortController();
      directory = undefined;
      cache.clear();
      resume();
    },
  };
}

const ReferenceContext = createContext<ReturnType<typeof createResolver> | null>(null);
export function BusinessReferences({ org, children }: { org: string; children: ReactNode }) {
  const [resolver] = useState(() => createResolver(org));
  useEffect(() => () => resolver.dispose(), [resolver]);
  return <ReferenceContext.Provider value={resolver}>{children}</ReferenceContext.Provider>;
}

export function useBusinessReferences() {
  const resolver = useContext(ReferenceContext);
  if (!resolver) throw new Error("Missing scoped business reference resolver");
  return resolver;
}

const nouns: Record<ReferenceKind, string> = { type: "Type", category: "Catégorie", commission: "Commission", member: "Fiche membre" };

export function BusinessReference({ kind, id, allowed, lazy = false }: {
  kind: ReferenceKind; id: string; allowed: boolean; lazy?: boolean;
}) {
  const resolver = useBusinessReferences();
  const [requested, setRequested] = useState(false);
  const shouldRead = allowed && (!lazy || requested);
  const read = useCallback(() => shouldRead ? resolver.read(kind, id) : Promise.resolve(undefined), [resolver, kind, id, shouldRead]);
  const { current } = usePrivateRead(read);
  const result = current?.data;
  if (result && "reference" in result) return <span>{referenceLabel(result.reference)}</span>;
  if (shouldRead && !current) return <span role="status">Lecture du libellé…</span>;
  return <span className="break-all">
    {nouns[kind]} · {!allowed ? "Informations non accessibles" : result && "message" in result ? result.message : "Libellé à consulter"}
    {" "}<span className="text-xs text-ikbs-muted">({id})</span>
    {allowed && lazy && !requested && <Button type="button" variant="outline" onClick={() => setRequested(true)}>Voir le libellé</Button>}
  </span>;
}

export function ReferencePage({ ids, children }: { ids: string[]; children: (id: string) => ReactNode }) {
  const [index, setIndex] = useState(0);
  const end = Math.min(ids.length, index + 20);
  return <>
    <ul className="list-disc break-all pl-5 text-sm">{ids.slice(index, end).map(id => <li key={id}>{children(id)}</li>)}</ul>
    {ids.length > 20 && <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" disabled={!index} onClick={() => setIndex(index - 20)}>Références précédentes</Button>
      <span>{index + 1}–{end} sur {ids.length}</span>
      <Button type="button" variant="outline" disabled={end === ids.length} onClick={() => setIndex(index + 20)}>Références suivantes</Button>
    </div>}
  </>;
}
