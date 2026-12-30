"use client";

import Link from "next/link";
import { UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import MemberStatusActions from "./MemberStatusActions";
import MyCommissions from "./MyCommissions";
import OwnAccountEmailForm from "./OwnAccountEmailForm";
import OwnPasswordForm from "./OwnPasswordForm";
import OwnContactForm from "./OwnContactForm";
import MemberStatusHistory from "./MemberStatusHistory";
import StatusCorrections from "./StatusCorrections";
import MemberProofCorrections from "./MemberProofCorrections";
import type { ProofDomain } from "@/lib/api/member-proof-corrections";
import MemberForm from "./MemberForm";
import IndividualContributions from "./IndividualContributions";
import { individualContributionRead } from "@/lib/api/individual-contributions";
import ContributionStartBatch from "./ContributionStartBatch";
import ContributionStartForm from "./ContributionStartForm";
import MemberTemporaryPassword from "./MemberTemporaryPassword";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSession } from "@/components/auth/SessionProvider";
import { WorkspaceUnavailable } from "@/components/auth/WorkspaceAccess";
import DataTable from "@/components/ui/table/DataTable";
import { organisationRoutes } from "@/config/routes";
import { completeMemberAdmission, memberMutationError, getMember, listMembers, memberErrorMessage, type DirectoryMember, type MemberSort, type MemberDetail as MemberRecord } from "@/lib/api/members";
import { canConfirmPayments, canOpenPayments, canReadMemberDirectory, findWorkspace, memberCategoriesAssign, memberCategoriesRead, memberCategoryAssignmentsRead, organizationSettingsRead, rolesAssign } from "@/lib/auth/workspaces";

import MemberCategoryAssignmentPanel from "@/features/member-categories/MemberCategoryAssignmentPanel";

const statusLabels = { ACTIVE: "Actif", INACTIVE: "Inactif", SUSPENDED: "Suspendu", ARCHIVED: "Archivé" };

function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return <div className="space-y-2">
    <p role="alert">{message}</p>
    <button type="button" className="rounded-lg border px-4 py-2" onClick={retry}>Réessayer</button>
  </div>;
}

function MemberList({ organizationId, href, canWrite, canManageStatus, rolesHref, settingsHref, canRegularize }: {
  organizationId: string; href: string; canWrite: boolean; canManageStatus: boolean; rolesHref?: string; settingsHref?: string; canRegularize: boolean;
}) {
  const [showArchives, setShowArchives] = useState(false);
  const archived = canManageStatus && showArchives;
  const [adding, setAdding] = useState(false);
  const [regularizing, setRegularizing] = useState(false);
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<MemberSort>();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data: Awaited<ReturnType<typeof listMembers>> } |
    { key: string; error: string }>();
  const key = JSON.stringify([search, page, limit, attempt, archived, sort]);
  const current = result?.key === key ? result : undefined;
  const data = current && "data" in current ? current.data : undefined;

  useEffect(() => {
    const request = new AbortController();
    void listMembers(organizationId, page, limit, search, request.signal, archived ? "ARCHIVED" : undefined, sort).then(
      (data) => { if (!request.signal.aborted) setResult({ key, data }); },
      (error) => { if (!request.signal.aborted) setResult({ key, error: memberErrorMessage(error) }); },
    );
    return () => request.abort();
  }, [organizationId, search, page, limit, key, archived, sort]);

  function refreshList() {
    setPage(1);
    setAttempt((value) => value + 1);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(String(new FormData(event.currentTarget).get("search") ?? "").trim());
    setPage(1);
    setAttempt((value) => value + 1);
  }

  return <section className="min-w-0 space-y-4">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold">Membres</h1>
      {canRegularize && !archived && <button type="button" className="rounded-lg border px-4 py-2"
        onClick={() => setRegularizing(true)}>Régulariser des dates</button>}
      {canWrite && !archived && <button type="button" className="rounded-lg bg-ikbs-primary px-4 py-2 text-white"
        onClick={() => setAdding(true)}>Ajouter un membre</button>}
    </header>
    {canRegularize && regularizing && <ContributionStartBatch organizationId={organizationId}
      onClose={() => setRegularizing(false)} onSaved={refreshList} />}
    {canWrite && adding && <MemberForm organizationId={organizationId} settingsHref={settingsHref} onClose={() => setAdding(false)}
      onSaved={(member) => {
        setAdding(false);
        setAttempt((value) => value + 1);
        router.push(href + "/" + member.id);
      }} />}
    {canManageStatus && <label className="flex items-center gap-2 text-sm font-medium">
      <input type="checkbox" checked={archived} onChange={(event) => {
        setShowArchives(event.target.checked);
        setPage(1);
      }} />
      Afficher les archives
    </label>}
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
      <label className="grid flex-1 gap-1">
        <span className="text-sm font-medium">Rechercher par nom ou code</span>
        <input type="search" name="search" maxLength={100}
          className="min-w-0 rounded-lg border border-ikbs-border bg-ikbs-card px-3 py-2" />
      </label>
      <button type="submit" className="rounded-lg bg-ikbs-primary px-4 py-2 text-white">Rechercher</button>
    </form>
    {current && "error" in current
      ? <LoadError message={current.error} retry={() => setAttempt((value) => value + 1)} />
      : <DataTable<DirectoryMember>
          columns={[
            { key: "firstName", label: "Nom complet", sortable: true, render: (_, member) =>
              <Link className="inline-flex items-center gap-2 font-medium text-ikbs-primary hover:underline" href={href + "/" + member.id}>
                <UserRound size={18} aria-hidden="true" className="shrink-0" />
                {member.firstName} {member.lastName}
              </Link> },
            { key: "code", label: "Code", sortable: true },
            { key: "status", label: "Statut", sortable: true, render: (_, member) => statusLabels[member.status] },
            ...(!archived && (canManageStatus || rolesHref) ? [{
              key: "id" as const, label: "Actions", render: (_: string, member: DirectoryMember) =>
                <div className="flex flex-wrap items-center gap-2">
                  {canManageStatus && <MemberStatusActions organizationId={organizationId} member={member}
                    onSaved={refreshList} onRefresh={refreshList} />}
                  {rolesHref && member.status !== "ARCHIVED" && <Link className="font-medium text-ikbs-primary hover:underline"
                    href={rolesHref + "?" + new URLSearchParams({ memberId: member.id })}
                    aria-label={`Gérer les rôles de ${member.firstName} ${member.lastName} (${member.code})`}>Gérer les rôles</Link>}
                </div>,
            }] : []),
          ]}
          pagingSort={{ key: sort?.key ?? "id", order: sort?.order ?? "asc", onChange: (key) => {
            if (key !== "firstName" && key !== "code" && key !== "status") return;
            setPage(1);
            setSort(current => ({ key, order: current?.key === key && current.order === "asc" ? "desc" : "asc" }));
          } }}
          data={data?.items ?? []} loading={!current} rowKey={(member) => member.id}
          emptyMessage={search ? "Aucun membre ne correspond à cette recherche." : "Aucun membre à afficher."}
          pagination={data && { enabled: true, page, limit, total: data.total, onPageChange: setPage,
            onLimitChange: (size) => { setLimit(size); setPage(1); } }}
        />}
  </section>;
}

function MemberDetail({ organizationId, memberId, href, canWrite, canManageStatus, canInvite, canRegularize, canChangePassword, canInitializeHistory, accountEmail, categoryAccess, settingsHref, proofDomains, canReadContributions, paymentHref, canConfirmPayment }: {
  proofDomains: ProofDomain[];
  canReadContributions: boolean;
  paymentHref?: string;
  canConfirmPayment: boolean;
  categoryAccess?: { canAssign: boolean; settingsHref?: string };
  settingsHref?: string;
  canInitializeHistory: boolean; accountEmail: string | null | undefined; canChangePassword: boolean; canRegularize: boolean; canInvite: boolean; organizationId: string; memberId: string; href: string; canWrite: boolean; canManageStatus: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<"profile" | "contributions">("profile");
  const [admissionError, setAdmissionError] = useState<string>();
  const admissionPending = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<MemberRecord | string>();

  useEffect(() => {
    const request = new AbortController();
    void getMember(organizationId, memberId, request.signal).then(
      (member) => { if (!request.signal.aborted) setResult(member); },
      (error) => { if (!request.signal.aborted) setResult(memberErrorMessage(error)); },
    );
    return () => request.abort();
  }, [organizationId, memberId, attempt]);

  function refreshDetail() {
    setEditing(false);
    setResult(undefined);
    setAttempt((value) => value + 1);
  }

  const self = memberId === "me";
  const personal = (canWrite || self) && typeof result === "object" ? result.personal : undefined;

  return <section className="space-y-4">
    {!self && <Link className="font-medium text-ikbs-primary hover:underline" href={href}>Retour aux membres</Link>}
    {!result ? <p role="status">Chargement de la fiche…</p>
      : typeof result === "string" ? <LoadError message={result} retry={() => {
        setResult(undefined);
        setAttempt((value) => value + 1);
      }} />
      : <>
        <header className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-ikbs-border bg-ikbs-card p-5 sm:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <div aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-ikbs-primary/10 text-lg font-semibold text-ikbs-primary sm:size-16">
              <UserRound size={28} />
            </div>
            <div className="min-w-0 space-y-2">
              <h1 className="break-words text-xl font-bold sm:text-2xl">{result.firstName} {result.lastName}</h1>
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-mono text-ikbs-muted">{result.code}</span>
                <span className="rounded-full border border-ikbs-border px-2.5 py-0.5 font-medium">{statusLabels[result.status]}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
          {!self && paymentHref && <Link className="rounded-lg border border-ikbs-border px-4 py-2 font-medium hover:bg-ikbs-primary/5"
            href={paymentHref + "?membre=" + encodeURIComponent(result.id)}>{canConfirmPayment && result.status === "ACTIVE" ? "Effectuer un versement" : "Consulter les versements"}</Link>}
          {!self && personal && result.status !== "ARCHIVED" && <button type="button" className="rounded-lg border border-ikbs-border px-4 py-2 font-medium hover:bg-ikbs-primary/5"
            onClick={() => setEditing(true)}>Modifier</button>}
          {canManageStatus && <MemberStatusActions organizationId={organizationId} member={result}
            onSaved={refreshDetail} onRefresh={refreshDetail} />}
          </div>
        </header>
        {canReadContributions && <nav aria-label="Sections de la fiche membre" className="flex gap-2 border-b border-ikbs-border">
          <button type="button" aria-pressed={tab === "profile"} className="border-b-2 border-transparent px-4 py-2 aria-pressed:border-ikbs-primary aria-pressed:font-semibold" onClick={() => setTab("profile")}>Fiche membre</button>
          <button type="button" aria-pressed={tab === "contributions"} className="border-b-2 border-transparent px-4 py-2 aria-pressed:border-ikbs-primary aria-pressed:font-semibold" onClick={() => { setEditing(false); setTab("contributions"); }}>Cotisations</button>
        </nav>}
        {canReadContributions && tab === "contributions"
          ? <IndividualContributions key={result.id} org={organizationId} member={result.id} canReadCategory={Boolean(categoryAccess)} />
          : <>
        <section className="space-y-2 rounded-2xl border border-ikbs-border bg-ikbs-card p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Informations générales</h2>
          {personal && <p>Début des cotisations{" "}{result.contributionStart
            ? result.contributionStart.date.split("-").reverse().join("/") + (result.contributionStart.timeZone ? "" : " · En attente de validation")
            : "Non renseigné"}</p>}
          {!self && canRegularize && result.status !== "ARCHIVED" && !result.contributionStart?.timeZone &&
            <ContributionStartForm organizationId={organizationId} member={result} onSaved={setResult} />}
          <p>Date d’adhésion{" "}{result.joinedOn?.split("-").reverse().join("/") || "Non renseignée"}</p>
          {!result.joinedOn && <p className="text-sm text-ikbs-muted">La régularisation historique sera disponible ultérieurement.</p>}
        </section>
        {!self && personal && result.status !== "ARCHIVED" && editing && <MemberForm organizationId={organizationId} member={result}
          onClose={() => setEditing(false)} onSaved={(updated) => { setResult(updated); setEditing(false); }} />}
        {personal && <section className="space-y-4 rounded-2xl border border-ikbs-border bg-ikbs-card p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Informations personnelles</h2>
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {[
              ["Nom d’utilisateur", personal.username],
              ["Adresse e-mail de contact de cette organisation", personal.email],
              ["Téléphone", personal.phone],
              ["Adresse", personal.address],
              ["Sexe", personal.gender === "FEMALE" ? "Femme" : personal.gender === "MALE" ? "Homme" : null],
            ].map(([label, value]) => <div className="min-w-0" key={label}>
              <dt className="text-sm font-medium text-ikbs-muted">{label}</dt>
              <dd className="mt-1 whitespace-pre-wrap break-words">{value || "Non renseigné"}</dd>
            </div>)}
          </dl>
          {self && accountEmail !== undefined && <OwnAccountEmailForm email={accountEmail} />}
          {self && canChangePassword && <OwnPasswordForm />}
          {self && result.updatedAt && <OwnContactForm organizationId={organizationId} updatedAt={result.updatedAt}
            personal={personal} onSaved={changes => setResult({ ...result, ...changes })} />}
        </section>}
        {!self && canInvite && personal && <section className="space-y-3 rounded-2xl border border-ikbs-border bg-ikbs-card p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Accès numérique</h2>
          <p>Nom d’utilisateur <strong>{personal.username || "Non renseigné"}</strong></p>
          <p>Adresse de contact <strong>{personal.email || "Non renseignée"}</strong></p>
          {result.status === "ACTIVE" ? <MemberTemporaryPassword key={result.id} organizationId={organizationId}
            memberId={result.id} email={personal.email} /> : <p className="text-sm text-ikbs-muted">Les actions d’activation nécessitent une fiche membre active.</p>}
        </section>}
        {self && <MyCommissions organizationId={organizationId} />}
        {(canManageStatus || self) && <MemberStatusHistory key={result.id + ":" + attempt} organizationId={organizationId} memberId={result.id} canInitialize={!self && canInitializeHistory} />}
        {!self && !!proofDomains.length && <MemberProofCorrections org={organizationId} member={result.id} domains={proofDomains} />}
        {!self && canInitializeHistory && <StatusCorrections key={result.id} organizationId={organizationId} memberId={result.id} />}
        {self && result.canCompleteAdmission && <form className="space-y-3 rounded-2xl border border-ikbs-border p-5" onSubmit={event => {
          event.preventDefault();
          if (admissionPending.current) return;
          const joinedOn = String(new FormData(event.currentTarget).get("joinedOn") ?? "");
          setAdmissionError(undefined);
          admissionPending.current = true;
          void completeMemberAdmission(organizationId, joinedOn || undefined, result.admissionDeclaration?.version ?? undefined).then(setResult, error => setAdmissionError(memberMutationError(error)))
            .finally(() => { admissionPending.current = false; });
        }}>
          <p>Finalisez la configuration de votre organisation pour utiliser les fonctionnalités de cotisation.</p>
          {settingsHref && <Link className="underline" href={settingsHref}>Paramètres du calendrier</Link>}
          {result.admissionDeclaration?.state === "PENDING"
            ? <p>Date déclarée en attente de validation · {result.admissionDeclaration.declaredOn}</p>
            : <>
              {result.admissionDeclaration?.state === "CORRECTION_REQUIRED" && <p role="alert">
                La date déclarée ({result.admissionDeclaration.declaredOn}) doit être corrigée. {result.admissionDeclaration.correctionReason === "MEMBER_ADMISSION_DATE_FUTURE"
                  ? "Cette date est future." : "Cette journée n’existe pas dans le fuseau configuré."}
              </p>}
              <label className="grid gap-1">Date réelle d’adhésion <span aria-hidden="true">*</span><input type="date" name="joinedOn" required /></label>
            </>}
          {admissionError && <p role="alert">{admissionError}</p>}
          <button type="submit" className="underline">{result.admissionDeclaration?.state === "PENDING" ? "Valider la date déclarée" : "Enregistrer la date d’adhésion"}</button>
        </form>}
        {categoryAccess && <MemberCategoryAssignmentPanel org={organizationId} member={result}
          canAssign={categoryAccess.canAssign} settingsHref={categoryAccess.settingsHref} />}
        </>}
      </>}
  </section>;
}

export default function MemberDirectory({ code, memberId }: { code: string; memberId?: string }) {
  const { profile } = useSession();
  const workspace = findWorkspace(profile, code);
  if (!workspace) return <WorkspaceUnavailable kind="local" />;
  const href = organisationRoutes.members(workspace.code);
  const key = [profile.user.id, profile.session.expiresAt, workspace.id, ...[...workspace.permissions].sort()].join(":");
  const canWrite = workspace.permissions.includes("members.write");
  const canManageStatus = workspace.permissions.includes("members.lifecycle");
  const canReadAssignments = workspace.permissions.includes(memberCategoryAssignmentsRead);
  const canAssign = canReadAssignments && workspace.permissions.includes(memberCategoriesAssign) && workspace.permissions.includes(memberCategoriesRead);
  const settingsHref = workspace.permissions.includes(organizationSettingsRead) ? organisationRoutes.settings(workspace.code) : undefined;
  const proofDomains: ProofDomain[] = [];
  if (workspace.permissions.includes("members.history.correct")) {
    if (canWrite && workspace.permissions.includes("organization.settings.manage")) proofDomains.push("admission");
    if (canAssign) proofDomains.push("category");
    if (workspace.permissions.includes("commissions.members.manage") && workspace.permissions.includes("commissions.read")) proofDomains.push("commission");
  }
  const canReadDirectory = canReadMemberDirectory(workspace.permissions);
  const paymentHref = canReadDirectory && canOpenPayments(workspace.permissions) ? organisationRoutes.payments(workspace.code) : undefined;
  const canConfirmPayment = canConfirmPayments(workspace.permissions, profile.operationalCapabilities);
  if (!memberId && !canReadDirectory) return <WorkspaceUnavailable kind="local" />;
  return memberId
    ? <MemberDetail paymentHref={paymentHref} canConfirmPayment={canConfirmPayment} canReadContributions={memberId !== "me" && canReadDirectory && workspace.permissions.includes(individualContributionRead)} proofDomains={proofDomains} key={[key, memberId, canWrite, canManageStatus, canReadAssignments, canAssign, settingsHref].join(":")} organizationId={workspace.id} memberId={memberId} href={href} canWrite={canWrite} canManageStatus={canManageStatus}
      categoryAccess={canReadAssignments ? { canAssign, settingsHref } : undefined}
      settingsHref={settingsHref} canInitializeHistory={canManageStatus && workspace.permissions.includes("organization.settings.manage")} accountEmail={profile.user.accountEmail} canChangePassword={profile.session.passwordChangeAvailable === true} canRegularize={canWrite && workspace.permissions.includes("organization.settings.manage")} canInvite={memberId !== "me" && canWrite && workspace.permissions.includes(rolesAssign)} />
    : <MemberList key={key + ":" + canManageStatus} organizationId={workspace.id} href={href} canWrite={canWrite}
      canManageStatus={canManageStatus} canRegularize={canWrite && workspace.permissions.includes("organization.settings.manage")} settingsHref={settingsHref} rolesHref={workspace.permissions.includes(rolesAssign) ? organisationRoutes.roles(workspace.code) : undefined} />;
}
