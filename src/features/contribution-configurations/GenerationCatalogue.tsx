"use client";

import { useCallback, useState } from "react";
import Button from "@/components/ui/Button";
import { useSession } from "@/components/auth/SessionProvider";
import { WorkspaceUnavailable } from "@/components/auth/WorkspaceAccess";
import { listConfigurations, readApplicationWindows, readConfiguration } from "@/lib/api/contribution-configurations";
import { contributionConfigurationsRead, contributionTypesRead, findWorkspace } from "@/lib/auth/workspaces";
import GenerationWorkspace from "./GenerationWorkspace";
import { fieldClass } from "./presentation";
import { ReadError, usePrivateRead } from "./PrivateRead";
import ReferencePicker, { referenceLabel, type Reference } from "./ReferencePicker";

function SelectedConfiguration({ org, id, year, canInspect, canExecute }: {
  org: string; id: string; year: number; canInspect: boolean; canExecute: boolean;
}) {
  const read = useCallback(async (signal: AbortSignal) => {
    const [configuration, windows] = await Promise.all([readConfiguration(org, id, signal), readApplicationWindows(org, id, signal)]);
    return { configuration, windows };
  }, [org, id]);
  const { current, refresh } = usePrivateRead(read);
  if (!current) return <p role="status">Vérification de la publication…</p>;
  if (current.error) return <ReadError message={current.error} retry={refresh} />;
  if (!current.data?.windows.items.length) return <p role="status">Aucune publication pour cette configuration.</p>;
  const { configuration, windows } = current.data;
  const startDate = windows.items.find(window => !window.cancelled && window.startDate.startsWith(String(year) + "-"))?.startDate ?? null;
  return <>
    <h2 className="font-semibold">{configuration.name} · {configuration.code}</h2>
    <GenerationWorkspace key={id + ":" + year} org={org} configuration={id} startDate={startDate} year={year}
      canInspect={canInspect} canExecute={canExecute} />
  </>;
}

function Catalogue({ org, initial, canReadTypes, canInspect, canExecute, readOnly }: {
  org: string; initial?: string; canReadTypes: boolean; canInspect: boolean; canExecute: boolean; readOnly: boolean;
}) {
  const [type, setType] = useState<Reference>();
  const [picking, setPicking] = useState(false);
  const [id, setId] = useState(initial ?? "");
  const [year, setYear] = useState(new Date().getFullYear());
  const [page, setPage] = useState(1);
  const read = useCallback((signal: AbortSignal) => listConfigurations(org,
    { page, limit: 20, contributionTypeId: type?.id }, signal), [org, page, type]);
  const { current, refresh } = usePrivateRead(read);
  const options = current?.data?.items.filter(item => item.status !== "DRAFT") ?? [];
  return <section className="min-w-0 space-y-4">
    <h1 className="text-2xl font-bold">Génération des cotisations</h1>
    {readOnly && <p role="status">Cet environnement est en lecture seule. La préparation et la confirmation sont verrouillées.</p>}
    <div className="flex flex-wrap items-end gap-3">
      {canReadTypes && <div className="space-y-1">
        <p>Type de cotisation</p>
        <Button type="button" variant="outline" onClick={() => setPicking(value => !value)}>{type ? referenceLabel(type) : "Tous les types"}</Button>
        {type && <Button type="button" variant="outline" onClick={() => { setType(undefined); setId(""); setPage(1); }}>Effacer le filtre</Button>}
      </div>}
      <label className="grid gap-1">Configuration publiée
        <select className={fieldClass} value={id} onChange={event => setId(event.target.value)} disabled={!current?.data}>
          <option value="">Choisir une configuration</option>
          {id && !options.some(item => item.id === id) && <option value={id}>Configuration sélectionnée</option>}
          {options.map(item => <option key={item.id} value={item.id}>{item.name} · {item.code}</option>)}
        </select>
      </label>
      <label className="grid gap-1">Année
        <input className={fieldClass} type="number" min={1900} max={9998} value={year || ""}
          onChange={event => setYear(event.target.valueAsNumber)} />
      </label>
      <p>Mode STANDARD</p>
    </div>
    {picking && <ReferencePicker org={org} kind="type" activeOnly={false} onSelect={selection => {
      setType(selection); setId(""); setPage(1); setPicking(false);
    }} />}
    {!current && <p role="status">Chargement des configurations…</p>}
    {current?.error && <ReadError message={current.error} retry={refresh} />}
    {current?.data && !options.length && <p>Aucune configuration publiée proposée sur cette page.</p>}
    {current?.data && current.data.totalPages > 1 && <nav aria-label="Pages des configurations" className="flex items-center gap-2">
      <Button type="button" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Précédente</Button>
      <span>Page {page}</span>
      <Button type="button" variant="outline" disabled={page >= current.data.totalPages} onClick={() => setPage(page + 1)}>Suivante</Button>
    </nav>}
    {id && year >= 1900 && year <= 9998 && <SelectedConfiguration key={id} org={org} id={id} year={year}
      canInspect={canInspect} canExecute={canExecute && !readOnly} />}
    <section className="space-y-2 border-t border-ikbs-border pt-4">
      <h2 className="text-lg font-semibold">Historique des générations</h2>
      <p className="text-sm text-ikbs-muted">La consultation de l’historique opérationnel n’est pas disponible dans cet espace.</p>
    </section>
  </section>;
}

export default function GenerationCatalogue({ code, initial }: { code: string; initial?: string }) {
  const { profile } = useSession();
  const workspace = findWorkspace(profile, code);
  if (!workspace?.permissions.includes(contributionConfigurationsRead)) return <WorkspaceUnavailable kind="local" />;
  return <Catalogue key={[profile.user.id, profile.session.expiresAt, workspace.id, initial].join(":")}
    org={workspace.id} initial={initial} readOnly={profile.operationalCapabilities?.readOnly === true}
    canReadTypes={workspace.permissions.includes(contributionTypesRead)}
    canInspect={workspace.permissions.includes("contributions.generation.preview")}
    canExecute={workspace.permissions.includes("contributions.generation.execute")} />;
}
