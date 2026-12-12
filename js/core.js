// Core helpers: tiny DOM builder, page lifecycle, animations, storage, router.
window.SD = {};
(function (SD) {
  'use strict';

  // ---------- DOM builders ----------
  function setAttrs(el, attrs, isSvg) {
    if (!attrs) return;
    for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') isSvg ? el.setAttribute('class', v) : (el.className = v);
      else if (k === 'style' && typeof v === 'object') {
        for (const p in v) { if (p.startsWith('--')) el.style.setProperty(p, v[p]); else el.style[p] = v[p]; }
      }
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  function addKids(el, kids) {
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
  }
  SD.h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    setAttrs(el, attrs, false); addKids(el, kids); return el;
  };
  SD.s = (tag, attrs, ...kids) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    setAttrs(el, attrs, true); addKids(el, kids); return el;
  };

  SD.sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------- Page lifecycle ----------
  // Anything a page starts (timers, loops) is stopped when you leave the page.
  let cleanups = [];
  let token = 0;
  SD.onLeave = (fn) => cleanups.push(fn);
  SD.every = (fn, ms) => { const id = setInterval(fn, ms); SD.onLeave(() => clearInterval(id)); return id; };
  SD.after = (fn, ms) => { const id = setTimeout(fn, ms); SD.onLeave(() => clearTimeout(id)); return id; };
  // alive() returns a checker: false once the user has moved to another page.
  SD.alive = () => { const t = token; return () => t === token; };
  function leave() {
    token++;
    cleanups.forEach((f) => { try { f(); } catch (e) { /* ignore */ } });
    cleanups = [];
  }

  // ---------- Flying "packets" between two elements ----------
  SD.center = (stage, el) => {
    const s = stage.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2 };
  };
  SD.fly = (stage, from, to, opts = {}) => {
    const a = from instanceof Element ? SD.center(stage, from) : from;
    const b = to instanceof Element ? SD.center(stage, to) : to;
    const p = SD.h('div', { class: 'packet ' + (opts.cls || '') }, opts.label || '');
    stage.append(p);
    const anim = p.animate(
      [
        { transform: `translate(${a.x}px, ${a.y}px) translate(-50%, -50%) scale(.6)`, opacity: 0.4 },
        { transform: `translate(${(a.x + b.x) / 2}px, ${(a.y + b.y) / 2}px) translate(-50%, -50%) scale(1)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${b.x}px, ${b.y}px) translate(-50%, -50%) scale(.9)`, opacity: 1 },
      ],
      { duration: opts.ms || 700, easing: 'ease-in-out', fill: 'forwards' }
    );
    return anim.finished.then(() => p.remove(), () => p.remove());
  };

  // ---------- Storage (safe even if localStorage is blocked) ----------
  SD.store = {
    get(k, d) {
      try { const v = localStorage.getItem('sd-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set(k, v) {
      try { localStorage.setItem('sd-' + k, JSON.stringify(v)); } catch (e) { /* ignore */ }
    },
  };

  SD.done = {
    all() { return SD.store.get('done', {}); },
    has(id) { return !!this.all()[id]; },
    toggle(id) {
      const d = this.all();
      if (d[id]) delete d[id]; else d[id] = Date.now();
      SD.store.set('done', d);
      SD.updatePill();
      return !!d[id];
    },
    count() { return SD.concepts.filter((c) => this.has(c.id)).length; },
  };

  SD.updatePill = () => {
    const pill = document.getElementById('progress-pill');
    if (pill) pill.textContent = `✓ ${SD.done.count()} / ${SD.concepts.length}`;
  };

  // ---------- Theme ----------
  function isDark() {
    const t = document.documentElement.dataset.theme;
    if (t) return t === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function toggleTheme() {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    SD.store.set('theme', next);
  }

  // ---------- Router ----------
  // #/            home
  // #/learn/dns   one concept lesson
  SD.pages = {};
  SD.render = () => {
    leave();
    const parts = (location.hash || '#/').replace(/^#\/?/, '').split('/');
    const page = parts[0] || 'home';
    const arg = parts[1] ? decodeURIComponent(parts[1]) : undefined;
    const app = document.getElementById('app');
    app.innerHTML = '';
    app.className = 'page-' + page;
    (SD.pages[page] || SD.pages.home)(app, arg);
    document.querySelectorAll('#nav a').forEach((a) => {
      a.classList.toggle('active', a.dataset.r === page || (page === 'learn' && a.dataset.r === 'path'));
    });
    window.scrollTo(0, 0);
  };

  window.addEventListener('hashchange', SD.render);
  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('theme-btn').addEventListener('click', toggleTheme);
    SD.updatePill();
    SD.render();
  });
})(window.SD);
