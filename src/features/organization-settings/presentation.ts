import { ApiError } from "../../lib/api/client";
import type { OrganizationSettings, SettingsValues } from "../../types/organization-settings";

export interface SettingsInput {
  currencyCode: string;
  timeZone: string;
}

export const toInput = ({ currencyCode, timeZone }: SettingsValues) => ({
  currencyCode: currencyCode ?? "",
  timeZone: timeZone ?? "",
});

export function settingsChanges(current: OrganizationSettings, input: SettingsInput): Partial<SettingsValues> {
  const changes: Partial<SettingsValues> = {};
  if (!current.currencyLocked && input.currencyCode && input.currencyCode !== current.currencyCode) {
    changes.currencyCode = input.currencyCode;
  }
  const zone = input.timeZone.trim();
  if (zone && zone !== current.timeZone) {
    const canonical = canonicalTimeZone(zone);
    if (!canonical || !current.timeZone || canonical !== canonicalTimeZone(current.timeZone)) changes.timeZone = zone;
  }
  return changes;
}

const currencies = new Intl.DisplayNames("fr", { type: "currency" });
export function currencyLabel(code: string) {
  return code + " — " + currencies.of(code);
}

function canonicalTimeZone(value: string) {
  if (!value || value.length > 100 || /^[+-]/.test(value)) return null;
  try {
    return new Intl.DateTimeFormat("en", { timeZone: value }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

export function validTimeZone(value: string) {
  return canonicalTimeZone(value) !== null;
}

export function settingsSuccess(changes: Partial<SettingsValues>) {
  if (changes.currencyCode && changes.timeZone) return "Les paramètres de l’organisation ont été enregistrés avec succès.";
  if (changes.currencyCode) return "La devise de référence a été enregistrée avec succès.";
  return "Le fuseau horaire a été enregistré avec succès.";
}

export function settingsError(error: unknown) {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "ORGANIZATION_SETTINGS_VERSION_CONFLICT": return "Les paramètres ont changé depuis votre dernière lecture. Rechargez la version actuelle et vérifiez vos saisies avant de les enregistrer.";
      case "ORGANIZATION_CURRENCY_LOCKED": return "La devise est verrouillée par une utilisation financière. Rechargez les paramètres.";
      case "ORGANIZATION_CALENDAR_DATE_REGRESSION": return "Ce fuseau ferait reculer la date de l’organisation par rapport à son historique. Choisissez un autre fuseau.";
      case "ORGANIZATION_SETTINGS_CANNOT_CLEAR": return "Un paramètre déjà configuré doit conserver une valeur.";
    }
    if (error.status === 400) return "Vérifiez la devise et le fuseau horaire saisis.";
    if (error.status === 401) return "Votre session a expiré. Reconnectez-vous.";
    if (error.status === 403) return "Vous ne disposez plus de l’autorisation nécessaire ou la requête a été refusée. Rechargez la page.";
    if (error.status === 404) return "L’organisation est introuvable ou inaccessible.";
    if (error.status === 409) return "L’état actuel des paramètres empêche cette opération.";
  }
  if (error instanceof TypeError) return "Connexion au service impossible. Vérifiez votre réseau et réessayez.";
  return "Le service des paramètres est indisponible. Réessayez.";
}

export function organizationTimeZones() {
  return Array.from(new Set(["UTC", "Africa/Dakar", "Africa/Abidjan", "Africa/Conakry", "Africa/Kinshasa",
    "Europe/Paris", ...(Intl.supportedValuesOf?.("timeZone") ?? [])])).sort();
}
