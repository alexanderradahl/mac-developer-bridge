# Rendering-dependent controls in background tabs

`chrome_reload_for_background_rendering` is an explicit compatibility operation for a saved, inactive, extension-owned MDB tab. It preserves URL/document guards, profile binding, strict grants, mutation receipts, and the background-only focus policy. It does not restart Chrome, inspect cookies, call site-private endpoints, or supply trusted input.

Use `mode: "observe"` first when the reason for a blank control is unknown. The ten-second startup probe counts native requestAnimationFrame requests/deliveries/cancellations and native IntersectionObserver/ResizeObserver activity. `chrome_background_rendering_status` returns only bounded bridge-owned counts. It does not return callback source, application stores, inline scripts, tokens, or network headers.

An explicit `mode: "timer-fallback"` permits a limited initialization workaround: a still-pending animation-frame callback may run once from an 80 ms timer while the document is hidden. Its timestamp is `performance.now()`. This is a timer-delivered callback, not a native rendered frame; the diagnostics keep those counts separate. Native delivery wins the race. Cancellation suppresses both deliveries. No more than 256 callbacks are supplemented, and the operation lasts at most ten seconds. It stops on page exit or transition to visible, removes timers, and restores the original APIs without overwriting an intervening replacement. Native pending callbacks remain cancelable by their original IDs.

The same explicit fallback may supply up to 256 initial IntersectionObserver entries for ordinary viewport-root observers, using the real DOM rectangles, root margins and rectangular overflow clipping. It does not claim offscreen targets intersect. The body's overflow propagation to the viewport is accounted for when HTML overflow is visible, so a zero-height body box does not incorrectly clip an otherwise in-viewport continuation. Custom roots, visibility tracking, unsupported scroll margins, transformed ancestors and nonrectangular clipping are left native. Initial native delivery wins, unobserve/disconnect cancel pending supplements, and an identical subsequent initial native entry is deduplicated. Changed native geometry still delivers. Small bounded diagnostic samples contain DOM tag/ID and geometry only, not callback source or framework state.

The fallback does not make the page visible, trigger a privileged user gesture, bypass a permission prompt, or guarantee a site works. It must never be used to infer publication or replay an uncertain action. A site that intentionally refuses background operations or needs actual rendering may still require a manual step.

## Workflow

1. Acquire a fresh MDB workspace tab. Do not reuse another session's lease.
2. Read a fresh snapshot. Verify the intended account, URL, document ID, and that the page contains no unsaved work.
3. Invoke the reload with exact `expected_url`, `expected_document_id`, `reload_saved_page: true`, an explicit mode, and a unique stable `operation_id`.
4. Inspect a new snapshot and diagnostic counters. Successful dispatch is not working controls.
5. Use the ordinary observed UI controls for any separately authorized action, and read back its actual result. Never send duplicate comments to test the fix.
6. Inspect the final status to verify restoration. Record partial coverage where appropriate.

The existing `chrome_reload_for_background_layout` behavior is unchanged. Its body ResizeObserver workaround is separate and is not silently applied by this rendering tool.

## Tests

- `npm run test:browser-rendering`: deterministic startup, native-first delivery, cancellation, expiry, caps, observer forwarding, and routing guards.
- `node tests/chrome-render-installed-smoke.mjs`: an owned loopback-only fixture for installed-extension acceptance. It has no accounts, external requests, or publishing controls. Stop its process after the test.
- `npm test`: existing bridge regressions.

## Installed acceptance: November 15, 2026

The owned loopback fixture reproduced a hidden page stuck before its first native animation frame. Observe mode left it unchanged. Timer fallback initialized it while the tab remained hidden, preserved a canceled callback, and made the ordinary local button work. The bootstrap restored itself after its bounded window.

On the real signed-in YouTube Community page, the probe observed queued animation frames and intersection observations with no native deliveries. The frame-only candidate did not restore comments. The final frame-plus-measured-intersection candidate rendered the four original comments and actual Reply controls in the still-hidden MDB tab. Four previously approved replies were then submitted through the normal UI; all four were independently verified publicly. The fifth reply on the other Community post was completed after the owner naturally selected the tab. All five were reopened and verified with their exact author, body, parent and final reply IDs. No API write retry, visibility spoof, permission change or duplicate post was used.

The installed release identity is `browser-render-bootstrap-20261115.5`. The extension was reloaded through its guarded maintenance action; Chrome and the shared bridge server were not restarted. Existing source changes remain preserved. Full `npm run check` and `npm test` passed, including 27 bootstrap checks and 10 routing checks. The existing real-browser popup diagnostics also passed.

This establishes the observed Community-reply workflow, not universal compatibility with every website. The explicit repair is not silently applied on every snapshot or arbitrary editor. Future blank-page checks should use the guarded workflow above. A connector whose cached schema predates these tools can discover them through the installed normal public MCP client `scripts/mcp-call-stdio.mjs` without accessing private sockets or credentials.

The separate Unicode-to-inline-emoji conversion in YouTube can make a fill verification return `CHROME_FILL_NOT_STICKY` even when the intended heart is present as an emoji image. Never blindly refill or resubmit. Read the exact composer text and rendered emoji alt/source, or stop for review if equivalence cannot be established. This repair does not relax generic fill verification.

Specification reference for body overflow propagation: https://www.w3.org/TR/css-overflow/#overflow-propagation
