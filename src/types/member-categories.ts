import type { PageSort } from "./paging-sort";
export type MemberCategoryStatus = "ACTIVE" | "ARCHIVED";

export interface MemberCategoryInput {
  name: string;
  description: string | null;
}

export interface MemberCategory extends MemberCategoryInput {
  id: string;
  organizationId: string;
  code: string;
  status: MemberCategoryStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface MemberCategoryFilters extends PageSort {
  page: number;
  limit: number;
  search: string;
  status: MemberCategoryStatus | "";
}

export interface MemberCategoryPage {
  items: MemberCategory[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CurrentCategory {
  memberId: string;
  version: number;
  assignment: { id: string; categoryId: string; categoryCode: string; categoryName: string; validFrom: string } | null;
}

export interface CategoryPeriod {
  id: string;
  memberId: string;
  categoryId: string;
  sequence: number;
  startedDate: string;
  recordedAt: string;
  closedAt: string | null;
  civilPeriod: { validFrom: string; validToExclusive: string | null } | null;
}

export interface CategoryEvent {
  id: string;
  sequence: number;
  action: "ASSIGNED" | "REPLACED" | "REMOVED" | "MEMBER_ARCHIVED";
  effectiveDate: string;
  occurredAt: string;
  timeZone: string;
  previousCategoryId: string | null;
  newCategoryId: string | null;
}

export interface CategoryMemberReference {
  memberId: string;
  assignmentId: string | null;
  version: number;
}

export interface CategoryHistoryPage<T, Cursor = number> {
  items: T[];
  nextBefore: Cursor | null;
}
