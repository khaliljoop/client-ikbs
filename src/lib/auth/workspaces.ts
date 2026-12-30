import type { SessionProfile } from "../../types/auth";
import { safeReturnPath } from "./redirect";

export const globalOrganizationManagement = "organizations.global.manage";
export const organizationRead = "organization.read";
export const memberCategoriesRead = "members.categories.read";
export const memberCategoriesManage = "members.categories.manage";
export const memberCategoriesAssign = "members.categories.assign";
export const memberCategoryAssignmentsRead = "members.categories.assignments.read";

export const individualContributionRead = "contributions.obligations.read";
export const contributionConfigurationsRead = "contributions.configurations.read";
export const contributionConfigurationsManage = "contributions.configurations.manage";
export const paymentMethodsRead = "contributions.payment-methods.read";
export const paymentMethodsCreate = "contributions.payment-methods.create";
export const paymentMethodsUpdate = "contributions.payment-methods.update";
export const paymentMethodsLifecycle = "contributions.payment-methods.lifecycle";
export const contributionTypesRead = "contributions.types.read";
export const contributionTypesManage = "contributions.types.manage";
export const organizationSettingsRead = "organization.settings.read";
export const organizationSettingsManage = "organization.settings.manage";
export const organizationUpdate = "organization.profile.update";
export const rolesManage = "roles.manage";
export const rolesAssign = "roles.assign";
export const requestReview = "requests.platform.review";
export const workspacePath = "/espaces";

export function hasWorkspacePermission(granted: readonly string[], required: readonly string[]) {
  return required.some((permission) => granted.includes(permission));
}

export function canManageOrganizations(profile: SessionProfile) {
  return profile.globalPermissions.includes(globalOrganizationManagement);
}

export function accessibleOrganizations(profile: SessionProfile) {
  return profile.organizations.filter(({ code, permissions }) =>
    /^[A-Za-z][0-9]{7}$/.test(code) && permissions.includes(organizationRead)
  );
}

export function findWorkspace(profile: SessionProfile, code: string) {
  return accessibleOrganizations(profile).find((organization) => organization.code.toUpperCase() === code.toUpperCase());
}

export function postLoginPath(profile: SessionProfile, requested: string | null) {
  if (profile.session?.passwordChangeRequired) return "/activation-compte";
  const destination = safeReturnPath(requested);
  const global = canManageOrganizations(profile);
  const canReview = profile.globalPermissions.includes(requestReview);
  if (requested === destination) {
    if (destination === "/dash/demandes") {
      if (canReview) return destination;
    } else if (destination === "/dash" || destination === "/dash/organisations") {
      if (global) return destination;
    } else if (destination.startsWith("/espace/")) {
      if (findWorkspace(profile, destination.split("/")[2])) return destination;
    } else {
      return destination;
    }
  }

  if (global) return "/dash";
  if (canReview) return "/dash/demandes";
  const organizations = accessibleOrganizations(profile);
  return organizations.length === 1 ? "/espace/" + organizations[0].code : workspacePath;
}


export function canReadMemberDirectory(permissions: readonly string[]) {
  return hasWorkspacePermission(permissions, ["members.read", "members.write", "members.lifecycle"]);
}

export function canOpenPayments(permissions: readonly string[], synthetic = false) {
  const preview = permissions.includes("contributions.payments.preview");
  if (synthetic) return preview;
  return hasWorkspacePermission(permissions, [individualContributionRead, "contributions.payments.read"]) ||
    (preview && permissions.includes("members.read"));
}

export function canPreparePayments(permissions: readonly string[]) {
  return permissions.includes("members.read") && permissions.includes("contributions.payments.preview");
}

export function canConfirmPayments(permissions: readonly string[], capabilities: SessionProfile["operationalCapabilities"]) {
  return capabilities?.paymentPreview === true && capabilities.paymentConfirmation === true &&
    capabilities.readOnly === false && canPreparePayments(permissions) && permissions.includes("contributions.payments.create");
}
