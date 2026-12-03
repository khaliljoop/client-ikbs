"use client";

import { useCallback } from "react";
import Link from "next/link";
import { listCategoryMembers } from "@/lib/api/member-categories";
import type { CategoryMemberReference } from "@/types/member-categories";
import CategoryHistory from "./CategoryHistory";

const rowKey = (item: CategoryMemberReference) => item.memberId;

export default function CategoryMembers({ org, id, membersHref }: { org: string; id: string; membersHref: string }) {
  const load = useCallback((signal: AbortSignal, before?: string) => listCategoryMembers(org, id, signal, before), [org, id]);
  return <section className="space-y-2 border-t border-ikbs-border pt-4">
    <h3 className="font-semibold">Affectations actuelles</h3>
    <p className="text-sm text-ikbs-muted">Les périodes clôturées sont consultables dans l’historique des fiches membres.</p>
    <CategoryHistory load={load} rowKey={rowKey} empty="Aucune affectation actuelle."
      render={item => <Link className="break-all text-ikbs-primary underline" href={membersHref + "/" + item.memberId}>
        Fiche membre · {item.memberId}
      </Link>} />
  </section>;
}
