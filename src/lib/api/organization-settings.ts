import type { OrganizationSettings, SettingsEvent, SettingsValues, SupportedCurrency } from "../../types/organization-settings";
import { apiClient } from "./client";

const path = (id: string) => "/organizations/" + encodeURIComponent(id) + "/settings";

export function readSettings(id: string, signal: AbortSignal) {
  return apiClient<OrganizationSettings>(path(id), { signal });
}

export function saveSettings(id: string, changes: Partial<SettingsValues> & { version: number }, signal: AbortSignal) {
  return apiClient<OrganizationSettings>(path(id), { method: "PUT", body: JSON.stringify(changes), signal });
}

export function readSupportedCurrencies(id: string, signal: AbortSignal) {
  return apiClient<{ items: SupportedCurrency[] }>(path(id) + "/supported-currencies", { signal });
}

export function readSettingsHistory(id: string, signal: AbortSignal, before?: number) {
  const query = new URLSearchParams({ limit: "10" });
  if (before !== undefined) query.set("before", String(before));
  return apiClient<{ items: SettingsEvent[]; nextBefore: number | null }>(path(id) + "/history?" + query, { signal });
}
