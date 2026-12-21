// Verify the explicit rendering mode uses the existing guarded reload boundary.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import vm from 'node:vm';
const bridge=await fs.readFile(new URL('../bridge.mjs',import.meta.url),'utf8');
const worker=await fs.readFile(new URL('../chrome-extension/service-worker.js',import.meta.url),'utf8');
function fn(s,n){const at=s.indexOf('function '+n+'(');assert.ok(at>=0);return s.slice(at,s.indexOf('\n}',at)+2);}
function clause(s,n){const at=s.indexOf('    case "'+n+'": {');assert.ok(at>=0);return s.slice(at,s.indexOf('\n    case "',at+1));}
const calls=[];const context=vm.createContext({name:'chrome_reload_for_background_rendering',callBackgroundChrome:async(...args)=>{calls.push(JSON.parse(JSON.stringify(args)));return {};}});
for(const n of ['requireString','requireInteger','chromeOperationId'])vm.runInContext(fn(bridge,n),context);
const dispatch=vm.runInContext('(async function(args){switch(name){'+clause(bridge,'chrome_reload_for_background_rendering')+'}})',context);
const good={tab_id:8,expected_url:'https://owned.test/p',expected_document_id:'before_1',reload_saved_page:true,mode:'observe',operation_id:'render-fixture-0001'};
for(const mode of ['observe','timer-fallback']){await dispatch({...good,mode});assert.equal(calls.at(-1)[1],'tabs.reloadForBackgroundLayout');assert.equal(calls.at(-1)[2].bootstrapKind,'rendering');assert.equal(calls.at(-1)[2].renderingMode,mode);}
for(const change of [{tab_id:-1},{reload_saved_page:false},{expected_document_id:'bad id'},{mode:'arbitrary-script'},{mode:undefined},{operation_id:undefined},{expected_url:'x'.repeat(20001)}])await assert.rejects(()=>dispatch({...good,...change}));
assert.equal(calls.length,2);
const route=clause(worker,'tabs.reloadForBackgroundLayout');
for(const fragment of ['tab.active','workspace.tabIds?.includes(tab.id)','assertUrlAllowed(expectedUrl, compiled)','expectedDocumentId','["observe", "timer-fallback"].includes(args.renderingMode)','background-render-start.js','symbolName','markerType','finally','unregisterContentScripts'])assert.ok(route.includes(fragment),fragment);
assert.doesNotMatch(route,/active:\s*true|cookies|localStorage|debugger|eval\(/);
console.log(JSON.stringify({passed:10,total:10,guardedBoundaryPreserved:true}));
