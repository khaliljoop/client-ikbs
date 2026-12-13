"use client";

import { useRef, useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api/client";
import { memberMutationError, updateMyMemberContact, type MemberPersonalDetails } from "@/lib/api/members";
import { useToast } from "@/components/ui/toast/ToastProvider";

export default function OwnContactForm({ organizationId, updatedAt, personal, onSaved }: {
  organizationId: string;
  updatedAt: string;
  personal: MemberPersonalDetails;
  onSaved: (result: { personal: MemberPersonalDetails; updatedAt: string }) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [error, setError] = useState<string>();
  const toast = useToast();
  const button = "rounded-lg border border-ikbs-border px-3 py-2 text-sm font-medium disabled:opacity-50";
  const field = "rounded-lg border border-ikbs-border bg-ikbs-card p-2";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "").trim();
    const phone = String(values.get("phone") ?? "").trim() || null;
    const address = String(values.get("address") ?? "").trim() || null;
    pending.current = true;
    setBusy(true);
    setError(undefined);
    try {
      onSaved(await updateMyMemberContact(organizationId, { expectedUpdatedAt: updatedAt, phone, address, ...(email && email !== personal.email && { email }) }));
      setOpen(false);
      toast.success("Coordonnées enregistrées.");
    } catch (failure) {
      setError(failure instanceof ApiError && failure.code === "MEMBER_PROFILE_CONFLICT"
        ? "La fiche a changé. Rechargez la page avant de réessayer." : memberMutationError(failure));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  if (!open) return <button type="button" className={button} onClick={() => { setError(undefined); setOpen(true); }}>Modifier mes coordonnées</button>;

  return <form method="post" className="space-y-3" onSubmit={submit}>
    <label className="grid gap-1 text-sm font-medium">Adresse e-mail de contact de cette organisation
      <input name="email" type="email" maxLength={254} required={personal.email !== null}
        autoComplete="email" className={field} defaultValue={personal.email ?? ""} />
    </label>
    <label className="grid gap-1 text-sm font-medium">Téléphone
      <input name="phone" type="tel" autoComplete="tel-national" className={field} defaultValue={personal.phone ?? ""} />
    </label>
    <label className="grid gap-1 text-sm font-medium">Adresse
      <textarea name="address" maxLength={300} className={field} defaultValue={personal.address ?? ""} />
    </label>
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    <div className="flex flex-wrap gap-2">
      <button type="submit" disabled={busy} className={button}>Enregistrer mes coordonnées</button>
      <button type="button" disabled={busy} className={button} onClick={() => setOpen(false)}>Annuler</button>
    </div>
  </form>;
}
