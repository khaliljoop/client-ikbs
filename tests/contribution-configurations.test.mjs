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
  "--rootDir", "src", "--outDir", compiled, "src/features/contribution-configurations/presentation.ts", "src/lib/api/contribution-configurations.ts"]);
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
