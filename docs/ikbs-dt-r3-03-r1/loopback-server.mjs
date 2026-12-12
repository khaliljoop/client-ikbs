import { Server } from "node:net";

const listen = Server.prototype.listen;
Server.prototype.listen = function (options, ...args) {
  if (options?.port === 18473) options = { ...options, host: "127.0.0.1" };
  return Reflect.apply(listen, this, [options, ...args]);
};
