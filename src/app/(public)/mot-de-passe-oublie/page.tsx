"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { ApiError, apiClient } from "@/lib/api/client";

export default function PasswordRecoveryPage() {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    pending.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await apiClient<void>("/auth/password/request", { method: "POST", body: JSON.stringify({ email }) });
      setSent(true);
    } catch (failure) {
      setError(failure instanceof ApiError && failure.status === 429
        ? "Trop de demandes. Réessayez dans quelques minutes."
        : "La récupération est temporairement indisponible. Réessayez plus tard.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <section className="mx-auto max-w-xl space-y-5 px-4 py-10">
    <h1 className="text-2xl font-bold">Réinitialiser votre mot de passe</h1>
    {sent ? <p role="status" className="rounded-xl border border-ikbs-border bg-ikbs-card p-5">
      Si cette adresse correspond à un compte IKBS actif, vous recevrez un lien par e-mail.
    </p> : <form method="post" onSubmit={submit} className="space-y-4 rounded-xl border border-ikbs-border bg-ikbs-card p-5">
      <label className="grid gap-1 text-sm font-medium">Adresse e-mail
        <input className="rounded-lg border border-ikbs-border bg-ikbs-card px-3 py-2"
          name="email" type="email" autoComplete="email" maxLength={254} required disabled={busy} />
      </label>
      {error && <p role="alert" className="text-red-600">{error}</p>}
      <button type="submit" disabled={busy} className="rounded-lg bg-ikbs-primary px-4 py-2 font-medium text-white disabled:opacity-50">
        {busy ? "Envoi en cours…" : "Recevoir un lien"}
      </button>
    </form>}
    <Link className="text-sm font-medium text-ikbs-primary" href="/login">Retour à la connexion</Link>
  </section>;
}
