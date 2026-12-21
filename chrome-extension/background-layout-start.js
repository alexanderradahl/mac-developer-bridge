// Opt-in one-navigation compatibility shim. It supplements only the INITIAL
// document.body content-box notification in a hidden document, using measured
// CSS geometry. It never activates a tab, changes visibility, forces animation
// frames, invokes application internals or supplies trusted input events.
(() => {
  'use strict';
  const key = Symbol.for('macDeveloperBridge.bodyLayoutSeed.v1');
  let marker;
  try { marker = JSON.parse(window.name); } catch { return; }
  if (!marker || marker.type !== 'mdb-body-layout-seed-v1'
      || !/^[a-f0-9-]{36}$/.test(marker.nonce || '')
      || typeof marker.previousName !== 'string' || marker.previousName.length > 65536
      || typeof marker.expectedUrl !== 'string') return;
  window.name = marker.previousName;
  if (location.href !== marker.expectedUrl || window.top !== window || window[key]) return;
  const NativeObserver = window.ResizeObserver;
  const report = { nonce: marker.nonce, installed: false, restored: false,
    initialBodyDeliveries: 0, nativeBodyDeliveries: 0, skipped: 0, bodyObserveRequests: 0, pendingAtRestore: 0,
    expiresAt: Date.now() + 10000, visibilityAtStart: document.visibilityState };
  Object.defineProperty(window, key, { value: report, configurable: true });
  if (typeof NativeObserver !== 'function' || document.visibilityState !== 'hidden') {
    report.reason = 'native-visible-or-observer-unavailable'; report.restored = true; return;
  }
  const states = new WeakMap();
  const pending = new Set();
  let delivered = 0;
  const cancel = state => {
    if (state.timer !== null) { clearTimeout(state.timer); pending.delete(state.timer); state.timer = null; }
  };
  const measureBody = target => {
    if (target !== document.body || !target.isConnected || target.ownerDocument !== document) return null;
    const css = getComputedStyle(target);
    if (css.display === 'none' || css.visibility === 'hidden') return null;
    const number = name => { const n = Number.parseFloat(css[name]); return Number.isFinite(n) ? n : 0; };
    const pl=number('paddingLeft'), pr=number('paddingRight'), pt=number('paddingTop'), pb=number('paddingBottom');
    const bl=number('borderLeftWidth'), br=number('borderRightWidth'), bt=number('borderTopWidth'), bb=number('borderBottomWidth');
    let width=Number.parseFloat(css.width), height=Number.parseFloat(css.height);
    if (css.boxSizing === 'border-box') { width -= pl+pr+bl+br; height -= pt+pb+bt+bb; }
    if (![width,height].every(n=>Number.isFinite(n)&&n>=0&&n<10000000)) return null;
    const vertical=/^(vertical|sideways)-/.test(css.writingMode);
    const size=(w,h)=>Object.freeze({inlineSize:vertical?h:w,blockSize:vertical?w:h});
    const rect=new DOMRectReadOnly(pl,pt,width,height);
    return Object.freeze({target,contentRect:rect,
      contentBoxSize:Object.freeze([size(width,height)]),
      borderBoxSize:Object.freeze([size(width+pl+pr+bl+br,height+pt+pb+bt+bb)])});
  };
  class InitialBodyObserver extends NativeObserver {
    constructor(callback) {
      if (typeof callback !== 'function') { super(callback); return; }
      let state;
      super((entries,observer)=>{
        if (state && entries.some(entry=>entry.target===document.body)) {
          state.nativeBodySeen=true; cancel(state); report.nativeBodyDeliveries++;
        }
        callback(entries,observer);
      });
      state={callback,observer:this,target:null,timer:null,nativeBodySeen:false,seeded:false};
      states.set(this,state);
    }
    observe(target,options) {
      const result=super.observe(target,options), state=states.get(this);
      if (target===document.body) report.bodyObserveRequests=Math.min(100000,report.bodyObserveRequests+1);
      if (!state || state.seeded || state.timer!==null || target!==document.body
          || (options?.box && options.box!=='content-box') || Date.now()>=report.expiresAt
          || document.visibilityState!=='hidden' || delivered>=256 || pending.size>=256) return result;
      state.target=target; state.nativeBodySeen=false;
      state.timer=setTimeout(()=>{
        pending.delete(state.timer);state.timer=null;
        if (state.target!==target || state.nativeBodySeen || state.seeded
            || Date.now()>=report.expiresAt || document.visibilityState!=='hidden' || delivered>=256) return;
        const entry=measureBody(target);
        if (!entry) {report.skipped++;return;}
        state.seeded=true;delivered++;report.initialBodyDeliveries++;
        // Supplemental initial delivery only. Later native notifications remain
        // native and are not suppressed or fabricated by this compatibility shim.
        state.callback([entry],state.observer);
      },50);
      pending.add(state.timer);
      return result;
    }
    unobserve(target) {
      const result=super.unobserve(target),state=states.get(this);
      if (state && state.target===target) {state.target=null;cancel(state);}
      return result;
    }
    disconnect() {
      const result=super.disconnect(),state=states.get(this);
      if (state) {state.target=null;cancel(state);}
      return result;
    }
  }
  window.ResizeObserver=InitialBodyObserver;
  report.installed=window.ResizeObserver===InitialBodyObserver;
  const restore=()=>{
    report.pendingAtRestore=pending.size;
    for (const timer of pending) clearTimeout(timer);pending.clear();
    if (window.ResizeObserver===InitialBodyObserver) window.ResizeObserver=NativeObserver;
    report.restored=window.ResizeObserver===NativeObserver;
    window.removeEventListener('pagehide',restore);
  };
  window.addEventListener('pagehide',restore,{once:true});
  setTimeout(restore,10000);
})();
