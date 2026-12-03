import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { waitUntil, connectDebugger } from "./helpers.mjs";

const { org, locked, accounts } = JSON.parse(readFileSync("fixtures.json", "utf8"));
const profile = mkdtempSync(join(process.cwd(), "chrome-"));
const origin = "http://localhost:18472";
const base = "/api/v1/organizations/" + org + "/contribution-types";
const route = "/espace/A4300001/cotisations/types";
const chrome = spawn(process.env.IKBS_TEST_CHROME, [
  "--headless=new", "--disable-gpu", "--use-mock-keychain", "--remote-debugging-port=0", "--remote-debugging-address=127.0.0.1",
  "--user-data-dir=" + profile, "--no-first-run", "--no-default-browser-check", "--disable-background-networking",
  "--disable-component-update", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1", "about:blank",
], { stdio: "ignore" });
function firestoreFixture(operation, identifier) {
  execFileSync("/usr/bin/sandbox-exec", ["-f", "loopback.sb", process.execPath, "firestore-fixture.mjs", operation, identifier], {
    env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: "test", FIRESTORE_EMULATOR_HOST: "127.0.0.1:18082",
      FIREBASE_PROJECT_ID: "demo-ikbs-l1a", METADATA_SERVER_DETECTION: "none" },
  });
}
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
    if (event.method === "Network.requestWillBeSent" && ["POST", "PATCH"].includes(event.params.request.method)
      && event.params.request.url.includes("/contribution-types")) mutations.push(event.params.request.method);
  });
  const evaluate = async (expression) => {
    const result = await cdp.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  const wait = (label, check = () => evaluate("document.body?.innerText.includes(" + JSON.stringify(label) + ")")) =>
    waitUntil(check, label, 30);
  const click = (label) => evaluate(`[...document.querySelectorAll("button")].find(b => b.innerText.trim()===${JSON.stringify(label)})?.click()`);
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
  const newType = async () => { await click("Nouveau type de cotisation"); await wait("Le code est généré automatiquement."); };
  const visible = (label) => evaluate("document.querySelector('main')?.innerText.includes(" + JSON.stringify(label) + ")");
  const gone = (label) => wait("Disparition " + label, async () => !(await visible(label)));
  const filter = (status) => set("select[name=status]", status, "change");
  const search = (value) => set("input[name=search]", value);

  let failureMethod;
  let hold;
  let heldId;
  cdp.onEvent((event) => {
    if (event.method !== "Fetch.requestPaused") return;
    const { request, requestId } = event.params;
    if (hold && request.method === "GET" && !heldId) { heldId = requestId; return; }
    if (failureMethod === request.method) {
      failureMethod = undefined;
      void cdp.send("Fetch.failRequest", { requestId, errorReason: "Failed" });
    } else {
      void cdp.send("Fetch.continueRequest", { requestId });
    }
  });
  const intercept = () => cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*" + base + "*", requestStage: "Request" }] });
  const settingsPath = "/api/v1/organizations/" + org + "/settings";

  await login("admin");
  await visit("/espace/A4300001");
  await wait("Types de cotisations", () => evaluate("!!document.querySelector('nav a[href=" + JSON.stringify(route) + "]')"));
  assert.equal(await evaluate("document.querySelectorAll('nav a[href*=\"/cotisations\"]').length"), 1);
  await capture("01-menu");
  await evaluate("document.querySelector('nav a[href=" + JSON.stringify(route) + "]').click()");
  await wait("Aucun type de cotisation enregistré.");
  await capture("02-vide");
  const initial = await api("GET", settingsPath, undefined, 200);
  assert.equal(initial.version, 0);
  await newType();
  await wait("Focus dans la modale", () => evaluate("document.activeElement.getAttribute('role')==='dialog'"));
  for (const type of ["keyDown", "keyUp"]) await cdp.send("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
  assert.equal(await evaluate("!!document.activeElement.closest('[role=dialog]')"), true);
  assert.equal(await evaluate("[...document.querySelectorAll('[role=dialog] input')].length"), 1);
  assert.equal(await evaluate("[...document.querySelectorAll('[role=dialog] button')].find(b=>b.innerText==='Enregistrer').disabled"), true);
  const canceled = mutations.length;
  await dialog("Annuler");
  assert.equal(mutations.length, canceled);
  await newType();
  await form("name", "Cotisation ordinaire");
  await form("description", "Contribution principale");
  await capture("03-creation");
  await intercept();
  failureMethod = "POST";
  await dialog("Enregistrer");
  await wait("Connexion au service impossible");
  assert.equal(await evaluate("document.querySelector('[role=dialog] [name=name]').value"), "Cotisation ordinaire");
  await cdp.send("Fetch.disable");
  const onePost = mutations.length;
  await dialog("Enregistrer", true);
  await wait("Type de cotisation créé avec succès.");
  await wait("COT-000001");
  assert.equal(mutations.length - onePost, 1);
  await newType();
  await form("name", "Fonds de solidarité");
  await dialog("Enregistrer");
  await wait("COT-000002");
  await capture("04-liste");
  const { items: created } = await api("GET", base, undefined, 200);
  const [ordinary, solidarity] = created;
  assert.equal(solidarity.description, null);
  assert.equal(ordinary.description, "Contribution principale");
  assert.equal((await api("GET", settingsPath, undefined, 200)).currencyLocked, false);

  await search("solidarité");
  await gone("Cotisation ordinaire");
  await wait("Fonds de solidarité");
  await search("COT-000001");
  await gone("Fonds de solidarité");
  await wait("Cotisation ordinaire");
  await search("inexistant");
  await wait("Aucun type pour ces critères.");
  await search("");
  await wait("Fonds de solidarité");

  await newType();
  for (const name of ["Fonds de solidarité", " FONDS   DE SOLIDARITÉ "]) {
    await form("name", name);
    await dialog("Enregistrer");
    await wait("Un type de cotisation actif porte déjà ce libellé.");
    assert.equal(await evaluate("document.querySelector('[role=dialog] [name=name]').value"), name);
  }
  await capture("05-doublon");
  await dialog("Annuler");
  await wait("Catalogue relu", () => visible("COT-000001"));
  await row(ordinary.code, "Modifier le type");
  await wait("Modifier le type de cotisation");
  assert.equal(await evaluate("[...document.querySelectorAll('[role=dialog] button')].find(b=>b.innerText==='Enregistrer').disabled"), true);
  await form("name", "Cotisation générale");
  await form("description", "Description révisée");
  await capture("06-modification");
  const concurrent = await api("PATCH", base + "/" + ordinary.id, { version: ordinary.version, description: "Modification concurrente" }, 200);
  await dialog("Enregistrer");
  await wait("Ce type a changé.");
  assert.equal(await evaluate("document.querySelector('[role=dialog] [name=name]').value"), "Cotisation générale");
  await click("Relire la version actuelle");
  await wait("La version actuelle a été relue.");
  await form("name", solidarity.name);
  await dialog("Enregistrer");
  await wait("Un type de cotisation actif porte déjà ce libellé.");
  await form("name", "Cotisation générale");
  await intercept();
  failureMethod = "GET";
  const editCount = mutations.length;
  await dialog("Enregistrer");
  await wait("Type de cotisation modifié avec succès.");
  await wait("Actualisation du catalogue impossible.");
  await click("Relancer la lecture");
  await wait("Cotisation générale");
  assert.equal(mutations.length - editCount, 1);
  await cdp.send("Fetch.disable");
  const edited = await api("GET", base + "/" + ordinary.id, undefined, 200);
  assert.equal(edited.code, ordinary.code);
  assert.equal(edited.description, "Description révisée");
  assert.ok(edited.version > concurrent.version);

  await api("POST", "/api/v1/organizations/" + org + "/contribution-configurations",
    { contributionTypeId: ordinary.id, name: "Brouillon de recette" }, 201);
  await row(ordinary.code, "Archiver le type");
  await wait("Cette action est définitive.");
  await capture("07-confirmation-archive");
  const canceledArchive = mutations.length;
  await dialog("Annuler");
  assert.equal(mutations.length, canceledArchive);
  await row(ordinary.code, "Archiver le type");
  await wait("Cette action est définitive.");
  await intercept();
  failureMethod = "GET";
  const archiveCount = mutations.length;
  await dialog("Confirmer l’archivage", true);
  await wait("Type de cotisation archivé avec succès.");
  await wait("Actualisation du catalogue impossible.");
  await click("Relancer la lecture");
  await wait("Cotisation générale");
  assert.equal(mutations.length - archiveCount, 1);
  await cdp.send("Fetch.disable");
  await filter("ARCHIVED");
  await gone("Fonds de solidarité");
  await wait("Cotisation générale");
  await capture("08-archives");
  assert.equal(await evaluate("!!document.querySelector('tbody [aria-label=\"Modifier le type\"], tbody [aria-label=\"Archiver le type\"]')"), false);
  await row(ordinary.code, "Consulter le type");
  await wait("Détail du type de cotisation");
  await wait("Description révisée");
  await close();
  const archived = await api("GET", base + "/" + ordinary.id, undefined, 200);
  assert.equal(archived.status, "ARCHIVED");
  assert.equal(archived.code, ordinary.code);
  await filter("ACTIVE");
  await gone("Cotisation générale");
  await wait("Fonds de solidarité");
  await newType();
  await form("name", archived.name);
  await dialog("Enregistrer");
  await wait("COT-000003");
  const reused = (await api("GET", base + "?search=COT-000003", undefined, 200)).items[0];
  assert.notEqual(reused.id, ordinary.id);

  firestoreFixture("type-in-use", org + ":" + solidarity.id);
  await row(solidarity.code, "Archiver le type");
  await dialog("Confirmer l’archivage");
  await wait("Une configuration active ou planifiée utilise ce type.");
  await click("Relire le catalogue");
  await wait("COT-000003");
  await row(reused.code, "Modifier le type");
  await form("name", "Saisie conservée");
  await api("PATCH", base + "/" + reused.id + "/status", { version: reused.version, status: "ARCHIVED" }, 200);
  await dialog("Enregistrer");
  await wait("Ce type a changé.");
  await click("Relire la version actuelle");
  await wait("Les saisies ci-dessous ne peuvent plus être enregistrées.");
  assert.equal(await evaluate("document.querySelector('[role=dialog] [name=name]').value"), "Saisie conservée");
  await dialog("Fermer");

  for (let i = 1; i <= 10; i++) await api("POST", base, { name: "Type synthétique " + i }, 201);
  await visit(route);
  await wait("Suivant");
  await click("Suivant");
  await wait("COT-000011");
  await search("COT-000002");
  await wait("Fonds de solidarité");
  await gone("COT-000011");
  await intercept();
  failureMethod = "GET";
  await search("réessai");
  await wait("Connexion au service impossible");
  await click("Relancer la lecture");
  await wait("Aucun type pour ces critères.");
  await cdp.send("Fetch.disable");
  assert.equal((await api("GET", settingsPath, undefined, 200)).version, 0);
  await api("POST", base, { name: "CSRF" }, 403, false);

  const secondary = "/espace/A4300002/cotisations/types";
  await intercept();
  hold = true;
  await visit(route);
  await wait("Lecture en vol", () => heldId);
  await visit(secondary);
  await wait("Type exclusif secondaire");
  hold = false;
  await cdp.send("Fetch.disable");
  assert.equal(await visible("Fonds de solidarité"), false);
  await visit("/espace/A4300001/parametres");
  await wait("Aucun paramètre n’a encore été configuré.");
  await click("Historique");
  await wait("Aucune modification enregistrée.");
  await visit("/espace/A4300001/membres");
  await wait("Membres");
  await visit("/espace/A4300001/commissions");
  await wait("Commissions");
  await visit("/espace/A4300001/roles");
  await wait("Créer un rôle");
  await click("Créer un rôle");
  await wait("Consulter les types de cotisations");
  await wait("Gérer les types de cotisations");
  await close();

  await login("reader");
  await visit(route);
  await wait("Mode lecture seule.");
  await wait("Fonds de solidarité");
  assert.equal(await evaluate("!![...document.querySelectorAll('main button')].find(b=>b.textContent.includes('Nouveau type'))"), false);
  assert.equal(await evaluate("!!document.querySelector('tbody [aria-label=\"Modifier le type\"], tbody [aria-label=\"Archiver le type\"]')"), false);
  await capture("09-lecture-seule");
  await capture("10-mobile", 390, 844);
  await api("POST", base, { name: "Interdit" }, 403);
  await api("PATCH", base + "/" + solidarity.id, { version: solidarity.version, name: "Interdit" }, 403);
  await api("PATCH", base + "/" + solidarity.id + "/status", { version: solidarity.version, status: "ARCHIVED" }, 403);
  await api("GET", "/api/v1/organizations/" + locked + "/contribution-types", undefined, 404);
  const { cookies } = await cdp.send("Network.getCookies", { urls: [origin] });
  const session = cookies.find(({ name }) => name === "__Host-ikbs_session");
  assert.ok(session);
  firestoreFixture("expire-session", createHash("sha256").update(session.value).digest("hex"));
  await search("session");
  await wait("Session expirée", () => evaluate("location.pathname==='/login'"));
  await login("denied");
  await visit(route);
  await wait("Espace indisponible");
  assert.equal(await evaluate("!!document.querySelector('nav a[href*=\"/cotisations\"]')"), false);
  console.log("PASS Chrome · catalogue, recherche, versions, archivage, lecture seule et isolation");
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
