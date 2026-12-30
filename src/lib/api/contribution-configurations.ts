import type {
  CalendarPage, Configuration, ConfigurationPage, ConfigurationQuery, ConfigurationValidation, DraftRules,
  ApplicationWindow, PublishedOccurrence, PublicationHistory, PublicationResult, PublishedRevision, Reconciliation, Targeting, TargetingPreview,

} from "../../types/contribution-configurations";
import { apiClient } from "./client";

const base = (org: string, id?: string) => "/organizations/" + encodeURIComponent(org) +
  "/contribution-configurations" + (id ? "/" + encodeURIComponent(id) : "");
const mutation = (method: string, value: object, signal: AbortSignal) => ({ method, body: JSON.stringify(value), signal });

export function listConfigurations(org: string, { page, limit, search, status, sort, order, contributionTypeId }: ConfigurationQuery, signal: AbortSignal) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit), ...(sort && { sort }), ...(order && { order }), ...(search && { search }),
    ...(status && { status }), ...(contributionTypeId && { contributionTypeId }) });
  return apiClient<ConfigurationPage>(base(org) + "?" + query, { signal });
}
export function readConfiguration(org: string, id: string, signal: AbortSignal) {
  return apiClient<Configuration>(base(org, id), { signal });
}
export function createConfiguration(org: string, input: { contributionTypeId: string; name: string; description: string | null }, signal: AbortSignal) {
  return apiClient<Configuration>(base(org), mutation("POST", input, signal));
}
export function editConfiguration(org: string, id: string, input: { version: number; name?: string; description?: string | null }, signal: AbortSignal) {
  return apiClient<Configuration>(base(org, id), mutation("PATCH", input, signal));
}
export function saveDraft(org: string, id: string, rules: DraftRules, version: number, draftVersion: number, signal: AbortSignal) {
  return apiClient<Configuration>(base(org, id) + "/draft", mutation("PUT", { ...rules, version, draftVersion }, signal));
}
export function validateConfiguration(org: string, id: string, signal: AbortSignal) {
  return apiClient<ConfigurationValidation>(base(org, id) + "/validation", { signal });
}
export function readCalendar(org: string, id: string, from: string, to: string, signal: AbortSignal, continuation?: string) {
  const query = new URLSearchParams({ from, to, limit: "20", ...(continuation && { continuation }) });
  return apiClient<CalendarPage>(base(org, id) + "/calendar?" + query, { signal });
}
export function archiveConfiguration(org: string, id: string, version: number, signal: AbortSignal) {
  return apiClient<Configuration>(base(org, id) + "/status", mutation("PATCH", { version, status: "ARCHIVED" }, signal));
}

export function saveTargeting(org: string, record: Configuration, targeting: Targeting, signal: AbortSignal) {
  return apiClient<Configuration>(base(org, record.id) + "/targeting",
    mutation("PUT", { version: record.version, draftVersion: record.draft.draftVersion, targeting }, signal));
}
export function readTargetingPreview(org: string, id: string, signal: AbortSignal, before?: string) {
  return apiClient<TargetingPreview>(base(org, id) + "/targeting-preview?" +
    new URLSearchParams({ limit: "20", ...(before && { before }) }), { signal });
}
export function publishConfiguration(org: string, record: Configuration, action: "publish" | "reprogram" | "reactivate", signal: AbortSignal, historical?: { confirmed: true; reason: string }) {
  return apiClient<PublicationResult>(base(org, record.id) + (action === "reactivate" ? "/reactivation" : "/publications"),
    mutation("POST", { version: record.version, draftVersion: record.draft.draftVersion, ...(action === "reprogram" && { reprogram: true }), ...(historical && { historical }) }, signal));
}
export function readRevisions(org: string, id: string, signal: AbortSignal, before?: number) {
  return apiClient<PublicationHistory<PublishedRevision>>(historyPath(org, id, "revisions", before), { signal });
}
export function readApplicationWindows(org: string, id: string, signal: AbortSignal, before?: number) {
  return apiClient<PublicationHistory<ApplicationWindow>>(historyPath(org, id, "application-windows", before), { signal });
}
function historyPath(org: string, id: string, route: string, before?: number) {
  return base(org, id) + "/" + route + "?" + new URLSearchParams({ limit: "20", ...(before !== undefined && { before: String(before) }) });
}
export function openRevisionDraft(org: string, record: Configuration, signal: AbortSignal) {
  return apiClient<Configuration>(base(org, record.id) + "/revision-draft", mutation("POST", { version: record.version }, signal));
}
export function ceaseConfiguration(org: string, record: Configuration, date: string, signal: AbortSignal) {
  return apiClient<Configuration>(base(org, record.id) + "/cessation", mutation("POST", { version: record.version, date }, signal));
}
export function archivePublishedConfiguration(org: string, record: Configuration, signal: AbortSignal) {
  return apiClient<Configuration>(base(org, record.id) + "/published-archive", mutation("POST", { version: record.version }, signal));
}
export function reconcileConfiguration(org: string, id: string, signal: AbortSignal) {
  return apiClient<Reconciliation>(base(org, id) + "/reconciliation", { method: "POST", signal });
}

export function listPublishedOccurrences(org: string, id: string, from: string, to: string, signal: AbortSignal) {
  return apiClient<{ items: PublishedOccurrence[] }>(base(org, id) + "/published-occurrences?" +
    new URLSearchParams({ from, to }), { signal });
}
