import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, mock, test } from "node:test";

const require = createRequire(import.meta.url);
const compiled = mkdtempSync(join(tmpdir(), "ikbs-web-categories-"));
after(() => rmSync(compiled, { recursive: true, force: true }));
execFileSync(process.execPath, [require.resolve("typescript/bin/tsc"), "--target", "ES2022", "--module", "commonjs",
  "--skipLibCheck", "--rootDir", "src", "--outDir", compiled, "src/features/member-categories/presentation.ts", "src/lib/api/member-categories.ts"]);
const api = require(join(compiled, "lib/api/member-categories.js"));
const { ApiError } = require(join(compiled, "lib/api/client.js"));
const { categoryChanges, categoryError, formValues, mustReloadAssignment, versionConflict } =
  require(join(compiled, "features/member-categories/presentation.js"));

test("uses organization-scoped category and assignment contracts, including distinct cursors and optimistic versions", async () => {
  const org = "10000000-0000-4000-8000-000000000001";
  const category = "10000000-0000-4000-8000-000000000002";
  const member = "10000000-0000-4000-8000-000000000003";
  const signal = new AbortController().signal;
  const cat = "/member-categories";
  const scoped = "/members/" + member + "/category";
  const expectations = [
    ["GET", cat + "?page=2&limit=10&search=CAT-000011&status=ACTIVE"],
    ["GET", cat + "/" + category],
    ["POST", cat, { name: "Groupe", description: null }],
    ["PATCH", cat + "/" + category, { version: 2, name: "Groupe révisé" }],
    ["PATCH", cat + "/" + category + "/status", { version: 3, status: "ARCHIVED" }],
    ["GET", cat + "/" + category + "/assignments?limit=10&before=" + member],
    ["GET", scoped],
    ["PUT", scoped, { categoryId: category, version: 0 }],
    ["POST", scoped + "/remove", { version: 1 }],
    ["GET", scoped + "-assignments?limit=10&before=2"],
    ["GET", scoped + "-events?limit=10&before=3"],
  ];
  const fetch = mock.method(globalThis, "fetch", async (url, init) => {
    const [method, suffix, body] = expectations.shift();
    assert.equal(url, "/api/v1/organizations/" + org + suffix);
    assert.equal(init.method ?? "GET", method);
    assert.equal(init.cache, "no-store");
    assert.equal(init.credentials, "same-origin");
    assert.equal(init.signal, signal);
    assert.deepEqual(init.body ? JSON.parse(init.body) : undefined, body);
    assert.equal(init.headers.get("X-IKBS-Request"), method === "GET" ? null : "1");
    return Response.json({});
  });
  try {
    await api.listMemberCategories(org, { page: 2, limit: 10, search: "CAT-000011", status: "ACTIVE" }, signal);
    await api.getMemberCategory(org, category, signal);
    await api.createMemberCategory(org, { name: "Groupe", description: null }, signal);
    await api.updateMemberCategory(org, category, { version: 2, name: "Groupe révisé" }, signal);
    await api.archiveMemberCategory(org, category, 3, signal);
    await api.listCategoryMembers(org, category, signal, member);
    await api.getCurrentCategory(org, member, signal);
    await api.assignCategory(org, member, category, 0, signal);
    await api.removeCategory(org, member, 1, signal);
    await api.listCategoryPeriods(org, member, signal, 2);
    await api.listCategoryEvents(org, member, signal, 3);
    assert.equal(expectations.length, 0);
  } finally {
    fetch.mock.restore();
  }
});

test("keeps backend spelling, skips no-op edits and distinguishes calendar and optimistic conflicts", () => {
  assert.deepEqual(formValues("  Groupe  A ", " "), { name: "Groupe  A", description: null });
  assert.deepEqual(categoryChanges({ name: "Groupe", description: null }, formValues(" Groupe ", "")), {});
  const failure = code => new ApiError(409, code, {});
  assert.equal(versionConflict(failure("MEMBER_CATEGORY_VERSION_CONFLICT")), true);
  assert.equal(mustReloadAssignment(failure("CATEGORY_ASSIGNMENT_VERSION_CONFLICT")), true);
  assert.equal(mustReloadAssignment(failure("MEMBER_CATEGORY_ARCHIVED")), true);
  assert.match(categoryError(failure("ORGANIZATION_CALENDAR_UNAVAILABLE")), /fuseau horaire/);
  assert.match(categoryError(failure("MEMBER_CATEGORY_IN_USE")), /encore affectés/);
});
