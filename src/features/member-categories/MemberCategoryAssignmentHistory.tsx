"use client";

import { useCallback, useState } from "react";
import Button from "@/components/ui/Button";
import { listCategoryEvents, listCategoryPeriods } from "@/lib/api/member-categories";
import type { CategoryEvent, CategoryPeriod, CurrentCategory } from "@/types/member-categories";
import CategoryHistory from "./CategoryHistory";

const eventLabel = {
  ASSIGNED: "Affectation initiale", REPLACED: "Remplacement",
  REMOVED: "Retrait", MEMBER_ARCHIVED: "Clôture lors de l’archivage du membre",
};
const itemId = (item: { id: string }) => item.id;
const instant = (value: string) => value.replace("T", " ").replace(/(?:\.\d+)?Z$/, " UTC");

export default function MemberCategoryAssignmentHistory({ org, member, current, revision }: {
  org: string; member: string; current?: CurrentCategory; revision: number;
}) {
  const [tab, setTab] = useState<"periods" | "events">();
  const periods = useCallback((signal: AbortSignal, before?: number) => listCategoryPeriods(org, member, signal, before), [org, member]);
  const events = useCallback((signal: AbortSignal, before?: number) => listCategoryEvents(org, member, signal, before), [org, member]);
  const reference = (id: string) => current?.assignment?.categoryId === id
    ? current.assignment.categoryName + " · " + current.assignment.categoryCode : "Catégorie · " + id;

  function renderPeriod(item: CategoryPeriod) {
    return <>
      <p className="font-medium">{item.closedAt ? "Clôturée" : "Ouverte"} · {reference(item.categoryId)}</p>
      {item.civilPeriod ? <p>Du {item.civilPeriod.validFrom}{item.civilPeriod.validToExclusive
        ? " au " + item.civilPeriod.validToExclusive + " (fin exclue)" : " · Sans date de fin"}</p>
        : <p>Début enregistré le {item.startedDate} · Sans période civile projetée</p>}
      <p className="text-sm text-ikbs-muted">Séquence {item.sequence} · Enregistrée le {instant(item.recordedAt)}
        {item.closedAt && " · Clôturée le " + instant(item.closedAt)}</p>
    </>;
  }
  function renderEvent(item: CategoryEvent) {
    return <>
      <p className="font-medium">{eventLabel[item.action]} · {item.effectiveDate}</p>
      {item.previousCategoryId && <p>Avant · {reference(item.previousCategoryId)}</p>}
      {item.newCategoryId && <p>Après · {reference(item.newCategoryId)}</p>}
      <p className="text-sm text-ikbs-muted">Séquence {item.sequence} · {instant(item.occurredAt)} · {item.timeZone}</p>
    </>;
  }
  return <div className="space-y-3 border-t border-ikbs-border pt-4">
    <h3 className="font-semibold">Historique des affectations</h3>
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" aria-pressed={tab === "periods"} onClick={() => setTab(tab === "periods" ? undefined : "periods")}>Périodes</Button>
      <Button variant="outline" aria-pressed={tab === "events"} onClick={() => setTab(tab === "events" ? undefined : "events")}>Événements</Button>
    </div>
    {tab === "periods" && <CategoryHistory key={"periods:" + revision} load={periods} rowKey={itemId} render={renderPeriod} empty="Aucune période enregistrée." />}
    {tab === "events" && <CategoryHistory key={"events:" + revision} load={events} rowKey={itemId} render={renderEvent} empty="Aucun événement enregistré." />}
  </div>;
}
