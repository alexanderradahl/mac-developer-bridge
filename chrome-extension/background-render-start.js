// One guarded navigation: observe native rendering callbacks, or explicitly
// allow bounded timer delivery of queued rAF callbacks while the tab is hidden.
// Never changes visibility or permissions, supplies trusted input, or reads app internals.
(() => {
  'use strict';
  const key = Symbol.for('macDeveloperBridge.renderSeed.v1');
  let marker;
  try { marker = JSON.parse(window.name); } catch { return; }
  if (!marker || marker.type !== 'mdb-render-seed-v1'
      || !/^[a-f0-9-]{36}$/.test(marker.nonce || '')
      || typeof marker.previousName !== 'string' || marker.previousName.length > 65536
      || typeof marker.expectedUrl !== 'string'
      || !['observe', 'timer-fallback'].includes(marker.mode)) return;
  window.name = marker.previousName;
  if (window.top !== window || location.href !== marker.expectedUrl || window[key]) return;
  const NativeRAF = window.requestAnimationFrame, NativeCancel = window.cancelAnimationFrame;
  const NativeIO = window.IntersectionObserver, NativeRO = window.ResizeObserver;
  const report = { nonce: marker.nonce, mode: marker.mode, installed: false, restored: false,
    requested: 0, nativeDelivered: 0, timerDelivered: 0, canceled: 0, pendingAtRestore: 0,
    intersectionObservers: 0, intersectionObservations: 0, intersectionDeliveries: 0,
    intersectionSeeded: 0, intersectionSkipped: 0, intersectionSamples: [],
    resizeObservers: 0, resizeObservations: 0, resizeDeliveries: 0,
    expiresAt: Date.now() + 10000, visibilityAtStart: document.visibilityState };
  Object.defineProperty(window, key, { value: report, configurable: true });
  if (document.visibilityState !== 'hidden' || typeof NativeRAF !== 'function'
      || typeof NativeCancel !== 'function') {
    report.reason = 'visible-or-native-unavailable'; report.restored = true; return;
  }
  const pending = new Map(), intersectionStates = new Set(), bump = name => { report[name] = Math.min(100000, report[name] + 1); };
  let stopped = false, cleanupTimer, trackedIntersections = 0;
  function finish(id, source, timestamp) {
    const state = pending.get(id);
    if (!state) return;
    pending.delete(id);
    if (state.timer !== null) clearTimeout(state.timer);
    if (source === 'timer') NativeCancel.call(window, id);
    bump(source === 'timer' ? 'timerDelivered' : 'nativeDelivered');
    state.callback.call(window, timestamp);
  }
  function request(callback) {
    if (typeof callback !== 'function') return NativeRAF.call(window, callback);
    bump('requested');
    if (stopped || pending.size >= 256) return NativeRAF.call(window, callback);
    const id = NativeRAF.call(window, timestamp => finish(id, 'native', timestamp));
    const state = { callback, timer: null };
    pending.set(id, state);
    if (marker.mode === 'timer-fallback' && report.timerDelivered < 256) {
      state.timer = setTimeout(() => {
        state.timer = null;
        if (!stopped && Date.now() < report.expiresAt && document.visibilityState === 'hidden'
            && report.timerDelivered < 256) finish(id, 'timer', performance.now());
      }, 80);
    }
    return id;
  }
  function cancel(id) {
    const state = pending.get(id);
    if (state) { if (state.timer !== null) clearTimeout(state.timer); pending.delete(id); bump('canceled'); }
    return NativeCancel.call(window, id);
  }
  // Only ordinary viewport-root observers with measured, unclipped or rectangular
  // overflow geometry are eligible. Visibility tracking and custom roots remain native.
  function sampleIntersection(reason, observer, target, extra = {}) {
    if (report.intersectionSamples.length < 20) {
      const node = e => e ? {tag:String(e.tagName||'').slice(0,40),id:String(e.id||'').slice(0,80)} : null;
      report.intersectionSamples.push({reason,target:node(target),root:node(observer.root),rootMargin:String(observer.rootMargin||'').slice(0,120),...extra});
    }
    return null;
  }
  function intersectionEntry(observer, target) {
    if (observer.root != null) return sampleIntersection('custom-root',observer,target);
    if (observer.trackVisibility === true) return sampleIntersection('track-visibility',observer,target);
    if (target.ownerDocument !== document || !target.isConnected) return sampleIntersection('disconnected-or-other-document',observer,target);
    if (observer.scrollMargin && !/^0px(?: 0px){0,3}$/.test(observer.scrollMargin)) return sampleIntersection('scroll-margin',observer,target);
    const width = document.documentElement.clientWidth, height = document.documentElement.clientHeight;
    if (!(width > 0 && height > 0)) return null;
    const parts = (observer.rootMargin || '0px 0px 0px 0px').split(/\s+/);
    if (parts.length !== 4 || parts.some(v => !/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:px|%)$/.test(v))) return null;
    const margins = parts.map(v => parseFloat(v) * (v.endsWith('%') ? width / 100 : 1));
    const root = new DOMRectReadOnly(-margins[3], -margins[0], Math.max(0,width+margins[1]+margins[3]), Math.max(0,height+margins[0]+margins[2]));
    const box = target.getBoundingClientRect();
    if (![box.x,box.y,box.width,box.height].every(Number.isFinite)) return null;
    let left=Math.max(box.left,root.left), top=Math.max(box.top,root.top), right=Math.min(box.right,root.right), bottom=Math.min(box.bottom,root.bottom);
    let visible=target.getClientRects().length>0, parent=target.parentElement, depth=0;
    const clipping=[];
    while (parent && parent !== document.documentElement) {
      if (++depth > 64) return null;
      const css=getComputedStyle(parent);
      // CSS Overflow: the first HTML body propagates its overflow to the
      // viewport when html has visible overflow. Its own zero-height box is
      // then not a clip. The viewport was already included in rootBounds.
      if (parent===document.body && parent.parentElement===document.documentElement) {
        const htmlStyle=getComputedStyle(document.documentElement);
        if (htmlStyle.overflowX==='visible' && htmlStyle.overflowY==='visible'
            && (!htmlStyle.contain || htmlStyle.contain==='none')
            && (!css.contain || css.contain==='none') && css.display!=='none') {
          parent=parent.parentElement;continue;
        }
      }
      if ((css.clipPath && css.clipPath !== 'none') || (css.transform && css.transform !== 'none')) return sampleIntersection('ancestor-style',observer,target,{ancestorTag:parent.tagName,ancestorId:String(parent.id||'').slice(0,80),transform:css.transform,clipPath:css.clipPath});
      if (['hidden','clip','scroll','auto'].includes(css.overflowX) || ['hidden','clip','scroll','auto'].includes(css.overflowY)) {
        const r=parent.getBoundingClientRect(), x=r.left+parent.clientLeft, y=r.top+parent.clientTop;
        if(clipping.length<6)clipping.push({tag:parent.tagName,id:String(parent.id||"" ).slice(0,80),display:css.display,x:r.x,y:r.y,width:r.width,height:r.height,clientWidth:parent.clientWidth,clientHeight:parent.clientHeight,overflowX:css.overflowX,overflowY:css.overflowY});
        if (['hidden','clip','scroll','auto'].includes(css.overflowX)) {left=Math.max(left,x);right=Math.min(right,x+parent.clientWidth);}
        if (['hidden','clip','scroll','auto'].includes(css.overflowY)) {top=Math.max(top,y);bottom=Math.min(bottom,y+parent.clientHeight);}
      }
      parent=parent.parentElement;
    }
    const intersects=visible && right>=left && bottom>=top;
    if (/continuation|item-section/i.test(target.tagName||'')) sampleIntersection('measured',observer,target,{x:box.x,y:box.y,width:box.width,height:box.height,viewportWidth:width,viewportHeight:height,intersects,visible,clipping});
    const rect=intersects ? new DOMRectReadOnly(left,top,Math.max(0,right-left),Math.max(0,bottom-top)) : new DOMRectReadOnly(0,0,0,0);
    const area=box.width*box.height;
    return Object.freeze({time:performance.now(),target,rootBounds:root,boundingClientRect:box,intersectionRect:rect,
      isIntersecting:intersects,intersectionRatio:area>0 ? Number((rect.width*rect.height/area).toFixed(4)) : (intersects?1:0)});
  }
  function sameIntersection(a,b) {
    return a.isIntersecting===b.isIntersecting && a.intersectionRatio===b.intersectionRatio
      && ['boundingClientRect','intersectionRect','rootBounds'].every(k=>a[k]&&b[k]&&['x','y','width','height'].every(n=>a[k][n]===b[k][n]));
  }
  function queueIntersection(state) {
    if (stopped || marker.mode !== 'timer-fallback' || state.timer !== null || report.intersectionSeeded >= 256) return;
    state.timer=setTimeout(()=>{
      state.timer=null;
      if (stopped || Date.now()>=report.expiresAt || document.visibilityState!=='hidden') return;
      const entries=[];
      for (const [target,item] of state.targets) {
        if (item.seeded || item.nativeSeen || report.intersectionSeeded>=256) continue;
        const entry=intersectionEntry(state.observer,target);
        if (!entry) {item.seeded=true;bump('intersectionSkipped');continue;}
        item.seeded=true;item.entry=entry;entries.push(entry);bump('intersectionSeeded');
      }
      if (entries.length) state.callback.call(state.observer,entries,state.observer);
    },80);
  }
  class ObservedIO extends (NativeIO || class {}) {
    constructor(callback, options) {
      if (typeof callback !== 'function') { super(callback, options); return; }
      let state;
      super((entries, observer) => {
        bump('intersectionDeliveries');
        const filtered=entries.filter(entry=>{
          const item=state?.targets.get(entry.target);
          if (!item) return true;
          const duplicate=!item.nativeSeen && item.entry && sameIntersection(item.entry,entry);
          item.nativeSeen=true;return !duplicate;
        });
        if (filtered.length) callback.call(observer,filtered,observer);
      }, options);
      state={observer:this,callback,targets:new Map(),timer:null};thisStates.set(this,state);
      if (intersectionStates.size<256) intersectionStates.add(state);
      bump('intersectionObservers');
    }
    observe(target) {
      const result=super.observe(target);bump('intersectionObservations');
      const state=thisStates.get(this);
      if (!stopped && intersectionStates.has(state) && trackedIntersections<256 && !state.targets.has(target)) {
        state.targets.set(target,{seeded:false,nativeSeen:false,entry:null});trackedIntersections++;queueIntersection(state);
      }
      return result;
    }
    unobserve(target) {const result=super.unobserve(target);if(thisStates.get(this)?.targets.delete(target))trackedIntersections--;return result;}
    disconnect() {const result=super.disconnect(),state=thisStates.get(this);if(state){trackedIntersections-=state.targets.size;state.targets.clear();if(state.timer!==null)clearTimeout(state.timer);state.timer=null;}return result;}
  }
  const thisStates=new WeakMap();
  class ObservedRO extends (NativeRO || class {}) {
    constructor(callback) {
      if (typeof callback !== 'function') { super(callback); return; }
      super((entries, observer) => { bump('resizeDeliveries'); callback(entries, observer); });
      bump('resizeObservers');
    }
    observe(target, options) { const result = super.observe(target, options); bump('resizeObservations'); return result; }
  }
  function restore() {
    if (stopped) return;
    stopped = true; report.pendingAtRestore = pending.size;
    for (const state of pending.values()) if (state.timer !== null) { clearTimeout(state.timer); state.timer = null; }
    for (const state of intersectionStates) {if(state.timer!==null)clearTimeout(state.timer);state.timer=null;}
    // Pending native registrations remain valid. Their original IDs can still be
    // canceled after restoration; no timed callbacks survive the bounded window.
    if (window.requestAnimationFrame === request) window.requestAnimationFrame = NativeRAF;
    if (window.cancelAnimationFrame === cancel) window.cancelAnimationFrame = NativeCancel;
    if (window.IntersectionObserver === ObservedIO) window.IntersectionObserver = NativeIO;
    if (window.ResizeObserver === ObservedRO) window.ResizeObserver = NativeRO;
    report.restored = window.requestAnimationFrame === NativeRAF && window.cancelAnimationFrame === NativeCancel
      && window.IntersectionObserver === NativeIO && window.ResizeObserver === NativeRO;
    clearTimeout(cleanupTimer);
    window.removeEventListener('pagehide', restore);
    document.removeEventListener('visibilitychange', onVisibility);
  }
  function onVisibility() { if (document.visibilityState !== 'hidden') restore(); }
  window.requestAnimationFrame = request; window.cancelAnimationFrame = cancel;
  if (typeof NativeIO === 'function') window.IntersectionObserver = ObservedIO;
  if (typeof NativeRO === 'function') window.ResizeObserver = ObservedRO;
  report.installed = window.requestAnimationFrame === request && window.cancelAnimationFrame === cancel;
  window.addEventListener('pagehide', restore, { once: true });
  document.addEventListener('visibilitychange', onVisibility);
  cleanupTimer = setTimeout(restore, 10000);
})();
