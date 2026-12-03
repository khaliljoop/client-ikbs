import assert from "node:assert/strict";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:18082");
assert.equal(process.env.FIREBASE_PROJECT_ID, "demo-ikbs-l1a");
assert.equal(process.env.GOOGLE_APPLICATION_CREDENTIALS, undefined);
const [operation, identifier] = process.argv.slice(2);
const database = getFirestore(initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID }));
database.settings({ host: "127.0.0.1:18082", ssl: false });

async function run() {
  if (operation === "assert-empty") {
    assert.match(identifier, /^[a-f0-9-]{36}$/);
    const result = await database.doc("ikbs_organization_settings_v1/" + identifier + "/settings/current").get();
    assert.equal(result.exists, false);
  } else if (operation === "type-in-use") {
    const [orgId, typeId] = identifier.split(":");
    assert.match(orgId, /^[a-f0-9-]{36}$/);
    assert.match(typeId, /^[a-f0-9-]{36}$/);
    assert.equal((await database.doc("service/" + orgId).get()).get("code"), "A4300001");
    await database.doc("ikbs_contributions_v1/" + orgId + "/type_usage/" + typeId).create({ active: 0, scheduled: 1 });
  } else if (operation === "expire-session") {
    assert.match(identifier, /^[a-f0-9]{64}$/);
    const session = database.doc("ikbs_sessions_v2/" + identifier);
    assert.equal((await session.get()).exists, true);
    await session.update({ idleUntil: 0 });
  } else {
    throw new Error("Unexpected fixture operation");
  }
}

void run().catch(() => { console.error("Vérification de la fixture Firestore impossible"); process.exitCode = 1; })
  .finally(() => database.terminate());
