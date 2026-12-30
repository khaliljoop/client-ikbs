import { ApiError, apiClient } from "./client";

export { individualContributionRead } from "../auth/workspaces";
export const contributionFrequencies = {
  DAILY: "Journalière", WEEKLY: "Hebdomadaire", MONTHLY: "Mensuelle", QUARTERLY: "Trimestrielle",
  SEMI_ANNUAL: "Semestrielle", ANNUAL: "Annuelle", ONE_TIME: "Ponctuelle",
};
export type ContributionKind = "OBLIGATION" | "FIXED_OFFER" | "CATEGORY_OFFER" | "FREE_AVAILABILITY";
type Period = { startDate: string; endDateExclusive: string };
type Option = { id: string; label: string };
export const financialStatusLabels = { UNPAID: "Impayée", PARTIALLY_PAID: "Partiellement réglée", PAID: "Soldée" };
export type FinancialAmounts = { initialAmountMinor: number; paidAmountMinor: number; remainingAmountMinor: number;
  financialStatus: keyof typeof financialStatusLabels };
export type ContributionRow = {
  id: string; typeLabel: string; label: string; frequency: keyof typeof contributionFrequencies;
  effectivePeriod: Period; dueDate: string; businessState: "ACTIVE"; currency: string; financial?: FinancialAmounts;
} & ({ kind: "FREE_AVAILABILITY" } | { kind: Exclude<ContributionKind, "FREE_AVAILABILITY">; amountMinor: number });

export type ContributionDetail = ContributionRow & {
  nominalPeriod: Period; timeZone: string; pricingMode: "FIXED" | "BY_CATEGORY";
  historicalCategory?: Option; origin: { materializedAt: string; mode: "STANDARD" | "CATCHUP" };
};
export type RegistrySummary = {
  hasEntries: boolean; asOf: string; contributionStart: { date: string; timeZone: string | null } | null;
  filterOptions: { types: Option[]; configurations: Option[] };
  aggregatesByCurrency: { currency: string; mandatory: { count: number; amountMinor: number; paidAmountMinor?: number; remainingAmountMinor?: number };
    optional: { pricedCount: number; proposedAmountMinor: number; freeCount: number } }[];
};
export type RegistryPage = { items: ContributionRow[]; nextCursor: string | null };
const base = (org: string, member: string) => `/organizations/${encodeURIComponent(org)}/members/${encodeURIComponent(member)}/contributions`;
export function registrySummary(org: string, member: string, query: string, signal: AbortSignal) {
  return apiClient<RegistrySummary>(base(org, member) + "/summary?" + query, { signal });
}
export function registryPage(org: string, member: string, route: "optional" | "obligations", query: string, signal: AbortSignal) {
  return apiClient<RegistryPage>(base(org, member) + "/" + route + "?" + query, { signal });
}
export function registryDetail(org: string, member: string, id: string, signal: AbortSignal) {
  return apiClient<ContributionDetail>(base(org, member) + "/obligations/" + encodeURIComponent(id), { signal });
}
export function registryError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Votre session a expiré. Reconnectez-vous pour consulter les cotisations.";
    if (error.status === 403 || error.status === 404) return "Vous ne pouvez pas consulter ces cotisations.";
    if (error.status === 422) return "Le registre dépasse la limite de synthèse. Précisez une année ou une période.";
    if (error.code === "INVALID_CONTRIBUTION_CURSOR") return "La page n’est plus valide. Réessayez pour revenir à la première page.";
    if (error.status === 400) return "Les filtres ont été refusés. Vérifiez les valeurs saisies.";
  }
  return "Impossible de lire le registre des cotisations pour le moment.";
}

export type ContributionFilterMode = "year" | "interval";
export type ContributionFilterErrors = { period?: string; due?: string };

export function contributionFilterErrors(mode: ContributionFilterMode, query: URLSearchParams): ContributionFilterErrors {
  const year = query.get("year");
  const periodFrom = query.get("periodFrom");
  const periodTo = query.get("periodToExclusive");
  const dueFrom = query.get("dueFrom");
  const dueTo = query.get("dueToExclusive");
  const period = (year && (mode === "interval" || periodFrom || periodTo)) ||
    (mode === "year" && (periodFrom || periodTo))
    ? "Choisissez une année ou un intervalle de début de période."
    : periodFrom && periodTo && periodTo <= periodFrom
      ? "La fin exclue doit être postérieure au début de période."
      : undefined;
  const due = dueFrom && dueTo && dueTo <= dueFrom
    ? "La fin exclue doit être postérieure à la première date d’échéance."
    : undefined;
  return { ...(period && { period }), ...(due && { due }) };
}
