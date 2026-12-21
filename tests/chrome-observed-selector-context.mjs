import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
const source = await fs.readFile(new URL('../chrome-extension/service-worker.js', import.meta.url), 'utf8');
const start = source.indexOf('async function executeInTab(');
const end = source.indexOf('\nasync function observeTabAction(', start);
const code = source.slice(start, end);
const tab = {id:7,url:'https://fixture.invalid/form'};
const miss = {code:'CHROME_ELEMENT_NOT_FOUND', stage:'resolve',actionDispatched:false};
function fixture(first=miss, current=tab, options={}) {
  const calls=[]; let checks=0;
  const context = vm.createContext({chrome:{scripting:{executeScript:async req=>{
    calls.push(req);
    if(calls.length===1 && first) return [{result:{__mdbPageActionError:first},frameId:options.frameId??0,documentId:options.documentId??'fixture-document'}];
    if(options.rejectSecond && calls.length===2) throw new Error('Document replaced');
    return [{result:{filled:true},frameId:0,documentId:'fixture-document'}];
  }}},getApprovedTab:async (id, compiled)=>{checks++;assert.equal(id,7);assert.equal(compiled,'grant');if(options.denied) throw new Error('Grant denied');return current;}});
  vm.runInContext(code,context);
  const run=()=>context.executeObservedControlInTab(tab,()=>{},['#observed','David',false,{errorsAsData:true}],'grant',Date.now()+5000);
  return {calls,run,checks:()=>checks};
}
{
 const f=fixture();assert.equal((await f.run()).filled,true);assert.equal(f.calls.length,2);assert.equal(f.calls[0].world,'MAIN');assert.equal(f.calls[1].world,'ISOLATED');assert.equal(f.calls[1].target.documentIds[0],'fixture-document');assert.equal(f.calls[1].args.at(-1).requireUniqueMatch,true);assert.equal(f.calls[1].args[2],false);assert.equal(f.checks(),1);
}
{
 const f=fixture(null);await f.run();assert.equal(f.calls.length,1);assert.equal(f.checks(),0);
}
for(const err of [{...miss,actionDispatched:true},{...miss,actionDispatched:null},{...miss,stage:'after-edit'},{...miss,code:'CHROME_ELEMENT_DISABLED'},{...miss,code:'CHROME_SELECTOR_AMBIGUOUS'},{...miss,code:'CHROME_FILL_NOT_STICKY'}]){
 const f=fixture(err);await assert.rejects(f.run);assert.equal(f.calls.length,1);assert.equal(f.checks(),0);
}
for(const current of [{...tab,url:'https://fixture.invalid/different'},{...tab,pendingUrl:'https://fixture.invalid/other'}]){
 const f=fixture(miss,current);await assert.rejects(f.run);assert.equal(f.calls.length,1);assert.equal(f.checks(),1);
}
for(const opts of [{frameId:1},{documentId:''},{denied:true}]){const f=fixture(miss,tab,opts);await assert.rejects(f.run);assert.equal(f.calls.length,1);}
{const f=fixture(miss,tab,{rejectSecond:true});await assert.rejects(f.run);assert.equal(f.calls.length,2);}
console.log('14 selector-context routing cases passed; no retries after possible dispatch, unchanged approval and document binding.');
