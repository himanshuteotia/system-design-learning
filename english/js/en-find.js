// 🔍 Find: one search box for the whole English site — "How do I say…?" at work.
// Searches phrasebook phrases, email templates, lessons, connectors, words, phrasal verbs and idioms at once.
// Open it with the 🔍 button in the top bar or the "/" key.
// Type in Hindi (देवनागरी) to search the Hindi meanings: छुट्टी → leave, annual leave, sick leave…
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;

  // everyday words people type → words that appear in the content
  const ALSO = {
    late: ['delay', 'late', 'behind'], delay: ['delay', 'late'], sorry: ['sorry', 'apologise', 'apologize', 'apology'], apologise: ['sorry', 'apology'], apologize: ['sorry', 'apology'],
    help: ['help', 'hand', 'support'], disagree: ['disagree', 'not sure', 'concern', 'see it differently'], agree: ['agree', 'exactly', 'point'],
    leave: ['leave', 'holiday', 'day off', 'sick'], sick: ['sick', 'unwell', 'leave'], holiday: ['holiday', 'leave', 'day off', 'out of office'],
    remind: ['remind', 'follow up', 'chase'], 'follow up': ['follow up', 'remind', 'chase'], no: ['say no', 'can’t', 'unable', 'decline'],
    thanks: ['thank', 'appreciate'], thank: ['thank', 'appreciate'], meeting: ['meeting', 'call', 'agenda'], interrupt: ['interrupt', 'sorry to', 'jump in'],
    repeat: ['repeat', 'say that again', 'didn’t catch', 'pardon'], understand: ['understand', 'catch', 'clarify', 'mean'], explain: ['explain', 'clarify', 'mean'],
    deadline: ['deadline', 'by friday', 'extension', 'due'], bug: ['bug', 'issue', 'error', 'incident'], update: ['update', 'status', 'progress'],
  };
  const STOP = new Set(['say', 'ask', 'for', 'the', 'and', 'how', 'can', 'what', 'tell', 'want', 'need', 'someone', 'politely', 'didn\'t', 'don\'t']);
  const HI_QUICK = ['छुट्टी', 'देर', 'माफ़ी', 'मदद', 'रुकावट', 'मंज़ूरी', 'टालना', 'जल्दी', 'असहमति'];
  const QUICK = ['late / delay', 'say sorry', 'ask for help', 'disagree politely', 'follow up', 'ask for leave', 'didn’t understand', 'interrupt'];

  const norm = (t) => en.strip(String(t || '')).toLowerCase().replace(/[’‘]/g, "'");
  // Hindi: ignore the nukta dot and chandrabindu, so ज़रूरी = जरूरी and हाँ = हां
  const isHindi = (t) => /[\u0900-\u097F]/.test(t);
  const hiNorm = (t) => String(t || '').replace(/\u093C/g, '').replace(/\u0901/g, '\u0902').replace(/[()“”"'—–,.;:!?।]/g, ' ').replace(/\s+/g, ' ').trim();
  const HI_STOP = new Set(['का', 'की', 'के', 'में', 'से', 'है', 'हैं', 'और', 'को', 'पर', 'कि', 'एक', 'यह', 'वह', 'भी', 'तो', 'ही', 'या', 'जो', 'मैं', 'मुझे']);
  // raw Hindi for an item (ignores the on/off setting, so search always works)
  const hiWord = (w) => (en.hi || {})[w.id] || (en.hiPhrasal || {})[w.w] || (en.hiIdiom || {})[w.w] || (en.hiConn || {})[w.w] || '';
  const terms = (q) => {
    const base = norm(q).replace(/[^a-z' /-]/g, ' ').trim();
    if (!base) return [];
    const out = new Set([base]);
    base.split(/\s*\/\s*|\s+/).forEach((w) => {
      if (w.length > 2 && !STOP.has(w)) out.add(w);
      (ALSO[w] || []).forEach((x) => out.add(norm(x)));
    });
    (ALSO[base] || []).forEach((x) => out.add(norm(x)));
    return [...out].filter((x) => x.length > 1);
  };

  // build one flat index the first time the box is opened
  let INDEX = null;
  const index = () => {
    if (INDEX) return INDEX;
    const D = en.data, out = [];
    (D.situations || []).forEach((s) => (s.groups || []).forEach((g) => (g.items || []).forEach(([p, reg, note]) =>
      out.push({ k: 'phrase', e: s.e, t: p, sub: `${s.title} · ${g.h}`, hay: norm(p + ' ' + g.h + ' ' + s.title + ' ' + (note || '')), say: p, href: '#/phrases/' + s.id, hi: [(en.hiSit || {})[s.id + '|' + g.h], (en.hiSit || {})[s.id]].filter(Boolean).join(' · ') }))));
    (D.sayit || []).forEach((x) => out.push({ k: 'sayit', e: '🇮🇳', t: x.e, sub: x.w || '', hay: norm(x.e + ' ' + (x.x || '')), say: x.e, href: '#/sayit', hi: x.h }));
    (D.templates || []).forEach((t) => out.push({ k: 'template', e: t.e, t: t.title, sub: t.when, hay: norm(t.title + ' ' + t.when + ' ' + t.cat + ' ' + t.body), href: '#/templates/' + t.id, hi: (en.hiTpl || {})[t.id] || '' }));
    en.lessons.forEach((l) => out.push({ k: 'lesson', e: l.e, t: l.title, sub: l.sub, hay: norm(l.title + ' ' + l.sub + ' ' + (l.keywords || []).join(' ')), href: '#/l/' + l.id, hi: [l.hi, l.hiRem].filter(Boolean).join(' · ') }));
    (D.connectors || []).forEach((c) => out.push({ k: 'connector', e: '🔗', t: c.w, sub: c.ex, hay: norm(c.w + ' ' + c.ex), say: c.ex, hi: (en.hiConn || {})[c.fn === 'spoken' && en.hiConn['spoken:' + c.w] ? 'spoken:' + c.w : c.w] || '' }));
    en.words.forEach((w) => out.push({ k: 'word', e: '📚', t: w.w, sub: w.m, hay: norm(w.w + ' ' + w.m), word: w, hi: hiWord(w) }));
    (D.phrasal || []).forEach((p) => out.push({ k: 'phrasal', e: '🧩', t: p.v, sub: p.m, hay: norm(p.v + ' ' + p.m), say: p.ex, hi: (en.hiPhrasal || {})[p.v] || '' }));
    (D.idioms || []).forEach((x) => out.push({ k: 'idiom', e: '💡', t: x.i, sub: x.m, hay: norm(x.i + ' ' + x.m), say: x.ex, hi: (en.hiIdiom || {})[x.i] || '' }));
    // tools (All tools list), From-Hindi rows, reply practice, sounds and tech-word pronunciation
    (en.MENU || []).forEach(([, items]) => items.forEach(([e, name, href, when]) => out.push({ k: 'tool', e, t: name, sub: when, hay: norm(name + ' ' + when), href })));
    Object.entries(en.HINDI_MAPS || {}).forEach(([key, m]) => m.rows.forEach((r) => out.push({ k: 'hindimap', e: m.e, t: r.e, sub: `${r.tense} · not: ${r.x}`, hay: norm(r.e + ' ' + r.x + ' ' + r.tense + ' ' + m.t), say: r.e, href: '#/fromhindi/' + key, hi: r.hp + ' · ' + r.hx })));
    (en.REPLIES || []).forEach((r) => out.push({ k: 'reply', e: r.e, t: r.msg, sub: `${r.from} · model: ${r.model.split(/(?<=[.!?])\s/)[0]}`, hay: norm(r.msg + ' ' + r.model + ' ' + r.keys.join(' ') + ' reply'), href: '#/reply/' + r.id, hi: r.hiMsg + ' · ' + r.plan }));
    (en.HEAR || []).forEach((m) => out.push({ k: 'reply', e: '🎧', t: `${m.kind}: ${m.who}`, sub: m.text.slice(0, 90) + '…', hay: norm(m.text + ' ' + m.kind + ' voice message listen'), href: '#/hear/' + m.id, hi: m.hi }));
    (en.SOUNDS_HI || []).forEach((g) => out.push({ k: 'sound', e: g.e, t: g.t, sub: g.tip, hay: norm(g.t + ' ' + g.tip + ' ' + g.words.join(' ') + ' pronunciation pronounce sound'), href: '#/hindisounds', hi: g.hi }));
    (en.TECH_WORDS || []).forEach((x) => out.push({ k: 'sound', e: '💻', t: `${x.w} — say /${x.sp}/`, sub: 'How to say this tech word', hay: norm(x.w + ' pronunciation pronounce say'), say: x.say || x.w, href: '#/hindisounds', hi: x.hi }));
    out.forEach((it) => { if (it.hi) it.hiN = ' ' + hiNorm(it.hi) + ' '; });
    return (INDEX = out);
  };
  const GROUPS = [['tool', '🧰 Tools'], ['sayit', '🇮🇳 Say it in English'], ['hindimap', '🇮🇳 From Hindi (tense, से / में, a / the)'], ['reply', '💬 Reply & 🎧 voice messages'], ['sound', '🔊 How to say it'], ['phrase', '💬 Phrases you can say'], ['template', '✉️ Email & message templates'], ['lesson', '🧭 Lessons'], ['connector', '🔗 Connectors'], ['word', '📚 Words'], ['phrasal', '🧩 Phrasal verbs'], ['idiom', '💡 Idioms']];
  const PER = { tool: 3, hindimap: 3, reply: 3, sound: 4, sayit: 4, phrase: 8, template: 4, lesson: 4, connector: 4, word: 6, phrasal: 4, idiom: 3 };

  // Hindi query: match the Hindi meanings. Every important word must appear; the whole phrase scores most.
  const searchHindi = (q) => {
    const qn = hiNorm(q);
    const toks = qn.split(' ').filter((t) => t.length > 1 && !HI_STOP.has(t));
    if (!toks.length) return [];
    const scored = [];
    index().forEach((it) => {
      if (!it.hiN) return;
      const hits = toks.filter((t) => it.hiN.includes(t)).length;
      if (!hits) return;
      // whole-word hits rank above parts of longer words; a meaning that STARTS with the query is the main sense
      const whole = toks.filter((t) => it.hiN.includes(' ' + t + ' ')).length;
      scored.push([hits, hits * 2 + whole * 2 + (it.hiN.includes(qn) ? 3 : 0) + (it.hiN.startsWith(' ' + qn) ? 4 : 0) - it.hiN.length / 200, it]);
    });
    // all words found if possible; otherwise the best partial matches
    const best = Math.max(0, ...scored.map((x) => x[0]));
    return scored.filter((x) => x[0] === best).sort((a, b) => b[1] - a[1]).map((x) => x[2]);
  };

  const search = (q) => {
    if (isHindi(q)) return searchHindi(q);
    // whole words only (late ≠ later), but allow simple endings: delay → delays / delayed
    const ts = terms(q).map((t) => new RegExp('(^|[^a-z])' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(s|es|d|ed|ing)?($|[^a-z])'));
    if (!ts.length) return [];
    const scored = [];
    index().forEach((it) => {
      let s = 0;
      ts.forEach((re, i) => { if (re.test(it.hay)) s += (i === 0 ? 3 : 1) + (re.test(norm(it.t)) ? 2 : 0); });
      if (s) scored.push([s, it]);
    });
    return scored.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  };

  en.find = (start) => {
    const open = document.querySelector('.find-in');
    if (open) { open.focus(); return; } // already open
    const input = h('input', { class: 'search find-in', type: 'search', placeholder: 'How do I say…? English or हिंदी: late, follow up, छुट्टी, रुकावट', autocomplete: 'off', value: start || '' });
    const res = h('div', { class: 'find-res' });
    let close;
    const go = (href) => { close(); location.hash = href; };
    const paint = () => {
      res.innerHTML = '';
      const q = input.value.trim();
      if (!q) {
        const chip = (x) => h('button', { class: 'fchip', type: 'button', onclick: () => { input.value = x; paint(); input.focus(); } }, x);
        res.append(h('p', { class: 'small muted' }, 'Common situations at work:'), h('div', { class: 'chipset' }, QUICK.map(chip)),
          h('p', { class: 'small muted', style: { marginTop: '10px' } }, 'Or type in Hindi — हिंदी में लिखो, अंग्रेज़ी शब्द पाओ:'), h('div', { class: 'chipset' }, HI_QUICK.map(chip)));
        return;
      }
      const all = search(q);
      const hiQ = isHindi(q);
      if (!all.length) { res.append(h('p', { class: 'muted' }, hiQ ? 'कुछ नहीं मिला। एक आसान शब्द लिखो, जैसे “छुट्टी” या “देर”।' : 'Nothing found. Try one simple word, like “late” or “meeting”.')); return; }
      GROUPS.forEach(([k, title]) => {
        const items = all.filter((x) => x.k === k).slice(0, PER[k]);
        if (!items.length) return;
        res.append(h('div', { class: 'find-g' }, h('div', { class: 'mini-title' }, title), items.map((it) => h('div', { class: 'find-item' },
          it.say ? en.spk(it.say) : h('span', { class: 'fi-e' }, it.e),
          h('div', { class: 'fi-body', onclick: () => (it.word ? (close(), en.wordModal(it.word)) : it.href ? go(it.href) : null), style: it.word || it.href ? { cursor: 'pointer' } : null },
            h('b', null, it.t), h('div', { class: 'small muted' }, it.sub), hiQ && it.hi ? h('div', { class: 'hi-m small', lang: 'hi' }, h('span', { class: 'hi-tag' }, 'हिंदी'), ' ', it.hi) : null),
          it.k === 'phrase' ? h('button', { class: 'btn fi-copy', type: 'button', title: 'Copy', onclick: (ev) => { navigator.clipboard && navigator.clipboard.writeText(it.t); ev.target.textContent = '✓'; } }, '📋') : null))));
      });
    };
    input.addEventListener('input', paint);
    close = en.modal(h('div', { class: 'find-box' }, h('h2', null, '🔍 Find'), input, res));
    paint();
    setTimeout(() => input.focus(), 30);
    en.mark('find');
  };

  // top-bar button + "/" shortcut
  document.addEventListener('DOMContentLoaded', () => {
    const right = document.querySelector('.top-right');
    if (right) right.prepend(h('button', { class: 'icon-btn', type: 'button', title: 'Find a phrase, template, lesson or word ( / )', onclick: () => en.find() }, '🔍'));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (document.querySelector('.modal-back')) return;
    e.preventDefault();
    en.find();
  });
})(window.SD);
