"use client";

import { useCallback, useState, type ReactNode } from "react";
import Button from "@/components/ui/Button";
import { readApplicationWindows, readRevisions } from "@/lib/api/contribution-configurations";
import type { ApplicationState, DeadlineRule, Pricing } from "@/types/contribution-configurations";
import { frequencies, pricingLabels } from "./presentation";
import { ReadError, usePrivateRead } from "./PrivateRead";
import { BusinessReference, ReferencePage } from "./BusinessReferences";
import { TargetSummary } from "./TargetingFields";

export const applicationLabels: Record<ApplicationState, string> = {
  UNPUBLISHED: "Non publiée", SCHEDULED: "Programmée", APPLYING: "En application",
  CESSATION_SCHEDULED: "Cessation programmée", ENDED: "Terminée", INTERRUPTED: "Interrompue", CANCELLED: "Annulée",
};

export function PriceSummary({ value, digits, canReadCategories }: { value: Pricing | null; digits?: number; canReadCategories: boolean }) {
  if (!value) return <p>Tarification à définir.</p>;
  const amount = (minor: number) => digits === undefined ? minor + " unités mineures" :
    new Intl.NumberFormat("fr", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(minor / 10 ** digits);
  return <>
    <p>{pricingLabels[value.mode]} · {value.currencyCode ?? "Devise à définir"}
      {value.mode === "FIXED" && value.amountMinor !== null && " · " + amount(value.amountMinor)}</p>
    {value.mode === "BY_CATEGORY" && <ReferencePage key={value.rates.map(rate => rate.categoryId).join(":")} ids={value.rates.map(rate => rate.categoryId)}>{id =>
      <><BusinessReference kind="category" id={id} allowed={canReadCategories} /> · {amount(value.rates.find(rate => rate.categoryId === id)!.amountMinor)}</>}
    </ReferencePage>}
  </>;
}

export function deadlineLabel(rule: DeadlineRule | null) {
  if (!rule) return "À définir";
  if (rule.kind === "PERIOD_END") return "Dernier jour de la période effective";
  if (rule.kind === "DAYS_AFTER_EFFECTIVE_START") return rule.days + " jour(s) après le début effectif";
  return "Jour calendaire " + rule.day + (rule.monthInPeriod ? " du mois " + rule.monthInPeriod + " de la période" : "");
}

function HistoricalRevision({ initiallyOpen, title, children }: { initiallyOpen: boolean; title: string; children: ReactNode }) {
  const [open, setOpen] = useState(initiallyOpen);
  return <details open={open} onToggle={event => setOpen(event.currentTarget.open)} className="rounded-lg border border-ikbs-border p-3">
    <summary className="cursor-pointer font-medium">{title}</summary>
    {open && children}
  </details>;
}

function CursorButtons({ before, next, move }: { before?: number; next?: number | null; move: (value?: number) => void }) {
  return <div className="flex flex-wrap gap-2">
    {before !== undefined && <Button type="button" variant="outline" onClick={() => move()}>Première page</Button>}
    {next != null && <Button type="button" variant="outline" onClick={() => move(next)}>Page suivante</Button>}
  </div>;
}

export default function PublicationHistory({ org, id, canReadCategories, canReadCommissions }: {
  org: string; id: string; canReadCategories: boolean; canReadCommissions: boolean;
}) {
  const [beforeRevision, setBeforeRevision] = useState<number>();
  const [beforeWindow, setBeforeWindow] = useState<number>();
  const loadRevisions = useCallback((signal: AbortSignal) => readRevisions(org, id, signal, beforeRevision), [org, id, beforeRevision]);
  const loadWindows = useCallback((signal: AbortSignal) => readApplicationWindows(org, id, signal, beforeWindow), [org, id, beforeWindow]);
  const revisions = usePrivateRead(loadRevisions);
  const windows = usePrivateRead(loadWindows);

  return <div className="grid min-w-0 gap-4 xl:grid-cols-2">
    <section aria-label="Historique des révisions" className="min-w-0 space-y-3 rounded-xl border border-ikbs-border bg-ikbs-card p-4">
      <h2 className="text-lg font-semibold">Historique des révisions</h2>
      {!!revisions.current?.data?.items.length && <p className="text-sm text-ikbs-muted">Les libellés affichés proviennent des catalogues actuels.</p>}
      {!revisions.current && <p role="status">Chargement des révisions…</p>}
      {revisions.current?.error && <ReadError message={revisions.current.error} retry={revisions.refresh} />}
      {revisions.current?.data?.items.length === 0 && <p>Aucune révision publiée.</p>}
      {revisions.current?.data?.items.map((revision, index) => <HistoricalRevision key={revision.id} initiallyOpen={index === 0 && !beforeRevision}
        title={"Révision " + revision.number + (index === 0 && !beforeRevision ? " · Dernière publication" : "")}>
        <div className="mt-2 space-y-1 text-sm">
          <p>Publication le {new Intl.DateTimeFormat("fr", { dateStyle: "medium", timeStyle: "short", timeZone: revision.timeZone }).format(new Date(revision.publishedAt))}</p>
          {revision.publicationMode === "HISTORICAL" && <p>Publication historique{revision.publicationReason && " · " + revision.publicationReason}</p>}
          <p>Effet civil le {revision.startDate} · {revision.timeZone}</p>
          <p>{frequencies[revision.frequency]} · {revision.required ? "Obligatoire" : "Facultative"}</p>
          <p>Échéance · {deadlineLabel(revision.paymentDeadlineRule)}</p>
          <PriceSummary value={revision.pricing} canReadCategories={canReadCategories} />
          <TargetSummary value={revision.targeting} canReadCategories={canReadCategories} canReadCommissions={canReadCommissions} />
        </div>
      </HistoricalRevision>)}
      <CursorButtons before={beforeRevision} next={revisions.current?.data?.nextBefore} move={setBeforeRevision} />
    </section>
    <section aria-label="Fenêtres d’application" className="min-w-0 space-y-3 rounded-xl border border-ikbs-border bg-ikbs-card p-4">
      <h2 className="text-lg font-semibold">Fenêtres d’application</h2>
      {!windows.current && <p role="status">Chargement des fenêtres…</p>}
      {windows.current?.error && <ReadError message={windows.current.error} retry={windows.refresh} />}
      {windows.current?.data?.items.length === 0 && <p>Aucune fenêtre d’application.</p>}
      {windows.current?.data?.items.map(window => <article key={window.id} className="rounded-lg border border-ikbs-border p-3 text-sm">
        <h3 className="font-medium">Révision {window.sequence} · {applicationLabels[window.applicationState]}</h3>
        <p>{window.startDate} → {window.endDateExclusive ? window.endDateExclusive + " (exclue)" : "Sans fin définie"}</p>
        <p>{window.timeZone}{window.cancelled ? " · Fenêtre annulée" : window.ceased ? " · Borne de cessation enregistrée" : ""}</p>
      </article>)}
      <CursorButtons before={beforeWindow} next={windows.current?.data?.nextBefore} move={setBeforeWindow} />
    </section>
  </div>;
}
