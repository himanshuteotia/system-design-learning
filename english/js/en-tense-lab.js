// Tense Lab — extra tense widgets and the #/tenses hub page.
//   tense-grid       3 times × 4 aspects matrix: click a cell to see form, timeline, examples
//   tense-builder    build any tense from blocks: time + [perfect] + [continuous], positive / negative / question
//   tense-compare    two tenses side by side: timelines, same-situation pairs and a which-one quiz (opts.only: [preset ids])
//   tense-decider    interactive decision tree (flowchart) + "walk the tree" quiz
//   tense-story      real office texts with every verb colour-coded by tense (opts.stories: [ids])
//   tense-signals    signal words × tenses matrix with search
//   tense-freq       how often each tense is really used (approximate corpus share)
//   tense-drill      10-question speed drill; accuracy per tense is saved (en-tense-drill) and charted (opts.focus: [keys])
//   tense-email-fix  office emails / updates with wrong tenses to fix (opts.only: [ids])
//   tense-order      put the events of a past-perfect story in real time order
//   tense-map        printable one-page map of all 12 tenses
(function (SD) {
  'use strict';
  const { h, s } = SD;
  const en = SD.en, g = en.g, W = en.W;
  const card = en.card, seg = en.seg;
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const T = g.tenses, KEYS = g.tenseKeys;

  // The 13th form is not in the conjugator; it is rare, but the grid needs it to be complete.
  const FPC = { name: 'Future perfect continuous', time: 'future', aspect: 'perfect continuous', when: 'by June', form: 'will have been + V-ing', use: 'Duration up to a future moment (rare)' };
  const info = (k) => T[k] || (k === 'fut-perf-cont' ? FPC : null);
  const EX = Object.assign({ 'fut-perf-cont': ['By June, I’ll have been working here for five years.', 'By midnight we’ll have been debugging for twelve hours.'] }, en.TENSE_EX);
  const SIG = Object.assign({ 'fut-perf-cont': 'by June, for five years by then' }, en.TENSE_SIGNALS || {});
  const LESSON = { 'pres-simple': 'core-pres-simple', 'pres-cont': 'core-pres-cont', 'pres-perf': 'tense-pres-perf', 'pres-perf-cont': 'tense-pres-perf-cont', 'past-simple': 'tense-past-simple', 'past-cont': 'tense-past-cont', 'past-perf': 'tense-past-perf', 'past-perf-cont': 'tense-past-perf', 'fut-will': 'tense-future', 'fut-going': 'tense-future', 'fut-cont': 'tense-future', 'fut-perf': 'tense-future', 'fut-perf-cont': 'tense-future' };
  en.tenseLesson = (k) => LESSON[k];
  const TIMES = ['past', 'present', 'future'];
  const ASPECTS = ['simple', 'continuous', 'perfect', 'perfect continuous'];
  const ASP_LABEL = { simple: '📷 Simple', continuous: '🎞️ Continuous', perfect: '🌉 Perfect', 'perfect continuous': '⏳ Perfect continuous' };
  const GRIDK = {
    past: { simple: 'past-simple', continuous: 'past-cont', perfect: 'past-perf', 'perfect continuous': 'past-perf-cont' },
    present: { simple: 'pres-simple', continuous: 'pres-cont', perfect: 'pres-perf', 'perfect continuous': 'pres-perf-cont' },
    future: { simple: 'fut-will', continuous: 'fut-cont', perfect: 'fut-perf', 'perfect continuous': 'fut-perf-cont' },
  };
  const TIME_COL = { past: 'var(--c-comm)', present: 'var(--c-scale)', future: 'var(--c-basics)' };
  const ASP_CLS = { simple: 'simple', continuous: 'continuous', perfect: 'perfect', 'perfect continuous': 'pc' };
  const lessonLink = (k, label) => (LESSON[k] ? h('a', { class: 'btn', href: '#/l/' + LESSON[k] }, label || '📖 Open the lesson') : null);

  // Conjugate any of the 13 forms (the 12 of the conjugator + future perfect continuous).
  function build(key, sub, verb, form) {
    form = form || 'pos';
    if (T[key]) return g.conj({ sub, verb, tense: key, form, contract: false });
    const ING = g.ing(verb);
    const P = form === 'q' ? [{ t: 'will', k: 'aux' }, { t: sub, k: 'subj' }, { t: 'have', k: 'aux' }, { t: 'been', k: 'aux' }, { t: ING, k: 'verb' }]
      : form === 'neg' ? [{ t: sub, k: 'subj' }, { t: 'will', k: 'aux' }, { t: 'not', k: 'not' }, { t: 'have', k: 'aux' }, { t: 'been', k: 'aux' }, { t: ING, k: 'verb' }]
        : [{ t: sub, k: 'subj' }, { t: 'will', k: 'aux' }, { t: 'have', k: 'aux' }, { t: 'been', k: 'aux' }, { t: ING, k: 'verb' }];
    P[0] = Object.assign({}, P[0], { t: cap(P[0].t) });
    return { text: P.map((p) => p.t).join(' ') + (form === 'q' ? '?' : '.'), parts: P };
  }
  en.tenseBuild = build;
  const VERBS = ['work', 'write', 'go', 'fix', 'wait', 'build', 'run', 'study', 'leave', 'plan'];
  const SUBS = ['I', 'she', 'they'];
  const sel = (st, k, opts, onChange) => { const el = h('select', null, opts.map(([v, l]) => h('option', { value: v, selected: v === st[k] }, l))); el.addEventListener('change', () => { st[k] = el.value; onChange(); }); return el; };

  // =========================== 1. The grid ===========================
  W['tense-grid'] = (root, o) => {
    const c = card(root);
    const st = { sub: 'she', verb: 'work', cur: o.start || 'pres-simple' };
    const cells = {};
    const grid = h('div', { class: 'tgrid' }, h('div', { class: 'tg-hd' }, 'time ↓  aspect →'), ASPECTS.map((a) => h('div', { class: 'tg-hd' }, ASP_LABEL[a])));
    TIMES.forEach((t) => {
      grid.append(h('div', { class: 'tg-hd tg-time', style: { color: TIME_COL[t] } }, t));
      ASPECTS.forEach((a) => {
        const k = GRIDK[t][a];
        const b = h('button', { class: 'tcell', type: 'button', title: info(k).name });
        b.addEventListener('click', () => { st.cur = k; paint(); });
        cells[k] = b; grid.append(b);
      });
    });
    const detail = h('div', { class: 'tg-detail' });
    const paint = () => {
      const C = info(st.cur);
      Object.keys(cells).forEach((k) => {
        const b = cells[k], I = info(k), r = build(k, st.sub, st.verb);
        b.innerHTML = '';
        b.append(h('small', null, I.name), h('span', { class: 'tc-sent' }, r.parts.map((p) => h('span', { class: 'tc-' + p.k }, p.t, ' '))));
        b.classList.toggle('on', k === st.cur);
        b.classList.toggle('row', I.time === C.time && k !== st.cur);
        b.classList.toggle('col', I.aspect === C.aspect && k !== st.cur);
      });
      detail.innerHTML = '';
      detail.append(h('div', { class: 'w-row', style: { margin: '12px 0 6px' } }, h('b', { style: { fontSize: '1.1rem' } }, C.name), h('span', { class: 'kw-chip', style: { '--c': TIME_COL[C.time] } }, C.time), h('span', { class: 'kw-chip' }, C.aspect)),
        h('div', { class: 'chart-card' }, en.drawTense(st.cur)),
        h('div', { class: 'tense-info' }, h('div', null, h('b', null, 'Form'), h('span', { class: 'mono' }, C.form)), h('div', null, h('b', null, 'Use it for'), C.use), h('div', null, h('b', null, 'Signal words'), SIG[st.cur] || '—')),
        h('div', { style: { marginTop: '8px' } }, (EX[st.cur] || []).map((x) => en.line(x))),
        h('div', { class: 'w-row', style: { marginTop: '8px' } }, lessonLink(st.cur)));
    };
    c.append(h('div', { class: 'w-title' }, '🧮 3 times × 4 aspects = 12 tenses'),
      h('div', { class: 'ctrl-grid' }, h('label', null, 'Subject', sel(st, 'sub', SUBS.map((x) => [x, x]), paint)), h('label', null, 'Verb', sel(st, 'verb', VERBS.map((x) => [x, x]), paint))),
      grid,
      h('p', { class: 'small muted', style: { margin: '8px 0 0' }, html: '🟪 Same <b>row</b> = same time: only the first helper verb changes (did / was / had · do / am / have · will). 🟩 Same <b>column</b> = same aspect: the same building blocks (be + -ing, have + V3). <i>Be going to</i> lives outside the grid: it is a way of talking about plans, not a tense.' }),
      detail);
    paint();
  };

  // =========================== 2. The block builder ===========================
  W['tense-builder'] = (root, o) => {
    const c = card(root);
    const st = { time: 'present', perf: false, cont: false, sub: 'she', verb: o.verb || 'work', form: 'pos' };
    const keyOf = () => GRIDK[st.time][st.perf ? (st.cont ? 'perfect continuous' : 'perfect') : (st.cont ? 'continuous' : 'simple')];
    const out = h('div', { class: 'tblocks' });
    const name = h('div', { class: 'tb-name' });
    const expl = h('ul', { class: 'plain-list small', style: { marginTop: '10px' } });
    const roleOf = (p, i, parts) => {
      const w = p.t.toLowerCase();
      if (p.k === 'subj') return 'subject';
      if (p.k === 'not') return 'negative';
      if (p.k === 'verb') {
        if (st.cont) return 'main verb + -ing';
        if (st.perf) return 'past participle (V3)';
        if (st.form !== 'pos' || st.time === 'future') return 'main verb · base form';
        if (st.time === 'past') return 'main verb · past (V2)';
        return w !== st.verb ? 'main verb + -s' : 'main verb · base form';
      }
      const first = parts.findIndex((x) => x.k === 'aux') === i;
      if (/^(do|does|did)$/.test(w)) return 'do-support · carries the time';
      if (w === 'will') return 'will = future';
      if (/^(have|has|had)$/.test(w)) return first ? 'have · perfect + time' : 'have · perfect';
      if (/^(am|is|are|was|were)$/.test(w)) return 'be · continuous + time';
      if (w === 'been') return 'been · continuous (after have)';
      if (w === 'be') return 'be · continuous';
      return '';
    };
    const paint = () => {
      const k = keyOf(), I = info(k), r = build(k, st.sub, st.verb, st.form);
      out.innerHTML = '';
      r.parts.forEach((p, i) => out.append(h('div', { class: 'tblock k-' + p.k, style: { animationDelay: (i * 70) + 'ms' } }, h('b', null, p.t), h('small', null, roleOf(p, i, r.parts)))));
      out.append(h('div', { class: 'tb-arrow' }, st.form === 'q' ? '?' : '.'), en.spk(r.text));
      name.innerHTML = `<b>${I.name}</b> · <span class="mono">${I.form}</span> · <span class="muted">${I.use}</span>`;
      expl.innerHTML = '';
      const simple = !st.perf && !st.cont;
      const lines = [];
      lines.push(st.time === 'past' ? '<b>Past</b>: the first helper verb goes to its past form (<i>did, was/were, had</i>); with no helper, the main verb takes -ed / its V2 form.'
        : st.time === 'present' ? '<b>Present</b>: the first helper verb agrees with the subject (<i>do/does, am/is/are, have/has</i>); with no helper, he/she/it adds <b>-s</b>.'
          : '<b>Future</b>: <b>will</b> goes in front, and everything after it stays in the base form.');
      if (st.perf) lines.push('<b>Perfect</b> = <b>have</b> + past participle' + (st.cont ? ', and with continuous the participle is <b>been</b>: have + been + -ing.' : ' (V3).'));
      if (st.cont) lines.push('<b>Continuous</b> = <b>be</b> + <b>-ing</b>.');
      if (st.form === 'neg') lines.push('<b>Negative</b>: <b>not</b> goes right after the first helper verb.' + (simple && st.time !== 'future' ? ' Simple tenses have no helper, so <b>do / does / did</b> appears to carry <i>not</i> and the time, and the main verb goes back to its base form.' : ''));
      if (st.form === 'q') lines.push('<b>Question</b>: the first helper verb jumps in front of the subject.' + (simple && st.time !== 'future' ? ' Simple tenses have no helper, so <b>do / does / did</b> appears, and the main verb goes back to its base form.' : ''));
      lines.forEach((t) => expl.append(h('li', { html: t })));
    };
    const tog = (k, label) => { const cb = h('input', { type: 'checkbox', checked: st[k] }); cb.addEventListener('change', () => { st[k] = cb.checked; paint(); }); return h('label', { class: 'switch' }, cb, h('span', { class: 'switch-track' }), label); };
    c.append(h('div', { class: 'w-title' }, '🧱 Build any tense from three blocks'),
      h('div', { class: 'tb-ctrl' }, seg([['past', '⏪ Past'], ['present', '⏺ Present'], ['future', '⏩ Future']], st.time, (v) => { st.time = v; paint(); }), tog('perf', '🌉 Perfect (have + V3)'), tog('cont', '🎞️ Continuous (be + -ing)')),
      h('div', { class: 'tb-ctrl' }, seg([['pos', '➕ Positive'], ['neg', '➖ Negative'], ['q', '❓ Question']], st.form, (v) => { st.form = v; paint(); }),
        h('label', { class: 'small muted' }, 'Subject ', sel(st, 'sub', SUBS.map((x) => [x, x]), paint)), h('label', { class: 'small muted' }, 'Verb ', sel(st, 'verb', VERBS.map((x) => [x, x]), paint))),
      out, name, expl,
      h('div', { class: 'legend' }, h('span', { class: 'part k-subj' }, 'subject'), h('span', { class: 'part k-aux' }, 'helper verb'), h('span', { class: 'part k-not' }, 'not'), h('span', { class: 'part k-verb' }, 'main verb')));
    paint();
  };

  // =========================== 3. Compare two tenses ===========================
  const CMP = [
    { id: 'ps-pp', a: 'past-simple', b: 'pres-perf', title: 'Finished time vs connected to now', rows: [
      ['I worked there for five years.', 'I’ve worked here for five years.', 'Past simple: I don’t work there now. Present perfect: I still work here.'],
      ['Did you see the match last night?', 'Have you seen the new design?', 'A finished time (last night) vs “at any time up to now”.'],
      ['I lost my phone last week.', 'I’ve lost my phone.', 'Just the past event vs the result now: I don’t have it.'],
      ['We released two versions last month.', 'We’ve released two versions this month.', 'Last month is over; this month is not.'],
    ], quiz: [['I ___ (see) him yesterday.', 0, 'saw'], ['I ___ (not finish) the report yet.', 1, 'haven’t finished'], ['When ___ (you / arrive)?', 0, 'did you arrive'], ['She ___ (work) here since 2021.', 1, 'has worked'], ['We ___ (meet) two years ago.', 0, 'met'], ['___ (you / ever / use) Kubernetes?', 1, 'Have you ever used']] },
    { id: 'pp-ppc', a: 'pres-perf', b: 'pres-perf-cont', title: 'Result vs activity', rows: [
      ['I’ve written the report.', 'I’ve been writing the report.', 'A finished result vs the activity (maybe not finished).'],
      ['She’s read three books this month.', 'She’s been reading all afternoon.', 'How many (result) vs how long (duration).'],
      ['I’ve fixed the bug.', 'I’ve been fixing bugs all day.', 'One complete result vs a long activity.'],
      ['We’ve known each other for years.', '✗ We’ve been knowing each other…', 'State verbs (know, like, own, believe) stay in the simple form.'],
    ], quiz: [['I ___ (wait) here for an hour!', 1, 'have been waiting'], ['He ___ (finish) the migration.', 0, 'has finished'], ['How long ___ (you / learn) English?', 1, 'have you been learning'], ['I ___ (know) her since school.', 0, 'have known'], ['Sorry I’m late, I ___ (talk) to a client.', 1, 'have been talking'], ['We ___ (send) three reminders.', 0, 'have sent']] },
    { id: 'ps-pap', a: 'past-simple', b: 'past-perf', title: 'Then vs before then', rows: [
      ['When I arrived, the meeting started.', 'When I arrived, the meeting had started.', 'It started when I arrived vs it started before I arrived.'],
      ['I didn’t recognise him because he changed a lot.', 'I didn’t recognise him because he had changed a lot.', 'The change happened before the moment of not recognising him, so the past perfect is the natural choice.'],
      ['The train left when we got there.', 'The train had left when we got there.', 'We saw it leave vs we missed it.'],
    ], quiz: [['By the time we called, the client ___ (sign).', 1, 'had signed'], ['I ___ (get up), had breakfast and left.', 0, 'got up'], ['She was tired because she ___ (not sleep).', 1, 'hadn’t slept'], ['When the alarm rang, I ___ (jump) out of bed.', 0, 'jumped'], ['It was the first time I ___ (see) snow.', 1, 'had seen'], ['After the meeting, we ___ (go) for lunch.', 0, 'went']] },
    { id: 'ps-pc', a: 'past-simple', b: 'past-cont', title: 'Event vs background', rows: [
      ['When you called, I cooked dinner.', 'When you called, I was cooking dinner.', 'You called, then I started cooking vs I was already cooking.'],
      ['It rained, so we went home.', 'It was raining, so we stayed in.', 'An event vs a background situation.'],
      ['I read the email.', 'I was reading the email when the server crashed.', 'A complete action vs an interrupted one.'],
    ], quiz: [['I ___ (sleep) when the alarm went off.', 1, 'was sleeping'], ['She ___ (open) the door and went in.', 0, 'opened'], ['While we ___ (test), the database went down.', 1, 'were testing'], ['Yesterday I ___ (fix) two bugs.', 0, 'fixed'], ['What ___ (you / do) at 9 last night?', 1, 'were you doing'], ['He ___ (call) me three times.', 0, 'called']] },
    { id: 'will-going', a: 'fut-will', b: 'fut-going', title: 'Decided now vs decided before', rows: [
      ['It’s cold. I’ll close the window.', 'I’m going to close the window. (I decided earlier.)', 'A decision at the moment of speaking vs a plan.'],
      ['I think it will rain tomorrow.', 'Look at those clouds! It’s going to rain.', 'An opinion vs evidence you can see.'],
      ['I’ll help you with that.', 'I’m going to help Priya with the deploy this afternoon.', 'An offer vs an intention made earlier.'],
    ], quiz: [['“We’re out of milk.” “I ___ (get) some.”', 0, 'will get'], ['We ___ (hire) two engineers this year.', 1, 'are going to hire'], ['Careful! You ___ (drop) it!', 1, 'are going to drop'], ['I promise I ___ (not tell) anyone.', 0, 'won’t tell'], ['I think she ___ (get) the job.', 0, 'will get'], ['What ___ (you / do) this weekend?', 1, 'are you going to do']] },
    { id: 'prs-prc', a: 'pres-simple', b: 'pres-cont', title: 'Always vs now', rows: [
      ['I work from home on Fridays.', 'I’m working from home this week.', 'A routine vs a temporary situation.'],
      ['She speaks three languages.', 'She’s speaking to a client right now.', 'A fact vs an action in progress.'],
      ['The train leaves at 7:45.', 'I’m meeting Sam at 7:45.', 'A timetable vs a personal arrangement.'],
    ], quiz: [['Water ___ (boil) at 100 degrees.', 0, 'boils'], ['Quiet please, I ___ (record) a video.', 1, 'am recording'], ['He usually ___ (take) the metro.', 0, 'takes'], ['I ___ (stay) with friends this month.', 1, 'am staying'], ['I ___ (not understand) this error.', 0, 'don’t understand'], ['Why ___ (you / wear) a suit today?', 1, 'are you wearing']] },
    { id: 'fc-fp', a: 'fut-cont', b: 'fut-perf', title: 'In progress then vs finished by then', rows: [
      ['At 3 pm I’ll be presenting.', 'By 3 pm I’ll have presented.', 'In the middle of it at 3 vs finished before 3.'],
      ['This time next week I’ll be flying to London.', 'By this time next week I’ll have landed.', '“This time” = during; “by this time” = before.'],
      ['Don’t call at 8, I’ll be driving.', 'By 8 I’ll have arrived, so call then.', 'During vs completed.'],
    ], quiz: [['This time tomorrow I ___ (lie) on a beach.', 0, 'will be lying'], ['By Friday we ___ (finish) the migration.', 1, 'will have finished'], ['Don’t call at 2, I ___ (present).', 0, 'will be presenting'], ['By the time you arrive, I ___ (leave).', 1, 'will have left'], ['In June I ___ (work) here for five years.', 1, 'will have worked'], ['___ (you / use) the meeting room at 4?', 0, 'Will you be using']] },
  ];
  en.TENSE_CMP = CMP;
  W['tense-compare'] = (root, o) => {
    const c = card(root);
    const list = o.only && o.only.length ? CMP.filter((p) => o.only.includes(p.id)) : CMP;
    let cur = list[0];
    const body = h('div');
    const paint = () => {
      body.innerHTML = '';
      const side = (k, cls) => { const I = info(k); return h('div', { class: cls }, h('h4', null, I.name), h('div', { class: 'chart-card', style: { padding: '4px' } }, en.drawTense(k)), h('div', { class: 'small' }, h('span', { class: 'mono' }, I.form)), h('div', { class: 'small muted' }, I.use), h('div', { class: 'small', style: { marginTop: '4px' } }, h('b', null, 'Signals: '), SIG[k])); };
      body.append(h('div', { class: 'cmp2' }, side(cur.a, 'a'), side(cur.b, 'b')),
        h('div', { class: 'mini-title', style: { marginTop: '14px' } }, '🔁 Same situation, two tenses'),
        h('div', { class: 'cmp-rows' }, cur.rows.map(([x, y, d]) => h('div', { class: 'cmp-row' }, h('div', { class: 'a' }, /^✗/.test(x) ? h('span', { class: 'muted' }, x) : en.line(x)), h('div', { class: 'b' }, /^✗/.test(y) ? h('span', { class: 'muted' }, y) : en.line(y)), h('div', { class: 'd' }, '💡 ', d)))));
      let score = 0, n = 0;
      const tally = h('div', { class: 'small muted', style: { marginTop: '6px' } });
      body.append(h('div', { class: 'mini-title', style: { marginTop: '14px' } }, '🎯 Which one? Tap A or B'),
        h('div', { class: 'cmp-q' }, en.shuffle(cur.quiz).map(([q, ans, filled]) => {
          const fb = h('div', { class: 'fb' });
          const btns = [info(cur.a).name, info(cur.b).name].map((lab, k) => h('button', { class: 'ab', type: 'button', onclick: () => {
            if (btns[0].disabled) return;
            btns.forEach((b, j) => { b.disabled = true; b.classList.toggle('right', j === ans); b.classList.toggle('wrong', j === k && k !== ans); });
            const ok = k === ans; n++; if (ok) { score++; en.xp.add(2); }
            fb.innerHTML = ''; fb.append(h('span', { html: (ok ? '✅ ' : '❌ ') + q.replace(/_{2,}\s*\([^)]*\)/, '<b>' + filled + '</b>') }), ' ', en.spk(q.replace(/_{2,}\s*\([^)]*\)/, filled)));
            tally.textContent = `${score} / ${n} correct`;
          } }, (k ? 'B · ' : 'A · ') + lab));
          return h('div', { class: 'cmp-qi' }, h('span', { html: q }), btns, fb);
        })), tally);
    };
    c.append(h('div', { class: 'w-title' }, '⚖️ Two tenses, side by side'),
      list.length > 1 ? h('div', { class: 'tense-chips' }, list.map((p) => { const b = h('button', { class: 'fchip' + (p === cur ? ' on' : ''), type: 'button' }, p.title); b.addEventListener('click', () => { cur = p; c.querySelectorAll('.fchip').forEach((x) => x.classList.toggle('on', x === b)); paint(); }); return b; })) : h('div', { class: 'mini-title' }, cur.title),
      body);
    paint();
  };

  // =========================== 4. Decision tree ===========================
  const DEC = {
    start: { lab: 'When?', q: 'When does it happen?', opts: [['In the past', 'past', 'past'], ['Now, or in general', 'pres', 'now'], ['In the future', 'fut', 'future']] },
    past: { lab: 'Linked to now?', q: 'Is it connected to NOW: a result now, an unfinished time (today, this week), or no time given at all?', opts: [['Yes, it is connected to now', 'pastNow', 'yes'], ['No. It is finished (yesterday, ago, in 2019, last week)', 'pastDone', 'no']] },
    pastNow: { lab: 'Focus?', q: 'What is the focus?', opts: [['The result or the fact: how many, done or not done', 'L:pres-perf', 'result'], ['The activity and how long: for, since, all day', 'L:pres-perf-cont', 'duration']] },
    pastDone: { lab: 'In progress?', q: 'Was it in progress at a past moment: background, or interrupted by something?', opts: [['Yes, I was in the middle of it', 'L:past-cont', 'yes'], ['No, it was a complete event', 'pastSeq', 'no']] },
    pastSeq: { lab: 'Before another?', q: 'Did it happen BEFORE another past event, and do you need to show that order?', opts: [['Yes, it is earlier than another past event', 'pastEarlier', 'yes'], ['No, it is just a past event (or the order is already clear)', 'L:past-simple', 'no']] },
    pastEarlier: { lab: 'Focus?', q: 'What is the focus of that earlier action?', opts: [['The event itself', 'L:past-perf', 'event'], ['How long it had been going on', 'L:past-perf-cont', 'duration']] },
    pres: { lab: 'Right now?', q: 'Is it happening right now, or temporary and changing?', opts: [['Yes: now, these days, temporary', 'L:pres-cont', 'yes'], ['No: a habit, a fact, a timetable, a state (know, want)', 'L:pres-simple', 'no']] },
    fut: { lab: 'What kind?', q: 'What kind of future is it?', opts: [['A decision made now, an offer, a promise, an opinion', 'L:fut-will', 'decide now'], ['A plan made before, or evidence I can see now', 'L:fut-going', 'plan'], ['A fixed arrangement: time, place, other people', 'L:pres-cont', 'arranged'], ['In progress at a future moment', 'L:fut-cont', 'during'], ['Finished BEFORE a future moment (by Friday)', 'L:fut-perf', 'by then']] },
  };
  const DEC_Q = [
    ['Look outside! It ___ (snow).', ['pres-cont'], 'is snowing'], ['I ___ (work) here since 2019.', ['pres-perf', 'pres-perf-cont'], 'have worked / have been working'],
    ['We ___ (deploy) the fix last night.', ['past-simple'], 'deployed'], ['I ___ (cook) when the phone rang.', ['past-cont'], 'was cooking'],
    ['By the time I logged in, the outage ___ (end).', ['past-perf'], 'had ended'], ['The train ___ (leave) at 7:45 every morning.', ['pres-simple'], 'leaves'],
    ['“The printer’s broken.” “I ___ (call) IT.”', ['fut-will'], '’ll call'], ['Look at those clouds! It ___ (rain).', ['fut-going'], '’s going to rain'],
    ['This time tomorrow I ___ (fly) to London.', ['fut-cont'], '’ll be flying'], ['By Friday we ___ (finish) the migration.', ['fut-perf'], '’ll have finished'],
    ['I ___ (wait) for an hour when he finally called.', ['past-perf-cont'], 'had been waiting'], ['I ___ (meet) the client at 3 tomorrow. It’s in the calendar.', ['pres-cont'], '’m meeting'],
    ['I ___ (not see) your message yet.', ['pres-perf'], 'haven’t seen'], ['She ___ (talk) on the phone for an hour. She’s still talking!', ['pres-perf-cont'], '’s been talking'],
    ['When I was a child, we ___ (live) in Mumbai.', ['past-simple'], 'lived'], ['I ___ (not understand) this error message.', ['pres-simple'], 'don’t understand'],
  ];
  // Tree layout: leaves evenly spaced top to bottom, each parent centred on its children.
  function layoutTree() {
    const nodes = [], edges = [];
    let leafY = 0;
    const ROW = 38, COLW = 168, X0 = 10, NW = 118, NH = 26;
    const walk = (id, depth, path) => {
      const n = { id: path, key: id, depth, x: X0 + depth * COLW, leaf: id.startsWith('L:'), lab: id.startsWith('L:') ? info(id.slice(2)).name.replace('Future simple (will)', 'will').replace('Be going to', 'going to') : DEC[id].lab };
      n.w = n.leaf ? Math.max(NW, n.lab.length * 7.2 + 18) : NW;
      if (n.leaf) { n.y = 20 + leafY * ROW; leafY++; nodes.push(n); return n; }
      const kids = DEC[id].opts.map(([, next, short], i) => { const k = walk(next, depth + 1, path + '/' + i); edges.push({ from: n, to: k, lab: short, id: path + '/' + i }); return k; });
      n.y = (kids[0].y + kids[kids.length - 1].y) / 2;
      nodes.push(n);
      return n;
    };
    walk('start', 0, 'r');
    return { nodes, edges, w: Math.max(...nodes.map((n) => n.x + n.w)) + 10, h: 20 + leafY * ROW + 10, NW, NH };
  }
  W['tense-decider'] = (root, o) => {
    const c = card(root);
    const L = layoutTree();
    const svg = s('svg', { viewBox: `0 0 ${L.w} ${L.h}`, class: 'dec-svg' });
    const edgeEls = {}, nodeEls = {};
    L.edges.forEach((e) => {
      const x1 = e.from.x + e.from.w, x2 = e.to.x, mx = (x1 + x2) / 2;
      const p = s('path', { d: `M${x1} ${e.from.y} C${mx} ${e.from.y} ${mx} ${e.to.y} ${x2} ${e.to.y}`, class: 'dec-edge' });
      const t = s('text', { x: x2 - 5, y: e.to.y - 5, class: 'dec-elab', 'text-anchor': 'end' }, e.lab);
      svg.append(p, t); edgeEls[e.id] = [p, t];
    });
    L.nodes.forEach((n) => {
      const gEl = s('g', { class: 'dec-node' + (n.leaf ? ' leaf' : '') });
      gEl.append(s('rect', { x: n.x, y: n.y - L.NH / 2, width: n.w, height: L.NH, rx: 8 }), s('text', { x: n.x + n.w / 2, y: n.y + 4 }, n.lab));
      svg.append(gEl); nodeEls[n.id] = gEl;
    });
    let mode = 'walk', path = 'r', cur = 'start', quiz = null;
    const qbox = h('div'), trail = h('div', { class: 'flow-trail' }), result = h('div');
    const paintSvg = () => {
      Object.values(nodeEls).forEach((el) => el.classList.remove('on', 'hit'));
      Object.values(edgeEls).forEach(([p, t]) => { p.classList.remove('on'); t.classList.remove('on'); });
      const parts = path.split('/');
      for (let i = 1; i <= parts.length; i++) { const id = parts.slice(0, i).join('/'); if (nodeEls[id]) nodeEls[id].classList.add(i === parts.length && cur.startsWith('L:') ? 'hit' : 'on'); if (edgeEls[id]) edgeEls[id].forEach((x) => x.classList.add('on')); }
    };
    const reset = () => { path = 'r'; cur = 'start'; trail.innerHTML = ''; result.innerHTML = ''; step(); };
    const step = () => {
      paintSvg();
      qbox.innerHTML = '';
      if (cur.startsWith('L:')) {
        const k = cur.slice(2), I = info(k);
        const ok = quiz ? quiz[1].includes(k) : null;
        qbox.append(h('div', { class: 'flow-result', style: quiz && !ok ? { background: 'color-mix(in srgb, var(--bad) 12%, var(--surface))' } : {} },
          (quiz ? (ok ? '✅ Yes! ' : '❌ Not this time. ') : '🎯 ') + I.name, h('div', { class: 'small', style: { fontWeight: 500, marginTop: '4px' } }, h('span', { class: 'mono' }, I.form), ' · ', I.use)));
        if (quiz) {
          const sentence = quiz[0].replace(/_{2,}\s*\([^)]*\)/, quiz[2]);
          if (ok) en.xp.add(3);
          result.append(h('div', { class: 'w-note ' + (ok ? 'good' : 'bad'), style: { marginTop: '8px' } }, ok ? '' : `The answer is ${quiz[1].map((x) => info(x).name).join(' or ')}: `, h('b', null, sentence), ' ', en.spk(sentence)));
        } else result.append(h('div', { style: { marginTop: '8px' } }, (EX[k] || []).map((x) => en.line(x))));
        result.append(h('div', { class: 'w-row', style: { marginTop: '8px' } }, h('button', { class: 'btn primary', type: 'button', onclick: () => { if (mode === 'quiz') newQuiz(); else reset(); } }, mode === 'quiz' ? 'Next sentence →' : '↺ Start again'), lessonLink(k)));
        return;
      }
      const N = DEC[cur];
      qbox.append(h('div', { class: 'flow-q' }, N.q), h('div', { class: 'quiz-opts' }, N.opts.map(([lab, next], i) => h('button', { class: 'quiz-opt', type: 'button', onclick: () => {
        trail.append(h('span', null, N.lab + ': ' + N.opts[i][2]));
        path += '/' + i; cur = next; step();
      } }, lab))));
    };
    const newQuiz = () => { quiz = en.pick(DEC_Q, 1)[0]; path = 'r'; cur = 'start'; trail.innerHTML = ''; result.innerHTML = ''; qhead.innerHTML = ''; qhead.append(h('div', { class: 'quiz-q', html: '📝 Which tense? <i>' + quiz[0] + '</i>' })); step(); };
    const qhead = h('div');
    c.append(h('div', { class: 'w-title' }, '🌳 Which tense? Walk the decision tree'),
      h('div', { class: 'w-row', style: { marginBottom: '10px' } }, seg([['walk', '🚶 Explore the tree'], ['quiz', '📝 Quiz: find the tense for a sentence']], mode, (v) => { mode = v; quiz = null; qhead.innerHTML = ''; if (v === 'quiz') newQuiz(); else reset(); })),
      h('div', { class: 'dec-wrap' }, h('div', null, qhead, trail, qbox, result), h('div', { class: 'chart-card', style: { padding: '6px' } }, svg)));
    reset();
    void o;
  };

  // =========================== 5. Stories with colour-coded verbs ===========================
  // [verb phrase|tense key|why]. No space before a token that starts with ’ (contraction).
  const STORIES = [
    { id: 'standup', e: '🧍', title: 'Daily stand-up (spoken)', text: [
      'Yesterday I [fixed|past-simple|a finished action at a finished time: yesterday] the login bug and [reviewed|past-simple|same finished time] two pull requests. I[’ve also updated|pres-perf|done recently and the result matters now: the docs are up to date] the API docs.',
      'Today I[’m working|pres-cont|in progress today, a temporary focus] on the payment service, and I[’ll pair|fut-will|a decision or offer made now] with Priya after lunch. I[’m going to need|fut-going|a plan or something I can already see coming] access to the staging cluster.',
      'One blocker: the test pipeline [has been failing|pres-perf-cont|an activity that started in the past and continues up to now] since Monday, so I [haven’t been able|pres-perf|a result now: I am still blocked] to merge.',
    ] },
    { id: 'incident', e: '🚨', title: 'Incident report (written)', text: [
      'At 02:14 on Tuesday the checkout page [went|past-simple|the main events of the report, in order] down. Our on-call engineer [was sleeping|past-cont|background: in progress when the alert came] when the alert [fired|past-simple|the short event that interrupted the background].',
      'She [checked|past-simple|next event in the sequence] the logs and [found|past-simple|next event] that someone [had changed|past-perf|earlier than the outage: the past of the past] the DNS settings the evening before. The change [had been running|past-perf-cont|an activity that lasted up to the moment of the outage] in production for six hours before anyone [noticed|past-simple|the past moment it lasted up to].',
      'We [rolled back|past-simple|a finished action at a finished time] the change at 02:40, and the site [has been|pres-perf|from that moment up to now] stable since then. We [are now adding|pres-cont|in progress at the moment of writing] an alert for DNS changes, and by Friday we [will have added|fut-perf|complete before a future moment: by Friday] a mandatory review step.',
    ] },
    { id: 'update', e: '✉️', title: 'Project update email', text: [
      'Hi all, a quick update on the migration. We[’ve completed|pres-perf|a result now: phase one is done] phase one, and we[’ve been testing|pres-perf-cont|an activity continuing up to now, since last week] phase two since last week. So far we [haven’t found|pres-perf|an unfinished time: so far = up to now] any blocking issues.',
      'The database team [is currently moving|pres-cont|in progress, temporary] the last three services, and they [expect|pres-simple|a present state or opinion] to finish on Thursday. We[’re going to run|fut-going|a plan made before writing this] a full load test next week.',
      'If everything [goes|pres-simple|after if / when about the future, the present simple is used] well, we[’ll switch|fut-will|the result of a real future condition] the traffic on the 25th. By the end of the month we [will have moved|fut-perf|finished before a future moment] everything to Azure. I[’ll send|fut-will|a promise] a more detailed report on Friday.',
    ] },
    { id: 'intro', e: '🎤', title: 'Introducing yourself in an interview', text: [
      'I[’m|pres-simple|a fact about now] a DevOps engineer, and I[’ve been working|pres-perf-cont|from the past up to now, focus on how long] in cloud infrastructure for six years. I [started|past-simple|a finished event at a finished time] my career as a support engineer in Mumbai, where I [learned|past-simple|a finished past event] the basics of Linux.',
      'In 2021 I [moved|past-simple|a finished time: 2021] to Dubai. Before that, I [had never worked|past-perf|earlier than a past moment: the move] with Kubernetes, but I[’ve now run|pres-perf|experience up to now] three production clusters.',
      'At the moment I[’m leading|pres-cont|a temporary, current role] a small platform team. Next year I[’m going to take|fut-going|an intention, a plan made before] the Azure architect certification, and I [hope|pres-simple|a present state] I[’ll be working|fut-cont|in progress at a future moment: by then] on bigger systems by then.',
    ] },
  ];
  en.TENSE_STORIES = STORIES;
  const TOK = /\[([^\]|]+)\|([^\]|]+)(?:\|([^\]]+))?\]/g;
  W['tense-story'] = (root, o) => {
    const c = card(root);
    const list = o.stories && o.stories.length ? STORIES.filter((x) => o.stories.includes(x.id)) : STORIES;
    let cur = list[0], test = false;
    const body = h('div', { class: 'story' }), note = h('div', { class: 'w-note' }, 'Tap any coloured verb to see which tense it is, and why.'), chart = h('div');
    const paint = () => {
      body.innerHTML = ''; body.classList.toggle('test', test);
      const counts = {};
      cur.text.forEach((para) => {
        const p = h('p');
        let last = 0, m;
        TOK.lastIndex = 0;
        while ((m = TOK.exec(para))) {
          if (m.index > last) p.append(para.slice(last, m.index));
          const [, verb, key, why] = m, I = info(key);
          counts[key] = (counts[key] || 0) + 1;
          const sp = h('span', { class: `sv sv-${I.time} sv-${ASP_CLS[I.aspect] || 'simple'}`, title: I.name }, verb);
          sp.addEventListener('click', () => {
            body.querySelectorAll('.sv').forEach((x) => x.classList.toggle('on', x === sp)); sp.classList.add('rev');
            note.className = 'w-note good'; note.innerHTML = '';
            note.append(h('b', null, I.name), ' · ', h('span', { class: 'mono' }, I.form), h('div', { class: 'small', style: { marginTop: '4px' } }, '💡 ', why || I.use), h('div', { class: 'w-row', style: { marginTop: '6px' } }, lessonLink(key, '📖 Lesson')));
          });
          p.append(sp);
          last = m.index + m[0].length;
        }
        if (last < para.length) p.append(para.slice(last));
        body.append(p);
      });
      chart.innerHTML = '';
      const data = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, n]) => [info(k).name.replace('Present', 'Pres.').replace('Future', 'Fut.').replace('continuous', 'cont.').replace('perfect', 'perf.').replace('simple (will)', 'will'), n, TIME_COL[info(k).time]]);
      chart.append(h('div', { class: 'mini-title', style: { marginTop: '12px' } }, '📊 Tenses used in this text'), h('div', { class: 'chart-card' }, en.chart.bars({ data, h: 170, max: Math.max(...data.map((d) => d[1])) + 1 })));
    };
    const chips = h('div', { class: 'tense-chips' }, list.map((x) => { const b = h('button', { class: 'fchip' + (x === cur ? ' on' : ''), type: 'button' }, x.e + ' ' + x.title); b.addEventListener('click', () => { cur = x; chips.querySelectorAll('.fchip').forEach((y) => y.classList.toggle('on', y === b)); note.className = 'w-note'; note.textContent = 'Tap any coloured verb to see which tense it is, and why.'; paint(); }); return b; }));
    const tcb = h('input', { type: 'checkbox' }); tcb.addEventListener('change', () => { test = tcb.checked; paint(); });
    const playBtn = h('button', { class: 'btn', type: 'button', onclick: () => en.say(cur.text.map((p) => p.replace(TOK, '$1')).join(' ')) }, '🔊 Read the whole text');
    c.append(h('div', { class: 'w-title' }, '📖 Real texts, every verb coloured by tense'), list.length > 1 ? chips : '',
      h('div', { class: 'story-legend' }, h('span', { class: 'sv sv-past sv-simple', style: { cursor: 'default' } }, 'past'), h('span', { class: 'sv sv-present sv-simple', style: { cursor: 'default' } }, 'present'), h('span', { class: 'sv sv-future sv-simple', style: { cursor: 'default' } }, 'future'), h('span', { class: 'muted' }, '· underline:'), h('span', { class: 'sv sv-simple', style: { cursor: 'default' } }, 'simple'), h('span', { class: 'sv sv-continuous', style: { cursor: 'default' } }, 'continuous'), h('span', { class: 'sv sv-perfect', style: { cursor: 'default' } }, 'perfect'), h('span', { class: 'sv sv-pc', style: { cursor: 'default' } }, 'perfect continuous')),
      h('div', { class: 'w-row', style: { marginBottom: '10px' } }, playBtn, h('label', { class: 'switch' }, tcb, h('span', { class: 'switch-track' }), '🙈 Test mode: hide the colours, guess, then tap')),
      body, note, chart);
    paint();
  };

  // =========================== 6. Signal words × tenses ===========================
  const SIGNALS = [
    ['yesterday · last week · in 2019', ['past-simple'], 'I saw him yesterday.'],
    ['two days ago', ['past-simple'], 'We met two years ago.'],
    ['when I was a child', ['past-simple', 'past-cont'], 'When I was a child, we lived in Mumbai.'],
    ['while', ['past-cont'], 'While I was walking to work, it started to rain.'],
    ['at 8 pm yesterday · all evening', ['past-cont'], 'At 8 pm yesterday I was still working.'],
    ['by the time (+ past)', ['past-perf'], 'By the time I logged in, the outage had ended.'],
    ['already · just · yet', ['pres-perf', 'past-perf'], 'I’ve just sent it. She had already left.'],
    ['ever · never', ['pres-perf', 'past-perf'], 'Have you ever used Terraform? I had never seen snow.'],
    ['since (+ a point)', ['pres-perf', 'pres-perf-cont', 'past-perf', 'past-perf-cont'], 'I’ve worked here since 2019.'],
    ['for (+ a period)', ['pres-perf', 'pres-perf-cont', 'past-simple', 'past-perf-cont', 'fut-perf'], 'I’ve been waiting for an hour. I worked there for five years.'],
    ['so far · today · this week', ['pres-perf'], 'We’ve had three meetings today.'],
    ['lately · recently', ['pres-perf', 'pres-perf-cont'], 'I’ve been sleeping badly lately.'],
    ['all day · all morning', ['pres-perf-cont', 'past-cont'], 'It’s been raining all morning.'],
    ['now · at the moment · currently', ['pres-cont'], 'I’m working on the payment service at the moment.'],
    ['these days · this week (temporary)', ['pres-cont'], 'I’m staying with friends this week.'],
    ['always · usually · every day', ['pres-simple'], 'She usually takes the metro.'],
    ['on Mondays · twice a week', ['pres-simple'], 'We have a stand-up on Mondays.'],
    ['tomorrow · next week', ['fut-will', 'fut-going', 'pres-cont'], 'I’ll call you tomorrow. We’re flying to Berlin next week.'],
    ['I think · probably · I’m sure', ['fut-will'], 'I think it will be a short meeting.'],
    ['Look! (evidence now)', ['fut-going'], 'Look at those clouds! It’s going to rain.'],
    ['this time tomorrow · at 10 tomorrow', ['fut-cont'], 'This time tomorrow I’ll be flying to London.'],
    ['by Friday · by then · by the time (+ future)', ['fut-perf'], 'By Friday we’ll have finished the migration.'],
    ['when · as soon as · until · if (about the future)', ['pres-simple'], 'I’ll call you when I arrive.'],
  ];
  const ABBR = { 'pres-simple': 'Pres S', 'pres-cont': 'Pres C', 'pres-perf': 'Pres P', 'pres-perf-cont': 'Pres PC', 'past-simple': 'Past S', 'past-cont': 'Past C', 'past-perf': 'Past P', 'past-perf-cont': 'Past PC', 'fut-will': 'will', 'fut-going': 'going to', 'fut-cont': 'Fut C', 'fut-perf': 'Fut P' };
  W['tense-signals'] = (root) => {
    const c = card(root);
    const search = h('input', { class: 'search', type: 'search', placeholder: '🔍 Type a time word: since, ago, yet, by…' });
    const note = h('div', { class: 'w-note' }, 'Tap a row to hear an example. Columns light up for the tenses that word usually goes with.');
    const wrap = h('div', { class: 'sig-wrap' });
    const paint = () => {
      const q = search.value.toLowerCase().trim();
      wrap.innerHTML = '';
      const tbl = h('table', { class: 'sig-table' }, h('tr', null, h('th', null, 'Signal word'), KEYS.map((k) => h('th', { title: T[k].name, style: { color: TIME_COL[T[k].time] } }, ABBR[k]))));
      SIGNALS.filter((r) => !q || r[0].toLowerCase().includes(q) || r[2].toLowerCase().includes(q)).forEach(([word, keys, ex]) => {
        const tr = h('tr', null, h('td', null, word), KEYS.map((k) => h('td', null, keys.includes(k) ? h('span', { class: 'dot', style: { background: TIME_COL[T[k].time] } }) : '')));
        tr.addEventListener('click', () => {
          tbl.querySelectorAll('tr').forEach((x) => x.classList.toggle('on', x === tr));
          tbl.querySelectorAll('th').forEach((th, i) => th.classList.toggle('hi', i > 0 && keys.includes(KEYS[i - 1])));
          note.className = 'w-note good'; note.innerHTML = '';
          note.append(h('b', null, word), ' → ', ...keys.map((k, i) => [i ? ', ' : '', h('span', { class: 'kw-chip', style: { '--c': TIME_COL[T[k].time] } }, T[k].name)]), h('div', { style: { marginTop: '6px' } }, en.line(ex)));
          en.say(ex);
        });
        tbl.append(tr);
      });
      wrap.append(tbl);
    };
    search.addEventListener('input', paint);
    c.append(h('div', { class: 'w-title' }, '🚦 Signal words: which tenses do they go with?'), h('div', { class: 'filters' }, search), wrap, note,
      h('p', { class: 'small muted', style: { marginTop: '8px' }, html: '⚠️ Signal words are strong hints, not laws. <i>for</i> works with several tenses (<i>I worked there for five years</i> = finished; <i>I’ve worked here for five years</i> = still true). Always ask <b>When?</b> and <b>How do I see it?</b> too.' }));
    paint();
  };

  // =========================== 7. Frequency ===========================
  const FREQ = [['pres-simple', 56], ['past-simple', 20], ['fut-will', 6], ['pres-perf', 6], ['pres-cont', 5], ['fut-going', 2], ['past-cont', 2], ['past-perf', 1.5], ['pres-perf-cont', 0.7], ['fut-cont', 0.3], ['past-perf-cont', 0.2], ['fut-perf', 0.1]];
  W['tense-freq'] = (root) => {
    const c = card(root);
    const data = FREQ.map(([k, v]) => [ABBR[k], v, TIME_COL[T[k].time]]);
    let acc = 0;
    const cover = FREQ.map(([k, v], i) => { acc += v; return [i + 1, Math.min(100, Math.round(acc)), T[k].name]; });
    c.append(h('div', { class: 'w-title' }, '📊 How often each tense is really used'),
      h('div', { class: 'chart-card' }, en.chart.bars({ data, h: 230, fmt: (v) => v + '%', max: 60 })),
      h('p', { class: 'small muted', style: { margin: '6px 0 10px' } }, 'Approximate share of verb forms in everyday spoken and written English, from corpus studies. Exact numbers vary by study and by text type (emails use more present perfect than chat; stories use more past tenses).'),
      h('div', { class: 'mini-title' }, '🎯 How much you cover if you master the first N tenses'),
      h('div', { class: 'hbars' }, cover.slice(0, 7).map(([n, pct, nm]) => h('div', { class: 'hbar' }, h('span', { class: 'hb-l' }, `Top ${n} (+ ${nm})`), h('span', { class: 'hb-track' }, h('i', { style: { width: pct + '%', background: pct >= 95 ? 'var(--good)' : 'var(--accent)' } })), h('b', null, pct + '%')))),
      h('p', { class: 'small', style: { marginTop: '8px' }, html: '💡 <b>Master the top five first</b> (present simple, past simple, will, present perfect, present continuous): they cover about 93% of what you hear and read. The other seven are worth knowing, but they are rare, so don’t panic about them.' }));
  };

  // =========================== 8. Speed drill ===========================
  const DRILL = [
    ['We ___ (deploy) the fix last night.', ['deployed'], 'past-simple'], ['She ___ (not come) to the meeting yesterday.', ['didn’t come'], 'past-simple'], ['What time ___ (you / leave) the office yesterday?', ['did you leave'], 'past-simple'], ['I ___ (send) the invoice two days ago.', ['sent'], 'past-simple'],
    ['I ___ (already / send) you the link.', ['have already sent', '’ve already sent'], 'pres-perf'], ['___ (you / ever / use) Terraform?', ['Have you ever used'], 'pres-perf'], ['We ___ (not find) any issues so far.', ['haven’t found'], 'pres-perf'], ['She ___ (work) here since 2021.', ['has worked', 'has been working', '’s worked', '’s been working'], 'pres-perf'],
    ['I ___ (wait) for the build for twenty minutes.', ['have been waiting', '’ve been waiting'], 'pres-perf-cont'], ['How long ___ (you / learn) English?', ['have you been learning'], 'pres-perf-cont'], ['Sorry I’m late, I ___ (talk) to a client.', ['have been talking', '’ve been talking', 'was talking'], 'pres-perf-cont'], ['It ___ (rain) all morning.', ['has been raining', '’s been raining'], 'pres-perf-cont'],
    ['I ___ (sleep) when the alert fired.', ['was sleeping'], 'past-cont'], ['What ___ (you / do) at 9 last night?', ['were you doing'], 'past-cont'], ['While we ___ (test), the database went down.', ['were testing'], 'past-cont'], ['They ___ (not listen), so I repeated it.', ['weren’t listening'], 'past-cont'],
    ['By the time I logged in, the outage ___ (end).', ['had ended'], 'past-perf'], ['She was nervous because she ___ (never / present) before.', ['had never presented', '’d never presented'], 'past-perf'], ['When we arrived, the meeting ___ (already / start).', ['had already started', '’d already started'], 'past-perf'], ['I realised I ___ (leave) my laptop at home.', ['had left', '’d left'], 'past-perf'],
    ['I ___ (wait) for an hour when he finally called.', ['had been waiting', '’d been waiting'], 'past-perf-cont'], ['The grass was wet because it ___ (rain).', ['had been raining', '’d been raining'], 'past-perf-cont'], ['They ___ (work) on it for months before it was cancelled.', ['had been working', '’d been working'], 'past-perf-cont'],
    ['The train ___ (leave) at 7:45.', ['leaves'], 'pres-simple'], ['I’ll call you when I ___ (arrive).', ['arrive'], 'pres-simple'], ['She usually ___ (take) the metro to work.', ['takes'], 'pres-simple'], ['I ___ (not understand) this error message.', ['don’t understand'], 'pres-simple'],
    ['Quiet please, I ___ (record) a video.', ['am recording', '’m recording'], 'pres-cont'], ['I ___ (meet) the client at 3 tomorrow. It’s booked.', ['am meeting', '’m meeting'], 'pres-cont'], ['Why ___ (you / wear) a suit today?', ['are you wearing'], 'pres-cont'], ['We ___ (stay) at a hotel this week.', ['are staying', '’re staying'], 'pres-cont'],
    ['“The printer’s broken.” “I ___ (call) IT.”', ['will call', '’ll call'], 'fut-will'], ['I promise I ___ (not be) late.', ['won’t be', 'will not be'], 'fut-will'], ['I think she ___ (get) the job.', ['will get', '’ll get'], 'fut-will'], ['I ___ (look) into it and get back to you.', ['will look', '’ll look'], 'fut-will'],
    ['Look at those clouds! It ___ (rain).', ['is going to rain', '’s going to rain'], 'fut-going'], ['We ___ (hire) two engineers this year.', ['are going to hire', '’re going to hire'], 'fut-going'], ['What ___ (you / do) this weekend? Any plans?', ['are you going to do', 'are you doing'], 'fut-going'],
    ['This time tomorrow I ___ (fly) to London.', ['will be flying', '’ll be flying'], 'fut-cont'], ['Don’t call at 2, I ___ (present).', ['will be presenting', '’ll be presenting'], 'fut-cont'], ['___ (you / use) the meeting room at 4?', ['Will you be using'], 'fut-cont'],
    ['By Friday we ___ (finish) the migration.', ['will have finished', '’ll have finished'], 'fut-perf'], ['By the time you arrive, I ___ (leave).', ['will have left', '’ll have left'], 'fut-perf'], ['In June I ___ (work) here for five years.', ['will have worked', '’ll have worked', 'will have been working', '’ll have been working'], 'fut-perf'],
  ];
  const drillStats = () => SD.store.get('en-tense-drill', {});
  en.tenseDrillStats = drillStats;
  en.tenseMastery = (root) => {
    const st = drillStats();
    const rows = KEYS.map((k) => [k, st[k] || { r: 0, n: 0 }]);
    const any = rows.some(([, r]) => r.n);
    root.append(h('div', { class: 'hbars' }, rows.map(([k, r]) => {
      const pct = r.n ? Math.round(100 * r.r / r.n) : 0;
      return h('div', { class: 'hbar' }, h('span', { class: 'hb-l' }, T[k].name), h('span', { class: 'hb-track' }, h('i', { style: { width: (r.n ? Math.max(3, pct) : 0) + '%', background: pct >= 80 ? 'var(--good)' : pct >= 50 ? 'var(--warn)' : 'var(--bad)' } })), h('b', null, r.n ? `${pct}% · ${r.n}` : '—'));
    })));
    if (!any) root.append(h('p', { class: 'small muted' }, 'No drill data yet. Do one round of 10 and your weak tenses will show up here.'));
    else {
      const weak = rows.filter(([, r]) => r.n >= 2).sort((a, b) => a[1].r / a[1].n - b[1].r / b[1].n).slice(0, 2);
      if (weak.length) root.append(h('div', { class: 'w-row small', style: { marginTop: '8px' } }, h('span', null, '🎯 Work on: '), weak.map(([k]) => h('a', { class: 'btn', href: '#/l/' + LESSON[k] }, T[k].name))));
    }
  };
  W['tense-drill'] = (root, o) => {
    const c = card(root);
    const bank = o.focus && o.focus.length ? DRILL.filter((d) => o.focus.includes(d[2])) : DRILL;
    const N = Math.min(o.n || 10, bank.length);
    const stage = h('div'), mastery = h('div');
    const start = () => {
      const list = en.pick(bank, N);
      let i = 0, score = 0, t0 = Date.now();
      const show = () => {
        stage.innerHTML = '';
        if (i >= list.length) {
          const secs = Math.round((Date.now() - t0) / 1000);
          en.stat('tensedrill', score, list.length);
          stage.append(h('div', { class: 'quiz-done' }, h('div', { class: 'quiz-score' }, `${score} / ${list.length}`), h('p', null, `⏱ ${secs}s · ${(secs / list.length).toFixed(1)}s per question`), h('div', { class: 'w-row', style: { justifyContent: 'center' } }, h('button', { class: 'btn primary', type: 'button', onclick: start }, '↺ Another round'))));
          paintMastery();
          return;
        }
        const [q, a, key] = list[i];
        const [before, after] = q.split(/_{2,}/);
        const inp = h('input', { class: 'fill-in', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'answer' });
        const out = h('div', { class: 'prac-why' });
        const go = h('button', { class: 'btn primary', type: 'button' }, 'Check');
        const hintBtn = h('button', { class: 'btn', type: 'button', onclick: () => { hintBtn.replaceWith(h('span', { class: 'small muted' }, `💡 ${T[key].name}: ${T[key].form}`)); } }, '💡 Hint');
        let done = false;
        const check = (giveUp) => {
          if (done) return; done = true;
          const ok = !giveUp && a.some((x) => en.same(x, inp.value));
          const st = drillStats(); st[key] = st[key] || { r: 0, n: 0 }; st[key].n++; if (ok) st[key].r++; SD.store.set('en-tense-drill', st);
          if (ok) { score++; en.xp.add(3); }
          inp.classList.add(ok ? 'right' : 'wrong'); inp.disabled = true; go.remove();
          const full = q.replace(/_{2,}\s*\([^)]*\)/, a[0]);
          out.className = 'prac-why ' + (ok ? 'good' : 'bad');
          out.append(h('span', { html: (ok ? '✅ ' : '❌ ') + `<b>${T[key].name}</b> · ${T[key].form}` + (ok ? '' : ` · answer: <b>${a[0]}</b>`) }), ' ', en.spk(full), ' ', h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; show(); } }, 'Next →'));
          setTimeout(() => out.querySelector('.btn.primary').focus(), 30);
        };
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
        go.addEventListener('click', () => check());
        stage.append(h('div', { class: 'drill-meta' }, h('span', null, `Question ${i + 1} / ${list.length}`), h('span', null, `score ${score}`), h('span', null, `⏱ ${Math.round((Date.now() - t0) / 1000)}s`)),
          h('div', { class: 'quiz-q fill-q drill-q' }, h('span', { html: before }), inp, h('span', { html: after || '' })),
          h('div', { class: 'w-row' }, go, hintBtn, h('button', { class: 'btn', type: 'button', onclick: () => check(true) }, 'I don’t know')), out);
        setTimeout(() => inp.focus(), 30);
      };
      show();
    };
    const paintMastery = () => { mastery.innerHTML = ''; mastery.append(h('div', { class: 'mini-title', style: { marginTop: '14px' } }, '📈 Your accuracy by tense (saved in this browser)')); en.tenseMastery(mastery); };
    c.append(h('div', { class: 'w-title' }, `⚡ Speed drill: ${N} sentences, type the verb form`), h('p', { class: 'small muted' }, 'Type the verb in the right tense (contractions are fine). Say the full sentence out loud after each one.'), stage, mastery);
    stage.append(h('div', { class: 'w-row' }, h('button', { class: 'btn primary big', type: 'button', onclick: start }, '▶ Start the drill')));
    paintMastery();
  };

  // =========================== 9. Fix the tenses in office texts ===========================
  // {wrong|right|distractor|tense key|why}
  const EMAILS = [
    { id: 'status', e: '✉️', title: 'Status update email', text: 'Hi Sara,\n\nQuick update on the migration.\n\nWe {have finished|finished|were finishing|past-simple|“last Friday” is a finished time → past simple} phase one last Friday. Since then, we {test|have been testing|are testing|pres-perf-cont|since + still happening now → present perfect continuous} phase two, and so far we {didn’t find|haven’t found|don’t find|pres-perf|“so far” = up to now → present perfect} any blocking issues.\n\nThe database team {moves|is moving|has moved|pres-cont|happening now, temporary → present continuous} the last three services this week. I {send|’ll send|am sending|fut-will|a promise → will} you the full report as soon as the load test {will finish|finishes|is finishing|pres-simple|after “as soon as” about the future → present simple}. By the end of the month we {will move|will have moved|move|fut-perf|“by” + finished before a future time → future perfect} everything to Azure.\n\nBest regards,\nHimanshu' },
    { id: 'slack', e: '💬', title: 'Slack stand-up message', text: 'Morning all 👋\n\nYesterday I {have fixed|fixed|was fixing|past-simple|yesterday → past simple} the login bug and {review|reviewed|had reviewed|past-simple|yesterday → past simple} two PRs.\nToday I {work|’m working|will have worked|pres-cont|today, in progress → present continuous} on the payment service.\nBlocker: the pipeline {is failing|has been failing|fails|pres-perf-cont|since Monday → from the past up to now} since Monday, so I {didn’t merge|haven’t merged|don’t merge|pres-perf|“yet” = up to now → present perfect} my branch yet.\nI {ping|’ll ping|am pinging|fut-will|a decision / promise made now → will} DevOps after this.' },
    { id: 'client', e: '📩', title: 'Reply to a client', text: 'Dear Mr Khan,\n\nThank you for your email. I {am understanding|understand|am understood|pres-simple|“understand” is a state verb → no -ing} your concern about the delay.\n\nWhen your ticket arrived on Monday, our team {already worked|had already been working|already works|past-perf-cont|an activity before a past moment, with duration → past perfect continuous} on a similar issue for two days, which is why the reply {has taken|took|takes|past-simple|a finished event in the past → past simple} longer than usual.\n\nWe {identify|have identified|identified|pres-perf|news with a result now → present perfect} the root cause, and we {release|are going to release|will have released|fut-going|a plan already made → going to} a patch on Thursday. I {call|’ll call|am calling|fut-will|an offer / promise → will} you as soon as it {will be|is|was|pres-simple|after “as soon as” → present simple} live.\n\nKind regards,\nPriya' },
  ];
  const ETOK = /\{([^}|]+)\|([^}|]+)\|([^}|]+)\|([^}|]+)\|([^}]+)\}/g;
  W['tense-email-fix'] = (root, o) => {
    const c = card(root);
    const list = o.only && o.only.length ? EMAILS.filter((x) => o.only.includes(x.id)) : EMAILS;
    let cur = list[0];
    const body = h('div'), opts = h('div', { class: 'efix-opts' }), note = h('div', { class: 'w-note' }), status = h('div', { class: 'small muted', style: { marginTop: '8px' } });
    const paint = () => {
      body.innerHTML = ''; opts.innerHTML = ''; note.className = 'w-note'; note.textContent = 'The dashed verbs are in the wrong tense. Tap one, then pick the correct form.';
      const text = h('div', { class: 'efix-text' });
      let last = 0, m, total = 0, fixed = 0;
      ETOK.lastIndex = 0;
      const chips = [];
      while ((m = ETOK.exec(cur.text))) {
        if (m.index > last) text.append(cur.text.slice(last, m.index));
        const [, wrong, right, dis, key, why] = m;
        total++;
        const b = h('button', { class: 'efix', type: 'button' }, wrong);
        b.addEventListener('click', () => {
          if (b.classList.contains('ok')) return;
          chips.forEach((x) => x.classList.toggle('on', x === b));
          opts.innerHTML = '';
          opts.append(h('span', { class: 'small muted', style: { alignSelf: 'center' } }, 'Choose: '), ...en.shuffle([wrong, right, dis]).map((opt) => h('button', { class: 'quiz-opt', type: 'button', style: { flex: '1 1 160px' }, onclick: () => {
            const ok = opt === right;
            note.className = 'w-note ' + (ok ? 'good' : 'bad');
            note.innerHTML = (ok ? '✅ ' : '❌ Not that one. ') + `<b>${right}</b> · ${T[key].name}: ${why}`;
            if (ok) { b.textContent = right; b.classList.remove('on'); b.classList.add('ok'); fixed++; en.xp.add(3); opts.innerHTML = ''; status.textContent = `${fixed} / ${total} fixed`; if (fixed === total) { note.innerHTML += ' 🏆 <b>All fixed!</b> Now read the clean text aloud.'; note.append(' ', en.spk(text.textContent)); } }
          } }, opt)));
        });
        chips.push(b); text.append(b);
        last = m.index + m[0].length;
      }
      if (last < cur.text.length) text.append(cur.text.slice(last));
      status.textContent = `0 / ${total} fixed`;
      body.append(text);
    };
    c.append(h('div', { class: 'w-title' }, '🩹 Fix the tenses before you hit Send'),
      list.length > 1 ? h('div', { class: 'tense-chips' }, list.map((x) => { const b = h('button', { class: 'fchip' + (x === cur ? ' on' : ''), type: 'button' }, x.e + ' ' + x.title); b.addEventListener('click', () => { cur = x; c.querySelectorAll('.fchip').forEach((y) => y.classList.toggle('on', y === b)); paint(); }); return b; })) : '',
      body, opts, note, status);
    paint();
  };

  // =========================== 10. Real order of events ===========================
  const ORDER = [
    { title: 'A late start', text: 'When I got to the office, the stand-up had already finished, so I asked Priya what I had missed. She told me the client had moved the deadline, and we spent the rest of the morning re-planning the sprint.', events: ['The client moved the deadline', 'The stand-up finished', 'I got to the office', 'I asked Priya what I had missed', 'We re-planned the sprint'] },
    { title: 'The DNS incident', text: 'By the time the on-call engineer woke up, the site had been down for twenty minutes. She found that someone had changed the DNS settings the evening before. She rolled the change back, and the site came back ten minutes later.', events: ['Someone changed the DNS settings', 'The site went down', 'The on-call engineer woke up', 'She rolled the change back', 'The site came back'] },
    { title: 'Learning the hard way', text: 'I had never used Kubernetes before I joined this company. In my first month, I had already broken the staging cluster twice before anyone showed me the runbook. After I had read it, I never broke it again.', events: ['I joined the company', 'I broke the staging cluster twice', 'Someone showed me the runbook', 'I read the runbook', 'I stopped breaking the cluster'] },
  ];
  W['tense-order'] = (root) => {
    const c = card(root);
    let i = 0;
    const stage = h('div');
    const paint = () => {
      const S = ORDER[i % ORDER.length];
      stage.innerHTML = '';
      const slots = h('div', { class: 'ord-slots' }), pool = h('div', { class: 'tok-pool' }), msg = h('div', { class: 'w-note' }, 'The story is told in one order. Tap the events in the order they REALLY happened (earliest first).');
      const picked = [];
      let done = false;
      const paintSlots = () => { slots.innerHTML = ''; picked.forEach((ev, k) => slots.append(h('div', { class: 'ord-slot' }, h('b', null, k + 1), ev))); if (!picked.length) slots.append(h('div', { class: 'ord-slot muted' }, 'earliest event goes here…')); };
      const check = () => {
        done = true;
        const ok = picked.every((ev, k) => ev === S.events[k]);
        slots.innerHTML = '';
        S.events.forEach((ev, k) => slots.append(h('div', { class: 'ord-slot', style: picked[k] === ev ? {} : { background: 'color-mix(in srgb, var(--bad) 12%, var(--surface))' } }, h('b', null, k + 1), ev, picked[k] !== ev ? h('span', { class: 'small muted' }, ` (you put: ${picked[k]})`) : null)));
        const svg = s('svg', { viewBox: '0 0 640 90', class: 'tl-svg' });
        svg.append(s('line', { x1: 20, x2: 620, y1: 50, y2: 50, class: 'tl-axis' }), s('text', { x: 40, y: 82, class: 'tl-txt' }, 'EARLIER'), s('text', { x: 600, y: 82, class: 'tl-txt' }, 'LATER'));
        S.events.forEach((ev, k) => { const x = 60 + k * 130; svg.append(s('circle', { cx: x, cy: 50, r: 10, class: 'tl-mark', style: k === 0 ? 'fill:var(--c-comm)' : '' }), s('text', { x, y: 55, style: 'font-size:11px;font-weight:800;fill:#fff;text-anchor:middle' }, k + 1), s('text', { x, y: k % 2 ? 30 : 18, class: 'tl-txt', style: 'font-size:10px' }, ev.length > 26 ? ev.slice(0, 24) + '…' : ev)); });
        msg.className = 'w-note ' + (ok ? 'good' : 'bad');
        msg.innerHTML = ok ? '✅ Correct! The past perfect (<i>had finished, had changed, had read</i>) points to the earlier events, even when the story mentions them later.' : '❌ Not quite. Look for <b>had + past participle</b>: those actions happened earlier than the past simple ones around them.';
        msg.append(h('div', { class: 'chart-card', style: { marginTop: '8px' } }, svg), h('div', { class: 'w-row', style: { marginTop: '8px' } }, h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; paint(); } }, 'Next story →')));
        if (ok) en.xp.add(5);
      };
      en.shuffle(S.events).forEach((ev) => {
        const b = h('button', { class: 'tok', type: 'button' }, ev);
        b.addEventListener('click', () => { if (done) return; b.remove(); picked.push(ev); paintSlots(); if (picked.length === S.events.length) check(); });
        pool.append(b);
      });
      paintSlots();
      stage.append(h('div', { class: 'mini-title' }, S.title), h('p', { class: 'story', style: { fontSize: '1rem' } }, en.spk(S.text), ' ', h('span', { html: S.text.replace(/\b(had (?:already |never |been )?\w+)/g, '<b class="hl">$1</b>') })), slots, pool, h('div', { class: 'w-row', style: { marginBottom: '8px' } }, h('button', { class: 'btn', type: 'button', onclick: () => { if (done) return; picked.length = 0; paint(); } }, '↺ Reset')), msg);
    };
    c.append(h('div', { class: 'w-title' }, '🕰️ Story order vs real order'));
    c.append(stage);
    paint();
  };

  // =========================== 11. Printable map ===========================
  W['tense-map'] = (root) => {
    const c = card(root);
    c.append(h('div', { class: 'w-row no-print', style: { marginBottom: '10px' } }, h('button', { class: 'btn', type: 'button', onclick: () => window.print() }, '🖨️ Print this map'), h('span', { class: 'small muted' }, 'One page, all 12 tenses + going to. Keep it next to your keyboard.')),
      h('div', { class: 'tmap' }, KEYS.map((k) => { const I = T[k]; return h('div', { class: 'tmap-card', style: { borderTopColor: TIME_COL[I.time], borderTopWidth: '4px' } }, h('h4', null, I.name), h('div', { class: 'mono small' }, I.form), en.drawTense(k), h('div', { class: 'small' }, h('b', null, 'Use: '), I.use), h('div', { class: 'small muted' }, h('b', null, 'Signals: '), SIG[k]), h('div', { style: { marginTop: '4px' } }, (EX[k] || []).map((x) => en.line(x)))); })));
  };

  // =========================== The hub page: #/tenses ===========================
  SD.pages.tenses = (app) => {
    const section = en.section;
    const all = en.ordered();
    const lessons = all.filter((l) => l.mod === 'tense' || /^core-pres-/.test(l.id));
    const done = lessons.filter((l) => en.done.has(l.id)).length;
    const st = drillStats();
    const tot = Object.values(st).reduce((a, r) => ({ r: a.r + r.r, n: a.n + r.n }), { r: 0, n: 0 });
    app.append(h('section', { class: 'hero' }, h('h1', null, '⏳ Tense ', h('em', null, 'Lab')),
      h('p', { class: 'lead' }, 'Everything about tenses in one place: the 3 × 4 system, a block builder, a decision tree, real office texts, side-by-side comparisons, a speed drill that remembers your weak spots, and a printable map.'),
      h('div', { class: 'chipset no-print' }, [['hindi', '🇮🇳 From Hindi'], ['grid', '🧮 The grid'], ['build', '🧱 Builder'], ['decide', '🌳 Decision tree'], ['compare', '⚖️ Compare'], ['stories', '📖 Stories'], ['signals', '🚦 Signal words'], ['freq', '📊 Frequency'], ['drill', '⚡ Drill'], ['lessons', '📚 Lessons'], ['map', '🖨️ Printable map']].map(([k, t]) => h('a', { class: 'fchip', onclick: () => document.getElementById('tl-' + k).scrollIntoView({ behavior: 'smooth' }) }, t)))));
    app.append(h('div', { class: 'today-grid' },
      h('div', { class: 'stat-card' }, h('div', { class: 'big' }, '📚 ', done), h('div', { class: 'lab' }, `of ${lessons.length} tense lessons done`)),
      h('div', { class: 'stat-card' }, h('div', { class: 'big' }, '⚡ ', tot.n ? Math.round(100 * tot.r / tot.n) + '%' : '—'), h('div', { class: 'lab' }, tot.n ? `drill accuracy · ${tot.n} answers` : 'no drill answers yet')),
      h('div', { class: 'stat-card' }, h('div', { class: 'big' }, '🧮 12'), h('div', { class: 'lab' }, '3 times × 4 aspects (+ going to)'))));
    const w = (id, opts) => { const box = h('div'); en.widget(box, id, opts || {}); return box; };
    app.append(section('🇮🇳 Start from Hindi: which English tense?', 'tl-hindi', h('p', { class: 'small muted' }, 'Thinking “मैंने किया” or “मैं … से कर रहा हूँ”? Find it here.'), h('a', { class: 'btn primary', href: '#/hinditense' }, '🇮🇳 Open the Hindi → English tense map')));
    app.append(section('🧮 The whole system on one grid', 'tl-grid', h('p', { class: 'small muted' }, 'Tense = time + aspect. Change the subject and verb, then click any cell.'), w('tense-grid')));
    app.append(section('🧱 Build any tense from three blocks', 'tl-build', w('tense-builder')));
    app.append(section('🌳 Which tense? Walk the decision tree', 'tl-decide', w('tense-decider')));
    app.append(section('⚖️ Two tenses side by side', 'tl-compare', w('tense-compare')));
    app.append(section('📖 Tenses in real office texts', 'tl-stories', w('tense-story')));
    app.append(section('🚦 Signal words', 'tl-signals', w('tense-signals')));
    app.append(section('📊 Which tenses matter most', 'tl-freq', w('tense-freq')));
    const m = h('div', { class: 'card' }); en.tenseMastery(m);
    app.append(section('⚡ Speed drill & your weak spots', 'tl-drill', w('tense-drill'), h('div', { class: 'mini-title', style: { marginTop: '12px' } }, '📈 Accuracy by tense'), m));
    app.append(section('📚 All the tense lessons', 'tl-lessons', h('div', { class: 'lesson-grid' }, lessons.map((l, k) => h('a', { class: 'lesson-card' + (en.done.has(l.id) ? ' done' : ''), href: '#/l/' + l.id }, h('span', { class: 'l-num' }, en.done.has(l.id) ? '✓' : k + 1), h('div', null, h('div', { class: 'l-title' }, l.e, ' ', l.title), h('div', { class: 'l-sub' }, l.sub), h('div', { class: 'l-meta' }, en.lvlChip(l.lvl), `⏱ ${l.mins || 12} min`)))))));
    app.append(section('🖨️ Printable tense map', 'tl-map', w('tense-map')));
  };
})(window.SD);
