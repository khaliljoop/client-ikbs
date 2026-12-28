"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import ConfirmModal from "@/components/ui/modal/ConfirmModal";
import { ApiError } from "@/lib/api/client";
import { useToast } from "@/components/ui/toast/ToastProvider";
import { archiveConfiguration, archivePublishedConfiguration, ceaseConfiguration, createConfiguration, editConfiguration,
  openRevisionDraft, publishConfiguration, readApplicationWindows, readConfiguration, reconcileConfiguration, saveDraft, saveTargeting } from "@/lib/api/contribution-configurations";
import { readSettings, readSupportedCurrencies } from "@/lib/api/organization-settings";
import type { Configuration, ConfigurationValidation, DraftRules, PublicationResult, Reconciliation, Targeting } from "@/types/contribution-configurations";
import { ReadError, usePrivateRead } from "./PrivateRead";
import { BusinessReference, BusinessReferences } from "./BusinessReferences";
import ReferencePicker, { referenceLabel, type Reference } from "./ReferencePicker";
import PricingFields, { inputFromPrice, priceFromInput, type PriceInput } from "./PricingFields";
import ScheduleFields from "./ScheduleFields";
import ConfigurationChecks from "./ConfigurationChecks";
import PublicationHistory, { applicationLabels, deadlineLabel, PriceSummary } from "./PublicationHistory";
import TargetingFields, { TargetPreview, TargetSummary } from "./TargetingFields";
import { targetingComplete } from "./targeting";
import { canOpenRevision, draftIssues, publicationActionFor, rulesVerified, type PublicationAction } from "./publication-policy";
import { configurationError, deadlineCompatible, draftRules, emptyRules, fieldClass, frequencies, maxCivil, minCivil,
  needsReload, issueMessage, statuses } from "./presentation";

export interface ConfigurationAccess {
  org: string;
  href: string;
  canManage: boolean;
  canReadTypes: boolean;
  canReadCategories: boolean;
  canReadCommissions: boolean;
  canPreview: boolean;
  canPublish: boolean;
  canPublishHistorically: boolean;
  canLifecycle: boolean;
  generationHref: string;
  settingsHref?: string;
}
const steps = ["Informations générales", "Périodicité et calendrier", "Tarification", "Ciblage des membres", "Vérification", "Publication"];
type LifecycleAction = "openRevision" | "cease" | "archivePublished" | "reconcile";
type Action = "save" | "archive" | "reload" | PublicationAction | LifecycleAction;
const confirmationLabels = {
  publish: "Publier la cotisation", reprogram: "Reprogrammer la cotisation", reactivate: "Réactiver la cotisation",
  cease: "Programmer la cessation", archivePublished: "Archiver la configuration publiée", reconcile: "Actualiser l’état d’application",
} as const;
type Confirmation = keyof typeof confirmationLabels;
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
  const [localTarget, setLocalTarget] = useState<Targeting | null | undefined>();
  const [preview, setPreview] = useState(false);
  const [validation, setValidation] = useState<ConfigurationValidation>();
  const [confirmation, setConfirmation] = useState<Confirmation>();
  const [historicalReason, setHistoricalReason] = useState("");
  const [historicalConfirmed, setHistoricalConfirmed] = useState(false);
  const [cessationDate, setCessationDate] = useState("");
  const [publishedResult, setPublishedResult] = useState<PublicationResult>();
  const [reconciliation, setReconciliation] = useState<Reconciliation>();
  const [historyRefresh, setHistoryRefresh] = useState(0);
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
  const historical = !!record && (record.status === "ACTIVE" || record.status === "INACTIVE" || record.status === "ARCHIVED" && record.draft.editing === false);
  const recordId = record?.id;
  const loadWindowState = useCallback((signal: AbortSignal) => historical && recordId
    ? readApplicationWindows(org, recordId, signal) : Promise.resolve(undefined), [org, historical, recordId]);
  const windowState = usePrivateRead(loadWindowState, historyRefresh);
  const application = windowState.current?.data?.applicationState;
  const latest = windowState.current?.data?.items[0];
  const savedTarget = record?.draft.targeting ?? null;
  const target = localTarget === undefined ? savedTarget : localTarget;
  const targetChanged = !equal(target, savedTarget);
  const changedRules = !equal(rules, record ? draftRules(record.draft) : emptyRules);
  const dirty = name.trim() !== (record?.name ?? "") || (description.trim() || null) !== (record?.description ?? null) ||
    (!record && !!choice) || changedRules || !!price || targetChanged;
  function selectStep(index: number) {
    setStep(index);
    window.requestAnimationFrame(() => stepHeadings.current[index]?.focus());
  }

  const editable = canManage && (!record || record.status === "DRAFT" ||
    (record.status === "ACTIVE" || record.status === "INACTIVE") && record.draft.editing === true);
  const metadataEditable = editable && (!record || record.status === "DRAFT");
  const canRevise = canOpenRevision(record, application, canManage, access.canLifecycle);
  const publicationAction = publicationActionFor(record, application, access.canPublish, access.canLifecycle);
  const hasPublicationPermission = application === "INTERRUPTED" ? access.canLifecycle : access.canPublish;
  const verifiedRules = rulesVerified(record, validation);
  const currentIssues = record && validation && validation.configurationVersion === record.version &&
    validation.draftVersion === record.draft.draftVersion ? draftIssues(record, validation) : undefined;
  const deadlineInvalid = !!currentIssues?.some(issue => issue.path === "paymentDeadlineRule") &&
    equal(rules.paymentDeadlineRule, record?.draft.paymentDeadlineRule);
  const historicalFirst = record?.status === "DRAFT" && verifiedRules && validation?.publicationMode === "HISTORICAL";
  const publicationBlock = busy ? "Une opération est en cours." :
    stale ? "Relisez la dernière version avant de publier." :
    dirty ? "Enregistrez les modifications avant de publier." :
    !savedTarget ? "Enregistrez un ciblage avant de publier." :
    currentIssues?.length ? "Corrigez les erreurs signalées par Fastify, puis vérifiez à nouveau les règles." :
    !verifiedRules ? "Vérifiez les règles de la version enregistrée avant de publier." :
    historicalFirst && !access.canPublishHistorically ? "Votre compte ne peut pas publier une première période passée." :
    historicalFirst && (!historicalReason.trim() || !historicalConfirmed) ? "Indiquez le motif et confirmez la publication historique." : undefined;
  const canConfirmPublication = !!publicationAction && !publicationBlock;
  function openDeadline() {
    setStep(1);
    window.requestAnimationFrame(() => document.getElementById("configuration-deadline-rule")?.focus());
  }
  const allowLifecycle = access.canLifecycle && historical && record?.status !== "ARCHIVED";
  const canCease = allowLifecycle && application === "APPLYING" && latest?.applicationState === "APPLYING" && record?.draft.frequency !== "ONE_TIME";
  const canArchivePublished = allowLifecycle && (application === "ENDED" || application === "INTERRUPTED" || application === "CANCELLED");
  useLeaveWarning(editable && dirty);

  async function run(action: Action) {
    const signal = scope.current?.signal;
    if (!signal || pending.current || !canManage || (action !== "reload" && stale)) return;
    if (!record && action !== "save" || action === "save" && !editable || action === "archive" && (!record || record.status !== "DRAFT") ||
        action === "openRevision" && !canRevise || action === "cease" && (!canCease || !cessationDate) ||
        action === "reconcile" && !allowLifecycle || action === "archivePublished" && !canArchivePublished ||
        (action === "publish" || action === "reprogram" || action === "reactivate") && (!canConfirmPublication || action !== publicationAction)) return;
    pending.current = true;
    setBusy(true);
    setError("");
    if (!publishedResult || action !== "reload") setOutcome("");
    let persisted = record;
    let metadataSaved = false;
    let rulesSaved = false;
    let targetingSaved = false;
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
        if (!targetChanged) setLocalTarget(undefined);
        setHistoryRefresh(value => value + 1);
        setStale(false);
        if (!publishedResult) setOutcome("Dernière version relue. Vérifiez les données avant de confirmer.");
        return;
      }
      if (record && action !== "save" && action !== "archive" && action !== "reload") {
        let next: Configuration | undefined;
        let message: string;
        if (action === "publish" || action === "reprogram" || action === "reactivate") {
          const result = await publishConfiguration(org, record, action, signal,
            historicalFirst ? { confirmed: true, reason: historicalReason.trim() } : undefined);
          if (signal.aborted) return;
          setPublishedResult(result);
          next = result.configuration;
          message = action === "reactivate" ? "Configuration réactivée." :
            action === "reprogram" ? "Cotisation ponctuelle reprogrammée." : "Cotisation publiée.";
          message += " Effet le " + result.window.startDate.split("-").reverse().join("/") +
            " · " + applicationLabels[result.applicationState] + ".";
        } else if (action === "openRevision") {
          next = await openRevisionDraft(org, record, signal);
          message = "Brouillon de révision ouvert.";
        } else if (action === "cease") {
          next = await ceaseConfiguration(org, record, cessationDate, signal);
          message = "Cessation programmée.";
        } else if (action === "archivePublished") {
          next = await archivePublishedConfiguration(org, record, signal);
          message = "Configuration publiée archivée.";
        } else {
          const result = await reconcileConfiguration(org, record.id, signal);
          if (signal.aborted) return;
          setReconciliation(result);
          message = "État d’application actualisé.";
        }
        if (signal.aborted) return;
        setOutcome(message);
        showToast({ type: "success", message, duration: 7000 });
        setHistoryRefresh(value => value + 1);
        const publication = action === "publish" || action === "reprogram" || action === "reactivate";
        if (publication && next) setRecord(next);
        if (!next || publication) {
          try {
            next = await readConfiguration(org, record.id, signal);
          } catch {
            if (!signal.aborted) {
              setError(publication ? "La publication est confirmée. La fiche n’a pas pu être relue." : "L’actualisation a réussi. La fiche n’a pas pu être relue.");
              setStale(true);
            }
            return;
          }
        }
        if (signal.aborted) return;
        setRecord(next);
        if (action === "openRevision") {
          setRules(draftRules(next.draft));
          setLocalTarget(undefined);
          setPrice(undefined);
          selectStep(1);
        }
        if (action !== "reconcile") setReconciliation(undefined);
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
      if (targetChanged && savedTarget && !targetingComplete(target)) {
        throw new Error("Choisissez un ciblage complet pour remplacer les références enregistrées.");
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
      } else if (metadataEditable && persisted && (metadata.name !== persisted.name || metadata.description !== persisted.description)) {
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
      if (targetChanged && targetingComplete(target)) {
        persisted = await saveTargeting(org, persisted, target, signal);
        if (signal.aborted) return;
        setRecord(persisted);
        setLocalTarget(undefined);
        targetingSaved = true;
      }
      if (price?.mode !== "BY_CATEGORY" || price.rates.every(rate => !!rate.amount.trim())) setPrice(undefined);
      if (!metadataSaved && !rulesSaved && !targetingSaved) {
        setOutcome("Aucune modification à enregistrer. Les lignes sans montant restent locales.");
        return;
      }
      const message = targetChanged && !targetingSaved ? "Brouillon enregistré. Complétez le ciblage pour l’enregistrer." : "Brouillon enregistré.";
      setOutcome(message);
      showToast({ type: "success", message, duration: 7000 });
    } catch (failure) {
      if (signal.aborted) return;
      const publication = action === "publish" || action === "reprogram" || action === "reactivate";
      const uncertain = publication && (!(failure instanceof ApiError) || (failure.status >= 500 && failure.code !== "CONTRIBUTION_PUBLICATION_INDEX_REQUIRED"));
      const message = uncertain ? "Résultat de publication indéterminé. Relisez la dernière version avant de réessayer."
        : failure instanceof Error && failure.constructor === Error ? failure.message : configurationError(failure);
      setError(message);
      if (publication) showToast({ type: "error", message, duration: 7000 });
      if (uncertain || needsReload(failure)) setStale(true);
      if (persisted && rulesSaved) setOutcome(persisted.code + " : les règles sont enregistrées. Le ciblage reste à enregistrer.");
      else if (persisted && metadataSaved) setOutcome(persisted.code + " : les informations générales sont enregistrées. Les règles restent à enregistrer.");
    } finally {
      pending.current = false;
      if (!signal.aborted) {
        setBusy(false);
        setArchive(false);
        setConfirmation(undefined);
      }
    }
  }

  const selectedType = typeId ? <BusinessReference kind="type" id={typeId} allowed={canReadTypes} /> : choice ? referenceLabel(choice) : "À choisir";
  return <section className="min-w-0 space-y-4">
    <Link className="text-ikbs-primary underline" href={href}>Retour aux configurations</Link>
    <header>
      <h1 className="text-2xl font-bold">{record?.name ?? "Nouvelle configuration"}</h1>
      <p className="text-sm text-ikbs-muted">{record ? record.code + " · " + statuses[record.status] + " · Version " + record.version +
        " / brouillon " + record.draft.draftVersion : "Brouillon · Code attribué à l’enregistrement"}</p>
      {application && <p className="text-sm">État d’application · {applicationLabels[application]}</p>}
      {record?.status !== "DRAFT" && record?.draft.editing && <p className="font-semibold">Brouillon de nouvelle révision · L’historique publié reste consultable ci-dessous.</p>}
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
        <p className="break-all">Type de cotisation : {selectedType}</p>
        {!record && editable && canReadTypes && <Button type="button" variant="outline" disabled={busy}
          onClick={() => setPicking(value => !value)}>{picking ? "Fermer le catalogue" : "Choisir un type"}</Button>}
        {!record && !canReadTypes && <p>Le droit de consulter les types de cotisations est requis pour créer un brouillon.</p>}
        {picking && !record && canReadTypes && !busy && <ReferencePicker org={org} kind="type" activeOnly
          onSelect={value => { setChoice(value); setPicking(false); }} />}
        <label className="grid gap-1 text-sm">Libellé<input className={fieldClass} maxLength={100} value={name}
          disabled={!metadataEditable || busy} onChange={event => setName(event.target.value)} /></label>
        <label className="grid gap-1 text-sm">Description facultative<textarea className={fieldClass} maxLength={500} rows={3} value={description}
          disabled={!metadataEditable || busy} onChange={event => setDescription(event.target.value)} /></label>
      </div>
      <div tabIndex={-1} ref={element => { stepHeadings.current[1] = element; }} hidden={step !== 1}><ScheduleFields deadlineInvalid={deadlineInvalid} frequencyLocked={!!record && record.status !== "DRAFT"} disabled={!editable || busy} values={rules} onChange={value => setRules(previous => ({ ...previous, ...value }))} /></div>
      <div tabIndex={-1} ref={element => { stepHeadings.current[2] = element; }} hidden={step !== 2}><PricingFields org={org} required={rules.required} value={currentPrice} onChange={setPrice}
        disabled={!editable || busy || (!!originalPrice && currentPrice.currencyCode !== null && digits === undefined && !mismatch)} currency={currency} digits={digits} mismatch={mismatch} recorded={originalPrice}
        canReadCategories={canReadCategories} reset={() => setResetPrice(true)} /></div>
      {step === 3 && <div tabIndex={-1} ref={element => { stepHeadings.current[3] = element; }} className="space-y-4">
        <h2 className="text-lg font-semibold">Ciblage des membres</h2>
        <TargetingFields org={org} value={target} onChange={setLocalTarget} disabled={!editable || busy} canReadCategories={canReadCategories}
          canReadCommissions={access.canReadCommissions} />
        {targetChanged && <p className="text-sm">Enregistrez le ciblage pour l’inclure dans l’aperçu.</p>}
        {record && savedTarget && access.canPreview && <Button type="button" variant="outline" onClick={() => setPreview(value => !value)}>
          {preview ? "Fermer l’aperçu du ciblage" : "Consulter l’aperçu du ciblage"}</Button>}
        {preview && record && savedTarget && access.canPreview &&
          <TargetPreview key={record.id + ":" + record.version + ":" + record.draft.draftVersion} org={org} record={record} canReadCategories={canReadCategories} />}
      </div>}
      {(step === 4 || step === 5) && <div tabIndex={-1} ref={element => { stepHeadings.current[step] = element; }} className="space-y-4">
        <h2 className="text-lg font-semibold">{step === 4 ? "Vérification des données enregistrées" : "Publication"}</h2>
        {record && <div className="space-y-1 rounded-lg border border-ikbs-border p-3 text-sm">
          <p>{record.code} · {record.name} · {selectedType}</p>
          <p>{record.draft.required === null ? "Caractère à définir" : record.draft.required ? "Obligatoire" : "Facultative"}
            {" · "}{record.draft.frequency ? frequencies[record.draft.frequency] : "Périodicité à définir"}</p>
          <p>{record.draft.startDate ?? "Début à définir"} → {record.draft.endDate ? record.draft.endDate + " (incluse)" : "Sans fin définie"}
            {" · "}{settings?.timeZone ?? "Fuseau non affiché"}</p>
          <p>Échéance · {deadlineLabel(record.draft.paymentDeadlineRule)}</p>
          <PriceSummary value={record.draft.pricing} canReadCategories={canReadCategories} digits={catalogue?.find(entry => entry.code === record.draft.pricing?.currencyCode)?.minorUnitDigits} />
          <TargetSummary value={savedTarget} canReadCategories={canReadCategories} canReadCommissions={access.canReadCommissions} />
        </div>}
        {record ? <ConfigurationChecks key={[record.id, record.version, record.draft.draftVersion].join(":")} org={org} record={record} dirty={dirty || stale} generationHref={record.status === "DRAFT" ? undefined : access.generationHref + "?" + new URLSearchParams({ configuration: record.id })} onVerified={setValidation} onDeadlineIssue={editable && !busy ? openDeadline : undefined} />
          : <p>Enregistrez le brouillon pour consulter la validation et le calendrier.</p>}
        {step === 5 && publicationAction && <div className="space-y-2">
          {historicalFirst && <p>La date de début est passée. La publication historique conserve les dates affichées et ne crée aucune dette.</p>}
          {historicalFirst && access.canPublishHistorically && <div className="grid gap-2">
            <label className="grid gap-1">Motif de la publication historique
              <textarea className={fieldClass} value={historicalReason} maxLength={500} onChange={event => setHistoricalReason(event.target.value)} />
            </label>
            <label className="flex gap-2"><input type="checkbox" checked={historicalConfirmed}
              onChange={event => setHistoricalConfirmed(event.target.checked)} /> Je confirme la publication de cette période historique</label>
          </div>}
          {historicalFirst && <Button type="button" variant="outline" onClick={() => selectStep(1)}>Revenir au calendrier</Button>}
          {publicationBlock && <p className="text-sm" role="status">{publicationBlock}</p>}
          <Button type="button" disabled={!canConfirmPublication || busy} onClick={() => setConfirmation(publicationAction)}>
            {historicalFirst ? "Publier historiquement" : confirmationLabels[publicationAction]}</Button>
        </div>}
        {step === 5 && !publicationAction && <p>{hasPublicationPermission ? "La publication est indisponible dans l’état actuel de la configuration." : "Votre compte n’a pas le droit de publier."}</p>}
      </div>}
    </div>
    {publishedResult && <section role="status" className="space-y-1 rounded-lg border border-ikbs-border p-3">
      <p>Révision {publishedResult.revision.number} publiée · {applicationLabels[publishedResult.applicationState]}.</p>
      {publishedResult.warningCoverage && <p>Échantillon actuel analysé · {publishedResult.warningCoverage.evaluated} fiche(s). Contrôle partiel.</p>}
      {publishedResult.warnings.map(warning => <p key={warning.code}>{issueMessage(warning.code)}</p>)}
    </section>}
    {historical && record && <>
      {windowState.current?.error && <ReadError message={windowState.current.error} retry={windowState.refresh} />}
      <PublicationHistory key={record.id + ":" + record.version + ":" + historyRefresh} org={org} id={record.id}
        canReadCategories={canReadCategories} canReadCommissions={access.canReadCommissions} />
      {(canRevise || allowLifecycle) && <section className="space-y-3 rounded-xl border border-ikbs-border p-4">
        <h2 className="text-lg font-semibold">Cycle de vie</h2>
        {canCease && <label className="grid w-fit gap-1 text-sm">Date de cessation (exclue)
          <input type="date" className={fieldClass} min={minCivil} max={maxCivil} value={cessationDate}
            disabled={busy} onChange={event => setCessationDate(event.target.value)} /></label>}
        <div className="flex flex-wrap gap-2">
          {canRevise && <Button type="button" variant="outline" disabled={busy || stale}
            onClick={() => void run("openRevision")}>Préparer une nouvelle révision</Button>}
          {canCease && <Button type="button" variant="outline" disabled={busy || stale || dirty || !cessationDate}
            onClick={() => setConfirmation("cease")}>{confirmationLabels.cease}</Button>}
          {canArchivePublished && <Button type="button" variant="outline" disabled={busy || stale || dirty}
            onClick={() => setConfirmation("archivePublished")}>{confirmationLabels.archivePublished}</Button>}
          {allowLifecycle && <Button type="button" variant="outline" disabled={busy || stale || dirty}
            onClick={() => setConfirmation("reconcile")}>{confirmationLabels.reconcile}</Button>}
        </div>
        {reconciliation && <p role="status">Au dernier contrôle, pour ce type · {reconciliation.active} en application, {reconciliation.scheduled} programmée(s).</p>}
      </section>}
    </>}
    {editable && dirty && <p role="status" className="text-sm text-ikbs-muted">Modifications locales non enregistrées.</p>}
    {outcome && <p role="status">{outcome}</p>}
    {error && <p role="alert">{error}</p>}
    <div className="flex flex-wrap gap-2">
      {stale && <Button type="button" variant="outline" disabled={busy} onClick={() => void run("reload")}>Relire la dernière version</Button>}
      {editable && <Button type="button" disabled={busy || stale || !dirty || !name.trim() || (!record && !choice)}
        onClick={() => void run("save")}>{busy ? "Traitement…" : "Enregistrer le brouillon"}</Button>}
      {editable && record?.status === "DRAFT" && <Button type="button" variant="outline" disabled={busy || stale} onClick={() => setArchive(true)}>Archiver la configuration</Button>}
      {record && !initial && <Link className="self-center text-ikbs-primary underline" href={href + "/" + record.id}>Ouvrir la fiche enregistrée</Link>}
    </div>
    {archive && record && <ConfirmModal open manageFocus danger title="Archiver la configuration" loading={busy}
      message={`Archiver « ${record.name} » ? L’archivage est définitif et conserve les informations historiques.`}
      confirmLabel="Confirmer l’archivage" onClose={() => { if (!pending.current) setArchive(false); }} onConfirm={() => run("archive")} />}
    {confirmation && <ConfirmModal open manageFocus title={historicalFirst && confirmation === "publish" ? "Publication historique" : confirmationLabels[confirmation]} loading={busy}
      message={confirmation === "cease" ? "La fenêtre se terminera avant le " + cessationDate + ". Les révisions et l’historique restent consultables." :
        confirmation === "archivePublished" ? "L’archivage est définitif. Les révisions et fenêtres sont conservées." :
        confirmation === "reconcile" ? "Fastify actualisera l’état selon les fenêtres enregistrées." :
        "La révision publiée devient immuable. Les fenêtres incompatibles sont refusées. Cette action ne génère aucune échéance individuelle." +
          (confirmation === "reactivate" ? " La nouvelle fenêtre ne rattrape pas les périodes inactives." :
            confirmation === "reprogram" ? " Cette action remplace la fenêtre ponctuelle programmée." : "")}
      danger={confirmation === "archivePublished"} confirmLabel="Confirmer"
      onClose={() => { if (!pending.current) setConfirmation(undefined); }} onConfirm={() => run(confirmation)} />}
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
  if (!id) return <BusinessReferences org={access.org}><Editor access={access} /></BusinessReferences>;
  if (current?.error) return <ReadError message={current.error} retry={refresh} />;
  return current?.data ? <BusinessReferences org={access.org}><Editor initial={current.data} access={access} /></BusinessReferences> : <p role="status">Chargement de la configuration…</p>;
}
