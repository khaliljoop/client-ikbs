import type { ContributionType, ContributionTypeFilters, ContributionTypeInput, ContributionTypePage } from "../../types/contribution-types";
import { apiClient } from "./client";

const path = (org: string, id?: string) =>
  "/organizations/" + encodeURIComponent(org) + "/contribution-types" + (id ? "/" + encodeURIComponent(id) : "");

export function listContributionTypes(org: string, { page, limit, search, status, sort, order }: ContributionTypeFilters, signal: AbortSignal) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit), ...(sort && { sort }), ...(order && { order }), ...(search && { search }), ...(status && { status }) });
  return apiClient<ContributionTypePage>(path(org) + "?" + query, { signal });
}
export function getContributionType(org: string, id: string, signal: AbortSignal) {
  return apiClient<ContributionType>(path(org, id), { signal });
}
export function createContributionType(org: string, input: ContributionTypeInput, signal: AbortSignal) {
  return apiClient<ContributionType>(path(org), { method: "POST", body: JSON.stringify(input), signal });
}
export function updateContributionType(org: string, id: string, input: Partial<ContributionTypeInput> & { version: number }, signal: AbortSignal) {
  return apiClient<ContributionType>(path(org, id), { method: "PATCH", body: JSON.stringify(input), signal });
}
export function archiveContributionType(org: string, id: string, version: number, signal: AbortSignal) {
  return apiClient<ContributionType>(path(org, id) + "/status", { method: "PATCH", body: JSON.stringify({ version, status: "ARCHIVED" }), signal });
}
