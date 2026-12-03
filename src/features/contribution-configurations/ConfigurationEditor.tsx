"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import ConfirmModal from "@/components/ui/modal/ConfirmModal";
import { useToast } from "@/components/ui/toast/ToastProvider";
import { archiveConfiguration, createConfiguration, editConfiguration, readConfiguration, saveDraft } from "@/lib/api/contribution-configurations";
import { getContributionType } from "@/lib/api/contribution-types";
import { readSettings, readSupportedCurrencies } from "@/lib/api/organization-settings";
import type { Configuration, DraftRules } from "@/types/contribution-configurations";
import { ReadError, usePrivateRead } from "./PrivateRead";
import ReferencePicker, { referenceLabel, type Reference } from "./ReferencePicker";
import PricingFields, { inputFromPrice, priceFromInput, type PriceInput } from "./PricingFields";
import ScheduleFields from "./ScheduleFields";
import ConfigurationChecks from "./ConfigurationChecks";
import { configurationError, deadlineCompatible, draftRules, emptyRules, fieldClass, frequencies, maxCivil, minCivil,
  needsReload, pricingLabels, statuses } from "./presentation";

export interface ConfigurationAccess {
  org: string;
  href: string;
  canManage: boolean;
  canReadTypes: boolean;
  canReadCategories: boolean;
  settingsHref?: string;
}
const steps = ["Informations générales", "Périodicité et calendrier", "Tarification", "Vérification"];
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function useLeaveWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    const click = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest("a[href]");
      if (link && link.getAttribute("href")?.startsWith("/") && !window.confirm("Quitter le formulaire avec des modifications non enregistrées ?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);
}

function Editor({ access, initial }: { access: ConfigurationAccess; initial?: Configuration }) {
  const { org, href, canManage, canReadTypes, canReadCategories, settingsHref } = access;
  const { showToast } = useToast();
  const [record, setRecord] = useState(initial);
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [choice, setChoice] = useState<Reference>();
  const [picking, setPicking] = useState(false);
  const [rules, setRules] = useState<DraftRules>(() => initial ? draftRules(initial.draft) : emptyRules);
  const [price, setPrice] = useState<PriceInput>();
  const [step, setStep] = useState(0);
  const stepHeadings = useRef<(HTMLElement | null)[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState("");
  const [stale, setStale] = useState(false);
  const [archive, setArchive] = useState(false);
  const [resetPrice, setResetPrice] = useState(false);
  const scope = useRef<AbortController | null>(null);
  const pending = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    scope.current = controller;
    return () => controller.abort();
  }, []);
  const typeId = record?.contributionTypeId;
  const readType = useCallback(async (signal: AbortSignal) => typeId && canReadTypes ? getContributionType(org, typeId, signal) : undefined,
    [typeId, canReadTypes, org]);
  const type = usePrivateRead(readType);
  const loadSettings = useCallback(async (signal: AbortSignal) => {
    if (!settingsHref) return undefined;
    const settings = await readSettings(org, signal);
    const catalogue = await readSupportedCurrencies(org, signal);
    return { settings, catalogue: catalogue.items };
  }, [org, settingsHref]);
  const settingsRead = usePrivateRead(loadSettings);
  const settings = settingsRead.current?.data?.settings;
  const currency = settings?.currencyCode;
  const catalogue = settingsRead.current?.data?.catalogue;
  const digits = catalogue?.find(entry => entry.code === currency)?.minorUnitDigits;
  const originalPrice = record?.draft.pricing ?? null;
  const currentPrice = price ?? inputFromPrice(originalPrice, catalogue?.find(entry => entry.code === originalPrice?.currencyCode)?.minorUnitDigits);
  const mismatch = !!currentPrice.currencyCode && currency !== undefined && currentPrice.currencyCode !== currency;
  const changedRules = !equal(rules, record ? draftRules(record.draft) : emptyRules);
  const dirty = name.trim() !== (record?.name ?? "") || (description.trim() || null) !== (record?.description ?? null) ||
    (!record && !!choice) || changedRules || !!price;
  function selectStep(index: number) {
    setStep(index);
    window.requestAnimationFrame(() => stepHeadings.current[index]?.focus());
  }

  const editable = canManage && (!record || record.status === "DRAFT");
  useLeaveWarning(editable && dirty);

  async function run(action: "save" | "archive" | "reload") {
    const signal = scope.current?.signal;
    if (!signal || pending.current || !canManage || (action !== "reload" && (!editable || stale))) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setOutcome("");
    let persisted = record;
    let metadataSaved = false;
    let rulesSaved = false;
    try {
      if (action === "reload" && record) {
        const fresh = await readConfiguration(org, record.id, signal);
        if (signal.aborted) return;
        if (name.trim() === record.name) setName(fresh.name);
        if ((description.trim() || null) === record.description) setDescription(fresh.description ?? "");
        const prior = draftRules(record.draft);
        const next = draftRules(fresh.draft);
        for (const key of Object.keys(prior) as (keyof DraftRules)[]) {
          if (!equal(rules[key], prior[key])) Object.assign(next, { [key]: rules[key] });
        }
        setRules(next);
        setRecord(fresh);
        setStale(false);
        setOutcome("Dernière version relue. Vérifiez les données avant de confirmer.");
        return;
      }
      if (action === "archive" && record) {
        const archived = await archiveConfiguration(org, record.id, record.version, signal);
        if (signal.aborted) return;
        setRecord(archived);
        setName(archived.name);
        setDescription(archived.description ?? "");
        setRules(draftRules(archived.draft));
        setPrice(undefined);
        showToast({ type: "success", message: "Configuration archivée.", duration: 7000 });
        return;
      }
      if (!name.trim() || (!record && !choice)) throw new Error("Renseignez le libellé et choisissez un type actif.");
      if (rules.endDate && rules.startDate && rules.endDate < rules.startDate) throw new Error("La fin inclusive doit être égale ou postérieure au début.");
      if ([rules.startDate, rules.endDate].some(value => value && (value < minCivil || value > maxCivil))) throw new Error("La date civile est hors limites.");
      if (rules.paymentDeadlineRule && !deadlineCompatible(rules.frequency, rules.paymentDeadlineRule)) throw new Error("Choisissez une règle d’échéance et des valeurs compatibles.");
      if (currentPrice.mode === "FREE" && rules.required === true) throw new Error("Le montant libre exige une cotisation facultative.");
      if (price && mismatch) throw new Error("Confirmez la devise avant d’enregistrer les montants.");
      if (price?.currencyCode && settingsHref) {
        const fresh = await readSettings(org, signal);
        if (fresh.currencyCode !== price.currencyCode) {
          settingsRead.refresh();
          throw new Error("La devise a changé pendant l’édition. Vérifiez la tarification et choisissez la devise actuelle explicitement.");
        }
      }
      const nextRules = { ...rules, pricing: price ? priceFromInput(price, digits) : originalPrice };
      const metadata = { name: name.trim(), description: description.trim() || null };
      if (!persisted && choice) {
        persisted = await createConfiguration(org, { ...metadata, contributionTypeId: choice.id }, signal);
        metadataSaved = true;
      } else if (persisted && (metadata.name !== persisted.name || metadata.description !== persisted.description)) {
        persisted = await editConfiguration(org, persisted.id, { ...metadata, version: persisted.version }, signal);
        metadataSaved = true;
      }
      if (!persisted || signal.aborted) return;
      setRecord(persisted);
      setName(persisted.name);
      setDescription(persisted.description ?? "");
      if (!equal(nextRules, draftRules(persisted.draft))) {
        persisted = await saveDraft(org, persisted.id, nextRules, persisted.version, persisted.draft.draftVersion, signal);
        rulesSaved = true;
      }
      if (signal.aborted) return;
      setRecord(persisted);
      setRules(draftRules(persisted.draft));
      if (price?.mode !== "BY_CATEGORY" || price.rates.every(rate => !!rate.amount.trim())) setPrice(undefined);
      if (!metadataSaved && !rulesSaved) {
        setOutcome("Aucune modification à enregistrer. Les lignes sans montant restent locales.");
        return;
      }
      const message = "Brouillon enregistré.";
      setOutcome(message);
      showToast({ type: "success", message, duration: 7000 });
    } catch (failure) {
      if (signal.aborted) return;
      setError(failure instanceof Error && failure.constructor === Error ? failure.message : configurationError(failure));
      if (needsReload(failure)) setStale(true);
      if (metadataSaved && persisted) setOutcome(persisted.code + " : les informations générales sont enregistrées. Les règles restent à enregistrer.");
    } finally {
      pending.current = false;
      if (!signal.aborted) {
        setBusy(false);
        setArchive(false);
      }
    }
  }

  const selectedType = type.current?.data || choice;
  return <section className="min-w-0 space-y-4">
    <Link className="text-ikbs-primary underline" href={href}>Retour aux configurations</Link>
    <header>
      <h1 className="text-2xl font-bold">{record?.name ?? "Nouvelle configuration"}</h1>
      <p className="text-sm text-ikbs-muted">{record ? record.code + " · " + statuses[record.status] + " · Version " + record.version +
        " / brouillon " + record.draft.draftVersion : "Brouillon · Code attribué à l’enregistrement"}</p>
      {!editable && <p className="font-medium">Mode lecture seule.</p>}
    </header>
    {settingsHref && settingsRead.current?.error && <ReadError message={settingsRead.current.error} retry={settingsRead.refresh} />}
    {settings && (!settings.currencyCode || !settings.timeZone) && <div className="rounded-lg border border-ikbs-border p-3">
      <p>{!settings.currencyCode && "Devise manquante. La tarification chiffrée ne peut pas être vérifiée. "}
        {!settings.timeZone && "Fuseau manquant. Le calendrier ne peut pas être calculé."}</p>
      <Link className="text-ikbs-primary underline" href={settingsHref!}>Paramètres de l’organisation</Link>
    </div>}
    {!settingsHref && <p className="text-sm">La consultation de la devise et du fuseau exige l’accès aux paramètres de l’organisation.</p>}
    <nav aria-label="Étapes de configuration" className="flex flex-wrap gap-2">
      {steps.map((label, index) => <Button key={label} type="button" variant={step === index ? "primary" : "outline"}
        aria-current={step === index ? "step" : undefined} onClick={() => selectStep(index)} disabled={busy}>{index + 1}. {label}</Button>)}
    </nav>
    <div className="space-y-4 rounded-xl border border-ikbs-border bg-ikbs-card p-4 sm:p-6">
      <div tabIndex={-1} ref={element => { stepHeadings.current[0] = element; }} hidden={step !== 0} className="space-y-3">
        <h2 className="text-lg font-semibold">Informations générales</h2>
        <p className="break-all">Type de cotisation : {selectedType ? referenceLabel(selectedType) : record?.contributionTypeId ?? "À choisir"}</p>
        {selectedType?.status === "ARCHIVED" && <p role="status">Le type référencé est archivé. La référence historique est conservée.</p>}
        {type.current?.error && <ReadError message={type.current.error} retry={type.refresh} />}
        {!record && editable && canReadTypes && <Button type="button" variant="outline" disabled={busy}
          onClick={() => setPicking(value => !value)}>{picking ? "Fermer le catalogue" : "Choisir un type"}</Button>}
        {!record && !canReadTypes && <p>Le droit de consulter les types de cotisations est requis pour créer un brouillon.</p>}
        {picking && !record && canReadTypes && !busy && <ReferencePicker org={org} kind="type" activeOnly
          onSelect={value => { setChoice(value); setPicking(false); }} />}
        <label className="grid gap-1 text-sm">Libellé<input className={fieldClass} maxLength={100} value={name}
          disabled={!editable || busy} onChange={event => setName(event.target.value)} /></label>
        <label className="grid gap-1 text-sm">Description facultative<textarea className={fieldClass} maxLength={500} rows={3} value={description}
          disabled={!editable || busy} onChange={event => setDescription(event.target.value)} /></label>
      </div>
      <div tabIndex={-1} ref={element => { stepHeadings.current[1] = element; }} hidden={step !== 1}><ScheduleFields disabled={!editable || busy} values={rules} onChange={value => setRules(previous => ({ ...previous, ...value }))} /></div>
      <div tabIndex={-1} ref={element => { stepHeadings.current[2] = element; }} hidden={step !== 2}><PricingFields org={org} required={rules.required} value={currentPrice} onChange={setPrice}
        disabled={!editable || busy || (!!originalPrice && currentPrice.currencyCode !== null && digits === undefined && !mismatch)} currency={currency} digits={digits} mismatch={mismatch} recorded={originalPrice}
        canReadCategories={canReadCategories} reset={() => setResetPrice(true)} /></div>
      {step === 3 && <div tabIndex={-1} ref={element => { stepHeadings.current[3] = element; }} className="space-y-4">
        <h2 className="text-lg font-semibold">Résumé du brouillon</h2>
        <p>{name || "Libellé à définir"} · {rules.frequency ? frequencies[rules.frequency] : "Périodicité à définir"} ·
          {" "}{currentPrice.mode ? pricingLabels[currentPrice.mode] : "Tarif à définir"}</p>
        {record ? <ConfigurationChecks key={[record.id, record.version, record.draft.draftVersion].join(":")} org={org} record={record} dirty={dirty || stale} />
          : <p>Enregistrez le brouillon pour consulter la validation et le calendrier.</p>}
      </div>}
    </div>
    {editable && dirty && <p role="status" className="text-sm text-ikbs-muted">Modifications locales non enregistrées.</p>}
    {outcome && <p role="status">{outcome}</p>}
    {error && <p role="alert">{error}</p>}
    <div className="flex flex-wrap gap-2">
      {stale && <Button type="button" variant="outline" disabled={busy} onClick={() => void run("reload")}>Relire la dernière version</Button>}
      {editable && <Button type="button" disabled={busy || stale || !dirty || !name.trim() || (!record && !choice)}
        onClick={() => void run("save")}>{busy ? "Traitement…" : "Enregistrer le brouillon"}</Button>}
      {editable && record && <Button type="button" variant="outline" disabled={busy || stale} onClick={() => setArchive(true)}>Archiver la configuration</Button>}
      {record && !initial && <Link className="self-center text-ikbs-primary underline" href={href + "/" + record.id}>Ouvrir la fiche enregistrée</Link>}
    </div>
    {archive && record && <ConfirmModal open manageFocus danger title="Archiver la configuration" loading={busy}
      message={`Archiver « ${record.name} » ? L’archivage est définitif et conserve les informations historiques.`}
      confirmLabel="Confirmer l’archivage" onClose={() => { if (!pending.current) setArchive(false); }} onConfirm={() => run("archive")} />}
    {resetPrice && <ConfirmModal open manageFocus title="Utiliser la devise actuelle"
      message="Les montants devront être saisis à nouveau dans la devise actuelle. Les catégories sélectionnées seront conservées."
      confirmLabel="Vider les montants" onClose={() => setResetPrice(false)} onConfirm={() => {
        setPrice({ ...currentPrice, currencyCode: currency ?? null, amount: "", rates: currentPrice.rates.map(rate => ({ ...rate, amount: "" })) });
        setResetPrice(false);
      }} />}
  </section>;
}

export default function ConfigurationEditor({ access, id }: { access: ConfigurationAccess; id?: string }) {
  const read = useCallback(async (signal: AbortSignal) => id ? readConfiguration(access.org, id, signal) : undefined, [access.org, id]);
  const { current, refresh } = usePrivateRead(read);
  if (!id) return <Editor access={access} />;
  if (current?.error) return <ReadError message={current.error} retry={refresh} />;
  return current?.data ? <Editor initial={current.data} access={access} /> : <p role="status">Chargement de la configuration…</p>;
}
