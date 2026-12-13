import type { PageSort } from "./paging-sort";
export type ContributionTypeStatus = "ACTIVE" | "ARCHIVED";

export interface ContributionTypeInput {
  name: string;
  description: string | null;
}

export interface ContributionType extends ContributionTypeInput {
  id: string;
  organizationId: string;
  code: string;
  status: ContributionTypeStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface ContributionTypeFilters extends PageSort {
  page: number;
  limit: number;
  search: string;
  status: ContributionTypeStatus | "";
}

export interface ContributionTypePage {
  items: ContributionType[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
