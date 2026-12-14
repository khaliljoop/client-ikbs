"use client";

import PasswordInput from "@/components/ui/forms/PasswordInput";

import { useRef, useState } from "react";
import Modal from "@/components/ui/modal/Modal";
import { authErrorMessage, changeCurrentPassword } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";

export default function OwnPasswordForm() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);

  return <>
    <button type="button" className="rounded-lg border px-4 py-2"
      onClick={() => { setError(""); setOpen(true); }}>Changer mon mot de passe</button>
    <Modal open={open} manageFocus title="Changer mon mot de passe"
      onClose={() => { if (!pending.current) setOpen(false); }}>
      <form method="post" className="space-y-3" onSubmit={async event => {
        event.preventDefault();
        if (pending.current) return;
        const form = event.currentTarget;
        const read = (id: string) => form.querySelector<HTMLInputElement>("#" + id)?.value ?? "";
        const password = read("own-new-password");
        if (password !== read("own-password-confirmation")) {
          setError("Les mots de passe doivent être identiques.");
          return;
        }
        pending.current = true;
        setBusy(true);
        setError("");
        try {
          await changeCurrentPassword(read("own-current-password"), password);
          window.location.reload();
        } catch (failure) {
          if (failure instanceof ApiError && failure.code === "INVALID_CREDENTIALS") {
            setError("Le mot de passe actuel est incorrect.");
          } else if (failure instanceof ApiError && failure.code === "PASSWORD_UNCHANGED") {
            setError("Choisissez un mot de passe différent.");
          } else {
            setError(authErrorMessage(failure, "session"));
          }
        } finally {
          form.reset();
          pending.current = false;
          setBusy(false);
        }
      }}>
        <div className="block">
          <label htmlFor="own-current-password">Mot de passe actuel</label>
          <PasswordInput className="block w-full rounded-lg border p-2" id="own-current-password"
            autoComplete="current-password" maxLength={256} required />
        </div>
        <div className="block">
          <label htmlFor="own-new-password">Nouveau mot de passe</label>
          <PasswordInput className="block w-full rounded-lg border p-2" id="own-new-password"
            autoComplete="new-password" minLength={8} maxLength={128} required />
        </div>
        <div className="block">
          <label htmlFor="own-password-confirmation">Confirmation</label>
          <PasswordInput className="block w-full rounded-lg border p-2" id="own-password-confirmation"
            autoComplete="new-password" minLength={8} maxLength={128} required />
        </div>
        {error && <p role="alert" className="text-red-600">{error}</p>}
        <button disabled={busy} className="rounded-lg border px-4 py-2">Changer le mot de passe</button>
      </form>
    </Modal>
  </>;
}
