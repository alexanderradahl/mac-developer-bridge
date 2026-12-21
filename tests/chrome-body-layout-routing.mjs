import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const bridge=await fs.readFile(path.join(root,'bridge.mjs'),'utf8');
const worker=await fs.readFile(path.join(root,'chrome-extension/service-worker.js'),'utf8');
const plain=x=>JSON.parse(JSON.stringify(x));
function fn(source,name){const at=source.indexOf('function '+name+'(');assert.ok(at>=0,name);return source.slice(at,source.indexOf('\n}',at)+2);}
function clause(source,name){const at=source.indexOf('    case "'+name+'": {');assert.ok(at>=0,name);const end=source.indexOf('\n    case "',at+1);assert.ok(end>at,name);return source.slice(at,end);}
const results=[];async function test(name,run){try{await run();results.push({name,passed:true});}catch(e){results.push({name,passed:false,error:e.message,stack:e.stack});}}
await test('public-reload-argument-guards-use-real-helpers-and-forward-exact-identity',async()=>{
 const calls=[];const context=vm.createContext({callBackgroundChrome:async(...a)=>{calls.push(plain(a));return {};},crypto:{randomUUID:()=>{throw Error('Implicit ID disallowed in fixture');}}});
 for(const n of ['requireString','requireInteger','chromeOperationId'])vm.runInContext(fn(bridge,n),context);
 const dispatch=vm.runInContext('(async function(args){switch("chrome_reload_for_background_layout"){'+clause(bridge,'chrome_reload_for_background_layout')+'}})',context);
 const good={tab_id:7,expected_url:'https://example.test/owned',expected_document_id:'doc_before',reload_saved_page:true,operation_id:'owned-layout-0001'};
 await dispatch(good);assert.equal(calls.length,1);assert.deepEqual(calls[0],['chrome_reload_for_background_layout','tabs.reloadForBackgroundLayout',{tabId:7,expectedUrl:good.expected_url,expectedDocumentId:'doc_before',reloadSavedPage:true},{operationId:'owned-layout-0001'}]);
 for(const bad of [{...good,tab_id:-1},{...good,expected_document_id:'bad doc'},{...good,reload_saved_page:false},{...good,operation_id:undefined},{...good,expected_url:'x'.repeat(20001)}])await assert.rejects(()=>dispatch(bad));assert.equal(calls.length,1);
});
function fixture({active=false,url='https://example.test/owned',owned=true,deny=false,pinFails=false,reloadFails=false,cleanupFails=false}={}){
 const events=[],tab={id:7,active,url};let injections=0;
 const context=vm.createContext({URL,Date,Number,String,RegExp,crypto:{randomUUID:()=> '11111111-2222-4333-8444-555555555555'},setTimeout:(f)=>setTimeout(f,0),
 getApprovedTab:async()=>{events.push('grant');if(deny)throw Error('DENIED');return tab;},workspaceStatus:async()=>({tabIds:owned?[7]:[]}),assertUrlAllowed:()=>events.push('url-grant'),touchWorkspaceLease:async()=>events.push('touch'),
 chrome:{scripting:{registerContentScripts:async x=>events.push(['register',plain(x)]),unregisterContentScripts:async x=>{events.push(['unregister',plain(x)]);if(cleanupFails)throw Error('CLEANUP_FAILED');}},tabs:{reload:async()=>{events.push('reload');if(reloadFails)throw Error('RELOAD_FAILED');},get:async()=>tab}},
 executeInTab:async(_tab,func,args,world,options)=>{
  events.push(['inject',world,plain(options||{})]);injections++;
  if(injections===1){if(pinFails)throw Error('DOCUMENT_CHANGED');assert.equal(options.expectedDocumentId,'doc_before');return {markerInstalled:true};}
  if(injections===2)return {readyState:'interactive',documentId:'doc_after',bootstrap:{installed:true,restored:false,initialBodyDeliveries:0,nativeBodyDeliveries:0,skipped:0}};
  return {markerCleanupAttempted:true};
 }});
 const dispatch=vm.runInContext('(async function(args){const compiled={};const message={deadlineMs:Date.now()+1000};switch("tabs.reloadForBackgroundLayout"){'+clause(worker,'tabs.reloadForBackgroundLayout')+'}})',context);
 return {events,run:(args={})=>dispatch({tabId:7,expectedUrl:'https://example.test/owned',expectedDocumentId:'doc_before',reloadSavedPage:true,...args})};
}
await test('inactive-owned-exact-page-reloads-once-and-cleans-registration-and-marker',async()=>{
 const f=fixture();const r=await f.run();assert.equal(f.events.filter(x=>x==='reload').length,1);const reg=f.events.find(x=>Array.isArray(x)&&x[0]==='register')[1][0];assert.equal(reg.runAt,'document_start');assert.equal(reg.world,'MAIN');assert.equal(reg.persistAcrossSessions,false);assert.equal(reg.allFrames,false);assert.deepEqual(reg.js,['background-layout-start.js']);assert.equal(f.events.filter(x=>Array.isArray(x)&&x[0]==='unregister').length,1);assert.equal(r.applicationAccepted,null);assert.equal(r.outcomeVerified,false);assert.equal(r.active,false);assert.equal(r.reloaded,true);
});
await test('active-nonworkspace-denied-mismatched-page-and-invalid-ack-refused-before-registration',async()=>{
 for(const opts of [{active:true},{owned:false},{deny:true},{url:'https://example.test/other'}]){const f=fixture(opts);await assert.rejects(()=>f.run());assert.ok(!f.events.some(x=>x==='reload'||Array.isArray(x)&&x[0]==='register'));}
 const f=fixture();await assert.rejects(()=>f.run({reloadSavedPage:false}));assert.ok(!f.events.includes('reload'));
});
await test('stale-document-pin-cleans-registration-without-reload',async()=>{const f=fixture({pinFails:true});await assert.rejects(()=>f.run(),/DOCUMENT_CHANGED/);assert.ok(!f.events.includes('reload'));assert.equal(f.events.filter(x=>Array.isArray(x)&&x[0]==='unregister').length,1);});
await test('reload-failure-restores-marker-and-never-retries',async()=>{const f=fixture({reloadFails:true});await assert.rejects(()=>f.run(),/RELOAD_FAILED/);assert.equal(f.events.filter(x=>x==='reload').length,1);assert.equal(f.events.filter(x=>Array.isArray(x)&&x[0]==='unregister').length,1);assert.equal(f.events.filter(x=>Array.isArray(x)&&x[0]==='inject').length,2);});
await test('cleanup-failure-is-not-misreported-as-a-clean-success',async()=>{const f=fixture({cleanupFails:true});await assert.rejects(()=>f.run(),/CLEANUP_FAILED/);});
await test('read-only-status-exposes-only-bounded-owned-counters',async()=>{
 const report={installed:true,restored:true,initialBodyDeliveries:76,nativeBodyDeliveries:0,skipped:0,bodyObserveRequests:77,pendingAtRestore:0,expiresAt:0,visibilityAtStart:'hidden',private:'PRIVATE-CANARY'};
 const ctx=vm.createContext({getApprovedTab:async()=>({id:7}),executeInTab:async(_tab,func)=>vm.runInNewContext('('+func.toString()+')()', {window:{[Symbol.for('macDeveloperBridge.bodyLayoutSeed.v1')]:report},Symbol,Number,Date})});
 const run=vm.runInContext('(async function(args){const compiled={};const message={deadlineMs:Date.now()+1000};switch("tabs.backgroundLayoutStatus"){'+clause(worker,'tabs.backgroundLayoutStatus')+'}})',ctx);const r=await run({tabId:7});assert.equal(r.bootstrap.initialBodyDeliveries,76);assert.doesNotMatch(JSON.stringify(r),/PRIVATE-CANARY|nonce|private/);
});
console.log(JSON.stringify({passed:results.filter(x=>x.passed).length,total:results.length,results},null,2));if(results.some(x=>!x.passed))process.exitCode=1;
