"use client";

import PasswordInput from "@/components/ui/forms/PasswordInput";

import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Modal from "@/components/ui/modal/Modal";
import { getMemberAccount, issueTemporaryPassword, memberInvitationError } from "@/lib/api/members";
import { ApiError } from "@/lib/api/client";
import MemberInvitation from "./MemberInvitation";

const labels = { UNAVAILABLE: "État indisponible", UNACTIVATED: "Non activé", ACTIVE: "Activé",
  TEMPORARY: "Activation en attente", EXPIRED: "Secret temporaire expiré" };

export default function MemberTemporaryPassword({ organizationId, memberId, email }: { organizationId: string; memberId: string; email: string | null }) {
  const [account, setAccount] = useState<Awaited<ReturnType<typeof getMemberAccount>>>();
  const [issued, setIssued] = useState<Awaited<ReturnType<typeof issueTemporaryPassword>>>();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void getMemberAccount(organizationId, memberId, controller.signal).then(setAccount).catch(failure => {
      if (!controller.signal.aborted) setError(memberInvitationError(failure));
    });
    return () => controller.abort();
  }, [organizationId, memberId, refresh]);

  return <section className="space-y-2">
    <p>Compte numérique {account ? labels[account.state] : "· Chargement…"}</p>
    {error && !open && <p role="alert">{error}</p>}
    {account?.invitationPending && <p>Invitation par e-mail en attente d’activation.</p>}
    {account?.state === "ACTIVE" && <p className="text-sm text-ikbs-muted">
      {account.recovery === "EMAIL"
        ? "Le titulaire peut utiliser « Mot de passe oublié » avec l’adresse associée à son compte. La récupération exige l’accès à cette boîte."
        : "Aucun canal de récupération utilisable n’est indiqué. La récupération assistée nécessite une vérification de titularité."}
    </p>}
    {account?.restriction === "EMAIL_ACTIVATION" && <p className="text-sm text-ikbs-muted">Cette identité a été préparée pour une activation par e-mail. Un secret administrateur ne peut pas remplacer la preuve de possession de la boîte.</p>}
    {account?.restriction === "MISSING_RESERVATION" && <p className="text-sm text-ikbs-muted">La réservation du nom d’utilisateur manque pour cette fiche. Le secret temporaire est indisponible.</p>}
    {account?.restriction === "MANAGED_ACCOUNT" && account.state !== "ACTIVE" && <p className="text-sm text-ikbs-muted">L’activation locale de ce compte n’est pas autorisée.</p>}
    {account?.state === "UNAVAILABLE" && <p className="text-sm text-ikbs-muted">Le service d’activation est indisponible.</p>}
    {account?.canInvite && <MemberInvitation organizationId={organizationId} memberId={memberId} email={email}
      invited={account.invitationPending === true} onSent={() => setRefresh(value => value + 1)} />}
    {account?.canIssueTemporary && <button type="button" className="rounded-lg border px-4 py-2"
      onClick={() => { setError(""); setOpen(true); }}>
      {account.state === "UNACTIVATED" ? "Générer un mot de passe temporaire" : "Régénérer le mot de passe temporaire"}
    </button>}
    <Modal open={open} manageFocus size="sm" title="Mot de passe temporaire"
      onClose={() => { if (!pending.current) { setIssued(undefined); setOpen(false); } }}>
      {issued ? <div className="space-y-2">
        <p>Nom d’utilisateur <strong>{issued.username}</strong></p>
        <p>Mot de passe temporaire <code className="break-all">{issued.secret}</code></p>
        <p>Valide 24 heures avant une première connexion. Expire le {new Date(issued.expiresAt).toLocaleString("fr")}. Le membre devra définir un nouveau mot de passe dans les 30 minutes suivant la connexion.</p>
        <button type="button" className="rounded-lg border px-3 py-1"
          onClick={() => void navigator.clipboard.writeText(issued.secret).catch(() => setError("Copie indisponible."))}>Copier le secret</button>
        {error && <p role="alert">{error}</p>}
      </div> : <form method="post" className="space-y-3" onSubmit={async event => {
        event.preventDefault();
        if (pending.current) return;
        const form = event.currentTarget;
        const password = form.querySelector<HTMLInputElement>("#temporary-administrator-password")?.value ?? "";
        if (!password || !form.reportValidity()) return;
        pending.current = true;
        setBusy(true);
        setError("");
        try {
          setIssued(await issueTemporaryPassword(organizationId, memberId, password));
          setAccount(current => current && { ...current, state: "TEMPORARY", canInvite: false, invitationPending: false });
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
        <div className="block space-y-1">
          <label htmlFor="temporary-administrator-password">Confirmez votre mot de passe administrateur</label>
          <PasswordInput className="block w-full rounded-lg border p-2" id="temporary-administrator-password" required autoComplete="current-password" disabled={busy} />
        </div>
        {error && <p role="alert" className="text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 disabled:opacity-60">
          {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          <span role="status">{busy ? "Génération en cours..." : "Générer le secret"}</span>
        </button>
      </form>}
    </Modal>
  </section>;
}
