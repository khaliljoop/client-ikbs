import type { PageSort } from "./paging-sort";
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
  draft: DraftRules & { draftVersion: number; targeting?: Targeting; editing?: boolean };
}
export interface ConfigurationPage {
  items: ConfigurationMetadata[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
export interface ConfigurationQuery extends PageSort {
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
  publicationMode?: "NORMAL" | "HISTORICAL";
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
export interface PublishedOccurrence extends CalendarOccurrence {
  windowId: string;
  publicationMode: "NORMAL" | "HISTORICAL" | null;
  revisionNumber?: number;
  frequency?: Frequency;
  required?: boolean;
}
export interface CalendarPage {
  items: CalendarOccurrence[];
  nextContinuation: string | null;
}

export type Targeting = { mode: "ALL_MEMBERS" } |
  { mode: "BY_CATEGORY" | "BY_COMMISSION" | "INDIVIDUAL"; ids: string[] };
export interface TargetingPreview {
  reference: "CURRENT";
  historicalEligibility: "INDETERMINATE";
  items: { memberId: string; admissible: boolean; categoryId: string | null; anomalies: string[] }[];
  nextBefore: string | null;
}
export type ApplicationState = "UNPUBLISHED" | "SCHEDULED" | "APPLYING" | "CESSATION_SCHEDULED" | "ENDED" | "INTERRUPTED" | "CANCELLED";
export interface PublishedRevision {
  id: string;
  number: number;
  required: boolean;
  frequency: Frequency;
  startDate: string;
  endDateExclusive: string | null;
  paymentDeadlineRule: DeadlineRule;
  pricing: Pricing;
  currencyCode: string;
  timeZone: string;
  targeting: Targeting;
  publishedAt: string;
  publicationMode?: "NORMAL" | "HISTORICAL";
  publicationReason?: string;
}
export interface ApplicationWindow {
  id: string;
  revisionId: string;
  sequence: number;
  startDate: string;
  endDateExclusive: string | null;
  timeZone: string;
  ceased: boolean;
  cancelled: boolean;
  applicationState: ApplicationState;
}
export interface PublicationHistory<T> {
  status: ConfigurationStatus;
  applicationState: ApplicationState;
  items: T[];
  nextBefore: number | null;
}
export interface PublicationResult {
  configuration: Configuration;
  revision: PublishedRevision;
  window: Omit<ApplicationWindow, "applicationState">;
  applicationState: ApplicationState;
  warnings: { code: string; scope: "CURRENT_SAMPLE" }[];
  warningCoverage: { scope: "CURRENT_SAMPLE"; evaluated: number; exhaustive: false } | null;
}
export interface Reconciliation {
  status: ConfigurationStatus;
  active: number;
  scheduled: number;
}
