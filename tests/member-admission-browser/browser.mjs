import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { waitUntil, connectDebugger } from "./helpers.mjs";

const { org, missing, legacy, accounts } = JSON.parse(readFileSync("fixtures.json", "utf8"));
const profile = mkdtempSync(join(process.cwd(), "chrome-"));
const origin = "http://localhost:18472";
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

  const requests = [];
  let failure;
  let hold;
  const held = [];
  const requestPath = (url) => new URL(url).pathname;
  cdp.onEvent(({ method, params }) => {
    if (method === "Network.requestWillBeSent" && params.request.url.includes("/api/v1/")) {
      requests.push({ method: params.request.method, path: requestPath(params.request.url), body: params.request.postData });
    }
    if (method !== "Fetch.requestPaused") return;
    const id = params.requestId;
    const path = requestPath(params.request.url);
    if (params.request.method === "GET" && failure?.(path)) {
      void cdp.send("Fetch.failRequest", { requestId: id, errorReason: "Failed" }).catch(() => {});
    } else if (params.request.method === "GET" && path === hold) {
      held.push(id);
    } else {
      void cdp.send("Fetch.continueRequest", { requestId: id }).catch(() => {});
    }
  });
  await cdp.send("Fetch.enable", { patterns: [
    { urlPattern: "*/api/v1/organizations/*/members*" },
    { urlPattern: "*/api/v1/membership-requests*" },
  ] });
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
  const text = (value) => wait(value);
  const fill = async (selector, value) => {
    await wait("Champ " + selector, () => evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`));
    await evaluate(`(() => { const field=document.querySelector(${JSON.stringify(selector)});
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(field,${JSON.stringify(value)});
      field.dispatchEvent(new Event("input",{bubbles:true})); field.dispatchEvent(new Event("change",{bubbles:true})); })()`);
  };
  const mark = (...ids) => console.log("PASS " + ids.join(" "));
  const memberPath = "/api/v1/organizations/" + org + "/members";
  const directory = "/espace/A4400001/membres";
  const noCalendar = "/espace/A4400003/membres";
  const detailPath = memberPath + "/" + legacy;
  const count = (method, path) => requests.filter((request) => request.method === method && request.path === path).length;
  const input = name => 'input[name="' + name + '"]';
  const value = name => evaluate(`document.querySelector(${JSON.stringify(input(name))})?.value`);
  const memberForm = async (suffix, date) => {
    await click("Ajouter un membre");
    for (const [name, field] of Object.entries({ firstName: "Membre", lastName: suffix,
      email: suffix + "@example.test", username: "membre." + suffix, joinedOn: date })) await fill(input(name), field);
  };
  const settingsLink = () => evaluate('[...document.querySelectorAll("a")].some(a=>a.innerText==="Ouvrir les paramètres")');
  const double = label => wait(label, () => evaluate(`(() => { const b=[...document.querySelectorAll("button")].find(x=>x.innerText.trim()===${JSON.stringify(label)}&&!x.disabled); if(!b)return false; b.click(); b.click(); return true; })()`));
  const screenshot = async filename => {
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(filename, Buffer.from(data, "base64"));
  };
  await login("admin");
  await visit(directory + "/" + legacy);
  await text("Non renseignée");
  await click("Modifier");
  assert.equal(await value("joinedOn"), undefined);
  await fill(input("lastName"), "Historique corrigée");
  await click("Enregistrer");
  await text("Historique corrigée");
  await text("Non renseignée");
  const edit = requests.find(({ method, path }) => method === "PATCH" && path === detailPath);
  assert.ok(edit?.body);
  assert.equal(Object.hasOwn(JSON.parse(edit.body), "joinedOn"), false);
  mark("R2-FE06", "R2-FE09");

  await visit(directory);
  await memberForm("recette", "2099-02-28");
  await click("Enregistrer");
  await text("La date d’adhésion ne peut pas être future.");
  assert.equal(await value("joinedOn"), "2099-02-28");
  assert.equal(await value("email"), "recette@example.test");
  mark("FE04", "FE17");
  await fill(input("joinedOn"), "2024-02-29");
  const postsBefore = count("POST", memberPath);
  failure = path => path.startsWith(memberPath + "/") && path.split("/").length === memberPath.split("/").length + 1;
  await double("Enregistrer");
  await text("Le service des membres est indisponible.");
  const newDetail = await evaluate("location.pathname.split('/').at(-1)");
  assert.match(newDetail, /^[0-9a-f-]{36}$/);
  const readsBeforeRetry = count("GET", memberPath + "/" + newDetail);
  failure = undefined;
  await click("Réessayer");
  await text("29/02/2024");
  assert.equal(count("POST", memberPath), postsBefore + 1);
  assert.ok(count("GET", memberPath + "/" + newDetail) > readsBeforeRetry);
  mark("FE16", "R2-FE01", "R2-FE02", "R2-FE03");
  await click("Modifier");
  await fill(input("lastName"), "Recette éditée");
  await click("Enregistrer");
  await text("Recette éditée");
  await text("29/02/2024");
  mark("FE09");
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await wait("fiche responsive", () => evaluate("document.documentElement.scrollWidth<=390"));
  await screenshot("fiche-adhesion-mobile.png");
  await cdp.send("Emulation.clearDeviceMetricsOverride");
  mark("FE22");

  await visit(noCalendar);
  await memberForm("sanscalendrier", "2024-02-29");
  await click("Enregistrer");
  await text("Le fuseau horaire doit être configuré");
  assert.equal(await settingsLink(), true);
  await visit("/espace/A4400004/membres");
  await memberForm("apia", "2011-12-30");
  await click("Enregistrer");
  await text("inexistante dans le fuseau");
  assert.equal(await value("joinedOn"), "2011-12-30");
  mark("R2-FE04");

  hold = detailPath;
  await visit(directory + "/" + legacy);
  await waitUntil(() => held.length > 0, "Lecture en cours", 30);
  await visit(noCalendar);
  await text("Aucun membre");
  for (const requestId of held) await cdp.send("Fetch.continueRequest", { requestId }).catch(() => {});
  assert.equal(await evaluate('document.body.innerText.includes("Historique corrigée")'), false);
  hold = undefined;
  mark("FE21");

  await api("POST", "/api/v1/auth/logout", undefined, 204);
  await login("writer");
  await visit(noCalendar);
  await memberForm("sansdroits", "2024-02-29");
  await click("Enregistrer");
  await text("Le fuseau horaire doit être configuré");
  assert.equal(await settingsLink(), false);
  mark("FE05", "R2-FE08");
  await api("POST", "/api/v1/auth/logout", undefined, 204);
  await login("reader");
  await visit(directory + "/" + legacy);
  await text("Historique corrigée");
  assert.equal(await evaluate('document.body.innerText.includes("Modifier")'), false);
  await api("POST", memberPath, { firstName: "Refus", lastName: "Synthétique", username: "refus", email: "refus@example.test", joinedOn: "2024-02-29" }, 403);
  await api("GET", "/api/v1/organizations/" + missing + "/members/" + legacy, undefined, 404);
  mark("FE19", "FE20");

  await api("POST", "/api/v1/auth/logout", undefined, 204);
  await login("reviewer");
  await visit("/dash/demandes");
  await click("DEM-2026-900001");
  await click("Approuver");
  await text("Informations d’adhésion du fondateur");
  assert.equal(await value("founderJoinedOn"), "");
  assert.equal(await value("organizationTimeZone"), "");
  await fill(input("founderJoinedOn"), "2011-12-30");
  await fill(input("organizationTimeZone"), "Pacific/Apia");
  await click("Confirmer l’approbation");
  await text("inexistante dans le fuseau");
  assert.equal(await value("organizationTimeZone"), "Pacific/Apia");
  await fill(input("founderJoinedOn"), "2020-11-01");
  await fill(input("organizationTimeZone"), "America/Havana");
  const numApprovals = () => requests.filter(({ method, path }) => method === "PATCH" && path.endsWith("/approve")).length;
  const approvalsBefore = numApprovals();
  failure = path => path === "/api/v1/membership-requests";
  await double("Confirmer l’approbation");
  await text("Demande approuvée");
  await text("Le service des demandes est temporairement indisponible.");
  failure = undefined;
  await click("Réessayer");
  await click("DEM-2026-900002");
  await click("Approuver");
  assert.equal(await value("founderJoinedOn"), "");
  assert.equal(await value("organizationTimeZone"), "");
  assert.equal(numApprovals(), approvalsBefore + 1);
  mark("FE18", "R2-FE07", "R2-FE10");
  const approvals = await api("GET", "/api/v1/membership-requests?page=1&limit=10", undefined, 200);
  const approved = approvals.data.find(item => item.reference === "DEM-2026-900001");
  assert.equal(approved.status, "APPROVED");
  await api("POST", "/api/v1/auth/logout", undefined, 204);
  await login("founder");
  const orgPath = "/api/v1/organizations/" + approved.organizationId;
  const settings = await api("GET", orgPath + "/settings", undefined, 200);
  assert.equal(settings.timeZone, "America/Havana");
  const list = await api("GET", orgPath + "/members", undefined, 200);
  assert.equal(list.total, 1);
  const member = await api("GET", orgPath + "/members/" + list.items[0].id, undefined, 200);
  assert.equal(member.joinedOn, "2020-11-01");
  mark("R2-FE05");
} finally {
  clearTimeout(watchdog);
  cdp?.close();
  chrome.kill();
  await exited;
  rmSync(profile, { recursive: true, force: true });
}
