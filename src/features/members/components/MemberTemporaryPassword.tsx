"use client";

import { useEffect, useRef, useState } from "react";
import Modal from "@/components/ui/modal/Modal";
import { getMemberAccount, issueTemporaryPassword, memberInvitationError } from "@/lib/api/members";
import { ApiError } from "@/lib/api/client";

const labels = { UNAVAILABLE: "État indisponible", UNACTIVATED: "Non activé", ACTIVE: "Activé",
  TEMPORARY: "Activation en attente", EXPIRED: "Secret temporaire expiré" };

export default function MemberTemporaryPassword({ organizationId, memberId }: { organizationId: string; memberId: string }) {
  const [account, setAccount] = useState<Awaited<ReturnType<typeof getMemberAccount>>>();
  const [issued, setIssued] = useState<Awaited<ReturnType<typeof issueTemporaryPassword>>>();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    void getMemberAccount(organizationId, memberId, controller.signal).then(setAccount).catch(failure => {
      if (!controller.signal.aborted) setError(memberInvitationError(failure));
    });
    return () => controller.abort();
  }, [organizationId, memberId]);

  return <section className="space-y-2">
    <p>Compte numérique {account ? labels[account.state] : "· Chargement…"}</p>
    {error && !open && <p role="alert">{error}</p>}
    {account?.state === "ACTIVE" && <p className="text-sm text-ikbs-muted">Le titulaire peut utiliser « Mot de passe oublié » avec son adresse de récupération vérifiée.</p>}
    {account?.state === "UNACTIVATED" && !account.canIssueTemporary && <p className="text-sm text-ikbs-muted">La réservation du nom d’utilisateur manque pour cette fiche. Le secret temporaire est indisponible.</p>}
    {account?.state === "UNAVAILABLE" && <p className="text-sm text-ikbs-muted">Le service d’activation est indisponible.</p>}
    {account?.canIssueTemporary && <button type="button" className="rounded-lg border px-4 py-2"
      onClick={() => { setError(""); setOpen(true); }}>
      {account.state === "UNACTIVATED" ? "Générer un mot de passe temporaire" : "Régénérer le mot de passe temporaire"}
    </button>}
    <Modal open={open} manageFocus size="sm" title="Mot de passe temporaire"
      onClose={() => { if (!pending.current) { setIssued(undefined); setOpen(false); } }}>
      {issued ? <div className="space-y-2">
        <p>Nom d’utilisateur <strong>{issued.username}</strong></p>
        <p>Mot de passe temporaire <code className="break-all">{issued.secret}</code></p>
        <p>Expire le {new Date(issued.expiresAt).toLocaleString("fr")}. Communiquez ce secret au membre avant de fermer la fenêtre.</p>
      </div> : <form method="post" className="space-y-3" onSubmit={async event => {
        event.preventDefault();
        if (pending.current) return;
        const form = event.currentTarget;
        const password = form.querySelector<HTMLInputElement>("#temporary-administrator-password")?.value ?? "";
        pending.current = true;
        setBusy(true);
        setError("");
        try {
          setIssued(await issueTemporaryPassword(organizationId, memberId, password));
          setAccount(current => current && { ...current, state: "TEMPORARY" });
        } catch (failure) {
          setError(failure instanceof ApiError && failure.code === "ADMIN_REAUTH_REQUIRED"
            ? "Le mot de passe administrateur est incorrect."
            : memberInvitationError(failure));
        } finally {
          form.reset();
          setBusy(false);
          pending.current = false;
        }
      }}>
        <label className="block space-y-1">Confirmez votre mot de passe administrateur
          <input className="block w-full rounded-lg border p-2" type="password" id="temporary-administrator-password" required autoComplete="current-password" />
        </label>
        {error && <p role="alert" className="text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="rounded-lg border px-4 py-2">Générer le secret</button>
      </form>}
    </Modal>
  </section>;
}
