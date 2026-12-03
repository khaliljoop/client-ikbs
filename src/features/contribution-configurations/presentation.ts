import { ApiError } from "../../lib/api/client";
import type { DeadlineRule, DraftRules, Frequency } from "../../types/contribution-configurations";

export const frequencies = {
  DAILY: "Journalière", WEEKLY: "Hebdomadaire", MONTHLY: "Mensuelle", QUARTERLY: "Trimestrielle",
  SEMI_ANNUAL: "Semestrielle", ANNUAL: "Annuelle", ONE_TIME: "Ponctuelle",
} satisfies Record<Frequency, string>;
export const pricingLabels = { FIXED: "Montant fixe", BY_CATEGORY: "Montant par catégorie", FREE: "Montant libre" };
export const statuses = { DRAFT: "Brouillon", ARCHIVED: "Archivée", ACTIVE: "Active", INACTIVE: "Inactive" };
export const emptyRules: DraftRules = {
  required: null, frequency: null, startDate: null, endDate: null, paymentDeadlineRule: null, pricing: null,
};
export const fieldClass = "min-w-0 max-w-full rounded-lg border border-ikbs-border bg-background px-3 py-2";
export const minCivil = "1900-01-01";
export const maxCivil = "9998-12-31";

export function draftRules(value: DraftRules): DraftRules {
  const { required, frequency, startDate, endDate, paymentDeadlineRule, pricing } = value;
  return { required, frequency, startDate, endDate, paymentDeadlineRule, pricing };
}

export function parseMinor(text: string, digits: number): number | null {
  if (!Number.isInteger(digits) || digits < 0 || digits > 6) return null;
  const normalized = text.trim().replace(/[ \u00a0\u202f](?=\d{3}(?:[ \u00a0\u202f]|[.,]|$))/g, "");
  const match = /^(\d+)(?:[.,](\d+))?$/.exec(normalized);
  if (!match || normalized.length > 24 || (match[2]?.length ?? 0) > digits) return null;
  const minor = BigInt(match[1] + (match[2] ?? "").padEnd(digits, "0"));
  return minor > BigInt(0) && minor <= BigInt(1_000_000_000_000) ? Number(minor) : null;
}
export function formatMinor(amount: number, digits: number) {
  const raw = String(amount).padStart(digits + 1, "0");
  return digits ? raw.slice(0, -digits) + "," + raw.slice(-digits) : raw;
}

export function monthLimit(frequency: Frequency | null) {
  return frequency === "QUARTERLY" ? 3 : frequency === "SEMI_ANNUAL" ? 6 : frequency === "ANNUAL" ? 12 : 0;
}
export function supportsCalendarDay(frequency: Frequency | null) {
  return !!frequency && frequency !== "DAILY" && frequency !== "ONE_TIME";
}
export function deadlineCompatible(frequency: Frequency | null, rule: DeadlineRule) {
  if (rule.kind === "PERIOD_END") return true;
  if (rule.kind === "DAYS_AFTER_EFFECTIVE_START") return Number.isInteger(rule.days) && rule.days >= 0 && rule.days <= 3660;
  const span = monthLimit(frequency);
  return supportsCalendarDay(frequency) && Number.isInteger(rule.day) && rule.day >= 1 &&
    rule.day <= (frequency === "WEEKLY" ? 7 : 31) &&
    (span ? Number.isInteger(rule.monthInPeriod) && rule.monthInPeriod! >= 1 && rule.monthInPeriod! <= span : rule.monthInPeriod === undefined);
}

const messages: Record<string, string> = {
  CONTRIBUTION_CONFIGURATION_VERSION_CONFLICT: "Cette configuration a changé. Relisez la dernière version avant de reprendre.",
  CONTRIBUTION_CONFIGURATION_NOT_DRAFT: "Seul un brouillon peut être modifié.",
  CONTRIBUTION_TYPE_ARCHIVED: "Le type de cotisation référencé est archivé.",
  CONTRIBUTION_CONFIGURATION_CALENDAR_INCOMPLETE: "Enregistrez une périodicité, une date de début et une règle d’échéance compatibles.",
  CONTRIBUTION_CONFIGURATION_CALENDAR_RANGE_UNAVAILABLE: "Le calcul dépasse les dates prises en charge.",
  ORGANIZATION_CURRENCY_UNAVAILABLE: "La devise de l’organisation doit être configurée.",
  ORGANIZATION_CALENDAR_UNAVAILABLE: "Le fuseau horaire de l’organisation doit être configuré.",
  REQUIRED_FLAG_MISSING: "Précisez si la cotisation est obligatoire ou facultative.",
  FREQUENCY_REQUIRED: "Choisissez une périodicité.",
  START_DATE_REQUIRED: "Saisissez une date de début.",
  INVALID_DATE_RANGE: "La fin inclusive doit être égale ou postérieure au début.",
  DEADLINE_RULE_REQUIRED: "Choisissez une règle d’échéance.",
  DEADLINE_RULE_INCOMPATIBLE: "Cette échéance est incompatible avec la périodicité.",
  PRICING_REQUIRED: "Choisissez un mode de tarification.",
  CURRENCY_REQUIRED: "La devise du tarif est requise.",
  CURRENCY_MISMATCH: "La devise du tarif diffère de la devise de l’organisation.",
  FREE_CONTRIBUTION_MUST_BE_OPTIONAL: "Le montant libre exige une cotisation facultative.",
  AMOUNT_REQUIRED: "Le montant fixe doit être renseigné.",
  CATEGORY_RATES_REQUIRED: "Ajoutez au moins un tarif de catégorie.",
  CATEGORY_ARCHIVED: "La catégorie du tarif est archivée.",
  MEMBER_CATEGORY_NOT_FOUND: "Une catégorie référencée est introuvable dans cette organisation.",
};
export const issueMessage = (code: string) => messages[code] ?? code;
export function configurationError(error: unknown) {
  if (error instanceof ApiError) {
    return messages[error.code] ?? ({
      400: "Les données ou la fenêtre demandée sont invalides.",
      401: "Votre session a expiré.",
      403: "Votre compte ne dispose pas du droit nécessaire.",
      404: "Cette ressource est introuvable ou inaccessible.",
      409: "L’état actuel de la configuration ne permet pas cette action.",
      413: "Ce brouillon dépasse la taille autorisée.",
      503: "Le service est momentanément indisponible.",
    } as Record<number, string>)[error.status] ?? "Le service des configurations a rencontré une erreur.";
  }
  return "La communication avec le service a échoué. Réessayez.";
}

export const needsReload = (error: unknown) => error instanceof ApiError &&
  ["CONTRIBUTION_CONFIGURATION_VERSION_CONFLICT", "CONTRIBUTION_CONFIGURATION_NOT_DRAFT"].includes(error.code);
