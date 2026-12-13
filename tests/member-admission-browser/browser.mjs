import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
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
      email: suffix + "@example.test", joinedOn: date, contributionStartDate: "2027-01-15" })) await fill(input(name), field);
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
  await text("Aucun événement de statut vérifié.");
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
  await text("Historique des statuts");
  await click("Désactiver");
  await click("Confirmer la désactivation");
  await text("Actif → Inactif");
  await click("Réactiver");
  await text("Inactif → Actif");
  mark("F-CHROME");
  await visit(directory);
  await click("Nom complet");
  await wait("Tri du nom", () => evaluate('Boolean(document.querySelector("th[aria-sort=ascending]"))'));
  await evaluate('document.querySelector("th[aria-sort=ascending] button").click()');
  await wait("Tri du nom inversé", () => evaluate('Boolean(document.querySelector("th[aria-sort=descending]"))'));
  mark("E-TRI-MEMBRES");
  await visit(directory + "/" + newDetail);
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await wait("fiche responsive", () => evaluate("document.documentElement.scrollWidth<=390"));
  await screenshot("fiche-adhesion-mobile.png");
  await cdp.send("Emulation.clearDeviceMetricsOverride");
  mark("FE22");

  await visit(noCalendar);
  await memberForm("sanscalendrier", "2024-02-29");
  await text("Sans fuseau configuré");
  assert.equal(await settingsLink(), true);
  await click("Enregistrer");
  await text("sanscalendrier");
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
  await text("sanscalendrier");
  for (const requestId of held) await cdp.send("Fetch.continueRequest", { requestId }).catch(() => {});
  assert.equal(await evaluate('document.body.innerText.includes("Historique corrigée")'), false);
  hold = undefined;
  mark("FE21");

  await api("POST", "/api/v1/auth/logout", undefined, 204);
  await login("writer");
  await visit(noCalendar);
  await memberForm("sansdroits", "2024-02-29");
  await text("Sans fuseau configuré");
  assert.equal(await settingsLink(), false);
  await click("Enregistrer");
  await text("sansdroits");
  mark("FE05", "R2-FE08");
  await api("POST", "/api/v1/auth/logout", undefined, 204);
  await login("reader");
  await visit(directory + "/" + legacy);
  await text("Historique corrigée");
  assert.equal(await evaluate('document.body.innerText.includes("Modifier")'), false);
  await api("POST", memberPath, { firstName: "Refus", lastName: "Synthétique", username: "refus", email: "refus@example.test", joinedOn: "2024-02-29", contributionStartDate: "2024-03-01" }, 403);
  await api("GET", "/api/v1/organizations/" + missing + "/members/" + legacy, undefined, 404);
  mark("FE19", "FE20");
  await api("POST", "/api/v1/auth/logout", undefined, 204);
  await login("simple");
  await visit(directory + "/me");
  await text("Historique corrigée");
  await text("Mes commissions et fonctions");
  await api("GET", memberPath, undefined, 403);
  await api("GET", memberPath + "/" + newDetail, undefined, 403);
  mark("C-ESPACE-PERSONNEL");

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
  await click("Confirmer l’approbation");
  await text("Demande approuvée");
  let approvals;
  await wait("Approbation sans date ni fuseau persistée", async () => {
    approvals = await api("GET", "/api/v1/membership-requests?page=1&limit=10", undefined, 200);
    return approvals.data.find(item => item.reference === "DEM-2026-900002")?.status === "APPROVED";
  });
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
  const second = approvals.data.find(item => item.reference === "DEM-2026-900002");
  assert.equal(second.status, "APPROVED");
  const otherOrg = "/api/v1/organizations/" + second.organizationId;
  const founderWithoutCalendar = await api("GET", otherOrg + "/members/me", undefined, 200);
  assert.equal(founderWithoutCalendar.joinedOn, null);
  assert.equal(founderWithoutCalendar.canCompleteAdmission, true);
  const orgInfo = await api("GET", otherOrg, undefined, 200);
  const frontend = "/espace/" + orgInfo.code + "/membres/me";
  await visit(frontend);
  await text("Finalisez la configuration de votre organisation");
  await fill(input("joinedOn"), "2024-02-29");
  await click("Enregistrer la date d’adhésion");
  await text("Le fuseau horaire doit être configuré");
  await api("PUT", otherOrg + "/settings", { version: 0, timeZone: "Africa/Dakar" }, 200);
  await click("Enregistrer la date d’adhésion");
  await text("29/02/2024");
  mark("D-CHROME");

  await api("POST", "/api/v1/auth/logout", undefined, 204);
  await login("reviewer");
  await visit("/dash/demandes");
  await click("DEM-2026-900003");
  await click("Approuver");
  await fill(input("founderJoinedOn"), "2024-02-29");
  await click("Confirmer l’approbation");
  let declarationOrg;
  await wait("Approbation avec date seule", async () => {
    const result = await api("GET", "/api/v1/membership-requests?page=1&limit=10", undefined, 200);
    declarationOrg = result.data.find(item => item.reference === "DEM-2026-900003")?.organizationId;
    return Boolean(declarationOrg);
  });
  await api("POST", "/api/v1/auth/logout", undefined, 204);
  await login("founder");
  const declarationPath = "/api/v1/organizations/" + declarationOrg;
  const { code: declarationCode } = await api("GET", declarationPath, undefined, 200);
  await visit("/espace/" + declarationCode + "/membres/me");
  await text("Date déclarée en attente de validation");
  await api("PUT", declarationPath + "/settings", { version: 0, timeZone: "Africa/Dakar" }, 200);
  await click("Valider la date déclarée");
  await text("29/02/2024");
  mark("R1-FON03", "R1-FON06");

  await api("POST", "/api/v1/auth/logout", undefined, 204);
  await login("admin");
  const email = "invitation-synthetique@example.test";
  const memberInput = { firstName: "Élise-Marie", lastName: "N’Diaye", email, joinedOn: "2024-02-29", contributionStartDate: "2024-03-01" };
  const invited = await api("POST", memberPath, memberInput, 201);
  const homonym = await api("POST", memberPath, { ...memberInput, email: "homonyme@example.test" }, 201);
  assert.match(invited.username, /^elisemariendiaye[0-9]+$/);
  assert.notEqual(homonym.username, invited.username);
  const profileForCreation = await api("GET", "/api/v1/auth/me", undefined, 200);
  const secondOrganization = profileForCreation.organizations.find(item => item.code === "A4400002");
  assert.ok(secondOrganization);
  const parallelCreations = await Promise.all([
    api("POST", memberPath, { ...memberInput, email: "parallele-a@example.test" }, 201),
    api("POST", "/api/v1/organizations/" + secondOrganization.id + "/members",
      { ...memberInput, email: "parallele-b@example.test" }, 201),
  ]);
  assert.equal(new Set([invited, homonym, ...parallelCreations].map(member => member.username)).size, 4);
  const renamePath = memberPath + "/" + parallelCreations[0].id;
  const renamed = await api("PATCH", renamePath, { lastName: "Renommée" }, 200);
  assert.equal(renamed.personal.username, parallelCreations[0].username);
  mark("R1-USERNAME-CONCURRENCE");
  await api("POST", "/api/v1/auth/login", { identifier: invited.username, password: randomUUID() }, 401);
  const invitePath = memberPath + "/" + invited.id + "/invitation";
  await api("POST", invitePath, undefined, 200);
  await api("POST", invitePath, undefined, 429);
  const mail = JSON.parse(readFileSync("mail-" + createHash("sha256").update(email).digest("hex") + ".json", "utf8"));
  assert.equal(mail.username, invited.username);
  assert.equal(mail.displayName, "Élise-Marie N’Diaye");
  assert.equal(mail.organizationName, "Configuration Dakar");

  const action = new URL(mail.passwordLink);
  assert.equal(action.pathname, "/choisir-mot-de-passe");
  await api("POST", "/api/v1/auth/logout", undefined, 204);
  const password = randomUUID();
  await api("POST", "/api/v1/auth/password/reset", { code: action.hash.slice(1), password }, 204);
  const userByAlias = await api("POST", "/api/v1/auth/login", { identifier: invited.username.toUpperCase(), password }, 200);
  await api("GET", memberPath, undefined, 403);
  const self = await api("GET", memberPath + "/me", undefined, 200);
  assert.equal(self.id, invited.id);
  await api("POST", "/api/v1/auth/logout", undefined, 204);
  await api("GET", "/api/v1/auth/me", undefined, 401);
  const userByEmail = await api("POST", "/api/v1/auth/login", { identifier: email, password }, 200);
  assert.equal(userByAlias.user.id, userByEmail.user.id);
  assert.deepEqual(userByAlias.organizations, userByEmail.organizations);
  mark("R1-USERNAME", "R1-INVITATION", "R1-AUTH");

  const sortHeader = async (column) => {
    for (const direction of ["ascending", "descending"]) {
      await wait("Colonne " + column, () => evaluate(`(() => {
        const b = [...document.querySelectorAll("th button")].find(button => button.firstChild?.textContent.trim() === ${JSON.stringify(column)});
        if (!b) return false;
        b.focus();
        if (document.activeElement !== b || b.tabIndex < 0) return false;
        b.click(); return true;
      })()`));
      await wait("Tri " + direction, () => evaluate(`document.querySelector('th[aria-sort="${direction}"]')?.innerText.includes(${JSON.stringify(column)}) === true`));
    }
  };
  await api("POST", "/api/v1/auth/logout", undefined, 204);
  await visit("/proposer-organisation");
  await text("Proposer une organisation");
  const requiredLabels = () => evaluate(`(() => {
    const required = [...document.querySelectorAll("input[required], textarea[required], select[required]")];
    return required.length > 0 && required.every(field => [...field.labels].some(label => label.textContent.includes("*")));
  })()`);
  await wait("Champs obligatoires identifiés", requiredLabels);
  await screenshot("r1-demande-requis.png");
  mark("R1-UI01");
  await login("reviewer");
  await visit("/dash/demandes");
  await sortHeader("Référence");
  mark("R1-TRI01");
  await visit("/dash/fonctions");
  await click("Nouvelle fonction");
  await wait("Champs obligatoires identifiés", requiredLabels);
  await screenshot("r1-fonction-requis.png");
  mark("R1-UI03");
  const definition = await api("POST", "/api/v1/commission-function-definitions", { name: "Fonction témoin", description: null }, 201);
  await api("POST", "/api/v1/commission-function-definitions", { name: "Fonction disponible", description: null }, 201);

  await api("POST", "/api/v1/auth/logout", undefined, 204);
  await login("admin");
  const localReference = "/api/v1/organizations/" + org + "/commission-function-reference";
  await api("PATCH", localReference + "/" + definition.id, { enabled: true }, 200);
  await visit("/espace/A4400001/commissions/fonctions");
  await sortHeader("Nom");
  await text("Fonction témoin");
  await text("Non activée");
  const actionIcons = await evaluate(`["Activer la fonction", "Désactiver la fonction"].map(label =>
    document.querySelector('button[aria-label="' + label + '"] svg')?.getAttribute("class"))`);
  assert.ok(actionIcons.every(Boolean));
  assert.notEqual(...actionIcons);
  await screenshot("r1-fonctions-organisation.png");
  mark("R1-TRI05", "R1-UI05", "R1-UI06");
  for (const [path, column, id] of [
    ["/membres", "Nom complet", "TRI02"],
    ["/membres/categories", "Libellé", "TRI03"],
    ["/commissions", "Nom", "TRI04"],
    ["/cotisations/types", "Libellé", "TRI06"],
    ["/cotisations/configurations", "Libellé", "TRI07"],
  ]) {
    await visit("/espace/A4400001" + path);
    await sortHeader(column);
    mark("R1-" + id);
  }
  await visit(directory);
  await click("Ajouter un membre");
  await wait("Champs obligatoires identifiés", requiredLabels);
  assert.equal(await evaluate(`document.querySelector('input[name="username"]')?.disabled`), true);
  await screenshot("r1-membre-requis.png");
  mark("R1-UI02");
} finally {
  clearTimeout(watchdog);
  cdp?.close();
  chrome.kill();
  await exited;
  rmSync(profile, { recursive: true, force: true });
}
