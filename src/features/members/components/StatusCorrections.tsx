"use client";

import { useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { confirmStatusCorrection, previewStatusCorrection, readStatusCorrections, type MemberStatusCorrection } from "@/lib/api/members";

const labels = { ACTIVE: "Actif", INACTIVE: "Inactif", SUSPENDED: "Suspendu", ARCHIVED: "Archivé" };
const field = "rounded-lg border border-ikbs-border bg-ikbs-card px-3 py-2";

export default function StatusCorrections({ organizationId, memberId }: { organizationId: string; memberId: string }) {
  const [items, setItems] = useState<Awaited<ReturnType<typeof readStatusCorrections>>["items"]>();
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof previewStatusCorrection>>>();
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void readStatusCorrections(organizationId, memberId, controller.signal).then(result => setItems(result.items)).catch(() => {
      if (!controller.signal.aborted) setError("Le journal des corrections est indisponible.");
    });
    return () => controller.abort();
  }, [organizationId, memberId, refresh]);

  async function request(operation: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setOutcome("");
    try { await operation(); }
    catch (failure) {
      setError(failure instanceof ApiError && failure.status === 409
        ? "La preuve, la période ou la version est en conflit. Vérifiez les données et demandez un nouvel aperçu."
        : failure instanceof ApiError && failure.status === 403
          ? "Vos habilitations ne permettent pas cette opération."
          : "L’opération a échoué. Relisez le journal avant de reprendre.");
    } finally {
      setBusy(false);
      pending.current = false;
    }
  }

  return <section className="space-y-4 rounded-2xl border border-ikbs-border bg-ikbs-card p-5">
    <h2 className="text-lg font-semibold">Corrections historiques de statut</h2>
    <p className="text-sm">Indiquez la période et la source vérifiable de la preuve. Les heures saisies sont en UTC.</p>
    <form className="space-y-3" onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const value = (name: string) => String(data.get(name) ?? "");
      void request(async () => {
        setPreview(await previewStatusCorrection(organizationId, memberId, {
          operationId: crypto.randomUUID(), kind: value("kind") as MemberStatusCorrection["kind"],
          status: value("status") as MemberStatusCorrection["status"],
          from: new Date(value("from") + "Z").toISOString(), to: new Date(value("to") + "Z").toISOString(),
          reason: value("reason"), provenance: value("provenance"),
        }));
      });
    }}>
      <fieldset className="grid gap-3 sm:grid-cols-2" disabled={busy || !!preview}>
        <label className="grid gap-1">Opération<select name="kind" className={field}>
          <option value="RECTIFICATION">Corriger un statut attesté</option><option value="ADDITION">Ajouter une preuve manquante</option>
        </select></label>
        <label className="grid gap-1">Statut<select name="status" className={field}>
          <option value="ACTIVE">Actif</option><option value="INACTIVE">Inactif</option><option value="SUSPENDED">Suspendu</option>
        </select></label>
        <label className="grid gap-1">Début UTC inclus<input name="from" type="datetime-local" step="1" className={field} required /></label>
        <label className="grid gap-1">Fin UTC exclue<input name="to" type="datetime-local" step="1" className={field} required /></label>
        <label className="grid gap-1">Motif<textarea name="reason" className={field} minLength={8} maxLength={500} required /></label>
        <label className="grid gap-1">Référence de la preuve<textarea name="provenance" className={field} minLength={8} maxLength={500} required /></label>
      </fieldset>
      {!preview && <button type="submit" disabled={busy} className={field}>Prévisualiser la correction</button>}
    </form>
    {preview && <div className="space-y-2 rounded-lg border border-ikbs-border p-3">
      <p>{preview.proposed.from} → {preview.proposed.to} · {labels[preview.proposed.status]}</p>
      <p>{preview.original ? "Fait conservé · " + labels[preview.original.status] + " · événement " + preview.original.sequence : "Ajout à une période sans statut attesté"}</p>
      <button type="button" className={field} disabled={busy} onClick={() => void request(async () => {
        await confirmStatusCorrection(organizationId, memberId, preview);
        setPreview(undefined);
        setOutcome("Correction enregistrée.");
        setRefresh(value => value + 1);
      })}>Confirmer la correction</button>{" "}
      <button type="button" className={field} disabled={busy} onClick={() => { setPreview(undefined); setError(""); }}>Annuler l’aperçu</button>
    </div>}
    {error && <p role="alert" className="text-red-600">{error}</p>}
    {outcome && <p role="status">{outcome}</p>}
    {items && items.length > 0 && <ul className="space-y-2">
      {items.map(({ proposed, version, recordedAt }) => <li key={proposed.operationId} className="rounded-lg border border-ikbs-border p-3">
        <p>Version {version} · {labels[proposed.status]} · enregistré le {recordedAt}</p>
        <p>{proposed.from} → {proposed.to}</p><p>{proposed.reason}</p><p>{proposed.provenance}</p>
      </li>)}
    </ul>}
  </section>;
}
