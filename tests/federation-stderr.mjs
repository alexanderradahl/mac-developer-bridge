import assert from "node:assert/strict";
import { once } from "node:events";
import { PassThrough } from "node:stream";

import { __testing } from "../lib/federation.mjs";

function pipe(ring = []) {
  const stream = new PassThrough();
  __testing.attachStderr(stream, ring);
  const ended = once(stream, "end");
  return { stream, ring, ended };
}

const a = pipe();
const bytes = Buffer.from("partial café 茶\r\nnext\n\ntail");
for (const byte of bytes) a.stream.write(Buffer.from([byte]));
assert.deepEqual(a.ring, ["partial café 茶", "next"]);
a.stream.end();
await a.ended;
assert.deepEqual(a.ring, ["partial café 茶", "next", "tail"]);

const b = pipe();
for (let i = 0; i < 100; i++) b.stream.write("x".repeat(1_000));
assert.deepEqual(b.ring, []);
b.stream.end("\nback to normal\n");
await b.ended;
assert.deepEqual(b.ring, ["x".repeat(2_000), "back to normal"]);

const c = pipe();
c.stream.end("a".repeat(1_999) + "😀\n" + "z".repeat(2_000) + "\r\n\r\n");
await c.ended;
assert.deepEqual(c.ring, ["a".repeat(1_999), "z".repeat(2_000)]);

// Stderr from successive children shares a ring, never a pending line.
const old = pipe();
const fresh = pipe(old.ring);
old.stream.write("previous");
fresh.stream.end("current\n");
await fresh.ended;
old.stream.end();
await old.ended;
assert.deepEqual(old.ring, ["current", "previous"]);

const many = pipe();
many.stream.end(Array.from({ length: 201 }, (_, i) => String(i)).join("\n"));
await many.ended;
assert.equal(many.ring.length, 200);
assert.equal(many.ring[0], "1");
assert.equal(many.ring.at(-1), "200");

console.log("federation stderr framing: ok");
