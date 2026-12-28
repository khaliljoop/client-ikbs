"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "@/components/auth/SessionProvider";
import { WorkspaceUnavailable } from "@/components/auth/WorkspaceAccess";
import Button from "@/components/ui/Button";
import { nextPageSort } from "@/components/ui/table/paging-sort";
import DataTable from "@/components/ui/table/DataTable";
import { organisationRoutes } from "@/config/routes";
import { listConfigurations } from "@/lib/api/contribution-configurations";
import { contributionConfigurationsManage, contributionConfigurationsRead, contributionTypesRead, findWorkspace,
  memberCategoriesRead, organizationSettingsRead } from "@/lib/auth/workspaces";
import type { ConfigurationMetadata, ConfigurationQuery, ConfigurationStatus } from "@/types/contribution-configurations";
import ConfigurationEditor, { type ConfigurationAccess } from "./ConfigurationEditor";
import { ReadError, usePrivateRead } from "./PrivateRead";
import ReferencePicker, { referenceLabel, type Reference } from "./ReferencePicker";
import { fieldClass, statuses } from "./presentation";

function Catalogue({ access }: { access: ConfigurationAccess }) {
  const { org, href, canManage, canReadTypes } = access;
  const [query, setQuery] = useState<ConfigurationQuery>({ page: 1, limit: 10 });
  const [term, setTerm] = useState("");
  const [filterType, setFilterType] = useState<Reference>();
  const [picking, setPicking] = useState(false);
  const read = useCallback((signal: AbortSignal) => listConfigurations(org, query, signal), [org, query]);
  const { current, refresh } = usePrivateRead(read);
  const page = current?.data;
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const search = term.trim();
      setQuery(value => (value.search ?? "") === search ? value : { ...value, search, page: 1 });
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [term]);

  return <section className="min-w-0 space-y-4">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><h1 className="text-2xl font-bold">Configurations des cotisations</h1>
        <p className="text-sm text-ikbs-muted">Consultez les brouillons et les cotisations publiées de l’organisation.</p></div>
      {canManage && canReadTypes && <Link className="rounded-lg bg-ikbs-primary px-4 py-2 font-semibold text-white"
        href={href + "/nouvelle"}>Nouvelle configuration</Link>}
    </header>
    {!canManage && <p>Mode lecture seule.</p>}
    {canManage && !canReadTypes && <p>La création nécessite le droit de consulter les types de cotisations.</p>}
    <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
      event.preventDefault();
      setQuery(value => ({ ...value, search: term.trim(), page: 1 }));
    }}>
      <label className="grid min-w-0 flex-1 gap-1 text-sm">Rechercher par code, libellé ou description
        <input type="search" className={fieldClass} maxLength={100} value={term} onChange={event => setTerm(event.target.value)} /></label>
      <Button type="submit" variant="outline">Rechercher</Button>
      <label className="grid gap-1 text-sm">Statut<select className={fieldClass} value={query.status ?? ""}
        onChange={event => setQuery(value => ({ ...value, status: (event.target.value || undefined) as ConfigurationStatus | undefined, page: 1 }))}>
        <option value="">Tous les statuts</option>
        {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
    </form>
    <div className="flex flex-wrap items-center gap-2">
      {canReadTypes && <Button type="button" variant="outline" onClick={() => setPicking(value => !value)}>
        {picking ? "Fermer les types" : "Filtrer par type"}</Button>}
      {filterType && <><span>{referenceLabel(filterType)}</span><Button type="button" variant="outline" onClick={() => {
        setFilterType(undefined);
        setQuery(value => ({ ...value, contributionTypeId: undefined, page: 1 }));
      }}>Effacer le filtre de type</Button></>}
      <Button type="button" variant="outline" onClick={refresh}>Actualiser</Button>
    </div>
    {picking && canReadTypes && <ReferencePicker org={org} kind="type" activeOnly={false} onSelect={reference => {
      setFilterType(reference);
      setQuery(value => ({ ...value, contributionTypeId: reference.id, page: 1 }));
      setPicking(false);
    }} />}
    {current?.error ? <ReadError message={current.error} retry={refresh} /> :
      <DataTable<ConfigurationMetadata> data={page?.items ?? []} rowKey={row => row.id} loading={!current}
        emptyMessage="Aucune configuration pour ces critères."
        columns={[
          { key: "code", sortable: true, label: "Code" },
          { key: "name", sortable: true, label: "Libellé", render: (_, row) => <span className="block max-w-48 whitespace-normal break-words">{row.name}</span> },
          { key: "contributionTypeId", label: "Référence du type", render: (_, row) =>
            filterType?.id === row.contributionTypeId ? referenceLabel(filterType) : row.contributionTypeId },
          { key: "status", sortable: true, label: "Statut", render: (_, row) => statuses[row.status] },
          { key: "updatedAt", sortable: true, label: "Dernière modification", render: (_, row) => new Intl.DateTimeFormat("fr", {
            dateStyle: "medium", timeStyle: "short",
          }).format(new Date(row.updatedAt)) },
          { key: "id", label: "Actions", render: (_, row) => <Link className="text-ikbs-primary underline" href={href + "/" + row.id}>
            {canManage && row.status === "DRAFT" ? "Ouvrir le brouillon" : "Consulter"}</Link> },
        ]}
        pagingSort={{ key: query.sort as undefined | keyof ConfigurationMetadata, order: query.order ?? "asc",
          onChange: (key) => setQuery((current) => ({ ...current, ...nextPageSort(current, String(key)), page: 1 })) }}
        pagination={page && { enabled: true, page: page.page, limit: page.limit, total: page.total, totalPages: page.totalPages,
          onPageChange: (page) => setQuery(value => ({ ...value, page: Math.min(100_000, Math.max(1, page)) })),
          onLimitChange: (limit) => setQuery(value => ({ ...value, page: 1, limit: Math.min(limit, 100) })),
        }} />}
  </section>;
}

export default function ConfigurationsWorkspace({ code, mode, id }: { code: string; mode: "list" | "new" | "detail"; id?: string }) {
  const { profile } = useSession();
  const workspace = findWorkspace(profile, code);
  if (!workspace?.permissions.includes(contributionConfigurationsRead)) return <WorkspaceUnavailable kind="local" />;
  const canManage = workspace.permissions.includes(contributionConfigurationsManage);
  const canReadTypes = workspace.permissions.includes(contributionTypesRead);
  const canReadCategories = workspace.permissions.includes(memberCategoriesRead);
  const settingsHref = workspace.permissions.includes(organizationSettingsRead) ? organisationRoutes.settings(workspace.code) : undefined;
  if (mode === "new" && !canManage) return <WorkspaceUnavailable kind="local" />;
  const access: ConfigurationAccess = { org: workspace.id, href: organisationRoutes.contributionConfigurations(workspace.code),
    canManage, canReadTypes, canReadCategories, settingsHref,
    canReadCommissions: workspace.permissions.includes("commissions.read"),
    generationHref: organisationRoutes.contributionGeneration(workspace.code),
    canPreview: workspace.permissions.includes("contributions.configurations.targeting.preview"),
    canPublish: canManage && workspace.permissions.includes("contributions.configurations.publish"),
    canPublishHistorically: workspace.permissions.includes("contributions.configurations.publish.historical"),
    canLifecycle: canManage && workspace.permissions.includes("contributions.configurations.lifecycle") };
  const key = [profile.user.id, profile.session.expiresAt, workspace.id, id, workspace.permissions.slice().sort().join(",")].join(":");
  return mode === "list" ? <Catalogue key={key} access={access} /> : <ConfigurationEditor key={key} id={id} access={access} />;
}
