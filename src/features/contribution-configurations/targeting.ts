import type { Targeting } from "../../types/contribution-configurations";

export const targetingModes = {
  ALL_MEMBERS: "Tous les membres",
  BY_CATEGORY: "Par catégorie",
  BY_COMMISSION: "Par commission",
  INDIVIDUAL: "Sélection individuelle",
} satisfies Record<Targeting["mode"], string>;

export function selectTarget(ids: string[], id: string) {
  return ids.length < 100 && !ids.some(value => value.toLowerCase() === id.toLowerCase()) ? [...ids, id] : ids;
}

export function targetingComplete(value: Targeting | null): value is Targeting {
  return !!value && (value.mode === "ALL_MEMBERS" || value.ids.length > 0);
}
