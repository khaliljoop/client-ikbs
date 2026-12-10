import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, mock, test } from "node:test";

const require = createRequire(import.meta.url);
const compiled = mkdtempSync(join(tmpdir(), "ikbs-web-configurations-"));
after(() => rmSync(compiled, { recursive: true, force: true }));
execFileSync(process.execPath, [require.resolve("typescript/bin/tsc"), "--target", "ES2022", "--module", "commonjs", "--skipLibCheck",
  "--rootDir", "src", "--outDir", compiled, "src/features/contribution-configurations/presentation.ts", "src/lib/api/contribution-configurations.ts", "src/features/contribution-configurations/targeting.ts", "src/features/contribution-configurations/publication-policy.ts"]);
const { parseMinor, formatMinor, frequencies, deadlineCompatible, monthLimit, draftRules, emptyRules } =
  require(join(compiled, "features/contribution-configurations/presentation.js"));
const api = require(join(compiled, "lib/api/contribution-configurations.js"));

test("converts exact minor units using currency precision and the backend ceiling", () => {
  assert.equal(parseMinor("5 000", 0), 5000);
  assert.equal(parseMinor("12,50", 2), 1250);
  assert.equal(parseMinor("12.5", 2), 1250);
  assert.equal(parseMinor("10 000 000 000,00", 2), 1_000_000_000_000);
  assert.equal(parseMinor("10 000 000 000,01", 2), null);
  for (const value of ["0", "-1", "12,501", "1e2", "1 2", "1,"]) assert.equal(parseMinor(value, 2), null);
  assert.equal(parseMinor("5,0", 0), null);
  assert.equal(formatMinor(1250, 2), "12,50");
  assert.equal(formatMinor(1, 2), "0,01");
});

test("matches integrated frequency values and conditional bounds", () => {
  assert.deepEqual(Object.keys(frequencies), ["DAILY", "WEEKLY", "MONTHLY", "QUARTERLY", "SEMI_ANNUAL", "ANNUAL", "ONE_TIME"]);
  assert.equal(monthLimit("SEMI_ANNUAL"), 6);
  assert.equal(deadlineCompatible("WEEKLY", { kind: "CALENDAR_DAY", day: 7 }), true);
  assert.equal(deadlineCompatible("WEEKLY", { kind: "CALENDAR_DAY", day: 8 }), false);
  assert.equal(deadlineCompatible("DAILY", { kind: "CALENDAR_DAY", day: 1 }), false);
  assert.equal(deadlineCompatible("ONE_TIME", { kind: "CALENDAR_DAY", day: 1 }), false);
  assert.equal(deadlineCompatible("MONTHLY", { kind: "CALENDAR_DAY", day: 31, monthInPeriod: 1 }), false);
  assert.equal(deadlineCompatible("ANNUAL", { kind: "CALENDAR_DAY", day: 31, monthInPeriod: 12 }), true);
  assert.equal(deadlineCompatible("ANNUAL", { kind: "CALENDAR_DAY", day: 31, monthInPeriod: 13 }), false);
  assert.equal(deadlineCompatible("ONE_TIME", { kind: "DAYS_AFTER_EFFECTIVE_START", days: 3660 }), true);
  assert.equal(deadlineCompatible("DAILY", { kind: "DAYS_AFTER_EFFECTIVE_START", days: 3661 }), false);
  assert.equal(deadlineCompatible("DAILY", { kind: "DAYS_AFTER_EFFECTIVE_START", days: -1 }), false);
  assert.deepEqual(draftRules({ ...emptyRules, draftVersion: 5, id: "ignore" }), emptyRules);
});

test("uses all eight Fastify routes with inclusive civil dates, distinct versions and protected mutations", async () => {
  const org = "10000000-0000-4000-8000-000000000001";
  const id = "10000000-0000-4000-8000-000000000002";
  const type = "10000000-0000-4000-8000-000000000003";
  const signal = new AbortController().signal;
  const meta = { contributionTypeId: type, name: "Brouillon", description: null };
  const rules = { ...emptyRules, endDate: "2026-04-14" };
  const expected = [
    ["GET", "?page=2&limit=10&search=CFG&status=DRAFT&contributionTypeId=" + type],
    ["GET", "/" + id],
    ["POST", "", meta],
    ["PATCH", "/" + id, { version: 2, name: "Modifiée" }],
    ["PUT", "/" + id + "/draft", { ...rules, version: 3, draftVersion: 1 }],
    ["GET", "/" + id + "/validation"],
    ["GET", "/" + id + "/calendar?from=2026-01-01&to=2026-04-30&limit=20&continuation=opaque%3A1"],
    ["PATCH", "/" + id + "/status", { version: 4, status: "ARCHIVED" }],
  ];
  const fetch = mock.method(globalThis, "fetch", async (url, init) => {
    const [method, suffix, payload] = expected.shift();
    assert.equal(url, "/api/v1/organizations/" + org + "/contribution-configurations" + suffix);
    assert.equal(init.method ?? "GET", method);
    assert.equal(init.signal, signal);
    assert.equal(init.cache, "no-store");
    assert.equal(init.credentials, "same-origin");
    assert.equal(init.headers.get("X-IKBS-Request"), method === "GET" ? null : "1");
    assert.deepEqual(init.body ? JSON.parse(init.body) : undefined, payload);
    return Response.json({});
  });
  try {
    await api.listConfigurations(org, { page: 2, limit: 10, search: "CFG", status: "DRAFT", contributionTypeId: type }, signal);
    await api.readConfiguration(org, id, signal);
    await api.createConfiguration(org, meta, signal);
    await api.editConfiguration(org, id, { version: 2, name: "Modifiée" }, signal);
    await api.saveDraft(org, id, rules, 3, 1, signal);
    await api.validateConfiguration(org, id, signal);
    await api.readCalendar(org, id, "2026-01-01", "2026-04-30", signal, "opaque:1");
    await api.archiveConfiguration(org, id, 4, signal);
    assert.deepEqual(expected, []);
  } finally {
    fetch.mock.restore();
  }
});

const { selectTarget, targetingModes, targetingComplete } = require(join(compiled, "features/contribution-configurations/targeting.js"));
const { canOpenRevision, publicationActionFor, rulesVerified } = require(join(compiled, "features/contribution-configurations/publication-policy.js"));

test("targeting accepts four exclusive modes, deduplicates across pages and stops at 100", () => {
  assert.deepEqual(Object.keys(targetingModes), ["ALL_MEMBERS", "BY_CATEGORY", "BY_COMMISSION", "INDIVIDUAL"]);
  assert.equal(targetingComplete(null), false);
  assert.equal(targetingComplete({ mode: "ALL_MEMBERS" }), true);
  for (const mode of ["BY_CATEGORY", "BY_COMMISSION", "INDIVIDUAL"]) {
    assert.equal(targetingComplete({ mode, ids: [] }), false);
    assert.equal(targetingComplete({ mode, ids: ["first"] }), true);
  }
  const first = ["abcd"];
  assert.equal(selectTarget(first, "ABCD"), first);
  assert.deepEqual(selectTarget(first, "ef"), ["abcd", "ef"]);
  const limit = Array.from({ length: 100 }, (_, index) => String(index));
  assert.equal(selectTarget(limit, "next"), limit);
});

test("uses publication rights independently of preview, immutable frequency and server window states", () => {
  const draft = { status: "DRAFT", version: 7, draft: { draftVersion: 5, frequency: "MONTHLY" } };
  const recurring = { ...draft, status: "ACTIVE", draft: { ...draft.draft, editing: true } };
  const oneTime = { ...recurring, draft: { ...recurring.draft, frequency: "ONE_TIME" } };
  assert.equal(publicationActionFor(draft, undefined, false, true), undefined);
  assert.equal(publicationActionFor(draft, undefined, true, false), "publish");
  assert.equal(publicationActionFor(recurring, "SCHEDULED", true, true), undefined);
  assert.equal(publicationActionFor(recurring, "APPLYING", true, false), "publish");
  assert.equal(publicationActionFor(recurring, "INTERRUPTED", true, false), undefined);
  assert.equal(publicationActionFor(recurring, "INTERRUPTED", false, true), "reactivate");
  assert.equal(publicationActionFor(oneTime, "SCHEDULED", true, false), "reprogram");
  assert.equal(publicationActionFor(oneTime, "APPLYING", true, true), undefined);
  assert.equal(publicationActionFor({ ...recurring, status: "ARCHIVED" }, "INTERRUPTED", true, true), undefined);
  assert.equal(canOpenRevision({ ...oneTime, draft: { ...oneTime.draft, editing: false } }, "APPLYING", true, true), false);
  assert.equal(canOpenRevision({ ...recurring, draft: { ...recurring.draft, editing: false } }, "INTERRUPTED", true, false), false);
  const validation = { configurationVersion: 7, draftVersion: 5, errors: [] };
  assert.equal(rulesVerified(draft, validation), true);
  assert.equal(rulesVerified(draft, { ...validation, draftVersion: 4 }), false);
  const draftError = { code: "CONTRIBUTION_CONFIGURATION_NOT_DRAFT" };
  assert.equal(rulesVerified(recurring, { ...validation, errors: [draftError] }), true);
  assert.equal(rulesVerified(recurring, { ...validation, errors: [draftError, { code: "CURRENCY_MISMATCH" }] }), false);
});

test("publication routes send exact versions, actions and cursor without extra writes", async () => {
  const org = "org";
  const record = { id: "config", version: 7, draft: { draftVersion: 5 } };
  const signal = new AbortController().signal;
  const versions = { version: 7, draftVersion: 5 };
  const target = { mode: "INDIVIDUAL", ids: ["member"] };
  const expected = [
    ["PUT", "/targeting", { ...versions, targeting: target }],
    ["GET", "/targeting-preview?limit=20&before=opaque-_token"],
    ["POST", "/publications", versions],
    ["POST", "/publications", { ...versions, reprogram: true }],
    ["POST", "/reactivation", versions],
    ["POST", "/revision-draft", { version: 7 }],
    ["POST", "/cessation", { version: 7, date: "2027-04-01" }],
    ["POST", "/published-archive", { version: 7 }],
    ["POST", "/reconciliation"],
    ["GET", "/revisions?limit=20&before=9"],
    ["GET", "/application-windows?limit=20&before=5"],
  ];
  const fetch = mock.method(globalThis, "fetch", async (url, init) => {
    const [method, suffix, body] = expected.shift();
    assert.equal(url, "/api/v1/organizations/org/contribution-configurations/config" + suffix);
    assert.equal(init.method ?? "GET", method);
    assert.equal(init.signal, signal);
    assert.equal(init.cache, "no-store");
    assert.equal(init.headers.get("X-IKBS-Request"), method === "GET" ? null : "1");
    assert.deepEqual(init.body && JSON.parse(init.body), body);
    return Response.json({ nextBefore: "opaque-continuation", items: [] });
  });
  try {
    await api.saveTargeting(org, record, target, signal);
    assert.deepEqual(await api.readTargetingPreview(org, record.id, signal, "opaque-_token"), { nextBefore: "opaque-continuation", items: [] });
    for (const action of ["publish", "reprogram", "reactivate"]) await api.publishConfiguration(org, record, action, signal);
    await api.openRevisionDraft(org, record, signal);
    await api.ceaseConfiguration(org, record, "2027-04-01", signal);
    await api.archivePublishedConfiguration(org, record, signal);
    await api.reconcileConfiguration(org, record.id, signal);
    await api.readRevisions(org, record.id, signal, 9);
    await api.readApplicationWindows(org, record.id, signal, 5);
    assert.deepEqual(expected, []);
  } finally {
    fetch.mock.restore();
  }
});

test("keeps backend conflicts explicit and never retries a refused publication", async () => {
  const { configurationError, needsReload } = require(join(compiled, "features/contribution-configurations/presentation.js"));
  const signal = new AbortController().signal;
  const record = { id: "config", version: 7, draft: { draftVersion: 5 } };
  const fetch = mock.method(globalThis, "fetch", async () =>
    Response.json({ error: "CONTRIBUTION_CONFIGURATION_VERSION_CONFLICT" }, { status: 409 }));
  try {
    await assert.rejects(api.publishConfiguration("org", record, "publish", signal), error => {
      assert.equal(needsReload(error), true);
      assert.match(configurationError(error), /Relisez la dernière version/);
      return true;
    });
    assert.equal(fetch.mock.callCount(), 1);
  } finally { fetch.mock.restore(); }
});
