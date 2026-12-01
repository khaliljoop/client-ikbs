"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import { readSettingsHistory } from "@/lib/api/organization-settings";
import type { SettingsEvent, SettingsValues } from "@/types/organization-settings";
import { currencyLabel, settingsError } from "./presentation";

const date = new Intl.DateTimeFormat("fr", { dateStyle: "medium", timeStyle: "short" });
const fields: Record<keyof SettingsValues, string> = { currencyCode: "Devise de référence", timeZone: "Fuseau horaire" };

function value(field: keyof SettingsValues, values: SettingsValues | null) {
  const current = values?.[field];
  return current ? (field === "currencyCode" ? currencyLabel(current) : current) : "Non configuré";
}

export function SettingsHistory({ organizationId }: { organizationId: string }) {
  const [cursor, setCursor] = useState<number>();
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState<{ cursor?: number; retry: number; items?: SettingsEvent[]; next?: number | null; error?: string }>();
  const visible = state?.cursor === cursor && state?.retry === retry ? state : undefined;

  useEffect(() => {
    const request = new AbortController();
    void readSettingsHistory(organizationId, request.signal, cursor).then((page) => {
      if (!request.signal.aborted) setState({ cursor, retry, items: page.items, next: page.nextBefore });
    }, (error: unknown) => {
      if (!request.signal.aborted) setState({ cursor, retry, error: settingsError(error) });
    });
    return () => request.abort();
  }, [organizationId, cursor, retry]);

  if (!visible) return <p role="status">Chargement de l’historique…</p>;
  if (visible.error) return <div className="space-y-2"><p role="alert">{visible.error}</p>
    <Button variant="outline" onClick={() => setRetry((value) => value + 1)}>Relancer la lecture</Button></div>;
  return <div className="space-y-4">
    {visible.items?.length ? <ol className="space-y-3">{visible.items.map((event) =>
      <li key={event.id} className="min-w-0 rounded-xl border border-ikbs-border p-4">
        <p className="font-medium"><time dateTime={event.occurredAt}>{date.format(new Date(event.occurredAt))}</time></p>
        <p className="mt-1 break-all text-sm text-ikbs-muted">{event.source === "MIGRATION" ? "Migration" : "Administration"}
          {event.actorIdentityId && <> · Auteur&nbsp;: {event.actorIdentityId}</>}</p>
        <ul className="mt-2 space-y-1 text-sm">{event.changedFields.map((field) =>
          <li key={field} className="break-words">{fields[field]}&nbsp;: {value(field, event.previousValues)} → {value(field, event.newValues)}</li>)}</ul>
      </li>)}</ol> : <p>Aucune modification enregistrée.</p>}
    <div className="flex flex-wrap gap-2">
      {cursor !== undefined && <Button variant="outline" onClick={() => setCursor(undefined)}>Première page</Button>}
      {visible.next != null && <Button variant="outline" onClick={() => setCursor(visible.next ?? undefined)}>Page suivante</Button>}
    </div>
  </div>;
}
