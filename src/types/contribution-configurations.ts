export type Frequency = "DAILY" | "WEEKLY" | "MONTHLY" | "QUARTERLY" | "SEMI_ANNUAL" | "ANNUAL" | "ONE_TIME";
export type ConfigurationStatus = "DRAFT" | "ARCHIVED" | "ACTIVE" | "INACTIVE";
export type DeadlineRule = { kind: "PERIOD_END" } | { kind: "DAYS_AFTER_EFFECTIVE_START"; days: number } |
  { kind: "CALENDAR_DAY"; day: number; monthInPeriod?: number };
export type Pricing = { currencyCode: string | null } & (
  { mode: "FIXED"; amountMinor: number | null } |
  { mode: "BY_CATEGORY"; rates: { categoryId: string; amountMinor: number }[] } |
  { mode: "FREE" }
);
export interface DraftRules {
  required: boolean | null;
  frequency: Frequency | null;
  startDate: string | null;
  endDate: string | null;
  paymentDeadlineRule: DeadlineRule | null;
  pricing: Pricing | null;
}
export interface ConfigurationMetadata {
  id: string;
  organizationId: string;
  contributionTypeId: string;
  code: string;
  name: string;
  description: string | null;
  status: ConfigurationStatus;
  version: number;
  updatedAt: string;
}
export interface Configuration extends ConfigurationMetadata {
  draft: DraftRules & { draftVersion: number };
}
export interface ConfigurationPage {
  items: ConfigurationMetadata[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
export interface ConfigurationQuery {
  page: number;
  limit: number;
  search?: string;
  status?: ConfigurationStatus;
  contributionTypeId?: string;
}
export interface ConfigurationIssue { code: string; path: string }
export interface ConfigurationValidation {
  configurationVersion: number;
  draftVersion: number;
  scope: "CONFIGURATION_RULES";
  valid: boolean;
  errors: ConfigurationIssue[];
  warnings: ConfigurationIssue[];
}
export interface CalendarOccurrence {
  occurrenceKey: string;
  nominalStartDate: string;
  nominalEndDateExclusive: string;
  effectiveStartDate: string;
  effectiveEndDateExclusive: string;
  partialStart: boolean;
  partialEnd: boolean;
  dueDate: string;
  clamps: string[];
}
export interface CalendarPage {
  items: CalendarOccurrence[];
  nextContinuation: string | null;
}
