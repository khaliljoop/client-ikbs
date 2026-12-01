export interface SettingsValues {
  currencyCode: string | null;
  timeZone: string | null;
}

export interface OrganizationSettings extends SettingsValues {
  organizationId: string;
  version: number;
  currencyLocked: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  createdBy: string | null;
  updatedBy: string | null;
}

export interface SupportedCurrency {
  code: string;
  minorUnitDigits: number;
}

export interface SettingsEvent {
  id: string;
  organizationId: string;
  sequence: number;
  action: "INITIALIZED" | "UPDATED" | "MIGRATED";
  source: "ADMIN" | "MIGRATION";
  occurredAt: string;
  actorIdentityId: string | null;
  changedFields: (keyof SettingsValues)[];
  previousValues: SettingsValues | null;
  newValues: SettingsValues;
}
