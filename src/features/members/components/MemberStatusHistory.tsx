"use client";

import { useEffect, useRef, useState } from "react";
import { initializeMemberHistory, previewMemberHistoryInitialization, memberErrorMessage, readMemberStatusHistory, type MemberStatusHistory as History } from "@/lib/api/members";

const labels = { ACTIVE: "Actif", INACTIVE: "Inactif", SUSPENDED: "Suspendu", ARCHIVED: "Archivé" };
const format = (at: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "medium", timeZone: "UTC" }).format(new Date(at)) + " UTC";

export default function MemberStatusHistory({ organizationId, memberId, canInitialize }: { organizationId: string; memberId: string; canInitialize: boolean }) {
  const [query, setQuery] = useState<{ before: number | null; attempt: number }>({ before: null, attempt: 0 });
  const [state, setState] = useState<{ query: typeof query; value: History | string }>();
  const current = state?.query === query ? state.value : undefined;
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof previewMemberHistoryInitialization>>>();
  const [observation, setObservation] = useState("");
  const [error, setError] = useState<string>();
  const [working, setWorking] = useState(false);
  const pending = useRef(false);
  async function initialize() {
    if (pending.current) return;
    pending.current = true;
    setWorking(true);
    setError(undefined);
    try {
      if (preview) {
        await initializeMemberHistory(organizationId, memberId, preview, observation);
        setPreview(undefined);
        setObservation("");
        setQuery(value => ({ before: null, attempt: value.attempt + 1 }));
      } else {
        setPreview(await previewMemberHistoryInitialization(organizationId, memberId));
      }
    } catch (failure) {
      setError(memberErrorMessage(failure));
    } finally {
      pending.current = false;
      setWorking(false);
    }
  }
  useEffect(() => {
    const request = new AbortController();
    void readMemberStatusHistory(organizationId, memberId, query.before, request.signal).then(
      value => { if (!request.signal.aborted) setState({ query, value }); },
      error => { if (!request.signal.aborted) setState({ query, value: memberErrorMessage(error) }); },
    );
    return () => request.abort();
  }, [organizationId, memberId, query]);

  return <section className="space-y-3 rounded-2xl border border-ikbs-border bg-ikbs-card p-5 sm:p-6">
    <h2 className="text-lg font-semibold">Historique des statuts</h2>
    {current === undefined ? <p role="status">Chargement de l’historique…</p> : typeof current === "string" ?
      <div><p role="alert">{current}</p><button type="button" className="underline" onClick={() => setQuery({ ...query, attempt: query.attempt + 1 })}>Réessayer</button></div> :
      <>
        <p>Statut actuel · {labels[current.currentStatus]}</p>
        <p className="text-sm text-ikbs-muted">{current.knownFrom
          ? "Couverture vérifiée depuis le " + format(current.knownFrom) + ". La période antérieure reste inconnue."
          : "Historique incomplet. Aucun événement de statut vérifié."}</p>
        {canInitialize && !current.knownFrom && <form method="post" className="space-y-3"
          onSubmit={event => { event.preventDefault(); void initialize(); }}>
          {preview && <>
            <p>Statut observé · {labels[preview.status]}. Aperçu au {format(preview.previewAt)}.</p>
            <p>La couverture commence à la confirmation. Les périodes antérieures restent indéterminées.</p>
            <label className="block">Référence et justification de l’observation
              <textarea className="block w-full rounded-lg border p-2" minLength={8} maxLength={500} value={observation}
                required disabled={working} onChange={event => setObservation(event.target.value)} />
            </label>
            <button type="button" disabled={working} className="mr-3 underline" onClick={() => { setPreview(undefined); setError(undefined); }}>
              Annuler l’aperçu
            </button>
          </>}
          <button disabled={working} className="rounded-lg border px-4 py-2">
            {working ? "Chargement…" : preview ? "Confirmer l’observation" : "Préparer l’observation initiale"}
          </button>
          {error && <p role="alert" className="text-red-600">{error}</p>}
        </form>}
        <ol className="divide-y divide-ikbs-border">
          {current.items.map(event => <li key={event.sequence} className="space-y-1 py-3">
            <p className="font-medium">{event.previousStatus ? labels[event.previousStatus] + " → " : ""}{labels[event.status]}</p>
            <p className="text-sm">Effet · {format(event.effectiveAt)}</p>
            <p className="text-sm">Enregistrement · {format(event.recordedAt)}</p>
            {event.reason && <p className="break-words text-sm">{event.reason}</p>}
            {event.actor && <p className="break-all text-sm">Auteur · {event.actor}</p>}
          </li>)}
        </ol>
        <div className="flex flex-wrap gap-4">
          {query.before !== null && <button type="button" className="underline" onClick={() => setQuery({ before: null, attempt: 0 })}>Événements récents</button>}
          {current.nextBefore !== null && <button type="button" className="underline" onClick={() => setQuery({ before: current.nextBefore, attempt: 0 })}>Événements précédents</button>}
        </div>
      </>}
  </section>;
}
