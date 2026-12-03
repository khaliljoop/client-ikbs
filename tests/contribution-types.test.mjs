import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, mock, test } from "node:test";

const require = createRequire(import.meta.url);
const compiled = mkdtempSync(join(tmpdir(), "ikbs-web-types-"));
after(() => rmSync(compiled, { recursive: true, force: true }));
execFileSync(process.execPath, [require.resolve("typescript/bin/tsc"), "--target", "ES2022", "--module", "commonjs",
  "--skipLibCheck", "--rootDir", "src", "--outDir", compiled, "src/features/contribution-types/presentation.ts", "src/lib/api/contribution-types.ts"]);
const endpoints = require(join(compiled, "lib/api/contribution-types.js"));
const { ApiError } = require(join(compiled, "lib/api/client.js"));
const { typeChanges, typeError, versionConflict, formValues } = require(join(compiled, "features/contribution-types/presentation.js"));

test("uses scoped Fastify endpoints and sends optimistic versions only for edit and archive", async () => {
  const org = "10000000-0000-4000-8000-000000000001";
  const record = "10000000-0000-4000-8000-000000000002";
  const signal = new AbortController().signal;
  const expectations = [
    ["GET", "?page=3&limit=10&search=COT-000010&status=ARCHIVED", undefined],
    ["GET", "/" + record, undefined],
    ["POST", "", { name: "Type", description: null }],
    ["PATCH", "/" + record, { version: 2, description: null }],
    ["PATCH", "/" + record + "/status", { version: 3, status: "ARCHIVED" }],
  ];
  const fetch = mock.method(globalThis, "fetch", async (url, init) => {
    const [method, suffix, body] = expectations.shift();
    assert.equal(url, "/api/v1/organizations/" + org + "/contribution-types" + suffix);
    assert.equal(init.method ?? "GET", method);
    assert.equal(init.cache, "no-store");
    assert.equal(init.credentials, "same-origin");
    assert.equal(init.signal, signal);
    assert.deepEqual(init.body ? JSON.parse(init.body) : undefined, body);
    assert.equal(init.headers.get("X-IKBS-Request"), method === "GET" ? null : "1");
    return Response.json({});
  });
  try {
    await endpoints.listContributionTypes(org, { page: 3, limit: 10, search: "COT-000010", status: "ARCHIVED" }, signal);
    await endpoints.getContributionType(org, record, signal);
    await endpoints.createContributionType(org, { name: "Type", description: null }, signal);
    await endpoints.updateContributionType(org, record, { version: 2, description: null }, signal);
    await endpoints.archiveContributionType(org, record, 3, signal);
    assert.equal(expectations.length, 0);
  } finally {
    fetch.mock.restore();
  }
});

test("detects no-op edits, trims fields and leaves normalization to Fastify", () => {
  assert.deepEqual(formValues("  FONDS  de solidarité ", " "), { name: "FONDS  de solidarité", description: null });
  const before = { name: "Fonds de solidarité", description: "Texte" };
  assert.deepEqual(typeChanges(before, formValues(" Fonds de solidarité ", " Texte ")), {});
  assert.deepEqual(typeChanges(before, formValues(" Fonds de solidarité ", " ")), { description: null });
});

test("presents safe distinct messages for duplicates, state, versions and transport errors", () => {
  for (const [status, code, message] of [
    [409, "CONTRIBUTION_TYPE_NAME_ALREADY_EXISTS", /déjà ce libellé/],
    [409, "CONTRIBUTION_TYPE_IN_USE", /active ou planifiée/],
    [409, "CONTRIBUTION_TYPE_VERSION_CONFLICT", /a changé/],
    [409, "CONTRIBUTION_TYPE_ARCHIVED", /est archivé/],
    [413, "REQUEST_BODY_TOO_LARGE", /volumineuses/],
    [403, "CSRF", /droits/], [401, "SESSION", /session/], [404, "NOT_FOUND", /introuvable/],
  ]) {
    const error = new ApiError(status, code, "information privée");
    assert.match(typeError(error), message);
    assert.doesNotMatch(typeError(error), /information privée/);
    assert.equal(versionConflict(error), ["CONTRIBUTION_TYPE_VERSION_CONFLICT", "CONTRIBUTION_TYPE_ARCHIVED"].includes(code));
  }
  assert.match(typeError(new TypeError("network")), /réseau/);
});
