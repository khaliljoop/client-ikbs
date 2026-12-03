import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";

const delta = (before, after) => [...new Set([...Object.keys(before), ...Object.keys(after)])]
  .filter(path => before[path] !== after[path]);
const buckets = paths => Object.fromEntries(Object.entries(Object.groupBy(paths, path =>
  path.split("/").filter((_, index) => index % 2 === 0).join("/"))).map(([key, paths]) => [key, paths.length]));
const technical = path => /^ikbs_(sessions|login_limits)_v2\//.test(path);

export async function qualify({ org, locked, unconfigured, members, extra, base, route, origin, cdp, mutations, evaluate,
  wait, click, visit, api, login, capture, row, dialog, close, visible, baseFor, memberBase, scopedPage,
  snapshot, changeStatus, activeCategory, setCategory, pick, intercept, release, held, debuggerErrors }) {
  const suspended = memberBase(org, members.suspendu);
  const legacy = memberBase(unconfigured, members.sansfuseau);
  const active = memberBase(org, members.actif);
  const eventHistory = path => api("GET", path + "/category-events", undefined, 200);
  const periods = path => api("GET", path + "/category-assignments", undefined, 200);
  const remove = (path, version, status) => api("POST", path + "/category/remove", { version }, status);
  const member = path => api("GET", path, undefined, 200);
  const refused = async action => {
    const before = snapshot();
    await action();
    assert.deepEqual(delta(before, snapshot()).filter(path => !technical(path)), []);
  };
  await login("admin");
  await visit(scopedPage("A4200001", members.suspendu));
  await wait(extra.former.name);
  assert.equal((await member(suspended)).status, "SUSPENDED");
  const initial = await activeCategory(suspended);
  assert.equal(initial.assignment.categoryId, extra.former.id);
  assert.equal((await periods(suspended)).items[0].closedAt, null);
  assert.equal((await eventHistory(suspended)).items[0].action, "ASSIGNED");
  assert.equal(await visible("Remplacer la catégorie"), false);
  const before = snapshot();
  await refused(async () => {
    assert.equal((await setCategory(suspended, extra.next.id, initial.version, 409)).error, "CATEGORY_ASSIGNMENT_MEMBER_INELIGIBLE");
    await api("PATCH", memberBase(org, members.autre) + "/status", { expectedStatus: "ACTIVE", status: "SUSPENDED" }, 400);
  });
  await capture("q1-suspended");
  await click("Retirer la catégorie");
  await dialog("Confirmer le retrait");
  await wait("Catégorie retirée avec succès.");
  assert.deepEqual(await activeCategory(suspended), { memberId: members.suspendu, version: initial.version + 1, assignment: null });
  assert.equal((await member(suspended)).status, "SUSPENDED");
  assert.ok((await periods(suspended)).items[0].closedAt);
  assert.deepEqual((await eventHistory(suspended)).items.map(item => item.action), ["REMOVED", "ASSIGNED"]);
  console.log("PASS AFF17 · PUT 409, POST /remove 200, membre suspendu et historique conservé");

  const legacyPage = scopedPage("A4200003", members.sansfuseau);
  await visit(legacyPage);
  await wait(extra.legacy.name);
  assert.equal((await api("GET", baseFor(unconfigured) + "/settings", undefined, 200)).timeZone, null);
  const initialLegacy = await activeCategory(legacy);
  const historyLegacy = await eventHistory(legacy);
  const periodsLegacy = await periods(legacy);
  await refused(async () => {
    assert.equal((await setCategory(legacy, extra.legacyNext.id, initialLegacy.version, 409)).error, "ORGANIZATION_CALENDAR_UNAVAILABLE");
    assert.equal((await remove(legacy, initialLegacy.version, 409)).error, "ORGANIZATION_CALENDAR_UNAVAILABLE");
    await click("Remplacer la catégorie");
    await wait(extra.legacyNext.code);
    await pick(extra.legacyNext.code);
    await dialog("Confirmer le remplacement");
    await wait("Le fuseau horaire de cette organisation doit être configuré");
    assert.equal(await evaluate("!!document.querySelector('[role=dialog] a[href$=\"/parametres\"]')"), true);
    await capture("q1-calendar");
    await close();
    await click("Retirer la catégorie");
    await dialog("Confirmer le retrait");
    await wait("Le fuseau horaire de cette organisation doit être configuré");
    await close();
    assert.deepEqual(await activeCategory(legacy), initialLegacy);
    assert.deepEqual(await eventHistory(legacy), historyLegacy);
    assert.deepEqual(await periods(legacy), periodsLegacy);
  });
  console.log("PASS CAL03/CAL04 · PUT et POST /remove 409 ORGANIZATION_CALENDAR_UNAVAILABLE, état intact");

  await visit(scopedPage("A4200001", members.actif));
  await wait(extra.former.name);
  const prior = await activeCategory(active);
  await click("Remplacer la catégorie");
  await wait(extra.next.code);
  await pick(extra.next.code);
  await dialog("Confirmer le remplacement");
  await wait("Catégorie remplacée avec succès.");
  const current = await activeCategory(active);
  const [open, closed] = (await periods(active)).items;
  assert.deepEqual(closed.civilPeriod, { validFrom: prior.assignment.validFrom, validToExclusive: current.assignment.validFrom });
  assert.deepEqual(open.civilPeriod, { validFrom: closed.civilPeriod.validToExclusive, validToExclusive: null });
  assert.ok(closed.civilPeriod.validFrom < open.civilPeriod.validFrom);
  const events = (await eventHistory(active)).items;
  assert.deepEqual(events.map(item => [item.action, item.effectiveDate, item.timeZone]),
    [["REPLACED", open.startedDate, "Africa/Dakar"], ["ASSIGNED", closed.startedDate, "Africa/Dakar"]]);
  await click("Périodes");
  await wait("(fin exclue)");
  await capture("q1-exclusive");
  await remove(active, current.version, 200);
  assert.equal((await periods(active)).items[0].civilPeriod, null);
  await visit(scopedPage("A4200001", members.actif));
  await click("Périodes");
  await wait("Sans période civile projetée");
  assert.equal((await eventHistory(active)).items[0].effectiveDate, open.startedDate);
  console.log("PASS HIS06 · borne exclusive et absence de projection le même jour");

  const ids = [];
  for (let index = 0; index < 12; index++) {
    const alias = "q1.pagination." + index;
    const created = await api("POST", baseFor(org) + "/members", {
      firstName: "Membre", lastName: "Q1 " + index, username: alias, email: alias + "@example.test",
    }, 201);
    ids.push(created.id);
    await setCategory(memberBase(org, created.id), extra.next.id, 0);
  }
  await changeStatus(ids[0], "ACTIVE", "INACTIVE");
  const path = base + "/" + extra.next.id + "/assignments";
  const first = await api("GET", path + "?limit=10", undefined, 200);
  assert.equal(first.items.length, 10);
  assert.match(first.nextBefore, /^[a-f0-9-]{36}$/);
  assert.equal(first.nextBefore, first.items.at(-1).memberId);
  const second = await api("GET", path + "?limit=10&before=" + first.nextBefore, undefined, 200);
  assert.equal(second.nextBefore, null);
  const refs = [...first.items, ...second.items];
  assert.deepEqual(refs.map(item => item.memberId).sort(), ids.toSorted());
  assert.ok(refs.every(item => Object.keys(item).sort().join() === "assignmentId,memberId,version"));
  await visit(route);
  await wait(extra.next.code);
  await row(extra.next.code, "Consulter la catégorie");
  await click("Charger la suite");
  for (const id of ids) await wait(id);
  assert.equal(await evaluate("!![...document.querySelectorAll('[role=dialog] button')].find(b=>b.innerText==='Charger la suite')"), false);
  assert.equal(await evaluate("!!document.querySelector('[role=dialog] a[href$=\"/" + ids[0] + "\"]')"), true);
  assert.equal(await evaluate("document.querySelector('[role=dialog]').innerText.includes('Les périodes clôturées sont consultables')"), true);
  await capture("q1-pagination");
  await evaluate("document.querySelector('[role=dialog] a[href$=\"/" + ids[0] + "\"]').click()");
  await wait("Inactif");
  await wait(extra.next.name);
  console.log("PASS DET04/DET05 · inactif conservé, 12 UUID sur deux pages sans omission ni doublon");

  await visit(route);
  await wait(extra.next.code);
  await row(extra.next.code, "Consulter la catégorie");
  await wait("Charger la suite");
  await intercept(path, "GET", true);
  await click("Charger la suite");
  await wait("GET de deuxième page en cours", held);
  await close();
  await row(extra.former.code, "Consulter la catégorie");
  await wait("Aucune affectation actuelle.");
  await release();
  assert.equal(await evaluate("document.querySelector('[role=dialog]').innerText.includes(" + JSON.stringify(ids[0]) + ")"), false);
  await close();
  await row(extra.next.code, "Consulter la catégorie");
  await wait(first.items[0].memberId);
  assert.equal(await evaluate("document.querySelector('[role=dialog]').innerText.includes(" + JSON.stringify(second.items[0].memberId) + ")"), false);
  await close();

  await login("assigner");
  await visit(legacyPage);
  await wait(extra.legacy.name);
  await refused(async () => {
    await click("Retirer la catégorie");
    await dialog("Confirmer le retrait");
    await wait("Le fuseau horaire de cette organisation doit être configuré");
    assert.equal(await evaluate("!!document.querySelector('[role=dialog] a[href$=\"/parametres\"]')"), false);
    await close();
    await api("GET", baseFor(unconfigured) + "/settings", undefined, 403);
    await api("GET", baseFor(locked) + "/member-categories", undefined, 404);
  });

  await login("catalogue");
  await visit(route);
  await refused(async () => {
    await api("GET", path, undefined, 403);
    await api("POST", memberBase(org, ids[0]) + "/category/remove", { version: 1 }, 403);
  });

  await login("admin");
  await visit(scopedPage("A4200001", members.autre));
  await click("Affecter une catégorie");
  await wait(extra.next.code);
  await pick(extra.next.code);
  const session = (await cdp.send("Network.getCookies", { urls: [origin] })).cookies.find(cookie => cookie.name === "__Host-ikbs_session");
  assert.ok(session);
  const logout = await fetch(origin + "/api/v1/auth/logout", { method: "POST", redirect: "error",
    headers: { Cookie: session.name + "=" + session.value, Origin: origin, "X-IKBS-Request": "1" } });
  assert.equal(logout.status, 204);
  const affected = memberBase(org, members.autre);
  const beforeRevoked = snapshot();
  await api("GET", affected + "/category", undefined, 401);
  const count = mutations.length;
  await dialog("Confirmer l’affectation");
  await wait("Redirection vers la connexion", () => evaluate("location.pathname==='/login'"));
  assert.equal(mutations.length, count + 1);
  assert.equal(await visible(extra.next.name), false);
  assert.equal(await evaluate("!!document.querySelector('[role=dialog]')"), false);
  assert.deepEqual(delta(beforeRevoked, snapshot()).filter(path => !technical(path)), []);
  console.log("PASS SEC12 · logout serveur 204, cookie révoqué 401, mutation unique et redirection");

  const after = snapshot();
  const changed = delta(before, after);
  const root = "ikbs_contributions_v1/" + org + "/";
  const allowed = path => technical(path) || path === "ikbs_organization_settings_v1/" + org + "/settings_guards/calendar" ||
    path.startsWith("service/" + org + "/members/") ||
    /^_counters\/members_[0-9]{4}$/.test(path) ||
    path.startsWith(root) && ["assignment_events", "assignment_heads", "assignments", "category_usage"].includes(path.slice(root.length).split("/")[0]);
  assert.ok(changed.length > 0 && changed.every(allowed), JSON.stringify(buckets(changed)));
  assert.ok(changed.every(path => path in after));
  assert.deepEqual(debuggerErrors, []);
  writeFileSync("q1-inventory.json", JSON.stringify({
    before: Object.keys(before).length, after: Object.keys(after).length,
    differences: buckets(changed), refusalsWithoutBusinessWrites: true,
  }, null, 2) + "\n");
  console.log("PASS Q1-REG01 · inventaire différentiel Firestore, aucun flux financier");
}
