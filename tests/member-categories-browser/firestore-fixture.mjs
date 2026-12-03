import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

assert.equal(process.env.NODE_ENV, "test");
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:18082");
assert.equal(process.env.FIREBASE_PROJECT_ID, "demo-ikbs-l1a");
assert.equal(process.env.GOOGLE_APPLICATION_CREDENTIALS, undefined);
const database = getFirestore(initializeApp({ projectId: "demo-ikbs-l1a" }));
database.settings({ host: "127.0.0.1:18082", ssl: false });

async function inventory(parent, entries) {
  for (const collection of await parent.listCollections()) {
    for (const ref of await collection.listDocuments()) {
      const document = await ref.get();
      if (document.exists) {
        const digest = createHash("sha256").update(JSON.stringify([document.data(), document.updateTime])).digest("hex");
        entries[ref.path] = digest;
      }
      await inventory(ref, entries);
    }
  }
}
try {
  const entries = {};
  await inventory(database, entries);
  console.log(JSON.stringify(entries));
} finally {
  await database.terminate();
}
