import Module from "node:module";

type Resolver = (this: unknown, request: string, ...rest: unknown[]) => string;
const loader = Module as unknown as { _resolveFilename: Resolver };
const resolve = loader._resolveFilename;
const EMPTY = Module.createRequire(import.meta.url).resolve("server-only").replace(/index\.js$/, "empty.js");

loader._resolveFilename = function (request, ...rest) {
  return resolve.call(this, request === "server-only" ? EMPTY : request, ...rest);
};
