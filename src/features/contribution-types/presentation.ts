import { ApiError } from "../../lib/api/client";
import type { ContributionTypeInput } from "../../types/contribution-types";

export const labels = { ACTIVE: "Actif", ARCHIVED: "Archivé" } as const;

export function formValues(name: string, description: string): ContributionTypeInput {
  return { name: name.trim(), description: description.trim() || null };
}

export function typeChanges(current: ContributionTypeInput, input: ContributionTypeInput): Partial<ContributionTypeInput> {
  return { ...(current.name !== input.name && { name: input.name }),
    ...(current.description !== input.description && { description: input.description }) };
}

export const versionConflict = (error: unknown) =>
  error instanceof ApiError && ["CONTRIBUTION_TYPE_VERSION_CONFLICT", "CONTRIBUTION_TYPE_ARCHIVED"].includes(error.code);

export function typeError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === "CONTRIBUTION_TYPE_NAME_ALREADY_EXISTS") return "Un type de cotisation actif porte déjà ce libellé. Veuillez choisir un autre libellé.";
    if (error.code === "CONTRIBUTION_TYPE_IN_USE") return "Une configuration active ou planifiée utilise ce type. Il ne peut pas être archivé.";
    if (error.code === "CONTRIBUTION_TYPE_ARCHIVED") return "Ce type est archivé. Il ne peut plus être modifié.";
    if (error.code === "CONTRIBUTION_TYPE_VERSION_CONFLICT") return "Ce type a changé. Relisez la version actuelle avant de confirmer votre action.";
    if (error.code === "CONTRIBUTION_TYPE_CODE_UNAVAILABLE") return "Le backend ne peut pas attribuer de nouveau code.";
    if (error.status === 400) return "Vérifiez le libellé et la description.";
    if (error.status === 401) return "Votre session a expiré. Reconnectez-vous.";
    if (error.status === 403) return "Cette opération est refusée. Vérifiez vos droits ou rechargez la page.";
    if (error.status === 404) return "Ce type ou cette organisation est introuvable ou inaccessible.";
    if (error.status === 409) return "L’état actuel du type empêche cette opération. Relisez le catalogue.";
    if (error.status === 413) return "Les données saisies sont trop volumineuses.";
  }
  if (error instanceof TypeError) return "Connexion au service impossible. Vérifiez votre réseau et réessayez.";
  return "Le service des types de cotisations est indisponible. Réessayez.";
}
