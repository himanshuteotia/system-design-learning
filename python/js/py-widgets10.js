// Python playgrounds (stage 2 — the collections module): Counter, defaultdict, deque.
// Expected outputs are computed here in JS and checked against real Python.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const q = (s) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'"; // Python repr of a simple str
  const qlist = (a) => '[' + a.map(q).join(', ') + ']';

  // ------------------------------------------------------------------
  // 1. Counter lab — count words, most_common(n)
  // ------------------------------------------------------------------
  const TEXT0 = 'The client sent the report. The report was late, so the client called. We fixed the report and sent it again.';
  const STRIP = /^[.,!?;:"]+|[.,!?;:"]+$/g;
  SD.pyCountWords = (text) => text.toLowerCase().split(/\s+/).map((w) => w.replace(STRIP, '')).filter(Boolean);
  SD.pyCounterCode = (text, n) => `from collections import Counter

text = """${text}"""
words = [w.strip('.,!?;:"') for w in text.lower().split()]
words = [w for w in words if w]          # drop empty bits like a lone "-"

counts = Counter(words)
print(len(words), "words,", len(counts), "different")
for word, n in counts.most_common(${n}):
    print(f"{word:10} {n:3} {'█' * n}")`;
  SD.pyCounterTop = (text, n) => {
    const words = SD.pyCountWords(text), m = new Map();
    words.forEach((w) => m.set(w, (m.get(w) || 0) + 1));
    const top = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n); // stable sort = Python's tie order
    return { words, m, top };
  };
  SD.pyCounterExpect = (text, n) => {
    const { words, m, top } = SD.pyCounterTop(text, n);
    return [`${words.length} words, ${m.size} different`, ...top.map(([w, c]) => `${w.padEnd(10)} ${String(c).padStart(3)} ${'█'.repeat(c)}`)].join('\n');
  };
  W.counterlab = (root) => {
    const o = { text: TEXT0, n: 3 };
    const ta = h('textarea', { class: 'py-sql-edit', rows: 3, spellcheck: 'false' });
    ta.value = o.text;
    const chart = h('div', { class: 'py-cnt' }), box = h('div'), note = h('div', { class: 'w-note' });
    function draw() {
      if (o.text.includes('"""') || o.text.includes('\\')) { box.innerHTML = '<p class="muted">Please do not use """ or \\ in this box.</p>'; return; }
      const { top, m } = SD.pyCounterTop(o.text, o.n);
      const max = top.length ? top[0][1] : 1;
      chart.innerHTML = '';
      top.forEach(([w, c]) => chart.append(h('div', { class: 'py-cnt-row' }, h('b', null, w), h('i', { style: { width: (100 * c) / max + '%' } }), h('span', null, c))));
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyCounterCode(o.text, o.n), 'py', SD.pyCounterExpect(o.text, o.n)));
      const ties = top.length > 1 && top.some(([, c], i) => i && c === top[i - 1][1]);
      note.innerHTML = `${m.size} different words. ` + (ties ? 'Some words have the <b>same count</b>: <code>most_common</code> keeps them in the order they first appeared in the text.' : '<code>most_common(n)</code> gives the n biggest counts, biggest first, as <code>(word, count)</code> tuples.');
    }
    ta.addEventListener('input', () => { o.text = ta.value; draw(); });
    root.append(h('label', { class: 'muted small' }, 'Text (change it!)'), ta,
      h('div', { class: 'py-w-row' }, kit.slider('most_common(n)', 1, 8, 1, o.n, (v) => { o.n = v; draw(); })), chart, box, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 2. defaultdict lab — group or count, and what a plain dict does
  // ------------------------------------------------------------------
  const ORDERS = [['asha', 'pen'], ['ben', 'ink'], ['asha', 'pad'], ['chen', 'pen'], ['ben', 'pen'], ['asha', 'ink'], ['asha', 'pen']];
  const KINDS = [
    ['list', 'defaultdict(list)', 'groups[key].append(item)'],
    ['int', 'defaultdict(int)', 'groups[key] += 1'],
    ['set', 'defaultdict(set)', 'groups[key].add(item)'],
    ['dict', '{}  (a plain dict)', 'groups[key].append(item)'],
  ];
  SD.pyDdictKinds = KINDS;
  SD.pyDdictCode = (kind, by) => {
    const K = KINDS.find((k) => k[0] === kind);
    const key = by === 'customer' ? 'customer' : 'item', other = by === 'customer' ? 'item' : 'customer';
    const body = K[2].replace(/key/, key).replace(/item\)$/, other + ')');
    const show = kind === 'set' ? 'sorted(value)' : 'value';
    return `${kind === 'dict' ? '' : 'from collections import defaultdict\n\n'}orders = [${ORDERS.map(([c, i]) => `(${q(c)}, ${q(i)})`).join(', ')}]

groups = ${K[1].replace('  (a plain dict)', '')}
for customer, item in orders:
    ${body}

for ${key}, value in groups.items():
    print(${key}, ${show})`;
  };
  SD.pyDdictExpect = (kind, by) => {
    const ki = by === 'customer' ? 0 : 1, vi = 1 - ki;
    if (kind === 'dict') return `Traceback (most recent call last):\n  ...\nKeyError: ${q(ORDERS[0][ki])}`;
    const m = new Map();
    ORDERS.forEach((o) => {
      const k = o[ki], v = o[vi];
      if (kind === 'int') m.set(k, (m.get(k) || 0) + 1);
      else { if (!m.has(k)) m.set(k, []); const a = m.get(k); if (kind === 'list' || !a.includes(v)) a.push(v); }
    });
    return [...m.entries()].map(([k, v]) => `${k} ${kind === 'int' ? v : qlist(kind === 'set' ? [...v].sort() : v)}`).join('\n');
  };
  W.ddictlab = (root) => {
    const o = { kind: 'list', by: 'customer' };
    const box = h('div'), note = h('div', { class: 'w-note' });
    const NOTES = {
      list: '<code>defaultdict(list)</code>: a missing key starts as <code>[]</code>, so <code>.append()</code> just works. This is <b>grouping</b>.',
      int: '<code>defaultdict(int)</code>: a missing key starts as <code>0</code> (that is what <code>int()</code> returns), so <code>+= 1</code> just works. This is <b>counting</b> — <code>Counter</code> does the same with extra tools.',
      set: '<code>defaultdict(set)</code>: a missing key starts as an empty set, so duplicates disappear (asha bought a pen twice). Sets have no fixed order, so we print <code>sorted(...)</code>.',
      dict: 'A plain dict has no default: the very first <code>groups["asha"]</code> raises <b>KeyError</b>. Fix it with <code>groups.setdefault(key, []).append(...)</code> — or use defaultdict.',
    };
    function draw() {
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyDdictCode(o.kind, o.by), 'py', SD.pyDdictExpect(o.kind, o.by)));
      note.innerHTML = NOTES[o.kind];
    }
    root.append(h('div', { class: 'py-w-row' }, kit.pills(KINDS.map(([k, label]) => [k, label]), o.kind, (v) => { o.kind = v; draw(); })),
      h('div', { class: 'py-w-row' }, h('span', { class: 'muted small' }, 'group by'), kit.pills([['customer', 'customer'], ['item', 'item']], o.by, (v) => { o.by = v; draw(); })), box, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 3. deque lab — a "last N events" window with maxlen
  // ------------------------------------------------------------------
  const EVENTS = ['login', 'search', 'view', 'cart', 'view', 'pay', 'logout'];
  SD.pyDequeEvents = EVENTS;
  SD.pyDequeCode = (maxlen, steps) => `from collections import deque

recent = deque(maxlen=${maxlen})
for event in ${qlist(EVENTS.slice(0, steps))}:
    recent.append(event)
    print(list(recent))

print(recent)
print("oldest kept:", recent[0])`;
  SD.pyDequeState = (maxlen, steps) => {
    const rows = [], d = [];
    let dropped = null;
    EVENTS.slice(0, steps).forEach((e) => { d.push(e); dropped = null; if (d.length > maxlen) dropped = d.shift(); rows.push(d.slice()); });
    return { rows, d, dropped };
  };
  SD.pyDequeExpect = (maxlen, steps) => {
    const { rows, d } = SD.pyDequeState(maxlen, steps);
    return [...rows.map(qlist), `deque(${qlist(d)}, maxlen=${maxlen})`, `oldest kept: ${d[0]}`].join('\n');
  };
  W.dequelab = (root) => {
    const o = { maxlen: 3, steps: 5 };
    const strip = h('div', { class: 'py-dq' }), box = h('div'), note = h('div', { class: 'w-note' });
    function draw() {
      const { d, dropped } = SD.pyDequeState(o.maxlen, o.steps);
      strip.innerHTML = '';
      if (dropped) strip.append(h('span', { class: 'py-dq-out' }, '← ', dropped));
      for (let i = 0; i < o.maxlen; i++) strip.append(h('span', { class: 'py-dq-cell' + (d[i] ? '' : ' empty') + (i === d.length - 1 ? ' new' : '') }, d[i] || '·'));
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyDequeCode(o.maxlen, o.steps), 'py', SD.pyDequeExpect(o.maxlen, o.steps)));
      note.innerHTML = dropped ? `The deque is full, so adding <b>${esc(EVENTS[o.steps - 1])}</b> pushed <b>${esc(dropped)}</b> out of the other end. No code needed — <code>maxlen</code> does it.` :
        'Not full yet: new items just go on the right. Add more events to fill it.';
    }
    root.append(h('div', { class: 'py-w-row' },
      kit.slider('maxlen', 2, 5, 1, o.maxlen, (v) => { o.maxlen = v; draw(); }),
      kit.slider('events added', 1, EVENTS.length, 1, o.steps, (v) => { o.steps = v; draw(); })), strip, box, note);
    draw();
  };
})(window.SD);
