"use client";

import { useCallback, useState } from "react";
import Button from "@/components/ui/Button";
import { readTargetingPreview } from "@/lib/api/contribution-configurations";
import type { Configuration, Targeting } from "@/types/contribution-configurations";
import { fieldClass, issueMessage } from "./presentation";
import ReferencePicker from "./ReferencePicker";
import { BusinessReference, ReferencePage, useBusinessReferences } from "./BusinessReferences";
import { ReadError, usePrivateRead } from "./PrivateRead";
import { selectTarget, targetingModes } from "./targeting";

const catalogues = { BY_CATEGORY: "category", BY_COMMISSION: "commission", INDIVIDUAL: "member" } as const;

export function TargetSummary({ value, canReadCategories, canReadCommissions }: {
  value: Targeting | null; canReadCategories?: boolean; canReadCommissions?: boolean;
}) {
  if (!value) return <p>Ciblage à définir.</p>;
  const kind = value.mode === "ALL_MEMBERS" ? undefined : catalogues[value.mode];
  const allowed = kind === "category" ? !!canReadCategories : kind === "commission" ? !!canReadCommissions : true;
  return <>
    <p>{targetingModes[value.mode]}</p>
    {value.mode === "ALL_MEMBERS" ? <p className="text-sm text-ikbs-muted">La règle vise tous les membres admissibles au moment de son application.</p> :
      <ReferencePage key={value.ids.join(":")} ids={value.ids}>{id => kind && <BusinessReference id={id} kind={kind} allowed={allowed} />}</ReferencePage>}
  </>;
}

export default function TargetingFields({ org, value, onChange, canReadCategories, canReadCommissions, disabled }: {
  org: string; value: Targeting | null; onChange: (value: Targeting | null) => void;
  canReadCategories: boolean; canReadCommissions: boolean; disabled: boolean;
}) {
  const references = useBusinessReferences();
  const [opened, setOpened] = useState(false);
  if (disabled) return <TargetSummary value={value} canReadCategories={canReadCategories} canReadCommissions={canReadCommissions} />;
  const mode = value?.mode;
  const ids = value && "ids" in value ? value.ids : [];
  const kind = mode && mode !== "ALL_MEMBERS" ? catalogues[mode] : undefined;
  const authorized = kind === "category" ? canReadCategories : kind === "commission" ? canReadCommissions : true;
  return <div className="min-w-0 space-y-3">
    <label className="grid gap-1 text-sm">Mode de ciblage
      <select className={fieldClass} value={mode ?? ""} onChange={event => {
        const next = event.target.value as Targeting["mode"] | "";
        setOpened(false);
        onChange(next ? next === "ALL_MEMBERS" ? { mode: next } : { mode: next, ids: [] } : null);
      }}>
        <option value="">À définir</option>
        {Object.entries(targetingModes).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
      </select>
    </label>
    {mode === "ALL_MEMBERS" && <p>La population reste dynamique. L’admissibilité de chaque membre sera évaluée lors de l’application.</p>}
    {kind && value && "ids" in value && <>
      <p role="status">{ids.length} / 100 références sélectionnées.</p>
      {kind === "member" && <p className="text-sm text-ikbs-muted">Une fiche inactive ou suspendue peut être référencée. L’aperçu indique son admissibilité actuelle. Une fiche archivée ne peut pas être ajoutée.</p>}
      {kind === "category" && <p className="text-sm text-ikbs-muted">Les catégories ciblées définissent les membres concernés. Les tarifs se règlent à l’étape Tarification.</p>}
      {kind === "commission" && <p className="text-sm text-ikbs-muted">Fastify déduplique les participants communs et évalue leur situation actuelle.</p>}
      {ids.length > 0 && <ul className="space-y-2">{ids.map((id, index) => <li key={id} className="flex flex-wrap items-center gap-2">
        <BusinessReference id={id} kind={kind} allowed={authorized} lazy={index >= 20} />
        <Button type="button" variant="outline" aria-label={"Retirer la référence " + (index + 1)}
          onClick={() => onChange({ mode: value.mode, ids: ids.filter(item => item !== id) })}>Retirer</Button>
      </li>)}</ul>}
      {!authorized ? <p>Votre compte ne peut pas consulter ce catalogue. Les références enregistrées restent visibles par identifiant.</p> :
        <Button type="button" variant="outline" onClick={() => setOpened(current => !current)}>
          {opened ? "Fermer le catalogue de ciblage" : "Ajouter des références"}</Button>}
      {authorized && opened && <ReferencePicker org={org} kind={kind} activeOnly={kind !== "member"}
        unavailable={new Set(ids)} full={ids.length >= 100} onSelect={reference => {
          references.remember(kind, reference);
          onChange({ mode: value.mode, ids: selectTarget(ids, reference.id) });
        }} />}
    </>}
  </div>;
}

export function TargetPreview({ org, record, canReadCategories }: { org: string; record: Configuration; canReadCategories: boolean }) {
  const [before, setBefore] = useState<string>();
  const read = useCallback((signal: AbortSignal) => readTargetingPreview(org, record.id, signal, before), [org, record.id, before]);
  const { current, refresh } = usePrivateRead(read);
  const page = current?.data;
  return <div className="space-y-2 border-t border-ikbs-border pt-3">
    <h3 className="font-semibold">Aperçu du ciblage enregistré</h3>
    <p className="text-sm text-ikbs-muted">Situation actuelle. L’éligibilité historique est indéterminée.</p>
    {!current && <p role="status">Chargement de l’aperçu…</p>}
    {current?.error && <ReadError message={current.error} retry={refresh} />}
    {page && <>
      {page.items.length === 0 && <p>Aucun membre sur cette page.</p>}
      <ul className="space-y-2">{page.items.map(row => <li key={row.memberId} className="rounded-lg border border-ikbs-border p-2">
        <p className="break-all"><BusinessReference kind="member" id={row.memberId} allowed /> · {row.admissible ? "Admissible actuellement" : "Non admissible actuellement"}</p>
        <p className="break-all text-sm">{row.categoryId ? <BusinessReference kind="category" id={row.categoryId} allowed={canReadCategories} /> : "Catégorie manquante"}</p>
        {row.anomalies.length > 0 && <p className="text-sm">{row.anomalies.map(issueMessage).join(" · ")}</p>}
      </li>)}</ul>
    </>}
    <div className="flex flex-wrap gap-2">
      {before && <Button type="button" variant="outline" onClick={() => setBefore(undefined)}>Revenir au début</Button>}
      {page?.nextBefore && <Button type="button" variant="outline" onClick={() => setBefore(page.nextBefore ?? undefined)}>Page suivante du ciblage</Button>}
    </div>
  </div>;
}
