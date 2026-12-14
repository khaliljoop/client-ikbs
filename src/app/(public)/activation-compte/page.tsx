"use client";

import PasswordInput from "@/components/ui/forms/PasswordInput";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { authErrorMessage, getSession, replaceTemporaryPassword } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { postLoginPath } from "@/lib/auth/workspaces";

export default function AccountActivationPage() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [expiresAt, setExpiresAt] = useState<string>();
  const [checking, setChecking] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const pending = useRef(false);

  useEffect(() => {
    const request = new AbortController();
    void getSession({ signal: request.signal }).then(profile => {
      if (request.signal.aborted) return;
      if (!profile.session.passwordChangeRequired) {
        window.location.replace(postLoginPath(profile, null));
        return;
      }
      setExpiresAt(profile.session.expiresAt);
    }).catch(failure => {
      if (!request.signal.aborted) setError(authErrorMessage(failure, "activation"));
    }).finally(() => {
      if (!request.signal.aborted) setChecking(false);
    });
    return () => request.abort();
  }, [attempt]);

  return <section className="mx-auto max-w-lg space-y-5 px-4 py-12">
    <h1 className="text-2xl font-semibold">Choisir un mot de passe définitif</h1>
    {checking && <p role="status">Vérification de la session d’activation…</p>}
    {expiresAt && <>
      <p>Le remplacement du mot de passe est obligatoire. Choisissez un mot de passe de 8 à 128 caractères.</p>
      <p>Vous avez 30 minutes à compter de la première connexion. Cette session est valable jusqu’au{" "}
        <time dateTime={expiresAt}>{new Date(expiresAt).toLocaleString("fr")}</time>.</p>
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
          if (failure instanceof ApiError && failure.status === 401) {
            setExpiresAt(undefined);
            setPassword("");
            setConfirmation("");
          }
          setError(authErrorMessage(failure, "activation"));
        } finally {
          pending.current = false;
          setBusy(false);
        }
      }}>
        <div className="block space-y-1">
          <label htmlFor="activation-password">Nouveau mot de passe</label>
          <PasswordInput className="block w-full rounded-lg border p-2" id="activation-password" autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)}
            required minLength={8} maxLength={128} />
        </div>
        <div className="block space-y-1">
          <label htmlFor="activation-confirmation">Confirmation</label>
          <PasswordInput className="block w-full rounded-lg border p-2" id="activation-confirmation" autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)}
            required minLength={8} maxLength={128} />
        </div>
        <button className="rounded-lg border px-4 py-2" disabled={busy || !password || !confirmation}>Activer mon compte</button>
      </form>
    </>}
    {error && <p role="alert" className="text-red-600">{error}</p>}
    {!checking && !expiresAt && error && <button type="button" className="rounded-lg border px-4 py-2" onClick={() => {
      setChecking(true);
      setError("");
      setAttempt(value => value + 1);
    }}>Vérifier à nouveau la session</button>}
    <Link href="/login" className="underline">Retour à la connexion</Link>
  </section>;
}
