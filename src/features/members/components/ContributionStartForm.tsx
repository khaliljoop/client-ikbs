"use client";

import { useRef, useState } from "react";
import { memberMutationError, previewContributionStart, regularizeContributionStart, type MemberDetail } from "@/lib/api/members";

export default function ContributionStartForm({ organizationId, member, onSaved }: {
  organizationId: string;
  member: MemberDetail;
  onSaved: (updated: MemberDetail) => void;
}) {
  const [date, setDate] = useState(member.contributionStart?.date ?? "");
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof previewContributionStart>>>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const pending = useRef(false);

  async function submit() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(undefined);
    try {
      if (preview) onSaved(await regularizeContributionStart(organizationId, member.id, preview));
      else setPreview(await previewContributionStart(organizationId, member.id, date));
    } catch (failure) {
      setError(memberMutationError(failure));
      if (preview) setPreview(undefined);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <form className="space-y-3" onSubmit={event => { event.preventDefault(); void submit(); }}>
    <label className="block space-y-1">
      <span>Date de début des cotisations à régulariser</span>
      <input type="date" required value={date} disabled={busy} readOnly={!!member.contributionStart}
        className="block rounded-lg border border-ikbs-border p-2"
        onChange={event => { setDate(event.target.value); setPreview(undefined); setError(undefined); }} />
    </label>
    {preview && <p role="status">Confirmer le {preview.date.split("-").reverse().join("/")} dans le fuseau {preview.timeZone}.
      Cette opération enregistre une date de suivi financier.</p>}
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    <button type="submit" disabled={busy} className="rounded-lg border border-ikbs-border px-4 py-2">
      {busy ? "Chargement…" : preview ? "Confirmer la régularisation" : "Vérifier la date"}
    </button>
  </form>;
}
