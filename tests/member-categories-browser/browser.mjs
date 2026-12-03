import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { waitUntil, connectDebugger } from "./helpers.mjs";

const { org, locked, unconfigured, members, accounts, extra } = JSON.parse(readFileSync("fixtures.json", "utf8"));
const profile = mkdtempSync(join(process.cwd(), "chrome-"));
const origin = "http://localhost:18472";
const base = "/api/v1/organizations/" + org + "/member-categories";
const route = "/espace/A4200001/membres/categories";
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
  const mutations = [];
  cdp.onEvent((event) => {
    if (event.method === "Network.requestWillBeSent" && ["POST", "PATCH", "PUT"].includes(event.params.request.method)
      && (event.params.request.url.includes("/member-categories") || /\/category(?:\/remove)?$/.test(event.params.request.url))) mutations.push(event.params.request.method);
  });
  const evaluate = async (expression) => {
    const result = await cdp.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  const wait = (label, check = () => evaluate("document.body?.innerText.includes(" + JSON.stringify(label) + ")")) =>
    waitUntil(check, label, 30);
  const click = label => wait("Bouton " + label, () => evaluate(`(() => { const button = [...document.querySelectorAll("button")].find(b => b.innerText.trim()===${JSON.stringify(label)} && !b.disabled); if (!button) return false; button.click(); return true; })()`));
  const set = (selector, value, kind = "input") => evaluate(`(() => {
    const field = document.querySelector(${JSON.stringify(selector)});
    const proto = Object.getPrototypeOf(field);
    Object.getOwnPropertyDescriptor(proto,"value").set.call(field,${JSON.stringify(value)});
    field.dispatchEvent(new Event(${JSON.stringify(kind)},{bubbles:true}));
  })()`);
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
  const row = (code, label) => evaluate(`[...document.querySelectorAll('tbody tr')].find(r=>r.innerText.includes(${JSON.stringify(code)}))
    ?.querySelector(${JSON.stringify('[aria-label="' + label + '"]')})?.click()`);
  const form = (field, value) => set('[role=dialog] [name=' + field + ']', value);
  const dialog = (label, twice = false) => evaluate(`(() => {
    const b=[...document.querySelectorAll('[role=dialog] button')].find(b=>b.innerText.trim()===${JSON.stringify(label)});
    if(!b) throw Error("Action absente"); b.click(); if(${twice})b.click();
  })()`);
  const close = () => evaluate("document.querySelector('[role=dialog] [aria-label=Fermer]').click()");
  const newCategory = async () => { await click("Nouvelle catégorie"); await wait("Le code est généré automatiquement."); };
  const visible = (label) => evaluate("document.querySelector('main')?.innerText.includes(" + JSON.stringify(label) + ")");
  const gone = (label) => wait("Disparition " + label, async () => !(await visible(label)));
  const filter = (status) => set("select[name=status]", status, "change");
  const search = (value) => set("input[name=search]", value);

  const baseFor = id => "/api/v1/organizations/" + id;
  const settingsPath = baseFor(org) + "/settings";
  const memberBase = (id, member) => baseFor(id) + "/members/" + member;
  const activePath = memberBase(org, members.actif);
  const scopedPage = (code, member) => "/espace/" + code + "/membres/" + member;
  const memberPage = scopedPage("A4200001", members.actif);
  const snapshot = () => JSON.parse(execFileSync("/usr/bin/sandbox-exec", ["-f", "loopback.sb", process.execPath, "firestore-fixture.mjs"], {
    env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: "test", FIRESTORE_EMULATOR_HOST: "127.0.0.1:18082",
      FIREBASE_PROJECT_ID: "demo-ikbs-l1a", METADATA_SERVER_DETECTION: "none" },
    encoding: "utf8",
  }));
  const changeStatus = (member, expectedStatus, status) =>
    api("PATCH", memberBase(org, member) + "/status", { expectedStatus, status }, 200);
  const activeCategory = path => api("GET", path + "/category", undefined, 200);
  const setCategory = (path, categoryId, version, status = 200) => api("PUT", path + "/category", { categoryId, version }, status);
  const pick = code => evaluate(`[...document.querySelectorAll('[role=dialog] label')].find(e=>e.innerText.includes(${JSON.stringify(code)}))?.querySelector('input')?.click()`);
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
  const currentPanel = label => evaluate(`[...document.querySelectorAll('section')].some(e=>e.querySelector(':scope > h2')?.innerText==='Catégorie du membre' && e.innerText.includes(${JSON.stringify(label)}))`);

  if (extra) {
    const { qualify } = await import("./q1.mjs");
    await qualify({ org, locked, unconfigured, members, extra, base, route, origin, cdp, mutations, evaluate, wait, click,
      visit, api, login, capture, row, dialog, close, visible, baseFor, memberBase, scopedPage, snapshot, changeStatus,
      activeCategory, setCategory, pick, intercept, release, held: () => blocked?.requestId, debuggerErrors });
  } else {
    await runOriginalQualification();
  }

  async function runOriginalQualification() {
    await login("admin");
    await visit("/espace/A4200001");
    await wait("Menu Membres", () => evaluate("!!document.querySelector('nav a[href$=\"/membres/categories\"]')"));
    await capture("01-menu");
    await evaluate("document.querySelector('nav a[href$=\"/membres/categories\"]').click()");
    await wait("Aucune catégorie enregistrée.");
    await capture("02-catalogue-vide");
    const before = snapshot();
    await newCategory();
    assert.equal(await evaluate("[...document.querySelectorAll('[role=dialog] button')].find(b=>b.innerText==='Enregistrer').disabled"), true);
    await wait("Focus dans la modale", () => evaluate("document.activeElement.getAttribute('role')==='dialog'"));
    for (const type of ["keyDown", "keyUp"]) await cdp.send("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    assert.equal(await evaluate("!!document.activeElement.closest('[role=dialog]')"), true);
    await form("name", "Adhésion solidaire");
    await form("description", "Catégorie synthétique");
    await capture("03-creation");
    await intercept(base, "POST");
    await dialog("Enregistrer");
    await wait("Connexion au service impossible");
    assert.equal(await evaluate("document.querySelector('[role=dialog] [name=name]').value"), "Adhésion solidaire");
    await release();
    await dialog("Enregistrer", true);
    await wait("Catégorie créée avec succès.");
    await wait("CAT-000001");
    await newCategory();
    await form("name", "Adhésion solidaire");
    await dialog("Enregistrer");
    await wait("CAT-000002");
    const { items: [first, second] } = await api("GET", base, undefined, 200);
    assert.equal(first.name, second.name);
    assert.equal(first.description, "Catégorie synthétique");
    assert.equal(second.description, null);
    await capture("04-catalogue");
    await search("CAT-000002");
    await gone(first.code);
    await wait(second.code);
    await search("solidaire");
    await wait(first.code);
    await search("");
    await row(first.code, "Modifier la catégorie");
    await form("description", "Description révisée");
    await api("PATCH", base + "/" + first.id, { version: first.version, description: "Description concurrente" }, 200);
    await dialog("Enregistrer");
    await wait("Cette catégorie a changé.");
    await click("Relire la version actuelle");
    await wait("La version actuelle a été relue.");
    await dialog("Enregistrer");
    await wait("Catégorie modifiée avec succès.");
    assert.equal((await api("GET", base + "/" + first.id, undefined, 200)).code, first.code);

    for (let i = 3; i <= 11; i++) await api("POST", base, { name: "Catégorie synthétique " + i }, 201);
    await visit(route);
    await wait("Suivant");
    await click("Suivant");
    await wait("CAT-000011");
    await visit(memberPage);
    await wait("Aucune catégorie affectée");
    assert.equal((await activeCategory(activePath)).version, 0);
    await capture("05-membre-sans-categorie");
    await click("Affecter une catégorie");
    await wait("CAT-000001");
    await click("Suivant");
    await wait("CAT-000011");
    await click("Précédent");
    await wait(second.code);
    assert.equal(await evaluate("[...document.querySelectorAll('[role=dialog] label')].filter(e=>e.innerText.endsWith('Adhésion solidaire')).length"), 2);
    await capture("06-selecteur");
    await pick(first.code);
    await dialog("Annuler");
    assert.equal((await activeCategory(activePath)).version, 0);
    await click("Affecter une catégorie");
    await wait(second.code);
    await pick(first.code);
    await intercept(activePath + "/category", "GET");
    const count = mutations.filter(method => method === "PUT").length;
    await dialog("Confirmer l’affectation", true);
    await wait("Catégorie affectée avec succès.");
    await wait("La modification a été enregistrée. Actualisation impossible.");
    await release();
    await click("Relancer la lecture");
    await wait(first.code, () => currentPanel(first.code));
    assert.equal(mutations.filter(method => method === "PUT").length, count + 1);
    const initial = await activeCategory(activePath);
    assert.equal(initial.assignment.categoryId, first.id);

    await visit(route);
    await wait(first.code);
    await row(first.code, "Archiver la catégorie");
    await dialog("Confirmer l’archivage");
    await wait("des membres y sont encore affectés");
    await capture("07-refus-archive");
    await row(first.code, "Consulter la catégorie");
    await wait("Affectations actuelles");
    await wait(members.actif);
    const refs = await api("GET", base + "/" + first.id + "/assignments", undefined, 200);
    assert.deepEqual(Object.keys(refs.items[0]).sort(), ["assignmentId", "memberId", "version"]);
    await close();

    await visit(memberPage);
    await wait("Remplacer la catégorie");
    await click("Remplacer la catégorie");
    await wait(second.code);
    assert.equal(await evaluate(`[...document.querySelectorAll('[role=dialog] label')].find(e=>e.innerText.includes(${JSON.stringify(first.code)})).querySelector('input').disabled`), true);
    await pick(second.code);
    await capture("08-remplacement");
    await dialog("Confirmer le remplacement");
    await wait("Catégorie remplacée avec succès.");
    const replaced = await activeCategory(activePath);
    assert.equal(replaced.version, initial.version + 1);
    assert.equal(replaced.assignment.categoryId, second.id);

    await click("Périodes");
    await wait("Sans période civile projetée");
    await capture("09-periodes");
    await click("Événements");
    await wait("Remplacement");
    await wait("Affectation initiale");
    await capture("10-evenements");
    await click("Retirer la catégorie");
    await wait("Confirmer le retrait");
    await capture("11-retrait");
    await dialog("Confirmer le retrait");
    await wait("Catégorie retirée avec succès.");
    await wait("Aucune catégorie affectée");
    await wait("Retrait");
    const events = await api("GET", activePath + "/category-events?limit=2", undefined, 200);
    assert.deepEqual(events.items.map(e => e.action), ["REMOVED", "REPLACED"]);
    assert.equal((await api("GET", activePath + "/category-events?limit=2&before=" + events.nextBefore, undefined, 200)).items[0].action, "ASSIGNED");
    const periods = await api("GET", activePath + "/category-assignments?limit=1", undefined, 200);
    assert.ok(periods.nextBefore);
    assert.equal((await api("GET", activePath + "/category-assignments?limit=1&before=" + periods.nextBefore, undefined, 200)).items[0].categoryId, first.id);

    await visit(route);
    await wait(second.code);
    await row(second.code, "Archiver la catégorie");
    await dialog("Confirmer l’archivage");
    await wait("Catégorie archivée avec succès.");
    await filter("ARCHIVED");
    await gone(first.code);
    await wait(second.code);
    await row(second.code, "Consulter la catégorie");
    await wait("Aucune affectation actuelle.");
    await capture("12-archives");
    await close();
    const archived = await api("GET", base + "/" + second.id, undefined, 200);
    assert.equal((await api("PATCH", base + "/" + second.id + "/status", { version: archived.version, status: "ACTIVE" }, 409)).error,
      "MEMBER_CATEGORY_INVALID_TRANSITION");

    const current = await activeCategory(activePath);
    await visit(memberPage);
    await wait("Affecter une catégorie");
    await click("Affecter une catégorie");
    await wait(first.code);
    assert.equal(await evaluate(`[...document.querySelectorAll('[role=dialog] label')].some(e=>e.innerText.includes(${JSON.stringify(second.code)}))`), false);
    const alternatives = (await api("GET", base + "?status=ACTIVE", undefined, 200)).items;
    const alternative = alternatives[1];
    await pick(alternative.code);
    await setCategory(activePath, first.id, current.version);
    await dialog("Confirmer l’affectation");
    await wait("L’affectation a changé.");
    await click("Relire la catégorie actuelle");
    await wait("Confirmer le remplacement");
    await wait(alternative.code);
    await dialog("Confirmer le remplacement");
    await wait("Catégorie remplacée avec succès.");

    await changeStatus(members.actif, "ACTIVE", "INACTIVE");
    assert.equal((await activeCategory(activePath)).assignment.categoryId, alternative.id);
    await visit(memberPage);
    await wait("Retirer la catégorie");
    assert.equal(await evaluate("[...document.querySelectorAll('button')].some(b=>b.innerText==='Remplacer la catégorie')"), false);
    const inactive = await activeCategory(activePath);
    assert.equal((await setCategory(activePath, first.id, inactive.version, 409)).error, "CATEGORY_ASSIGNMENT_MEMBER_INELIGIBLE");
    await click("Retirer la catégorie");
    await dialog("Confirmer le retrait");
    await wait("Catégorie retirée avec succès.");
    await changeStatus(members.actif, "INACTIVE", "ACTIVE");
    assert.equal((await activeCategory(activePath)).assignment, null);
    const suspended = memberBase(org, members.suspendu);
    assert.equal((await setCategory(suspended, first.id, 0, 409)).error, "CATEGORY_ASSIGNMENT_MEMBER_INELIGIBLE");
    assert.equal((await activeCategory(suspended)).assignment, null);

    await setCategory(activePath, first.id, (await activeCategory(activePath)).version);
    await changeStatus(members.actif, "ACTIVE", "ARCHIVED");
    assert.equal((await activeCategory(activePath)).assignment, null);
    assert.equal((await api("GET", activePath + "/category-events", undefined, 200)).items[0].action, "MEMBER_ARCHIVED");
    await visit(memberPage);
    await wait("Mode lecture seule.");
    await click("Événements");
    await wait("Clôture lors de l’archivage du membre");
    const after = snapshot();
    const modified = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(key => before[key] !== after[key]);
    const root = "ikbs_contributions_v1/" + org + "/";
    const allowedGroups = ["categories", "category_codes", "assignment_heads", "assignments", "assignment_events", "category_usage"];
    const allowed = key => key === "service/" + org + "/members/" + members.actif ||
      key === "ikbs_organization_settings_v1/" + org + "/settings_guards/calendar" ||
      key === root + "metadata/category_counter" ||
      (key.startsWith(root) && allowedGroups.includes(key.slice(root.length).split("/")[0]));
    assert.ok(modified.length > 0 && modified.every(allowed), JSON.stringify(modified));
    assert.ok(modified.every(key => key in after));
    const groups = Object.groupBy(modified, key => key.startsWith(root) ? key.slice(root.length).split("/")[0] :
      key.includes("/settings_guards/") ? "garde calendrier" : "fiche membre");
    const evidence = Object.fromEntries(Object.entries(groups).map(([key, entries]) => [key, entries.length]));
    writeFileSync("inventory-summary.json", JSON.stringify({ before: Object.keys(before).length, after: Object.keys(after).length, changed: evidence }, null, 2));
    console.log("PASS inventaire Firestore indépendant", evidence);

    const noCalendar = baseFor(unconfigured) + "/member-categories";
    const noCalendarCategory = await api("POST", noCalendar, { name: "Utilisable sans fuseau" }, 201);
    await visit(scopedPage("A4200003", members.sansfuseau));
    await wait("Affecter une catégorie");
    await click("Affecter une catégorie");
    await wait(noCalendarCategory.name);
    await pick(noCalendarCategory.code);
    await dialog("Confirmer l’affectation");
    await wait("Le fuseau horaire de cette organisation doit être configuré");
    assert.equal(await evaluate("!!document.querySelector('[role=dialog] a[href$=\"/parametres\"]')"), true);
    await capture("13-calendrier");
    await close();
    assert.equal((await activeCategory(memberBase(unconfigured, members.sansfuseau))).version, 0);

    const another = memberBase(org, members.autre);
    const anotherPage = scopedPage("A4200001", members.autre);
    await visit(anotherPage);
    await click("Affecter une catégorie");
    const staleChoice = (await api("GET", base + "?status=ACTIVE", undefined, 200)).items.at(-1);
    await wait(staleChoice.code);
    await pick(staleChoice.code);
    await api("PATCH", base + "/" + staleChoice.id + "/status", { version: staleChoice.version, status: "ARCHIVED" }, 200);
    await dialog("Confirmer l’affectation");
    await wait("Cette catégorie est archivée.");
    await click("Relire la catégorie actuelle");
    await wait("choisissez une autre catégorie");
    await pick(first.code);
    await changeStatus(members.autre, "ACTIVE", "INACTIVE");
    await dialog("Confirmer l’affectation");
    await wait("Seul un membre actif peut recevoir une catégorie.");
    await click("Relire la catégorie actuelle");
    await wait("Le statut actuel du membre empêche cette action.");
    await dialog("Annuler");
    await changeStatus(members.autre, "INACTIVE", "ACTIVE");

    const originalEvents = (await api("GET", activePath + "/category-events", undefined, 200)).items;
    const oldSettings = await api("GET", settingsPath, undefined, 200);
    await api("PUT", settingsPath, { version: oldSettings.version, timeZone: "Europe/Paris" }, 200);
    assert.deepEqual((await api("GET", activePath + "/category-events", undefined, 200)).items, originalEvents);
    await visit(memberPage);
    await click("Événements");
    await wait("Africa/Dakar");

    await api("PUT", another + "/category", { categoryId: first.id, version: 0 }, 403, false);
    await intercept(base, "GET", true);
    await visit(route);
    await wait("Lecture catalogue en vol", () => blocked.requestId);
    await visit("/espace/A4200002/membres/categories");
    await wait("Catégorie exclusive secondaire");
    await release();
    assert.equal(await visible(first.name), false);
    await api("GET", baseFor(locked) + "/member-categories/" + first.id, undefined, 404);
    await intercept(activePath + "/category", "GET", true);
    await visit(memberPage);
    await wait("Lecture membre en vol", () => blocked.requestId);
    await visit(scopedPage("A4200001", members.autre));
    await wait("Membre autre");
    await wait("Aucune catégorie affectée");
    await release();
    assert.equal(await visible("Clôture lors de l’archivage du membre"), false);
    await visit("/espace/A4200001/cotisations/types");
    await wait("Types de cotisations");
    await visit("/espace/A4200001/membres");
    await wait("Membre autre", () => visible("autre"));
    await visit("/espace/A4200001/commissions");
    await wait("Commissions");
    await visit("/espace/A4200001/roles");
    await wait("Créer un rôle");
    await click("Créer un rôle");
    await wait("Consulter les catégories des membres");
    await wait("Gérer les catégories des membres");
    await wait("Affecter les catégories aux membres");
    await wait("Consulter les affectations et leur historique");
    await close();
    await login("reader");
    await visit(route);
    await wait("Mode lecture seule.");
    await capture("14-lecture-seule");
    await capture("desktop-tablette", 768, 900);
    await capture("15-mobile", 390, 844);
    await api("POST", base, { name: "Interdit" }, 403);
    await api("GET", baseFor(locked) + "/member-categories", undefined, 404);
    await api("PUT", memberBase(org, members.autre) + "/category", { categoryId: first.id, version: 0 }, 403);
    await login("catalogue");
    await visit(route);
    await newCategory();
    await form("name", "Création gestionnaire catalogue");
    await dialog("Enregistrer");
    await wait("Catégorie créée avec succès.");
    await api("PUT", memberBase(org, members.autre) + "/category", { categoryId: first.id, version: 0 }, 403);
    await api("GET", memberBase(org, members.inactif) + "/category-events", undefined, 403);
    await visit(scopedPage("A4200001", members.inactif));
    await wait("Membre inactif");
    assert.equal(await visible("Catégorie du membre"), false);
    await login("assigner");
    await visit(route);
    await wait("Mode lecture seule.");
    await visit(scopedPage("A4200001", members.autre));
    await wait("Aucune catégorie affectée");
    await click("Affecter une catégorie");
    await wait(first.code);
    await pick(first.code);
    await dialog("Confirmer l’affectation");
    await wait("Catégorie affectée avec succès.");
    await api("POST", base, { name: "Interdit" }, 403);
    await login("history");
    await visit(scopedPage("A4200001", members.autre));
    await wait("Mode lecture seule.");
    await click("Événements");
    await wait("Affectation initiale");
    assert.equal(await visible("Informations personnelles"), false);
    assert.equal((await api("GET", memberBase(org, members.autre), undefined, 200)).personal, undefined);
    await login("denied");
    await visit(route);
    await wait("Espace indisponible");
    await api("GET", base, undefined, 403);
    await api("GET", memberBase(org, members.inactif) + "/category-events", undefined, 403);
    const originCookies = (await cdp.send("Network.getCookies", { urls: [origin] })).cookies;
    const session = originCookies.find(cookie => cookie.name === "__Host-ikbs_session");
    if (session) {
      await cdp.send("Network.deleteCookies", { name: session.name, url: origin });
      await api("GET", "/api/v1/auth/me", undefined, 401);
    }
    assert.deepEqual(debuggerErrors, []);
    console.log("PASS Chrome · catalogue, historique, parcours de classement, calendrier, isolation et droits");
  }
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
