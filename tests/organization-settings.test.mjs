import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, mock, test } from "node:test";

const require = createRequire(import.meta.url);
const compiled = mkdtempSync(join(tmpdir(), "ikbs-web-settings-"));
after(() => rmSync(compiled, { recursive: true, force: true }));
execFileSync(process.execPath, [require.resolve("typescript/bin/tsc"), "--target", "ES2022", "--module", "commonjs",
  "--skipLibCheck", "--rootDir", "src", "--outDir", compiled, "src/features/organization-settings/presentation.ts", "src/lib/api/organization-settings.ts"]);
const { readSettings, saveSettings, readSettingsHistory, readSupportedCurrencies } = require(join(compiled, "lib/api/organization-settings.js"));
const { ApiError } = require(join(compiled, "lib/api/client.js"));
const { settingsChanges, settingsError, settingsSuccess, validTimeZone, toInput } = require(join(compiled, "features/organization-settings/presentation.js"));

test("uses scoped UUID requests, no-store, cursor and the existing CSRF header", async () => {
  const id = "10000000-0000-4000-8000-000000000001";
  const signal = new AbortController().signal;
  const expected = [
    ["", "GET", undefined], ["/supported-currencies", "GET", undefined],
    ["", "PUT", { version: 0, currencyCode: "XOF" }], ["/history?limit=10&before=4", "GET", undefined],
  ];
  const f = mock.method(globalThis, "fetch", async (url, options) => {
    const [suffix, method, body] = expected.shift();
    assert.equal(url, "/api/v1/organizations/" + id + "/settings" + suffix);
    assert.equal(options.method ?? "GET", method);
    assert.equal(options.signal, signal);
    assert.equal(options.cache, "no-store");
    assert.equal(options.credentials, "same-origin");
    assert.equal(options.headers.get("X-IKBS-Request"), method === "PUT" ? "1" : null);
    assert.deepEqual(options.body ? JSON.parse(options.body) : undefined, body);
    return Response.json({});
  });
  try {
    await readSettings(id, signal);
    await readSupportedCurrencies(id, signal);
    await saveSettings(id, { version: 0, currencyCode: "XOF" }, signal);
    await readSettingsHistory(id, signal, 4);
    assert.equal(expected.length, 0);
  } finally {
    f.mock.restore();
  }
});

test("sends only explicit changed values and preserves a locked currency", () => {
  const initial = { currencyCode: null, timeZone: null, currencyLocked: false };
  assert.deepEqual(toInput(initial), { currencyCode: "", timeZone: "" });
  assert.deepEqual(settingsChanges(initial, { currencyCode: "", timeZone: "" }), {});
  assert.deepEqual(settingsChanges(initial, { currencyCode: "XOF", timeZone: "" }), { currencyCode: "XOF" });
  assert.deepEqual(settingsChanges({ currencyCode: "EUR", timeZone: null, currencyLocked: true },
    { currencyCode: "XOF", timeZone: " Africa/Dakar " }), { timeZone: "Africa/Dakar" });
  for (const zone of ["Africa/Dakar", "Africa/Abidjan", "UTC"]) assert.ok(validTimeZone(zone));
  for (const zone of ["", "+01:00", "Mars/Olympus"]) assert.equal(validTimeZone(zone), false);
});

test("distinguishes stale versions, financial lock and calendar regression without raw error exposure", () => {
  for (const [status, code, message] of [
    [400, "BAD_INPUT", /Vérifiez/], [401, "SESSION_EXPIRED", /session/], [403, "CSRF", /autorisation/],
    [404, "NOT_FOUND", /introuvable/], [409, "ORGANIZATION_SETTINGS_VERSION_CONFLICT", /dernière lecture/],
    [409, "ORGANIZATION_CURRENCY_LOCKED", /verrouillée/], [409, "ORGANIZATION_CALENDAR_DATE_REGRESSION", /reculer/],
    [503, "UNAVAILABLE", /indisponible/],
  ]) {
    const text = settingsError(new ApiError(status, code, "private details"));
    assert.match(text, message);
    assert.doesNotMatch(text, /private details/);
  }
  assert.match(settingsError(new TypeError("fetch failed")), /réseau/);
});

test("reports the saved fields and ignores an equivalent IANA timezone", () => {
  assert.match(settingsSuccess({ currencyCode: "XOF" }), /^La devise de référence/);
  assert.match(settingsSuccess({ timeZone: "Africa/Dakar" }), /^Le fuseau horaire/);
  assert.match(settingsSuccess({ currencyCode: "XOF", timeZone: "Africa/Dakar" }), /^Les paramètres de l’organisation/);
  const saved = { currencyCode: "XOF", timeZone: "Africa/Dakar", currencyLocked: false };
  assert.deepEqual(settingsChanges(saved, { currencyCode: "XOF", timeZone: "africa/dakar" }), {});
  assert.deepEqual(settingsChanges(saved, { currencyCode: "XOF", timeZone: "Europe/Paris" }), { timeZone: "Europe/Paris" });
});
