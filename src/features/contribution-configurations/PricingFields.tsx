"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import { getMemberCategory } from "@/lib/api/member-categories";
import type { Pricing } from "@/types/contribution-configurations";
import { fieldClass, formatMinor, parseMinor, pricingLabels } from "./presentation";
import ReferencePicker, { referenceLabel, type Reference } from "./ReferencePicker";

export interface PriceInput {
  mode: Pricing["mode"] | "";
  currencyCode: string | null;
  amount: string;
  rates: { categoryId: string; amount: string }[];
}
export function inputFromPrice(price: Pricing | null, digits?: number): PriceInput {
  const show = (amount: number) => digits === undefined ? "" : formatMinor(amount, digits);
  return { mode: price?.mode ?? "", currencyCode: price?.currencyCode ?? null,
    amount: price?.mode === "FIXED" && price.amountMinor !== null ? show(price.amountMinor) : "",
    rates: price?.mode === "BY_CATEGORY" ? price.rates.map(rate => ({ categoryId: rate.categoryId, amount: show(rate.amountMinor) })) : [] };
}
export function priceFromInput(input: PriceInput, digits?: number): Pricing | null {
  const { mode, currencyCode } = input;
  const amount = (value: string) => {
    const result = digits === undefined || !currencyCode ? null : parseMinor(value, digits);
    if (result === null) throw new Error("Saisissez un montant strictement positif et compatible avec la précision de la devise.");
    return result;
  };
  if (mode === "FIXED") return { mode, currencyCode, amountMinor: input.amount.trim() ? amount(input.amount) : null };
  if (mode === "BY_CATEGORY") return { mode, currencyCode, rates: input.rates.filter(rate => rate.amount.trim()).map(rate => ({
    categoryId: rate.categoryId, amountMinor: amount(rate.amount),
  })) };
  if (mode === "FREE") return { mode, currencyCode };
  return null;
}

function RateReference({ org, id, entry, canRead }: { org: string; id: string; entry?: Reference; canRead: boolean }) {
  const [reference, setReference] = useState(entry);
  const [check, setCheck] = useState(false);
  const [failure, setFailure] = useState(false);
  useEffect(() => {
    if (!check) return;
    const controller = new AbortController();
    void getMemberCategory(org, id, controller.signal).then(
      result => { if (!controller.signal.aborted) setReference(result); },
      () => { if (!controller.signal.aborted) setFailure(true); },
    );
    return () => controller.abort();
  }, [org, id, check]);
  return <div className="min-w-0 break-all text-sm">
    {reference ? referenceLabel(reference) : "Catégorie · " + id}
    {!reference && canRead && !check && <button className="ml-2 text-ikbs-primary underline" type="button" onClick={() => setCheck(true)}>Vérifier la catégorie</button>}
    {failure && <span className="ml-2">Référence non accessible</span>}
  </div>;
}

export default function PricingFields({ org, value, onChange, required, disabled, currency, digits, canReadCategories, mismatch, reset, recorded }: {
  org: string; value: PriceInput; onChange: (value: PriceInput) => void; required: boolean | null; disabled: boolean;
  currency?: string | null; digits?: number; canReadCategories: boolean; mismatch: boolean; reset: () => void; recorded: Pricing | null;
}) {
  const [picking, setPicking] = useState(false);
  const [references, setReferences] = useState<Record<string, Reference>>({});
  const unavailable = new Set(value.rates.map(rate => rate.categoryId));
  const canEditAmount = !disabled && !mismatch && !!currency && digits !== undefined;
  const showSaved = !canEditAmount && digits === undefined;
  const recordedRates = new Map(recorded?.mode === "BY_CATEGORY" ? recorded.rates.map(rate => [rate.categoryId, rate.amountMinor]) : []);
  const amountField = (label: string, amount: string, change: (amount: string) => void, minor?: number | null) =>
    <label className="grid min-w-0 gap-1 text-sm">{label}
      {showSaved && minor != null ? <span>{minor} unités mineures ({recorded?.currencyCode ?? "devise à définir"})</span> :
        <input type="text" inputMode="decimal" className={fieldClass} maxLength={26} disabled={!canEditAmount} value={amount}
          aria-invalid={!!amount.trim() && digits !== undefined && parseMinor(amount, digits) === null}
          onChange={event => change(event.target.value)} />}
      {amount.trim() && digits !== undefined && parseMinor(amount, digits) === null && <span className="text-sm text-red-600 dark:text-red-400">
        Montant positif, {digits} décimale{digits > 1 ? "s" : ""} maximum et au plus 10¹² unités mineures.</span>}
    </label>;

  return <section className="space-y-4">
    <h2 className="text-lg font-semibold">Tarification</h2>
    <p>Devise de l’organisation : {currency ?? "indisponible"}{digits !== undefined && " · " + digits + " décimale(s)"}</p>
    {mismatch && <div className="space-y-2">
      <p role="alert">La devise du tarif diffère de la devise actuelle. Les montants restent exprimés dans leur devise d’origine.</p>
      {!disabled && !!currency && <Button type="button" variant="outline" onClick={reset}>Repartir avec la devise actuelle et vider les montants</Button>}
    </div>}
    <label className="grid gap-1 text-sm">Mode de tarification
      <select className={fieldClass} disabled={disabled || mismatch} value={value.mode} onChange={event => {
        const mode = event.target.value as PriceInput["mode"];
        onChange({ ...value, mode, currencyCode: currency ?? null });
      }}>
        <option value="">À définir</option>
        {Object.entries(pricingLabels).map(([mode, label]) => <option key={mode} value={mode} disabled={mode === "FREE" && required !== false}>{label}</option>)}
      </select>
    </label>
    {value.mode === "FREE" && <p role={required === true ? "alert" : undefined}>{required === true
      ? "Le montant libre est réservé aux cotisations facultatives. Choisissez un autre tarif ou rendez la cotisation facultative."
      : "Le montant est laissé au choix du cotisant."}</p>}
    {value.mode === "FIXED" && amountField("Montant par occurrence", value.amount, amount => onChange({ ...value, amount }),
      recorded?.mode === "FIXED" ? recorded.amountMinor : null)}
    {value.mode === "BY_CATEGORY" && <>
      <p className="text-sm text-ikbs-muted">Un membre sans catégorie ou une catégorie sans tarif n’a aucun montant implicite. Les lignes dont le montant est vide restent locales.</p>
      <ul className="space-y-2">
        {value.rates.map((rate, index) => <li key={rate.categoryId} className="grid gap-2 rounded-lg border border-ikbs-border p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
          <RateReference org={org} id={rate.categoryId} canRead={canReadCategories} entry={references[rate.categoryId]} />
          {amountField("Montant par occurrence", rate.amount, amount => onChange({ ...value,
            rates: value.rates.map((item, i) => i === index ? { ...item, amount } : item) }), recordedRates.get(rate.categoryId))}
          {!disabled && !mismatch && <Button type="button" variant="outline" onClick={() => onChange({
            ...value, rates: value.rates.filter(item => item.categoryId !== rate.categoryId),
          })}>Retirer</Button>}
        </li>)}
      </ul>
      {!disabled && !mismatch && canReadCategories && <Button type="button" variant="outline" disabled={value.rates.length >= 200}
        onClick={() => setPicking(open => !open)}>{picking ? "Fermer le catalogue" : "Ajouter une catégorie"}</Button>}
      {!canReadCategories && <p className="text-sm">Le droit de consulter les catégories est requis pour en sélectionner.</p>}
      {picking && !disabled && !mismatch && canReadCategories && value.rates.length < 200 && <ReferencePicker org={org} kind="category"
        activeOnly unavailable={unavailable} onSelect={reference => {
          if (unavailable.has(reference.id)) return;
          setReferences(previous => ({ ...previous, [reference.id]: reference }));
          onChange({ ...value, rates: [...value.rates, { categoryId: reference.id, amount: "" }] });
          setPicking(false);
        }} />}
    </>}
  </section>;
}
