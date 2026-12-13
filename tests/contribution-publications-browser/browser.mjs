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
  const target = await opened.json();
  assert.ok(target, "Onglet de recette absent");
  cdp = await connectDebugger(target.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Network.enable");
  cdp.onEvent(({ method, params }) => {
    if (method === "Page.javascriptDialogOpening" && params.type === "beforeunload") void cdp.send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {});
  });

  const publicationRequests = [];
  cdp.onEvent((event) => {
    if (event.method === "Network.requestWillBeSent" && event.params.request.method === "POST" &&
      event.params.request.url.endsWith("/publications")) publicationRequests.push(event.params.request.url);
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
  const baseForOrg = id => "/api/v1/organizations/" + id + "/contribution-configurations";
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
    if (blocked?.method === params.request.method) {
      blocked.used = true;
      resume("Fetch.failRequest", { requestId: params.requestId, errorReason: "Failed" });
    } else resume("Fetch.continueRequest", { requestId: params.requestId });
  });
  const intercept = (path, method) => {
    blocked = { method };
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
  const verify = () => click("5. Vérification");
  const nameAndType = async (code, reference, name) => {
    await visit(screen(code) + "/nouvelle");
    await click("Choisir un type");
    await click(category(reference));
    await choose("Libellé", name);
  };
  const getOnly = async name => (await api("GET", base + "?search=" + encodeURIComponent(name), undefined, 200)).items;
  const delta = (before, after) => [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(path => before[path] !== after[path]);
  const organizations = "/api/v1/organizations/" + org;
  const forward = value => writeFileSync("clock.txt", value + "T12:00:00Z");
  const stage = label => console.log("Chrome · " + label);

  await login("admin");
  const member = await api("POST", organizations + "/members", {
    joinedOn: "2024-02-29", contributionStartDate: "2024-03-01", firstName: "Awa", lastName: "Synthétique", username: "test-awa", email: "test-awa@example.test",
  }, 201);
  const commission = await api("POST", organizations + "/commissions", { name: "Commission synthétique" }, 201);
  for (let number = 0; number < 10; number++) {
    await api("POST", organizations + "/members", { joinedOn: "2024-02-29", contributionStartDate: "2024-03-01", firstName: "Fiche", lastName: "Synthétique " + number,
      username: "suite-" + number, email: "suite-" + number + "@example.test" }, 201);
  }
  const delegatedType = await api("POST", organizations + "/contribution-types", { name: "Type délégué", description: null }, 201);
  const before = snapshot();
  await nameAndType("A4400001", references[0], "Publication mensuelle");
  await schedule();
  await choose("Périodicité", "MONTHLY");
  await choose("Caractère", "true");
  await choose("Date de début", "2027-01-15");
  await choose("Date de fin inclusive", "2027-12-31");
  await choose("Règle de date limite", "PERIOD_END");
  await pricing();
  await wait("Devise de l’organisation : XOF");
  await choose("Mode de tarification", "FIXED");
  await choose("Montant", "5000");
  await save();
  await wait("Brouillon enregistré.");
  const [draft] = await getOnly("Publication mensuelle");
  assert.ok(draft);
  const detail = route + "/" + draft.id;
  const url = base + "/" + draft.id;
  await visit(detail);
  await wait("Publication mensuelle");
  const chooseMode = async (mode, label) => {
    await choose("Mode de ciblage", mode);
    if (label) {
      await click("Ajouter des références");
      if (mode === "INDIVIDUAL") {
        await choose("Rechercher une fiche membre", "Awa");
        await click("Rechercher");
      }
      await click(label);
    }
    await save();
    await wait("Brouillon enregistré.");
    await wait("Ciblage enregistré " + mode, async () => {
      const stored = await api("GET", url, undefined, 200);
      return stored.draft.targeting?.mode === mode && stored.draft.pricing?.amountMinor === 5000;
    });
  };
  await click("4. Ciblage des membres");
  await chooseMode("BY_CATEGORY", category(members[0]));
  await chooseMode("BY_COMMISSION", category(commission));
  await click("Consulter l’aperçu du ciblage");
  await wait("Aucun membre sur cette page.");
  await click("Page suivante du ciblage");
  await wait("Aucun membre sur cette page.");
  await wait("Dernière page de ciblage", () => evaluate("[...document.querySelectorAll('button')].some(b=>b.innerText==='Revenir au début') && ![...document.querySelectorAll('button')].some(b=>b.innerText==='Page suivante du ciblage')"));
  await click("Fermer l’aperçu du ciblage");
  await chooseMode("INDIVIDUAL", member.code + " · Awa Synthétique");
  await click("Consulter l’aperçu du ciblage");
  await wait("Admissible actuellement");
  await capture("01-ciblage");
  await chooseMode("ALL_MEMBERS");
  stage("quatre ciblages, persistance et aperçu");

  await verify();
  await click("Prévisualiser");
  await wait("Occurrence");
  await click("Vérifier les règles");
  await wait("Règles vérifiées avec succès.");
  await click("6. Publication");
  await click("Publier la cotisation");
  await wait("La révision publiée devient immuable.");
  const stale = await api("GET", url, undefined, 200);
  await api("PUT", url + "/targeting", { version: stale.version, draftVersion: stale.draft.draftVersion,
    targeting: { mode: "ALL_MEMBERS" } }, 200);
  await click("Confirmer");
  await wait("Cette configuration a changé.");
  await click("Relire la dernière version");
  await wait("Dernière version relue.");
  await click("Vérifier les règles");
  await wait("Règles vérifiées avec succès.");
  await click("Publier la cotisation");
  await click("Confirmer");
  await wait("Révision 1 publiée");
  await wait("En application");
  await capture("02-publication");
  const first = (await api("GET", url + "/revisions", undefined, 200)).items[0];
  assert.equal(first.pricing.amountMinor, 5000);
  stage("publication et fenêtre");

  await click("Préparer une nouvelle révision");
  await wait("Brouillon de nouvelle révision");
  await choose("Date de début", "2027-02-01");
  await pricing();
  await choose("Montant", "6000");
  await save();
  await wait("Révision enregistrée", async () => {
    const stored = await api("GET", url, undefined, 200);
    return stored.draft.startDate === "2027-02-01" && stored.draft.pricing?.amountMinor === 6000;
  });
  await click("6. Publication");
  await click("Vérifier les règles");
  await wait("Règles vérifiées avec succès.");
  await click("Publier la cotisation");
  await click("Confirmer");
  await wait("Révision 2 publiée");
  const revisions = await api("GET", url + "/revisions?limit=1", undefined, 200);
  assert.equal(revisions.items[0].pricing.amountMinor, 6000);
  const older = await api("GET", url + "/revisions?before=" + revisions.nextBefore, undefined, 200);
  assert.deepEqual(older.items[0], first);
  stage("révision future et conservation de la première");

  forward("2027-02-15");
  await visit(detail);
  await choose("Date de cessation", "2027-03-01");
  await click("Programmer la cessation");
  await click("Confirmer");
  await wait("Cessation programmée.");
  forward("2027-03-05");
  await visit(detail);
  await click("Actualiser l’état d’application");
  await click("Confirmer");
  await wait("État d’application actualisé.");
  await click("Préparer une nouvelle révision");
  await choose("Date de début", "2027-04-01");
  await save();
  await wait("Brouillon de réactivation enregistré", async () =>
    (await api("GET", url, undefined, 200)).draft.startDate === "2027-04-01");
  await click("6. Publication");
  await click("Vérifier les règles");
  await wait("Règles vérifiées avec succès.");
  await click("Réactiver la cotisation");
  await click("Confirmer");
  await wait("Configuration réactivée.");
  await wait("Programmée");
  await capture("03-fenetres-mobile", 390, 844, 'section[aria-label="Fenêtres d’application"]');
  forward("2028-01-15");
  await visit(detail);
  await click("Archiver la configuration publiée");
  await click("Confirmer");
  await wait("Configuration publiée archivée.");
  stage("cessation, réconciliation, réactivation et archivage");

  await capture("04-archive");
  await nameAndType("A4400001", references[0], "Publication ponctuelle");
  await schedule();
  await choose("Périodicité", "ONE_TIME");
  await choose("Caractère", "false");
  await choose("Date de début", "2028-02-01");
  await choose("Règle de date limite", "PERIOD_END");
  await pricing();
  await wait("Devise de l’organisation : XOF");
  await choose("Mode de tarification", "BY_CATEGORY");
  await click("Ajouter une catégorie");
  await click(category(members[0]));
  await choose("Montant par occurrence", "6000");
  await click("4. Ciblage des membres");
  await choose("Mode de ciblage", "ALL_MEMBERS");
  await save();
  await wait("Brouillon enregistré.");
  const [oneTime] = await getOnly("Publication ponctuelle");
  const oneUrl = base + "/" + oneTime.id;
  const oneDetail = route + "/" + oneTime.id;
  await visit(oneDetail);
  await click("6. Publication");
  await click("Vérifier les règles");
  await wait("Règles vérifiées avec succès.");
  await click("Publier la cotisation");
  const sent = publicationRequests.length;
  await intercept("/application-windows", "GET");
  await wait("Double confirmation", () => evaluate(`(() => {
    const button=[...document.querySelectorAll("button")].find(element=>element.innerText.trim()==="Confirmer"&&!element.disabled);
    if (!button) return false;
    button.click();
    button.click();
    return true;
  })()`));
  await wait("Révision 1 publiée");
  await wait("Contrôle partiel.");
  await wait("Tarif absent pour une catégorie.");
  await wait("Lecture des fenêtres interrompue", () => blocked.used);
  await wait("La communication avec le service a échoué.");
  await release();
  await click("Relancer la lecture");
  await wait("Programmée");
  assert.equal(publicationRequests.length, sent + 1);
  await capture("05-avertissement");

  await click("Préparer une nouvelle révision");
  await choose("Date de début", "2028-02-05");
  await save();
  await wait("Reprogrammation enregistrée", async () =>
    (await api("GET", oneUrl, undefined, 200)).draft.startDate === "2028-02-05");
  await click("6. Publication");
  await click("Vérifier les règles");
  await wait("Règles vérifiées avec succès.");
  await click("Reprogrammer la cotisation");
  await click("Confirmer");
  await wait("Cotisation ponctuelle reprogrammée.");
  const oneWindows = await api("GET", oneUrl + "/application-windows", undefined, 200);
  assert.equal(oneWindows.items.length, 2);
  assert.equal(oneWindows.items.filter(window => window.cancelled).length, 1);
  forward("2028-02-06");
  await visit(oneDetail);
  await wait("Fenêtres d’application");
  assert.equal(await evaluate('[...document.querySelectorAll("button")].some(b=>b.innerText.trim()==="Préparer une nouvelle révision")'), false);
  stage("ponctuelle, avertissement partiel, double confirmation et relance GET seule");

  const delegated = await api("POST", base, {
    contributionTypeId: delegatedType.id, name: "Publication déléguée", description: null,
  }, 201);
  const delegatedUrl = base + "/" + delegated.id;
  const delegatedDraft = await api("PUT", delegatedUrl + "/draft", {
    version: delegated.version, draftVersion: delegated.draft.draftVersion, required: false, frequency: "MONTHLY",
    startDate: "2028-03-01", endDate: "2028-03-31", paymentDeadlineRule: { kind: "PERIOD_END" },
    pricing: { mode: "FREE", currencyCode: "XOF" },
  }, 200);
  await api("PUT", delegatedUrl + "/targeting", {
    version: delegatedDraft.version, draftVersion: delegatedDraft.draft.draftVersion, targeting: { mode: "ALL_MEMBERS" },
  }, 200);

  await visit(screen("A4400002") + "/" + draft.id);
  await wait("Cette ressource est introuvable ou inaccessible.");
  assert.equal(await evaluate("document.body.innerText.includes('Publication mensuelle')"), false);
  await api("GET", baseForOrg(euros) + "/" + draft.id, undefined, 404);
  await api("POST", "/api/v1/auth/logout", undefined, 204);
  await api("GET", url, undefined, 401);
  stage("isolation d’organisation et session fermée");

  for (const name of ["reader", "editor", "publisher", "lifecycle", "denied"]) {
    await login(name);
    await visit(name === "editor" || name === "publisher" ? route + "/" + delegated.id : detail);
    if (name === "denied") {
      await api("GET", url, undefined, 403);
      continue;
    }
    await wait(name === "editor" || name === "publisher" ? "Publication déléguée" : "Publication mensuelle");
    if (name === "editor" || name === "publisher") {
      await click("4. Ciblage des membres");
      assert.equal(await evaluate("document.body.innerText.includes('Consulter l’aperçu du ciblage')"), false);
      await click("6. Publication");
      await click("Vérifier les règles");
      await wait("Règles vérifiées avec succès.");
      if (name === "publisher") {
        await click("Publier la cotisation");
        await click("Confirmer");
        await wait("Révision 1 publiée");
      } else {
        await wait("Votre compte n’a pas le droit de publier.");
      }
    }
    await api("GET", url + "/targeting-preview", undefined, 403);
    if (name !== "publisher") await api("POST", url + "/publications", { version: 1, draftVersion: 1 }, 403);
    if (name !== "lifecycle") await api("POST", url + "/reconciliation", undefined, 403);
    await api("GET", organizations + "/commissions", undefined, 403);
  }
  stage("habilitations et catalogue interdit");

  const after = snapshot();
  const changed = delta(before, after);
  const groups = {};
  for (const path of changed) {
    const parts = path.split("/");
    const group = parts.length === 4 ? parts[2] : parts[0];
    groups[group] = (groups[group] ?? 0) + 1;
    assert.ok(/^ikbs_(sessions|login_limits)_v2\//.test(path) ||
      /^ikbs_contributions_v1\/[^/]+\/(configurations|configuration_revisions|configuration_codes|publication_(events|guards|reservations|revisions|windows)|metadata)\//.test(path) ||
      /^ikbs_organization_settings_v1\/[^/]+\/settings_guards\//.test(path), "Collection inattendue : " + group);
  }
  writeFileSync("inventory-summary.json", JSON.stringify({ before: Object.keys(before).length, after: Object.keys(after).length, groups }, null, 2));
  assert.deepEqual(debuggerErrors, []);
  console.log("PASS Chrome · publication et cycle de vie");
} catch (error) {
  if (cdp) {
    const diagnostic = await Promise.race([cdp.send("Runtime.evaluate", { expression: "[location.pathname,document.body.innerText.slice(0,1200)]", returnByValue: true }), delay(1000)]).catch(() => undefined);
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
