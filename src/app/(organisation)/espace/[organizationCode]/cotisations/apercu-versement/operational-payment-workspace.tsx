"use client";

import { useEffect, useState, type FormEvent } from "react";
import PaymentPreviewDemo, { type RecipePreview } from "@/app/demo/versements/payment-preview-demo";
import IndividualContributions from "@/features/members/components/IndividualContributions";
import { individualContributionRead } from "@/lib/api/individual-contributions";
import { useSession } from "@/components/auth/SessionProvider";
import { WorkspaceUnavailable } from "@/components/auth/WorkspaceAccess";
import { ApiError, apiClient } from "@/lib/api/client";
import { listMembers, type DirectoryMember } from "@/lib/api/members";
import { canOpenPayments, canPreparePayments, canReadMemberDirectory, findWorkspace } from "@/lib/auth/workspaces";

const pageSize = 15;
const field = "rounded-lg border border-ikbs-border bg-ikbs-card px-3 py-2";
const button = "rounded-lg border border-ikbs-border px-3 py-2 disabled:opacity-50";
const statusLabel = { ACTIVE: "Actif", INACTIVE: "Inactif", SUSPENDED: "Suspendu", ARCHIVED: "Archivé" };

function MemberPreview({ organization, member }: { organization: string; member: string }) {
  const [result, setResult] = useState<RecipePreview | string>();
  const endpoint = "/organizations/" + encodeURIComponent(organization) + "/members/" + encodeURIComponent(member) +
    "/contributions/payments/preview";
  useEffect(() => {
    const controller = new AbortController();
    void apiClient<Omit<RecipePreview, "endpoint">>(endpoint, { signal: controller.signal }).then(
      data => { if (!controller.signal.aborted) setResult({ ...data, endpoint }); },
      (error: unknown) => {
        if (!controller.signal.aborted) setResult(error instanceof ApiError && error.status === 404
          ? "L’aperçu de versement est indisponible pour ce membre." : "Impossible de lire les soldes et les moyens de paiement.");
      },
    );
    return () => controller.abort();
  }, [endpoint]);
  if (typeof result === "string") return <p role="alert">{result}</p>;
  return result ? <PaymentPreviewDemo recipe={result} operational /> : <p role="status">Chargement des obligations…</p>;
}

function Directory({ organization, previewAvailable, canReadObligations }: {
  organization: string; previewAvailable: boolean; canReadObligations: boolean;
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [member, setMember] = useState("");
  const [result, setResult] = useState<{ page: number; query: string; items: DirectoryMember[]; total: number } | string>();
  const current = typeof result === "object" && result.query === query && result.page === page ? result : undefined;
  const selected = current?.items.find(item => item.id === member);
  useEffect(() => {
    const controller = new AbortController();
    void listMembers(organization, page, pageSize, query, controller.signal).then(
      data => { if (!controller.signal.aborted) setResult({ page, query, ...data }); },
      () => { if (!controller.signal.aborted) setResult("Impossible de charger l’annuaire des membres."); },
    );
    return () => controller.abort();
  }, [organization, page, query]);
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(String(new FormData(event.currentTarget).get("search") ?? "").trim());
    setPage(1);
    setMember("");
  }
  return <div className="space-y-4">
    <form onSubmit={search} className="flex flex-wrap items-end gap-2">
      <label className="grid gap-1">Rechercher un membre
        <input name="search" className={field} placeholder="Nom, prénom ou code membre" maxLength={100} />
      </label>
      <button type="submit" className={button}>Rechercher</button>
    </form>
    {typeof result === "string" ? <p role="alert">{result}</p> : !current ? <p role="status">Chargement des membres…</p> :
      current.items.length ? <>
        <label className="grid gap-1">Membre
          <select value={member} onChange={event => setMember(event.target.value)} className={field}>
            <option value="">Choisir un membre</option>
            {current.items.map(item => <option key={item.id} value={item.id}>{item.firstName} {item.lastName} · {item.code}</option>)}
          </select>
        </label>
        <nav aria-label="Pagination des membres" className="flex gap-3">
          <button type="button" className={button} disabled={page === 1} onClick={() => { setMember(""); setPage(page - 1); }}>Précédent</button>
          <span>Page {page}</span>
          <button type="button" className={button} disabled={page * pageSize >= current.total} onClick={() => { setMember(""); setPage(page + 1); }}>Suivant</button>
        </nav>
      </> : <p>Aucun membre trouvé.</p>}
    {selected && <>
      <section className="rounded-xl border border-ikbs-border bg-ikbs-card p-4" aria-label="Membre sélectionné">
        <h2 className="font-semibold">{selected.firstName} {selected.lastName}</h2>
        <p className="text-sm text-ikbs-muted">{selected.code} · {statusLabel[selected.status]}</p>
      </section>
      {canReadObligations
        ? <IndividualContributions key={selected.id} org={organization} member={selected.id} canReadCategory={false} obligationsOnly />
        : <p role="status">Votre compte ne dispose pas du droit de consulter les cotisations individuelles.</p>}
      {previewAvailable && <MemberPreview key={selected.id} organization={organization} member={selected.id} />}
    </>}
  </div>;
}

export default function OperationalPaymentWorkspace({ code }: { code: string }) {
  const { profile } = useSession();
  const workspace = findWorkspace(profile, code);
  if (!workspace || !canOpenPayments(workspace.permissions)) {
    return <WorkspaceUnavailable kind="local" />;
  }
  const canReadDirectory = canReadMemberDirectory(workspace.permissions);
  const previewEnabled = profile.operationalCapabilities?.paymentPreview === true;
  const canPrepare = canPreparePayments(workspace.permissions);
  const canReadObligations = workspace.permissions.includes(individualContributionRead);
  return <section className="mx-auto max-w-6xl space-y-4 px-4 py-6">
    <h1 className="text-2xl font-semibold">Versements</h1>
    {!previewEnabled && <p role="status">L’aperçu de versement est indisponible dans cet environnement.</p>}
    {previewEnabled && !canPrepare && <p role="status">Votre compte ne peut pas préparer de versement.</p>}
    {canReadDirectory
      ? <Directory key={profile.user.id + ":" + workspace.id} organization={workspace.id} canReadObligations={canReadObligations} previewAvailable={previewEnabled && canPrepare} />
      : <p role="status">Votre compte ne dispose pas du droit de sélection dans l’annuaire.</p>}
  </section>;
}
