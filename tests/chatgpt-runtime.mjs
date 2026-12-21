import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const workerSource = await fs.readFile(path.join(root, "chrome-extension", "service-worker.js"), "utf8");
const match = workerSource.match(/async function pageChatgptRuntimeConversationStart\(input\) \{([\s\S]*?)\n\}\n\nasync function pageChatgptConversationStart/);
assert.ok(match, "pageChatgptRuntimeConversationStart must remain a standalone executable function");
const functionSource = `(async function pageChatgptRuntimeConversationStart(input) {${match[1]}\n})`;
assert.match(functionSource, /observedResponseSettled/);
assert.doesNotMatch(functionSource, /Promise\.race\(\[observedResponse/);

const persistedMatch = workerSource.match(/async function pageChatgptPersistedAssistantRead\(input\) \{([\s\S]*?)\n\}\n\nasync function pageChatgptRuntimeConversationStart/);
assert.ok(persistedMatch, "runtime completion must verify the persisted conversation message");
const persistedFunctionSource = `(async function pageChatgptPersistedAssistantRead(input) {${persistedMatch[1]}\n})`;

function runtimePage({
  assistantText = "runtime response",
  accepted = true,
  createConversation = true,
  exposeComposer = true,
  composerFiberOnParent = false,
  composerSelector = "#prompt-textarea",
  existingConversationId = null,
  loadedConversationId = existingConversationId,
  modelId = "gpt-5-6-pro",
  thinkingEffort = "standard",
  includeThinkingEffortQuery = true,
  projectId = null,
  mountedProjectId = projectId,
  completionNeverSettles = false,
  modernModelShape = false,
  primaryComposerFlag = true,
  duplicateModernWrapper = false,
  conflictingModernWrapper = false,
  wrappedModernCallback = false,
  clonedModernSelection = false,
  blockedModernWrapper = false,
  differentModernSelection = false,
  exposeRuntimeStore = true,
} = {}) {
  let clock = 1_000;
  let submitted = null;
  const assistantNodes = existingConversationId ? [{
    innerText: "prior response",
    textContent: "prior response",
    closest: () => ({ getAttribute: () => "prior-assistant-message" }),
  }] : [];
  const effortQuery = includeThinkingEffortQuery ? `?thinking_effort=${thinkingEffort}` : "";
  const location = loadedConversationId
    ? {
        origin: "https://chatgpt.com",
        pathname: projectId ? `/g/${projectId}-coding-sessions/c/${loadedConversationId}` : `/c/${loadedConversationId}`,
        href: projectId
          ? `https://chatgpt.com/g/${projectId}-coding-sessions/c/${loadedConversationId}${effortQuery}`
          : `https://chatgpt.com/c/${loadedConversationId}${effortQuery}`,
      }
    : projectId
      ? {
          origin: "https://chatgpt.com",
          pathname: `/g/${projectId}/project`,
          href: `https://chatgpt.com/g/${projectId}/project${effortQuery}`,
        }
      : { origin: "https://chatgpt.com", pathname: "/", href: `https://chatgpt.com/${effortQuery}` };
  const secret = "must-not-escape-runtime-store";
  const sharedProps = {
    isComposerSubmissionReady: true,
    isDisabled: false,
    conversation: { id: "client-thread" },
    composerController: {},
    isNewThread: existingConversationId === null,
    conversationMode: mountedProjectId
      ? { kind: "gizmo_interaction", gizmo_id: mountedProjectId }
      : { kind: "primary_assistant" },
    availableSystemHints: [],
    accessToken: secret,
    submitComposer(event, intent) {
      submitted = { event, intent };
      if (!accepted) return { accepted: false, completion: Promise.resolve(false) };
      if (createConversation) {
        if (!existingConversationId) {
          location.pathname = projectId
            ? `/g/${projectId}-coding-sessions/c/runtime-conversation`
            : "/c/runtime-conversation";
          location.href = `https://chatgpt.com${location.pathname}?thinking_effort=${thinkingEffort}`;
        }
        if (assistantText) {
          assistantNodes.push({
            innerText: assistantText,
            textContent: assistantText,
            closest: () => ({ getAttribute: () => "runtime-assistant-message" }),
          });
        }
      }
      return {
        accepted: true,
        completion: completionNeverSettles ? new Promise(() => {}) : Promise.resolve(true),
      };
    },
  };
  const runtimeStore = { getSharedProps: () => sharedProps };
  const storeFiber = {
    child: null,
    sibling: null,
    return: null,
    elementType: function RuntimeStoreOwner() {},
    memoizedProps: {},
    memoizedState: exposeRuntimeStore ? { memoizedState: runtimeStore, baseState: null, next: null } : null,
  };
  const onCreateNewCompletion = function (e) {
    return typeof e.content === "string" ? e.content.length : undefined;
  };
  const modelFiber = {
    child: storeFiber,
    sibling: null,
    return: null,
    elementType: function ComposerModelContext() {},
    memoizedProps: {
      onCreateNewCompletion,
      currentModelId: modelId,
      currentModelConfig: {},
      conversation: sharedProps.conversation,
      isNewThread: existingConversationId === null,
      disabled: false,
      submitPending: false,
      isCompletionInProgress: false,
    },
    memoizedState: null,
  };
  storeFiber.return = modelFiber;
  const rootFiber = {
    child: modelFiber,
    sibling: null,
    return: null,
    elementType: function Root() {},
    memoizedProps: {},
    memoizedState: null,
  };
  modelFiber.return = rootFiber;
  if (modernModelShape) {
    modelFiber.memoizedProps = {
      ...(primaryComposerFlag === null ? {} : {isPrimaryComposer: primaryComposerFlag}),
      selectedModel: {slug:modelId}, composerController: {}, onSubmit() {},
      isSubmitting:false, isStreaming:false,
    };
    if (duplicateModernWrapper || conflictingModernWrapper || wrappedModernCallback || clonedModernSelection || blockedModernWrapper || differentModernSelection) {
      rootFiber.memoizedProps = {...modelFiber.memoizedProps};
      if(conflictingModernWrapper) rootFiber.memoizedProps.composerController = {};
      if(wrappedModernCallback) rootFiber.memoizedProps.onSubmit = function WrappedOnSubmit() {};
      if(clonedModernSelection) rootFiber.memoizedProps.selectedModel = {...modelFiber.memoizedProps.selectedModel};
      if(blockedModernWrapper) rootFiber.memoizedProps.isSubmitting = true;
      if(differentModernSelection) rootFiber.memoizedProps.selectedModel = {slug:"conflicting-model"};
    }
  }
  const composer = { "__reactFiber$test": modelFiber };
  const document = {
    querySelector(selector) {
      if (exposeComposer && selector === composerSelector) return composerFiberOnParent ? { parentElement: composer } : composer;
      return null;
    },
    querySelectorAll(selector) {
      if (selector === '[data-message-author-role="assistant"]') return assistantNodes;
      return [];
    },
  };
  const FakeDate = class extends Date {
    static now() { return clock; }
  };
  const context = {
    Date: FakeDate,
    Event,
    Intl,
    Request,
    Response,
    TextDecoder,
    TextEncoder,
    URL,
    clearTimeout,
    console,
    crypto: crypto.webcrypto,
    document,
    fetch: async () => { throw new Error("runtime test must not make a raw fetch"); },
    getComputedStyle: () => ({ display: "block", visibility: "visible" }),
    location,
    setTimeout(callback, ms = 0) {
      clock += Math.max(Number(ms) || 0, 40_000);
      queueMicrotask(callback);
      return 1;
    },
  };
  const run = vm.runInNewContext(functionSource, context);
  return { run, submitted: () => submitted, secret };
}

const successPage = runtimePage({ assistantText: "MDB_RUNTIME_OK" });
const success = await successPage.run({
  prompt: "runtime prompt",
  model: "gpt-5-6-pro",
  thinkingEffort: "standard",
  maxRuntimeSeconds: 900,
});
assert.equal(success.ok, true);
assert.equal(success.complete, true);
assert.equal(success.transport, "runtime");
assert.equal(success.runtime_action, "submitComposer:text_action");
assert.equal(success.max_runtime_seconds, 900);
assert.equal(success.conversation_id, "runtime-conversation");
assert.equal(success.assistant_message_id, "runtime-assistant-message");
assert.equal(success.assistant_text, "MDB_RUNTIME_OK");
assert.equal(success.observation_source, "rendered-runtime");
assert.equal(successPage.submitted().intent.kind, "text_action");
assert.equal(successPage.submitted().intent.text, "runtime prompt");
assert.ok(successPage.submitted().event instanceof Event);
assert.ok(!JSON.stringify(success).includes(successPage.secret), "runtime store secret escaped the result");

const currentComposerPage = runtimePage({
  assistantText: "MDB_CURRENT_COMPOSER_OK",
  composerFiberOnParent: true,
  composerSelector: 'main [role="textbox"][aria-label="Ask ChatGPT"]',
});
const currentComposerResult = await currentComposerPage.run({
  prompt: "current composer prompt",
  model: "gpt-5-6-pro",
  thinkingEffort: "standard",
});
assert.equal(currentComposerResult.ok, true);
assert.equal(currentComposerResult.assistant_text, "MDB_CURRENT_COMPOSER_OK");
assert.equal(currentComposerPage.submitted().intent.text, "current composer prompt");

const projectId = "g-p-6a8dee0602b0819184fa43aae5a20ee9";
const gpt6Page = runtimePage({
  assistantText: "MDB_GPT6_PROJECT_OK",
  modelId: "gpt-6-pro",
  composerFiberOnParent: true,
  projectId,
});
const gpt6Result = await gpt6Page.run({
  prompt: "GPT-6 project runtime prompt",
  model: "gpt-6-pro",
  thinkingEffort: "standard",
  projectId,
});
assert.equal(gpt6Result.ok, true);
assert.equal(gpt6Result.project_id, projectId);
assert.equal(gpt6Result.thinking_effort, "standard");
assert.equal(gpt6Result.assistant_text, "MDB_GPT6_PROJECT_OK");
assert.equal(gpt6Page.submitted().intent.text, "GPT-6 project runtime prompt");

const projectPage = runtimePage({
  assistantText: "MDB_SOL_PROJECT_OK",
  modelId: "gpt-5-6-thinking",
  thinkingEffort: "max",
  projectId,
});
const projectResult = await projectPage.run({
  prompt: "project runtime prompt",
  model: "gpt-5-6-thinking",
  thinkingEffort: "max",
  projectId,
});
assert.equal(projectResult.ok, true);
assert.equal(projectResult.project_id, projectId);
assert.equal(projectResult.thinking_effort, "max");
assert.equal(projectResult.conversation_id, "runtime-conversation");
assert.match(projectResult.page_url, /coding-sessions\/c\/runtime-conversation/);

const queryConsumedPage = runtimePage({
  assistantText: "MDB_SOL_QUERY_CONSUMED_OK",
  modelId: "gpt-5-6-thinking",
  thinkingEffort: "max",
  includeThinkingEffortQuery: false,
  projectId,
});
const queryConsumedResult = await queryConsumedPage.run({
  prompt: "project runtime prompt after route query consumption",
  model: "gpt-5-6-thinking",
  thinkingEffort: "max",
  projectId,
});
assert.equal(queryConsumedResult.ok, true);
assert.equal(queryConsumedResult.thinking_effort, "max");
assert.equal(queryConsumedPage.submitted().intent.text, "project runtime prompt after route query consumption");

const projectMismatchPage = runtimePage({
  modelId: "gpt-5-6-thinking",
  thinkingEffort: "max",
  projectId,
  mountedProjectId: "g-p-different-project-id",
});
const projectMismatch = await projectMismatchPage.run({
  prompt: "project runtime prompt",
  model: "gpt-5-6-thinking",
  thinkingEffort: "max",
  projectId,
});
assert.equal(projectMismatch.ok, false);
assert.equal(projectMismatch.error.code, "CHATGPT_RUNTIME_PROJECT_MISMATCH");
assert.equal(projectMismatchPage.submitted(), null);

const effortMismatchPage = runtimePage({
  modelId: "gpt-5-6-thinking",
  thinkingEffort: "high",
  projectId,
});
const effortMismatch = await effortMismatchPage.run({
  prompt: "project runtime prompt",
  model: "gpt-5-6-thinking",
  thinkingEffort: "max",
  projectId,
});
assert.equal(effortMismatch.ok, false);
assert.equal(effortMismatch.error.code, "CHATGPT_RUNTIME_THINKING_EFFORT_MISMATCH");
assert.equal(effortMismatchPage.submitted(), null);

const continuedPage = runtimePage({ assistantText: "MDB_RUNTIME_CONTINUE_OK", existingConversationId: "existing-conversation" });
const continued = await continuedPage.run({
  prompt: "continuation prompt",
  model: "gpt-5-6-pro",
  thinkingEffort: "standard",
  conversationId: "existing-conversation",
});
assert.equal(continued.ok, true);
assert.equal(continued.complete, true);
assert.equal(continued.operation, "continue");
assert.equal(continued.conversation_id, "existing-conversation");
assert.equal(continued.assistant_text, "MDB_RUNTIME_CONTINUE_OK");
assert.equal(continuedPage.submitted().intent.text, "continuation prompt");

const mismatchedContinuationPage = runtimePage({ existingConversationId: "existing-conversation", loadedConversationId: "other-conversation" });
const mismatchedContinuation = await mismatchedContinuationPage.run({
  prompt: "continuation prompt",
  model: "gpt-5-6-pro",
  thinkingEffort: "standard",
  conversationId: "existing-conversation",
});
assert.equal(mismatchedContinuation.ok, false);
assert.equal(mismatchedContinuation.error.code, "CHATGPT_RUNTIME_CONVERSATION_MISMATCH");
assert.equal(mismatchedContinuationPage.submitted(), null);

const refusedPage = runtimePage({ accepted: false });
const refused = await refusedPage.run({ prompt: "runtime prompt", model: "gpt-5-6-pro", thinkingEffort: "standard" });
assert.equal(refused.ok, false);
assert.equal(refused.error.code, "CHATGPT_RUNTIME_NOT_READY");

const ambiguousPage = runtimePage({ assistantText: "", createConversation: true });
const ambiguous = await ambiguousPage.run({ prompt: "runtime prompt", model: "gpt-5-6-pro", thinkingEffort: "standard" });
assert.equal(ambiguous.ok, false);
assert.equal(ambiguous.error.code, "CHATGPT_CONVERSATION_HANDOFF_UNCERTAIN");
assert.equal(ambiguous.error.conversation_id, "runtime-conversation");

const partialPage = runtimePage({
  assistantText: '{"kind":"tool_calls","calls":{"name":"exec\\n_',
  completionNeverSettles: true,
});
const partial = await partialPage.run({
  prompt: "runtime prompt",
  model: "gpt-5-6-pro",
  thinkingEffort: "standard",
  maxRuntimeSeconds: 600,
});
assert.equal(partial.ok, false);
assert.equal(partial.error.code, "CHATGPT_CONVERSATION_HANDOFF_UNCERTAIN");

const changedPage = runtimePage({ exposeComposer: false });
const changed = await changedPage.run({ prompt: "runtime prompt", model: "gpt-5-6-pro", thinkingEffort: "standard" });
assert.equal(changed.ok, false);
assert.equal(changed.error.code, "CHATGPT_RUNTIME_CONTRACT_CHANGED");

const persistedNode = {
  innerText: '{"kind":"tool_calls","calls":[{"name":"exec","arguments":{"input":"text(7);"}}]}',
  textContent: "ignored",
  closest: () => ({ getAttribute: () => "persisted-assistant-message" }),
};
let persistedClock = 1_000;
const persistedContext = {
  Date: class extends Date { static now() { return persistedClock; } },
  document: {
    readyState: "complete",
    querySelectorAll(selector) {
      if (selector === '[data-message-author-role="assistant"]') return [persistedNode];
      return [];
    },
  },
  getComputedStyle: () => ({ display: "none", visibility: "hidden" }),
  location: {
    origin: "https://chatgpt.com",
    pathname: `/g/${projectId}-coding-sessions/c/persisted-conversation`,
  },
  TextEncoder,
  setTimeout(callback, ms = 0) {
    persistedClock += Number(ms) || 0;
    queueMicrotask(callback);
    return 1;
  },
};
const readPersisted = vm.runInNewContext(persistedFunctionSource, persistedContext);
const persisted = await readPersisted({
  conversationId: "persisted-conversation",
  assistantMessageId: "persisted-assistant-message",
  timeoutMs: 5_000,
});
assert.equal(persisted.ok, true);
assert.equal(persisted.assistant_message_id, "persisted-assistant-message");
assert.equal(persisted.assistant_text, persistedNode.innerText);

const modernPersistedText = '{"runtime_report_version":"community-runtime-report-v1","report":{"schema_version":1}}';
let modernPersistedClock = 1_000;
const modernSemanticNode = {
  innerText: "ChatGPT said:\n\n" + modernPersistedText,
  textContent: "ChatGPT said:\n\n" + modernPersistedText,
  children: [],
};
const modernPersistedContext = {
  Date: class extends Date { static now() { return modernPersistedClock; } },
  document: {
    readyState: "interactive",
    querySelectorAll(selector) {
      if (selector === '[data-message-author-role="assistant"]') return [];
      if (selector === "main div") return [modernSemanticNode];
      return [];
    },
  },
  getComputedStyle: () => ({ display: "none", visibility: "hidden" }),
  location: {
    origin: "https://chatgpt.com",
    pathname: "/c/modern-persisted-conversation",
    href: "https://chatgpt.com/c/modern-persisted-conversation",
  },
  TextEncoder,
  setTimeout(callback, ms = 0) {
    modernPersistedClock += Number(ms) || 0;
    queueMicrotask(callback);
    return 1;
  },
};
const readModernPersisted = vm.runInNewContext(persistedFunctionSource, modernPersistedContext);
const modernPersisted = await readModernPersisted({
  conversationId: "modern-persisted-conversation",
  assistantMessageId: "message-id-not-present-after-reload",
  expectedAssistantText: modernPersistedText,
  timeoutMs: 5_000,
});
assert.equal(modernPersisted.ok, true);
assert.equal(modernPersisted.assistant_message_id, null);
assert.equal(modernPersisted.assistant_text, modernPersistedText);

console.log("chatgpt runtime page test passed");

// The October composer omits isPrimaryComposer and wraps the same controller.
for(const flags of [{primaryComposerFlag:null},{primaryComposerFlag:true},
                    {primaryComposerFlag:null,duplicateModernWrapper:true}]) {
  const page=runtimePage({modernModelShape:true,modelId:"gpt-5-6-thinking",thinkingEffort:"max",...flags});
  const result=await page.run({prompt:"compatibility preflight",model:"gpt-5-6-thinking",thinkingEffort:"max",preflightOnly:true});
  assert.equal(result.ok,true,JSON.stringify(result));
  assert.equal(result.preflight_only,true);
  assert.equal(result.submission_attempted,false);
  assert.equal(result.active_model,"gpt-5-6-thinking");
  assert.equal(page.submitted(),null,"preflight must never submit");
}
for(const flags of [{primaryComposerFlag:false},{primaryComposerFlag:0},{primaryComposerFlag:"true"},{primaryComposerFlag:null,conflictingModernWrapper:true}]) {
  const page=runtimePage({modernModelShape:true,modelId:"gpt-5-6-thinking",thinkingEffort:"max",...flags});
  const result=await page.run({prompt:"compatibility preflight",model:"gpt-5-6-thinking",thinkingEffort:"max",preflightOnly:true});
  assert.equal(result.ok,false);
  assert.equal(result.error.code,"CHATGPT_RUNTIME_CONTRACT_CHANGED");
  assert.equal(page.submitted(),null);
}
{
  const page=runtimePage({modernModelShape:true,primaryComposerFlag:null,modelId:"different-model",thinkingEffort:"max"});
  const result=await page.run({prompt:"compatibility preflight",model:"gpt-5-6-thinking",thinkingEffort:"max",preflightOnly:true});
  assert.equal(result.ok,false);assert.equal(result.error.code,"CHATGPT_RUNTIME_MODEL_MISMATCH");
  assert.equal(page.submitted(),null);
}
console.log("October composer regressions: 8 passed; preflight made no submissions");

for(const flags of [{wrappedModernCallback:true},{clonedModernSelection:true},{wrappedModernCallback:true,clonedModernSelection:true}]) {
  const page=runtimePage({modernModelShape:true,primaryComposerFlag:null,modelId:"gpt-5-6-thinking",thinkingEffort:"max",...flags});
  const result=await page.run({prompt:"fresh wrapper preflight",model:"gpt-5-6-thinking",thinkingEffort:"max",preflightOnly:true});
  assert.equal(result.ok,true,JSON.stringify(result));assert.equal(result.submission_attempted,false);assert.equal(page.submitted(),null);
}
for(const [flags,code] of [[{wrappedModernCallback:true,blockedModernWrapper:true},"CHATGPT_RUNTIME_NOT_READY"],
                           [{clonedModernSelection:true,differentModernSelection:true},"CHATGPT_RUNTIME_CONTRACT_CHANGED"]]) {
  const page=runtimePage({modernModelShape:true,primaryComposerFlag:null,modelId:"gpt-5-6-thinking",thinkingEffort:"max",...flags});
  const result=await page.run({prompt:"conflicting wrapper preflight",model:"gpt-5-6-thinking",thinkingEffort:"max",preflightOnly:true});
  assert.equal(result.ok,false);assert.equal(result.error.code,code);assert.equal(page.submitted(),null);
}
console.log("Fresh-page wrapper regressions: 5 passed; conflicting models and busy wrappers remain rejected");

// The current composer's Project check must use the mounted state, not the request.
const modernProjectBase = {modernModelShape:true,primaryComposerFlag:null,modelId:"gpt-5-6-thinking",thinkingEffort:"max"};
const modernProjectRun = (page, extra = {}) => page.run({prompt:"project preflight",model:"gpt-5-6-thinking",thinkingEffort:"max",projectId,preflightOnly:true,...extra});
for (const [label, pageFlags, runFlags, expected] of [
  ["mounted store in the requested Project", {projectId}, {}, "ok"],
  ["mounted store in a different Project", {projectId, mountedProjectId:"g-p-different-project-id"}, {}, "CHATGPT_RUNTIME_PROJECT_MISMATCH"],
  ["mounted store outside any Project", {projectId, mountedProjectId:null}, {}, "CHATGPT_RUNTIME_PROJECT_MISMATCH"],
  ["no store, Project route", {projectId, exposeRuntimeStore:false}, {}, "ok"],
  ["no store, Project conversation route", {projectId, existingConversationId:"existing-conversation", exposeRuntimeStore:false},
    {conversationId:"existing-conversation"}, "ok"],
  ["no store, non-Project conversation route", {existingConversationId:"existing-conversation", exposeRuntimeStore:false},
    {conversationId:"existing-conversation"}, "CHATGPT_RUNTIME_PROJECT_MISMATCH"],
]) {
  const page = runtimePage({...modernProjectBase, ...pageFlags});
  const result = await modernProjectRun(page, runFlags);
  if (expected === "ok") assert.equal(result.ok, true, `${label}: ${JSON.stringify(result)}`);
  else assert.equal(result.error?.code, expected, `${label}: ${JSON.stringify(result)}`);
  assert.equal(page.submitted(), null, `${label}: preflight must never submit`);
}
console.log("Current-composer Project regressions: 6 passed; the mounted Project is observed, not assumed");
