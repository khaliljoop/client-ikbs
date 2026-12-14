"use client";

import { useRef, useState } from "react";
import Modal from "@/components/ui/modal/Modal";
import ConfirmModal from "@/components/ui/modal/ConfirmModal";
import { inviteMember, memberInvitationError } from "@/lib/api/members";

export default function MemberInvitation({ organizationId, memberId, email, invited, onSent }: {
  organizationId: string; memberId: string; email: string | null; invited: boolean; onSent: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<"SENT" | "PENDING">();
  const [error, setError] = useState<string>();
  const [address, setAddress] = useState("");
  const [savedAddress, setSavedAddress] = useState<string>();
  const recipient = email ?? savedAddress;
  const pending = useRef(false);

  async function send(emailToAdd?: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(undefined);
    try {
      setStatus((await inviteMember(organizationId, memberId, emailToAdd)).status);
      if (emailToAdd) setSavedAddress(emailToAdd);
      setOpen(false);
      onSent();
    } catch (failure) {
      setError(memberInvitationError(failure));
    } finally {
      setBusy(false);
      pending.current = false;
    }
  }

  return <div className="max-w-sm space-y-2">
    <button type="button" onClick={() => { setError(undefined); setOpen(true); }}
      className="rounded-lg border border-ikbs-border px-4 py-2 font-medium hover:bg-ikbs-primary/5">
      {status || invited ? "Renvoyer l’invitation" : "Inviter ce membre"}
    </button>
    {error && (!open || recipient) ? <p role="alert" className="text-sm text-red-600">{error}</p>
      : status && <p role="status" className="text-sm text-ikbs-muted">
        {status === "SENT" ? "Invitation transmise au service d’e-mail." : "Accès préparé. Relancez l’invitation après une minute."}
      </p>}
    {recipient ? <ConfirmModal open={open} loading={busy} title="Inviter ce membre"
      message={`Envoyer à ${recipient} un lien pour choisir son mot de passe et accéder à l’espace membre ?`}
      confirmLabel="Envoyer l’invitation" onClose={() => setOpen(false)} onConfirm={() => send()} /> :
      <Modal open={open} onClose={() => { if (!busy) setOpen(false); }} manageFocus size="sm" title="Inviter ce membre">
        <form className="space-y-4" onSubmit={event => { event.preventDefault(); void send(address.trim()); }}>
          <label className="block space-y-2">
            <span>Adresse e-mail du membre</span>
            <input className="block w-full rounded-lg border border-ikbs-border p-2" type="email" autoComplete="email"
              required maxLength={254} disabled={busy} value={address} onChange={event => setAddress(event.target.value)} />
          </label>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={busy} className="rounded-lg border border-ikbs-border px-4 py-2">
            {busy ? "Envoi…" : "Envoyer l’invitation"}
          </button>
        </form>
      </Modal>}
  </div>;
}
