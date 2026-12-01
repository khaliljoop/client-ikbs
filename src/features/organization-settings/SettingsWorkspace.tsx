"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useSession } from "@/components/auth/SessionProvider";
import { WorkspaceUnavailable } from "@/components/auth/WorkspaceAccess";
import Button from "@/components/ui/Button";
import ConfirmModal from "@/components/ui/modal/ConfirmModal";
import { useToast } from "@/components/ui/toast/ToastProvider";
import { ApiError } from "@/lib/api/client";
import { readSettings, readSupportedCurrencies, saveSettings } from "@/lib/api/organization-settings";
import { findWorkspace, organizationSettingsManage, organizationSettingsRead } from "@/lib/auth/workspaces";
import type { OrganizationSettings, SupportedCurrency } from "@/types/organization-settings";
import { settingsChanges, settingsError, settingsSuccess, toInput, validTimeZone, type SettingsInput } from "./presentation";
import { SettingsForm } from "./SettingsForm";
import { SettingsHistory } from "./SettingsHistory";

function SettingsEditor({ id, canManage, onSaved }: { id: string; canManage: boolean; onSaved: () => void }) {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<OrganizationSettings>();
  const [input, setInput] = useState<SettingsInput>({ currencyCode: "", timeZone: "" });
  const [currencies, setCurrencies] = useState<SupportedCurrency[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [readRequired, setReadRequired] = useState(false);
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const scope = useRef<AbortController | null>(null);
  const pending = useRef(false);
  const refreshPending = useRef(false);

  useEffect(() => {
    const request = new AbortController();
    scope.current = request;
    void Promise.all([readSettings(id, request.signal), readSupportedCurrencies(id, request.signal)]).then(([current, catalog]) => {
      if (!request.signal.aborted) {
        setSettings(current);
        setInput(toInput(current));
        setCurrencies(catalog.items);
      }
    }, (failure: unknown) => { if (!request.signal.aborted) setError(settingsError(failure)); });
    return () => request.abort();
  }, [id]);

  async function reload() {
    const signal = scope.current?.signal;
    if (!signal || pending.current || refreshPending.current) return;
    refreshPending.current = true;
    setReading(true);
    setError("");
    try {
      const [fresh, catalog] = await Promise.all([readSettings(id, signal), readSupportedCurrencies(id, signal)]);
      if (signal.aborted) return;
      setSettings(fresh);
      setCurrencies(catalog.items);
      setInput((previous) => {
        const freshInput = toInput(fresh);
        const prior = settings && toInput(settings);
        return {
          currencyCode: prior && !fresh.currencyLocked && previous.currencyCode !== prior.currencyCode ? previous.currencyCode : freshInput.currencyCode,
          timeZone: prior && previous.timeZone !== prior.timeZone ? previous.timeZone : freshInput.timeZone,
        };
      });
      setReadRequired(false);
    } catch (failure) {
      if (!signal.aborted) setError(settingsError(failure));
    } finally {
      refreshPending.current = false;
      if (!signal.aborted) setReading(false);
    }
  }

  const changes = settings ? settingsChanges(settings, input) : {};
  const canSave = !readRequired && Object.keys(changes).length > 0;

  async function commit() {
    const signal = scope.current?.signal;
    if (!settings || !canManage || !canSave || !signal || pending.current || refreshPending.current) return;
    pending.current = true;
    setSaving(true);
    setConfirm(false);
    setError("");
    setNotice("");
    try {
      const saved = await saveSettings(id, { version: settings.version, ...changes }, signal);
      if (signal.aborted) return;
      setSettings(saved);
      setInput(toInput(saved));
      const message = settingsSuccess(changes);
      setNotice(message);
      showToast({ type: "success", message, duration: 7000 });
      onSaved();
      try {
        const fresh = await readSettings(id, signal);
        if (!signal.aborted) {
          setSettings(fresh);
          setInput(toInput(fresh));
        }
      } catch (failure) {
        if (!signal.aborted) {
          setReadRequired(true);
          setError("Les paramètres ont été enregistrés, mais leur relecture a échoué. " + settingsError(failure));
        }
      }
    } catch (failure) {
      if (!signal.aborted) {
        setError(settingsError(failure));
        if (failure instanceof ApiError && ["ORGANIZATION_SETTINGS_VERSION_CONFLICT", "ORGANIZATION_CURRENCY_LOCKED"].includes(failure.code)) {
          setReadRequired(true);
        }
      }
    } finally {
      pending.current = false;
      if (!signal.aborted) setSaving(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings || !canSave || pending.current) return;
    if ((settings.timeZone && !input.timeZone.trim()) || (changes.timeZone && !validTimeZone(changes.timeZone))) {
      setError("Saisissez un identifiant de fuseau horaire IANA valide.");
      return;
    }
    if (changes.timeZone && settings.timeZone) {
      setConfirm(true);
      return;
    }
    void commit();
  }

  return <div className="space-y-4">
    {notice && readRequired && <p className="text-sm font-medium">{notice}</p>}
    {error && <p role="alert" className="rounded-lg border border-red-500/40 p-3 text-sm">{error}</p>}
    {(readRequired || !settings && error) && <Button variant="outline" disabled={reading || saving} onClick={() => void reload()}>
      {reading ? "Chargement…" : "Recharger les paramètres"}
    </Button>}
    {settings ? <SettingsForm settings={settings} input={input} currencies={currencies} canManage={canManage}
      busy={saving || reading || readRequired} canSave={canSave} change={setInput} save={submit}
      cancel={() => { setInput(toInput(settings)); setError(""); setNotice(""); }} />
      : !error && <p role="status">Chargement des paramètres…</p>}
    {confirm && settings?.timeZone && changes.timeZone && <ConfirmModal open title="Modifier le fuseau horaire"
      confirmLabel="Confirmer la modification"
      message={`Ancien fuseau : ${settings.timeZone}. Nouveau fuseau : ${changes.timeZone}. Les dates historiques déjà enregistrées seront conservées. Les prochaines opérations utiliseront le nouveau fuseau horaire.`}
      onClose={() => setConfirm(false)} onConfirm={() => void commit()} />}
  </div>;
}

const tabs = [{ id: "settings", label: "Paramètres" }, { id: "history", label: "Historique" }] as const;
type Tab = typeof tabs[number]["id"];

function SettingsTabs({ id, code, name, canManage }: { id: string; code: string; name: string; canManage: boolean }) {
  const [selected, setSelected] = useState<Tab>("settings");
  const [revision, setRevision] = useState(0);
  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? "settings" : event.key === "End" ? "history" : selected === "settings" ? "history" : "settings";
    setSelected(next);
    document.getElementById("settings-tab-" + next)?.focus();
  }
  return <section className="min-w-0 space-y-5">
    <header>
      <h1 className="text-2xl font-bold">Paramètres de l’organisation</h1>
      <p className="mt-1 text-sm text-ikbs-muted">{name} · {code}</p>
    </header>
    <div role="tablist" aria-label="Paramètres de l’organisation" className="flex gap-2 border-b border-ikbs-border">
      {tabs.map(({ id: tab, label }) => <button key={tab} type="button" role="tab" id={"settings-tab-" + tab}
        aria-controls={"settings-panel-" + tab} aria-selected={selected === tab} tabIndex={selected === tab ? 0 : -1}
        onClick={() => setSelected(tab)} onKeyDown={navigate}
        className={"border-b-2 px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ikbs-primary " +
          (selected === tab ? "border-ikbs-primary text-ikbs-primary" : "border-transparent text-ikbs-muted")}>{label}</button>)}
    </div>
    <div id="settings-panel-settings" role="tabpanel" aria-labelledby="settings-tab-settings" hidden={selected !== "settings"}>
      <SettingsEditor key={String(canManage)} id={id} canManage={canManage} onSaved={() => setRevision((value) => value + 1)} />
    </div>
    <div id="settings-panel-history" role="tabpanel" aria-labelledby="settings-tab-history" hidden={selected !== "history"}>
      {selected === "history" && <SettingsHistory key={revision} organizationId={id} />}
    </div>
  </section>;
}

export default function SettingsWorkspace({ code }: { code: string }) {
  const { profile } = useSession();
  const workspace = findWorkspace(profile, code);
  if (!workspace || !workspace.permissions.includes(organizationSettingsRead)) return <WorkspaceUnavailable kind="local" />;
  return <SettingsTabs key={profile.user.id + ":" + workspace.id} id={workspace.id} code={workspace.code} name={workspace.name}
    canManage={workspace.permissions.includes(organizationSettingsManage)} />;
}
