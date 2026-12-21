import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const code=await fs.readFile(path.join(root,'chrome-extension/background-layout-start.js'),'utf8');
const nonce='11111111-2222-4333-8444-555555555555', url='https://example.test/owned-fixture';
function fixture({visibility='hidden',valid=true,bodyStyle={}}={}){
 let now=0,id=0;const timers=new Map(),native=[];
 class NativeObserver{constructor(callback){if(typeof callback!=='function')throw new TypeError();this.callback=callback;this.targets=new Set();native.push(this);}observe(t){this.targets.add(t);}unobserve(t){this.targets.delete(t);}disconnect(){this.targets.clear();}}
 const document={visibilityState:visibility},body={isConnected:true,ownerDocument:document};document.body=body;
 const style={display:'block',visibility:'visible',boxSizing:'content-box',width:'200px',height:'100px',paddingLeft:'10px',paddingRight:'15px',paddingTop:'5px',paddingBottom:'6px',borderLeftWidth:'1px',borderRightWidth:'2px',borderTopWidth:'3px',borderBottomWidth:'4px',writingMode:'horizontal-tb',...bodyStyle};
 const win={name:valid?JSON.stringify({type:'mdb-body-layout-seed-v1',nonce,previousName:'PRIVATE-NAME',expectedUrl:url}):'PRIVATE-NAME',ResizeObserver:NativeObserver,addEventListener(){},removeEventListener(){}};win.top=win;
 const ctx=vm.createContext({window:win,document,location:{href:url},Symbol,JSON,Object,WeakMap,Set,Number,Date:{now:()=>now},getComputedStyle:()=>style,DOMRectReadOnly:class{constructor(x,y,width,height){Object.assign(this,{x,y,width,height});}},setTimeout:(fn,delay)=>{const key=++id;timers.set(key,{fn,at:now+delay});return key;},clearTimeout:key=>timers.delete(key)});
 vm.runInContext(code,ctx);
 return {win,body,document,native,NativeObserver,timers,report:()=>win[Symbol.for('macDeveloperBridge.bodyLayoutSeed.v1')],advance:ms=>{now+=ms;for(const [key,t]of [...timers])if(t.at<=now){timers.delete(key);t.fn();}}};
}
const results=[];function test(name,fn){try{fn();results.push({name,passed:true});}catch(e){results.push({name,passed:false,error:e.message});}}
test('unmarked-page-and-visible-page-leave-native-observer-alone',()=>{for(const args of [{valid:false},{visibility:'visible'}]){const f=fixture(args);assert.equal(f.win.ResizeObserver,f.NativeObserver);assert.equal(f.win.name,'PRIVATE-NAME');}});
test('hidden-body-initial-size-is-measured-once-with-original-observer-instance',()=>{const f=fixture(),seen=[];const o=new f.win.ResizeObserver((entries,obs)=>seen.push({entries,obs}));assert.ok(o instanceof f.NativeObserver);o.observe(f.body);assert.equal(seen.length,0);f.advance(50);assert.equal(seen.length,1);assert.equal(seen[0].obs,o);assert.deepEqual({...seen[0].entries[0].contentRect},{x:10,y:5,width:200,height:100});assert.equal(seen[0].entries[0].borderBoxSize[0].inlineSize,228);assert.equal(f.win.name,'PRIVATE-NAME');o.observe(f.body);f.advance(50);assert.equal(seen.length,1);});
test('native-initial-delivery-wins-and-later-native-callbacks-remain-intact',()=>{const f=fixture(),seen=[];const o=new f.win.ResizeObserver(e=>seen.push(e));o.observe(f.body);o.callback([{target:f.body,contentRect:{width:200,height:100}}],o);f.advance(50);assert.equal(seen.length,1);assert.equal(f.report().initialBodyDeliveries,0);o.callback([{target:f.body,contentRect:{width:210,height:100}}],o);assert.equal(seen.length,2);});
test('disconnect-unobserve-nonbody-and-explicit-other-box-do-not-seed',()=>{for(const mode of ['disconnect','unobserve','other','border']){const f=fixture();let n=0;const o=new f.win.ResizeObserver(()=>n++);const target=mode==='other'?{...f.body}:f.body;o.observe(target,mode==='border'?{box:'border-box'}:undefined);if(mode==='disconnect')o.disconnect();if(mode==='unobserve')o.unobserve(target);f.advance(50);assert.equal(n,0,mode);}});
test('zero-invisible-or-nonfinite-content-dimensions-are-not-invented',()=>{for(const bodyStyle of [{display:'none'},{width:'auto'},{height:'Infinitypx'}]){const f=fixture({bodyStyle});let n=0;new f.win.ResizeObserver(()=>n++).observe(f.body);f.advance(50);assert.equal(n,0);}});
test('border-box-and-vertical-writing-dimensions-are-accounted-for',()=>{const f=fixture({bodyStyle:{boxSizing:'border-box',width:'228px',height:'118px',writingMode:'vertical-rl'}});let e;new f.win.ResizeObserver(x=>e=x[0]).observe(f.body);f.advance(50);assert.equal(e.contentRect.width,200);assert.equal(e.contentRect.height,100);assert.equal(e.contentBoxSize[0].inlineSize,100);assert.equal(e.contentBoxSize[0].blockSize,200);});
test('initial-pending-and-delivery-cap-is-256-and-constructor-restores',()=>{const f=fixture();let n=0;for(let i=0;i<300;i++)new f.win.ResizeObserver(()=>n++).observe(f.body);assert.ok(f.timers.size<=257);f.advance(50);assert.equal(n,256);f.advance(10000);assert.equal(f.win.ResizeObserver,f.NativeObserver);assert.equal(f.report().restored,true);assert.equal(f.timers.size,0);});
test('guarded-source-has-no-user-gesture-or-framework-bypass',()=>{assert.doesNotMatch(code,/isTrusted|Object\.defineProperty\(document|requestAnimationFrame\s*=|__react|fetch\(|XMLHttpRequest|innerHTML\s*=/);const manifest=JSON.parse(requireText('chrome-extension/manifest.json'));assert.ok(!manifest.permissions.includes('debugger'));});
function requireText(p){return fsSync.readFileSync(path.join(root,p),'utf8');}
import fsSync from 'node:fs';
console.log(JSON.stringify({passed:results.filter(x=>x.passed).length,total:results.length,results},null,2));if(results.some(x=>!x.passed))process.exitCode=1;
