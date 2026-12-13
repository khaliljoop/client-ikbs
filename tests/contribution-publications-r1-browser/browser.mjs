import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { waitUntil, connectDebugger } from "./helpers.mjs";

const { org, references, members, accounts } = JSON.parse(readFileSync("fixtures.json", "utf8"));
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
  const baseline = false;
  const trace = [];
  const draftRequests = new Set();
  const outcomes = [];
  const verified = id => { outcomes.push(id); console.log("PASS " + id); };
  const root = "/api/v1/organizations/" + org;
  const choose = (label, value, index = 0) => wait("Champ " + label, () => evaluate(`(() => {
    const input=[...document.querySelectorAll('label')].filter(e=>e.innerText.trim().startsWith(${JSON.stringify(label)}) && e.offsetWidth)[${index}]?.querySelector('input,select,textarea');
    if (!input || input.disabled) return false;
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input),"value").set.call(input,${JSON.stringify(value)});
    input.dispatchEvent(new Event(input.tagName==="SELECT"?"change":"input",{bubbles:true}));
    return true;
  })()`));
  const matching = label => evaluate(`[...document.querySelectorAll("button")].find(b=>b.innerText.trim()===${JSON.stringify(label)})?.disabled === true`);
  const rule = { kind: "PERIOD_END" };
  const save = () => click("Enregistrer le brouillon");
  const currentRule = async (url, expected, point) => {
    const result = await api("GET", url, undefined, 200);
    assert.deepEqual(result.draft.paymentDeadlineRule, expected, point);
    trace.push({ point, rule: result.draft.paymentDeadlineRule, version: result.version, draftVersion: result.draft.draftVersion });
    return result;
  };
  const store = async (record, paymentDeadlineRule, extra = {}) => api("PUT", base + "/" + record.id + "/draft", {
    version: record.version, draftVersion: record.draft.draftVersion, required: true, frequency: "MONTHLY",
    startDate: "2027-01-15", endDate: "2027-12-31", paymentDeadlineRule,
    pricing: { mode: "BY_CATEGORY", currencyCode: "XOF", rates: members.slice(0, 2).map((category, index) => ({ categoryId: category.id, amountMinor: 2000 + index * 1000 })) },
    ...extra,
  }, 200);
  const make = (name, type = references[0]) => api("POST", base, { contributionTypeId: type.id, name, description: null }, 201);
  const target = (record, targeting) => api("PUT", base + "/" + record.id + "/targeting", {
    version: record.version, draftVersion: record.draft.draftVersion, targeting,
  }, 200);
  const view = record => visit(route + "/" + record.id);
  const goVerify = () => click("5. Vérification");
  const verify = () => click("Vérifier les règles");
  const publishStep = () => click("6. Publication");
  const labels = () => evaluate(`(() => {
    const summary=[...document.querySelectorAll("h2")].find(h=>h.textContent.trim()==="Vérification des données enregistrées")?.parentElement;
    return summary?.innerText ?? "";
  })()`);
  const versions = record => ({ version: record.version, draftVersion: record.draft.draftVersion });
  cdp.onEvent(({ method, params }) => {
    if (method === "Network.requestWillBeSent" && params.request.method === "PUT" &&
      /\/contribution-configurations\/[^/]+\/draft$/.test(params.request.url) && params.request.postData) {
      const body = JSON.parse(params.request.postData);
      draftRequests.add(params.requestId);
      trace.push({ point: "DTO PUT draft", rule: body.paymentDeadlineRule, version: body.version, draftVersion: body.draftVersion });
    }
    if (method === "Network.loadingFinished" && draftRequests.delete(params.requestId)) {
      void cdp.send("Network.getResponseBody", { requestId: params.requestId }).then(response => {
        const dto = JSON.parse(response.body);
        if (dto.draft) trace.push({ point: "Réponse Fastify au PUT draft", rule: dto.draft.paymentDeadlineRule,
          version: dto.version, draftVersion: dto.draft.draftVersion });
      }, () => {});
    }
    if (method === "Network.responseReceived" && params.response.url.endsWith("/publications")) {
      trace.push({ point: "Réponse HTTP publication", status: params.response.status });
    }
  });

  await login("admin");
  const complete = await store(await make("Ancien brouillon complet"), rule);
  const missing = await store(await make("Ancien brouillon sans échéance"), null);
  const completeTarget = await target(complete, { mode: "BY_CATEGORY", ids: members.slice(0, 2).map(category => category.id) });
  const missingTarget = await target(missing, { mode: "BY_CATEGORY", ids: members.slice(0, 2).map(category => category.id) });
  const missingUrl = base + "/" + missing.id;
  await currentRule(missingUrl, null, "Brouillon incomplet relu après PUT ciblage");
  const refusal = await api("GET", missingUrl + "/validation", undefined, 200);
  assert.ok(refusal.errors.some(issue => issue.code === "DEADLINE_RULE_REQUIRED" && issue.path === "paymentDeadlineRule"));
  trace.push({ point: "GET validation incomplet", errors: refusal.errors, configurationVersion: refusal.configurationVersion,
    draftVersion: refusal.draftVersion });
  const rejected = await api("POST", missingUrl + "/publications", versions(missingTarget), 409);
  assert.equal(rejected.error, "CONTRIBUTION_CONFIGURATION_PUBLICATION_INVALID");
  await view(missingTarget);
  await publishStep();
  await verify();
  await wait(baseline ? "Choisissez une règle d’échéance. (paymentDeadlineRule)" : "La règle d’échéance de paiement n’est pas renseignée.");
  assert.equal(await matching("Publier la cotisation"), true);
  await capture(baseline ? "avant-echeance" : "apres-echeance");
  verified("ECH01");
  await view(completeTarget);
  await goVerify();
  if (baseline) {
    await wait("Catégorie " + members[0].id);
    assert.match(await labels(), new RegExp(members[0].id));
    await capture("avant-libelles");
    await currentRule(base + "/" + complete.id, rule, "Brouillon complet après ciblage et réouverture");
    await verify();
    await wait("Règles vérifiées avec succès.");
    verified("ANO-A4E-01 UUID dans le récapitulatif et ANO-A4E-02 null réellement stocké");
  } else {
    assert.notEqual(members[0].code, members[1].code);
    await wait("Deux catégories lisibles", async () => (await labels()).includes(members[0].code) && (await labels()).includes(members[1].code));
    assert.doesNotMatch(await labels(), new RegExp(members[0].id));
    await capture("apres-libelles");
    for (const id of ["LIB01", "LIB02", "LIB03", "LIB11"]) verified(id);
    await currentRule(base + "/" + complete.id, rule, "Brouillon pré-ciblage complet relu après ciblage");
    await verify();
    await wait("Règles vérifiées avec succès.");
    verified("ECH02"); verified("ECH08");
    await view(missingTarget);
    await publishStep();
    await verify();
    await click("Compléter la règle d’échéance");
    await wait("Focus sur l’échéance", () => evaluate("document.activeElement?.id === 'configuration-deadline-rule'"));
    verified("ECH12");
    await choose("Règle de date limite", "DAYS_AFTER_EFFECTIVE_START");
    await choose("Nombre de jours", "12");
    trace.push({ point: "Champ DOM de l’étape calendrier", rule: { kind: "DAYS_AFTER_EFFECTIVE_START", days: 12 } });
    await click("3. Tarification");
    await click("4. Ciblage des membres");
    await click("2. Périodicité et calendrier");
    assert.equal(await evaluate("document.getElementById('configuration-deadline-rule').value"), "DAYS_AFTER_EFFECTIVE_START");
    await save();
    const days = { kind: "DAYS_AFTER_EFFECTIVE_START", days: 12 };
    await wait("Échéance enregistrée", async () => (await api("GET", missingUrl, undefined, 200)).draft.paymentDeadlineRule?.days === 12);
    await currentRule(missingUrl, days, "GET après correction depuis le formulaire");
    verified("ECH03"); verified("ECH09");
    await click("3. Tarification");
    await choose("Montant par occurrence", "4500");
    await save();
    await wait("Tarif enregistré", async () => (await api("GET", missingUrl, undefined, 200)).draft.pricing.rates[0].amountMinor === 4500);
    await currentRule(missingUrl, days, "GET après modification tarifaire");
    verified("ECH06");
    await click("4. Ciblage des membres");
    await choose("Mode de ciblage", "ALL_MEMBERS");
    await save();
    await wait("Ciblage enregistré", async () => (await api("GET", missingUrl, undefined, 200)).draft.targeting.mode === "ALL_MEMBERS");
    await currentRule(missingUrl, days, "GET après le PUT ciblage de l’interface");
    verified("ECH05");
    await view(missingTarget);
    await click("2. Périodicité et calendrier");
    assert.equal(await evaluate("document.getElementById('configuration-deadline-rule').value"), "DAYS_AFTER_EFFECTIVE_START");
    verified("ECH07");
    await choose("Règle de date limite", "CALENDAR_DAY");
    await choose("Jour du mois", "15");
    await save();
    const month = { kind: "CALENDAR_DAY", day: 15 };
    await wait("Jour calendaire enregistré", async () => (await api("GET", missingUrl, undefined, 200)).draft.paymentDeadlineRule?.day === 15);
    await currentRule(missingUrl, month, "GET après jour calendaire");
    verified("ECH04");
    const incompatible = await store(await make("Brouillon incompatible"), month, { frequency: "DAILY" });
    const incompatibleTarget = await target(incompatible, { mode: "ALL_MEMBERS" });
    const incompatibleUrl = base + "/" + incompatible.id;
    const invalid = await api("GET", incompatibleUrl + "/validation", undefined, 200);
    assert.ok(invalid.errors.some(issue => issue.code === "DEADLINE_RULE_INCOMPATIBLE"));
    await api("POST", incompatibleUrl + "/publications", versions(incompatibleTarget), 409);
    verified("ECH15");
    await click("4. Ciblage des membres");
    await choose("Mode de ciblage", "BY_CATEGORY");
    await click("Ajouter des références");
    await click(members[0].code + " · " + members[0].name);
    await click(members[1].code + " · " + members[1].name);
    await save();
    await wait("Ciblage multiple enregistré", async () => (await api("GET", missingUrl, undefined, 200)).draft.targeting?.ids?.length === 2);
    await publishStep();
    await verify();
    await wait("Règles vérifiées avec succès.");
    await click("Publier la cotisation");
    verified("ECH13");
    const during = await currentRule(missingUrl, month, "GET de la version validée avant publication");
    await target(during, during.draft.targeting);
    await click("Confirmer");
    await wait("Cette configuration a changé.");
    await click("Relire la dernière version");
    await wait("Dernière version relue.");
    await currentRule(missingUrl, month, "GET après relecture sur conflit");
    verified("ECH11");
    await verify();
    await wait("Règles vérifiées avec succès.");
    await click("Publier la cotisation");
    let blockedRead = false;
    let publicationCount = 0;
    let interceptRead = true;
    cdp.onEvent(({ method, params }) => {
      if (method === "Network.requestWillBeSent" && params.request.method === "POST" &&
          params.request.url.endsWith(missingUrl + "/publications")) publicationCount += 1;
      if (method !== "Fetch.requestPaused" || !interceptRead) return;
      if (params.request.method === "GET" && params.request.url.endsWith(missingUrl) && !blockedRead) {
        blockedRead = true;
        void cdp.send("Fetch.failRequest", { requestId: params.requestId, errorReason: "Failed" }).catch(() => {});
      } else {
        void cdp.send("Fetch.continueRequest", { requestId: params.requestId }).catch(() => {});
      }
    });
    await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*" + missingUrl }] });
    await wait("Confirmation disponible", () => evaluate(`(() => {
      const b = [...document.querySelectorAll("button")].find(x => x.innerText.trim() === "Confirmer" && !x.disabled);
      if (!b) return false; b.click(); b.click(); return true;
    })()`));
    await wait("Révision 1 publiée");
    await wait("La publication est confirmée. La fiche n’a pas pu être relue.");
    await cdp.send("Fetch.disable");
    interceptRead = false;
    await click("Relire la dernière version");
    assert.equal(publicationCount, 1);
    verified("A-GET-DOUBLE");

    const old = await api("GET", missingUrl + "/revisions", undefined, 200);
    assert.deepEqual(old.items[0].paymentDeadlineRule, month);
    assert.deepEqual(old.items[0].targeting.ids, members.slice(0, 2).map(member => member.id));
    assert.deepEqual(old.items[0].pricing.rates.map(rate => rate.amountMinor), [4500, 3000]);
    verified("ECH14");
    await click("Préparer une nouvelle révision");
    await wait("Brouillon de nouvelle révision");
    await currentRule(missingUrl, month, "Nouvelle révision relue");
    await wait("Libellés de la révision", () => evaluate(`document.querySelector('section[aria-label="Historique des révisions"]')?.innerText.includes(${JSON.stringify(members[0].code)})`));
    verified("ECH10"); verified("LIB12");
    await visit("/espace/A4400002/cotisations/configurations/" + complete.id);
    await wait("Cette ressource est introuvable ou inaccessible.");
    assert.equal(await evaluate(`document.body.innerText.includes(${JSON.stringify(members[0].code)})`), false);
    verified("LIB10");
    const commissions = [];
    for (const name of ["Commission Alpha", "Commission Bêta"]) {
      commissions.push(await api("POST", root + "/commissions", { name }, 201));
    }
    const commissionDraft = await target(completeTarget, { mode: "BY_COMMISSION", ids: commissions.map(item => item.id) });
    await view(commissionDraft);
    await goVerify();
    await wait("Commissions affichées", async () => { const summary = await labels(); return commissions.every(item => summary.includes(item.name)); });
    verified("LIB04"); verified("LIB05");
    const member = await api("POST", root + "/members", { joinedOn: "2024-02-29", contributionStartDate: "2024-03-01", firstName: "Mame", lastName: "Recette",
      username: "mame-r1", email: "mame-r1@example.test" }, 201);
    const individual = await target(commissionDraft, { mode: "INDIVIDUAL", ids: [member.id] });
    await view(individual);
    await goVerify();
    await wait("Mame Recette");
    verified("LIB06");
    const archive = await api("GET", root + "/member-categories/" + members[0].id, undefined, 200);
    await api("PATCH", root + "/member-categories/" + members[0].id + "/status", { version: archive.version, status: "ARCHIVED" }, 200);
    await view(missingTarget);
    await wait("Référence historique archivée", () => evaluate(`document.querySelector('section[aria-label="Historique des révisions"]')?.innerText.includes(${JSON.stringify(members[0].code + " · " + members[0].name + " (archivé)")})`));
    verified("LIB07");
    const missingCategoryPath = root + "/member-categories/" + members[1].id;
    cdp.onEvent(({ method, params }) => {
      if (method !== "Fetch.requestPaused" || !params.request.url.endsWith(missingCategoryPath)) return;
      const body = Buffer.from(JSON.stringify({ error: "MEMBER_CATEGORY_NOT_FOUND" })).toString("base64");
      void cdp.send("Fetch.fulfillRequest", { requestId: params.requestId, responseCode: 404,
        responseHeaders: [{ name: "Content-Type", value: "application/json" }], body }).catch(() => {});
    });
    await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*" + missingCategoryPath }] });
    await view(individual);
    await goVerify();
    await wait("Référence indisponible");
    await cdp.send("Fetch.disable");
    verified("LIB08 (404 catalogue injecté)");
    await login("publisher");
    await view(individual);
    await goVerify();
    await wait("Informations non accessibles");
    assert.doesNotMatch(await labels(), new RegExp(members[1].code));
    verified("LIB09");

    await login("admin");
    const future = await target(await store(await make("Publication différée réponse perdue"), rule,
      { startDate: "2029-01-01", endDate: "2029-12-31",
        pricing: { mode: "FIXED", currencyCode: "XOF", amountMinor: 2000 } }), { mode: "ALL_MEMBERS" });
    await view(future);
    await publishStep();
    await verify();
    await wait("Règles vérifiées avec succès.");
    const endpoint = base + "/" + future.id;
    let lostResponse = false;
    cdp.onEvent(({ method, params }) => {
      if (method !== "Fetch.requestPaused" || !params.request.url.endsWith(endpoint + "/publications")) return;
      if (params.responseStatusCode === 201) {
        lostResponse = true;
        void cdp.send("Fetch.failRequest", { requestId: params.requestId, errorReason: "Failed" }).catch(() => {});
      } else {
        void cdp.send("Fetch.continueResponse", { requestId: params.requestId }).catch(() => {});
      }
    });
    await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*" + endpoint + "/publications", requestStage: "Response" }] });
    await click("Publier la cotisation");
    await click("Confirmer");
    await wait("Résultat de publication indéterminé");
    assert.equal(lostResponse, true);
    await cdp.send("Fetch.disable");
    await click("Relire la dernière version");
    const windowPage = await api("GET", endpoint + "/application-windows", undefined, 200);
    assert.equal(windowPage.items.length, 1);
    assert.equal(windowPage.items[0].applicationState, "SCHEDULED");
    verified("A-RÉPONSE-PERDUE");


  }
  writeFileSync("r1-trace.json", JSON.stringify({ outcomes, trace }, null, 2));
} finally {
  clearTimeout(watchdog);
  cdp?.close();
  if (!chrome.killed) chrome.kill();
  await exited.catch(() => {});
  rmSync(profile, { recursive: true, force: true });
}
