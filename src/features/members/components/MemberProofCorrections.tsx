"use client";

import { useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { listMemberCategories } from "@/lib/api/member-categories";
import { listCommissions } from "@/lib/api/commissions";
import { confirmProofCorrection, previewProofCorrection, readProofCorrections, type ProofDomain, type ProofInput } from "@/lib/api/member-proof-corrections";

const labels = { admission: "Adhésion", category: "Catégorie", commission: "Commission" };
const field = "rounded-lg border border-ikbs-border bg-ikbs-card px-3 py-2";
type Entry = Awaited<ReturnType<typeof readProofCorrections>>["items"][number];
type Preview = Awaited<ReturnType<typeof previewProofCorrection>>;

function correctionValue(proposed: ProofInput) {
  switch (proposed.domain) {
    case "admission": return proposed.joinedOn ?? "Date inconnue";
    case "category": return proposed.categoryId ?? "Absence confirmée de catégorie";
    case "commission": return proposed.participates ? "Participation confirmée" : "Non-participation confirmée";
  }
}

function CorrectionForm({ org, member, domain }: { org: string; member: string; domain: ProofDomain }) {
  const [preview, setPreview] = useState<Preview>();
  const [items, setItems] = useState<Entry[]>();
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState<{ id: string; name: string }[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    void readProofCorrections(org, member, domain, controller.signal).then(result => setItems(result.items)).catch(() => {
      if (!controller.signal.aborted) setError("Le journal de ce domaine est indisponible.");
    });
    return () => controller.abort();
  }, [org, member, domain, refresh]);

  useEffect(() => {
    if (domain === "admission") return;
    const controller = new AbortController();
    const filters = { page: 1, limit: 30, search, status: "" as const };
    const list = domain === "category" ? listMemberCategories(org, filters, controller.signal)
      : listCommissions(org, filters, controller.signal);
    void list.then(result => { if (!controller.signal.aborted) setOptions(result.items); }).catch(() => {
      if (!controller.signal.aborted) setError("La liste des références est indisponible.");
    });
    return () => controller.abort();
  }, [org, domain, search]);

  async function run(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try { await action(); }
    catch (failure) {
      setError(failure instanceof ApiError && failure.status === 409
        ? "La preuve, la période ou la version est en conflit. Demandez un nouvel aperçu."
        : failure instanceof ApiError && failure.status === 403 ? "Vos habilitations ne permettent pas cette correction."
        : "Impossible de traiter la correction. Relisez le journal avant de réessayer.");
    } finally {
      setBusy(false);
      pending.current = false;
    }
  }

  return <div className="space-y-3">
    <form className="space-y-3" onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const value = (name: string) => String(data.get(name) ?? "");
      void run(async () => {
        const statement = { operationId: crypto.randomUUID(), kind: value("kind") as ProofInput["kind"],
          reason: value("reason"), provenance: value("provenance") };
        if (domain === "admission") {
          setPreview(await previewProofCorrection(org, member, { ...statement, domain, joinedOn: value("joinedOn") || null }));
          return;
        }
        const interval = { from: new Date(value("from") + "Z").toISOString(), to: new Date(value("to") + "Z").toISOString() };
        const proposed: ProofInput = domain === "category" ? { ...statement, ...interval, domain, categoryId: value("reference") || null }
          : { ...statement, ...interval, domain, commissionId: value("reference"), participates: value("participates") === "yes" };
        setPreview(await previewProofCorrection(org, member, proposed));
      });
    }}>
      <fieldset className="grid gap-3 sm:grid-cols-2" disabled={busy || !!preview}>
        <label className="grid gap-1">Opération<select name="kind" className={field}>
          <option value="RECTIFICATION">Rectifier un fait</option><option value="ADDITION">Ajouter une preuve</option>
        </select></label>
        {domain === "admission" ? <label className="grid gap-1">Adhésion réelle, vide pour une date inconnue
          <input name="joinedOn" type="date" className={field} /></label> : <>
          <label className="grid gap-1">Début UTC inclus<input name="from" type="datetime-local" step="1" required className={field} /></label>
          <label className="grid gap-1">Fin UTC exclue<input name="to" type="datetime-local" step="1" required className={field} /></label>
          <label className="grid gap-1">Rechercher une référence
            <input className={field} type="search" value={search} onChange={event => setSearch(event.target.value)} /></label>
          <label className="grid gap-1">{labels[domain]}<select name="reference" className={field} required={domain === "commission"}>
            <option value="">{domain === "category" ? "Absence de catégorie confirmée" : "Sélectionner une commission"}</option>
            {options.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
          </select></label>
          {domain === "commission" && <label className="grid gap-1">Participation<select name="participates" className={field}>
            <option value="yes">Participation confirmée</option><option value="no">Non-participation confirmée</option>
          </select></label>}
        </>}
        <label className="grid gap-1">Motif<textarea name="reason" className={field} minLength={8} maxLength={500} required /></label>
        <label className="grid gap-1">Provenance<textarea name="provenance" className={field} minLength={8} maxLength={500} required /></label>
      </fieldset>
      {!preview && <button type="submit" disabled={busy || !items} className={field}>Prévisualiser la preuve</button>}
    </form>
    {preview && <div className="space-y-2 rounded-lg border p-3">
      <p>Fait original · {preview.originalKnown ? String(preview.original ?? "Absence confirmée") : "Preuve manquante"}</p>
      <p>Correction proposée · {correctionValue(preview.proposed)}</p>
      {preview.proposed.domain !== "admission" && <p>{preview.proposed.from} → {preview.proposed.to}</p>}
      <p>{preview.proposed.reason} · {preview.proposed.provenance}</p>
      <button type="button" className={field} disabled={busy} onClick={() => void run(async () => {
        await confirmProofCorrection(org, member, preview);
        setPreview(undefined);
        setRefresh(value => value + 1);
      })}>Confirmer la preuve</button>{" "}
      <button type="button" className={field} disabled={busy} onClick={() => setPreview(undefined)}>Annuler l’aperçu</button>
    </div>}
    {error && <p role="alert" className="text-red-600">{error}</p>}
    {!!items?.length && <ul className="space-y-2">{items.map(entry => <li key={entry.proposed.operationId}>
      Version {entry.version} · {correctionValue(entry.proposed)} · {entry.recordedAt} · {entry.proposed.provenance}
    </li>)}</ul>}
  </div>;
}

export default function MemberProofCorrections({ org, member, domains }: { org: string; member: string; domains: ProofDomain[] }) {
  const [chosen, setChosen] = useState<ProofDomain>();
  const active = chosen && domains.includes(chosen) ? chosen : domains[0];
  if (!active) return null;
  return <section className="space-y-4 rounded-2xl border border-ikbs-border bg-ikbs-card p-5">
    <h2 className="text-lg font-semibold">Corrections des preuves historiques</h2>
    <label className="flex items-center gap-2">Domaine<select className={field} value={active}
      onChange={event => setChosen(event.target.value as ProofDomain)}>
      {domains.map(domain => <option key={domain} value={domain}>{labels[domain]}</option>)}
    </select></label>
    <CorrectionForm key={active} org={org} member={member} domain={active} />
  </section>;
}
