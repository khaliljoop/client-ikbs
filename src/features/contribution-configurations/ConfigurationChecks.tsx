"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import DataTable from "@/components/ui/table/DataTable";
import { readCalendar, validateConfiguration } from "@/lib/api/contribution-configurations";
import type { CalendarOccurrence, Configuration, ConfigurationValidation } from "@/types/contribution-configurations";
import { draftIssues } from "./publication-policy";
import { configurationError, fieldClass, issueMessage, maxCivil, minCivil } from "./presentation";

const clamps: Record<string, string> = { LAST_DAY_OF_MONTH: "Dernier jour du mois", EFFECTIVE_START: "Début effectif" };
type CalendarResult = { from: string; to: string; items: CalendarOccurrence[]; next: string | null };

export default function ConfigurationChecks({ org, record, dirty, onVerified, onDeadlineIssue, generationHref }: { org: string; record: Configuration; dirty: boolean; onVerified?: (validation: ConfigurationValidation | undefined) => void; onDeadlineIssue?: () => void; generationHref?: string }) {
  const [validation, setValidation] = useState<ConfigurationValidation>();
  const [validationError, setValidationError] = useState("");
  const [calendarError, setCalendarError] = useState("");
  const [from, setFrom] = useState(record.draft.startDate ?? "");
  const [to, setTo] = useState(record.draft.endDate ?? record.draft.startDate ?? "");
  const [calendar, setCalendar] = useState<CalendarResult>();
  const [busy, setBusy] = useState<"validation" | "calendar">();
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const current = calendar?.from === from && calendar.to === to ? calendar : undefined;
  const stale = validation && (validation.configurationVersion !== record.version || validation.draftVersion !== record.draft.draftVersion);

  async function verify() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setValidation(undefined);
    onVerified?.(undefined);
    setValidationError("");
    setBusy("validation");
    try {
      const result = await validateConfiguration(org, record.id, controller.signal);
      if (!controller.signal.aborted) {
        setValidation(result);
        onVerified?.(result);
      }
    } catch (error) {
      if (!controller.signal.aborted) setValidationError(configurationError(error));
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(undefined);
    }
  }

  async function preview(append: boolean) {
    if (request.current || !from || !to || from > to) return;
    const controller = new AbortController();
    request.current = controller;
    setCalendarError("");
    setBusy("calendar");
    if (!append) setCalendar(undefined);
    try {
      const result = await readCalendar(org, record.id, from, to, controller.signal, append ? current?.next ?? undefined : undefined);
      if (!controller.signal.aborted) setCalendar({ from, to, items: [...(append ? current?.items ?? [] : []), ...result.items],
        next: result.nextContinuation });
    } catch (error) {
      if (!controller.signal.aborted) {
        setCalendar(undefined);
        setCalendarError(configurationError(error) + " Relancez la fenêtre depuis le début.");
      }
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(undefined);
    }
  }

  const ruleErrors = validation && draftIssues(record, validation);
  return <div className="space-y-6">
    {dirty && <p role="status" className="rounded-lg border border-ikbs-border p-3">
      Les modifications locales ne sont pas enregistrées. Les contrôles portent sur les données enregistrées.</p>}
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Vérification des règles</h2>
      <Button type="button" variant="outline" disabled={!!busy} onClick={() => void verify()}>{busy === "validation" ? "Vérification…" : "Vérifier les règles"}</Button>
      {validationError && <p role="alert">{validationError}</p>}
      {validation && <div className="space-y-2" role="status">
        <p className="font-semibold">{ruleErrors?.length === 0 ? "Règles vérifiées avec succès." : "Des règles doivent être complétées ou corrigées."}</p>
        <p className="text-sm text-ikbs-muted">Versions évaluées : configuration {validation.configurationVersion}, brouillon {validation.draftVersion}.
          {stale && " Une version différente est affichée dans ce formulaire."} Ce résultat porte sur les règles du brouillon.</p>
        {([["Erreurs", ruleErrors ?? []], ["Avertissements", validation.warnings]] as const).map(([label, issues]) => issues.length > 0 &&
          <div key={label}><h3 className="font-medium">{label}</h3><ul className="ml-5 list-disc">
            {issues.map(issue => <li key={issue.code + issue.path} className="space-y-1">
              <p>{issueMessage(issue.code)}</p>
              {issue.path === "paymentDeadlineRule" && onDeadlineIssue && <Button type="button" variant="outline" onClick={onDeadlineIssue}>Compléter la règle d’échéance</Button>}
              <details className="text-xs text-ikbs-muted"><summary>Détail technique</summary>
                <code className="break-all">{issue.code} ({issue.path})</code></details>
            </li>)}
          </ul></div>)}
      </div>}
    </section>
    <section className="space-y-3 border-t border-ikbs-border pt-4">
      <h2 className="text-lg font-semibold">Prévisualisation du calendrier</h2>
      <p className="text-sm text-ikbs-muted">Occurrences calculées par Fastify pour la fenêtre demandée, 20 par page. Cette prévisualisation ne crée aucune obligation.</p>
      <form className="flex flex-wrap items-end gap-3" onSubmit={event => { event.preventDefault(); void preview(false); }}>
        <label className="grid gap-1 text-sm">Début de la fenêtre<input type="date" min={minCivil} max={maxCivil} required
          className={fieldClass} value={from} disabled={!!busy} onChange={event => { setFrom(event.target.value); setCalendar(undefined); setCalendarError(""); }} /></label>
        <label className="grid gap-1 text-sm">Fin de la fenêtre<input type="date" min={from || minCivil} max={maxCivil} required
          className={fieldClass} value={to} disabled={!!busy} onChange={event => { setTo(event.target.value); setCalendar(undefined); setCalendarError(""); }} /></label>
        <Button type="submit" variant="outline" disabled={!!busy || !from || !to || from > to}>Prévisualiser</Button>
      </form>
      {busy === "calendar" && <p role="status">Calcul du calendrier…</p>}
      {calendarError && <p role="alert">{calendarError}</p>}
      {current && <>
        <DataTable<CalendarOccurrence> data={current.items} rowKey={row => row.occurrenceKey} emptyMessage="Aucune occurrence pour cette fenêtre."
          columns={[
            { key: "occurrenceKey", label: "Occurrence" },
            { key: "nominalStartDate", label: "Période nominale (fin exclue)", render: (_, row) => row.nominalStartDate + " → " + row.nominalEndDateExclusive },
            { key: "effectiveStartDate", label: "Période effective (fin exclue)", render: (_, row) => row.effectiveStartDate + " → " + row.effectiveEndDateExclusive },
            { key: "dueDate", label: "Échéance" },
            { key: "clamps", label: "Ajustements", render: (_, row) => [
              ...(row.partialStart || row.partialEnd ? ["Période partielle"] : []), ...row.clamps.map(clamp => clamps[clamp] ?? clamp),
            ].join(" · ") || "—" },
          ]} />
        {current.next && <Button type="button" variant="outline" disabled={!!busy} onClick={() => void preview(true)}>Charger la suite</Button>}
      </>}
    </section>
    {generationHref && !dirty && <Link href={generationHref} className="inline-block rounded-lg border border-ikbs-border px-3 py-2 font-medium">Génération des cotisations</Link>}
  </div>;
}
