import type {
  CalendarPage, Configuration, ConfigurationPage, ConfigurationQuery, ConfigurationValidation, DraftRules,
} from "../../types/contribution-configurations";
import { apiClient } from "./client";

const base = (org: string, id?: string) => "/organizations/" + encodeURIComponent(org) +
  "/contribution-configurations" + (id ? "/" + encodeURIComponent(id) : "");
const mutation = (method: string, value: object, signal: AbortSignal) => ({ method, body: JSON.stringify(value), signal });

export function listConfigurations(org: string, { page, limit, search, status, contributionTypeId }: ConfigurationQuery, signal: AbortSignal) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit), ...(search && { search }),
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
