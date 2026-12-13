import type { PageSort } from "@/types/paging-sort";
export type { PageSort } from "@/types/paging-sort";

export function nextPageSort(current: PageSort, key: string): Required<PageSort> {
  return { sort: key, order: current.sort === key && current.order === "asc" ? "desc" : "asc" };
}
