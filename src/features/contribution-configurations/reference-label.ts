export type ReferenceKind = "type" | "category" | "commission" | "member";
export interface Reference { id: string; name: string; code: string; status: "ACTIVE" | "ARCHIVED" | "INACTIVE" | "SUSPENDED" }
export const referenceLabel = (reference: Reference) => reference.code + " · " + reference.name +
  ({ ACTIVE: "", ARCHIVED: " (archivé)", INACTIVE: " (inactif)", SUSPENDED: " (suspendu)" }[reference.status]);
