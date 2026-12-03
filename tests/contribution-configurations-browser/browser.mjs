import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { waitUntil, connectDebugger } from "./helpers.mjs";

const { org, euros, locked, references, members, accounts } = JSON.parse(readFileSync("fixtures.json", "utf8"));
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
  const target = await opened.json();
  assert.ok(target, "Onglet de recette absent");
  cdp = await connectDebugger(target.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Network.enable");
  cdp.onEvent(({ method, params }) => {
    if (method === "Page.javascriptDialogOpening" && params.type === "beforeunload") void cdp.send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {});
  });

  const mutations = [];
  cdp.onEvent((event) => {
    if (event.method === "Network.requestWillBeSent" && ["POST", "PATCH", "PUT"].includes(event.params.request.method)
      && (event.params.request.url.includes("/contribution-configurations") || /\/category(?:\/remove)?$/.test(event.params.request.url))) mutations.push(event.params.request.method);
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
        method:${JSON.stringify(method)},credentials:"same-origin",headers:{...(${csrf}&&{"X-IKBS-Request":"1"}),"Content-Type":"application/json"},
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
  const capture = async (name, width = 1280, height = 900) => {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await delay(400);
    await wait("Affichage sans débordement à " + width + " px", () => evaluate("innerWidth===" + width + " && document.documentElement.scrollWidth<=innerWidth"));
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(name + ".png", Buffer.from(data, "base64"));
  };
  const baseFor = id => "/api/v1/organizations/" + id + "/contribution-configurations";
  const screen = code => "/espace/" + code + "/cotisations/configurations";
  const snapshot = () => JSON.parse(execFileSync("/usr/bin/sandbox-exec", ["-f", "loopback.sb", process.execPath, "firestore-fixture.mjs"], {
    env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: "test", FIRESTORE_EMULATOR_HOST: "127.0.0.1:18082",
      FIREBASE_PROJECT_ID: "demo-ikbs-l1a", METADATA_SERVER_DETECTION: "none" },
    encoding: "utf8",
  }));
  let blocked;
  const debuggerErrors = [];
  const resume = (method, params) => {
    void cdp.send(method, params).catch(error => {
      if (!/Fetch domain is not enabled|Invalid InterceptionId|Invalid requestId/i.test(error.message)) debuggerErrors.push(error.message);
    });
  };
  cdp.onEvent(({ method, params }) => {
    if (method !== "Fetch.requestPaused") return;
    if (blocked?.method === params.request.method && !blocked.used) {
      blocked.used = true;
      if (blocked.hold) blocked.requestId = params.requestId;
      else resume("Fetch.failRequest", { requestId: params.requestId, errorReason: "Failed" });
    } else resume("Fetch.continueRequest", { requestId: params.requestId });
  });
  const intercept = (path, method, hold = false) => {
    blocked = { method, hold };
    return cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*" + path + "*", requestStage: "Request" }] });
  };
  const release = () => cdp.send("Fetch.disable");
  const choose = (label, value) => wait("Champ " + label, () => evaluate(`(() => {
    const input=[...document.querySelectorAll('label')].find(e=>e.innerText.trim().startsWith(${JSON.stringify(label)}) && e.offsetWidth)?.querySelector('input,select,textarea');
    if (!input || input.disabled) return false;
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input),"value").set.call(input,${JSON.stringify(value)});
    input.dispatchEvent(new Event(input.tagName==="SELECT"?"change":"input",{bubbles:true}));
    return true;
  })()`));
  const category = item => item.code + " · " + item.name;
  const save = () => click("Enregistrer le brouillon");
  const pricing = () => click("3. Tarification");
  const schedule = () => click("2. Périodicité et calendrier");
  const verify = () => click("4. Vérification");
  const nameAndType = async (code, reference, name) => {
    await visit(screen(code) + "/nouvelle");
    await click("Choisir un type");
    await click(category(reference));
    await choose("Libellé", name);
  };
  const getOnly = async name => (await api("GET", base + "?search=" + encodeURIComponent(name), undefined, 200)).items;
  const settingsPath = "/api/v1/organizations/" + euros + "/settings";
  const delta = (before, after) => [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(path => before[path] !== after[path]);

  await login("admin");
  await visit(route);
  await wait("Aucune configuration pour ces critères.");
  await wait("Menu Cotisations", () => evaluate("!!document.querySelector('nav a[href$=\"/cotisations/configurations\"]')"));
  const before = snapshot();
  await nameAndType("A4400001", references[0], "Mensuelle solidaire");
  await capture("01-general");
  await schedule();
  await choose("Périodicité", "MONTHLY");
  await choose("Caractère", "true");
  await choose("Date de début", "2026-02-12");
  await choose("Date de fin inclusive", "2026-04-14");
  await choose("Règle de date limite", "CALENDAR_DAY");
  await choose("Jour du mois", "31");
  await capture("02-calendrier-regles");
  await pricing();
  await wait("Devise de l’organisation : XOF");
  await choose("Mode de tarification", "BY_CATEGORY");
  for (const item of members.slice(0, 2)) {
    await click("Ajouter une catégorie");
    assert.equal(await evaluate("document.body.innerText.includes('Catégorie historique')"), false);
    await click(category(item));
    const index = members.findIndex(ref => ref.id === item.id);
    await evaluate(`(() => {
      const input=[...document.querySelectorAll('input[inputmode=decimal]')][${index}];
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,${JSON.stringify(index === 0 ? "5 000" : "7500")});
      input.dispatchEvent(new Event("input",{bubbles:true}));
    })()`);
  }
  await capture("03-par-categorie");
  await intercept(base, "PUT");
  await save();
  await wait("les informations générales sont enregistrées");
  await release();
  const [createdOnly] = await getOnly("Mensuelle solidaire");
  assert.ok(createdOnly);
  const draftOnly = await api("GET", base + "/" + createdOnly.id, undefined, 200);
  assert.equal(draftOnly.draft.draftVersion, 1);
  await save();
  await wait("Brouillon enregistré.");
  const [saved] = await getOnly("Mensuelle solidaire");
  assert.equal(saved.id, createdOnly.id);
  assert.equal((await getOnly("Mensuelle solidaire")).length, 1);
  const detailPath = base + "/" + saved.id;
  const monthly = await api("GET", detailPath, undefined, 200);
  assert.equal(monthly.draft.endDate, "2026-04-14");
  assert.deepEqual(monthly.draft.pricing.rates, [{ categoryId: members[0].id, amountMinor: 5000 },
    { categoryId: members[1].id, amountMinor: 7500 }]);
  await verify();
  await click("Vérifier les règles");
  await wait("Règles vérifiées avec succès.");
  await capture("04-verification");
  await click("Prévisualiser");
  await wait("M:2026-02");
  await wait("Dernier jour du mois");
  await wait("Période partielle");
  await capture("05-apercu");
  const month = await api("GET", detailPath + "/calendar?from=2026-02-01&to=2026-04-30&limit=1", undefined, 200);
  assert.equal(month.items[0].dueDate, "2026-02-28");
  assert.ok(month.nextContinuation);
  const march = await api("GET", detailPath + "/calendar?from=2026-02-01&to=2026-04-30&limit=1&continuation=" +
    encodeURIComponent(month.nextContinuation), undefined, 200);
  assert.equal(march.items[0].occurrenceKey, "M:2026-03");
  await capture("06-mobile", 390, 844);
  await cdp.send("Emulation.clearDeviceMetricsOverride");

  await visit(screen("A4400001") + "/" + saved.id);
  await choose("Libellé", "Mensuelle locale révisée");
  const remote = await api("PATCH", detailPath, { version: monthly.version, description: "Description concurrente" }, 200);
  await save();
  await wait("Cette configuration a changé.");
  await click("Relire la dernière version");
  await wait("Dernière version relue.");
  await save();
  await wait("Brouillon enregistré.");
  const edited = await api("GET", detailPath, undefined, 200);
  assert.equal(edited.description, "Description concurrente");
  assert.equal(edited.name, "Mensuelle locale révisée");
  assert.ok(edited.version > remote.version);

  await nameAndType("A4400002", references[1], "Ponctuelle EUR");
  await schedule();
  await choose("Caractère", "false");
  await choose("Périodicité", "ONE_TIME");
  await choose("Date de début", "2026-03-15");
  await choose("Règle de date limite", "DAYS_AFTER_EFFECTIVE_START");
  await choose("Nombre de jours", "7");
  await pricing();
  await wait("Devise de l’organisation : EUR");
  await choose("Mode de tarification", "FIXED");
  await choose("Montant par occurrence", "12,501");
  await wait("2 décimales maximum");
  await choose("Montant par occurrence", "12,50");
  await capture("07-fixe");
  await save();
  await wait("Brouillon enregistré.");
  const euroBase = baseFor(euros);
  const [single] = (await api("GET", euroBase, undefined, 200)).items;
  const singlePath = euroBase + "/" + single.id;
  const singleDetail = await api("GET", singlePath, undefined, 200);
  assert.equal(singleDetail.draft.pricing.amountMinor, 1250);
  const occurrences = await api("GET", singlePath + "/calendar?from=2026-03-01&to=2026-12-31", undefined, 200);
  assert.deepEqual(occurrences.items.map(item => [item.occurrenceKey, item.dueDate]), [["O:ONE", "2026-03-22"]]);
  await choose("Montant par occurrence", "14,00");
  const currencyBefore = snapshot();
  const euroSettings = await api("GET", settingsPath, undefined, 200);
  await api("PUT", settingsPath, { version: euroSettings.version, currencyCode: "XOF" }, 200);
  const deliberateSettings = delta(currencyBefore, snapshot()).filter(path => path.startsWith("ikbs_organization_settings_v1/" + euros + "/"));
  assert.equal(deliberateSettings.length, 2);
  assert.ok(deliberateSettings.every(path => path.includes("/settings/current") || path.includes("/settings_events/")));
  await save();
  await wait("La devise a changé pendant l’édition.");
  await wait("Les montants restent exprimés dans leur devise d’origine.");
  assert.equal((await api("GET", singlePath, undefined, 200)).draft.pricing.amountMinor, 1250);
  await cdp.send("Page.navigate", { url: origin + screen("A4400001") });

  await nameAndType("A4400001", references[0], "Facultative libre");
  await schedule();
  await choose("Caractère", "false");
  await choose("Périodicité", "WEEKLY");
  await choose("Date de début", "2026-01-01");
  await choose("Règle de date limite", "PERIOD_END");
  await pricing();
  await wait("Devise de l’organisation : XOF");
  await choose("Mode de tarification", "FREE");
  await capture("08-libre");
  await save();
  await wait("Brouillon enregistré.");
  const [free] = await getOnly("Facultative libre");
  const freePath = base + "/" + free.id;
  assert.equal((await api("GET", freePath, undefined, 200)).draft.pricing.mode, "FREE");
  await schedule();
  await choose("Caractère", "true");
  await save();
  await wait("Le montant libre exige une cotisation facultative.");
  await choose("Caractère", "false");
  await verify();
  await choose("Début de la fenêtre", "2026-01-01");
  await choose("Fin de la fenêtre", "2026-12-31");
  await click("Prévisualiser");
  await click("Charger la suite");
  await wait("W:2026-W21");
  await click("Archiver la configuration");
  await click("Annuler");
  assert.equal((await api("GET", freePath, undefined, 200)).status, "DRAFT");
  await click("Archiver la configuration");
  await click("Confirmer l’archivage");
  await wait("Configuration archivée.");
  await wait("Mode lecture seule.");
  const archived = await api("GET", freePath, undefined, 200);
  assert.equal((await api("PATCH", freePath + "/status", { version: archived.version, status: "DRAFT" }, 409)).error,
    "CONTRIBUTION_CONFIGURATION_INVALID_TRANSITION");

  await nameAndType("A4400003", references[2], "Incomplète");
  await wait("Devise manquante.");
  await save();
  await wait("Brouillon enregistré.");
  await verify();
  await click("Vérifier les règles");
  await wait("Des règles doivent être complétées ou corrigées.");
  await wait("Le fuseau horaire de l’organisation doit être configuré.");
  await capture("09-validation-incomplete");
  await visit(route);
  for (let index = 0; index < 10; index++) await api("POST", base, {
    contributionTypeId: references[0].id, name: "Brouillon synthétique " + index,
  }, 201);
  await click("Actualiser");
  await click("Suivant");
  await wait("CFG-000011");
  await choose("Rechercher par code", "CFG-000001");
  await wait("Mensuelle locale révisée");
  await click("Filtrer par type");
  await click(category(references[0]));
  await wait("Mensuelle locale révisée");
  await choose("Statut", "ARCHIVED");
  await wait("Aucune configuration pour ces critères.");
  await api("GET", baseFor(locked) + "/" + saved.id, undefined, 404);
  const controls = await api("POST", base, { contributionTypeId: references[0].id, name: "Contrôles de calendrier" }, 201);
  const controlsPath = base + "/" + controls.id;
  let latest = controls;
  for (const [frequency, rule, prefix] of [
    ["DAILY", { kind: "PERIOD_END" }, "D:"],
    ["QUARTERLY", { kind: "CALENDAR_DAY", day: 31, monthInPeriod: 2 }, "Q:"],
    ["SEMI_ANNUAL", { kind: "CALENDAR_DAY", day: 3, monthInPeriod: 6 }, "S:"],
    ["ANNUAL", { kind: "CALENDAR_DAY", day: 31, monthInPeriod: 12 }, "Y:"],
  ]) {
    latest = await api("PUT", controlsPath + "/draft", {
      version: latest.version, draftVersion: latest.draft.draftVersion, required: false, frequency,
      startDate: "2026-01-10", endDate: "2027-12-31", paymentDeadlineRule: rule, pricing: { mode: "FREE", currencyCode: "XOF" },
    }, 200);
    const result = await api("GET", controlsPath + "/calendar?from=2026-01-01&to=2027-12-31&limit=1", undefined, 200);
    assert.ok(result.items[0].occurrenceKey.startsWith(prefix));
  }
  const dailyWindow = "?from=2026-01-01&to=2027-12-31&limit=1";
  const annual = await api("GET", controlsPath + "/calendar" + dailyWindow, undefined, 200);
  assert.ok(annual.nextContinuation);
  const deniedBefore = snapshot();
  await api("PATCH", controlsPath, { version: latest.version, name: "Sans CSRF" }, 403, false);
  assert.deepEqual(delta(deniedBefore, snapshot()).filter(path => !path.startsWith("ikbs_sessions_v2/")), []);
  latest = await api("PUT", controlsPath + "/draft", {
    version: latest.version, draftVersion: latest.draft.draftVersion, required: false, frequency: "DAILY",
    startDate: "2026-01-10", endDate: "2027-12-31", paymentDeadlineRule: { kind: "PERIOD_END" },
    pricing: { mode: "BY_CATEGORY", currencyCode: "XOF", rates: [{ categoryId: members[2].id, amountMinor: 1000 }] },
  }, 200);
  await api("GET", controlsPath + "/calendar" + dailyWindow + "&continuation=" + encodeURIComponent(annual.nextContinuation), undefined, 400);
  await visit(route + "/" + controls.id);
  await pricing();
  await click("Vérifier la catégorie");
  await wait(category(members[2]) + " (archivé)");
  await verify();
  await click("Vérifier les règles");
  await wait("La catégorie du tarif est archivée.");
  await click("1. Informations générales");
  await choose("Libellé", "Vérification obsolète");
  await verify();
  await wait("Les contrôles portent sur les données enregistrées.");
  await click("Vérifier les règles");
  await wait("Versions évaluées");

  await visit(screen("A4400004"));
  await wait("Aucune configuration pour ces critères.");
  assert.equal(await evaluate("document.body.innerText.includes('Mensuelle locale révisée')"), false);

  await login("reader");
  await visit(screen("A4400001") + "/" + saved.id);
  await wait("Mode lecture seule.");
  assert.equal(await evaluate("document.body.innerText.includes('Enregistrer le brouillon')"), false);
  await api("PATCH", detailPath, { version: edited.version, name: "Refus" }, 403);
  await api("GET", baseFor(locked), undefined, 404);
  const session = (await cdp.send("Network.getCookies", { urls: [origin] })).cookies.find(cookie => cookie.name === "__Host-ikbs_session");
  assert.ok(session);
  const logout = await fetch(origin + "/api/v1/auth/logout", { method: "POST", redirect: "error",
    headers: { Cookie: session.name + "=" + session.value, Origin: origin, "X-IKBS-Request": "1" } });
  assert.equal(logout.status, 204);
  await click("4. Vérification");
  await click("Vérifier les règles");
  await wait("Session révoquée", () => evaluate("location.pathname==='/login'"));
  assert.equal(await evaluate("document.body.innerText.includes('Mensuelle locale révisée')"), false);
  await login("denied");
  await visit(route);
  await wait("Espace indisponible");
  const beforeRefused = snapshot();
  await api("GET", detailPath, undefined, 403);
  assert.deepEqual(delta(beforeRefused, snapshot()).filter(path => !/^ikbs_sessions_v2\//.test(path)), []);
  const after = snapshot();
  const changed = delta(before, after).filter(path => !deliberateSettings.includes(path));
  const groups = Object.groupBy(changed, path => path.split("/").filter((_, index) => index % 2 === 0).join("/"));
  assert.ok(changed.length > 0 && changed.every(path => /^ikbs_(sessions|login_limits)_v2\//.test(path) ||
    /^ikbs_contributions_v1\/[^/]+\/(configurations|configuration_revisions|configuration_codes)\/[^/]+$/.test(path) ||
    /^ikbs_contributions_v1\/[^/]+\/metadata\/configuration_counter$/.test(path)), JSON.stringify(Object.keys(groups)));
  writeFileSync("inventory-summary.json", JSON.stringify({ before: Object.keys(before).length, after: Object.keys(after).length, deliberateSettingsExcluded: deliberateSettings.length,
    differences: Object.fromEntries(Object.entries(groups).map(([group, paths]) => [group, paths.length])) }, null, 2));
  assert.deepEqual(debuggerErrors, []);
  console.log("PASS Chrome · configurations, calendriers, tarification, reprise, RBAC et inventaire");
} catch (error) {
  if (cdp) {
    const diagnostic = await Promise.race([cdp.send("Runtime.evaluate", { expression: "[location.pathname,document.readyState]", returnByValue: true }), delay(1000)]).catch(() => undefined);
    if (diagnostic) console.error("État Chrome", diagnostic.result?.value);
  }
  throw error;
} finally {
  clearTimeout(watchdog);
  cdp?.close();
  if (!chrome.killed) chrome.kill();
  await exited.catch(() => {});
  rmSync(profile, { recursive: true, force: true });
}
