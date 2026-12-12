// Widgets B: grammar — tense timeline & machine, prepositions, frequency, articles, nouns, comparatives,
// adjective order, questions, modals, conditionals, passive, reported speech, gerunds vs infinitives.
(function (SD) {
  'use strict';
  const { h, s } = SD;
  const en = SD.en;
  const W = en.W;
  const g = en.g;
  const card = en.card, seg = en.seg;
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  // Tap-to-order rounds. rounds: [{ toks: [[text, role]], end: '?'|'.', why }]; roles become colour classes after answering.
  en.orderRounds = (c, rounds, opts = {}) => {
    let i = 0, score = 0;
    const list = opts.shuffle === false ? rounds : en.shuffle(rounds);
    const stage = h('div');
    c.append(stage);
    const next = () => {
      const r = list[i % list.length];
      stage.innerHTML = '';
      const built = h('div', { class: 'order-slots' }), src = h('div', { class: 'tok-pool' });
      const msg = h('div', { class: 'w-note' }, opts.prompt || 'Tap the pieces in the right order.');
      const picked = [];
      let done = false;
      const check = () => {
        done = true;
        const ok = picked.map((p) => p[0]).join('|') === r.toks.map((p) => p[0]).join('|');
        built.innerHTML = '';
        r.toks.forEach(([t, role], k) => built.append(h('span', { class: 'part k-' + role }, k === 0 ? cap(t) : t, h('span', { class: 'cat-tag' }, (opts.labels || {})[role] || role))));
        built.append(h('b', null, r.end || '.'));
        const sent = r.toks.map((t) => t[0]).join(' ') + (r.end || '.');
        msg.className = 'w-note ' + (ok ? 'good' : 'bad');
        msg.innerHTML = (ok ? '✅ Correct! ' : '❌ Here’s the right order. ') + (r.why || '');
        msg.append(' ', en.spk(cap(sent)), ' ', h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; next(); } }, 'Next →'));
        if (ok) { score++; en.xp.add(3); }
      };
      en.shuffle(r.toks).forEach((tk) => {
        const b = h('button', { class: 'tok', type: 'button' }, tk[0]);
        b.addEventListener('click', () => {
          if (done) return;
          if (b.parentNode === src) { built.append(b); picked.push(tk); } else { src.append(b); picked.splice(picked.indexOf(tk), 1); }
          if (picked.length === r.toks.length) check();
        });
        src.append(b);
      });
      stage.append(h('div', { class: 'small muted', style: { marginBottom: '6px' } }, `Round ${i + 1} · score ${score}`), built, src, msg);
    };
    next();
  };

  // =========================== Tenses ===========================
  const TENSE_EX = {
    'pres-simple': ['She works from home on Fridays.', 'Water boils at 100 degrees.'],
    'pres-cont': ['She’s working on a new feature right now.', 'I’m staying with friends this week.'],
    'pres-perf': ['I’ve visited Japan twice.', 'She’s just finished the report.'],
    'pres-perf-cont': ['We’ve been waiting for twenty minutes.', 'It’s been raining all morning.'],
    'past-simple': ['I moved to Dubai in 2021.', 'He called me yesterday.'],
    'past-cont': ['I was cooking when the phone rang.', 'At 9 pm we were watching a film.'],
    'past-perf': ['When I arrived, the meeting had already started.', 'She had never flown before that trip.'],
    'past-perf-cont': ['They had been working for hours when the server crashed.', 'I was tired because I had been running.'],
    'fut-will': ['I’ll send it to you now.', 'I think it will rain later.'],
    'fut-going': ['We’re going to launch in May.', 'Look at those clouds — it’s going to rain.'],
    'fut-cont': ['This time tomorrow, I’ll be flying to London.', 'Don’t call at eight — I’ll be driving.'],
    'fut-perf': ['By Friday, we’ll have finished the migration.', 'By 2030, she will have worked here for ten years.'],
  };
  const SIGNALS = {
    'pres-simple': 'always, usually, every day, on Mondays', 'pres-cont': 'now, right now, at the moment, currently, this week',
    'pres-perf': 'ever, never, just, already, yet, so far, since, for', 'pres-perf-cont': 'for, since, all day, lately, recently',
    'past-simple': 'yesterday, ago, last week, in 2020, when I was…', 'past-cont': 'while, when, at 8 pm yesterday, all evening',
    'past-perf': 'already, before, after, by the time, never … before', 'past-perf-cont': 'for, since, before, by the time',
    'fut-will': 'I think, probably, maybe, tomorrow, I promise', 'fut-going': 'next week, soon, look! (evidence), I plan…',
    'fut-cont': 'this time tomorrow, at 10 am on Monday', 'fut-perf': 'by Friday, by then, by the time, before',
  };
  en.TENSE_EX = TENSE_EX;
  en.TENSE_SIGNALS = SIGNALS;

  // Draws one tense on a past — now — future line.
  function drawTense(key) {
    const Wd = 640, Ht = 120, y = 62, nowX = 320;
    const svg = s('svg', { viewBox: `0 0 ${Wd} ${Ht}`, class: 'tl-svg' });
    svg.append(
      s('line', { x1: 20, x2: Wd - 20, y1: y, y2: y, class: 'tl-axis' }),
      s('polygon', { points: `${Wd - 20},${y - 6} ${Wd - 8},${y} ${Wd - 20},${y + 6}`, style: 'fill:var(--muted)' }),
      s('line', { x1: nowX, x2: nowX, y1: 16, y2: 104, class: 'tl-now' }),
      s('text', { x: 90, y: 112, class: 'tl-txt' }, 'PAST'), s('text', { x: nowX, y: 112, class: 'tl-txt', style: 'fill:var(--bad)' }, 'NOW'), s('text', { x: 550, y: 112, class: 'tl-txt' }, 'FUTURE'));
    const dot = (x, lab, below) => { svg.append(s('circle', { cx: x, cy: y, r: 9, class: 'tl-mark' })); if (lab) svg.append(s('text', { x, y: below ? y + 28 : y - 16, class: 'tl-txt', style: 'fill:var(--accent)' }, lab)); };
    const span = (x1, x2) => svg.append(s('line', { x1, x2, y1: y, y2: y, class: 'tl-span' }));
    const wave = (x1, x2) => { let d = `M${x1} ${y}`; for (let x = x1; x < x2; x += 16) d += ` q4 -12 8 0 q4 12 8 0`; svg.append(s('path', { d, class: 'tl-wave' })); };
    const ref = (x, lab) => { svg.append(s('rect', { x: x - 2, y: y - 26, width: 4, height: 52, class: 'tl-ref' })); svg.append(s('text', { x, y: 14, class: 'tl-txt', style: 'fill:var(--warn)' }, lab)); };
    const arrow = (x1, x2) => { svg.append(s('path', { d: `M${x1} ${y - 4} Q${(x1 + x2) / 2} ${y - 44} ${x2} ${y - 6}`, style: 'fill:none;stroke:var(--good);stroke-width:2.4;stroke-dasharray:5 4' })); svg.append(s('polygon', { points: `${x2 - 7},${y - 12} ${x2 + 3},${y - 6} ${x2 - 6},${y - 1}`, style: 'fill:var(--good)' })); };
    switch (key) {
      case 'pres-simple': [90, 170, 250, 390, 470, 550].forEach((x) => dot(x)); svg.append(s('text', { x: nowX, y: 30, class: 'tl-txt', style: 'fill:var(--accent)' }, 'again and again (habit / fact)')); break;
      case 'pres-cont': wave(250, 390); svg.append(s('text', { x: nowX, y: 30, class: 'tl-txt', style: 'fill:var(--accent)' }, 'in progress around now')); break;
      case 'pres-perf': dot(150, 'some time before now', true); arrow(160, nowX); svg.append(s('text', { x: 236, y: 14, class: 'tl-txt', style: 'fill:var(--good)' }, 'result / relevance now')); break;
      case 'pres-perf-cont': dot(140, 'started'); wave(150, nowX); svg.append(s('text', { x: 236, y: 98, class: 'tl-txt', style: 'fill:var(--accent)' }, 'still going (or just stopped)')); break;
      case 'past-simple': dot(170, 'finished, at a past time'); break;
      case 'past-cont': wave(100, 240); ref(170, 'the phone rang / at 9 pm'); break;
      case 'past-perf': dot(90, 'first', true); ref(220, 'then (past)'); arrow(100, 220); break;
      case 'past-perf-cont': dot(70, 'started'); wave(80, 220); ref(220, 'past moment'); break;
      case 'fut-will': dot(480, 'decided now / predicted'); break;
      case 'fut-going': svg.append(s('text', { x: nowX, y: 30, class: 'tl-txt', style: 'fill:var(--c-comm)' }, '💭 plan / evidence now')); svg.append(s('line', { x1: nowX, x2: 470, y1: y, y2: y, style: 'stroke:var(--c-comm);stroke-width:3;stroke-dasharray:6 5' })); dot(480); break;
      case 'fut-cont': wave(410, 550); ref(480, 'this time tomorrow'); break;
      case 'fut-perf': dot(420, 'done', true); ref(540, 'by Friday'); arrow(430, 540); break;
      case 'fut-perf-cont': dot(400, 'started', true); wave(410, 540); ref(540, 'by June'); break;
      default: break;
    }
    return svg;
  }
  en.drawTense = drawTense;

  W['tense-timeline'] = (root, o) => {
    const c = card(root);
    const keys = o.focus && o.focus.length ? o.focus : g.tenseKeys;
    let cur = keys[0];
    const pic = h('div', { class: 'chart-card' });
    const info = h('div');
    const paint = () => {
      const T = g.tenses[cur];
      pic.innerHTML = ''; pic.append(drawTense(cur));
      info.innerHTML = '';
      info.append(h('div', { class: 'tense-info' },
        h('div', null, h('b', null, 'Form'), h('span', { class: 'mono' }, T.form)),
        h('div', null, h('b', null, 'Use it for'), T.use),
        h('div', null, h('b', null, 'Signal words'), SIGNALS[cur])),
      h('div', { style: { marginTop: '10px' } }, TENSE_EX[cur].map((x) => en.line(x))));
    };
    const chips = h('div', { class: 'tense-chips' }, keys.map((k) => {
      const b = h('button', { class: 'fchip' + (k === cur ? ' on' : ''), type: 'button' }, g.tenses[k].name);
      b.addEventListener('click', () => { cur = k; chips.querySelectorAll('.fchip').forEach((x) => x.classList.toggle('on', x === b)); paint(); });
      return b;
    }));
    c.append(chips, pic, info);
    paint();
  };

  const VERBS = [
    ['work', 'from home'], ['live', 'in Dubai'], ['play', 'tennis'], ['study', 'English'], ['go', 'to the gym'], ['eat', 'lunch'], ['write', 'a report'],
    ['make', 'coffee'], ['have', 'a meeting'], ['see', 'the doctor'], ['take', 'the train'], ['come', 'to the office'], ['read', 'the news'], ['buy', 'a new laptop'],
    ['watch', 'a film'], ['finish', 'the project'], ['speak', 'to the client'], ['learn', 'Spanish'], ['leave', 'the office'], ['meet', 'the team'], ['fix', 'the bug'],
    ['try', 'a new approach'], ['stop', 'the server'], ['run', 'the tests'], ['plan', 'the trip'], ['begin', 'the presentation'],
  ];
  W['tense-machine'] = (root, o) => {
    const c = card(root);
    const keys = o.tenses && o.tenses.length ? o.tenses : g.tenseKeys;
    const st = { sub: 'she', verb: 'write', tense: keys[0], form: 'pos', contract: true, time: true };
    const out = h('div', { class: 'sentence-out' });
    const formula = h('div', { class: 'small muted', style: { marginTop: '6px' } });
    const forms = h('div', { class: 'small', style: { marginTop: '6px' } });
    const sel = (k, opts) => { const el = h('select', null, opts.map(([v, l]) => h('option', { value: v, selected: v === st[k] }, l))); el.addEventListener('change', () => { st[k] = el.value; paint(); }); return el; };
    const paint = () => {
      const [v, rest] = VERBS.find((x) => x[0] === st.verb);
      const r = g.conj({ sub: st.sub, verb: v, tense: st.tense, form: st.form, contract: st.contract, rest: rest + (st.time ? ' ' + g.tenses[st.tense].when : '') });
      out.innerHTML = '';
      r.parts.forEach((p) => out.append(h('span', { class: 'part k-' + p.k }, p.t)));
      out.append(h('b', null, st.form === 'q' ? '?' : '.'), en.spk(r.text));
      formula.innerHTML = `<b>${g.tenses[st.tense].name}</b> = <span class="mono">${g.tenses[st.tense].form}</span> · ${g.tenses[st.tense].use}`;
      const F = g.forms(v);
      forms.innerHTML = `Verb forms: <b>${F.base}</b> · ${F.s} · ${F.ing} · past <b>${F.past}</b> · past participle <b>${F.pp}</b>${F.irregular ? ' <span class="lvl-chip lvl-B2">irregular</span>' : ''}`;
    };
    const ctrls = h('div', { class: 'ctrl-grid' },
      h('label', null, 'Subject', sel('sub', Object.keys(g.subjects).map((x) => [x, x]))),
      h('label', null, 'Verb', sel('verb', VERBS.map(([v]) => [v, v]))),
      keys.length > 1 ? h('label', null, 'Tense', sel('tense', keys.map((k) => [k, g.tenses[k].name]))) : null,
      h('label', null, 'Form', sel('form', [['pos', '➕ Positive'], ['neg', '➖ Negative'], ['q', '❓ Question']])));
    const tog = (k, label) => { const cb = h('input', { type: 'checkbox', checked: st[k] }); cb.addEventListener('change', () => { st[k] = cb.checked; paint(); }); return h('label', { class: 'switch' }, cb, h('span', { class: 'switch-track' }), label); };
    const tableBtn = h('button', { class: 'btn', type: 'button' }, keys.length > 1 ? '📋 Show this verb in every tense' : '📋 Show all persons');
    const tableBox = h('div');
    tableBtn.addEventListener('click', () => {
      tableBox.innerHTML = '';
      const [v, rest] = VERBS.find((x) => x[0] === st.verb);
      const rows = keys.length > 1
        ? keys.map((k) => [g.tenses[k].name, ...['pos', 'neg', 'q'].map((f) => g.conj({ sub: st.sub, verb: v, tense: k, form: f, contract: st.contract, rest }).text)])
        : ['I', 'you', 'he', 'she', 'we', 'they'].map((sb) => [sb, ...['pos', 'neg', 'q'].map((f) => g.conj({ sub: sb, verb: v, tense: keys[0], form: f, contract: st.contract, rest }).text)]);
      tableBox.append(h('div', { class: 'cmp-wrap', style: { marginTop: '10px' } }, h('table', { class: 'cmp-table' },
        h('tr', null, ['', '➕ Positive', '➖ Negative', '❓ Question'].map((x) => h('th', null, x))),
        rows.map((r) => h('tr', null, r.map((x, i) => h('td', null, i ? h('span', { class: 'w-row', style: { gap: '6px', flexWrap: 'nowrap' } }, en.spk(x), x) : h('b', null, x))))))));
    });
    c.append(h('div', { class: 'w-title' }, '⚙️ Tense machine — build any sentence'), ctrls, h('div', { class: 'w-row', style: { marginBottom: '10px' } }, tog('contract', 'Contractions'), tog('time', 'Add a time phrase')), out, formula, forms,
      h('div', { class: 'legend' }, h('span', { class: 'part k-subj' }, 'subject'), h('span', { class: 'part k-aux' }, 'auxiliary (helper)'), h('span', { class: 'part k-not' }, 'not'), h('span', { class: 'part k-verb' }, 'main verb'), h('span', { class: 'part k-rest' }, 'the rest')),
      h('div', { style: { marginTop: '10px' } }, tableBtn), tableBox);
    paint();
  };

  // =========================== Prepositions ===========================
  const PREP = {
    time: {
      rows: [
        ['in', 'var(--c-basics)', 'Long periods', 'months, years, seasons, centuries, parts of the day', ['in July', 'in 2020', 'in (the) summer', 'in the morning', 'in the 1990s', 'in two weeks']],
        ['on', 'var(--c-comm)', 'Days & dates', 'days of the week, dates, special days', ['on Monday', 'on 5 May', 'on my birthday', 'on Christmas Day', 'on Friday morning']],
        ['at', 'var(--c-data)', 'Exact times', 'clock times, short moments, holidays (UK)', ['at 5 pm', 'at noon', 'at night', 'at the moment', 'at the weekend (UK)', 'at Christmas']],
      ],
      quiz: [['Monday', 1], ['2019', 0], ['7:30', 2], ['the evening', 0], ['my birthday', 1], ['night', 2], ['March', 0], ['the moment', 2], ['New Year’s Day', 1], ['the winter', 0], ['midnight', 2], ['Tuesday afternoon', 1], ['the 21st century', 0], ['lunchtime', 2], ['10 June', 1]],
      note: '⚠️ No preposition before <b>this, next, last, every, today, tomorrow, yesterday</b>: “I’ll call you <b>next Monday</b>” (not “on next Monday”). US English says “<b>on</b> the weekend”.',
    },
    place: {
      rows: [
        ['in', 'var(--c-basics)', 'Inside / enclosed or big areas', 'rooms, buildings, cities, countries, cars', ['in the kitchen', 'in Dubai', 'in a taxi', 'in the box', 'in the photo', 'in bed']],
        ['on', 'var(--c-comm)', 'Surfaces, lines & public transport', 'tables, walls, floors, roads, buses, trains', ['on the table', 'on the wall', 'on the 3rd floor', 'on the bus', 'on the train', 'on the screen']],
        ['at', 'var(--c-data)', 'A point / a place for an activity', 'addresses, stops, events, work, school', ['at the door', 'at 21 King Street', 'at the airport', 'at work', 'at a party', 'at the bus stop']],
      ],
      quiz: [['the car', 0], ['the bus', 1], ['the airport', 2], ['London', 0], ['the wall', 1], ['work', 2], ['the second floor', 1], ['the meeting', 2], ['the kitchen', 0], ['the plane', 1], ['the corner of the street', 2], ['a taxi', 0], ['the page', 1], ['home', 2], ['Japan', 0]],
      note: '⚠️ <b>in</b> a car / taxi (small, you sit inside) but <b>on</b> a bus / train / plane (big, you can walk around). We say <b>at home</b> and go <b>home</b> (no “to”).',
    },
  };
  W['prep-pyramid'] = (root, o) => {
    const c = card(root);
    const P = PREP[o.mode === 'place' ? 'place' : 'time'];
    const det = h('div', { class: 'w-note' }, 'Click a level of the pyramid.');
    const pyr = h('div', { class: 'pyr' });
    P.rows.forEach(([p, col, name, what, ex], k) => {
      const b = h('button', { class: 'pyr-row', type: 'button', style: { background: col, width: (100 - k * 22) + '%' } }, p.toUpperCase(), h('small', null, name));
      b.addEventListener('click', () => {
        pyr.querySelectorAll('.pyr-row').forEach((x) => x.classList.toggle('on', x === b));
        det.className = 'w-note';
        det.innerHTML = `<b>${p}</b> → ${what}`;
        det.append(h('div', { class: 'word-chips', style: { marginTop: '8px' } }, ex.map((x) => h('span', { class: 'word-chip', onclick: () => en.say(x) }, x, en.spk(x)))));
      });
      pyr.append(b);
    });
    // quick test
    let q = null, score = 0, n = 0;
    const qBox = h('div');
    const nextQ = () => {
      q = P.quiz[Math.floor(Math.random() * P.quiz.length)];
      qBox.innerHTML = '';
      const msg = h('div', { class: 'small muted' }, `score ${score}/${n}`);
      qBox.append(h('div', { class: 'big-prompt' }, '___ ' + q[0]), h('div', { class: 'w-row', style: { justifyContent: 'center' } }, ['in', 'on', 'at'].map((p, k) => h('button', { class: 'btn big', type: 'button', onclick: () => {
        n++;
        const ok = k === q[1];
        if (ok) { score++; en.xp.add(1); }
        msg.innerHTML = (ok ? '✅ ' : '❌ ') + `<b>${['in', 'on', 'at'][q[1]]} ${q[0]}</b> — ${P.rows[q[1]][2].toLowerCase()}. `;
        en.say(['in', 'on', 'at'][q[1]] + ' ' + q[0]);
        setTimeout(nextQ, 1400);
        msg.className = 'w-note ' + (ok ? 'good' : 'bad');
      } }, p))), h('div', { style: { marginTop: '10px', textAlign: 'center' } }, msg));
    };
    c.append(h('div', { class: 'w-title' }, o.mode === 'place' ? 'IN / ON / AT for place: from big to exact' : 'IN / ON / AT for time: from big to exact'), pyr, det,
      h('p', { class: 'small', style: { marginTop: '10px' }, html: P.note }),
      h('div', { class: 'w-title', style: { marginTop: '16px' } }, '⚡ Quick test: in, on or at?'), qBox);
    nextQ();
  };

  W['freq-scale'] = (root) => {
    W.scale(root, {
      title: 'How often? Adverbs of frequency',
      left: '0% — never', right: '100% — always',
      items: [['always', 100, 'I always check my email first.'], ['usually', 90, 'She usually walks to work.'], ['normally', 80, 'We normally finish at six.'], ['often', 70, 'They often eat out on Fridays.'],
        ['sometimes', 50, 'I sometimes work late.'], ['occasionally', 30, 'He occasionally plays golf.'], ['rarely', 10, 'We rarely have meetings on Fridays.'], ['hardly ever', 5, 'I hardly ever watch TV.'], ['never', 0, 'She never drinks coffee.']],
    });
    const c = card(root);
    const rounds = [
      { s: ['I', 'drink', 'coffee', 'in the morning'], adv: 'usually', at: 1, why: 'Before the main verb: “I usually drink…”' },
      { s: ['She', 'is', 'late', 'for meetings'], adv: 'never', at: 2, why: 'After the verb be: “She is never late.”' },
      { s: ['We', 'have', 'been', 'to Japan'], adv: 'never', at: 2, why: 'After the first auxiliary: “We have never been…”' },
      { s: ['They', 'go', 'to the gym', 'on Saturdays'], adv: 'often', at: 1, why: 'Before the main verb: “They often go…”' },
      { s: ['He', 'can', 'remember', 'names'], adv: 'always', at: 2, why: 'After a modal verb (can, will, should…): “He can always remember…”' },
      { s: ['I', 'am', 'tired', 'after work'], adv: 'always', at: 2, why: 'After be: “I am always tired…”' },
      { s: ['Do', 'you', 'work', 'at weekends'], adv: 'usually', at: 2, why: 'In questions it goes after the subject: “Do you usually work…?”' },
    ];
    let i = 0;
    const box = h('div');
    const next = () => {
      const r = rounds[i % rounds.length];
      box.innerHTML = '';
      const msg = h('div', { class: 'w-note' }, `Where does “${r.adv}” go? Tap a gap.`);
      const row = h('div', { class: 'sentence-out' });
      let done = false;
      r.s.forEach((w, k) => {
        if (k > 0) {
          const gap = h('button', { class: 'tok', type: 'button', style: { padding: '4px 8px', borderStyle: 'dashed' } }, '＋');
          gap.addEventListener('click', () => {
            if (done) return; done = true;
            const ok = k === r.at;
            const full = [...r.s.slice(0, r.at), r.adv, ...r.s.slice(r.at)].join(' ') + (r.s[0] === 'Do' ? '?' : '.');
            msg.className = 'w-note ' + (ok ? 'good' : 'bad');
            msg.innerHTML = (ok ? '✅ ' : '❌ ') + `<b>${full}</b> — ${r.why} `;
            msg.append(en.spk(full), ' ', h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; next(); } }, 'Next →'));
            if (ok) en.xp.add(2);
          });
          row.append(gap);
        }
        row.append(h('span', { class: 'part k-rest' }, w));
      });
      box.append(row, h('div', { style: { marginTop: '10px' } }, msg));
    };
    c.append(h('div', { class: 'w-title' }, '📍 Where does the adverb go?'), box);
    next();
  };

  // =========================== Articles & nouns ===========================
  const anFor = (w) => {
    const x = w.trim();
    if (!x) return '';
    if (/^[A-Z]{2,6}$/.test(x)) return /^[AEFHILMNORSX]/.test(x) ? 'an' : 'a';
    const l = x.toLowerCase();
    if (/^(hour|honest|honou?r|heir)/.test(l)) return 'an';
    if (/^(uni|use|usu|uti|eu|one|once|ewe|ufo|ura|uro|uk\b|us\b)/.test(l)) return 'a';
    return /^[aeiou]/.test(l) ? 'an' : 'a';
  };
  en.anFor = anFor;
  W['article-flow'] = (root) => {
    const c = card(root);
    const trail = h('div', { class: 'flow-trail' });
    const box = h('div');
    const NODES = {
      start: ['What kind of noun is it?', [['🍎 Singular countable (one car, one idea)', 'sing'], ['🍎🍎 Plural (cars, ideas)', 'pl'], ['💧 Uncountable (water, advice, software)', 'pl']]],
      sing: ['Does the listener know <b>which one</b> you mean? (mentioned before, the only one, or clear from context)', [['Yes — a specific one', 'THE'], ['No — any one / first mention / a job', 'A']]],
      pl: ['Are you talking about <b>specific</b> ones the listener knows, or things <b>in general</b>?', [['Specific: “the ones I told you about”', 'THE'], ['In general: all of them / any', 'ZERO']]],
    };
    const RES = {
      THE: ['THE', 'Use <b>the</b>.', ['Can you close the door?', 'The meeting starts at ten.', 'The sun is very strong today.', 'I read the report you sent.']],
      A: ['A / AN', 'Use <b>a</b> before a consonant SOUND, <b>an</b> before a vowel SOUND.', ['I need a laptop.', 'She’s an engineer.', 'It takes an hour.', 'He studies at a university.']],
      ZERO: ['∅ (no article)', 'Use <b>no article</b> for plurals and uncountables in general.', ['Dogs are loyal.', 'I love coffee.', 'Information is power.', 'Engineers solve problems.']],
    };
    const go = (k, path) => {
      trail.innerHTML = ''; path.forEach((p) => trail.append(h('span', { html: p })));
      box.innerHTML = '';
      if (RES[k]) {
        const [big, t, ex] = RES[k];
        box.append(h('div', { class: 'flow-result' }, big), h('p', { html: t, style: { margin: '10px 0' } }), ex.map((x) => en.line(x)),
          h('button', { class: 'btn', type: 'button', style: { marginTop: '10px' }, onclick: () => go('start', []) }, '↺ Start again'));
        return;
      }
      const [q, opts] = NODES[k];
      box.append(h('div', { class: 'flow-q', html: q }), h('div', { class: 'quiz-opts' }, opts.map(([t, nx]) => h('button', { class: 'quiz-opt', type: 'button', onclick: () => go(nx, [...path, t.replace(/\s*\(.*\)/, '')]) }, t))));
    };
    c.append(h('div', { class: 'w-title' }, '🧭 Which article? Follow the questions'), trail, box);
    go('start', []);
    // a / an checker
    const inp = h('input', { class: 'text-in', type: 'text', placeholder: 'Type a word: hour, user, MBA, apple…', autocapitalize: 'off' });
    const out = h('span', { class: 'big-out' });
    const why = h('div', { class: 'small muted' });
    const upd = () => {
      const w = inp.value.trim();
      const a = anFor(w);
      out.textContent = w ? `${a} ${w}` : '';
      why.textContent = !w ? 'It’s about the first SOUND, not the first letter.' : /^(hour|honest|honou?r|heir)/i.test(w) ? 'The h is silent, so it starts with a vowel sound → an.' : /^(uni|use|usu|uti|eu)/i.test(w) ? 'Starts with a “you” sound (/j/) — a consonant sound → a.' : /^(one|once)/i.test(w) ? 'Starts with a “w” sound → a.' : /^[A-Z]{2,6}$/.test(w) ? `Letters are read one by one: “${w[0]}” is pronounced ${/^[AEFHILMNORSX]/.test(w) ? 'with a vowel sound (an)' : 'with a consonant sound (a)'}.` : a === 'an' ? 'Vowel sound → an.' : 'Consonant sound → a.';
    };
    inp.addEventListener('input', upd);
    c.append(h('div', { class: 'w-title', style: { marginTop: '16px' } }, '🔤 a or an? Type any word'), h('div', { class: 'w-row' }, inp, out, h('button', { class: 'spk', type: 'button', onclick: () => en.say(out.textContent) }, '🔊')), why);
    ['hour', 'user', 'MBA', 'European', 'honest', 'umbrella'].forEach((w) => why.before && null);
    upd();
  };

  W['countable-sort'] = (root) => {
    const items = [['advice', 1], ['information', 1], ['chair', 0], ['furniture', 1], ['idea', 0], ['news', 1], ['job', 0], ['work (= tasks)', 1], ['suitcase', 0], ['luggage', 1],
      ['equipment', 1], ['tool', 0], ['feedback', 1], ['comment', 0], ['money', 1], ['coin', 0], ['traffic', 1], ['car', 0], ['research', 1], ['study', 0], ['homework', 1], ['software', 1], ['app', 0], ['bread', 1]];
    W.sort(root, {
      title: 'Countable or uncountable?',
      bins: ['🍎 Countable<br><span class="small muted">a / an, plural -s, many</span>', '💧 Uncountable<br><span class="small muted">no a/an, no -s, much</span>'],
      items: en.pick(items, 12).map(([w, k]) => [w, k, k ? 'Uncountable: no plural — say “some ' + w.replace(/ \(.*\)/, '') + '” or “a piece of …”.' : 'Countable: you can say “a/one ' + w + '” and “two ' + w + 's”.']),
    });
    const c = card(root);
    c.append(h('div', { class: 'w-title' }, '🔢 much, many, a lot of, a few, a little'),
      h('div', { class: 'cmp-wrap' }, h('table', { class: 'cmp-table' },
        h('tr', null, ['', '🍎 Countable', '💧 Uncountable'].map((x) => h('th', null, x))),
        [['Questions & negatives', 'How <b>many</b> emails? Not <b>many</b>.', 'How <b>much</b> time? Not <b>much</b>.'],
          ['Positive (informal)', '<b>a lot of / lots of</b> emails', '<b>a lot of / lots of</b> time'],
          ['Small amount (positive)', '<b>a few</b> emails (= some)', '<b>a little</b> time (= some)'],
          ['Small amount (negative feeling)', '<b>few</b> emails (= almost none)', '<b>little</b> time (= almost none)'],
          ['Some / any', '<b>some</b> ideas, any ideas?', '<b>some</b> advice, any advice?']]
          .map((r) => h('tr', null, r.map((x, i) => h(i ? 'td' : 'th', { html: x })))))));
    const box = h('div', { style: { marginTop: '12px' } });
    c.append(box);
    en.practice(box, [
      { t: 'mcq', q: 'How ___ information do you need?', o: ['many', 'much'], a: 1, why: 'information is uncountable → much.' },
      { t: 'mcq', q: 'There aren’t ___ people here yet.', o: ['many', 'much'], a: 0, why: 'people is a plural countable noun → many.' },
      { t: 'mcq', q: 'Can I give you ___?', o: ['an advice', 'some advice', 'advices'], a: 1, why: 'advice is uncountable: some advice / a piece of advice.' },
      { t: 'mcq', q: 'I have ___ questions about the contract.', o: ['a few', 'a little'], a: 0, why: 'questions are countable → a few.' },
      { t: 'mcq', q: 'We still have ___ time before the deadline.', o: ['a few', 'a little'], a: 1, why: 'time (amount) is uncountable → a little.' },
    ], { title: 'Quick check', xp: 2, kind: 'countable' });
  };

  W.comparatives = (root) => {
    const c = card(root);
    const inp = h('input', { class: 'text-in', type: 'text', value: 'expensive', autocapitalize: 'off', style: { minWidth: '200px' } });
    const out = h('div');
    const upd = () => {
      const a = inp.value.trim().toLowerCase();
      const r = g.compare(a);
      out.innerHTML = '';
      if (!r) return;
      const comp = r.comp.split(' / ')[0].replace(/\s*\(.*\)/, ''), sup = r.sup.split(' / ')[0].replace(/\s*\(.*\)/, '');
      const s1 = `This one is ${comp} than that one.`, s2 = `It’s ${sup} one in the shop.`;
      out.append(h('div', { class: 'tense-info' },
        h('div', null, h('b', null, 'Adjective'), h('span', { class: 'big-out' }, a)),
        h('div', null, h('b', null, 'Comparative'), h('span', { class: 'big-out', style: { color: 'var(--c-scale)' } }, r.comp)),
        h('div', null, h('b', null, 'Superlative'), h('span', { class: 'big-out', style: { color: 'var(--c-comm)' } }, r.sup))),
      h('p', { style: { margin: '10px 0 4px' } }, '📏 ', r.rule), en.line(s1), en.line(s2));
    };
    inp.addEventListener('input', upd);
    c.append(h('div', { class: 'w-title' }, 'Type any adjective'), h('div', { class: 'w-row' }, inp,
      h('div', { class: 'chipset' }, ['cheap', 'big', 'happy', 'good', 'bad', 'far', 'modern', 'nice', 'busy', 'tired', 'interesting', 'clever'].map((w) => h('button', { class: 'fchip', type: 'button', onclick: () => { inp.value = w; upd(); } }, w)))), out);
    upd();
  };

  W['adj-order'] = (root) => {
    const c = card(root);
    const CAT = ['opinion', 'size', 'age', 'shape', 'colour', 'origin', 'material', 'purpose'];
    const rounds = [
      [['lovely', 0], ['little', 1], ['old', 2]], [['big', 1], ['black', 4], ['leather', 6]], [['beautiful', 0], ['long', 1], ['blue', 4], ['silk', 6]],
      [['small', 1], ['round', 3], ['wooden', 6]], [['nice', 0], ['new', 2], ['Japanese', 5]], [['ugly', 0], ['old', 2], ['plastic', 6]],
      [['expensive', 0], ['German', 5], ['sports', 7]], [['huge', 1], ['modern', 2], ['glass', 6]], [['cute', 0], ['little', 1], ['white', 4]],
      [['comfortable', 0], ['grey', 4], ['cotton', 6]], [['strange', 0], ['square', 3], ['metal', 6]], [['delicious', 0], ['Italian', 5], ['ice-cream', 7]],
    ];
    const nouns = ['house', 'bag', 'dress', 'table', 'car', 'chair', 'car', 'office building', 'dog', 'T-shirt', 'box', 'shop'];
    const box = h('div');
    let i = 0, score = 0;
    const order = rounds.map((_, k) => k);
    const next = () => {
      const k = order[i % order.length];
      const adjs = rounds[k], noun = nouns[k];
      box.innerHTML = '';
      const built = h('div', { class: 'order-slots' }), src = h('div', { class: 'tok-pool' });
      const msg = h('div', { class: 'w-note' }, `Put the adjectives in order before “${noun}”.`);
      const picked = [];
      en.shuffle(adjs).forEach((a) => {
        const b = h('button', { class: 'tok', type: 'button' }, a[0]);
        b.addEventListener('click', () => {
          if (picked.length === adjs.length) return;
          if (b.parentNode === src) { built.append(b); picked.push(a); } else { src.append(b); picked.splice(picked.indexOf(a), 1); }
          if (picked.length === adjs.length) {
            const right = adjs.slice().sort((x, y) => x[1] - y[1]);
            const ok = picked.every((p, j) => p[1] === right[j][1]);
            const phrase = `${anFor(right[0][0])} ${right.map((x) => x[0]).join(' ')} ${noun}`;
            msg.className = 'w-note ' + (ok ? 'good' : 'bad');
            msg.innerHTML = (ok ? '✅ ' : '❌ ') + `<b>${phrase}</b> — ` + right.map((x) => `${x[0]} <span class="muted small">(${CAT[x[1]]})</span>`).join(' → ') + ' ';
            msg.append(en.spk(phrase), ' ', h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; next(); } }, 'Next →'));
            if (ok) { score++; en.xp.add(2); }
          }
        });
        src.append(b);
      });
      box.append(h('div', { class: 'small muted' }, `score ${score}`), built, h('div', { class: 'w-row' }, src, h('span', { class: 'part k-obj' }, noun)), msg);
    };
    c.append(h('div', { class: 'w-title' }, 'Adjective order: OSASCOMP'),
      h('div', { class: 'chain-strip', style: { display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '12px' } }, CAT.map((x, k) => [h('span', { class: 'fchip on', style: { cursor: 'default' } }, `${k + 1}. ${x}`), k < CAT.length - 1 ? '→' : ''])),
      box, h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'In real life we rarely use more than 2–3 adjectives together. Opinion (nice, ugly) always comes before facts (size, colour…).'));
    en.shuffle(order).forEach((v, k) => { order[k] = v; });
    next();
  };

  W['question-builder'] = (root) => {
    const c = card(root);
    c.append(h('div', { class: 'w-title' }, 'Question word order: Q · A · S · I'),
      h('div', { class: 'legend', style: { marginBottom: '10px' } }, h('span', { class: 'part k-obj' }, 'Question word'), h('span', { class: 'part k-aux' }, 'Auxiliary'), h('span', { class: 'part k-subj' }, 'Subject'), h('span', { class: 'part k-verb' }, 'Infinitive / main verb'), h('span', { class: 'part k-rest' }, 'the rest')),
      h('p', { class: 'small muted' }, 'The auxiliary (do / does / did / is / have / will / can) jumps in FRONT of the subject. Exception: when the question word IS the subject (Who called?), there is no do.'));
    en.orderRounds(c, [
      { toks: [['where', 'obj'], ['do', 'aux'], ['you', 'subj'], ['work', 'verb']], end: '?', why: 'Q + do + subject + verb.' },
      { toks: [['what', 'obj'], ['did', 'aux'], ['she', 'subj'], ['say', 'verb']], end: '?', why: 'Past: did + base verb (not “said”).' },
      { toks: [['how long', 'obj'], ['have', 'aux'], ['you', 'subj'], ['lived', 'verb'], ['here', 'rest']], end: '?', why: 'Present perfect: have + subject + past participle.' },
      { toks: [['why', 'obj'], ['is', 'aux'], ['he', 'subj'], ['leaving', 'verb'], ['early', 'rest']], end: '?', why: 'Continuous: be + subject + -ing.' },
      { toks: [['when', 'obj'], ['will', 'aux'], ['they', 'subj'], ['arrive', 'verb']], end: '?', why: 'Future: will + subject + verb.' },
      { toks: [['does', 'aux'], ['your manager', 'subj'], ['know', 'verb']], end: '?', why: 'Yes/no question: no question word, start with the auxiliary.' },
      { toks: [['who', 'subj'], ['called', 'verb'], ['you', 'rest']], end: '?', why: 'Subject question: “who” is the subject, so no did — “Who called you?”' },
      { toks: [['can', 'aux'], ['you', 'subj'], ['help', 'verb'], ['me', 'rest']], end: '?', why: 'Modal + subject + verb.' },
      { toks: [['how often', 'obj'], ['do', 'aux'], ['you', 'subj'], ['go', 'verb'], ['to the gym', 'rest']], end: '?', why: 'How often + do + subject + verb.' },
      { toks: [['what', 'subj'], ['happened', 'verb'], ['yesterday', 'rest']], end: '?', why: 'Subject question: “What happened?” (not “What did happen?”).' },
    ], { labels: { obj: 'Q-word', aux: 'aux', subj: 'subject', verb: 'verb', rest: 'rest' } });
  };

  // =========================== Modals ===========================
  W['modal-scale'] = (root) => {
    const c = card(root);
    let mode = 'now';
    const body = h('div');
    const paint = () => {
      body.innerHTML = '';
      if (mode === 'oblig') {
        const rows = [
          ['must', 95, 'Strong obligation — often the speaker’s own rule or a written rule.', 'I must call my mum tonight.'],
          ['have to', 90, 'Obligation from outside (rules, laws, the boss).', 'We have to wear a badge in the office.'],
          ['need to', 80, 'It’s necessary.', 'I need to finish this by five.'],
          ['should / ought to', 60, 'Advice — the right or sensible thing.', 'You should back up your files.'],
          ['don’t have to / don’t need to', 10, 'NOT necessary — you can, but it’s optional.', 'You don’t have to come — it’s optional.'],
          ['mustn’t', 0, 'PROHIBITED — don’t do it!', 'You mustn’t share your password.'],
        ];
        body.append(h('div', { class: 'hbars' }, rows.map(([m, v, t, ex], i) => h('div', { class: 'hbar', style: { cursor: 'pointer' }, onclick: () => en.say(ex) },
          h('span', { class: 'hb-l' }, h('b', null, m)), h('span', { class: 'hb-track' }, h('i', { style: { width: Math.max(4, v) + '%', background: i === 5 ? 'var(--bad)' : i === 4 ? 'var(--muted)' : 'var(--c-comm)' } })), h('span', { class: 'small' }, t, ' ', h('i', { class: 'muted' }, ex))))),
        h('p', { class: 'small', style: { marginTop: '10px' }, html: '⚠️ The big trap: <b>mustn’t</b> = forbidden, but <b>don’t have to</b> = not necessary. “You mustn’t come” ≠ “You don’t have to come”.' }));
        return;
      }
      const past = mode === 'past';
      W.scale(body, {
        title: past ? 'How sure are you about the PAST? (modal + have + past participle)' : 'How sure are you? (present)',
        left: '0% — impossible', right: '100% — certain',
        items: past
          ? [['was', 100, 'She was at home.'], ['must have been', 95, 'She must have been at home — her car was outside.'], ['might / may have been', 50, 'She might have been at home, I’m not sure.'], ['could have been', 40, 'It could have been the cat.'], ['can’t have been', 5, 'It can’t have been her — she was in Paris.'], ['wasn’t', 0, 'She wasn’t at home.']]
          : [['is', 100, 'It is John.'], ['must be', 95, 'That must be John — he always calls at nine.'], ['should be', 80, 'He should be here soon — he left an hour ago.'], ['may be', 50, 'He may be in a meeting.'], ['might be', 40, 'He might be stuck in traffic.'], ['could be', 35, 'It could be the network.'], ['can’t be', 5, 'That can’t be John — he’s on holiday.'], ['isn’t', 0, 'It isn’t John.']],
      });
    };
    c.append(h('div', { class: 'w-row', style: { marginBottom: '10px' } }, seg([['now', '🔍 Certainty now'], ['past', '🕰️ Certainty about the past'], ['oblig', '📜 Obligation']], mode, (v) => { mode = v; paint(); })), body);
    paint();
  };

  // =========================== Conditionals ===========================
  const COND = [
    { k: 'Zero', real: 100, ifc: 'If + present', res: 'present', meaning: 'Always true — facts and general rules.', ex: ['If you heat ice, it melts.', 'If I drink coffee late, I can’t sleep.'] },
    { k: 'First', real: 70, ifc: 'If + present', res: 'will + verb', meaning: 'A real, possible future situation.', ex: ['If it rains, we’ll stay inside.', 'If you send me the file, I’ll review it today.'] },
    { k: 'Second', real: 10, ifc: 'If + past simple', res: 'would + verb', meaning: 'Imaginary or unlikely — now or in the future.', ex: ['If I had more time, I would learn the guitar.', 'If I were you, I’d ask for a raise.'] },
    { k: 'Third', real: 0, ifc: 'If + past perfect', res: 'would have + past participle', meaning: 'Imaginary PAST — it didn’t happen. Often regret.', ex: ['If I had left earlier, I wouldn’t have missed the train.', 'If we had tested it, we would have found the bug.'] },
    { k: 'Mixed', real: 0, ifc: 'If + past perfect', res: 'would + verb (now)', meaning: 'An imaginary past with a result NOW.', ex: ['If I had taken that job, I would live in London now.', 'If she hadn’t missed the flight, she would be here.'] },
  ];
  W['cond-explorer'] = (root) => {
    const c = card(root);
    const det = h('div');
    const rows = COND.map((C) => {
      const b = h('button', { class: 'cell-btn', type: 'button' }, h('b', null, C.k + ' conditional'), h('small', { class: 'mono' }, `${C.ifc}, ${C.res}`));
      b.addEventListener('click', () => show(C, b));
      return b;
    });
    function show(C, b) {
      rows.forEach((x) => x.classList.toggle('on', x === b));
      det.innerHTML = '';
      det.append(h('div', { class: 'card', style: { marginTop: '10px', boxShadow: 'none' } },
        h('div', { class: 'w-row' }, h('b', null, C.k + ' conditional'), h('span', { class: 'small muted' }, C.meaning)),
        h('div', { class: 'sentence-out', style: { margin: '10px 0', fontSize: '1rem' } }, h('span', { class: 'part k-aux' }, C.ifc), ',', h('span', { class: 'part k-verb' }, C.res)),
        h('div', { class: 'hbar' }, h('span', { class: 'hb-l' }, 'How real?'), h('span', { class: 'hb-track' }, h('i', { style: { width: Math.max(3, C.real) + '%', background: C.real > 50 ? 'var(--good)' : C.real > 0 ? 'var(--warn)' : 'var(--bad)' } })), h('b', null, C.real ? (C.real === 100 ? 'always true' : C.real > 50 ? 'possible' : 'unlikely') : 'impossible (past is fixed)')),
        C.ex.map((x) => en.line(x))));
    }
    c.append(h('div', { class: 'w-title' }, 'The conditionals — from real to imaginary'), h('div', { class: 'quiz-opts' }, rows), det);
    show(COND[1], rows[1]);
    // ladder of the same idea
    const ladder = [
      ['Real future', 'If I have time, I will help you.', 'good'],
      ['Imaginary now', 'If I had time, I would help you.', 'warn'],
      ['Imaginary past', 'If I had had time, I would have helped you.', 'bad'],
    ];
    c.append(h('div', { class: 'w-title', style: { marginTop: '16px' } }, '🪜 Same idea, three levels of reality'),
      ladder.map(([lab, t, col]) => h('div', { class: 'say-line' }, h('span', { class: 'fchip', style: { borderColor: `var(--${col})`, color: `var(--${col})`, cursor: 'default', minWidth: '130px', textAlign: 'center' } }, lab), en.spk(t), h('span', null, t))),
      h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'Never put will/would in the if-clause: “If it will rain” ✗ → “If it rains” ✓. “If I were you” is the standard advice form (were for all persons).'));
  };

  // =========================== Passive ===========================
  W['passive-flip'] = (root) => {
    const c = card(root);
    const SENT = [
      ['Priya', false, 'write', 'the report', false], ['The company', false, 'hire', 'new engineers', true], ['Someone', false, 'steal', 'my bike', false],
      ['The team', false, 'fix', 'the bug', false], ['Millions of people', true, 'watch', 'the final', false], ['The chef', false, 'cook', 'the meals', true],
      ['Our CI pipeline', false, 'deploy', 'the app', false], ['The manager', false, 'approve', 'the requests', true],
    ];
    const TK = ['pres-simple', 'pres-cont', 'pres-perf', 'past-simple', 'past-cont', 'past-perf', 'fut-will', 'fut-going'];
    const st = { s: 0, tense: 'past-simple', passive: true };
    const outA = h('div', { class: 'sentence-out' }), outP = h('div', { class: 'sentence-out' });
    const note = h('div', { class: 'small muted', style: { marginTop: '8px' } });
    const paint = () => {
      const [agent, agPl, verb, obj, objPl] = SENT[st.s];
      const A = g.conj({ sub: agent, plural: agPl, verb, tense: st.tense, form: 'pos', rest: obj });
      const vague = /^someone$/i.test(agent);
      const P = g.conj({ sub: obj, plural: objPl, verb, tense: st.tense, form: 'pos', voice: 'passive', agent: vague ? '' : (/^[A-Z][a-z]+$/.test(agent) && !/^The|Our|Millions/.test(agent) ? agent : agent.charAt(0).toLowerCase() + agent.slice(1)) });
      const paintOne = (box, r, isP) => {
        box.innerHTML = '';
        r.parts.forEach((p) => {
          let cls = 'k-' + p.k;
          if (p.k === 'subj') cls = isP ? 'k-obj' : 'k-subj';
          if (p.k === 'rest') cls = isP ? 'k-subj' : 'k-obj';
          box.append(h('span', { class: 'part ' + cls, style: { animation: 'pop-in .3s ease' } }, p.t));
        });
        box.append(h('b', null, '.'), en.spk(r.text));
      };
      paintOne(outA, A, false); paintOne(outP, P, true);
      note.innerHTML = `Passive = <b>be</b> (in the ${g.tenses[st.tense].name.toLowerCase()}) + <b>past participle</b> (${g.pp(verb)}).` + (vague ? ' “by someone” is dropped — the doer is unknown, which is the main reason to use the passive.' : '');
    };
    const sel = h('select', null, SENT.map((x, k) => h('option', { value: k }, `${x[0]} ${x[2]}… ${x[3]}`)));
    sel.addEventListener('change', () => { st.s = +sel.value; paint(); });
    const tsel = h('select', null, TK.map((k) => h('option', { value: k, selected: k === st.tense }, g.tenses[k].name)));
    tsel.addEventListener('change', () => { st.tense = tsel.value; paint(); });
    c.append(h('div', { class: 'w-title' }, '🔄 Active ↔ Passive'), h('div', { class: 'ctrl-grid' }, h('label', null, 'Sentence', sel), h('label', null, 'Tense', tsel)),
      h('div', { class: 'mini-title' }, 'Active — focus on WHO does it'), outA,
      h('div', { class: 'mini-title', style: { marginTop: '10px' } }, 'Passive — focus on WHAT happens / the result'), outP, note,
      h('div', { class: 'legend' }, h('span', { class: 'part k-subj' }, 'doer (agent)'), h('span', { class: 'part k-obj' }, 'thing affected'), h('span', { class: 'part k-aux' }, 'be (+ tense)'), h('span', { class: 'part k-verb' }, 'past participle')));
    paint();
  };

  // =========================== Reported speech ===========================
  W['reported-shift'] = (root) => {
    const c = card(root);
    const SHIFT = [['am / is', 'was'], ['are', 'were'], ['present simple (work)', 'past simple (worked)'], ['present continuous (am working)', 'past continuous (was working)'], ['present perfect (have done)', 'past perfect (had done)'], ['past simple (did)', 'past perfect (had done)'], ['will', 'would'], ['can', 'could'], ['may', 'might'], ['must', 'had to'], ['now / today', 'then / that day'], ['tomorrow', 'the next day / the following day'], ['yesterday', 'the day before / the previous day'], ['here / this', 'there / that']];
    const Q = [
      ['“I am tired.”', 'She said (that) she <span class="hl">was</span> tired.', 1],
      ['“I work in Dubai.”', 'He said he <span class="hl">worked</span> in Dubai.', 2],
      ['“We’re leaving tomorrow.”', 'They said they <span class="hl">were leaving</span> <span class="hl">the next day</span>.', 3],
      ['“I’ve finished the report.”', 'She said she <span class="hl">had finished</span> the report.', 4],
      ['“I saw the film yesterday.”', 'He said he <span class="hl">had seen</span> the film <span class="hl">the day before</span>.', 5],
      ['“I’ll call you later.”', 'She said she <span class="hl">would</span> call <span class="hl">me</span> later.', 6],
      ['“I can’t come today.”', 'He said he <span class="hl">couldn’t</span> come <span class="hl">that day</span>.', 7],
      ['“You must wear a badge here.”', 'The guard told us we <span class="hl">had to</span> wear a badge <span class="hl">there</span>.', 9],
      ['“Do you like sushi?”', 'She asked me <span class="hl">if I liked</span> sushi.', -1],
      ['“Where do you live?”', 'He asked me <span class="hl">where I lived</span>.', -1],
      ['“Please send me the file.”', 'She asked me <span class="hl">to send</span> her the file.', -1],
      ['“Don’t be late.”', 'My manager told me <span class="hl">not to be</span> late.', -1],
    ];
    const tbl = h('table', { class: 'mini-table' }, h('tr', null, h('th', null, 'Direct (what they said)'), h('th', null, '→ Reported')), SHIFT.map(([a, b]) => h('tr', null, h('td', null, a), h('td', null, h('b', null, b)))));
    const rowsEl = Array.from(tbl.querySelectorAll('tr')).slice(1);
    const out = h('div', { class: 'w-note' }, 'Pick a quote to report it.');
    const chips = h('div', { class: 'quiz-opts' }, Q.map(([d, r, k]) => h('button', { class: 'quiz-opt', type: 'button', onclick: (e) => {
      chips.querySelectorAll('.quiz-opt').forEach((x) => x.classList.toggle('right', x === e.currentTarget));
      rowsEl.forEach((tr, j) => tr.classList.toggle('on', j === k || (k === 3 && j === 11) || (k === 5 && j === 12) || (k === 7 && j === 10) || (k === 9 && j === 13)));
      out.className = 'w-note good'; out.innerHTML = '';
      out.append(...[en.line(d.replace(/[“”]/g, '')), h('div', { style: { fontSize: '1.15rem' } }, '➡️ ', h('span', { html: r }), ' ', en.spk(en.strip(r))),
        k < 0 ? h('div', { class: 'small muted' }, d.includes('?') ? 'Questions become statements: no do/does, no question mark; yes/no questions use if/whether.' : 'Requests and orders: ask / tell + someone + (not) to + verb.') : null].filter((n) => n != null));
    } }, d)));
    c.append(h('div', { class: 'w-title' }, '🗣️ ➡️ 📝 Reported speech: one step back in time'), h('div', { class: 'grid grid-2' }, h('div', null, chips), h('div', null, h('div', { class: 'cmp-wrap' }, tbl))), h('div', { style: { marginTop: '10px' } }, out),
      h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'You often DON’T need to backshift when the fact is still true or the report is very recent: “She said she lives in Dubai.” Use say (no person) vs tell (+ person): “He said that…” / “He told me that…”.'));
  };

  // =========================== Gerunds vs infinitives ===========================
  W['gerund-inf'] = (root) => {
    const ing = ['enjoy', 'avoid', 'finish', 'mind', 'suggest', 'consider', 'keep', 'practise', 'miss', 'deny', 'imagine', 'risk', 'can’t help', 'look forward to'];
    const to = ['want', 'decide', 'plan', 'hope', 'agree', 'refuse', 'promise', 'need', 'expect', 'manage', 'offer', 'afford', 'learn', 'seem'];
    const both = ['stop', 'remember', 'forget', 'try', 'regret', 'like', 'love', 'start', 'begin'];
    W.sort(root, {
      title: 'Which pattern does the verb take?',
      bins: ['+ <b>-ing</b><br><span class="small muted">I enjoy <b>reading</b></span>', '+ <b>to</b> + verb<br><span class="small muted">I want <b>to read</b></span>', '<b>both</b><br><span class="small muted">(sometimes the meaning changes)</span>'],
      items: [...en.pick(ing, 5).map((v) => [v, 0, `${v} + -ing: “I ${v} working late.”`.replace('I deny working late', 'He denied taking it')]), ...en.pick(to, 5).map((v) => [v, 1, `${v} + to: “I ${v} to finish it.”`]), ...en.pick(both, 3).map((v) => [v, 2, 'Both are possible — check the meaning below.'])].map(([v, k, why]) => [v, k, k === 0 ? `${v} + -ing (e.g. “${v} doing”)` : k === 1 ? `${v} + to (e.g. “${v} to do”)` : why]),
    });
    W.flip(root, {
      title: '🔀 Same verb, different meaning — tap each card',
      cards: [
        ['I <b>stopped smoking</b>.', 'I quit — I don’t smoke any more.'], ['I <b>stopped to smoke</b>.', 'I paused (what I was doing) in order to smoke.'],
        ['<b>Remember to lock</b> the door.', 'Don’t forget — do it in the future.'], ['I <b>remember locking</b> the door.', 'I have a memory of doing it in the past.'],
        ['I <b>tried to open</b> the window.', 'I made an effort, but it was difficult (maybe I failed).'], ['<b>Try opening</b> the window.', 'Experiment — do it and see if it helps.'],
        ['I <b>forgot to send</b> the email.', 'I didn’t send it.'], ['I <b>regret to tell</b> you…', 'Formal: I’m sorry to announce bad news now.'],
      ],
    });
  };
})(window.SD);
