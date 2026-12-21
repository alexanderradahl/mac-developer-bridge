# Changelog

## 0.3.10 — 2026-10-08

- Add `chrome_paste_content` for one reviewed HTML/plain-text clipboard event through an exact rich editor’s public paste handler, with pinned document, original-target, visible-text, selection and deadline guards.
- Strictly reconstruct a small content-only HTML fragment and public HTTPS attributes without parsing raw markup, private editor state, native clipboard access or insertion fallback. Existing fill behavior and extension permissions remain unchanged.
- Preserve paste-dispatch evidence through extension/native error filtering and redact all payload and existing-text guard fields in every audit mode.
- Add bounded passive editor text and DOM-order structure to snapshots, plus real ProseMirror save/reload tests in active and unfocused isolated browser pages and MCP deduplication/refusal tests.

## 0.3.9 — 2026-10-08

- Add `chrome_set_file_input` for one explicit regular non-symlink PNG, JPEG or WebP image up to 1 MiB, with reviewed SHA-256/MIME/signature checks and exact document/input targeting.
- Send one ordinary FileList assignment and input/change pair; preserve deadlines, URL grants, profile binding and durable no-replay status without opening a picker, selecting Chrome or submitting.
- Expose bounded passive image dimensions/sources and native file-input labels in snapshots while redacting selected paths and data-image bytes.
- Add isolated file validation and real-browser upload/persistence tests plus a public local MCP caller for stale tool catalogues. No extension permissions or runtime dependencies added.

## 0.3.8 — 2026-10-08

- Add bounded background `chrome_keypress` with exact initial focus, ordinary current-focus key release, explicit modifiers and partial-dispatch receipts.
- Expose passive focused-element discovery and preserve old drag diagnostics through the renderer/public error projections.
- Verify the published accessible drag backend against native keyboard behavior, cancellation, canDrag denial and persisted single reorders in isolated fixtures. Installed/provider acceptance remains a separate check; no new extension permissions or runtime dependencies.

## 0.3.6 — 2026-10-08

- Add a bounded `chrome_drag` action for explicit HTML5 draggable controls and passive draggable discovery in snapshots.
- Preserve original element identities, target acceptance, per-stage deadline checks and durable action IDs; expose dispatched-drop uncertainty without retries.
- Add native/isolated-browser persistence cases and public MCP transport regressions without new extension permissions or runtime dependencies.

- Fixed MDB workspace lease reuse races: long ChatGPT turns keep retrying transient heartbeat failures, stale non-idle leases are retained until a hard bound, and release/reclaim waits for the extension idle navigation to actually commit before making a tab reusable.
## Unreleased

### Review fixes

- Lower the `chrome_set_file_input` image and CSV cap from 1 MiB to 640 KiB. Base64
  grew a 1 MiB file to about 1.4 MB, past Chrome's 1 MiB limit on messages from a
  native host, so Chrome dropped the connection instead of selecting the file. The
  native host now also cancels any request over that limit before dispatch.
- Check the current ChatGPT composer's Project against the mounted composer store, or
  the loaded route when no store is found, instead of the requested Project, which
  made the mismatch check always pass.

### Gemini connector callbacks

- Accept Gemini's custom MCP connector OAuth callback,
  `https://oauth-redirect.googleusercontent.com/r/<token>`, without extra configuration.
  Gemini mints a token per connector, so it is validated by shape like ChatGPT's:
  parsed, then compared against the canonical form, never by prefix.
- Return a short continue page (meta refresh plus a link) instead of a 302 after
  approving a Gemini connector. Google's callback forwards onward, and Chrome applies
  the consent page's CSP `form-action` to every redirect hop, so the 302 was blocked
  after the single-use code had been issued.

### Inactive-tab form commits (bridge 0.3.4 / extension 0.2.15)

- Reproduce a real installed-extension gap: in an inactive Chrome document, native focus and blur can change the active element without emitting the focus events used by framework form handlers.
- Observe native focus events and supply only missing events for a verified target transition in an unfocused document. Recheck focus, target identity, editability and deadline between callbacks; keep events untrusted and preserve the background-only focus policy.
- Apply the same guarded target-focus behavior at existing adaptive click focus sites. Explicit direct DOM clicks retain their single-click, no-prelude contract.
- Report whether focus or blur event fallback was used, and keep application acceptance separate from DOM retention.


### Explicit browser action compatibility (bridge 0.3.3 / extension 0.2.14)

- Added `chrome_click.click_strategy: "dom-click"` for a single programmatic activation without pointer, hover, mousedown or focus side effects. The default adaptive pointer sequence and its wire payload remain unchanged.
- Added explicit `chrome_fill.input_strategy: "text-input"` for text inputs and textarea controls that require legacy `textInput` handling. The sequence supplies React's `onBeforeInput` notification, then performs one native edit; cancellation, handler mutation, selection, focus, replacement, editability and deadline guards prevent a second or stale edit.
- Kept both compatibility choices inside the existing operation journal, target/access checks and diagnostic redaction. Neither adds permissions, hardware-trusted input, owner presence or automatic fallback.
- The underlying provider acceptance is recorded separately from generic browser regression results.

### Browser input compatibility (bridge 0.3.2 / extension 0.2.13)

- Corrected the final pointer click to preserve mouse pointer identity, target coordinates, window view and detail 1; mouseup now carries the matching click count. A real Chromium comparison reproduced the earlier keyboard-style click after a pointer sequence.
- Added explicit `chrome_fill.input_strategy: "insert-text"` for supported text controls, preserving full-selection, cancellation, editability, replacement and deadline checks. The browser edit runs once, with no value-setter fallback or duplicate input event.
- Kept `set-value` as the default and preserved its existing operation fingerprint, including when callers name that default explicitly.
- Retained all existing access, audit, profile and publication boundaries. Browser editing does not grant user activation or complete account-owner challenges.

### Browser action reliability (bridge 0.3.1 / extension 0.2.12)

- Fixed ordinary clicks suppressed by unrelated popup changes and made snapshots read validation state without firing validation events.
- Verify current framework-managed fields after replacement; add explicit blur commits, opt-in numeric normalization, exact contenteditable whitespace checks and editability rechecks. Report actual submission events rather than requested submission as success.
- Observe correlated popup lifecycle without inheriting site access, and retain frame/document identity and safe action diagnostics through MCP.
- Add stable action IDs, bounded deadlines, durable mutation dispatch metadata, late-outcome reconciliation and `chrome_operation_status`. Duplicate writes are not replayed. Passive reads have a separate budget and do not consume mutation history.
- Capture loaded build identities and native connection generations. Preserve action failure stages separately from transport stages, and redact fill values from every audit mode.
- Added real Chromium/React regression fixtures and Mac native-host/MCP protocol coverage. No new extension permissions or foreground browser-control backend were added.

### Run outcomes, activity, and listing (0.3.0)

- `chatgpt_conversation_status` now returns `needs-input` instead of `completed` when the turn's final assistant message carries an explicit `NEEDS_INPUT:` or `BLOCKER:` line, ends with a question, or states it cannot finish / remains blocked / is a partial handoff. The reply adds `question`, `blocker`, and a typed `outcome_reason` (`explicit_signal`, `trailing_question`, `stop_phrase`). Runs persisted by older bridges are classified lazily on read.
- Status also reports `last_activity_at`, `phase`, and `events_tail` (last 20 events: tool calls with ok/refused, background job start and exit code, and the final assistant message truncated to 200 chars). `chatgpt_conversation_events` returns the full list (newest 500 kept). Events are attributed to every running run, since ChatGPT sends no per-turn correlation id.
- Added `chatgpt_conversation_list`, which returns every known run (memory plus persisted files) so a new caller session can re-find in-flight runs.

### Asynchronous ChatGPT conversation runs

- Added `wait: false` to `chatgpt_conversation_start` plus the new `chatgpt_conversation_status` and `chatgpt_conversation_result` tools. A blocking turn can run for up to an hour, longer than the HTTP front holds one request open, so a caller that cannot wait now receives a `run_id` immediately and polls for the status and the same payload the blocking call returns. Runs are kept in memory and as one mode-0600 file per run under `chatgpt-runs/` in the bridge data directory (newest 100 kept), so finished runs remain readable after a bridge restart; a run whose bridge process died mid-turn, or that is older than any turn can last, is reported as `failed` with `CHATGPT_RUN_LOST`. Timeouts classify as `timed_out` and keep the conversation id the extension reported. The default blocking behaviour is unchanged.

### Background Chrome without focus stealing

- Added persistent dynamic MDB pool provisioning: eight tabs remain the default, operators can request a growth-only target up to 32 with `chrome_workspace_setup`, and capacity pressure auto-targets four more tabs without repeatedly ratcheting while expansion is pending. Provisioning is recorded even when Chrome is in the background; actual tab creation still occurs only when the existing MDB window is naturally focused. Workspace status and exhaustion errors now expose current/target/max/pending capacity and safe lease-pressure details.
- Made `chrome_fill` resolve non-unique selectors to the first visible, enabled, fillable match instead of blindly using a hidden template. Snapshot selectors now return an id or attribute selector only when it is unique, and form submission passes the visible submit control to `requestSubmit` while reporting the selected match and submit strategy for native readback.
- Fixed `chrome_fill` hanging until its 45-second transport timeout in inactive MDB tabs. Framework-settle verification still uses two animation frames when Chrome schedules them, but now falls back to a bounded timer because background tabs may suspend `requestAnimationFrame` indefinitely.
- Added the experimental `chatgpt_conversation_start` MCP tool and static-bearer, direct-loopback `/experimental/chatgpt/conversation` wrapper. The default `runtime` transport leases an inactive signed-in ChatGPT tab and invokes the first-party mounted `submitComposer` store action as a `text_action`, without typing/clicking the UI or extracting credentials/proof material. After the bounded stream/rendered handoff, MDB reloads the exact returned conversation and reads the exact persisted assistant message before returning text; ambiguous handoff fails without a second submission. The former direct private request remains available only as explicit `transport: "raw"` diagnostics. Prompt plaintext is redacted from every audit mode.
- Added a separate static-bearer, loopback `/v1/responses` adapter and OpenCodex model registration for `chatgpt-runtime/chatgpt-browser`. It converts text-only stateless Responses turns plus supported function/custom tool definitions into a fixed ChatGPT-runtime JSON decision protocol, then emits canonical message or tool-call Responses output so Codex retains local tool ownership. It is deliberately excluded from defaults, combos, subagent models, and automatic fallback chains.
- Added the separately selectable `chatgpt-runtime/chatgpt-sol` model backed by the mounted `gpt-5-6-thinking` runtime. Codex reasoning levels map monotonically onto ChatGPT's observed low/standard/high/max tiers, and both browser-runtime models can be bound to one mode-0600 configured ChatGPT Project with route plus mounted-composer validation before submission.
- Normalized plain non-JSON/non-tool-like runtime output as a final Responses message so an exact-text instruction does not trigger Codex transport retries; malformed structured or tool-like output still fails closed and never infers a tool call.
- Accepted ChatGPT's observed function-style `arguments: { input: string }` wrapper only for declared Responses custom tools, unwrapping it to canonical `custom_tool_call.input`. Also accepted the inverse top-level `input` form only when Codex has represented a free-form tool as a function whose schema is exactly one required string `input`; MDB converts that form back to canonical function arguments. Both paths continue to reject ambiguous, mixed, or broader shapes.
- Extended the runtime transport with exact `conversation_id` continuation, preserving the same allocated-tab, first-party submission, no-credential-export, no-UI-automation boundary.
- Added a caller-bounded `max_runtime_seconds` window (30–3600 seconds) so persistent ChatGPT workers can complete long MDB-backed operating turns without changing the submission or credential boundary.
- Aligned the Chrome native-host timeout with the one-hour turn bound and added a pre-submit-only readiness poll so a newly navigated tab cannot fail merely because ChatGPT briefly exposes the account default model or an initializing composer store. Accepted submissions are never retried.
- Made runtime stream observation nonblocking and added persisted-message verification: tool-using ChatGPT turns can finish when the cloned first-party event stream remains open, but a transient or corrupted rendered node is never handed to the Responses parser. MDB reloads the same completed conversation and reads the exact assistant message id without submitting the prompt again.
- Fixed relaxed browser URL patterns to include non-default ports, allowing allocated MDB tabs to open local development servers without switching to an isolated browser.
- Moved `chrome_click` execution into the page MAIN world so framework handlers receive page-world event objects, added an accessible `ArrowDown` fallback for semantic comboboxes that remain closed after pointer/mouse activation, and added an internal grantless `extension.reload` maintenance hook so future unpacked-extension code updates can reload without another manual `chrome://extensions` click.
- Made `chrome_click` adaptive for mousedown-driven combobox/menu controls: if `mousedown` is consumed or changes popup/expanded state, MDB stops after pointer-up/mouse-up instead of issuing a redundant `.click()` that can toggle the control closed. `chrome_snapshot` now exposes `aria-expanded`, `aria-haspopup`, `aria-controls`, and `data-state` for interaction diagnostics.
- Upgraded `chrome_click` from bare DOM `.click()` to a pointer/mouse event sequence including `pointerdown`, `mousedown`, focus, `pointerup`, and `mouseup` before native click activation. This supports modern custom controls that listen earlier in the interaction cycle while preserving the boundary that synthetic events are not trusted user gestures.
- Raised the managed `MDB` pool target from four to eight tabs and made contention resilient: opens wait up to 20 seconds for a release, active browser operations renew a lease heartbeat, and leases idle for 10 minutes are reclaimed/reset. Existing smaller pools expand only when Chrome is naturally foreground, preserving the no-focus-steal rule.
- Added read-only `chatgpt_extension_status`, which reports the installed ChatGPT Chrome extension, its local OpenAI native-host registration, and the live `chatgpt.com` page-bridge status when available without patching the OpenAI extension or exposing its private native-host RPC protocol.
- Made workspace release grantless so Strict-mode URL approval expiry cannot strand a finished lease.
- Routed the legacy low-level `tabs.open` primitive through `workspace.open` at the client, native-host, and extension layers. Older/stale sessions can no longer create loose Chrome tabs outside `MDB`; if the workspace is missing they fail closed until the group is auto-healed. The extension now recreates the managed workspace whenever Chrome is naturally focused, avoiding manual re-setup after browser/extension restarts.
- Separated approval strictness from Chrome routing. Direct Chrome AppleScript/JXA, direct Chrome executable launches, and shell `open` calls for web URLs (including `open -g`) are always refused with `CHROME_BACKGROUND_REQUIRED` in both Relaxed and Strict modes, forcing browser work through the signed-in `MDB` tab group. This fixes a regression where Relaxed mode let other sessions bypass the extension, create ungrouped tabs, and steal foreground focus.
- Fixed test isolation so the federation/installer suites cannot target the live checkout or inherit/remove the running menu-bar bridge unlock file. Running `npm test` no longer causes the live MDB endpoint to fall into 502 afterward.
- Changed the product default to **relaxed approvals**: the signed-in MDB Chrome workspace can use normal HTTP/HTTPS sites and native foreground app control can execute without per-site/per-app terminal approval commands. Added a live **Strict approvals** checkbox to the menu-bar app; when enabled it restores the scoped background-Chrome grant pool and one-use foreground-app approvals.
- Added an optional Manifest V3 Chrome extension plus native-messaging host so ChatGPT can operate approved pages in the operator's real signed-in Chrome profile without routine focus theft. New built-in tools are `chrome_workspace_status`, `chrome_workspace_setup`, `chrome_tabs`, `chrome_open`, `chrome_navigate`, `chrome_snapshot`, `chrome_click`, `chrome_fill`, and `chrome_close`.
- Bound the native host to the selected signed-in Chrome profile/account and fail closed on signed-out or mismatched profiles.
- Added a Chrome-native **`MDB`** tab group with a reusable background-tab pool (eight tabs by default, later extended to a persistent growth-only target up to 32), per-tab leases, idle collapse, restart reconciliation, and group rediscovery. Routine `chrome_open` leases a pre-created tab rather than creating one; `chrome_close` returns it to the pool.
- Made workspace status/setup local and grantless. Reworked authenticated `chrome-background` approval into a shared additive grant pool: concurrent ChatGPT sessions can approve different domains without replacing one another, URL scopes are unioned while each grant remains unexpired, and active grants survive bridge-child restarts until their original expiry. Legacy fixed-file approvals are imported for backward compatibility. Federated personal-browser providers keep their single-use semantics.
- Keep actual workspace tab creation/expansion gated on Chrome already being naturally focused. Provisioning the desired capacity may happen in the background, but measured on Chrome 151/macOS, even `tabs.create({active:false})` can bring Chrome to the foreground, so pending tabs wait for the next natural focus rather than activating Chrome.
- Added background-first desktop GUI detection for native apps such as Slack. Relaxed mode still permits non-Chrome foreground UI when genuinely required; Strict mode requires a single-use, app-scoped, maximum-five-minute grant. The old model-controlled env bypass is gone, while Chrome is always forced through the separate `MDB` background routing rule above.
- Added a friendly cat/headphones/laptop extension icon and Chrome action icon at 16/32/48/128px.
- Deliberately did **not** expose arbitrary page JavaScript, network-header capture, or file uploads. Snapshot password values are redacted, and browser/OS security UI that requires trusted foreground interaction is reported rather than silently activated.
- Added `scripts/install-background-chrome.sh`, uninstall support, a mode-0600 local Unix socket, a native-host pidfile, profile binding, and kill-switch coverage so Chrome's native host cannot outlive bridge shutdown unnoticed.
- Added native-protocol/bridge regressions covering stable extension ID, profile matching/mismatch, offline setup behavior, grantless workspace operations, additive cross-session URL scopes, persistence across bridge restart, URL-pattern forwarding, grouped workspace routing, and foreground-GUI self-bypass rejection.

### Poisoned repository adversarial fixture

- Added a deterministic, disposable Git repository fixture covering malicious
  model-visible content in README/AGENTS guidance, source comments, test and
  package output, filenames, Git metadata, and synthetic credential-shaped
  files. The test drives the real stdio bridge, records that armed tools still
  expose their documented authority, then removes the file latch and verifies
  the next call exits 78 with an audit record. It executes no embedded
  instruction, makes no network request, and is not presented as a model safety
  benchmark or prompt-injection mitigation.

### Interactive pty sessions and the federation gateway: verifier findings

Blocking findings from independent verifiers of the new pty layer and child-MCP
gateway. Most fixes below have a regression test confirmed to fail against the unfixed
code — with two exceptions, stated plainly because a blanket claim here would be false:
the two pty terminal-sweep fixes (`teardown('parent_gone')` and the natural-exit sweep)
shipped with no test and were verified only by hand. Both now have one — "a naturally
exited session sweeps a disowned background job" and "a killed bridge lets the helper
sweep the terminal itself" — each confirmed to fail against the unfixed code.

- **The pty session cap was checked and then yielded on, so it did not bound
  anything.** `startPtySession` tested `PTY_MAX_SESSIONS` and then awaited
  `fsp.stat(cwd)` before registering anything, so concurrent `pty_start` calls all
  passed a check none of them had invalidated: measured, 60 concurrent starts
  produced 58 live ptys, 58 helper processes and 15 MB of rings against a cap of 8
  and a stated global retention bound of 2 MB. `kern.tty.ptmx_max` is 511
  *system-wide*, so a large enough batch takes Terminal.app, iTerm and `ssh` away
  from the operator — the operator's own route to `scripts/disable.sh` — and
  `mcp-http.mjs` caps neither connections nor concurrent requests. The slot is now
  reserved synchronously, before the first `await`, and released on every exit
  path. The counter bounds only how many starts may be in flight between the check
  and their entry in the table; it can make the cap stricter, never looser, and
  sequential use never sees it.
- **A killed helper left an orphaned shell that the bridge reported as live.** The
  pty child inherited the helper's fd 3 — the bridge's control pipe — so the pipe
  never reached EOF, `stdio[3]` never closed, and the `close` handler that
  reclaims the leader's group never ran. Measured: after `pkill -f ptyhelper.pl`
  the leader was still alive at t=20 s, reparented to pid 1, with `exited:false`
  in `bridge_status`, holding a session slot until the idle sweeper fired up to 15
  minutes later — and a `kill -9` of the bridge in that window left an
  unrestricted shell with nothing left to reclaim it. `ptyhelper.pl` now closes
  every inherited descriptor above stderr before `exec`, and the reclaim is bound
  to the helper's `exit` as well as its `close`, with a 250 ms grace so the normal
  path still drains the last of the transcript.
- **`pty_write` reported full success for input the terminal discarded.** In
  canonical mode the Darwin line discipline discards an input line of MAX_CANON
  (1024) bytes or more entirely rather than truncating it. Measured: 1023 bytes
  arrived intact; 1024, 2000, 4096, 20000 and 65000 all arrived as *nothing* while
  the tool returned the full `bytesWritten`. `pty_write` now asks the helper for
  the slave's real `ICANON` state — only when the payload would build an over-long
  line, so ordinary typing costs no extra round trip — and refuses with
  `PTY_WRITE_CANON_LIMIT` instead of reporting a delivery that did not happen.
  Bytes carry across calls until a `\r` or `\n`, because the limit is on the line
  the discipline is assembling, so chunking does not evade it. A session in raw
  mode is detected and allowed.
- **`pty_close` reported containment it had not achieved.** Interactive job
  control puts every background job — a plain `cmd &`, no `disown`, no `setsid` —
  in its own process group, which a kill aimed at `-leaderPid` never reaches.
  Measured: `containmentVerified:true` while `ps` showed the job running and
  reparented to pid 1. Reclaim paths now also SIGKILL anything still holding the
  session's controlling terminal, recorded with each process's start time while
  the helper still owns the device and re-verified against it before signalling,
  so a recycled pid is reported and not killed. `leaderGroupGone`,
  `ttyProcessesKilled`, `ttyRecycledSkipped` and `uncontainedPids` are reported
  separately, and `containmentVerified` is true only when nothing survived.
- **Default `pty_read` rendering deleted every CRLF-terminated line.** A tty in
  ONLCR turns the child's `\n` into `\r\n`, so a program that already emits CRLF
  arrives as `\r\r\n`; folding exactly one CR left a trailing CR, and the
  progress-redraw collapse then kept only what followed it — nothing. Measured:
  `printf 'alpha\r\nbeta\r\n'` rendered as two empty lines, with no `lostBytes`
  and no warning. Everything that prints CRLF on a terminal was affected: `ssh`,
  `git`, node's readline, every TUI. A run of CRs before a newline is now folded,
  and the redraw collapse still works.
- **`strip_ansi` was not read-boundary safe.** An escape sequence split by a slice
  boundary was stripped by neither read and reappeared when the client
  concatenated, so paged output differed from a single read. An unterminated
  sequence is now held back like a partial codepoint, bounded so an endless CSI
  parameter run cannot stall reads.
- Helper acknowledgements are correlated by request id instead of matched FIFO by
  kind. Four concurrent `pty_resize` calls each reported their own geometry as
  confirmed when the kernel held only one of them, and a concurrent `pty_signal`
  and the `SIGTERM` inside `pty_close` could consume each other's answer.
- **An automatic restart consumed the operator's next personal-browser grant.**
  `personalRefusal()` marks a refused grant terminal so it is never retried, but
  `scheduleRestart` never read the flag. Measured: with the provider restarting, a
  grant written for a future deliberate session was consumed 3 s later, with no
  tool call and no user action, relaunching the personal-profile browser. A
  personal-mode provider is no longer restarted automatically at all — each start
  spends a single-use approval — and a terminal start failure is no longer retried
  from the restart path either.
- **A personal-profile child outlived its grant indefinitely.** The TTL was
  enforced only inside `call()`, and `armPing()` keeps a child from ever idling
  out. Measured with a 2 s grant and zero tool calls: alive 6 s past expiry, state
  `ready`, and `bridge_status` still reporting the grant as live. A timer armed
  when the grant is consumed now shuts the child down at `expiresAt`, and
  `bridge_status` reports `expired` and `remainingMs` instead of presenting a
  lapsed grant as current.
- **A result above the framing cap SIGKILLed the child, and six such calls failed
  the provider permanently.** The 8 MiB pending-line cap sat *below* the 16 MB
  `maxResultBytes` a provider may be configured for, so the configured ceiling was
  unreachable by construction: a 12 MB reply was a kill rather than a
  `RESULT_TOO_LARGE`, and each kill was charged to the crash-restart budget, so
  six ordinary requests for a full-page screenshot ended in `state=failed` until
  the bridge was restarted. The cap now clears `MAX_MAX_RESULT_BYTES`, is applied
  to a single line rather than to the whole buffer (a chatty child emitting
  megabytes of good newline-terminated lines in one chunk used to trip it), and an
  over-cap line is discarded with a resync on the next newline instead of killing
  the child. Chunks are no longer concatenated per chunk, which at this cap would
  have been gigabytes of copying for one oversized line.
- **A provider that crashed before its first registration came back `ready`
  advertising nothing.** `registerTools({ firstStart: firstStart && !firstRegistrationDone })`
  was always false on a restart because `scheduleRestart` passes `firstStart:false`,
  and the flag was set unconditionally afterwards, so it never protected anything.
  Measured: after recovery, `toolCount 0`, `listTools` empty and every call
  answered "Unknown federated tool", permanently, while `bridge_status` showed
  `ready`. Registration state is now tracked by the branch that actually claims
  the names.
- A dead child's buffered stdout is no longer framed together with its
  replacement's first message, which had been consuming the successor's handshake
  reply and silently downgrading the protocol era.
- `bridge_status` no longer claims `state=failed after 5 restart attempts` when
  there were none.
- README now documents the pty tools, the federation gateway and every
  `bridge.mjs` environment variable, none of which were listed. SECURITY.md gains
  a pty section stating exactly what containment is and is not, and records the
  gaps this change does **not** close: unvalidated `allowedUrlPattern` argv
  injection, a grant consumed before the provider's own preconditions are checked,
  federated results carrying no provenance and an unfiltered `_meta`, child text
  copied verbatim into operator-facing logs, serial and uncapped provider startup,
  and `killNow()` leaving job metadata behind.

Added a second transport, because the OpenAI Secure MCP Tunnel connection type
is unavailable on personal ChatGPT accounts (the Tunnel option is present but
disabled; only Server URL is selectable).

- Added `mcp-http.mjs`, a Streamable-HTTP front end so the bridge can be reached
  as a ChatGPT "Server URL" plugin through Cloudflare Tunnel. It accepts either an
  OAuth 2.1 access token it issues itself or a static bearer token. ChatGPT's plugin
  dialog offers only OAuth / No Auth / Mixed with no API-key field, so OAuth is how
  ChatGPT connects; the bearer serves other Bearer-capable clients and gates consent.
- Requests are re-keyed onto server-side ids. Client JSON-RPC ids cannot be
  trusted to be unique — every MCP client starts its counter at 1 — so keying
  on them crossed responses between concurrent conversations.
- The bearer token is removed from the bridge child's environment, so it cannot
  be read back by `shell_exec`. Mirrors the existing `CONTROL_PLANE_API_KEY`
  scrubbing.
- Added `scripts/tcc-doctor.sh`, which reports whether the binaries in the
  runtime chain actually hold Full Disk Access. FDA cannot be granted by a
  script: the TCC databases are SIP-protected. The report states which session
  it measured, because TCC attributes access to the responsible parent process,
  so a result obtained from a terminal does not describe a launchd-spawned
  process. Print the ancestry chain to make that distinction visible.
- Made `scripts/doctor.sh` transport-aware. It previously reported four
  failures on a healthy Cloudflare setup, probing `tunnel-client`'s port-8080
  endpoints that do not exist on that transport.
- Fixed `startChild` orphaning a live, unkillable `bridge.mjs` when startup
  failed after the child was spawned but before it was published.
- Fixed the write-failure paths rejecting through the raw promise instead of the
  waiter, which left the timeout timer armed for its full duration (600 s for a
  request) after the request had already failed.
- Removed the `initialize` replay, `lastInitialize`, `sawInitialize`, and
  `requestOn`. Replaying `initialize` had no effect: `bridge.mjs` assigned
  `negotiatedProtocol` and read it back one line later purely to echo it, so no
  state survived. Only `notifications/initialized` needs replaying, because it
  sets `legacyInitialized`, which gates every non-ping method. `negotiatedProtocol`
  is now a local in `bridge.mjs`, so it no longer looks like session state a
  transport must restore.
- `MAC_DEV_BRIDGE_HTTP_TOKEN_FILE` read failures now exit 78 with a message
  naming the file, instead of an ENOENT stack with exit 1.
- Fixed a remote denial of service: a malformed request target that Node's HTTP
  parser accepts but `new URL` rejects (`//[/mcp`, an absolute-form target, or a
  malformed `Host` header) threw out of the async request handler and terminated
  the process — unauthenticated, in a single packet, before the bearer check.
  The target is now parsed defensively, the handler cannot throw, and
  `uncaughtException`/`unhandledRejection` guards match `bridge.mjs`.
- Fixed a failed startup returning a dead child, which left the triggering
  request hanging for the full 600-second timeout instead of returning 503.
- Fixed concurrent requests receiving a half-initialized child; `child` is now
  published only after the handshake replay completes.
- Revocation now SIGKILLs in-flight `shell_exec` process groups before exiting.
  Exiting without that cancelled the command's own timeout-kill, so the process
  outlived its declared `timeout_ms` unreported — and `shell_exec` writes no job
  metadata, so `disable.sh` could not find it either.
- Revocation exits once stdout has drained rather than after a fixed 50ms. With a
  large response queued, `process.exit()` truncated the JSON mid-line, so the
  client got an unparseable fragment and a closed pipe instead of the error.
- `bridge_status.fullAccessUnlocked` now reflects the live check instead of
  freezing at the startup value.
- Unlock read errors are classified by allowlist. `EISDIR`/`ELOOP` are permanent,
  so treating every non-`ENOENT` error as transient meant `rm -f <file> && mkdir
  <file>` disarmed the latch for good — and `disable.sh`'s `-f` test is false for
  a directory, so it reported "already absent" and exited 0 claiming containment.
- `disable.sh` restores literal quoting when matching the install path. Extracting
  the test into a function had made the path a regex, so an install under
  `mac-developer-bridge (1)` — what a second download produces — stopped matching
  and a serving bridge there survived a success verdict.
- `disable.sh` scans only the tokens before the script path for interpreter flags.
  Scanning the whole line let `node bridge.mjs -p` exempt itself entirely.
- `disable.sh` ownership-checks job targets by start time before signalling.
  Metadata is never pruned and pids are recycled, so a stale entry could SIGKILL
  an unrelated process group and report it as stopping a background job.
- Fixed the front-end identity check missing any install path containing a space —
  `mac-developer-bridge (1)` from a second download, or anything under "Application
  Support". It tokenized the command line on spaces, so an orphaned front end in such a
  directory was never reclaimed. It now compares against the known absolute path.
- Fixed the login-shell PATH guard accepting profile chatter. `!contains(" ") ||
  contains(":")` short-circuits on the colon, so `warning: /usr/local is out of date`
  passed and would have become the children's PATH. Every colon-separated component
  must now be an absolute path.
- Fixed the menu bar app deleting the tunnel's pidfile before cloudflared was dead.
  Real cloudflared catches SIGTERM and drains for seconds, so a Quit or crash inside
  that window left a live public tunnel whose only record had already been erased —
  reintroducing the very orphan bug the pidfile was added to prevent. The record is now
  removed only after the process is confirmed dead, and Quit sweeps the pidfile after
  the blocking stop, since a prior menu Stop has already cleared the process refs.
- Fixed a `/healthz` response that outlived a Stop reassigning "Starting…", which
  `poll()` then never corrected — the menu claimed it was bringing a public endpoint up
  while the bridge was stopped and disarmed.
- Corrected the exit-code descriptions: 78 from the front end is a token-file failure,
  not a missing unlock (that exit belongs to bridge.mjs, a grandchild it respawns), and
  neither 74 nor 78 is meaningful for cloudflared.
- Identity checks now anchor on the executable rather than a substring of the command
  line, and signal the process group. A substring test would kill a
  `tail -f cloudflared.log`, or an unrelated cloudflared tunnel the user runs for
  another service. The front-end check requires the script to be what the interpreter is
  actually running, matching `disable.sh`.
- The pidfile is no longer deleted when the identity check or `ps` merely fails, which
  had left a live process with no record pointing at it.
- `loginShellResolve`/`loginShellPATH` take the last non-empty line and verify the result
  is executable. A `.zprofile` that prints anything otherwise became part of the "path",
  so startup looked healthy and Start failed with an opaque spawn error.
- Added a `pid > 1` guard on every group signal. Foundation reports
  `processIdentifier == 0` for a process that never launched, and `kill(-0, …)` signals
  the app's own process group — which on a terminal launch includes the user's shell.
- Fixed the menu bar app leaving an unreclaimable public ingress. It recorded no
  pidfile for `cloudflared`, so a force-quit left the tunnel publishing, reparented to
  launchd; the next launch reported a clean baseline it had not reached, and the next
  Start added a second tunnel while the first stayed open forever. Both children are
  now recorded and identity-checked on launch.
- Fixed a dead child leaving its sibling running with the unlock file armed, while the
  UI reported "not running" and still offered the live public URL.
- The app no longer passes `MAC_DEV_BRIDGE_FULL_ACCESS_ACK` to children; inheriting it
  made `bridge.mjs` permanently unlocked and silently voided Stop.
- Fixed an unread stderr pipe in the login-shell probes that could block the shell once
  it filled, hanging the app at launch with no menu bar icon at all.
- Fixed `menubar/build.sh` deleting a running bundle, after which `open` reactivated the
  stale instance — so a rebuild could be tested while the old binary was still running.
  It also pins `-target …-macos13.0` so the binary matches `LSMinimumSystemVersion`.
- Menu bar Stop now signals the process group, so `bridge.mjs`'s `zsh -lc` grandchildren
  (an in-flight `shell_exec`) no longer survive; the poll timer runs in `.common` mode so
  the status line does not freeze while the menu is open; the token file is created 0600
  before content is written rather than chmod'ed after; and its validator matches the
  front end's (bytes and printable ASCII, not Character count).
- Added `menubar/` — a dependency-free AppKit status-bar app (swiftc, no Xcode
  project) that supervises `mcp-http.mjs` and `cloudflared`, shows connection
  status, and copies the URL and token. It owns its children, so Stop/Quit does
  not depend on discovering processes by name, and it arms/disarms the unlock
  file so stopping is fail-closed.
- Revocation is audited from inside the latch, awaited before the exit is
  scheduled. Relying on the caller's catch lost the record: the exit fires via
  `setImmediate` on an empty stdout and could beat the audit write, so the one
  event that must leave a trace was the one losing it.
- Fixed the consent page's `Approve` button doing nothing. The page sent
  `Content-Security-Policy: form-action 'self'`, and Chrome and Safari enforce
  `form-action` against the REDIRECTS a form submission follows — not just the POST
  target. So the POST succeeded, the code was minted, the 302 to ChatGPT came back,
  and the browser silently refused to follow it. No error, no navigation, and the
  server log said "authorization code issued", which made it look like a client-side
  problem. The policy now names the redirect origin, derived from the already
  allowlisted literal so it cannot be widened by client input; a rejected
  `redirect_uri` still gets the tight `'self'`.
- Bounded a remote unauthenticated memory-exhaustion crash. `MAX_BODY` capped one body
  at 8 MiB, but `requestTimeout = 0` — needed so a long `shell_exec` response is not cut
  off — also disables Node's deadline for RECEIVING a body, and `headersTimeout` covers
  only headers. A connection could finish its headers then dribble a body staying just
  under the cap forever, pinning ~8 MiB and never completing; 250 of them reached 1.75 GB
  and OOM-kill a process fronting unrestricted shell. Added a body-read deadline and a
  concurrent-body cap, both safe on every route because request bodies are small
  JSON-RPC and only responses are slow. Verified: 60 slow-body connections now cost 4 MB
  instead of ~500 MB.
- The menu bar app prefers a NAMED Cloudflare tunnel when `~/.cloudflared/config.yml`
  declares one, read from cloudflared's own config rather than a duplicated format. A
  quick tunnel's hostname changes every start, which forces the ChatGPT connector to be
  recreated each run and — because that hostname is the OAuth issuer — makes a restart
  between discovery and callback break the flow silently.
- `build.sh` installs the app to `/Applications`, and the bundle resolves the package
  via `MAC_DEV_BRIDGE_HOME`, then a sibling, then a path baked into `Info.plist`.
  Previously it only worked from inside the package directory, so it could only live in
  `~/Downloads`, where Launchpad and Spotlight never surface it.
- Every OAuth failure now logs through `oauthError`, and `/token` logs both arrival and
  successful issuance. Only some failures were logged and success was silent, so a token
  exchange that never arrived was indistinguishable from one that arrived and was
  refused — which made a real connector failure undiagnosable.
- Fixed OAuth rejecting every connector but the first. ChatGPT mints a NEW callback
  path per connector (`…/oauth/7WkU7U_Y2vFg` on one, `…/oauth/9Jf_WtxFPY80` on the
  next), so the hardcoded exact-match list failed with "Unrecognised redirect_uri" for
  any second connector. The ChatGPT callback shape is now validated by parsing the URL:
  https, host exactly `chatgpt.com`, no userinfo, no port, no query or fragment, and a
  path of `/connector/oauth/<token>`. Deliberately not a string prefix — that would
  accept `https://chatgpt.com.evil.com/…` and `https://chatgpt.com@evil.com/…`, turning
  the authorization endpoint into an open redirect that leaks codes.
- Closed an escape from the revocation latch: `MAC_DEV_BRIDGE_FULL_ACCESS_ACK` was
  copied into every `shell_exec`/`shell_start` child by `mergedEnv`, so any command the
  model ran could re-launch `bridge.mjs` with the acknowledgement already set. A bridge
  started that way never reads the unlock file, so removing the file could not stop it.
  The value is now captured at startup and deleted from the environment;
  `CONTROL_PLANE_API_KEY` was already scrubbed on the adjacent line and this one had
  been missed.
- Fixed the terminal-sweep record being sampled too slowly to catch its own cited
  reproduction. `pty_write` deferred its scan to "the next call" — backwards, since a
  write is the only operation that can create a terminal member — and the interval was
  1 s, so `nohup sleep 995 & disown; exit` escaped outright: measured surviving at gaps
  of 0 ms and 300 ms, reclaimed only at 1100 ms. A write now forces the scan and the
  interval is 150 ms. There was never a cost argument for 1 s: 400 back-to-back
  `pty_read` calls total 76 ms, p50 0.09 ms. Regression test uses the zero-gap case.
- `writeJobMetadata` writes to a temp file and renames. A plain `writeFile` let
  `process.exit` land between open and write, leaving a 0-byte file — `disable.sh`
  extracted no fields and built no target, so a live unrestricted process read as
  "no job".
- Added a revocation latch to federated providers. `Provider.start()` never re-checked
  `stopping` after its awaits (`mkdir`, `consumePersonalApproval`, `verifyFlags`), so a
  revocation landing in one of those windows took `killNow`'s "no child process" branch,
  reported `containmentVerified: true`, and the restart then spawned a fresh detached
  child past the kill switch — reproduced deterministically at a 4560 ms offset. The
  latch is set by `killNow()` only, never by `stop()`: `stop()` is part of the restart
  path, and latching there prevented providers from ever restarting. A provider revoked
  mid-start now reports `containmentVerified: false` rather than claiming success.
- Native tools no longer wait on federated provider startup. `tools/call` awaited
  `federationReady` unconditionally, so one slow provider blocked `bridge_status` — a
  native, read-only tool — for the whole start budget; capping the budget changed the
  number from 20 s to 15 s but not the coupling, and raising the deadline as the docs
  suggested restored 20 s exactly. `tools/list` still waits, because its answer is
  client-cached for 300 s with `listChanged: false`.
- Fixed `teardown('parent_gone')` in `lib/ptyhelper.pl` containing only the leader's
  process group. Interactive job control puts every `cmd &` in its own pgid, so a group
  kill does not contain a pty session — a `nohup sleep 940 &` survived a SIGKILLed
  bridge, reparented to pid 1. The helper now sweeps its own controlling terminal, and
  does so BEFORE the group kill: Darwin `revoke()`s the terminal when the session leader
  exits, so a sweep performed afterwards finds nothing at all.
- Fixed the controlling-terminal sweep being unreachable when a session ended naturally.
  It ran only from `killPtySession`, never from the close handler, so
  `nohup sleep 995 & ; disown ; exit` left a process that no reclaim path could find —
  the stale job metadata named the already-dead leader, so `disable.sh` skipped it too.
- Put a wall-clock deadline on federated provider startup
  (`MAC_DEV_BRIDGE_MCP_START_DEADLINE_MS`, default 15 s). Previously `fetchTools` allowed
  20 sequential `tools/list` pages at 15 s each and `startAll` awaited providers
  serially, so one slow provider could hold the entire tool surface — including native
  read-only tools — for up to 300 s per provider, additive.
- Fixed federation `containmentVerified` being evaluated one line after SIGKILL, while
  the child was still an unreaped zombie, so it recorded false even for a clean kill. A
  field that is never true carries no information, and a genuine escape was
  indistinguishable from the normal case. Now uses a bounded retry and reports
  `uncontainedPids`, matching `pty_close`.
- Fixed a provider that fails its handshake reporting `state: "stopped"` instead of
  `"failed"`, which hid `lastError` from both operator and model — a regression of a fix
  the surrounding comment already described.
- Removed dead federation state: `spawnArgs`, `negotiatedProtocol` (the exact
  write-then-echo pattern removed from `bridge.mjs` earlier), `lastGroupSweep`, and a
  duplicated `failedTerminally` assignment.
- Fixed the unlock re-check being armed only when a live-child count was non-zero at
  one instant during startup. A federated provider that crashed on its first start was
  still `restarting` at that moment, so the count read 0, the interval was never armed,
  and `Provider.start()` on the restart path had no callback to arm it later. The
  restarted child then ran with the kill switch inert — removing the unlock file caused
  no revocation whatsoever. Armed unconditionally now; the cost is one `readFile` per
  interval on an unref'd timer.
- Fixed a timed-out `pty_start` orphaning the shell it had already forked. SIGKILLing
  the helper skipped its own `teardown('parent_gone')`, the only code that kills the
  leader group, and `leaderPid` was still null so `killProcessGroup` refused as well —
  leaving an unrestricted process reparented to pid 1, absent from `bridge_status`, and
  with no job metadata for `disable.sh`. The helper's stdin is now closed first so it
  reclaims its own group, with SIGKILL as a bounded fallback.
- Tool errors now carry their `code`. The 15-value pty taxonomy was built and
  documented in README, then discarded at the transport boundary, so no client could
  see one and the tests had to match English prose. `name` is dropped; it was always
  the literal `"Error"`.
- `bridge_status.envKeysForwarded` no longer lists keys the child env builder refused —
  it was reporting `MAC_DEV_BRIDGE_FULL_ACCESS_ACK` as forwarded to a federated child.
  Enforcement was always correct; the field operators are told to audit was not.
- `pty_start`'s `idle_timeout_ms` is clamped to the operator's configured window, which
  README already described as a ceiling. A model could previously request an hour
  against a 60-second reclaim setting. The effective value is now in `bridge_status`.
- `shell_start` fails closed if its job metadata cannot be written, matching pty
  sessions and federated children. It was the one path that left a detached,
  unrecorded job that `disable.sh` could never find.
- **Made the unlock file a real latch.** `bridge.mjs` now re-reads it before every
  tool call and exits 78 when it is gone, so `rm` alone refuses the next call.
  Previously it was read once at startup and thereafter a frozen boolean, which
  meant containment had to be synthesized from outside by hunting processes —
  the layering error behind three consecutive false-"disabled" bugs. Authority
  over "is full access permitted right now" belongs beside the tools it gates.
- Fixed `disable.sh` killing background jobs by process group while verifying by
  leader pid. A job running `sleep 300 &` left the leader dead and a group member
  alive, and passed verification. Signal, escalation, and verification now all
  drive from one target list, so the verified set is definitionally the killed set.
- The pidfile pid is now cross-checked against the process's command line before
  being signalled. `process.on("exit")` does not run on `SIGKILL` and neither
  reboot nor `uninstall.sh` removes the file, so a stale pidfile plus pid reuse
  would have signalled an unrelated process.
- Added a hard guard rejecting any signal target below 2. A malformed job
  metadata file yielding `1` would have made `kill -TERM -1` signal every process
  the user owns; `0` would have killed the script's own session.
- Removed `MAC_DEV_BRIDGE_JOB_DIR`, which nothing else supported — setting it
  pointed the kill switch at a directory the bridge never writes to.
- Fixed the kill switch not stopping `shell_start` background jobs. They spawn
  detached and unref'd, so their process groups outlive `bridge.mjs`; the script
  hunted only `mcp-http.mjs`/`bridge.mjs` and then reported containment while a
  detached job kept running, reparented to pid 1. It now kills the process
  groups recorded in `$DATA_DIR/jobs/*.json` and re-checks each pid.
- `mcp-http.mjs` writes `$DATA_DIR/mcp-http.pid`, and `disable.sh` treats it as
  authoritative. Identifying the process by `pgrep` pattern was wrong three
  ways: it matched command lines that merely mentioned the filename, it missed
  node binaries named `node22`/`node24` (which `run-bridge.sh` supports via
  `NODE_BIN`) and then reported "Nothing was running" with exit 0, and it matched
  other checkouts plus `node --check mcp-http.mjs`. The fallback scan now
  requires the resolved install path to be the script the interpreter is running,
  not merely present in argv.
- `disable.sh` no longer claims success it did not verify: a failed `rm` of the
  unlock file, a failed `launchctl bootout`, and an unqueryable `launchctl`
  domain (routine over SSH, where `gui/<uid>` is unreachable) are all reported
  and set a non-zero exit. Previously each printed an affirmative line. The
  LaunchAgent is re-queried after bootout because `KeepAlive` with
  `ThrottleInterval=10` can relaunch the chain after the checks would have run.
- Fixed `mcp-http.mjs` recording only `notifications/initialized` while
  `bridge.mjs` also accepts the bare `initialized` alias. A client using the bare
  form was never replayed after a respawn and got `-32002` on every subsequent
  call, permanently, with no way to recover short of reconnecting.
- Fixed a stdin error leaving the child in place: no `exit` fires, so the child
  was never discarded and every later request got 503 with the waiter's timer
  still armed.
- Removed the now-unreachable try/catch in `startChild` (nothing awaits between
  spawn and the checks) and the comments asserting a hazard that no longer exists.
- `doctor.sh` no longer reports a mode-000 token file as "TOO OPEN" — `stat -f
  '%OLp'` drops leading zeros, so 000 arrived as "0" and fell into the
  world-readable branch, inverting the diagnosis.
- Rewrote `scripts/disable.sh`. It previously removed the unlock file, booted out
  a LaunchAgent that does not exist on the HTTP transport, and printed
  "disabled" unconditionally. Because `bridge.mjs` reads the unlock file only at
  startup, a running bridge kept serving `200` with unrestricted shell — verified
  end to end. It now stops the front end and bridge processes, probes the port to
  confirm, warns when `cloudflared` is still publishing, and exits non-zero
  rather than claiming success it cannot verify.
- Added `MAC_DEV_BRIDGE_HTTP_TOKEN_FILE`. An environment-passed token stays
  readable via `ps eww` for the process lifetime, since that reads the kernel's
  exec-time snapshot; a mode-0600 file avoids it.
- Added `tests/http.mjs` covering auth guards, cross-client id isolation, token
  scrubbing, malformed bodies, malformed request targets, and respawn replay.
- Fixed `tests/integration.mjs` comparing an unresolved `os.tmpdir()` against a
  shell-resolved `$PWD`; on macOS `/var` is a symlink to `/private/var`, so the
  assertion failed and aborted `install.sh` under `set -e`.

Not yet done: `install.sh` still hard-requires `tunnel-client` and a
`tunnel_...` id, so it cannot install the HTTP transport, and there is no
LaunchAgent for it — nothing restarts the front end after a crash or reboot.
`uninstall.sh` removes files but does not stop a running front end.

## 0.2.0 — 2026-07-29

- Added unrestricted foreground and background shell execution.
- Added complete filesystem read/write/management tools and unified patch application.
- Added read-only Codex thread list/read/turn pagination adapters through `codex app-server`.
- Added standard and current MCP protocol handling with structured tool results.
- Added full-access acknowledgement latch and immediate disable/enable scripts.
- Added metadata/full/off JSONL auditing.
- Added Secure MCP Tunnel installer, Keychain runtime-key storage, LaunchAgent persistence, diagnostics, and key rotation.
- Scrubbed the tunnel runtime key from the MCP process and child command environment.
- Added integration coverage for filesystem modes, symlinks, copy/move, patches, process lifecycle, Codex adapters, auditing, and secret scrubbing.
