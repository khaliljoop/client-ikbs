import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";

async function waitUntil(check, message, seconds = 45) {
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    try {
      const result = await check();
      if (result) return result;
    } catch {
      // The application or browser may still be starting.
    }
    await delay(200);
  }
  throw new Error(message);
}

async function connectDebugger(socketUrl) {
  const socket = new WebSocket(socketUrl);
  await once(socket, "open");
  const calls = new Map();
  const events = new Set();
  let counter = 0;
  socket.addEventListener("close", () => {
    for (const { reject } of calls.values()) reject(new Error("Connexion DevTools fermée"));
    calls.clear();
  });
  socket.addEventListener("message", (event) => {
    const response = JSON.parse(event.data);
    if (response.method) for (const listener of events) listener(response);
    const call = calls.get(response.id);
    if (!call) return;
    calls.delete(response.id);
    if (response.error) call.reject(new Error(response.error.message));
    else call.resolve(response.result);
  });
  return {
    close: () => socket.close(),
    onEvent: (listener) => events.add(listener),
    send(method, params = {}) {
      const id = ++counter;
      return new Promise((resolve, reject) => {
        calls.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params }));
      });
    },
  };
}


export { waitUntil, connectDebugger };
