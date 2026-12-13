"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Archive, Eye, Pencil } from "lucide-react";
import { useSession } from "@/components/auth/SessionProvider";
import { WorkspaceUnavailable } from "@/components/auth/WorkspaceAccess";
import Button from "@/components/ui/Button";
import ConfirmModal from "@/components/ui/modal/ConfirmModal";
import Modal from "@/components/ui/modal/Modal";
import { nextPageSort } from "@/components/ui/table/paging-sort";
import DataTable from "@/components/ui/table/DataTable";
import { useToast } from "@/components/ui/toast/ToastProvider";
import { archiveMemberCategory, getMemberCategory, listMemberCategories } from "@/lib/api/member-categories";
import { memberCategoriesManage, memberCategoriesRead, memberCategoryAssignmentsRead, findWorkspace } from "@/lib/auth/workspaces";
import type { MemberCategory, MemberCategoryFilters, MemberCategoryPage } from "@/types/member-categories";
import MemberCategoryForm from "./MemberCategoryForm";
import { labels, categoryError } from "./presentation";
import { organisationRoutes } from "@/config/routes";
import CategoryMembers from "./CategoryMembers";

const date = new Intl.DateTimeFormat("fr", { dateStyle: "medium", timeStyle: "short" });
const field = "min-w-0 rounded-lg border border-ikbs-border bg-background px-3 py-2";

function Detail({ org, id, close, membersHref }: { org: string; id: string; close: () => void; membersHref?: string }) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ attempt: number; data?: MemberCategory; error?: string }>();
  const current = result?.attempt === attempt ? result : undefined;
  useEffect(() => {
    const controller = new AbortController();
    void getMemberCategory(org, id, controller.signal).then(
      (data) => { if (!controller.signal.aborted) setResult({ attempt, data }); },
      (error: unknown) => { if (!controller.signal.aborted) setResult({ attempt, error: categoryError(error) }); },
    );
    return () => controller.abort();
  }, [org, id, attempt]);
  return <Modal open manageFocus title="Détail de la catégorie" onClose={close}>
    {!current && <p role="status">Chargement de la catégorie…</p>}
    {current?.error && <div className="space-y-2">
      <p role="alert">{current.error}</p>
      <Button variant="outline" onClick={() => setAttempt((value) => value + 1)}>Relire la catégorie</Button>
    </div>}
    {current?.data && <dl className="grid gap-3 sm:grid-cols-2">
      {[
        ["Code", current.data.code], ["Libellé", current.data.name], ["Statut", labels[current.data.status]],
        ["Description", current.data.description ?? "Aucune description"],
        ["Création", date.format(new Date(current.data.createdAt))],
        ["Dernière modification", date.format(new Date(current.data.updatedAt))],
        ...(current.data.archivedAt ? [["Archivage", date.format(new Date(current.data.archivedAt))]] : []),
      ].map(([label, value]) => <div key={label} className="min-w-0">
        <dt className="font-medium text-ikbs-muted">{label}</dt>
        <dd className="whitespace-pre-wrap break-words">{value}</dd>
      </div>)}
    </dl>}
    {current?.data && membersHref && <CategoryMembers org={org} id={id} membersHref={membersHref} />}
  </Modal>;
}

type ReadResult = { filters: MemberCategoryFilters; revision: number; data?: MemberCategoryPage; error?: string };
function Register({ org, name, canManage, membersHref }: { org: string; name: string; canManage: boolean; membersHref?: string }) {
  const [filters, setFilters] = useState<MemberCategoryFilters>({ page: 1, limit: 10, search: "", status: "" });
  const [search, setSearch] = useState("");
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<ReadResult>();
  const [saved, setSaved] = useState(false);
  const [actionError, setActionError] = useState("");
  const [editing, setEditing] = useState<MemberCategory | null>();
  const [viewing, setViewing] = useState<string>();
  const [archiving, setArchiving] = useState<MemberCategory>();
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const scope = useRef<AbortController | null>(null);
  const { showToast } = useToast();
  const current = result?.filters === filters && result.revision === revision ? result : undefined;
  const data = current?.data;
  const refresh = () => setRevision((value) => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    scope.current = controller;
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const term = search.trim();
      setFilters((value) => value.search === term ? value : { ...value, search: term, page: 1 });
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [search]);
  useEffect(() => {
    const controller = new AbortController();
    void listMemberCategories(org, filters, controller.signal).then(
      (value) => {
        if (controller.signal.aborted) return;
        if (filters.page > 1 && filters.page > value.totalPages) {
          setFilters((current) => current === filters ? { ...current, page: Math.max(1, value.totalPages) } : current);
          return;
        }
        setResult({ filters, revision, data: value });
        setSaved(false);
      },
      (error: unknown) => { if (!controller.signal.aborted) setResult({ filters, revision, error: categoryError(error) }); },
    );
    return () => controller.abort();
  }, [org, filters, revision]);

  function afterMutation(message: string) {
    setSaved(true);
    refresh();
    showToast({ type: "success", message, duration: 7000 });
  }
  async function archive(record: MemberCategory) {
    const signal = scope.current?.signal;
    if (!signal || pending.current) return;
    pending.current = true;
    setBusy(true);
    setActionError("");
    try {
      await archiveMemberCategory(org, record.id, record.version, signal);
      if (!signal.aborted) afterMutation("Catégorie archivée avec succès.");
    } catch (error) {
      if (!signal.aborted) setActionError(categoryError(error));
    } finally {
      pending.current = false;
      if (!signal.aborted) {
        setArchiving(undefined);
        setBusy(false);
      }
    }
  }
  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = search.trim();
    setFilters((value) => value.search === term && value.page === 1 ? value : { ...value, search: term, page: 1 });
  }

  return <section className="min-w-0 space-y-4">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-sm font-medium text-ikbs-muted">Membres · {name}</p>
        <h1 className="text-2xl font-bold">Catégories des membres</h1>
        <p className="mt-1 text-sm text-ikbs-muted">{canManage ? "Gérez les catégories des membres de votre organisation." :
          "Consultez les catégories des membres de votre organisation."}</p>
      </div>
      {canManage && <Button type="button" onClick={() => { setActionError(""); setEditing(null); }}>Nouvelle catégorie</Button>}
    </header>
    {!canManage && <p className="rounded-lg border border-ikbs-border p-3 text-sm font-medium">Mode lecture seule.</p>}
    <form className="flex flex-wrap items-end gap-2" onSubmit={submitSearch}>
      <label className="grid min-w-0 basis-52 flex-1 gap-1 text-sm">Rechercher par code, libellé ou description
        <input type="search" name="search" maxLength={100} className={field} value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <Button type="submit" variant="outline">Rechercher</Button>
      <label className="grid gap-1 text-sm">Statut
        <select name="status" value={filters.status} className={field} onChange={(event) => {
          const value = event.target.value;
          setFilters((current) => ({ ...current, status: value === "ACTIVE" || value === "ARCHIVED" ? value : "", page: 1 }));
        }}>
          <option value="">Tous les statuts</option><option value="ACTIVE">Actifs</option><option value="ARCHIVED">Archivés</option>
        </select>
      </label>
    </form>
    {current?.error && <div className="space-y-2">
      <p role="alert">{saved && "La modification a été enregistrée. Actualisation du catalogue impossible. "}{current.error}</p>
      <Button variant="outline" onClick={refresh}>Relancer la lecture</Button>
    </div>}
    {actionError && <div className="space-y-2">
      <p role="alert">{actionError}</p>
      <Button variant="outline" onClick={() => { setActionError(""); refresh(); }}>Relire le catalogue</Button>
    </div>}
    {!current?.error && <DataTable<MemberCategory> data={data?.items ?? []} rowKey={(row) => row.id} loading={!current}
      emptyMessage={filters.search || filters.status ? "Aucune catégorie pour ces critères." : "Aucune catégorie enregistrée."}
      columns={[
        { key: "code", sortable: true, label: "Code" },
        { key: "name", sortable: true, label: "Libellé", render: (_, row) => <span className="block max-w-48 whitespace-normal break-words font-medium">{row.name}</span> },
        { key: "description", label: "Description", render: (_, row) => <span className="line-clamp-2 max-w-xs whitespace-normal break-words">{row.description ?? "—"}</span> },
        { key: "status", sortable: true, label: "Statut", render: (_, row) => labels[row.status] },
      ]}
      pagingSort={{ key: filters.sort as undefined | keyof MemberCategory, order: filters.order ?? "asc",
        onChange: (key) => setFilters((current) => ({ ...current, ...nextPageSort(current, String(key)), page: 1 })) }}
      pagination={data && { enabled: true, page: data.page, limit: data.limit, total: data.total, totalPages: data.totalPages,
        onPageChange: (page) => setFilters((value) => ({ ...value, page: Math.min(100_000, Math.max(1, page)) })),
        onLimitChange: (limit) => setFilters((value) => ({ ...value, limit: Math.min(100, limit), page: 1 })),
      }}
      actions={{ enabled: true, items: (row) => [
        { key: "detail", label: "Consulter la catégorie", icon: <Eye size={16} />, onClick: () => setViewing(row.id) },
        { key: "edit", label: "Modifier la catégorie", icon: <Pencil size={16} />, hidden: !canManage || row.status !== "ACTIVE",
          onClick: () => setEditing(row) },
        { key: "archive", label: "Archiver la catégorie", icon: <Archive size={16} />, danger: true,
          hidden: !canManage || row.status !== "ACTIVE", disabled: !!actionError, onClick: () => setArchiving(row) },
      ] }} />}
    {viewing && <Detail key={viewing} org={org} id={viewing} membersHref={membersHref} close={() => setViewing(undefined)} />}
    {canManage && editing !== undefined && <MemberCategoryForm key={editing?.id ?? "new"} org={org} initial={editing}
      onClose={() => { setEditing(undefined); refresh(); }} onSaved={() => {
        setEditing(undefined);
        afterMutation(editing ? "Catégorie modifiée avec succès." : "Catégorie créée avec succès.");
      }} />}
    {canManage && archiving && <ConfirmModal open manageFocus danger title="Archiver la catégorie" loading={busy}
      message={`Archiver « ${archiving.name} » ? Cette action est définitive. Les données et les références historiques seront conservées.`}
      confirmLabel="Confirmer l’archivage" onClose={() => { if (!pending.current) setArchiving(undefined); }} onConfirm={() => archive(archiving)} />}
  </section>;
}

export default function MemberCategoriesWorkspace({ code }: { code: string }) {
  const { profile } = useSession();
  const workspace = findWorkspace(profile, code);
  if (!workspace?.permissions.includes(memberCategoriesRead)) return <WorkspaceUnavailable kind="local" />;
  const canManage = workspace.permissions.includes(memberCategoriesManage);
  const membersHref = workspace.permissions.includes(memberCategoryAssignmentsRead) ? organisationRoutes.members(workspace.code) : undefined;
  return <Register key={[profile.user.id, workspace.id, canManage, membersHref].join(":")}
    org={workspace.id} name={workspace.name} canManage={canManage} membersHref={membersHref} />;
}
