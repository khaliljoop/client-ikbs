import { apiClient } from "./client";

export type ProofDomain = "admission" | "category" | "commission";
type Statement = { operationId: string; kind: "RECTIFICATION" | "ADDITION"; reason: string; provenance: string };
type Interval = { from: string; to: string };
export type ProofInput = Statement & (
  { domain: "admission"; joinedOn: string | null } |
  ({ domain: "category"; categoryId: string | null } & Interval) |
  ({ domain: "commission"; commissionId: string; participates: boolean } & Interval)
);
type Evidence = { proposed: ProofInput; original: string | boolean | null; originalKnown: boolean; timeZone: string | null };
type Preview = Evidence & { expectedVersion: number; token: string; expiresAt: number };
type Entry = Evidence & { version: number; recordedAt: string };
const path = (org: string, member: string, domain: ProofDomain) =>
  "/organizations/" + encodeURIComponent(org) + "/members/" + encodeURIComponent(member) + "/proof-corrections/" + domain;

export function readProofCorrections(org: string, member: string, domain: ProofDomain, signal: AbortSignal) {
  return apiClient<{ items: Entry[] }>(path(org, member, domain), { signal });
}
export function previewProofCorrection(org: string, member: string, proposed: ProofInput) {
  return apiClient<Preview>(path(org, member, proposed.domain) + "/preview", {
    method: "POST", body: JSON.stringify(proposed),
  });
}
export function confirmProofCorrection(org: string, member: string, { proposed, expectedVersion, token, expiresAt }: Preview) {
  return apiClient<Entry>(path(org, member, proposed.domain), {
    method: "POST", body: JSON.stringify({ proposed, expectedVersion, token, expiresAt, confirmed: true }),
  });
}
