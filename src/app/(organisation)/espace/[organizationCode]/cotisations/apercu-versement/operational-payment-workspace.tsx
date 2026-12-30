"use client";

import { useEffect, useState, type FormEvent } from "react";
import PaymentForm, { type PaymentContext } from "@/features/contribution-payments/PaymentForm";
import PaymentHistoryPanel from "@/features/contribution-payments/PaymentHistoryPanel";
import IndividualContributions from "@/features/members/components/IndividualContributions";
import { individualContributionRead } from "@/lib/api/individual-contributions";
import { useSession } from "@/components/auth/SessionProvider";
import { WorkspaceUnavailable } from "@/components/auth/WorkspaceAccess";
import { ApiError, apiClient } from "@/lib/api/client";
import { getMember, listMembers, type DirectoryMember } from "@/lib/api/members";
import { canConfirmPayments, canOpenPayments, canPreparePayments, canReadMemberDirectory, findWorkspace } from "@/lib/auth/workspaces";

const pageSize = 15;
const field = "rounded-lg border border-ikbs-border bg-ikbs-card px-3 py-2";
const button = "rounded-lg border border-ikbs-border px-3 py-2 disabled:opacity-50";
const statusLabel = { ACTIVE: "Actif", INACTIVE: "Inactif", SUSPENDED: "Suspendu", ARCHIVED: "Archivé" };

function MemberPreview({ organization, member, canConfirm, recoveryScope, onSaved, onLock }: {
  organization: string; member: string; canConfirm: boolean; recoveryScope: string; onSaved: () => void; onLock: (value: boolean) => void;
}) {
  const [result, setResult] = useState<PaymentContext | string>();
  const endpoint = paymentEndpoint(organization, member) + "/preview";
  useEffect(() => {
    const controller = new AbortController();
    void apiClient<Omit<PaymentContext, "endpoint">>(endpoint, { signal: controller.signal }).then(
      data => { if (!controller.signal.aborted) setResult({ ...data, endpoint }); },
      (error: unknown) => {
        if (!controller.signal.aborted) setResult(error instanceof ApiError && error.status === 404
          ? "L’aperçu de versement est indisponible pour ce membre." : "Impossible de lire les soldes et les moyens de paiement.");
      },
    );
    return () => controller.abort();
  }, [endpoint]);
  async function reload() {
    try {
      const data = await apiClient<Omit<PaymentContext, "endpoint">>(endpoint);
      setResult({ ...data, endpoint });
    } finally {
      onSaved();
    }
  }
  if (typeof result === "string") return <p role="alert">{result}</p>;
  return result ? <PaymentForm recipe={result} canConfirm={canConfirm} reload={reload} onSubmissionLock={onLock} recoveryScope={recoveryScope} operational />
    : <p role="status">Chargement des obligations…</p>;
}

function paymentEndpoint(organization: string, member: string) {
  return "/organizations/" + encodeURIComponent(organization) + "/members/" + encodeURIComponent(member) + "/contributions/payments";
}

function SelectedMember({ organization, member, canReadObligations, previewAvailable, canConfirm, recoveryScope, canReadHistory, onLock }: {
  organization: string; member: DirectoryMember; canReadObligations: boolean; previewAvailable: boolean;
  canConfirm: boolean; recoveryScope: string; canReadHistory: boolean; onLock: (value: boolean) => void;
}) {
  const [revision, setRevision] = useState(0);
  return <>
    <section className="rounded-xl border border-ikbs-border bg-ikbs-card p-4" aria-label="Membre sélectionné">
      <h2 className="font-semibold">{member.firstName} {member.lastName}</h2>
      <p className="text-sm text-ikbs-muted">{member.code} · {statusLabel[member.status]}</p>
    </section>
    {canReadObligations && <IndividualContributions key={revision} org={organization} member={member.id} canReadCategory={false} obligationsOnly />}
    {previewAvailable && member.status === "ACTIVE" &&
      <MemberPreview organization={organization} member={member.id} canConfirm={canConfirm} recoveryScope={recoveryScope} onLock={onLock}
        onSaved={() => setRevision(value => value + 1)} />}
    {canReadHistory && <PaymentHistoryPanel key={revision} endpoint={paymentEndpoint(organization, member.id)} />}
  </>;
}

function Directory({ organization, initialMember, ...access }: {
  organization: string; initialMember?: string; previewAvailable: boolean; canReadObligations: boolean;
  canConfirm: boolean; recoveryScope: string; canReadHistory: boolean;
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [member, setMember] = useState(initialMember ?? "");
  const [direct, setDirect] = useState<DirectoryMember | string>();
  const [locked, setLocked] = useState(false);
  const [result, setResult] = useState<{ page: number; query: string; items: DirectoryMember[]; total: number } | string>();
  const current = typeof result === "object" && result.query === query && result.page === page ? result : undefined;
  const selected = current?.items.find(item => item.id === member) ??
    (typeof direct === "object" && direct.id === member ? direct : undefined);
  useEffect(() => {
    if (!initialMember) return;
    const controller = new AbortController();
    void getMember(organization, initialMember, controller.signal).then(
      value => { if (!controller.signal.aborted) setDirect(value); },
      () => { if (!controller.signal.aborted) setDirect("Impossible d’ouvrir la fiche de ce membre."); },
    );
    return () => controller.abort();
  }, [organization, initialMember]);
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
    if (locked) return;
    setQuery(String(new FormData(event.currentTarget).get("search") ?? "").trim());
    setPage(1);
    setMember("");
  }
  return <div className="space-y-4">
    <form onSubmit={search} className="flex flex-wrap items-end gap-2">
      <label className="grid gap-1">Rechercher un membre
        <input name="search" disabled={locked} className={field} placeholder="Nom, prénom ou code membre" maxLength={100} />
      </label>
      <button type="submit" disabled={locked} className={button}>Rechercher</button>
    </form>
    {typeof result === "string" ? <p role="alert">{result}</p> : !current ? <p role="status">Chargement des membres…</p> :
      current.items.length ? <>
        <label className="grid gap-1">Membre
          <select disabled={locked} value={member} onChange={event => setMember(event.target.value)} className={field}>
            <option value="">Choisir un membre</option>
            {selected && !current.items.some(item => item.id === selected.id) && <option value={selected.id}>{selected.firstName} {selected.lastName} · {selected.code}</option>}
            {current.items.map(item => <option key={item.id} value={item.id}>{item.firstName} {item.lastName} · {item.code}</option>)}
          </select>
        </label>
        <nav aria-label="Pagination des membres" className="flex gap-3">
          <button type="button" className={button} disabled={locked || page === 1} onClick={() => { setMember(""); setPage(page - 1); }}>Précédent</button>
          <span>Page {page}</span>
          <button type="button" className={button} disabled={locked || page * pageSize >= current.total} onClick={() => { setMember(""); setPage(page + 1); }}>Suivant</button>
        </nav>
      </> : <p>Aucun membre trouvé.</p>}
    {member === initialMember && typeof direct === "string" && <p role="alert">{direct}</p>}
    {selected && <SelectedMember key={selected.id} organization={organization} member={selected} {...access} onLock={setLocked} />}
  </div>;
}

export default function OperationalPaymentWorkspace({ code, initialMember }: { code: string; initialMember?: string }) {
  const { profile } = useSession();
  const workspace = findWorkspace(profile, code);
  if (!workspace || !canOpenPayments(workspace.permissions)) {
    return <WorkspaceUnavailable kind="local" />;
  }
  const canReadDirectory = canReadMemberDirectory(workspace.permissions);
  const previewEnabled = profile.operationalCapabilities?.paymentPreview === true;
  const canPrepare = canPreparePayments(workspace.permissions);
  const canConfirm = canConfirmPayments(workspace.permissions, profile.operationalCapabilities);
  const canReadHistory = profile.operationalCapabilities?.paymentHistory === true && workspace.permissions.includes("contributions.payments.read");
  const canReadObligations = workspace.permissions.includes(individualContributionRead);
  return <section className="mx-auto max-w-6xl space-y-4 px-4 py-6">
    <h1 className="text-2xl font-semibold">Versements</h1>
    {!previewEnabled && <p role="status">L’aperçu de versement est indisponible dans cet environnement.</p>}
    {previewEnabled && !canPrepare && <p role="status">Votre compte ne peut pas préparer de versement.</p>}
    {canReadDirectory
      ? <Directory key={[profile.user.id, workspace.id, initialMember, canConfirm, canReadHistory, previewEnabled, canPrepare, canReadObligations].join(":")} organization={workspace.id} initialMember={initialMember} canConfirm={canConfirm} recoveryScope={profile.user.id} canReadHistory={canReadHistory} canReadObligations={canReadObligations} previewAvailable={previewEnabled && canPrepare} />
      : <p role="status">Votre compte ne dispose pas du droit de sélection dans l’annuaire.</p>}
  </section>;
}
