// Tap-a-word: double-click (or long-press on a phone) any word on any English page to see its meaning,
// hear it and add it to your flashcards — without leaving the page.
// Looks in the word bank (with simple -s / -ed / -ing forms), phrasal verbs, connectors and idioms.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const D = () => en.data;

  // ---------- find a selection in the data ----------
  const clean = (t) => t.toLowerCase().replace(/[’‘`]/g, "'").replace(/^[^a-z]+|[^a-z]+$/g, '').replace(/\s+/g, ' ');
  // base forms to try: works → work, studies → study, planned → plan, making → make
  const forms = (w) => {
    const out = [w];
    const add = (x) => { if (x && x.length > 2 && !out.includes(x)) out.push(x); };
    if (/ies$/.test(w)) add(w.slice(0, -3) + 'y');
    if (/es$/.test(w)) add(w.slice(0, -2));
    if (/s$/.test(w)) add(w.slice(0, -1));
    if (/ied$/.test(w)) add(w.slice(0, -3) + 'y');
    if (/ed$/.test(w)) { add(w.slice(0, -2)); add(w.slice(0, -1)); if (/(.)\1ed$/.test(w)) add(w.slice(0, -3)); }
    if (/ing$/.test(w)) { add(w.slice(0, -3)); add(w.slice(0, -3) + 'e'); if (/(.)\1ing$/.test(w)) add(w.slice(0, -4)); }
    if (/er$/.test(w)) add(w.slice(0, -2));
    if (/ly$/.test(w)) add(w.slice(0, -2));
    return out;
  };
  // phrasal verbs: try every form of the first word, keep the particle ("set up", "sets up", "setting up")
  const multi = (t) => {
    const [first, ...rest] = t.split(' ');
    return forms(first).map((f) => [f, ...rest].join(' '));
  };
  en.lookup = (raw) => {
    const t = clean(raw);
    if (!t) return null;
    for (const f of t.includes(' ') ? multi(t) : forms(t)) {
      const w = en.word(f);
      if (w) return { kind: 'word', w };
      const pv = (D().phrasal || []).find((p) => clean(p.v) === f);
      if (pv) return { kind: 'phrasal', title: pv.v, tag: 'phrasal verb', m: pv.m, ex: pv.ex, pv };
    }
    const cn = (D().connectors || []).find((c) => c.w.split(/\s*\/\s*/).map(clean).includes(t));
    if (cn) return { kind: 'connector', title: cn.w, tag: 'connector', m: cn.g, ex: cn.ex, conn: cn };
    const id = (D().idioms || []).find((x) => clean(x.i) === t); // clean both sides: data uses ’, selections may use '
    if (id) return { kind: 'idiom', title: id.i, tag: 'idiom', m: id.m, ex: id.ex, idm: id };
    // one word of a grammar term ("participle" → "past participle"): shortest term that contains it
    if (!t.includes(' ') && t.length >= 4) {
      const re = new RegExp('(^| )(' + forms(t).join('|') + ')( |$)');
      const part = en.words.filter((w) => w.topic === 'grammar' && w.w.includes(' ') && re.test(w.w.toLowerCase())).sort((a, b) => a.w.length - b.w.length)[0];
      if (part) return { kind: 'word', w: part };
    }
    return null;
  };

  // ---------- 🔎 what you looked up (sd-en-lookups, newest first, max 200) ----------
  // Daily 10 teaches these words first: they come from YOUR reading, so they matter to you.
  en.lookups = {
    all() { return SD.store.get('en-lookups', []); },
    add(hit) {
      const key = hit.kind === 'word' ? 'w:' + hit.w.id : hit.kind + ':' + hit.title;
      const a = this.all().filter((x) => x.key !== key);
      const old = this.all().find((x) => x.key === key);
      a.unshift({ key, at: Date.now(), n: (old ? old.n : 0) + 1 });
      SD.store.set('en-lookups', a.slice(0, 200));
    },
    // word-bank words you looked up, newest first
    words() { return this.all().filter((x) => x.key.startsWith('w:')).map((x) => en.word(x.key.slice(2))).filter(Boolean); },
    clear() { SD.store.set('en-lookups', []); },
  };

  // ---------- popup ----------
  let pop = null;
  const close = () => { if (pop) { pop.remove(); pop = null; } };
  function show(text, rect) {
    close();
    const hit = en.lookup(text);
    const word = clean(text);
    let body;
    if (hit && hit.kind === 'word') {
      const w = hit.w;
      body = [
        h('div', { class: 'lk-top' }, h('b', null, w.w), en.spk(w.w, { slow: true }), en.lvlChip(w.lvl)),
        h('div', { class: 'small muted' }, [w.ipa, w.pos].filter(Boolean).join(' · ')),
        h('div', { class: 'lk-m' }, w.m),
        en.hiLine ? en.hiLine(w.id) : null,
        w.ex ? h('div', { class: 'small lk-ex' }, '“', w.ex, '”') : null,
        h('div', { class: 'w-row' }, en.starBtn(w.id), h('button', { class: 'btn', type: 'button', onclick: () => { close(); en.wordModal(w); } }, 'More ›')),
      ];
    } else if (hit) {
      body = [
        h('div', { class: 'lk-top' }, h('b', null, hit.title), en.spk(hit.title, { slow: true }), h('span', { class: 'kw-chip' }, hit.tag)),
        h('div', { class: 'lk-m', html: hit.m }),
        hit.conn && en.connHiLine ? en.connHiLine(hit.conn) : null,
        hit.pv && en.phrasalHiLine ? en.phrasalHiLine(hit.pv) : null,
        hit.idm && en.idiomHiLine ? en.idiomHiLine(hit.idm) : null,
        hit.ex ? h('div', { class: 'small lk-ex' }, '“', hit.ex, '”') : null,
      ];
    } else {
      body = [
        h('div', { class: 'lk-top' }, h('b', null, word), en.spk(word, { slow: true })),
        h('div', { class: 'small muted' }, 'This word is not in our word bank yet.'),
        h('a', { class: 'btn', href: 'https://dictionary.cambridge.org/dictionary/english/' + encodeURIComponent(word), target: '_blank', rel: 'noopener' }, '📖 Cambridge Dictionary ↗'),
      ];
    }
    pop = h('div', { class: 'card lookup-pop', role: 'dialog' }, h('button', { class: 'icon-btn x', type: 'button', title: 'Close', onclick: close }, '✕'), ...body.filter(Boolean));
    document.body.append(pop);
    // place under the word, inside the screen
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    let left = Math.min(Math.max(8, rect.left + rect.width / 2 - pw / 2), innerWidth - pw - 8);
    let top = rect.bottom + 8;
    if (top + ph > innerHeight - 8) top = Math.max(8, rect.top - ph - 8);
    pop.style.left = left + scrollX + 'px';
    pop.style.top = top + scrollY + 'px';
    if (hit) { en.mark('lookup'); en.lookups.add(hit); }
  }

  // ---------- listen for word selections ----------
  const SKIP = 'input, textarea, select, button, .lookup-pop, .tok, .quiz-opt, .fill-q';
  function onSelect(ev) {
    if (ev.target.closest && ev.target.closest(SKIP)) return;
    setTimeout(() => {
      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : '';
      // 1–4 words of letters only: a word or a short phrase, not a paragraph
      if (!text || text.length > 40 || !/^[A-Za-z’'\- ]+$/.test(text) || text.split(/\s+/).length > 4) return;
      const r = sel.rangeCount ? sel.getRangeAt(0).getBoundingClientRect() : null;
      if (r && (r.width || r.height)) show(text, r);
    }, 10);
  }
  document.addEventListener('mouseup', onSelect);
  document.addEventListener('touchend', onSelect);
  document.addEventListener('mousedown', (e) => { if (pop && !pop.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  window.addEventListener('hashchange', close);

  // one-time tip, the first time a lesson is opened
  window.addEventListener('hashchange', () => {
    if (!/^#\/l\//.test(location.hash) || SD.store.get('en-lookup-tip')) return;
    SD.store.set('en-lookup-tip', 1);
    setTimeout(() => en.toast('💡 Tip: double-click any word (long-press on a phone) to see what it means.'), 800);
  });
})(window.SD);
