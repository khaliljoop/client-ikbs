import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, mock, test } from "node:test";

const require = createRequire(import.meta.url);
const compiled = mkdtempSync(join(tmpdir(), "ikbs-web-auth-"));
after(() => rmSync(compiled, { recursive: true, force: true }));
execFileSync(process.execPath, [
  require.resolve("typescript/bin/tsc"), "--target", "ES2022", "--module", "commonjs", "--skipLibCheck",
  "--rootDir", "src", "--outDir", compiled,
  "src/lib/api/auth.ts", "src/lib/api/individual-contributions.ts", "src/lib/auth/redirect.ts", "src/lib/auth/session-cookie.ts", "src/lib/auth/workspaces.ts",
]);

const { authErrorMessage, login, getSession, logout } = require(join(compiled, "lib/api/auth.js"));
const { ApiError, apiClient, SESSION_LOST_EVENT } = require(join(compiled, "lib/api/client.js"));
const { safeReturnPath, loginPath } = require(join(compiled, "lib/auth/redirect.js"));
const { sessionCookieHeader } = require(join(compiled, "lib/auth/session-cookie.js"));

test("uses a relative same-origin login with JSON and the mutation protection header", async () => {
  const profile = { user: { id: "one" } };
  const fetch = mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/api/v1/auth/login");
    assert.equal(options.credentials, "same-origin");
    assert.equal(options.cache, "no-store");
    assert.equal(options.headers.get("X-IKBS-Request"), "1");
    assert.equal(options.headers.get("content-type"), "application/json");
    assert.deepEqual(JSON.parse(options.body), { identifier: "example", password: " spaces " });
    return Response.json(profile);
  });
  try {
    assert.deepEqual(await login({ identifier: "example", password: " spaces " }), profile);
  } finally {
    fetch.mock.restore();
  }
});

test("preserves 400, 401, 403, 429 and 503, including Fastify codes", async () => {
  for (const [status, code] of [[400, "INVALID_INPUT"], [401, "INVALID_CREDENTIALS"],
    [403, "CSRF_REJECTED"], [429, "RATE_LIMITED"], [503, "AUTH_UNAVAILABLE"]]) {
    const fetch = mock.method(globalThis, "fetch", async () =>
      Response.json({ error: code, message: "Failure" }, { status, headers: { "Retry-After": "60" } }));
    try {
      await assert.rejects(login({ identifier: "fixture", password: "fixture" }), (error) =>
        error instanceof ApiError && error.status === status && error.code === code && error.retryAfter === "60");
    } finally {
      fetch.mock.restore();
    }
  }
});

test("me keeps expiration distinct from server failure, logout accepts an empty 204", async () => {
  const fetch = mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.cache, "no-store");
    if (url.endsWith("/logout")) {
      assert.equal(options.headers.get("x-ikbs-request"), "1");
      assert.equal(options.headers.get("content-type"), null);
      return new Response(null, { status: 204 });
    }
    assert.equal(options.headers.get("x-ikbs-request"), null);
    return Response.json({ error: "SESSION_EXPIRED" }, { status: 401 });
  });
  try {
    await assert.rejects(getSession(), { status: 401, code: "SESSION_EXPIRED" });
    assert.equal(await logout(), undefined);
  } finally {
    fetch.mock.restore();
  }
});

test("a 401 from an abandoned registry request cannot expire the newly displayed context", async () => {
  const controller = new AbortController();
  const browser = new EventTarget();
  let notifications = 0;
  browser.addEventListener(SESSION_LOST_EVENT, () => { notifications++; });
  Object.defineProperty(globalThis, "window", { configurable: true, value: browser });
  const fetchMock = mock.method(globalThis, "fetch", async () => {
    controller.abort();
    return Response.json({ error: "SESSION_EXPIRED" }, { status: 401 });
  });
  try {
    await assert.rejects(apiClient("/organizations/fixture/members/member/contributions/summary",
      { signal: controller.signal }), { status: 401, code: "SESSION_EXPIRED" });
    assert.equal(notifications, 0);
  } finally {
    fetchMock.mock.restore();
    delete globalThis.window;
  }
});

test("activation distinguishes missing, expired and revoked sessions without exposing credential state at login", () => {
  const message = (status, code) => authErrorMessage(new ApiError(status, code, "internal"), "activation");
  assert.match(message(401, "SESSION_REQUIRED"), /introuvable/);
  assert.match(message(401, "SESSION_EXPIRED"), /expiré/);
  assert.match(message(401, "SESSION_REVOKED"), /révoquée/);
  assert.match(message(403, "PASSWORD_CHANGE_REQUIRED"), /mot de passe personnel/);
  assert.match(message(503, "AUTH_UNAVAILABLE"), /indisponible/);
  assert.match(authErrorMessage(new ApiError(401, "INVALID_CREDENTIALS", "internal"), "login"),
    /incorrect.*expiré ou déjà utilisé/);
});

test("server cookie headers are isolated per call and never forwarded on a redirect", async () => {
  const values = ["a".repeat(43), "b".repeat(43)];
  const fetch = mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "http://127.0.0.1:3000/api/v1/auth/me");
    assert.equal(options.cache, "no-store");
    assert.equal(options.redirect, "error");
    assert.deepEqual([...options.headers], [["cookie", options.headers.get("cookie")]]);
    return Response.json({ user: { id: options.headers.get("cookie").at(-1) } });
  });
  try {
    const profiles = await Promise.all(values.map((value) => getSession({
      headers: { Cookie: sessionCookieHeader([{ value }]) },
    }, "http://127.0.0.1:3000")));
    assert.deepEqual(profiles.map(({ user }) => user.id), ["a", "b"]);
    assert.equal(sessionCookieHeader([{ value: "x; other=value" }]), undefined);
    assert.equal(sessionCookieHeader(values.map((value) => ({ value }))), undefined);
  } finally {
    fetch.mock.restore();
  }
});

test("return locations are allowlisted internal pages", () => {
  assert.equal(safeReturnPath("/espace/O1234567"), "/espace/O1234567");
  assert.equal(loginPath("/dash/organisations"), "/login?redirect=%2Fdash%2Forganisations");
  for (const value of ["https://other.test", "//other.test", "/\\other.test", "/%2Fother.test", "javascript:alert(1)",
    "/dash/../login", "/login", "/dash?redirect=https://other.test", "/dash\n", "/admin"]) {
    assert.equal(safeReturnPath(value), "/");
  }
});

const { postLoginPath, accessibleOrganizations, findWorkspace, canManageOrganizations } =
  require(join(compiled, "lib/auth/workspaces.js"));
const north = { id: "north", code: "N1234567", name: "Nord", permissions: ["organization.read", "organization.profile.update"] };
const south = { id: "south", code: "S1234567", name: "Sud", permissions: ["organization.read"] };

test("post-login routes use actual global and local capabilities", () => {
  assert.equal(postLoginPath({ globalPermissions: ["organizations.global.manage"], organizations: [] }, null), "/dash");
  assert.equal(postLoginPath({ globalPermissions: [], organizations: [north] }, null), "/espace/N1234567");
  assert.equal(postLoginPath({ globalPermissions: [], organizations: [north, south] }, null), "/espaces");
  assert.equal(postLoginPath({ globalPermissions: [], organizations: [] }, null), "/espaces");
  assert.equal(postLoginPath({ globalPermissions: ["requests.platform.review"], organizations: [] }, null), "/dash/demandes");
});

test("requested workspace is allowed only if represented by the profile", () => {
  const profile = { globalPermissions: [], organizations: [north, south] };
  assert.equal(postLoginPath(profile, "/espace/S1234567"), "/espace/S1234567");
  assert.equal(postLoginPath(profile, "/dash/organisations"), "/espaces");
  assert.equal(postLoginPath(profile, "/espace/X1234567"), "/espaces");
  assert.equal(postLoginPath(profile, "//other.test"), "/espaces");
  assert.equal(postLoginPath(profile, "/organisations"), "/organisations");
  assert.equal(canManageOrganizations(profile), false);
});

test("a removed or unreadable membership grants neither access nor edit", () => {
  const profile = { globalPermissions: ["organizations.global.manage"], organizations: [
    { ...north, permissions: ["organization.profile.update"] }, south,
  ] };
  assert.deepEqual(accessibleOrganizations(profile), [south]);
  assert.equal(findWorkspace(profile, north.code), undefined);
  assert.deepEqual(findWorkspace(profile, "s1234567")?.permissions, ["organization.read"]);
});
test("the roles menu follows server capabilities in the selected organization", () => {
  const { findWorkspace, hasWorkspacePermission, rolesManage, rolesAssign } =
    require(join(compiled, "lib/auth/workspaces.js"));
  const enabled = ["organization.read", "organization.profile.update", "members.write", "roles.manage", "roles.assign"];
  const profile = { organizations: [
    { id: "admin", code: "D1000001", role: "ORGANIZATION_ADMIN", permissions: enabled },
    { id: "member", code: "D1000002", role: "MEMBER", permissions: ["organization.read"] },
    { id: "without-grant", code: "D1000003", role: "ORGANIZATION_ADMIN", permissions: ["organization.read"] },
  ] };
  const visible = (code) => hasWorkspacePermission(findWorkspace(profile, code)?.permissions ?? [], [rolesManage, rolesAssign]);
  assert.equal(visible("D1000001"), true);
  assert.equal(visible("D1000002"), false);
  assert.equal(visible("D1000003"), false);
  assert.equal(visible("D1000004"), false);
  assert.equal(hasWorkspacePermission(["roles.assign"], [rolesManage, rolesAssign]), true);
});


test("a temporary session goes to password activation before any workspace", () => {
  assert.equal(postLoginPath({ session: { passwordChangeRequired: true },
    globalPermissions: [], organizations: [north] }, "/espace/N1234567"), "/activation-compte");
});

test("a login is usable only after a same-origin session check", async () => {
  const { loginWithSession } = require(join(compiled, "lib/api/auth.js"));
  const profile = { user: { id: "recipe" }, organizations: [] };
  const input = { identifier: "example", password: "fixture" };
  let sessionStatus = 401;
  let sessionProfile = profile;
  let requests = [];
  const stub = mock.method(globalThis, "fetch", async (url, options) => {
    requests.push(url);
    assert.equal(options.credentials, "same-origin");
    if (url.endsWith("/login")) return Response.json(profile);
    return sessionStatus === 200 ? Response.json(sessionProfile) :
      Response.json({ error: "SESSION_REQUIRED" }, { status: sessionStatus });
  });
  try {
    await assert.rejects(loginWithSession(input), error =>
      error instanceof ApiError && error.code === "LOGIN_SESSION_UNAVAILABLE" &&
      /Identifiants acceptés.*session/u.test(authErrorMessage(error, "login")));
    assert.deepEqual(requests, ["/api/v1/auth/login", "/api/v1/auth/me"]);
    requests = [];
    sessionStatus = 200;
    assert.deepEqual(await loginWithSession(input), profile);
    assert.deepEqual(requests, ["/api/v1/auth/login", "/api/v1/auth/me"]);
    sessionProfile = { ...profile, user: { id: "different" } };
    await assert.rejects(loginWithSession(input), { code: "LOGIN_SESSION_UNAVAILABLE" });
    sessionStatus = 503;
    await assert.rejects(loginWithSession(input), { status: 503 });
  } finally {
    stub.mock.restore();
  }
});

test("login restores a known nested page only for a current workspace", () => {
  const profile = { globalPermissions: [], organizations: [north] };
  const preview = "/espace/N1234567/cotisations/apercu-versement";
  assert.equal(loginPath(preview), "/login?redirect=" + encodeURIComponent(preview));
  assert.equal(postLoginPath(profile, preview), preview);
  assert.equal(postLoginPath(profile, "/espace/S1234567/cotisations/moyens-de-paiement"), "/espace/N1234567");
  assert.equal(safeReturnPath("/espace/N1234567/cotisations/../roles"), "/");
});

test("SSR selects the recipe cookie only for the exact loopback development composition", () => {
  const { sessionCookieName } = require(join(compiled, "lib/auth/session-cookie.js"));
  const local = { NODE_ENV: "development", NEXT_PUBLIC_IKBS_UNIFIED_RECIPE: "1",
    NEXT_PUBLIC_APP_URL: "http://127.0.0.1:18421", IKBS_API_ORIGIN: "http://127.0.0.1:18420" };
  const recipe = sessionCookieName(local);
  assert.equal(recipe, "__Host-ikbs_recipe_session");
  assert.equal(sessionCookieHeader([{ value: "x".repeat(43) }], recipe), recipe + "=" + "x".repeat(43));
  assert.equal(sessionCookieHeader([{ value: "invalid; other=x" }], recipe), undefined);
  for (const change of [{ NODE_ENV: "production" }, { NEXT_PUBLIC_IKBS_UNIFIED_RECIPE: "" },
    { NEXT_PUBLIC_APP_URL: "http://localhost:18421" }, { IKBS_API_ORIGIN: "https://other.test" }]) {
    assert.equal(sessionCookieName({ ...local, ...change }), "__Host-ikbs_session");
  }
});

test("separates consultation and preparation while preserving existing preview access", () => {
  const { canOpenPayments, canPreparePayments, canReadMemberDirectory } = require(join(compiled, "lib/auth/workspaces.js"));
  for (const permission of ["members.read", "members.write", "members.lifecycle"]) {
    assert.equal(canReadMemberDirectory(["contributions.payments.read", permission]), true);
  }
  assert.equal(canReadMemberDirectory(["organization.read", "contributions.payments.read"]), false);
  assert.equal(canPreparePayments(["members.write", "contributions.payments.preview"]), false);
  assert.equal(canOpenPayments(["contributions.payments.read"]), true);
  assert.equal(canOpenPayments(["contributions.obligations.read"]), true);
  assert.equal(canOpenPayments(["organization.read"]), false);
  assert.equal(canPreparePayments(["contributions.payments.read"]), false);
  assert.equal(canPreparePayments(["contributions.payments.preview", "members.read"]), true);
  assert.equal(canOpenPayments(["contributions.payments.create"]), false);
  assert.equal(canPreparePayments(["contributions.payments.create", "members.read"]), false);
  assert.equal(canOpenPayments(["contributions.payments.preview"]), false);
  assert.equal(canOpenPayments(["members.read"]), false);
  assert.equal(canOpenPayments(["contributions.payments.preview", "members.read"]), true);
  assert.equal(canOpenPayments(["contributions.payments.preview"], true), true);
});

test("confirmation remains separate from access to Versements", () => {
  const { canConfirmPayments, canOpenPayments } = require(join(compiled, "lib/auth/workspaces.js"));
  const read = ["organization.read", "members.read", "contributions.obligations.read"];
  const write = [...read, "contributions.payments.preview", "contributions.payments.create"];
  const enabled = { readOnly: false, paymentPreview: true, paymentConfirmation: true };
  assert.equal(canOpenPayments(read), true);
  assert.equal(canConfirmPayments(read, enabled), false);
  assert.equal(canConfirmPayments(write, undefined), false);
  for (const change of [{ readOnly: true }, { paymentPreview: false }, { paymentConfirmation: false }]) {
    assert.equal(canConfirmPayments(write, { ...enabled, ...change }), false);
  }
  assert.equal(canConfirmPayments(write, enabled), true);
});

test("contribution filters reject mixed period modes and empty or inverted exclusive ranges", () => {
  const { contributionFilterErrors, registryError } = require(join(compiled, "lib/api/individual-contributions.js"));
  const filters = (mode, query) => contributionFilterErrors(mode, new URLSearchParams(query));
  assert.deepEqual(filters("year", "year=2026&dueFrom=2026-12-31&dueToExclusive=2027-01-01"), {});
  assert.deepEqual(filters("interval", "periodFrom=2026-12-01&periodToExclusive=2027-01-01"), {});
  assert.ok(filters("year", "year=2026&periodFrom=2026-12-01").period);
  assert.ok(filters("interval", "year=2026").period);
  assert.ok(filters("interval", "periodFrom=2026-12-01&periodToExclusive=2026-12-01").period);
  assert.ok(filters("interval", "periodFrom=2027-01-01&periodToExclusive=2026-12-01").period);
  assert.ok(filters("year", "dueFrom=2026-12-31&dueToExclusive=2026-12-31").due);
  assert.ok(filters("interval", "dueFrom=2027-01-01&dueToExclusive=2026-12-31").due);
  assert.match(registryError(new ApiError(400, "INVALID_CONTRIBUTION_CURSOR", "", null)), /première page/);
  assert.match(registryError(new ApiError(400, "INVALID_CONTRIBUTION_QUERY", "", null)), /filtres/);
  assert.match(registryError(new ApiError(503, "CONTRIBUTION_REGISTRY_UNAVAILABLE", "", null)), /Impossible de lire/);
});
