"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSession } from "@/components/auth/SessionProvider";
import { WorkspaceUnavailable } from "@/components/auth/WorkspaceAccess";
import Button from "@/components/ui/Button";
import DataTable from "@/components/ui/table/DataTable";
import Modal from "@/components/ui/modal/Modal";
import ConfirmModal from "@/components/ui/modal/ConfirmModal";
import { useToast } from "@/components/ui/toast/ToastProvider";
import { ApiError } from "@/lib/api/client";
import { changePaymentMethodStatus, getPaymentMethod, listPaymentMethods, savePaymentMethod,
  type MethodFilters, type MethodInput, type MethodPage, type MethodStatus, type PaymentMethod } from "@/lib/api/payment-methods";
import { findWorkspace, paymentMethodsRead, paymentMethodsCreate, paymentMethodsUpdate, paymentMethodsLifecycle } from "@/lib/auth/workspaces";

const labels: Record<MethodStatus, string> = { ACTIVE: "Actif", INACTIVE: "Inactif", ARCHIVED: "Archivé" };
const actions: Record<MethodStatus, string> = { ACTIVE: "Réactiver", INACTIVE: "Désactiver", ARCHIVED: "Archiver" };
const field = "w-full rounded-lg border border-ikbs-border bg-background px-3 py-2";
function message(error: unknown) {
  return error instanceof ApiError ? error.message : "Le catalogue est indisponible. Réessayez.";
}
type Panel =
  | { type: "detail"; id: string }
  | { type: "form"; method: PaymentMethod | null }
  | { type: "status"; method: PaymentMethod; next: MethodStatus };

function Detail({ org, id }: { org: string; id: string }) {
  const [data, setData] = useState<PaymentMethod>();
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    void getPaymentMethod(org, id, controller.signal).then(
      value => { if (!controller.signal.aborted) setData(value); },
      (failure: unknown) => { if (!controller.signal.aborted) setError(message(failure)); },
    );
    return () => controller.abort();
  }, [org, id]);
  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p role="status">Chargement…</p>;
  return <dl className="grid gap-3 sm:grid-cols-2">
    {[
      ["Code", data.code], ["Libellé", data.name], ["Statut", labels[data.status]],
      ["Référence externe", data.referenceRequired ? "Obligatoire" : "Facultative"], ["Description", data.description ?? "—"],
    ].map(([key, value]) => <div key={key} className="min-w-0">
      <dt className="font-medium text-ikbs-muted">{key}</dt><dd className="break-words">{value}</dd>
    </div>)}
  </dl>;
}

function Register({ org, name, permissions }: { org: string; name: string; permissions: readonly string[] }) {
  const [filters, setFilters] = useState<MethodFilters>({ page: 1, limit: 10, search: "", status: "" });
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ filters: MethodFilters; revision: number; data?: MethodPage; error?: string }>();
  const [panel, setPanel] = useState<Panel>();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const pending = useRef<AbortController | null>(null);
  const { showToast } = useToast();
  const current = result?.filters === filters && result.revision === revision ? result : undefined;
  const data = current?.data;
  const create = data?.writesEnabled === true && permissions.includes(paymentMethodsCreate);
  const update = data?.writesEnabled === true && permissions.includes(paymentMethodsUpdate);
  const lifecycle = data?.writesEnabled === true && permissions.includes(paymentMethodsLifecycle);
  const refresh = () => setRevision(n => n + 1);

  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    const controller = new AbortController();
    void listPaymentMethods(org, filters, controller.signal).then(
      value => {
        if (controller.signal.aborted) return;
        if (filters.page > 1 && filters.page > value.totalPages) {
          setFilters(previous => previous === filters ? { ...previous, page: Math.max(1, value.totalPages) } : previous);
        } else setResult({ filters, revision, data: value });
      },
      (error: unknown) => { if (!controller.signal.aborted) setResult({ filters, revision, error: message(error) }); },
    );
    return () => controller.abort();
  }, [filters, org, revision]);

  function open(next: Panel) {
    setActionError("");
    setPanel(next);
  }
  const close = () => { if (!pending.current) setPanel(undefined); };

  async function mutate(request: (signal: AbortSignal) => Promise<PaymentMethod>) {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setActionError("");
    try {
      await request(controller.signal);
      if (controller.signal.aborted) return;
      setPanel(undefined);
      refresh();
      showToast({ type: "success", message: "Moyen de paiement enregistré." });
    } catch (error) {
      if (!controller.signal.aborted) {
        if (panel?.type === "status") setPanel(undefined);
        setActionError(message(error));
        refresh();
      }
    } finally {
      if (!controller.signal.aborted) setBusy(false);
      pending.current = null;
    }
  }

  function save(event: FormEvent<HTMLFormElement>, method: PaymentMethod | null) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input: MethodInput = {
      name: String(form.get("name") ?? "").trim(),
      description: String(form.get("description") ?? "").trim() || null,
      referenceRequired: form.has("referenceRequired"),
    };
    void mutate(signal => savePaymentMethod(org, method, input, signal));
  }

  return <section className="min-w-0 space-y-4">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-sm text-ikbs-muted">Cotisations · {name}</p><h1 className="text-2xl font-bold">Moyens de paiement</h1></div>
      {create && <Button onClick={() => open({ type: "form", method: null })}>Nouveau moyen</Button>}
    </header>
    {data?.writesEnabled === false && <p role="status">Catalogue en lecture seule.</p>}
    <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
      event.preventDefault();
      const search = String(new FormData(event.currentTarget).get("search") ?? "").trim();
      setFilters(previous => ({ ...previous, page: 1, search }));
    }}>
      <label className="grid min-w-0 flex-1 basis-52 gap-1 text-sm">Rechercher par code, libellé ou description
        <input type="search" name="search" maxLength={100} className={field} />
      </label>
      <Button type="submit" variant="outline">Rechercher</Button>
      <label className="grid gap-1 text-sm">Statut
        <select className={field} value={filters.status} onChange={event => {
          const status = event.target.value as MethodFilters["status"];
          setFilters(previous => ({ ...previous, status, page: 1 }));
        }}>
          <option value="">Tous les statuts</option>
          {Object.entries(labels).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
        </select>
      </label>
    </form>
    {(current?.error || (actionError && panel?.type !== "form")) && <div role="alert" className="space-y-2">
      <p>{current?.error || actionError}</p><Button variant="outline" onClick={() => { setActionError(""); refresh(); }}>Relire le catalogue</Button>
    </div>}
    {!current?.error && <DataTable<PaymentMethod> data={data?.items ?? []} rowKey={row => row.id} loading={!current}
      emptyMessage={filters.search || filters.status ? "Aucun moyen pour ces critères." : "Aucun moyen de paiement enregistré."}
      columns={[
        { key: "code", label: "Code" },
        { key: "name", label: "Libellé", render: (_, row) => <span className="whitespace-normal break-words">{row.name}</span> },
        { key: "status", label: "Statut", render: (_, row) => labels[row.status] },
        { key: "referenceRequired", label: "Référence externe", render: (_, row) => row.referenceRequired ? "Obligatoire" : "Facultative" },
      ]}
      pagination={data && { enabled: true, page: data.page, limit: data.limit, total: data.total, totalPages: data.totalPages,
        onPageChange: page => setFilters(previous => ({ ...previous, page })),
        onLimitChange: limit => setFilters(previous => ({ ...previous, page: 1, limit })),
      }}
      actions={{ enabled: true, items: row => [
        { key: "detail", label: "Consulter", onClick: () => open({ type: "detail", id: row.id }) },
        ...(update && row.status !== "ARCHIVED" ? [{ key: "edit", label: "Modifier", onClick: () => open({ type: "form", method: row }) }] : []),
        ...(lifecycle && row.status === "ACTIVE" ? [{ key: "deactivate", label: actions.INACTIVE, onClick: () => open({ type: "status", method: row, next: "INACTIVE" }) }] : []),
        ...(lifecycle && row.status === "INACTIVE" ? [
          { key: "reactivate", label: actions.ACTIVE, onClick: () => open({ type: "status", method: row, next: "ACTIVE" }) },
          { key: "archive", label: actions.ARCHIVED, onClick: () => open({ type: "status", method: row, next: "ARCHIVED" }) },
        ] : []),
      ] }}
    />}
    {panel?.type === "detail" && <Modal open manageFocus title="Détail du moyen de paiement" onClose={close}>
      <Detail key={panel.id} org={org} id={panel.id} />
    </Modal>}
    {panel?.type === "form" && <Modal open manageFocus title={panel.method ? "Modifier le moyen" : "Nouveau moyen de paiement"} onClose={close}>
      <form key={panel.method?.id ?? "new"} onSubmit={event => save(event, panel.method)} className="space-y-4">
        <fieldset disabled={busy} className="space-y-4">
          <label className="grid gap-1">Libellé<input name="name" className={field} defaultValue={panel.method?.name} required maxLength={100} /></label>
          <label className="grid gap-1">Description facultative<textarea name="description" className={field} defaultValue={panel.method?.description ?? ""} maxLength={500} /></label>
          <label className="flex items-center gap-2"><input name="referenceRequired" type="checkbox" defaultChecked={panel.method?.referenceRequired} /> Exiger une référence externe</label>
        </fieldset>
        {actionError && <p role="alert">{actionError}</p>}
        <Button type="submit" disabled={busy}>{busy ? "Enregistrement…" : "Enregistrer"}</Button>
      </form>
    </Modal>}
    {panel?.type === "status" && <ConfirmModal open manageFocus loading={busy} danger={panel.next === "ARCHIVED"}
      title={actions[panel.next] + " le moyen de paiement"}
      message={panel.next === "ARCHIVED" ? "L’archivage est définitif. Le moyen reste consultable dans les archives." : actions[panel.next] + " « " + panel.method.name + " » ?"}
      confirmLabel={actions[panel.next]} onClose={close}
      onConfirm={() => mutate(signal => changePaymentMethodStatus(org, panel.method, panel.next, signal))}
    />}
  </section>;
}

export default function PaymentMethodsWorkspace({ code }: { code: string }) {
  const { profile } = useSession();
  const workspace = findWorkspace(profile, code);
  if (!workspace?.permissions.includes(paymentMethodsRead)) return <WorkspaceUnavailable kind="local" />;
  return <Register key={[profile.user.id, workspace.id, ...workspace.permissions.slice().sort()].join(":")}
    org={workspace.id} name={workspace.name} permissions={workspace.permissions} />;
}
