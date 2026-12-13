import type { CategoryEvent, CategoryHistoryPage, CategoryMemberReference, CategoryPeriod, CurrentCategory, MemberCategory, MemberCategoryFilters, MemberCategoryInput, MemberCategoryPage } from "../../types/member-categories";
import { apiClient } from "./client";

const path = (org: string, id?: string) =>
  "/organizations/" + encodeURIComponent(org) + "/member-categories" + (id ? "/" + encodeURIComponent(id) : "");

export function listMemberCategories(org: string, { page, limit, search, status, sort, order }: MemberCategoryFilters, signal: AbortSignal) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit), ...(sort && { sort }), ...(order && { order }), ...(search && { search }), ...(status && { status }) });
  return apiClient<MemberCategoryPage>(path(org) + "?" + query, { signal });
}
export function getMemberCategory(org: string, id: string, signal: AbortSignal) {
  return apiClient<MemberCategory>(path(org, id), { signal });
}
export function createMemberCategory(org: string, input: MemberCategoryInput, signal: AbortSignal) {
  return apiClient<MemberCategory>(path(org), { method: "POST", body: JSON.stringify(input), signal });
}
export function updateMemberCategory(org: string, id: string, input: Partial<MemberCategoryInput> & { version: number }, signal: AbortSignal) {
  return apiClient<MemberCategory>(path(org, id), { method: "PATCH", body: JSON.stringify(input), signal });
}
export function archiveMemberCategory(org: string, id: string, version: number, signal: AbortSignal) {
  return apiClient<MemberCategory>(path(org, id) + "/status", { method: "PATCH", body: JSON.stringify({ version, status: "ARCHIVED" }), signal });
}

const memberPath = (org: string, member: string) =>
  "/organizations/" + encodeURIComponent(org) + "/members/" + encodeURIComponent(member);

function cursorQuery(before?: number | string) {
  return "?" + new URLSearchParams({ limit: "10", ...(before !== undefined && { before: String(before) }) });
}

export function listCategoryMembers(org: string, id: string, signal: AbortSignal, before?: string) {
  return apiClient<CategoryHistoryPage<CategoryMemberReference, string>>(path(org, id) + "/assignments" + cursorQuery(before), { signal });
}

export function getCurrentCategory(org: string, member: string, signal: AbortSignal) {
  return apiClient<CurrentCategory>(memberPath(org, member) + "/category", { signal });
}
export function assignCategory(org: string, member: string, categoryId: string, version: number, signal: AbortSignal) {
  return apiClient<CurrentCategory>(memberPath(org, member) + "/category", { method: "PUT", body: JSON.stringify({ categoryId, version }), signal });
}
export function removeCategory(org: string, member: string, version: number, signal: AbortSignal) {
  return apiClient<CurrentCategory>(memberPath(org, member) + "/category/remove", { method: "POST", body: JSON.stringify({ version }), signal });
}
export function listCategoryPeriods(org: string, member: string, signal: AbortSignal, before?: number) {
  return apiClient<CategoryHistoryPage<CategoryPeriod>>(memberPath(org, member) + "/category-assignments" + cursorQuery(before), { signal });
}
export function listCategoryEvents(org: string, member: string, signal: AbortSignal, before?: number) {
  return apiClient<CategoryHistoryPage<CategoryEvent>>(memberPath(org, member) + "/category-events" + cursorQuery(before), { signal });
}
