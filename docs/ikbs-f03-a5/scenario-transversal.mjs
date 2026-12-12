import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { waitUntil, connectDebugger } from "./helpers.mjs";

const { org, euros, references, members, accounts } = JSON.parse(readFileSync("fixtures.json", "utf8"));
const profile = mkdtempSync(join(process.cwd(), "chrome-"));
const origin = "http://localhost:18472";
const base = "/api/v1/organizations/" + org + "/contribution-configurations";
const route = "/espace/A4400001/cotisations/configurations";
const chrome = spawn(process.env.IKBS_TEST_CHROME, [
  "--headless=new", "--disable-gpu", "--use-mock-keychain", "--remote-debugging-port=0", "--remote-debugging-address=127.0.0.1",
  "--user-data-dir=" + profile, "--no-first-run", "--no-default-browser-check", "--disable-background-networking",
  "--disable-component-update", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1", "about:blank",
], { stdio: "ignore" });
let cdp;
const exited = once(chrome, "exit");
const watchdog = setTimeout(() => { chrome.kill(); }, 180_000).unref();
try {
  const port = await waitUntil(() => readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0], "Démarrage Chrome");
  const opened = await fetch("http://127.0.0.1:" + port + "/json/new?" + encodeURIComponent(origin + "/login"), { method: "PUT" });
  assert.ok(opened.ok, "Ouverture de l’onglet de recette impossible");
  const debuggerTarget = await opened.json();
  assert.ok(debuggerTarget, "Onglet de recette absent");
  cdp = await connectDebugger(debuggerTarget.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Network.enable");
  cdp.onEvent(({ method, params }) => {
    if (method === "Page.javascriptDialogOpening" && params.type === "beforeunload") void cdp.send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {});
  });

  const evaluate = async (expression) => {
    const result = await cdp.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  const wait = (label, check = () => evaluate("document.body?.innerText.includes(" + JSON.stringify(label) + ")")) =>
    waitUntil(check, label, 30);
  const click = label => wait("Bouton " + label, () => evaluate(`(() => { const button = [...document.querySelectorAll("button")].find(b => b.innerText.trim()===${JSON.stringify(label)} && !b.disabled); if (!button) return false; button.click(); return true; })()`));
  const visit = async (path) => {
    await cdp.send("Page.navigate", { url: origin + path });
    await wait("Navigation " + path, () => evaluate("location.pathname===" + JSON.stringify(path) + "&&document.readyState==='complete'"));
  };
  const api = async (method, path, payload, status, csrf = true) => {
    const [code, body] = await evaluate(`(async () => {
      const response = await fetch(${JSON.stringify(path)}, {
        method:${JSON.stringify(method)},credentials:"same-origin",headers:{...(${csrf}&&{"X-IKBS-Request":"1"}),...(${payload !== undefined}&&{"Content-Type":"application/json"})},
        body:${JSON.stringify(JSON.stringify(payload))}
      });
      return [response.status,await response.json().catch(()=>null)];
    })()`);
    assert.equal(code, status, path + ": " + body?.error);
    return body;
  };
  const login = async (name) => {
    await visit("/login");
    await api("POST", "/api/v1/auth/login", { identifier: accounts[name].email, password: accounts[name].password }, 200);
  };
  const capture = async (name, width = 1280, height = 900, section) => {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await evaluate(`document.querySelectorAll('button[aria-label="Fermer"]').forEach(button=>button.click())`);
    if (section) await evaluate("document.querySelector(" + JSON.stringify(section) + ")?.scrollIntoView({block:'center'})");
    await delay(400);
    await wait("Affichage sans débordement à " + width + " px", () => evaluate("innerWidth===" + width + " && document.documentElement.scrollWidth<=innerWidth"));
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(name + ".png", Buffer.from(data, "base64"));
  };
  const root = "/api/v1/organizations/" + org;
  const snapshot = () => JSON.parse(execFileSync("/usr/bin/sandbox-exec", ["-f","loopback.sb",process.execPath,"firestore-fixture.mjs"], {
    env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: "test", FIRESTORE_EMULATOR_HOST: "127.0.0.1:18082",
      FIREBASE_PROJECT_ID: "demo-ikbs-l1a", METADATA_SERVER_DETECTION: "none" }, encoding: "utf8",
  }));
  const initial = snapshot();
  await login("admin");
  await visit(route);
  await wait("Configurations des cotisations");
  const settings = await api("GET", root + "/settings", undefined, 200);
  assert.equal(settings.currencyCode, "XOF");
  assert.equal(settings.timeZone, "Africa/Dakar");
  await api("PUT", root + "/settings", { version: settings.version - 1, timeZone: "UTC" }, 409);
  const changedSettings = await api("PUT", root + "/settings", { version: settings.version, currencyCode: "EUR", timeZone: "UTC" }, 200);
  await api("PUT", root + "/settings", { version: changedSettings.version, currencyCode: "XOF", timeZone: "Africa/Dakar" }, 200);
  const reloadedSettings = await api("GET", root + "/settings", undefined, 200);
  assert.equal(reloadedSettings.currencyCode, "XOF");
  assert.equal(reloadedSettings.timeZone, "Africa/Dakar");
  assert.equal((await api("GET", "/api/v1/organizations/" + euros + "/settings", undefined, 200)).currencyCode, "EUR");
  const category = await api("POST", root + "/member-categories", { name: "Catégorie A5" }, 201);
  const renamed = await api("PATCH", root + "/member-categories/" + category.id, { version: category.version, name: "Catégorie A5 retouchée" }, 200);
  assert.equal(renamed.name, "Catégorie A5 retouchée");
  const membersCreated = [];
  for (const tag of ["alpha", "beta"]) {
    membersCreated.push(await api("POST", root + "/members", {
      username: "a5-" + tag, firstName: "Fiche", lastName: tag, email: "a5-" + tag + "@example.test",
    }, 201));
  }
  const directory = root + "/members/" + membersCreated[0].id;
  await api("PUT", directory + "/category", { categoryId: members[0].id, version: 0 }, 200);
  writeFileSync("clock.txt","2027-01-16T12:00:00Z");
  await api("PUT", directory + "/category", { categoryId: renamed.id, version: 1 }, 200);
  await api("PATCH", root + "/member-categories/" + renamed.id + "/status", { version: renamed.version, status: "ARCHIVED" }, 409);
  writeFileSync("clock.txt","2027-01-17T12:00:00Z");
  await api("POST", directory + "/category/remove", { version: 2 }, 200);
  const events = await api("GET", directory + "/category-events", undefined, 200);
  assert.equal(events.items.length, 3);
  await api("PUT", directory + "/category", { categoryId: members[0].id, version: 3 }, 200);
  const commissions = [];
  for (const name of ["A5 Commission alpha", "A5 Commission bêta"]) {
    const commission = await api("POST", root + "/commissions", { name }, 201);
    commissions.push(commission.id);
    await api("POST", root + "/commissions/" + commission.id + "/members", { memberId: membersCreated[0].id }, 201);
  }
  await api("PATCH", root + "/members/" + membersCreated[1].id + "/status", { expectedStatus: "ACTIVE", status: "INACTIVE" }, 200);
  const cases = [
    ["DAILY", { kind: "DAYS_AFTER_EFFECTIVE_START", days: 0 }, "FIXED", "ALL_MEMBERS"],
    ["WEEKLY", { kind: "CALENDAR_DAY", day: 7 }, "FREE", "INDIVIDUAL"],
    ["MONTHLY", { kind: "CALENDAR_DAY", day: 31 }, "BY_CATEGORY", "BY_CATEGORY"],
    ["QUARTERLY", { kind: "CALENDAR_DAY", day: 31, monthInPeriod: 3 }, "FIXED", "BY_COMMISSION"],
    ["SEMI_ANNUAL", { kind: "PERIOD_END" }, "FIXED", "ALL_MEMBERS"],
    ["ANNUAL", { kind: "CALENDAR_DAY", day: 31, monthInPeriod: 12 }, "FIXED", "ALL_MEMBERS"],
    ["ONE_TIME", { kind: "DAYS_AFTER_EFFECTIVE_START", days: 7 }, "FIXED", "ALL_MEMBERS"],
  ];
  const proof = [];
  for (const [frequency, paymentDeadlineRule, mode, targetingMode] of cases) {
    const name = "Type A5 " + frequency;
    const type = await api("POST", root + "/contribution-types", { name, description: null }, 201);
    if (frequency === "DAILY") {
      await api("POST", root + "/contribution-types", { name, description: null }, 409);
      await api("PATCH", root + "/contribution-types/" + type.id, { version: type.version, description: "A5" }, 200);
    }
    const config = await api("POST", base, { name: "Cotisation A5 " + frequency, description: null, contributionTypeId: type.id }, 201);
    const url = base + "/" + config.id;
    const versions = value => ({ version: value.version, draftVersion: value.draft.draftVersion });
    const pricing = { mode, currencyCode: "XOF", ...(mode === "FIXED" && { amountMinor: 2000 }),
      ...(mode === "BY_CATEGORY" && { rates: [{ categoryId: members[0].id, amountMinor: 5000 }, { categoryId: members[1].id, amountMinor: 6000 }] }) };
    const startDate = "2027-01-17", endDate = frequency === "DAILY" || frequency === "ONE_TIME" ? null : "2027-12-30";
    const stored = await api("PUT", url + "/draft", {
      ...versions(config), required: mode !== "FREE", frequency, startDate, endDate, paymentDeadlineRule, pricing,
    }, 200);
    const targets = { BY_CATEGORY: [members[0].id], BY_COMMISSION: commissions, INDIVIDUAL: membersCreated.map(member => member.id) };
    const targeting = { mode: targetingMode, ...(targets[targetingMode] && { ids: targets[targetingMode] }) };
    const targeted = await api("PUT", url + "/targeting", { ...versions(stored), targeting }, 200);
    const preview = await api("GET", url + "/targeting-preview", undefined, 200);
    assert.equal(preview.historicalEligibility, "INDETERMINATE");
    if (targetingMode === "BY_COMMISSION") assert.deepEqual(preview.items.map(item => item.memberId), [membersCreated[0].id]);
    if (targetingMode === "INDIVIDUAL") assert.deepEqual(preview.items.map(item => item.admissible).sort(), [false, true]);
    const validation = await api("GET", url + "/validation", undefined, 200);
    assert.equal(validation.valid, true, JSON.stringify(validation.errors));
    const calendar = await api("GET", url + "/calendar?from=2027-01-17&to=2027-03-02&limit=5", undefined, 200);
    assert.ok(calendar.items.length);
    const published = await api("POST", url + "/publications", versions(targeted), 201);
    assert.equal(published.revision.frequency, frequency);
    assert.deepEqual(published.revision.paymentDeadlineRule, paymentDeadlineRule);
    assert.deepEqual(published.revision.pricing, pricing);
    assert.deepEqual(published.revision.targeting, targeting);
    assert.equal(published.revision.timeZone, "Africa/Dakar");
    const history = await api("GET", url + "/application-windows", undefined, 200);
    assert.equal(history.items[0].endDateExclusive, endDate ? "2027-12-31" : null);
    if (frequency === "MONTHLY") {
      await visit(route + "/" + config.id);
      await wait("Historique des révisions");
      await wait("Montant par catégorie");
      await capture("a5-transversal");
    }
    proof.push({ frequency, startDate, endDate, rule: paymentDeadlineRule, mode, targetingMode,
      status: 201, state: published.applicationState, calendar: calendar.items[0] });
    console.log("PASS " + frequency + " HTTP 201");
  }
  const locked = await api("GET", root + "/settings", undefined, 200);
  assert.equal(locked.currencyLocked, true);
  await api("PUT", root + "/settings", { version: locked.version, currencyCode: "EUR" }, 409);
  const after = snapshot();
  const grouped = {};
  for (const path of new Set([...Object.keys(initial), ...Object.keys(after)])) {
    if (initial[path] === after[path]) continue;
    assert.doesNotMatch(path, /obligation|payment|allocation|receipt/i);
    const group = path.split("/").filter((_, i) => i % 2 === 0).join("/");
    grouped[group] = (grouped[group] ?? 0) + 1;
  }
  writeFileSync("a5-transversal.json", JSON.stringify({ proof, grouped, before: Object.keys(initial).length, after: Object.keys(after).length }, null, 2));
  console.log("PASS transversal A5 · sept périodicités et inventaire");
} finally {
  clearTimeout(watchdog);
  cdp?.close();
  if (!chrome.killed) chrome.kill();
  await exited.catch(() => {});
  rmSync(profile, { recursive: true, force: true });
}
