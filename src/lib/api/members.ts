import { ApiError, apiClient } from "./client";

export type MemberStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | "ARCHIVED";
export type NextMemberStatus = MemberStatus;

export interface DirectoryMember {
  id: string;
  code: string;
  firstName: string;
  lastName: string;
  status: MemberStatus;
}

export type MemberGender = "MALE" | "FEMALE";

export interface MemberPersonalDetails {
  username?: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  gender: MemberGender | null;
}

export interface MemberDetail extends DirectoryMember {
  updatedAt?: string;
  joinedOn: string | null;
  contributionStart?: { date: string; timeZone: string | null } | null;
  canCompleteAdmission?: boolean;
  admissionDeclaration?: {
    state: "MISSING" | "PENDING" | "CORRECTION_REQUIRED" | "VALIDATED";
    declaredOn: string | null;
    version: number | null;
    correctionReason: "MEMBER_ADMISSION_DATE_INVALID" | "MEMBER_ADMISSION_DATE_FUTURE" | null;
  };
  personal?: MemberPersonalDetails;
}

interface MemberPage {
  items: DirectoryMember[];
  total: number;
}

function directoryPath(id: string) {
  return "/organizations/" + encodeURIComponent(id) + "/members";
}

export type MemberSort = { key: "firstName" | "code" | "status"; order: "asc" | "desc" };

export function listMembers(id: string, page: number, limit: number, search: string, signal: AbortSignal, status?: MemberStatus, sort?: MemberSort) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (sort) { params.set("sort", sort.key); params.set("order", sort.order); }
  if (search) params.set("search", search);
  if (status) params.set("status", status);
  return apiClient<MemberPage>(directoryPath(id) + "?" + params, { signal });
}

export function listMemberOptions(id: string, purpose: "participation" | "configuration", page: number, limit: number,
  search: string, signal: AbortSignal, activeOnly = false) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit), ...(search && { search }),
    ...(activeOnly && { status: "ACTIVE" }) });
  return apiClient<MemberPage>(directoryPath(id) + "/" + purpose + "-options?" + params, { signal });
}

export function getMember(id: string, memberId: string, signal: AbortSignal) {
  return apiClient<MemberDetail>(directoryPath(id) + "/" + encodeURIComponent(memberId), { signal });
}

export function inviteMember(id: string, memberId: string, email?: string) {
  return apiClient<{ status: "SENT" | "PENDING" }>(directoryPath(id) + "/" + encodeURIComponent(memberId) + "/invitation",
    { method: "POST", ...(email && { body: JSON.stringify({ email }) }) });
}

export function memberInvitationError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === "MEMBER_INVITATION_EMAIL_CONFLICT") return "L’adresse a changé. Actualisez la fiche avant de réessayer.";
    if (error.code === "MEMBER_EMAIL_ALREADY_EXISTS") return "Cette adresse est déjà utilisée par une autre fiche.";
    if (error.code === "MEMBER_INVITATION_COOLDOWN") return "Attendez une minute avant de relancer l’invitation.";
    if (error.code === "APPLICANT_MUST_CLAIM" || error.code === "MEMBER_INVITATION_ALREADY_LINKED") {
      return "Cette fiche ou cette adresse est déjà associée à un compte. L’invitation n’a pas été envoyée.";
    }
    if (error.code === "MEMBER_INVITATION_INACTIVE") return "Seules les fiches actives peuvent être invitées.";
    if (error.status === 403) return "Votre compte ne peut pas inviter de membres.";
  }
  return memberErrorMessage(error);
}

export function memberErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Votre session a expiré.";
    if (error.status === 403) return "Votre compte ne peut pas consulter les membres.";
    if (error.status === 404) return "Cette fiche ou cet espace est introuvable ou inaccessible.";
  }
  return "Le service des membres est indisponible. Réessayez.";
}

export interface MemberNames {
  firstName: string;
  lastName: string;
}

export interface CreateMemberInput extends MemberNames {
  joinedOn?: string;
  contributionStartDate: string;
  email?: string;
  phone?: string;
  address?: string;
  gender?: MemberGender;
}

export function memberCreationDefaults(id: string, signal: AbortSignal) {
  return apiClient<{ contributionStartDate: string | null; timeZone: string | null }>(
    directoryPath(id) + "/creation-defaults", { signal });
}

export function createMember(id: string, input: CreateMemberInput) {
  return apiClient<DirectoryMember & { username: string }>(directoryPath(id), { method: "POST", body: JSON.stringify(input) });
}

export function updateMember(id: string, memberId: string, input: Partial<MemberNames & MemberPersonalDetails>) {
  return apiClient<MemberDetail>(directoryPath(id) + "/" + encodeURIComponent(memberId),
    { method: "PATCH", body: JSON.stringify(input) });
}

export function memberMutationError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === "MEMBER_EMAIL_ALREADY_EXISTS") return "Cette adresse email est déjà utilisée dans l’organisation.";
    if (error.code === "MEMBER_USERNAME_ALREADY_EXISTS") return "Ce nom d’utilisateur est déjà utilisé dans l’organisation.";
    if (error.code === "MEMBER_USERNAME_UNAVAILABLE") return "Aucun nom d’utilisateur n’a pu être réservé. Contactez l’administrateur.";
    if (error.code === "MEMBER_CODE_ALREADY_EXISTS") return "Le code généré est déjà utilisé. Contactez l’administrateur.";
    if (error.code === "MEMBER_ADMISSION_VERSION_CONFLICT") return "La déclaration a changé. Rechargez la fiche avant de réessayer.";
    if (error.code === "MEMBER_ADMISSION_DATE_INVALID") return "La date réelle d’adhésion est invalide ou inexistante dans le fuseau de l’organisation.";
    if (error.code === "MEMBER_CONTRIBUTION_START_CONFLICT") return "La fiche ou son fuseau a changé. Vérifiez de nouveau la date.";
    if (error.code === "MEMBER_CONTRIBUTION_START_EXISTS") return "Une date de début est déjà enregistrée pour cette fiche.";
    if (error.code === "MEMBER_CONTRIBUTION_START_INVALID") return "La date de début des cotisations est invalide dans le calendrier de l’organisation.";
    if (error.code === "MEMBER_CONTRIBUTION_START_BEFORE_ADMISSION") return "La date de début des cotisations précède la date d’adhésion renseignée.";
    if (error.code === "MEMBER_ADMISSION_DATE_FUTURE") return "La date d’adhésion ne peut pas être future.";
    if (error.code === "ORGANIZATION_CALENDAR_UNAVAILABLE") return "Le fuseau horaire doit être configuré dans les paramètres de l’organisation.";
    if (error.status === 400) return "Vérifiez les champs du formulaire.";
    if (error.status === 403) return "Votre compte ne peut pas enregistrer les fiches membres.";
  }
  return memberErrorMessage(error);
}

export function updateMyMemberContact(id: string, values: { expectedUpdatedAt: string; phone: string | null; address: string | null; email?: string }) {
  return apiClient<{ personal: MemberPersonalDetails; updatedAt: string }>(directoryPath(id) + "/me", {
    method: "PATCH", body: JSON.stringify(values),
  });
}

export function changeMemberStatus(id: string, member: DirectoryMember, status: NextMemberStatus, reason?: string) {
  return apiClient<DirectoryMember>(directoryPath(id) + "/" + encodeURIComponent(member.id) + "/status", {
    method: "PATCH", body: JSON.stringify({ expectedStatus: member.status, status, ...(reason && { reason }) }),
  });
}

export type MemberStatusHistory = {
  currentStatus: MemberStatus;
  version: number;
  knownFrom: string | null;
  nextBefore: number | null;
  items: Array<{
    sequence: number;
    status: MemberStatus;
    previousStatus: MemberStatus | null;
    effectiveAt: string;
    recordedAt: string;
    reason?: string | null;
    actor?: string;
  }>;
};

export function readMemberStatusHistory(org: string, id: string, before: number | null, signal: AbortSignal) {
  return apiClient<MemberStatusHistory>(directoryPath(org) + "/" + encodeURIComponent(id) +
    "/status-history?limit=10" + (before === null ? "" : "&before=" + before), { signal });
}

export function completeMemberAdmission(org: string, joinedOn?: string, version?: number) {
  return apiClient<MemberDetail>(directoryPath(org) + "/me/admission", { method: "PATCH", body: JSON.stringify({ joinedOn, version }) });
}

export function readMyCommissions(org: string, signal: AbortSignal) {
  return apiClient<{ items: { id: string; name: string; functions: { id: string; name: string }[] }[] }>(
    directoryPath(org) + "/me/commissions", { signal });
}

interface ContributionStartPreview {
  date: string;
  timeZone: string;
  expectedUpdatedAt: string;
}

export function previewContributionStart(org: string, member: string, date: string) {
  return apiClient<ContributionStartPreview>(directoryPath(org) + "/" + encodeURIComponent(member) +
    "/contribution-start?" + new URLSearchParams({ date }));
}

export function regularizeContributionStart(org: string, member: string, preview: ContributionStartPreview) {
  return apiClient<MemberDetail>(directoryPath(org) + "/" + encodeURIComponent(member) +
    "/contribution-start", { method: "PATCH", body: JSON.stringify(preview) });
}


export function getMemberAccount(org: string, member: string, signal: AbortSignal) {
  return apiClient<{ username: string; state: "UNAVAILABLE" | "UNACTIVATED" | "ACTIVE" | "TEMPORARY" | "EXPIRED"; canIssueTemporary?: boolean;
    canInvite?: boolean; invitationPending?: boolean; recovery?: "EMAIL" | "UNAVAILABLE";
    restriction?: "MANAGED_ACCOUNT" | "EMAIL_ACTIVATION" | "MISSING_RESERVATION" | null }>(
    directoryPath(org) + "/" + encodeURIComponent(member) + "/account", { signal });
}

export function issueTemporaryPassword(org: string, member: string, administratorPassword: string) {
  return apiClient<{ username: string; secret: string; expiresAt: string }>(
    directoryPath(org) + "/" + encodeURIComponent(member) + "/temporary-password", {
      method: "POST",
      body: JSON.stringify({ administratorPassword }),
    });
}

export type ContributionCandidate = DirectoryMember & { declaredDate: string | null; expectedUpdatedAt: string };
export type ContributionCandidateState = "MISSING" | "PENDING";
export interface ContributionBatchItem {
  memberId: string;
  status: string;
  expectedUpdatedAt?: string;
  timeZone?: string;
}
export interface ContributionBatchPreview {
  operationId: string;
  date: string;
  items: ContributionBatchItem[];
}

const bulkStartPath = (org: string) => directoryPath(org) + "/contribution-start";

export function contributionCandidates(org: string, state: ContributionCandidateState, after: string | null, signal: AbortSignal) {
  const query = new URLSearchParams({ state, ...(after ? { after } : {}) });
  return apiClient<{ items: ContributionCandidate[]; nextCursor: string | null }>(
    bulkStartPath(org) + "/candidates?" + query, { signal });
}

export function previewContributionBatch(org: string, date: string, selected: ContributionCandidate[]) {
  return apiClient<ContributionBatchPreview>(bulkStartPath(org) + "/preview", {
    method: "POST",
    body: JSON.stringify({ date, members: selected.map(({ id, expectedUpdatedAt }) => ({ memberId: id, expectedUpdatedAt })) }),
  });
}

export function applyContributionBatch(org: string, preview: ContributionBatchPreview) {
  return apiClient<{ operationId: string; results: ContributionBatchItem[] }>(bulkStartPath(org) + "/bulk", {
    method: "PATCH",
    body: JSON.stringify({ date: preview.date, operationId: preview.operationId, confirmed: true,
      items: preview.items.filter(item => item.status === "READY").map(({ memberId, expectedUpdatedAt, timeZone }) =>
        ({ memberId, expectedUpdatedAt, timeZone })),
    }),
  });
}

interface MemberHistoryInitialization {
  operationId: string;
  status: MemberStatus;
  expectedUpdatedAt: string;
  previewAt: string;
}

const historyInitializationPath = (org: string, memberId: string) =>
  directoryPath(org) + "/" + encodeURIComponent(memberId) + "/status-history/initialization";

export function previewMemberHistoryInitialization(org: string, memberId: string) {
  return apiClient<MemberHistoryInitialization>(historyInitializationPath(org, memberId));
}

export function initializeMemberHistory(org: string, memberId: string, preview: MemberHistoryInitialization, observation: string) {
  const { operationId, status, expectedUpdatedAt } = preview;
  return apiClient<{ status: MemberStatus; knownFrom: string; sequence: number }>(historyInitializationPath(org, memberId), {
    method: "POST", body: JSON.stringify({ operationId, status, expectedUpdatedAt, confirmed: true, observation }),
  });
}

export interface MemberStatusCorrection {
  operationId: string;
  kind: "RECTIFICATION" | "ADDITION";
  from: string;
  to: string;
  status: Exclude<MemberStatus, "ARCHIVED">;
  reason: string;
  provenance: string;
}
interface StatusCorrectionPreview {
  proposed: MemberStatusCorrection;
  original: { sequence: number; status: MemberStatus; effectiveAt: string } | null;
  expectedUpdatedAt: string;
  expectedVersion: number;
  expectedSequence: number;
  expiresAt: number;
  token: string;
}
interface StatusCorrectionEntry {
  proposed: MemberStatusCorrection;
  original: StatusCorrectionPreview["original"];
  version: number;
  actor: string;
  recordedAt: string;
}
const statusCorrectionPath = (org: string, memberId: string) =>
  directoryPath(org) + "/" + encodeURIComponent(memberId) + "/status-corrections";

export function readStatusCorrections(org: string, memberId: string, signal?: AbortSignal) {
  return apiClient<{ items: StatusCorrectionEntry[] }>(statusCorrectionPath(org, memberId), { signal });
}
export function previewStatusCorrection(org: string, memberId: string, proposed: MemberStatusCorrection) {
  return apiClient<StatusCorrectionPreview>(statusCorrectionPath(org, memberId) + "/preview", {
    method: "POST", body: JSON.stringify(proposed),
  });
}
export function confirmStatusCorrection(org: string, memberId: string, preview: StatusCorrectionPreview) {
  const { proposed, expectedUpdatedAt, expectedVersion, expectedSequence, expiresAt, token } = preview;
  return apiClient<StatusCorrectionEntry>(statusCorrectionPath(org, memberId), {
    method: "POST", body: JSON.stringify({ proposed, expectedUpdatedAt, expectedVersion, expectedSequence, expiresAt, token, confirmed: true }),
  });
}
