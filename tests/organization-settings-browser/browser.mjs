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
const base = "/api/v1/organizations/" + org + "/settings";
const route = "/espace/A4000001/parametres";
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
const watchdog = setTimeout(() => { chrome.kill(); }, 110_000).unref();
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
  let puts = 0;
  cdp.onEvent((event) => {
    if (event.method === "Network.requestWillBeSent" && event.params.request.method === "PUT" &&
      event.params.request.url.endsWith("/settings")) puts++;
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
  const api = async (method, path, payload, status) => {
    const [code, body] = await evaluate(`(async () => {
      const response = await fetch(${JSON.stringify(path)}, {
        method:${JSON.stringify(method)},credentials:"same-origin",headers:{"X-IKBS-Request":"1","Content-Type":"application/json"},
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
  const dialogButton = (label) => evaluate(`[...document.querySelectorAll('[role=dialog] button')]
    .find(b => b.innerText.trim()===${JSON.stringify(label)})?.click()`);
  const successMessages = ["La devise de référence a été enregistrée avec succès.",
    "Le fuseau horaire a été enregistré avec succès.", "Les paramètres de l’organisation ont été enregistrés avec succès."];
  const hasSuccess = () => evaluate(`[...document.querySelectorAll('[aria-live=polite] [role=alert]')]
    .some(node=>${JSON.stringify(successMessages)}.some(text=>node.innerText.includes(text)))`);
  const capture = async (name, width, height) => {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await wait("Affichage sans débordement à " + width + " px", () => evaluate("innerWidth===" + width + "&&document.documentElement.scrollWidth<=innerWidth"));
    await delay(400);
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(name, Buffer.from(data, "base64"));
  };
  await wait("Formulaire de connexion", () => evaluate("!!document.querySelector('#identifier')"));
  await delay(500);
  await set("#identifier", accounts.admin.email);
  await set("#password", accounts.admin.password);
  await evaluate("document.querySelector('form button[type=submit]').click()");
  await wait("Session administrateur", async () => (await cdp.send("Network.getCookies", { urls: [origin] })).cookies
    .some(cookie => cookie.name === "__Host-ikbs_session" && cookie.secure && cookie.httpOnly));
  await visit(route);
  await wait("Aucun paramètre");
  await wait("Devise modifiable");
  assert.equal(await evaluate("!!document.querySelector('#settings-currency')"), true);
  assert.equal((await api("GET", base, undefined, 200)).version, 0);
  assert.equal((await api("GET", base + "/history", undefined, 200)).items.length, 0);
  firestoreFixture("assert-empty", org);
  await set("#settings-currency", "XOF", "change");
  const before = puts;
  await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Enregistrer').click();document.querySelector('form button[type=submit]').click()");
  await wait("La configuration est partielle.");
  assert.equal(puts - before, 1);
  await wait(successMessages[0]);
  assert.equal(await hasSuccess(), true);
  await capture("r01-notification.png", 1280, 900);
  await wait("Toast précédent fermé", async () => !(await hasSuccess()));
  await set("#settings-zone", "Africa/Dakar");
  let failOnce = "PUT";
  let interceptFailures = true;
  cdp.onEvent((event) => {
    if (event.method !== "Fetch.requestPaused" || !interceptFailures) return;
    const { request, requestId } = event.params;
    if (request.url.endsWith(base) && request.method === failOnce) {
      failOnce = "";
      void cdp.send("Fetch.failRequest", { requestId, errorReason: "Failed" });
    } else {
      void cdp.send("Fetch.continueRequest", { requestId });
    }
  });
  await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*" + base, requestStage: "Request" }] });
  await click("Enregistrer");
  await wait("Connexion au service impossible");
  assert.equal(await hasSuccess(), false);
  assert.equal(await evaluate("!!document.querySelector('[role=dialog]')"), false);
  assert.equal(await evaluate("document.querySelector('#settings-zone').value"), "Africa/Dakar");
  failOnce = "GET";
  await click("Enregistrer");
  await wait("leur relecture a échoué");
  await wait(successMessages[1]);
  assert.equal(await hasSuccess(), true);
  const afterPut = puts;
  await click("Recharger les paramètres");
  await wait("Relecture sans mutation", () => evaluate("!document.body.innerText.includes('leur relecture a échoué')"));
  interceptFailures = false;
  await cdp.send("Fetch.disable");
  assert.equal(puts, afterPut);
  await wait("Fuseau persistant", async () => (await api("GET", base, undefined, 200)).timeZone === "Africa/Dakar");
  await visit(route);
  await wait("Relecture durable", () => evaluate("document.querySelector('#settings-zone')?.value==='Africa/Dakar'&&document.querySelector('#settings-currency')?.value==='XOF'"));
  await capture("parametres-desktop.png", 1280, 900);
  await set("#settings-currency", "EUR", "change");
  await click("Annuler");
  assert.equal(await evaluate("document.querySelector('#settings-currency').value"), "XOF");
  await set("#settings-currency", "EUR", "change");
  const current = await api("GET", base, undefined, 200);
  const other = await api("PUT", base, { version: current.version, timeZone: "Europe/Paris" }, 200);
  await click("Enregistrer");
  await wait("Les paramètres ont changé");
  assert.equal(await evaluate("document.querySelector('#settings-currency').value"), "EUR");
  await click("Recharger les paramètres");
  await wait("Version rechargée", () => evaluate("document.querySelector('#settings-zone').value==='Europe/Paris'"));
  await click("Enregistrer");
  await wait("Devise persistante", async () => (await api("GET", base, undefined, 200)).currencyCode === "EUR");
  await set("#settings-zone", "Africa/Dakar");
  await set("#settings-currency", "XOF", "change");
  const beforeConfirmation = puts;
  await click("Enregistrer");
  await wait("Les dates historiques déjà enregistrées seront conservées.");
  const confirmation = await evaluate("document.querySelector('[role=dialog]').innerText");
  assert.match(confirmation, /Europe\/Paris/);
  assert.match(confirmation, /Africa\/Dakar/);
  await capture("r02-confirmation-fuseau.png", 1280, 900);
  await dialogButton("Annuler");
  await wait("Confirmation fermée", () => evaluate("!document.querySelector('[role=dialog]')"));
  assert.equal(puts, beforeConfirmation);
  await click("Enregistrer");
  await dialogButton("Confirmer la modification");
  await wait(successMessages[2]);
  assert.equal(puts - beforeConfirmation, 1);
  let latest = await wait("Fuseau modifié", async () => {
    const value = await api("GET", base, undefined, 200);
    return value.timeZone === "Africa/Dakar" ? value : null;
  });
  assert.ok(latest.version > other.version);
  for (let i = 0; i < 8; i++) latest = await api("PUT", base, { version: latest.version, currencyCode: i % 2 ? "XOF" : "EUR" }, 200);
  await evaluate("document.querySelector('#settings-tab-settings').focus()");
  for (const type of ["keyDown", "keyUp"]) await cdp.send("Input.dispatchKeyEvent", { type, key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
  await wait("Page suivante");
  assert.equal(await evaluate("document.activeElement.id"), "settings-tab-history");
  await click("Page suivante");
  await wait("Première page");
  await capture("historique-mobile.png", 390, 844);

  await visit("/espace/A4000002/parametres");
  await wait("Devise verrouillée");
  assert.equal(await evaluate("!!document.querySelector('select#settings-currency')"), false);
  assert.equal(await evaluate("[...document.querySelectorAll('main button')].some(b=>/verrouiller/.test(b.innerText))"), false);
  await capture("r03-devise-verrouillee.png", 768, 1024);
  const lockedPath = "/api/v1/organizations/" + locked + "/settings";
  const state = await api("GET", lockedPath, undefined, 200);
  assert.equal((await api("PUT", lockedPath, { version: state.version, currencyCode: "EUR" }, 409)).error, "ORGANIZATION_CURRENCY_LOCKED");
  await set("#settings-zone", "Europe/Paris");
  await click("Enregistrer");
  await dialogButton("Confirmer la modification");
  await wait("Ce fuseau ferait reculer");
  assert.equal(await hasSuccess(), false);
  await capture("refus-tablette.png", 768, 1024);

  let heldRequest;
  let hold = true;
  cdp.onEvent((event) => {
    if (event.method === "Fetch.requestPaused" && hold) {
      heldRequest = event.params.requestId;
    }
  });
  await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*" + base, requestStage: "Response" }] });
  await visit(route);
  await wait("Lecture en vol de la première organisation", () => heldRequest);
  await visit("/espace/A4000002/parametres");
  await wait("Devise verrouillée");
  hold = false;
  await cdp.send("Fetch.disable");
  assert.equal(await evaluate("document.body.innerText.includes('A4000002')&&document.body.innerText.includes('Devise verrouillée')"), true);
  await visit(route);
  await wait("Devise modifiable");
  const activeCurrency = await evaluate("document.querySelector('#settings-currency').value");
  await set("#settings-currency", activeCurrency === "XOF" ? "EUR" : "XOF", "change");
  firestoreFixture("lock-currency", org);
  await click("Enregistrer");
  await wait("La devise est verrouillée par une utilisation financière");
  assert.equal(await hasSuccess(), false);
  await click("Recharger les paramètres");
  await wait("Verrou relu", () => evaluate("!document.querySelector('select#settings-currency')"));
  await visit("/espace/A4000001/membres");
  await wait("Membres");
  await visit("/espace/A4000001/commissions");
  await wait("Commissions");
  await login("reader");
  await visit(route);
  await wait("Mode lecture seule");
  const beforeReader = puts;
  assert.equal(await evaluate("!!document.querySelector('main form :is(input,select,textarea,button)')"), false);
  await capture("r04-mode-lecture-seule.png", 390, 844);
  await click("Historique");
  await wait("Page suivante");
  assert.equal(puts, beforeReader);
  await api("PUT", base, { version: latest.version, currencyCode: "EUR" }, 403);
  await click("Paramètres");
  await api("GET", lockedPath, undefined, 404);
  const { cookies } = await cdp.send("Network.getCookies", { urls: [origin] });
  const session = cookies.find(({ name }) => name === "__Host-ikbs_session");
  assert.ok(session);
  firestoreFixture("expire-session", createHash("sha256").update(session.value).digest("hex"));
  await click("Historique");
  await wait("Session perdue", () => evaluate("location.pathname==='/login'"));
  await login("denied");
  await visit(route);
  await wait("Espace indisponible");
  assert.equal(await evaluate("!!document.querySelector('form')"), false);
  await api("GET", base, undefined, 403);
  console.log("Chrome réel : configuration partielle, persistance, conflit, historique, verrou, calendrier, droits et trois largeurs vérifiés.");
} catch (error) {
  if (cdp) {
    const diagnostic = await Promise.race([cdp.send("Runtime.evaluate", { expression: "[location.protocol,location.hostname,location.pathname,document.readyState,document.title]", returnByValue: true }), delay(1000)]).catch(() => undefined);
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
