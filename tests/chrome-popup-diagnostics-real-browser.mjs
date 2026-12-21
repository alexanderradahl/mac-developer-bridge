import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=await fs.readFile(path.join(root,'chrome-extension/service-worker.js'),'utf8');
const require=createRequire(import.meta.url), p=await import(require.resolve('playwright'));
const {chromium}=p.chromium?p:p.default;
function extract(name){const m=new RegExp('^(?:async )?function '+name+'\\(','m').exec(source);assert.ok(m);return source.slice(m.index,source.indexOf('\n}',m.index)+2);}
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'mdb-popup-diagnostics-'));await fs.chmod(profile,0o700);
const results=[];let ctx;
async function test(name,fn){const page=await ctx.newPage();try{await page.setContent('<!doctype html><title>Owned popup fixture</title><label id="label" style="display:block;padding:20px">Enable<input id="check" type="checkbox" style="opacity:0"></label><button id="button">Open menu</button><button id="disabled" disabled>Disabled</button><div id="hidden" role="listbox" style="display:none">PRIVATE-HIDDEN-CANARY</div><output id="result">0</output>');await page.addScriptTag({content:extract('pageSnapshot')+'\n'+extract('pageClick')+'\nwindow.actions={pageSnapshot,pageClick};window.originalFrame=requestAnimationFrame;'});await fn(page);results.push({name,passed:true});}catch(e){results.push({name,passed:false,error:e.message});}finally{await page.close();}}
try{ctx=await chromium.launchPersistentContext(profile,{headless:true,channel:'chrome',serviceWorkers:'block',acceptDownloads:false,viewport:{width:1000,height:800}});await ctx.route('**/*',r=>r.abort());
await test('default-snapshot-has-no-opt-in-diagnostics',async page=>{const s=await page.evaluate(()=>actions.pageSnapshot(10000,100));assert.equal(s.popupDiagnostics,undefined);assert.ok(s.elements.every(e=>!e.controlContext));});
await test('visible-native-label-is-observed-and-activates-hidden-checkbox',async page=>{const s=await page.evaluate(()=>actions.pageSnapshot(10000,100,{includeNonsemantic:true}));const e=s.elements.find(e=>e.selector==='#check');assert.equal(e.controlContext.labels[0].selector,'#label');await page.evaluate(()=>actions.pageClick('#label'));assert.equal(await page.locator('#check').isChecked(),true);});
await test('hidden-popup-metadata-contains-no-hidden-text-and-is-bounded',async page=>{await page.evaluate(()=>{for(let i=0;i<25;i++){const e=document.createElement('div');e.setAttribute('role','menu');e.style.display='none';e.textContent='PRIVATE-HIDDEN-CANARY';document.body.append(e);}});const s=await page.evaluate(()=>actions.pageSnapshot(10000,100,{includeNonsemantic:true}));assert.equal(s.popupDiagnostics.count,26);assert.equal(s.popupDiagnostics.samples.length,20);assert.equal(s.popupDiagnostics.truncated,true);assert.doesNotMatch(JSON.stringify(s),/PRIVATE-HIDDEN-CANARY/);});
await test('frame-observation-keeps-native-callback-timing-and-restores-api',async page=>{await page.evaluate(()=>document.querySelector('#button').onclick=()=>requestAnimationFrame(t=>{document.querySelector('#result').textContent=String(Number(document.querySelector('#result').textContent)+1);window.frameTimestamp=t;}));const r=await page.evaluate(()=>actions.pageClick('#button',{observeAnimationFrames:true}));assert.equal(r.animationFrameObservation.registered,1);assert.equal(r.animationFrameObservation.completed,1);assert.equal(r.animationFrameObservation.restored,true);assert.equal(await page.locator('#result').innerText(),'1');assert.equal(await page.evaluate(()=>requestAnimationFrame===originalFrame),true);});
await test('native-cancellation-remains-effective',async page=>{await page.evaluate(()=>document.querySelector('#button').onclick=()=>{const id=requestAnimationFrame(()=>document.querySelector('#result').textContent='BAD');cancelAnimationFrame(id);});const r=await page.evaluate(()=>actions.pageClick('#button',{observeAnimationFrames:true}));assert.equal(r.animationFrameObservation.registered,1);assert.equal(r.animationFrameObservation.completed,0);assert.equal(r.animationFrameObservation.restored,true);assert.equal(await page.locator('#result').innerText(),'0');});
await test('disabled-control-does-not-install-observer-or-send-event',async page=>{const r=await page.evaluate(()=>actions.pageClick('#disabled',{observeAnimationFrames:true,errorsAsData:true}));assert.equal(r.__mdbPageActionError.actionDispatched,false);assert.equal(await page.evaluate(()=>requestAnimationFrame===originalFrame),true);});
await test('target-removal-restores-frame-observer-without-replay',async page=>{await page.evaluate(()=>document.querySelector('#button').addEventListener('pointerdown',e=>e.currentTarget.remove()));const r=await page.evaluate(()=>actions.pageClick('#button',{observeAnimationFrames:true,errorsAsData:true}));assert.equal(r.__mdbPageActionError.code,'CHROME_TARGET_CHANGED');assert.equal(await page.evaluate(()=>requestAnimationFrame===originalFrame),true);assert.equal(await page.evaluate(()=>Object.hasOwn(window,Symbol.for('macDeveloperBridge.frameObserver.v1'))),false);});
await test('pointer-entry-sequence-matches-native-event-fields',async page=>{
 await page.evaluate(()=>{
  window.events=[];const fields=['type','button','buttons','detail','pointerType','pointerId','isPrimary','pressure','width','height','bubbles','cancelable','composed'];
  for(const type of ['pointerover','pointerenter','mouseover','mouseenter','pointermove','mousemove','pointerdown','mousedown','focus','focusin','pointerup','mouseup','click'])
   document.querySelector('#button').addEventListener(type,e=>window.events.push(Object.fromEntries(fields.map(k=>[k,e[k]]))));
 });
 await page.locator('#button').click();const native=await page.evaluate(()=>events);
 await page.evaluate(()=>{document.querySelector('#button').blur();events=[];});
 await page.evaluate(()=>actions.pageClick('#button'));const synthetic=await page.evaluate(()=>events);
 assert.deepEqual(synthetic,native);
});
}finally{if(ctx)await ctx.close();await fs.rm(profile,{recursive:true,force:true});}
console.log(JSON.stringify({passed:results.filter(r=>r.passed).length,total:results.length,profileRemoved:true,results},null,2));if(results.some(r=>!r.passed))process.exitCode=1;
