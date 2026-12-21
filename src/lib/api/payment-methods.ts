import { apiClient } from "./client";

export type MethodStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED";
export type MethodInput = { name: string; description: string | null; referenceRequired: boolean };
export type PaymentMethod = MethodInput & {
  id: string; code: string; status: MethodStatus; version: number; createdAt: string; updatedAt: string;
};
export type MethodPage = { items: PaymentMethod[]; page: number; limit: number; total: number; totalPages: number; writesEnabled?: boolean };
export type MethodFilters = { page: number; limit: number; status: MethodStatus | ""; search: string };

const path = (org: string, id?: string) =>
  "/organizations/" + encodeURIComponent(org) + "/contributions/payment-methods" + (id ? "/" + encodeURIComponent(id) : "");

export function listPaymentMethods(org: string, filters: MethodFilters, signal: AbortSignal) {
  const { page, limit, status, search } = filters;
  return apiClient<MethodPage>(path(org) + "?" + new URLSearchParams({
    page: String(page), limit: String(limit), ...(status && { status }), ...(search && { search }),
  }), { signal });
}
export function getPaymentMethod(org: string, id: string, signal: AbortSignal) {
  return apiClient<PaymentMethod>(path(org, id), { signal });
}
export function savePaymentMethod(org: string, current: PaymentMethod | null, input: MethodInput, signal: AbortSignal) {
  return apiClient<PaymentMethod>(path(org, current?.id), { method: current ? "PATCH" : "POST",
    body: JSON.stringify(current ? { ...input, version: current.version } : input), signal });
}
export function changePaymentMethodStatus(org: string, method: PaymentMethod, status: MethodStatus, signal: AbortSignal) {
  return apiClient<PaymentMethod>(path(org, method.id) + "/status", { method: "PATCH",
    body: JSON.stringify({ version: method.version, status }), signal });
}
