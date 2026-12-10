import type { ApplicationState, Configuration, ConfigurationValidation } from "../../types/contribution-configurations";

export type PublicationAction = "publish" | "reprogram" | "reactivate";

export function canOpenRevision(record: Configuration | undefined, application: ApplicationState | undefined, manage: boolean, lifecycle: boolean) {
  if (!manage || !record || record.draft.editing || (record.status !== "ACTIVE" && record.status !== "INACTIVE")) return false;
  if (record.draft.frequency === "ONE_TIME") return application === "SCHEDULED";
  return application === "APPLYING" || application === "ENDED" || application === "INTERRUPTED" && lifecycle;
}

export function publicationActionFor(record: Configuration | undefined, application: ApplicationState | undefined,
  publish: boolean, lifecycle: boolean): PublicationAction | undefined {
  if (!record || record.status === "ARCHIVED") return;
  if (record.status === "DRAFT") return publish ? "publish" : undefined;
  if (!record.draft.editing) return;
  if (application === "INTERRUPTED") return lifecycle && record.draft.frequency !== "ONE_TIME" ? "reactivate" : undefined;
  if (!publish || record.status !== "ACTIVE") return;
  if (record.draft.frequency === "ONE_TIME") return application === "SCHEDULED" ? "reprogram" : undefined;
  if (application === "APPLYING" || application === "ENDED") return "publish";
}

export function draftIssues(record: Configuration, validation: ConfigurationValidation) {
  return validation.errors.filter(issue => !record.draft.editing || record.status === "DRAFT" ||
    issue.code !== "CONTRIBUTION_CONFIGURATION_NOT_DRAFT");
}

export function rulesVerified(record: Configuration | undefined, validation: ConfigurationValidation | undefined) {
  return !!(record && validation && validation.configurationVersion === record.version &&
    validation.draftVersion === record.draft.draftVersion && draftIssues(record, validation).length === 0);
}
