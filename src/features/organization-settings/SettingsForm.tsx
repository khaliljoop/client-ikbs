"use client";

import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import type { FormEvent } from "react";
import Button from "@/components/ui/Button";
import type { OrganizationSettings, SupportedCurrency } from "@/types/organization-settings";
import { currencyLabel, type SettingsInput } from "./presentation";

const fieldClass = "mt-2 block w-full rounded-lg border border-ikbs-border bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ikbs-primary";

export function SettingsForm({ settings, input, currencies, canManage, busy, canSave, change, save, cancel }: {
  settings: OrganizationSettings;
  input: SettingsInput;
  currencies: SupportedCurrency[];
  canManage: boolean;
  busy: boolean;
  canSave: boolean;
  change: (input: SettingsInput) => void;
  save: (event: FormEvent<HTMLFormElement>) => void;
  cancel: () => void;
}) {
  const CurrencyLockIcon = settings.currencyLocked ? LockKeyhole : LockKeyholeOpen;
  const currencyEditable = canManage && !settings.currencyLocked;
  const incomplete = !settings.currencyCode || !settings.timeZone;
  const zones = Array.from(new Set(["UTC", "Africa/Dakar", "Africa/Abidjan", "Africa/Conakry", "Africa/Kinshasa",
    "Europe/Paris", ...(Intl.supportedValuesOf?.("timeZone") ?? [])])).sort();

  return <form onSubmit={save} className="space-y-5">
    {incomplete && <p className="rounded-lg border border-ikbs-border p-3 text-sm text-ikbs-muted">
      {settings.version === 0 ? "Aucun paramètre n’a encore été configuré." : "La configuration est partielle."}
      {" "}Une devise et un fuseau peuvent être configurés séparément.
    </p>}
    {!canManage && <p className="rounded-lg border border-ikbs-border p-3 text-sm"><strong>Mode lecture seule.</strong>{" "}Vous pouvez consulter les paramètres et leur historique.</p>}
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="min-w-0 rounded-xl border border-ikbs-border p-4 sm:p-5" aria-labelledby="financial-settings">
        <h2 id="financial-settings" className="text-lg font-semibold">Paramètres financiers</h2>
        <p className="mt-3 inline-flex items-center gap-2 rounded-md border border-ikbs-border px-2.5 py-1 text-sm font-medium">
          <CurrencyLockIcon size={16} aria-hidden="true" />
          {settings.currencyLocked ? "Devise verrouillée" : "Devise modifiable"}
        </p>
        {currencyEditable ? <label className="mt-4 block text-sm font-medium" htmlFor="settings-currency">Devise de référence</label>
          : <p className="mt-4 text-sm font-medium">Devise de référence</p>}
        {currencyEditable ? <select id="settings-currency" className={fieldClass}
          value={input.currencyCode} onChange={(event) => change({ ...input, currencyCode: event.target.value })} disabled={busy}>
          <option value="" disabled={!!settings.currencyCode}>Devise non configurée</option>
          {currencies.map(({ code }) => <option key={code} value={code}>{currencyLabel(code)}</option>)}
        </select> : <p className="mt-2 text-sm" id="settings-currency">{settings.currencyCode ? currencyLabel(settings.currencyCode) : "Non configurée"}</p>}
        {settings.currencyLocked && <p className="mt-3 text-sm font-medium">Une utilisation financière de cette devise empêche désormais sa modification.</p>}
      </section>
      <section className="min-w-0 rounded-xl border border-ikbs-border p-4 sm:p-5" aria-labelledby="calendar-settings">
        <h2 id="calendar-settings" className="text-lg font-semibold">Calendrier de l’organisation</h2>
        {canManage ? <label className="mt-4 block text-sm font-medium" htmlFor="settings-zone">Fuseau horaire</label>
          : <p className="mt-4 text-sm font-medium">Fuseau horaire</p>}
        {canManage ? <>
          <input id="settings-zone" list="settings-zones" className={fieldClass} aria-describedby="settings-zone-help"
            placeholder="Rechercher un fuseau IANA" maxLength={100} value={input.timeZone} disabled={busy}
            onChange={(event) => change({ ...input, timeZone: event.target.value })} />
          <datalist id="settings-zones">{zones.map((zone) => <option key={zone} value={zone} />)}</datalist>
          <p id="settings-zone-help" className="mt-2 text-sm text-ikbs-muted">Exemple&nbsp;: Africa/Dakar.</p>
        </> : <p id="settings-zone" className="mt-2 break-words text-sm">{settings.timeZone ?? "Non configuré"}</p>}
      </section>
    </div>
    {canManage && <div className="flex flex-wrap justify-end gap-3">
      <Button type="button" variant="outline" onClick={cancel} disabled={busy ||
        (input.currencyCode === (settings.currencyCode ?? "") && input.timeZone === (settings.timeZone ?? ""))}>Annuler</Button>
      <Button type="submit" disabled={busy || !canSave}>{busy ? "Enregistrement…" : "Enregistrer"}</Button>
    </div>}
  </form>;
}
