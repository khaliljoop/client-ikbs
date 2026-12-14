"use client";

import PasswordInput from "@/components/ui/forms/PasswordInput";

import { useRef, useState } from "react";
import Modal from "@/components/ui/modal/Modal";
import { authErrorMessage, confirmAccountEmail, requestAccountEmail } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";

export default function OwnAccountEmailForm({ email }: { email: string | null }) {
  const [open, setOpen] = useState(false);
  const [proposal, setProposal] = useState<{ email: string; challengeId: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);

  return <div className="space-y-2">
    <p>Adresse de connexion {email ?? "Non renseignée"}</p>
    <button className="rounded-lg border px-4 py-2" type="button" onClick={() => setOpen(true)}>
      {email ? "Modifier mon adresse de connexion" : "Ajouter une adresse de connexion"}
    </button>
    <Modal open={open} manageFocus title="Vérifier mon adresse de connexion"
      onClose={() => { if (!pending.current) { setProposal(undefined); setError(""); setOpen(false); } }}>
      <form method="post" className="space-y-3" onSubmit={async event => {
        event.preventDefault();
        if (pending.current) return;
        const form = event.currentTarget;
        const input = (id: string) => form.querySelector<HTMLInputElement>("#" + id)?.value ?? "";
        pending.current = true;
        setBusy(true);
        setError("");
        try {
          if (proposal) {
            await confirmAccountEmail(proposal.email, proposal.challengeId, input("account-email-code"));
            window.location.reload();
          } else {
            const address = input("account-email-new").trim();
            const { challengeId } = await requestAccountEmail(address, input("account-email-password"));
            form.reset();
            setProposal({ email: address, challengeId });
          }
        } catch (failure) {
          const messages: Record<string, string> = {
            INVALID_CREDENTIALS: "Le mot de passe actuel est incorrect.",
            ACCOUNT_EMAIL_UNCHANGED: "Cette adresse est déjà votre adresse de connexion.",
            ACCOUNT_EMAIL_UNAVAILABLE: "Cette adresse ne peut pas être associée à votre compte.",
            REQUEST_EMAIL_CODE_INVALID: "Le code est invalide ou expiré.",
            REQUEST_EMAIL_UNAVAILABLE: "Le service d’envoi du code est temporairement indisponible.",
          };
          setError(failure instanceof ApiError && messages[failure.code]
            ? messages[failure.code] : authErrorMessage(failure, "session"));
        } finally {
          pending.current = false;
          setBusy(false);
        }
      }}>
        {proposal ? <>
          <p>Un code à six chiffres a été envoyé à {proposal.email}. Il expire après dix minutes.</p>
          <label className="block">Code de vérification
            <input id="account-email-code" className="block w-full rounded-lg border p-2"
              required pattern="[0-9]{6}" inputMode="numeric" maxLength={6} autoComplete="one-time-code" />
          </label>
          <button type="button" className="underline" disabled={busy} onClick={() => { setProposal(undefined); setError(""); }}>
            Changer l’adresse ou demander un autre code
          </button>
        </> : <>
          <label className="block">Nouvelle adresse e-mail
            <input id="account-email-new" className="block w-full rounded-lg border p-2" type="email" required maxLength={254} />
          </label>
          <div className="block">
          <label htmlFor="account-email-password">Mot de passe actuel</label>
          <PasswordInput id="account-email-password" className="block w-full rounded-lg border p-2"
              autoComplete="current-password" required maxLength={256} />
        </div>
        </>}
        {error && <p role="alert" className="text-red-600">{error}</p>}
        <button disabled={busy} className="rounded-lg border px-4 py-2">{proposal ? "Vérifier le code" : "Envoyer le code"}</button>
      </form>
    </Modal>
  </div>;
}
