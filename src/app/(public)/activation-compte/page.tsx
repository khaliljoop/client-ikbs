"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { authErrorMessage, replaceTemporaryPassword } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { postLoginPath } from "@/lib/auth/workspaces";

export default function AccountActivationPage() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const pending = useRef(false);

  return <section className="mx-auto max-w-lg space-y-5 px-4 py-12">
    <h1 className="text-2xl font-semibold">Choisir un mot de passe définitif</h1>
    <p>Votre compte est en cours d’activation. Choisissez un mot de passe d’au moins 12 caractères pour accéder à votre espace.</p>
    <form method="post" className="space-y-4" onSubmit={async event => {
      event.preventDefault();
      if (pending.current) return;
      if (password !== confirmation) {
        setError("Les mots de passe doivent être identiques.");
        return;
      }
      pending.current = true;
      setBusy(true);
      setError("");
      try {
        const profile = await replaceTemporaryPassword(password);
        setPassword("");
        setConfirmation("");
        window.location.replace(postLoginPath(profile, null));
      } catch (failure) {
        setError(failure instanceof ApiError && failure.code === "TEMPORARY_PASSWORD_REUSED"
          ? "Choisissez un mot de passe différent du secret temporaire."
          : authErrorMessage(failure, "session"));
      } finally {
        pending.current = false;
        setBusy(false);
      }
    }}>
      <label className="block space-y-1">Nouveau mot de passe
        <input className="block w-full rounded-lg border p-2" type="password" id="activation-password" autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)}
          required minLength={12} maxLength={128} />
      </label>
      <label className="block space-y-1">Confirmation
        <input className="block w-full rounded-lg border p-2" type="password" id="activation-confirmation" autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)}
          required minLength={12} maxLength={128} />
      </label>
      {error && <p role="alert" className="text-red-600">{error}</p>}
      <button className="rounded-lg border px-4 py-2" disabled={busy || !password || !confirmation}>Activer mon compte</button>
    </form>
    <Link href="/login" className="underline">Retour à la connexion</Link>
  </section>;
}
