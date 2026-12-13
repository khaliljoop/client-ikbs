"use client";

import { useEffect, useRef, useState } from "react";
import Modal from "@/components/ui/modal/Modal";
import { applyContributionBatch, contributionCandidates, memberMutationError, previewContributionBatch,
  type ContributionCandidate, type ContributionCandidateState, type ContributionBatchPreview,
  type ContributionBatchItem } from "@/lib/api/members";

const labels: Record<string, string> = {
  READY: "Admissible", APPLIED: "Date enregistrée", ALREADY_APPLIED: "Déjà enregistré par cette opération",
  MEMBER_CONTRIBUTION_START_EXISTS: "Date déjà validée",
  MEMBER_CONTRIBUTION_START_PENDING_MISMATCH: "Déclaration en attente incompatible",
  MEMBER_CONTRIBUTION_START_BEFORE_ADMISSION: "Date antérieure à l’adhésion connue",
  MEMBER_CONTRIBUTION_START_INVALID: "Date invalide dans le calendrier",
  MEMBER_CONTRIBUTION_START_CONFLICT: "Fiche ou fuseau modifié",
  MEMBER_NOT_FOUND: "Fiche hors périmètre ou indisponible",
  ACCESS_REVOKED: "Autorisation refusée ou révoquée", RETRY_REQUIRED: "À reprendre avec la même opération",
  ORGANIZATION_CALENDAR_UNAVAILABLE: "Fuseau de l’organisation indisponible",
};

export default function ContributionStartBatch({ organizationId, onClose, onSaved }: {
  organizationId: string; onClose: () => void; onSaved: () => void;
}) {
  const [state, setState] = useState<ContributionCandidateState>("MISSING");
  const [after, setAfter] = useState<string | null>(null);
  const [page, setPage] = useState<Awaited<ReturnType<typeof contributionCandidates>>>();
  const [selected, setSelected] = useState<ContributionCandidate[]>([]);
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<ContributionBatchPreview>();
  const [results, setResults] = useState<ContributionBatchItem[]>();
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    void contributionCandidates(organizationId, state, after, controller.signal).then(data => {
      if (!controller.signal.aborted) setPage(data);
    }).catch(failure => {
      if (!controller.signal.aborted) setError(memberMutationError(failure));
    });
    return () => controller.abort();
  }, [organizationId, state, after]);

  function select(member: ContributionCandidate, checked: boolean) {
    setSelected(current => checked ? [...current, member].slice(0, 20) : current.filter(item => item.id !== member.id));
  }

  async function submit() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      if (preview) {
        const response = await applyContributionBatch(organizationId, preview);
        setResults(response.results);
        onSaved();
      } else {
        setPreview(await previewContributionBatch(organizationId, date, selected));
      }
    } catch (failure) {
      setError(memberMutationError(failure));
    } finally {
      setBusy(false);
      pending.current = false;
    }
  }

  const needsRetry = results?.some(item => item.status === "RETRY_REQUIRED");
  const readyCount = preview?.items.filter(item => item.status === "READY").length ?? 0;
  return <Modal open manageFocus title="Régulariser les dates de cotisations" size="lg"
    onClose={() => { if (!pending.current) onClose(); }}>
    <form method="post" className="space-y-4" onSubmit={event => { event.preventDefault(); void submit(); }}>
      {!preview && <>
        <label className="block">Afficher
          <select className="ml-2 rounded-lg border p-2" value={state} onChange={event => {
            setPage(undefined); setAfter(null); setError(""); setState(event.target.value === "PENDING" ? "PENDING" : "MISSING");
          }}>
            <option value="MISSING">Sans date de début</option>
            <option value="PENDING">Déclarations en attente</option>
          </select>
        </label>
        {!page ? <p role="status">Chargement des fiches…</p> : <ul className="max-h-52 space-y-1 overflow-auto">
          {page.items.length === 0 && <li>Aucune fiche correspondante sur cette page.</li>}
          {page.items.map(member => {
            const checked = selected.some(item => item.id === member.id);
            return <li key={member.id}><label className="flex items-center gap-2">
              <input type="checkbox" checked={checked} disabled={busy || (!checked && selected.length >= 20)}
                onChange={event => select(member, event.target.checked)} />
              {member.firstName} {member.lastName} · {member.code}{member.declaredDate && " · " + member.declaredDate}
            </label></li>;
          })}
        </ul>}
        {page?.nextCursor && <button type="button" className="underline" disabled={busy}
          onClick={() => { setAfter(page.nextCursor); setPage(undefined); }}>Page suivante</button>}
        <p role="status">{selected.length} fiche(s) sélectionnée(s) sur 20</p>
        {selected.length > 0 && <ul className="flex flex-wrap gap-2">
          {selected.map(member => <li key={member.id}><button type="button" className="rounded border px-2 py-1"
            onClick={() => select(member, false)} disabled={busy}>{member.code} · Retirer</button></li>)}
        </ul>}
        <label className="block">Date commune
          <input className="ml-2 rounded-lg border p-2" type="date" required value={date} disabled={busy}
            onChange={event => setDate(event.target.value)} />
        </label>
      </>}
      {preview && <div className="space-y-2">
        <p>Date proposée {preview.date}</p>
        <ul>{(results ? preview.items.map(item => results.find(result => result.memberId === item.memberId) ?? item) : preview.items)
          .map(item => <li key={item.memberId}>
            {selected.find(member => member.id === item.memberId)?.code} · {labels[item.status] ?? "Opération refusée"}
          </li>)}</ul>
      </div>}
      {error && <p role="alert" className="text-red-600">{error}</p>}
      {(!results || needsRetry) && <div className="flex gap-3">
        {preview && !results && <button type="button" className="rounded-lg border px-4 py-2" disabled={busy}
          onClick={() => { setPreview(undefined); setError(""); }}>Modifier la sélection</button>}
        <button className="rounded-lg border px-4 py-2" disabled={busy || (preview ? readyCount === 0 : selected.length === 0)}>
          {busy ? "Traitement…" : preview ? needsRetry ? "Reprendre cette opération" : "Confirmer la régularisation" : "Afficher l’aperçu"}
        </button>
      </div>}
    </form>
  </Modal>;
}
