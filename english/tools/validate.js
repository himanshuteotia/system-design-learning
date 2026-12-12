// Content checker for the English section. Run from the repo root:
//   node english/tools/validate.js english/js/l-start.js english/js/en-vocab-1.js ...
// (no args = check every content file that index.html loads)
// Loads the engine in a stub browser, then each file, then checks shapes, ids and widget names.
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const ctx = {
  console, setTimeout, clearTimeout, Promise, Date, Math, JSON,
  document: { addEventListener() {}, getElementById() { return null; }, body: { append() {} } },
  localStorage: { getItem: () => null, setItem() {} },
  addEventListener() {},
};
ctx.window = ctx;
ctx.SD = { h: () => ({}), s: () => ({}), store: { get: (k, d) => d, set() {} }, pages: {} };
vm.createContext(ctx);
const load = (f) => vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
load(path.join(root, 'js/en-engine.js'));

let files = process.argv.slice(2);
if (!files.length) {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  files = [...html.matchAll(/src="(js\/(?:l-|en-vocab|en-wordlab|en-words|en-phrases|en-office|en-behave-data|en-readings|en-tests|en-hindi|en-simple|en-sayit-data|en-path|en-roleplay-data|en-check-hi|en-tense-hindi|en-sounds-hindi|en-standup|en-reply|en-hear|en-sayit\.js)[^"]*)"/g)].map((m) => path.join(root, m[1]));
}
const errs = [];
const err = (where, msg) => errs.push(`${where}: ${msg}`);
for (const f of files) {
  try { load(f); } catch (e) { err(f, 'LOAD FAILED ' + e.message); }
}

const en = ctx.SD.en;
const WIDGETS = ['sort', 'flip', 'bars', 'scale', 'match',
  'cefr-ladder', 'word-coverage', 'forgetting-curve', 'pos-tagger', 'sentence-builder',
  'ipa-chart', 'minimal-pairs', 'stress-tapper', 'ed-endings', 'connected-speech', 'intonation',
  'prep-pyramid', 'freq-scale', 'article-flow', 'countable-sort', 'comparatives', 'adj-order', 'question-builder',
  'tense-timeline', 'tense-machine', 'modal-scale', 'cond-explorer', 'passive-flip', 'reported-shift', 'gerund-inf',
  'word-builder', 'word-family', 'make-do', 'phrasal-particles', 'register-slider',
  'small-talk-sim', 'linker-map', 'email-builder', 'connector-lab', 'connector-map', 'update-builder',
  'tense-grid', 'tense-builder', 'tense-compare', 'tense-decider', 'tense-story', 'tense-signals', 'tense-freq', 'tense-drill', 'tense-email-fix', 'tense-order', 'tense-map',
  'ill-place', 'ill-motion', 'ill-time-span', 'ill-articles', 'ill-uncountable', 'ill-compare', 'ill-train', 'ill-mouth', 'ill-signs', 'ill-dial', 'ill-email', 'ill-standup', 'ill-meeting'];
const LV = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const TOPICS = ['everyday', 'people', 'feelings', 'home', 'food', 'travel', 'time', 'nature', 'health', 'work', 'business', 'tech', 'money', 'communication', 'thinking', 'describing', 'academic', 'society', 'office', 'dev', 'devops', 'project', 'meetings', 'career', 'grammar'];

function checkItem(where, it) {
  const t = it.t || 'mcq';
  if (t === 'mcq') { if (!Array.isArray(it.o) || typeof it.a !== 'number' || it.a < 0 || it.a >= it.o.length) err(where, 'mcq needs o[] and a valid index a'); if (!it.q) err(where, 'mcq needs q'); }
  else if (t === 'tf') { if (typeof it.a !== 'boolean' || !it.q) err(where, 'tf needs q and boolean a'); }
  else if (t === 'fill') { if (!/_{2,}/.test(it.q || '')) err(where, 'fill q needs a ___ blank'); if (!it.a || ![].concat(it.a).length) err(where, 'fill needs a'); if ((it.q.match(/_{2,}/g) || []).length > 1) err(where, 'fill has more than one blank'); }
  else if (t === 'order') { if (typeof [].concat(it.a)[0] !== 'string') err(where, 'order needs a sentence a'); else if ([].concat(it.a)[0].split(/\s+/).length > 16) err(where, 'order sentence too long (>16 words)'); }
  else if (t === 'fix') { if (!it.q || !it.a) err(where, 'fix needs q and a'); else if ([].concat(it.a).some((a) => en.same(a, it.q))) err(where, 'fix answer equals the question'); }
  else if (t === 'listen' || t === 'say') { if (!it.a) err(where, t + ' needs a'); }
  else err(where, 'unknown practice type ' + t);
}

// lessons
const ids = new Set();
const dialogRefs = [], pairRefs = [];
const missingWords = new Set();
en.lessons.forEach((l, k) => {
  const w = `lesson ${l.id || '#' + k}`;
  if (!l.id) err(w, 'missing id');
  if (ids.has(l.id)) err(w, 'duplicate id'); ids.add(l.id);
  if (!en.mods[l.mod]) err(w, 'unknown mod ' + l.mod);
  if (!LV.includes(l.lvl)) err(w, 'bad lvl ' + l.lvl);
  ['e', 'title', 'sub', 'plain', 'remember'].forEach((f) => { if (!l[f]) err(w, 'missing ' + f); });
  (l.w || []).forEach((x) => { if (!WIDGETS.includes(x.id)) err(w, 'unknown widget ' + x.id); if (x.id === 'small-talk-sim' && x.opts && x.opts.id) dialogRefs.push([w, x.opts.id]); if (x.id === 'minimal-pairs' && x.opts && x.opts.sets) x.opts.sets.forEach((id) => pairRefs.push([w, id])); });
  (l.rules || []).forEach((r, i) => { if (!r.t) err(w, `rule ${i} missing t`); });
  (l.mistakes || []).forEach((m, i) => { if (!Array.isArray(m) || m.length < 2) err(w, `mistake ${i} should be [wrong, right, why]`); });
  (l.phrases || []).forEach((p, i) => { if (!Array.isArray(p) || !p[0]) err(w, `phrase ${i} should be [text, use, reg]`); });
  if (l.dialog && !Array.isArray(l.dialog.lines)) err(w, 'dialog needs lines[]');
  [].concat(l.table || [], l.tables || []).forEach((t) => { if (!t.cols || !t.rows) err(w, 'table needs cols and rows'); else t.rows.forEach((r, i) => { if (r.length !== t.cols.length) err(w, `table "${t.title || ''}" row ${i} has ${r.length} cells, expected ${t.cols.length}`); }); });
  if (!l.practice || l.practice.length < 4) err(w, 'needs at least 4 practice items');
  (l.practice || []).forEach((it, i) => checkItem(`${w} practice ${i}`, it));
});

// words
en.words.forEach((x) => {
  const w = 'word ' + x.w;
  ['w', 'pos', 'm', 'ex', 'lvl', 'topic'].forEach((f) => { if (!x[f]) err(w, 'missing ' + f); });
  if (x.lvl && !LV.includes(x.lvl)) err(w, 'bad lvl ' + x.lvl);
  if (x.topic && !TOPICS.includes(x.topic)) err(w, 'unknown topic ' + x.topic);
});

// other data
const D = en.data;
(D.phrasal || []).forEach((p) => { if (!p.v || !p.m || !p.ex || !p.p) err('phrasal ' + p.v, 'needs v, m, ex, p'); });
(D.idioms || []).forEach((p) => { if (!p.i || !p.m || !p.ex) err('idiom ' + p.i, 'needs i, m, ex'); });
(D.confusing || []).forEach((p) => { if (!p.a || !p.b || !Array.isArray(p.q)) err('confusing ' + p.a, 'needs a, b, q[]'); else p.q.forEach(([sent, ans]) => { if (!/_{2,}/.test(sent) || (ans !== 0 && ans !== 1)) err('confusing ' + p.a, 'q item needs ___ and 0/1'); }); });
(D.build || []).forEach((b) => { if (!b.w || !b.root || !b.m) err('build ' + b.w, 'needs w, root, m'); });
(D.situations || []).forEach((p) => { if (!p.id || !Array.isArray(p.groups)) err('situation ' + p.id, 'needs id, groups'); });
(D.dialogues || []).forEach((d) => {
  if (!d.nodes || !d.nodes.start) { err('dialogue ' + d.id, 'needs nodes.start'); return; }
  Object.entries(d.nodes).forEach(([k, n]) => (n.opts || []).forEach((o) => { if (o[1] !== 'end' && !d.nodes[o[1]]) err('dialogue ' + d.id, `node ${k} links to missing ${o[1]}`); }));
});

if (files.length > 3) {
  dialogRefs.forEach(([w, id]) => { if (!(en.data.dialogues || []).some((d) => d.id === id)) err(w, 'small-talk-sim id not found: ' + id); });
  pairRefs.forEach(([w, id]) => { if (!(en.data.pairs || []).some((d) => d.id === id)) err(w, 'minimal-pairs set not found: ' + id); });
  en.lessons.forEach((l) => (l.words || []).forEach((x) => { if (!en.word(x)) missingWords.add(x); }));
  console.log(`(info) ${missingWords.size} lesson word chips are not in the word bank (they still get audio)`);
}
(D.readings || []).forEach((r, k) => {
  const w = 'reading ' + (r.id || '#' + k);
  ['id', 'lvl', 'title', 'paras', 'q'].forEach((f) => { if (!r[f]) err(w, 'missing ' + f); });
  if (r.lvl && !LV.includes(r.lvl)) err(w, 'bad lvl ' + r.lvl);
  const text = (r.paras || []).join(' ');
  (r.gloss || []).forEach(([g]) => { if (!text.toLowerCase().includes(String(g).toLowerCase())) err(w, `gloss “${g}” does not appear in the text`); });
  if ((r.q || []).length < 5) err(w, 'needs at least 5 questions');
  (r.q || []).forEach((it, i) => checkItem(`${w} q ${i}`, it));
});
(D.placement || []).forEach((p, i) => { if (!LV.includes(p.lvl) || !p.q || !Array.isArray(p.o) || p.o.length < 3 || typeof p.a !== 'number' || p.a >= p.o.length) err('placement ' + i, 'needs lvl, q, o[3-4], valid a'); });
(D.writing || []).forEach((t) => { ['id', 'title', 'task', 'model'].forEach((f) => { if (!t[f]) err('writing ' + t.id, 'missing ' + f); }); });
(D.connectors || []).forEach((c) => { if (!c.w || !en.CONN_FN[c.fn] || !c.ex || !c.g) err('connector ' + c.w, 'needs w, valid fn, g, ex'); });
(D.connPairs || []).forEach((p, i) => (p.combos || []).forEach(([c, t]) => { if (!t || !c) err('connPair ' + i, 'bad combo'); }));
(D.connQuiz || []).forEach((q, i) => { if (!/_{2,}/.test(q[0]) && !/punctuated/.test(q[0])) err('connQuiz ' + i, 'needs ___'); if (typeof q[2] !== 'number' || !q[1][q[2]]) err('connQuiz ' + i, 'bad answer'); });
(D.templates || []).forEach((t) => { if (!t.id || !t.body || !en.TEMPLATE_CATS[t.cat]) err('template ' + t.id, 'needs id, body, valid cat'); });
(D.proRewrite || []).forEach((p, i) => { if (!p[1] || !p[1][p[2]]) err('proRewrite ' + i, 'bad answer index'); });
(D.checkRules || []).forEach((r, i) => { if (!(r[0] instanceof RegExp) && !(r[0] && r[0].source)) err('checkRule ' + i, 'needs a regex'); });
// every checker message has a Hindi explanation (en-check-hi.js, keyed by the exact English text)
(D.checkRules || []).forEach((r, i) => { if (en.CHECK_HI && !en.CHECK_HI[r[2]]) err('checkRule ' + i, `no Hindi in en-check-hi.js for “${String(r[2]).slice(0, 60)}”`); });
if (!en.CHECK_HI) err('en-check-hi.js', 'not loaded');
// 🎙️ say / type practice: the model English always passes, the known word-by-word mistake never does
if (en.judgeSaid) en.hindiMapRows().map((r) => [r.e, r.x]).concat((D.sayit || []).filter((x) => x.x).map((x) => [x.e, x.x])).forEach(([e, x]) => {
  if (!en.judgeSaid(e, e, x).ok) err('judgeSaid', `rejects the model answer “${e}”`);
  if (en.judgeSaid(x, e, x).ok) err('judgeSaid', `accepts the mistake “${x}” (model “${e}”)`);
}); else err('en-sayit.js', 'en.judgeSaid not loaded');
// 🗓️ stand-up builder: built updates and practice answers are clean English; the tense mistake never passes
if (en.standupText) {
  const T = en.STANDUP_TASKS, strictR = (D.checkRules || []).filter((c) => c[1] === 'grammar' || c[1] === 'clarity');
  const flag = (txt) => strictR.map(([re, , msg]) => { const m = new RegExp(re.source, 'gi' + (re.multiline ? 'm' : '')).exec(txt); return m ? `“${m[0].trim()}” (${msg.slice(0, 40)}…)` : null; }).filter(Boolean);
  T.forEach((t, i) => { const txt = en.standupText([i], [i, (i + 1) % T.length, (i + 2) % T.length], [i % en.STANDUP_BLOCKERS.length]); const f = flag(txt); if (f.length) err('standup ' + i, `checker flags the built update: ${f.join('; ')} in “${txt}”`); });
  en.standupItems().forEach((it) => {
    const f = flag(it.e); if (f.length) err('standup item', `checker flags “${it.e}”: ${f.join('; ')}`);
    if (en.judgeSaid && !en.judgeSaid(it.e, it.e, it.x).ok) err('standup item', `judgeSaid rejects “${it.e}”`);
    if (en.judgeSaid && it.x && en.judgeSaid(it.x, it.e, it.x).ok) err('standup item', `judgeSaid accepts the mistake “${it.x}”`);
    if (en.judgeSaid && it.x && /^Today/.test(it.e) && !en.judgeSaid(it.e.replace('I will', 'I’m going to'), it.e, it.x).ok) err('standup item', `“going to” version not accepted for “${it.e}”`);
  });
} else err('en-standup.js', 'not loaded');
// 💬 reply practice: unique ids, every key phrase is in the model, the model is clean English
if (!en.REPLIES) err('en-reply.js', 'not loaded');
{ const ids = new Set(), strictR = (D.checkRules || []).filter((c) => c[1] === 'grammar' || c[1] === 'clarity');
  (en.REPLIES || []).forEach((r) => {
    const w = 'reply ' + r.id;
    if (ids.has(r.id)) err(w, 'duplicate id'); ids.add(r.id);
    if (!r.msg || !r.hiMsg || !r.plan || !r.model || !(r.keys || []).length) err(w, 'needs msg, hiMsg, plan, model, keys');
    if (!en.REPLY_KINDS || !en.REPLY_KINDS[r.kind]) err(w, `kind “${r.kind}” is not in en.REPLY_KINDS`);
    if (r.rp && !(D.roleplays || []).some((x) => x.id === r.rp)) err(w, `role-play “${r.rp}” does not exist`);
    (r.keys || []).forEach((k) => { if (!en.norm(r.model).includes(en.norm(k))) err(w, `key phrase “${k}” is not in the model reply`); });
    strictR.forEach(([re, , msg]) => { const m = new RegExp(re.source, 'gi' + (re.multiline ? 'm' : '')).exec(r.model); if (m) err(w, `checker flags the model: “${m[0].trim()}” (${msg.slice(0, 40)}…)`); });
  }); }
// 🎧 listen & understand: each answer's key words are in the message, options valid, text is clean English
if (!en.HEAR) err('en-hear.js', 'not loaded');
(en.HEAR_SPELL || []).forEach((x) => { if (!x.show || !x.say) err('hear spell', 'needs show and say'); });
{ const strictR = (D.checkRules || []).filter((c) => c[1] === 'grammar' || c[1] === 'clarity');
  (en.HEAR || []).forEach((m) => {
    const w = 'hear ' + m.id;
    if (!m.text || !m.hi || !m.lang || !(m.qs || []).length) err(w, 'needs text, hi, lang, qs');
    (m.qs || []).forEach(([q, o, a, key]) => { if (!o || !o[a]) err(w, `bad answer index for “${q}”`); if (!m.text.toLowerCase().includes(String(key).toLowerCase())) err(w, `key “${key}” is not in the message`); if (new Set(o).size !== o.length) err(w, `duplicate options in “${q}”`); });
    strictR.forEach(([re, , msg]) => { const x = new RegExp(re.source, 'gi' + (re.multiline ? 'm' : '')).exec(m.text); if (x) err(w, `checker flags the message: “${x[0].trim()}” (${msg.slice(0, 40)}…)`); });
  }); }
// 🔊 sounds for Hindi speakers: lesson exists, words, pairs of two different words, a sentence
(en.SOUNDS_HI || []).forEach((g) => {
  const w = 'hindisounds ' + g.id;
  if (!en.lessons.some((l) => l.id === g.lesson)) err(w, `lesson “${g.lesson}” does not exist`);
  if (!g.hi || !g.tip || !g.sent || !(g.words || []).length) err(w, 'needs hi, tip, words, sent');
  (g.pairs || []).forEach((p) => { if (p.length !== 2 || en.norm(p[0]) === en.norm(p[1]) || /\s/.test(p[0] + p[1])) err(w, `bad pair ${JSON.stringify(p)} (two different single words)`); });
});
if (!en.SOUNDS_HI) err('en-sounds-hindi.js', 'not loaded');
(en.TECH_WORDS || []).forEach((x) => { if (!x.w || !x.sp || !x.hi) err('tech word ' + x.w, 'needs w, sp, hi'); });
// Hindi → English tense map: lesson exists, 3 different options, the right English passes the checker
if (!en.TENSE_HI) err('en-tense-hindi.js', 'not loaded');
(en.hindiMapRows ? en.hindiMapRows() : []).forEach((r, i) => {
  const w = 'from-hindi row ' + i + ' (' + r.hx + ')';
  if (!r.hp || !r.hx || !r.e || !r.x || !r.d || !r.tense || !r.w) err(w, 'needs hp, hx, e, x, d, tense, w');
  if (!en.lessons.some((l) => l.id === r.lesson)) err(w, `lesson “${r.lesson}” does not exist`);
  if (new Set([r.e, r.x, r.d].map(en.norm)).size !== 3) err(w, 'the three options must be different');
  (D.checkRules || []).filter((c) => c[1] === 'grammar' || c[1] === 'clarity').forEach(([re, , msg]) => { const m = new RegExp(re.source, 'gi' + (re.multiline ? 'm' : '')).exec(r.e); if (m) err(w, `checker flags the RIGHT answer “${r.e}”: ${msg.slice(0, 50)}`); });
});
// typing the WRONG sentence must never pass as a “small spelling slip”
en.lessons.forEach((l) => (l.practice || []).forEach((it) => { if (it.t === 'fix' && [].concat(it.a).some((a) => en.typoMatch(a, en.strip(it.q), it.q))) err('lesson ' + l.id, `typoMatch accepts the wrong sentence: “${en.strip(it.q).slice(0, 60)}”`); }));
// every “fix the sentence” question gets a useful 💡 hint (marked word / missing word / word order)
en.lessons.forEach((l) => (l.practice || []).forEach((it) => { if (it.t === 'fix' && /Read it again/.test(en.fixHint(it.q, [].concat(it.a)[0]).tip)) err('lesson ' + l.id, `fix question has the same words as its answer: “${en.strip(it.q).slice(0, 60)}”`); }));
// …and a lesson that teaches it (the “📖 Learn it” link)
(D.checkRules || []).forEach((r, i) => { const id = en.CHECK_LESSON && en.CHECK_LESSON[r[2]]; if (!id) err('checkRule ' + i, `no lesson in en-check-hi.js LESSONS for “${String(r[2]).slice(0, 60)}”`); else if (!en.lessons.some((l) => l.id === id)) err('checkRule ' + i, `lesson “${id}” does not exist`); });
(D.behave || []).forEach((q) => {
  const w = 'behave ' + q.id;
  if (!q.id || !q.q || !en.BEH_CATS[q.cat] || !q.want || !q.look) err(w, 'needs id, q, valid cat, want, look');
  if (q.type === 'formula') { if (!Array.isArray(q.parts) || q.parts.some((p) => p.length !== 3)) err(w, 'formula needs parts [label, emoji, text]'); }
  else { if (!q.s || !q.t || !Array.isArray(q.a) || !q.r || !q.pics || q.pics.length !== 4) err(w, 'STAR needs s, t, a[], r, pics[4]'); }
  if (!q.phrases || !q.avoid) err(w, 'needs phrases and avoid');
  if (!q.key || !q.short) err(w, 'needs key (memory card) and short version');
  if (q.key && q.type !== 'formula' && q.key.length !== 4) err(w, 'STAR key needs 4 items');
  if (q.key && q.type === 'formula' && q.key.length !== q.parts.length) err(w, 'formula key must match parts');
  (q.words || []).forEach(([wd]) => { const txt = JSON.stringify(Object.assign({}, q, { words: null })).toLowerCase(); if (!txt.includes(wd.toLowerCase().replace(/\s*\(.*\)$/, ''))) err(w, `key word “${wd}” is not in the answer`); });
});
const counts = { lessons: en.lessons.length, words: en.words.length };
Object.keys(D).forEach((k) => { counts[k] = D[k].length; });
console.log('Loaded:', JSON.stringify(counts));
// simpler lesson intros: real lesson ids, short sentences, Hindi summary in Devanagari
Object.entries(en.simple || {}).forEach(([id, x]) => {
  if (!en.byId()[id]) err('en-simple.js', `"${id}" is not a lesson id`);
  if (!Array.isArray(x.plain) || !x.plain.length) err('en-simple.js', `"${id}" needs plain[]`);
  if (x.hi && !/[\u0900-\u097F]/.test(x.hi)) err('en-simple.js', `"${id}" hi is not Hindi`);
  x.plain.join('. ').replace(/<br>/g, '. ').replace(/<[^>]+>/g, '').split(/(?<=[.!?:”])\s+/).forEach((snt) => {
    if (snt.split(/\s+/).length > 22) err('en-simple.js', `"${id}" has a long sentence (${snt.split(/\s+/).length} words): ${snt.slice(0, 60)}…`);
  });
});
Object.entries(en.rememberHi || {}).forEach(([id, t]) => {
  if (!en.byId()[id]) err('en-simple.js', `rememberHi "${id}" is not a lesson id`);
  if (!/[\u0900-\u097F]/.test(t)) err('en-simple.js', `rememberHi "${id}" is not Hindi`);
});
// Hindi for connectors: every connector has one, and every key is a real connector
if (en.hiConn) {
  const cw = new Set((en.data.connectors || []).map((c) => c.w));
  (en.data.connectors || []).forEach((c) => { if (!en.hiConn[c.w]) err('en-hindi.js', `connector "${c.w}" has no Hindi`); });
  Object.keys(en.hiConn).forEach((k) => { if (!cw.has(k.replace(/^spoken:/, ''))) err('en-hindi.js', `hiConn "${k}" is not a connector`); });
}
// Hindi for idioms and phrasal verbs: keys must exist in the data
Object.keys(en.hiIdiom || {}).forEach((k) => { if (!(en.data.idioms || []).some((x) => x.i === k)) err('en-hindi.js', `hiIdiom "${k}" is not an idiom`); });
Object.keys(en.hiPhrasal || {}).forEach((k) => { if (!(en.data.phrasal || []).some((x) => x.v === k)) err('en-hindi.js', `hiPhrasal "${k}" is not a phrasal verb`); });
(en.data.idioms || []).forEach((x) => { if (en.hiIdiom && !en.hiIdiom[x.i]) err('en-hindi.js', `${x.topic} idiom "${x.i}" has no Hindi`); });
(en.data.phrasal || []).forEach((x) => { if (en.hiPhrasal && !en.hiPhrasal[x.v]) err('en-hindi.js', `${x.lvl} phrasal verb "${x.v}" has no Hindi`); });
// every word in the bank needs a Hindi meaning (own entry, or borrowed from its phrasal verb / idiom / connector)
if (en.hi) {
  const hiFor = (w) => en.hi[w.id] || (en.hiPhrasal || {})[w.w] || (en.hiIdiom || {})[w.w] || (en.hiConn || {})[w.w];
  const missing = en.words.filter((w) => !hiFor(w));
  if (missing.length) err('en-hindi.js', `${missing.length} word(s) have no Hindi: ${missing.slice(0, 8).map((w) => w.id).join(', ')}${missing.length > 8 ? '…' : ''}`);
}
// Hindi for phrasebook situations/groups and templates: every one covered, every key real
if (en.hiSit) {
  (en.data.situations || []).forEach((st) => {
    if (!en.hiSit[st.id]) err('en-hindi.js', `situation "${st.id}" has no Hindi`);
    (st.groups || []).forEach((g) => { if (!en.hiSit[st.id + '|' + g.h]) err('en-hindi.js', `phrase group "${st.id}|${g.h}" has no Hindi`); });
  });
  (en.data.templates || []).forEach((t) => { if (!(en.hiTpl || {})[t.id]) err('en-hindi.js', `template "${t.id}" has no Hindi`); });
}
// Say it in English: known group, Hindi in Devanagari, English present, the mistake differs from the answer
(en.data.sayit || []).forEach((x, k) => {
  const at = `sayit[${k}]`;
  if (!(en.SAYIT_GROUPS || {})[x.g]) err(at, `unknown group "${x.g}"`);
  if (!/[\u0900-\u097F]/.test(x.h || '')) err(at, 'h must be Hindi');
  if (!x.e) err(at, 'needs e (English)');
  if (x.x && en.same(x.x, x.e)) err(at, 'x (mistake) equals e');
});
// tap-a-word: every idiom, phrasal verb and connector must be findable by the popup (catches ’ vs ' bugs)
try {
  load(path.join(root, 'js/en-lookup.js'));
  const items = [...(en.data.idioms || []).map((x) => x.i), ...(en.data.phrasal || []).map((x) => x.v),
    ...(en.data.connectors || []).flatMap((c) => c.w.split(/\s*\/\s*/).filter((p) => !/…|\(/.test(p)))];
  const lost = items.filter((t) => !en.lookup(t));
  if (lost.length) err('en-lookup.js', `${lost.length} item(s) can’t be looked up: ${lost.slice(0, 6).join(', ')}`);
} catch (e) { err('en-lookup.js', 'LOAD FAILED ' + e.message); }
// office-first path: real lesson ids, no duplicates
(en.PATH_OFFICE || []).forEach((id, k) => {
  if (!en.byId()[id]) err('en-path.js', `"${id}" is not a lesson id`);
  if (en.PATH_OFFICE.indexOf(id) !== k) err('en-path.js', `"${id}" is in the path twice`);
});
// sentence-level checker (en.sayitMatch) must never flag correct English on the site
if (en.sayitMatch) {
  const good = [...(en.data.sayit || []).map((x) => x.e), ...en.words.map((w) => w.ex).filter(Boolean),
    ...en.lessons.flatMap((l) => (l.rules || []).flatMap((r) => r.ex || [])).map((t) => en.strip(t))];
  const flagged = good.filter((t) => en.sayitMatch(t).length);
  if (flagged.length) err('en-sayit-data.js', `sayitMatch flags ${flagged.length} correct sentence(s), e.g. “${flagged[0]}”`);
}
// DevOps role-plays: unique ids, 2–3 people, Hindi title, short lines
(en.data.roleplays || []).forEach((r, k) => {
  const at = `roleplays[${k}] ${r.id}`;
  const people = new Set((r.lines || []).map((x) => x[0]));
  if (!r.id || (en.data.roleplays || []).filter((x) => x.id === r.id).length > 1) err(at, 'needs a unique id');
  if (people.size < 2 || people.size > 3) err(at, `needs 2–3 people, has ${people.size}`);
  if (!/[\u0900-\u097F]/.test(r.hi || '')) err(at, 'hi must be Hindi');
  (r.lines || []).forEach(([, t]) => { if (t.split(/\s+/).length > 30) err(at, `line too long: ${t.slice(0, 40)}…`); });
});
// the mistake checker must not call correct site English wrong: grammar + clarity rules vs every correct sentence
// (tone / formal / regional rules are style advice, and lessons show those on purpose as examples to compare)
{
  const correct = [];
  en.lessons.forEach((l) => {
    (l.rules || []).forEach((r) => (r.ex || []).forEach((x) => correct.push([l.id, x])));
    (l.mistakes || []).forEach((m) => correct.push([l.id, m[1]]));
    ((l.dialog || {}).lines || []).forEach((x) => correct.push([l.id, x[1]]));
    (l.speak || []).forEach((x) => correct.push([l.id, x]));
    // practice answers are correct English too (fix / order / listen / say answers, completed fill-ins)
    (l.practice || []).forEach((it) => {
      const t = it.t || 'mcq';
      if (['fix', 'order', 'listen', 'say'].includes(t)) correct.push([l.id, [].concat(it.a)[0]]);
      else if (t === 'fill') correct.push([l.id, it.q.replace(/_{2,}/, [].concat(it.a)[0])]);
    });
  });
  (en.data.situations || []).forEach((st) => st.groups.forEach((g) => g.items.forEach((i) => correct.push(['phrasebook ' + st.id, i[0]]))));
  (en.data.templates || []).forEach((t) => correct.push(['template ' + t.id, t.body.replace(/\{[^}]+\}/g, 'X')]));
  (en.data.sayit || []).forEach((x) => correct.push(['sayit', x.e]));
  (en.data.roleplays || []).forEach((r) => r.lines.forEach((x) => correct.push(['roleplay ' + r.id, x[1]])));
  en.words.forEach((w) => w.ex && correct.push(['word ' + w.id, w.ex]));
  // the auto-fixer (My work English) must not change correct English either
  // (exception: the lesson that shows a regional phrase on purpose — “prepone” → “bring forward” is the intended advice)
  try {
    load(path.join(root, 'js/en-mywork.js'));
    correct.forEach(([where, t]) => {
      if (where === 'fix-word-choice') return;
      const r = en.autoFix(en.strip(t));
      r.changes.forEach((c) => err('en-mywork.js', `autoFix changes correct English in ${where}: “${c.from}” → “${c.to}” in “${en.strip(t).slice(0, 70)}”`));
    });
  } catch (e) { err('en-mywork.js', 'LOAD FAILED ' + e.message); }
  const strict = (en.data.checkRules || []).filter((r) => r[1] === 'grammar' || r[1] === 'clarity');
  correct.forEach(([where, t]) => {
    const txt = en.strip(t);
    strict.forEach(([re, , msg]) => {
      const m = new RegExp(re.source, 'gi' + (re.multiline ? 'm' : '')).exec(txt);
      if (m) err('checkRules', `flags correct English in ${where}: “${m[0].trim()}” (${msg.slice(0, 50)}…) in “${txt.slice(0, 70)}”`);
    });
  });
}
// Hindi meanings: every key must be a real word id, and every value must be Devanagari text
Object.entries(en.hi || {}).forEach(([id, t]) => {
  if (!en.word(id) || en.word(id).id !== id) err('en-hindi.js', `"${id}" is not a word id in the bank`);
  if (!/[\u0900-\u097F]/.test(t)) err('en-hindi.js', `"${id}" has no Hindi text`);
});
if (errs.length) { console.log(`\n${errs.length} problem(s):`); errs.forEach((e) => console.log(' - ' + e)); process.exit(1); }
console.log('✓ No problems found.');
