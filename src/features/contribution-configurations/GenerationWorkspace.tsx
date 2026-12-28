"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import DataTable from "@/components/ui/table/DataTable";
import { ApiError, apiClient } from "@/lib/api/client";
import type { CalendarOccurrence } from "@/types/contribution-configurations";
import { fieldClass } from "./presentation";

type Occurrence = CalendarOccurrence & { windowId: string; publicationMode: "NORMAL" | "HISTORICAL" | null };
type Summary = { evaluated: number; existing: number; potential: number; ineligible: number;
  indeterminate: number; totals: Record<string, number> };
type Inspection = { summary: Summary; anomalies: { memberId: string; reason: string }[]; canExecute: boolean };
type Preview = { id: string; state: "PREPARING" | "READY" | "FAILED"; reason?: string; summary: Summary };
type Run = { id: string; status: "QUEUED" | "RUNNING" | "PAUSED" | "FAILED" | "COMPLETED" | "COMPLETED_WITH_ANOMALIES";
  processed: number; reason?: string; counts: { candidates: number; created: number; existing: number } };

const runLabels: Record<Run["status"], string> = {
  QUEUED: "En attente", RUNNING: "En cours", PAUSED: "En pause", FAILED: "Échec",
  COMPLETED: "Terminée", COMPLETED_WITH_ANOMALIES: "Terminée avec anomalies",
};

async function observe<T>(url: string, pending: (value: T) => boolean, signal: AbortSignal, onRead?: (value: T) => void) {
  for (let i = 0; i < 100; i++) {
    signal.throwIfAborted();
    const result = await apiClient<T>(url, { signal });
    onRead?.(result);
    if (!pending(result)) return result;
    await new Promise(resolve => setTimeout(resolve, 350));
  }
  throw new Error("GENERATION_OBSERVATION_TIMEOUT");
}

function errorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === "GENERATION_INSPECTION_LIMIT") return "L’inspection est limitée à 25 candidats.";
    if (error.code === "PUBLISHED_OCCURRENCE_LIMIT") return "Réduisez la période de recherche pour afficher les occurrences.";
    if (error.status === 401) return "Reconnectez-vous pour poursuivre.";
    if (error.status === 403) return "Votre compte ne dispose pas de l’habilitation requise.";
    if (error.status === 404 || error.status === 503) return "L’inspection de génération est indisponible dans cet environnement.";
    if (error.status === 409) return "Les preuves ont changé ou sont incomplètes. Relancez l’inspection.";
    return "Fastify a refusé l’opération (" + (error.code ?? error.status) + ").";
  }
  return "Impossible de vérifier le résultat. Actualisez son état avant de poursuivre.";
}

function SummaryView({ summary }: { summary: Summary }) {
  return <dl className="grid gap-2 rounded-lg border border-ikbs-border p-3 text-sm sm:grid-cols-3">
    {[
      ["Évalués", summary.evaluated], ["Éligibles", summary.existing + summary.potential],
      ["Exclus", summary.ineligible], ["Obligations ou propositions existantes", summary.existing],
      ["Nouvelles entrées proposées", summary.potential], ["Indéterminés", summary.indeterminate],
    ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd className="font-semibold">{value}</dd></div>)}
    {Object.entries(summary.totals).map(([key, units]) => {
      const [currency, kind] = key.split("/");
      return <div key={key}><dt>{currency} · {kind === "OBLIGATION" ? "Obligations" : "Propositions"}</dt>
        <dd>{units.toLocaleString("fr")} unités mineures</dd></div>;
    })}
  </dl>;
}

function Selection({ base, configuration, occurrence, canInspect, canExecute }: {
  base: string; configuration: string; occurrence: Occurrence; canInspect: boolean; canExecute: boolean;
}) {
  const [inspection, setInspection] = useState<Inspection>();
  const [preview, setPreview] = useState<Preview>();
  const [run, setRun] = useState<Run>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmationStarted, setConfirmationStarted] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const scope = { configurationId: configuration, occurrenceKey: occurrence.occurrenceKey, occurrenceWindowId: occurrence.windowId, mode: "STANDARD",
    periodFrom: occurrence.nominalStartDate, periodToExclusive: occurrence.nominalEndDateExclusive };

  async function perform(job: (signal: AbortSignal) => Promise<void>) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    try { await job(controller.signal); }
    catch (failure) { if (!controller.signal.aborted) setError(errorMessage(failure)); }
    finally {
      active.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  async function inspect(signal: AbortSignal) {
    setInspection(undefined);
    setPreview(undefined);
    const result = await apiClient<Inspection>(base + "/inspection?" + new URLSearchParams(scope), { signal });
    if (!signal.aborted) setInspection(result);
  }
  async function prepare(signal: AbortSignal) {
    setPreview(undefined);
    const initial = await apiClient<Preview>(base + "/previews", { method: "POST", body: JSON.stringify(scope), signal });
    const result = await observe<Preview>(base + "/previews/" + encodeURIComponent(initial.id), p => p.state === "PREPARING", signal);
    if (!signal.aborted) setPreview(result);
  }
  async function generate(signal: AbortSignal) {
    if (!preview || preview.state !== "READY" || !inspection?.canExecute || !canExecute) return;
    setConfirmationStarted(true);
    const initial = await apiClient<Run>(base + "/runs", { method: "POST", body: JSON.stringify({ previewId: preview.id, confirm: true }),
      headers: { "Idempotency-Key": preview.id }, signal });
    if (!signal.aborted) setRun(initial);
    await observe<Run>(base + "/runs/" + encodeURIComponent(initial.id), r => r.status === "QUEUED" || r.status === "RUNNING", signal, setRun);
  }

  return <section className="space-y-3 rounded-lg border border-ikbs-border p-4" aria-label="Occurrence sélectionnée">
    <h3 className="font-semibold">{occurrence.occurrenceKey}</h3>
    <p>État de génération · {run ? runLabels[run.status] : inspection?.summary.existing ? "Présence d’entrées confirmée" : inspection ? "Aucune entrée trouvée" : "Non vérifié"}</p>
    {occurrence.publicationMode !== "NORMAL" ? <p>Cette occurrence ne relève pas du mode STANDARD.</p>
      : canInspect && !run && !confirmationStarted && <Button type="button" variant="outline" disabled={busy} onClick={() => void perform(inspect)}>Vérifier l’éligibilité</Button>}
    {!canInspect && <p>Votre compte ne peut pas consulter l’éligibilité de génération.</p>}
    {busy && <p role="status">Calcul ou suivi Fastify en cours…</p>}
    {error && <p role="alert">{error}</p>}
    {inspection && <>
      <p role="status">Inspection complète pour cette sélection.</p>
      <SummaryView summary={inspection.summary} />
      {inspection.summary.ineligible > 0 && <p className="text-sm text-ikbs-muted">Les motifs d’exclusion détaillés ne sont pas fournis par cette inspection.</p>}
      {inspection.anomalies.length > 0 && <ul className="list-disc pl-6">
        {inspection.anomalies.map(a => <li key={a.memberId}>{a.memberId} · {a.reason}</li>)}</ul>}
      {canExecute && inspection.canExecute && inspection.summary.potential > 0 && !preview && !run && !confirmationStarted &&
        <Button type="button" disabled={busy} onClick={() => void perform(prepare)}>Préparer la génération</Button>}
    </>}
    {preview && <div className="space-y-3">
      <h4 className="font-medium">Aperçu de génération</h4>
      <SummaryView summary={preview.summary} />
      {preview.state === "FAILED" && <p role="alert">Aperçu refusé · {preview.reason}</p>}
      {preview.state === "READY" && preview.summary.potential > 0 && !run && canExecute && inspection?.canExecute &&
        <Button type="button" disabled={busy} onClick={() => void perform(generate)}>
          {confirmationStarted ? "Vérifier ou rejouer la même confirmation" : "Confirmer la génération"}</Button>}
    </div>}
    {run && <div aria-live="polite">
      <p>{runLabels[run.status]} · {run.processed}/{run.counts.candidates} traités · {run.counts.created} créés · {run.counts.existing} existants</p>
      {run.reason && <p>{run.reason}</p>}
      {(run.status === "QUEUED" || run.status === "RUNNING") && <Button type="button" variant="outline" disabled={busy}
        onClick={() => void perform(async signal => { await observe<Run>(base + "/runs/" + encodeURIComponent(run.id),
          r => r.status === "QUEUED" || r.status === "RUNNING", signal, setRun); })}>Actualiser l’état</Button>}
    </div>}
  </section>;
}

export default function GenerationWorkspace({ org, configuration, startDate, year, canInspect, canExecute }: {
  org: string; configuration: string; startDate: string | null; year?: number; canInspect: boolean; canExecute: boolean;
}) {
  const [items, setItems] = useState<Occurrence[]>();
  const [selected, setSelected] = useState<Occurrence>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const organization = "/organizations/" + encodeURIComponent(org);
  const firstDay = year ? String(year) + "-01-01" : undefined;
  const lastDay = year ? String(year) + "-12-31" : undefined;
  const initial = startDate && (!firstDay || startDate.startsWith(String(year) + "-")) ? startDate : firstDay ?? "";


  return <section className="space-y-4 rounded-xl border border-ikbs-border bg-ikbs-card p-4">
    <h2 className="text-lg font-semibold">Génération des cotisations</h2>
    <form className="flex flex-wrap items-end gap-3" onSubmit={async event => {
      event.preventDefault();
      if (request.current) return;
      const fields = new FormData(event.currentTarget);
      const query = new URLSearchParams({ from: String(fields.get("from")), to: String(fields.get("to")) });
      const controller = new AbortController();
      request.current = controller;
      setLoading(true); setSelected(undefined); setItems(undefined); setError("");
      try {
        const data = await apiClient<{ items: Occurrence[] }>(organization + "/contribution-configurations/" +
          encodeURIComponent(configuration) + "/published-occurrences?" + query, { signal: controller.signal });
        if (!controller.signal.aborted) setItems(data.items);
      } catch (failure) {
        if (!controller.signal.aborted) setError(errorMessage(failure));
      } finally {
        request.current = null;
        if (!controller.signal.aborted) setLoading(false);
      }
    }}>
      <label className="grid gap-1">Début de recherche<input className={fieldClass} type="date" name="from" min={firstDay} max={lastDay} required defaultValue={initial} /></label>
      <label className="grid gap-1">Fin de recherche<input className={fieldClass} type="date" name="to" min={firstDay} max={lastDay} required defaultValue={initial} /></label>
      <Button type="submit" variant="outline" disabled={loading}>Afficher les occurrences publiées</Button>
    </form>
    {loading && <p role="status">Chargement des occurrences…</p>}
    {error && <p role="alert">{error}</p>}
    {items && <DataTable<Occurrence> data={items} rowKey={r => r.windowId + ":" + r.occurrenceKey} emptyMessage="Aucune occurrence publiée."
      columns={[
        { key: "occurrenceKey", label: "Occurrence" },
        { key: "nominalStartDate", label: "Période nominale (fin exclue)", render: (_, r) => r.nominalStartDate + " → " + r.nominalEndDateExclusive },
        { key: "effectiveStartDate", label: "Période effective (fin exclue)", render: (_, r) => r.effectiveStartDate + " → " + r.effectiveEndDateExclusive },
        { key: "dueDate", label: "Échéance" },
        { key: "windowId", label: "Sélection", render: (_, r) => items.filter(item => item.occurrenceKey === r.occurrenceKey).length > 1
          ? "Plusieurs fenêtres pour cette occurrence" : <Button type="button" variant="outline" onClick={() => setSelected(r)}>Sélectionner {r.occurrenceKey}</Button> },
      ]} />}
    {selected && <Selection key={selected.windowId + ":" + selected.occurrenceKey} base={organization + "/contributions/generation"}
      occurrence={selected} configuration={configuration} canInspect={canInspect} canExecute={canExecute} />}
  </section>;
}
