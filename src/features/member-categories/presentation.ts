import { ApiError } from "../../lib/api/client";
import type { MemberCategoryInput } from "../../types/member-categories";

export const labels = { ACTIVE: "Actif", ARCHIVED: "Archivé" } as const;

export function formValues(name: string, description: string): MemberCategoryInput {
  return { name: name.trim(), description: description.trim() || null };
}

export function categoryChanges(current: MemberCategoryInput, input: MemberCategoryInput): Partial<MemberCategoryInput> {
  return { ...(current.name !== input.name && { name: input.name }),
    ...(current.description !== input.description && { description: input.description }) };
}

export const versionConflict = (error: unknown) =>
  error instanceof ApiError && ["MEMBER_CATEGORY_VERSION_CONFLICT", "MEMBER_CATEGORY_ARCHIVED"].includes(error.code);

export function categoryError(error: unknown) {
  if (error instanceof ApiError) {
    if (calendarUnavailable(error)) return "Le fuseau horaire de cette organisation doit être configuré avant de modifier les affectations de catégories.";
    if (error.code === "CATEGORY_ASSIGNMENT_VERSION_CONFLICT") return "L’affectation a changé. Relisez la catégorie actuelle avant de confirmer.";
    if (error.code === "CATEGORY_ASSIGNMENT_MEMBER_INELIGIBLE") return "Seul un membre actif peut recevoir une catégorie.";
    if (error.code === "CATEGORY_ASSIGNMENT_ALREADY_CURRENT") return "Cette catégorie est déjà affectée à ce membre.";
    if (error.code === "CATEGORY_ASSIGNMENT_NOT_FOUND") return "Ce membre n’a plus de catégorie à retirer.";
    if (error.code === "ORGANIZATION_CALENDAR_DATE_REGRESSION") return "La date civile calculée précède celle du dernier changement. Vérifiez les paramètres du calendrier.";

    if (error.code === "MEMBER_CATEGORY_IN_USE") return "Cette catégorie ne peut pas être archivée car des membres y sont encore affectés. Retirez ou remplacez leurs affectations avant de réessayer.";
    if (error.code === "MEMBER_CATEGORY_ARCHIVED") return "Cette catégorie est archivée. Elle ne peut plus être modifiée.";
    if (error.code === "MEMBER_CATEGORY_VERSION_CONFLICT") return "Cette catégorie a changé. Relisez la version actuelle avant de confirmer votre action.";
    if (error.code === "MEMBER_CATEGORY_CODE_UNAVAILABLE") return "Le backend ne peut pas attribuer de nouveau code.";
    if (error.status === 400) return "Vérifiez le libellé et la description.";
    if (error.status === 401) return "Votre session a expiré. Reconnectez-vous.";
    if (error.status === 403) return "Cette opération est refusée. Vérifiez vos droits ou rechargez la page.";
    if (error.status === 404) return "Cette catégorie ou cette organisation est introuvable ou inaccessible.";
    if (error.status === 409) return "L’état actuel de la catégorie empêche cette opération. Relisez le catalogue.";
    if (error.status === 413) return "Les données saisies sont trop volumineuses.";
  }
  if (error instanceof TypeError) return "Connexion au service impossible. Vérifiez votre réseau et réessayez.";
  return "Le service des catégories des membres est indisponible. Réessayez.";
}

export function mustReloadAssignment(error: unknown) {
  return error instanceof ApiError && [
    "CATEGORY_ASSIGNMENT_VERSION_CONFLICT", "CATEGORY_ASSIGNMENT_MEMBER_INELIGIBLE",
    "CATEGORY_ASSIGNMENT_ALREADY_CURRENT", "CATEGORY_ASSIGNMENT_NOT_FOUND",
    "MEMBER_CATEGORY_ARCHIVED", "MEMBER_CATEGORY_NOT_FOUND", "MEMBER_NOT_FOUND",
  ].includes(error.code);
}

export function calendarUnavailable(error: unknown) {
  return error instanceof ApiError && error.code === "ORGANIZATION_CALENDAR_UNAVAILABLE";
}
