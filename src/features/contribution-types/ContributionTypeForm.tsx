"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Modal from "@/components/ui/modal/Modal";
import Button from "@/components/ui/Button";
import { createContributionType, getContributionType, updateContributionType } from "@/lib/api/contribution-types";
import type { ContributionType } from "@/types/contribution-types";
import { formValues, typeChanges, typeError, versionConflict } from "./presentation";

const field = "w-full rounded-lg border border-ikbs-border bg-background px-3 py-2 focus-visible:outline-2 focus-visible:outline-ikbs-primary";

export default function ContributionTypeForm({ org, initial, onClose, onSaved }: {
  org: string; initial: ContributionType | null; onClose: () => void; onSaved: () => void;
}) {
  const [record, setRecord] = useState(initial);
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [error, setError] = useState("");
  const [stale, setStale] = useState(false);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const scope = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    scope.current = controller;
    return () => controller.abort();
  }, []);
  const input = formValues(name, description);
  const changes = record ? typeChanges(record, input) : input;
  const archived = record?.status === "ARCHIVED";
  const title = record ? "Modifier le type de cotisation" : "Nouveau type de cotisation";

  async function reload() {
    const signal = scope.current?.signal;
    if (!record || !signal || pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const fresh = await getContributionType(org, record.id, signal);
      if (signal.aborted) return;
      setName(changes.name === undefined ? fresh.name : name);
      setDescription(changes.description === undefined ? fresh.description ?? "" : description);
      setRecord(fresh);
      setStale(false);
      setReview(true);
      setError("");
    } catch (failure) {
      if (!signal.aborted) setError(typeError(failure));
    } finally {
      pending.current = false;
      if (!signal.aborted) setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const signal = scope.current?.signal;
    if (!signal || pending.current || stale || archived || !Object.keys(changes).length) return;
    if (!input.name || input.name.length > 100 || (input.description?.length ?? 0) > 500) {
      setError("Saisissez un libellé de 1 à 100 caractères et une description de 500 caractères maximum.");
      return;
    }
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      if (record) await updateContributionType(org, record.id, { ...changes, version: record.version }, signal);
      else await createContributionType(org, input, signal);
      if (!signal.aborted) onSaved();
    } catch (failure) {
      if (!signal.aborted) {
        setError(typeError(failure));
        if (versionConflict(failure)) setStale(true);
      }
    } finally {
      pending.current = false;
      if (!signal.aborted) setBusy(false);
    }
  }

  return <Modal open manageFocus title={title} size="lg" closeOnOverlayClick={false} onClose={() => { if (!pending.current) onClose(); }}>
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-ikbs-muted">{record ? "Code " + record.code : "Le code est généré automatiquement."}</p>
      {archived && <p role="status">Ce type est archivé. Les saisies ci-dessous ne peuvent plus être enregistrées.</p>}
      {review && !archived && <p role="status" className="text-sm">La version actuelle a été relue. Vérifiez vos modifications avant d’enregistrer.</p>}
      <label className="grid gap-1 text-sm">Libellé
        <input name="name" required maxLength={100} value={name} className={field}
          disabled={busy || archived} onChange={(event) => setName(event.target.value)} />
      </label>
      <label className="grid gap-1 text-sm">Description facultative
        <textarea name="description" maxLength={500} rows={4} value={description} className={field}
          disabled={busy || archived} onChange={(event) => setDescription(event.target.value)} />
      </label>
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {stale && <Button type="button" variant="outline" disabled={busy} onClick={() => void reload()}>Relire la version actuelle</Button>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{archived ? "Fermer" : "Annuler"}</Button>
        {!archived && <Button type="submit" disabled={busy || stale || !Object.keys(changes).length || !input.name}>
          {busy ? "Enregistrement…" : "Enregistrer"}
        </Button>}
      </div>
    </form>
  </Modal>;
}
