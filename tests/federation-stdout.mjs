import assert from "node:assert/strict";
import { __testing } from "../lib/federation.mjs";

function makeProvider(key) {
  const logs = [];
  const messages = [];
  const provider = new __testing.Provider({ key }, {
    dataDir: ".",
    stderr: (line) => logs.push(line),
  });
  provider.onMessage = (message) => messages.push(message);
  return { provider, logs, messages };
}

function send(provider, lines) {
  provider.onStdout(Buffer.from(lines.join("\n") + "\n"));
}

const first = makeProvider("one");
const second = makeProvider("two");
const progress = Array.from({ length: 24 }, (_, n) => `provider loading item ${n + 1}`);
const message = { jsonrpc: "2.0", id: 1, result: "ok" };
send(first.provider, progress.slice(0, 12));
send(first.provider, [JSON.stringify(message), ...progress.slice(12)]);
send(second.provider, ["provider loading"]);

assert.deepEqual(first.messages, [message]);
assert.equal(first.logs.length, 5, "only the first five diagnostics should be printed in the window");
assert.match(first.logs[0], /skipped unparseable stdout line.*provider loading item 1$/);
assert.match(first.logs[4], /provider loading item 5$/);
assert.equal(second.logs.length, 1, "one noisy provider must not hide diagnostics from another");
assert.match(second.logs[0], /skipped unparseable stdout line/);

// A quiet provider must get its summary even if it never writes again.
await new Promise((resolve) => setTimeout(resolve, 1150));
assert.equal(first.logs.length, 6);
assert.match(first.logs[5], /suppressed 19 further unparseable stdout lines/);
assert.equal(second.logs.length, 1, "low-volume output needs no summary");

send(first.provider, ["another loading message"]);
assert.equal(first.logs.length, 7);
assert.match(first.logs[6], /another loading message$/);

// Other diagnostics from the parser remain visible; the limit only applies
// to non-JSON lines, not a valid message whose handler fails.
first.provider.onMessage = () => { throw new Error("handler failed"); };
send(first.provider, [JSON.stringify(message)]);
assert.equal(first.logs.length, 8);
assert.match(first.logs[7], /message handling failed: handler failed$/);

console.log("federation stdout diagnostics: ok");
