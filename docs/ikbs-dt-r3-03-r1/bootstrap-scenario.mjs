import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import { getApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirebaseFirestore } from "./dist/config/firebase.js";

assert.equal(process.env.NODE_ENV, "test");
assert.equal(process.env.FIREBASE_PROJECT_ID, "demo-ikbs-l1a");
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:18082");
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1:19098");
assert.equal(process.env.IKBS_DEV_BOOTSTRAP_SUPER_ADMIN, "0");
assert.equal(process.env.IKBS_DEV_BOOTSTRAP_ORGANIZATION_ADMIN, "0");
const port = 18473;
const origin = "http://127.0.0.1:" + port;
assert.throws(() => execFileSync("/usr/sbin/lsof", ["-nP", "-iTCP:" + port, "-sTCP:LISTEN"]));
const firestore = getFirebaseFirestore();
const auth = getAuth(getApp("ikbs-firestore-test"));
const fixturePassword = "Synthetic-dt03-password";
const environment = {
  ...process.env, PORT: String(port), AUTH_BACKEND: "FIREBASE", ORGANIZATION_REPOSITORY: "FIREBASE", MEMBERSHIP_REQUEST_REPOSITORY: "FIREBASE",
  AUTH_RATE_LIMIT_KEY: "Synthetic-dt03-rate-limit-key-qualification", APP_PUBLIC_URL: origin, CORS_ORIGINS: origin,
  DEV_SUPER_ADMIN_FIRST_NAME: "Recette", DEV_SUPER_ADMIN_LAST_NAME: "Globale",
  DEV_SUPER_ADMIN_EMAIL: "super.dt03@example.test", DEV_SUPER_ADMIN_USERNAME: "super.dt03",
  DEV_SUPER_ADMIN_PASSWORD: fixturePassword, DEV_ORGANIZATION_TEST_PASSWORD: fixturePassword,
};

function fingerprint(value) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

async function snapshot() {
  const list = await auth.listUsers();
  assert.equal(list.pageToken, undefined);
  const users = list.users.map(({ uid, email, disabled }) => ({ uid, email, disabled })).sort((a, b) => a.uid.localeCompare(b.uid));
  const documents = [];
  async function read(collection) {
    const rows = await collection.get();
    for (const item of rows.docs) {
      documents.push({ path: item.ref.path, data: item.data(), updateTime: item.updateTime.toMillis() });
      for (const nested of await item.ref.listCollections()) await read(nested);
    }
  }
  for (const collection of await firestore.listCollections()) await read(collection);
  documents.sort((a, b) => a.path.localeCompare(b.path));
  return { users: users.length, documents: documents.length, auth: fingerprint(users), firestore: fingerprint(documents) };
}

async function scenario(label, extra, operation, refusal) {
  const env = { ...environment, ...extra };
  for (const name of Object.keys(env)) if (env[name] === undefined) delete env[name];
  const child = spawn(process.execPath, ["--import", "./loopback-server.mjs", "dist/app/server.js"], {
    env, stdio: ["ignore", "pipe", "pipe"],
  });
  let logs = "";
  child.stdout.on("data", (chunk) => { logs += chunk; });
  child.stderr.on("data", (chunk) => { logs += chunk; });
  const exited = once(child, "exit");
  try {
    if (refusal) {
      const [code] = await Promise.race([exited, sleep(16000, [], { ref: false })]);
      assert.equal(code, 1, label);
      assert.ok(logs.includes(refusal), label);
      assert.equal(logs.includes("Server listening"), false, label);
    } else {
      let ready = false;
      for (let attempt = 0; attempt < 105; attempt++) {
        if (child.exitCode !== null) break;
        try {
          if ((await fetch(origin + "/health", { signal: AbortSignal.timeout(500) })).ok) { ready = true; break; }
        } catch {}
        await sleep(150);
      }
      assert.ok(ready, label + ": server did not start");
      const listeners = execFileSync("/usr/sbin/lsof", ["-a", "-nP", "-p", String(child.pid), "-iTCP", "-sTCP:LISTEN"], { encoding: "utf8" });
      assert.ok(listeners.includes("127.0.0.1:18473") && !listeners.includes("*:18473"));
      await operation?.();
    }
  } finally {
    if (child.exitCode === null) child.kill();
    await exited;
    for (const value of [fixturePassword, environment.AUTH_RATE_LIMIT_KEY]) assert.ok(!logs.includes(value), label);
  }
  console.log(label + " PASS");
}

const flags = (superAdmin, organization) => ({
  IKBS_DEV_BOOTSTRAP_SUPER_ADMIN: superAdmin,
  IKBS_DEV_BOOTSTRAP_ORGANIZATION_ADMIN: organization,
});

try {
  const initial = await snapshot();
  assert.equal(initial.users, 0);
  assert.equal(initial.documents, 0);
  await scenario("BOOT01 normal absent", flags(undefined, undefined));
  const absent = await snapshot();
  await scenario("BOOT02 normal zéro", flags("0", "0"));
  const zero = await snapshot();
  assert.deepEqual(absent, initial);
  assert.deepEqual(zero, initial);
  console.log("Inventaires initiaux et après démarrages normaux " + JSON.stringify({ initial, absent, zero }));
  for (const [label, config] of [
    ["BOOT06 valeur invalide", flags("2", "0")],
    ["BOOT07 valeur vide", flags("", "0")],
    ["BOOT08 production", { ...flags("1", "0"), NODE_ENV: "production" }],
    ["BOOT09 projet interdit", { ...flags("1", "0"), FIREBASE_PROJECT_ID: "demo-unauthorized-project" }],
    ["Contrôle deux comptes avant écriture", { ...flags("1", "1"), DEV_ORGANIZATION_TEST_PASSWORD: "court" }],
  ]) await scenario(label, config, undefined, "Development bootstrap configuration refused");
  assert.deepEqual(await snapshot(), initial);
  await scenario("BOOT03 super seul", flags("1", "0"));
  const superOnly = await snapshot();
  assert.equal(superOnly.users, 1);
  await scenario("BOOT04 organisation seule", flags("0", "1"));
  const both = await snapshot();
  assert.equal(both.users, 2);
  assert.ok(both.documents > superOnly.documents);
  await scenario("BOOT05 et BOOT16 simultané et idempotent", flags("1", "1"));
  assert.deepEqual(await snapshot(), both);
  await scenario("BOOT12 et BOOT19 démarrage normal sur fixtures et connexion", flags("0", "0"), async () => {
    assert.deepEqual(await snapshot(), both);
    for (const [identifier, predicate] of [
      [environment.DEV_SUPER_ADMIN_EMAIL, (profile) => profile.globalPermissions.includes("organizations.global.manage")],
      ["demo.admin@example.test", (profile) => profile.organizations.some((org) => org.code === "D1000001" && org.permissions.includes("roles.assign"))],
    ]) {
      const login = await fetch(origin + "/api/v1/auth/login", { method: "POST", headers: {
        origin, "x-ikbs-request": "1", "content-type": "application/json",
      }, body: JSON.stringify({ identifier, password: fixturePassword }) });
      assert.equal(login.status, 200);
      const me = await fetch(origin + "/api/v1/auth/me", { headers: { cookie: login.headers.get("set-cookie").split(";")[0] } });
      assert.equal(me.status, 200);
      assert.ok(predicate(await me.json()));
    }
  });
  const beforeFailure = await snapshot();
  await scenario("BOOT20 échec d’initialisation", { ...flags("1", "0"), DEV_SUPER_ADMIN_EMAIL: "conflict.dt03@example.test" },
    undefined, "Local account bootstrap failed");
  assert.deepEqual(await snapshot(), beforeFailure);
  console.log("BOOT15, BOOT17 et BOOT18 PASS ; journaux des processus contrôlés ; empreintes d’inventaire comparées.");
} finally {
  await firestore.terminate();
}
