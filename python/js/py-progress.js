// #/progress — everything the learner has done, in one place, plus what to do next.
// Reads only what the site already stores on this device: py-done, py-build-done, py-rate, py-rules, py-gloss (🃏 word cards).
(function (SD) {
  'use strict';
  const { h } = SD;
  const st = () => SD.pyStages;
  const DAY = 86400000;
  const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

  // All numbers the page shows, computed from storage (also handy for testing).
  SD.pyProgress = () => {
    const done = SD.pyDone.all(), lessons = SD.pyOrdered();
    const builds = SD.pyBuildsInOrder ? SD.pyBuildsInOrder() : SD.pyBuilds || [];
    const bd = SD.store.get('py-build-done', {});
    const stepsDone = (b) => b.steps.filter((_, i) => (bd[b.id] || {})[i]).length;
    const rate = SD.store.get('py-rate', {});
    const quizKeys = Object.keys(rate).filter((k) => k.startsWith('quiz:'));
    const rules = SD.store.get('py-rules', {});
    const fixKeys = Object.keys(rate).filter((k) => k.startsWith('fix:'));   // fix:<lesson>:<task id>
    // lessons finished per day, last 14 days (from the "done" time stamps)
    const now = Date.now(), days = [];
    for (let i = 13; i >= 0; i--) days.push({ key: dayKey(now - i * DAY), label: new Date(now - i * DAY).toLocaleDateString('en-GB', { weekday: 'narrow' }), n: 0 });
    Object.values(done).forEach((t) => { const d = days.find((x) => x.key === dayKey(t)); if (d) d.n++; });
    let streak = 0;
    for (let i = days.length - 1; i >= 0 && days[i].n; i--) streak++;
    // weak spots: lessons with quiz questions missed the last time they were answered
    const missed = {};
    const outKeys = Object.keys(rate).filter((k) => k.startsWith('out:'));
    [...quizKeys, ...outKeys, ...fixKeys].filter((k) => rate[k] === 0).forEach((k) => { const id = k.split(':')[1]; missed[id] = (missed[id] || 0) + 1; });
    return {
      lessons: { done: lessons.filter((l) => done[l.id]).length, total: lessons.length },
      stages: Object.keys(st()).map((k) => { const ls = lessons.filter((l) => l.stage === k); return { k, done: ls.filter((l) => done[l.id]).length, total: ls.length }; }),
      projects: builds.map((b) => ({ b, done: stepsDone(b), total: b.steps.length })),
      quiz: { answered: quizKeys.length, right: quizKeys.filter((k) => rate[k] === 1).length },
      predict: { tried: outKeys.length, right: outKeys.filter((k) => rate[k] === 1).length },
      fix: { tried: fixKeys.length, right: fixKeys.filter((k) => rate[k] === 1).length, total: (SD.pyFixTests || []).length,
        missed: fixKeys.filter((k) => rate[k] === 0).map((k) => (SD.pyFixTests || []).find((x) => k === `fix:${x.lesson}:${x.id}`)).filter(Boolean) },
      drills: { tried: Object.keys(rate).filter((k) => k.startsWith('drill:')).length },
      bugs: (() => { const ks = Object.keys(rate).filter((k) => k.startsWith('bug:')); const errs = SD.pyErrors || [];
        return { tried: ks.length, right: ks.filter((k) => rate[k] === 1).length, total: errs.length,
          missed: ks.filter((k) => rate[k] === 0).map((k) => errs.find((x) => 'bug:' + x.id === k)).filter(Boolean) }; })(),
      rules: { seen: Object.keys(rules).length, strong: Object.values(rules).filter((r) => r.box >= 3).length, due: SD.pyRuleDeck && lessons.some((l) => done[l.id]) ? SD.pyRuleDeck(Object.keys(st())).cards.filter((c) => c.due).length : 0 },
      days, streak,
      weak: Object.entries(missed).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ l: SD.pyById()[id], n })).filter((x) => x.l),
      next: lessons.find((l) => !done[l.id]),
    };
  };

  // 📅 The last 7 days vs the 7 days before, from data the site already keeps.
  // Strongest / weakest stage: right answers in quiz, predict and fix-the-test (only stages with 3+ answers).
  SD.pyWeek = (now = Date.now()) => {
    const done = SD.pyDone.all(), byId = SD.pyById();
    const since = now - 7 * DAY, before = now - 14 * DAY;
    const lessons = Object.entries(done).filter(([id, t]) => t > since && byId[id]).sort((a, b) => a[1] - b[1]).map(([id]) => byId[id]);
    const prev = Object.values(done).filter((t) => t > before && t <= since).length;
    const daily = SD.store.get('py-daily', {});
    const days = [];
    for (let i = 0; i < 7; i++) { const k = new Date(now - i * DAY).toLocaleDateString('en-CA'); if (daily[k]) days.push(daily[k]); }
    // right / total per stage, from [key, value] pairs (quiz, predict and fix-the-test answers only)
    const rank = (pairs) => {
      const acc = {};
      pairs.forEach(([k, v]) => {
        const m = k.match(/^(quiz|out|fix):([^:]+):/); const L = m && byId[m[2]];
        if (!L || (v !== 0 && v !== 1)) return;
        const a = (acc[L.stage] = acc[L.stage] || { k: L.stage, right: 0, total: 0 }); a.total++; a.right += v;
      });
      return Object.values(acc).filter((a) => a.total >= 3).sort((x, y) => y.right / y.total - x.right / x.total || y.total - x.total);
    };
    const log = SD.store.get('py-log', []);
    // this week's answers if there are enough of them; otherwise the latest result of every question ever answered
    let ranked = rank(log.filter(([t]) => t > since).map(([, k, v]) => [k, v])), scope = 'week';
    if (!ranked.length) { ranked = rank(Object.entries(SD.store.get('py-rate', {}))); scope = 'all'; }
    // right / wrong answers per week, last 6 weeks (oldest first), from every kind of practice
    const weeks = [];
    for (let i = 5; i >= 0; i--) {
      const end = now - i * 7 * DAY, start = end - 7 * DAY, inWeek = log.filter(([t]) => t > start && t <= end);
      weeks.push({ label: i === 0 ? 'this week' : new Date(start + DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), right: inWeek.filter((x) => x[2] === 1).length, wrong: inWeek.filter((x) => x[2] === 0).length });
    }
    const best = ranked[0] || null, weak = ranked.length > 1 && ranked.at(-1).right / ranked.at(-1).total < 0.8 ? ranked.at(-1) : null;
    // two goals for next week, most useful first
    const goals = [];
    const todo = SD.pyOrdered().filter((l) => !done[l.id]).slice(0, 3);
    if (weak) goals.push({ href: '#/revise/' + weak.k, t: `Revise ${st()[weak.k].emoji} ${st()[weak.k].name}`, why: `you got ${Math.round((100 * weak.right) / weak.total)}% right there — read its 📝 revision sheet and do its mini test` });
    if (todo.length) goals.push({ href: '#/learn/' + todo[0].id, t: `Finish ${Math.min(3, todo.length)} lesson${todo.length > 1 ? 's' : ''}: ${todo.map((l) => l.title.split(':')[0]).join(' · ')}`, why: lessons.length >= 3 ? 'keep the same speed as this week' : 'about one every two days is enough' });
    if (days.length < 5) goals.push({ href: '#/practice/daily', t: '☀️ Today’s 5 minutes on 5 days', why: days.length ? `you practised on ${days.length} day${days.length === 1 ? '' : 's'} this week` : 'small and regular beats big and rare' });
    if (!goals.length) goals.push({ href: '#/build', t: '🛠️ Build one guided project end to end', why: 'you know the lessons — now use them together' });
    return { scope, weeks, logged: log.length, lessons, prev, days: days.length, right: days.reduce((a, d) => a + d.right, 0), total: days.reduce((a, d) => a + d.total, 0), best, weak, ranked, goals: goals.slice(0, 2) };
  };

  // 🔥 Activity calendar: the last 12 weeks, Monday–Sunday columns. A day's score = 5 per finished lesson + 1 per practice answer.
  SD.pyCalendar = (now = Date.now()) => {
    const key = (t) => new Date(t).toLocaleDateString('en-CA');
    const count = {};
    const add = (t, f, n = 1) => { const k = key(t); (count[k] = count[k] || { lessons: 0, answers: 0 })[f] += n; };
    Object.values(SD.pyDone.all()).forEach((t) => add(t, 'lessons'));
    SD.store.get('py-log', []).forEach(([t]) => add(t, 'answers'));
    Object.entries(SD.store.get('py-daily', {})).forEach(([k, d]) => { if (!count[k]) count[k] = { lessons: 0, answers: 0 }; if (!count[k].answers) count[k].answers = d.total || 1; }); // days before the answer log existed
    const today = new Date(now); today.setHours(12, 0, 0, 0);
    const monday = new Date(today); monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));   // this week's Monday
    const first = new Date(monday); first.setDate(monday.getDate() - 7 * 11);
    const level = (s) => (s <= 0 ? 0 : s < 5 ? 1 : s < 15 ? 2 : s < 30 ? 3 : 4);
    const weeks = [];
    for (let w = 0; w < 12; w++) {
      const col = [];
      for (let d = 0; d < 7; d++) {
        const day = new Date(first); day.setDate(first.getDate() + w * 7 + d);
        const k = key(day), c = count[k] || { lessons: 0, answers: 0 }, future = day > today;
        col.push({ k, date: day, ...c, future, today: k === key(today), level: future ? -1 : level(5 * c.lessons + c.answers) });
      }
      weeks.push(col);
    }
    const days = weeks.flat().filter((d) => !d.future);
    const active = (d) => d.level > 0;
    let streak = 0;
    for (let i = days.length - 1 - (active(days[days.length - 1]) ? 0 : 1); i >= 0 && active(days[i]); i--) streak++;  // today not done yet does not break it
    let longest = 0, run = 0;
    days.forEach((d) => { run = active(d) ? run + 1 : 0; longest = Math.max(longest, run); });
    return { weeks, active: days.filter(active).length, streak, longest };
  };

  const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
  const bar = (a, b) => h('div', { class: 'nd-bar' }, h('i', { style: { width: pct(a, b) + '%' } }));
  const stat = (e, big, label, sub) => h('div', { class: 'card py-stat' }, h('div', { class: 'big-emoji' }, e), h('b', null, big), h('span', null, label), sub ? h('span', { class: 'muted small' }, sub) : null);
  const section = (title, ...kids) => h('div', { class: 'section' }, h('div', { class: 'section-title' }, title), ...kids);

  // 🃏 word cards: learned = reviewed at least once; level from the review box (new / weak / learning / strong)
  SD.pyWordProgress = () => {
    const cards = SD.pyGlossDeck ? SD.pyGlossDeck(Object.keys(SD.pyStages)).cards : [];
    const lv = { new: 0, weak: 0, learning: 0, strong: 0 };
    cards.forEach((c) => { c.level = SD.pyRuleLevel(c.state); lv[c.level]++; });
    const met = cards.filter((c) => c.state.due);
    const stages = Object.keys(SD.pyStages).map((k) => { const cs = cards.filter((c) => c.l && c.l.stage === k); return { k, total: cs.length, done: cs.filter((c) => c.state.due).length, strong: cs.filter((c) => c.level === 'strong').length }; });
    const weak = met.filter((c) => c.level === 'weak').sort((a, b) => (a.state.due < b.state.due ? -1 : 1));
    return { total: cards.length, learned: met.length, due: met.filter((c) => c.due).length, lv, stages, weak };
  };

  // 📌 rule cards: same levels as words. "To revisit" = cards you forgot last time (weak), then cards you only half knew (Almost, box 1 that is due).
  SD.pyRuleProgress = () => {
    const cards = SD.pyRuleDeck ? SD.pyRuleDeck(Object.keys(SD.pyStages)).cards : [];
    const lv = { new: 0, weak: 0, learning: 0, strong: 0 };
    cards.forEach((c) => { c.level = SD.pyRuleLevel(c.state); lv[c.level]++; });
    const met = cards.filter((c) => c.state.due);
    const weak = met.filter((c) => c.level === 'weak').sort((a, b) => (a.state.due < b.state.due ? -1 : 1));
    const shaky = met.filter((c) => c.state.box === 1 && c.due);
    return { total: cards.length, learned: met.length, due: cards.filter((c) => c.due).length, lv, weak, revisit: [...weak, ...shaky] };
  };

  SD.pages.progress = (app) => {
    const P = SD.pyProgress();
    const Wd = SD.pyWordProgress();
    const projDone = P.projects.filter((p) => p.done === p.total).length;
    const stepsDone = P.projects.reduce((a, p) => a + p.done, 0), stepsAll = P.projects.reduce((a, p) => a + p.total, 0);
    app.append(h('div', { class: 'page-head' }, h('h1', null, '📈 My progress'),
      h('p', { class: 'lead' }, 'Everything you have done on this site, on this device. Small and regular beats big and rare — look at the last 14 days.')));

    app.append(h('div', { class: 'py-stats' },
      stat('📗', `${P.lessons.done} / ${P.lessons.total}`, 'lessons done', `${pct(P.lessons.done, P.lessons.total)}%`),
      stat('🛠️', `${projDone} / ${P.projects.length}`, 'projects finished', `${stepsDone} of ${stepsAll} steps`),
      stat('🧠', P.quiz.answered ? `${pct(P.quiz.right, P.quiz.answered)}%` : '—', 'quiz answers right', `${P.quiz.right} of ${P.quiz.answered} questions`),
      stat('📌', `${P.rules.strong}`, 'rules you know well', `${P.rules.seen} reviewed · ${P.rules.due} due today`),
      stat('🃏', `${Wd.learned} / ${Wd.total}`, 'Python words learned', Wd.learned ? `${Wd.lv.strong} strong · ${Wd.due} due today` : 'in 🎯 Practice → Word cards'),
      stat('🐞', P.bugs.tried ? `${P.bugs.right} / ${P.bugs.tried}` : '—', 'bugs spotted', `${P.bugs.tried} of ${P.bugs.total} errors tried`),
      stat('🔮', P.predict.tried ? `${P.predict.right} / ${P.predict.tried}` : '—', 'outputs predicted', 'in 🎯 Practice → Predict'),
      stat('🧪', P.fix.tried ? `${P.fix.right} / ${P.fix.total}` : '—', 'tests fixed alone', P.fix.tried ? `${P.fix.tried} tried · ${P.fix.missed.length} with the fix shown` : 'in 🎯 Practice → Fix the test'),
      stat('🔥', `${P.streak}`, P.streak === 1 ? 'day in a row' : 'days in a row', 'with a finished lesson')));

    // 📅 this week
    const W = SD.pyWeek();
    const trend = W.lessons.length > W.prev ? `▲ ${W.lessons.length - W.prev} more than the week before` : W.lessons.length < W.prev ? `▼ ${W.prev - W.lessons.length} fewer than the week before` : W.prev ? 'the same as the week before' : '';
    const accLine = (a) => `${st()[a.k].emoji} ${st()[a.k].name}: ${Math.round((100 * a.right) / a.total)}% right (${a.right} of ${a.total})`;
    app.append(section('📅 This week (last 7 days)', h('div', { class: 'card py-week' },
      h('div', { class: 'py-week-grid' },
        h('div', null, h('b', null, `📗 ${W.lessons.length} lesson${W.lessons.length === 1 ? '' : 's'} finished`), trend ? h('div', { class: 'muted small' }, trend) : null,
          W.lessons.length ? h('div', { class: 'py-errlinks' }, W.lessons.map((l) => h('a', { class: 'tag', href: '#/learn/' + l.id }, l.e + ' ' + l.title.split(':')[0]))) : h('div', { class: 'muted small' }, 'None yet — one short lesson today is a good start.')),
        h('div', null, h('b', null, `☀️ Practised on ${W.days} of 7 days`), h('div', { class: 'muted small' }, W.total ? `${W.right} of ${W.total} daily questions right` : 'Today’s 5 minutes counts here')),
        h('div', null, h('b', null, '💪 Strongest'), W.best ? h('span', { class: 'muted small' }, W.scope === 'week' ? ' (this week)' : ' (all time)') : null, h('div', { class: 'small' }, W.best ? accLine(W.best) : 'Answer a few quiz or predict questions to see this.'),
          W.weak ? [h('b', { style: { display: 'block', marginTop: '6px' } }, '🔁 Needs work'), h('div', { class: 'small' }, accLine(W.weak))] : null)),
      W.logged && SD.chart ? h('div', { class: 'py-week-chart' }, h('b', null, '📊 Practice answers per week'),
        SD.chart.bars({ h: 190, cats: W.weeks.map((w) => w.label), series: [{ name: 'right', values: W.weeks.map((w) => w.right), color: SD.chart.colors.good }, { name: 'wrong', values: W.weeks.map((w) => w.wrong), color: SD.chart.colors.bad }], y: { min: 0, fmt: (v) => String(Math.round(v)) }, valueLabels: true }),
        h('div', { class: 'muted small' }, 'Every practice answer counts: quiz, coding drills, predict, spot the bug, fix the test, listening, ⚡ quick reviews and the 🧾 phrasebook drill (📌 rule cards keep their own schedule). More green than last week = real progress.'))
        : h('p', { class: 'muted small' }, '📊 A chart of your practice answers per week appears here after your first answers in 🎯 Practice.'),
      h('div', { class: 'py-week-goals' }, h('b', null, '🎯 Goals for next week'),
        h('ol', null, W.goals.map((g) => h('li', null, h('a', { href: g.href }, g.t), h('span', { class: 'muted small' }, ' — ' + g.why))))))));

    // what next
    const todo = [];
    const D = SD.pyDailyInfo ? SD.pyDailyInfo() : null;
    if (D && !D.today && P.lessons.done >= 3) todo.push(['#/practice/daily', '☀️ Today’s 5 minutes', D.streak ? `keep your ${D.streak}-day streak` : 'a short mixed practice']);
    if (P.rules.due && P.lessons.done) todo.push(['#/practice/rules', `📌 Review ${P.rules.due} rule card${P.rules.due === 1 ? '' : 's'}`, '2 minutes. Do this first.']);
    const weakest = P.lessons.done && SD.pyRuleWeakest ? SD.pyRuleWeakest(1)[0] : null;   // the topic you forgot most
    if (weakest && weakest.weak) todo.push(['#/practice/rules:' + weakest.l.id, `🔴 Weakest topic: ${weakest.l.title.split(':')[0]}`, `${weakest.weak} rule card${weakest.weak === 1 ? '' : 's'} you forgot last time`]);
    if (Wd.due) todo.push(['#/practice/words', `🃏 Review ${Wd.due} word card${Wd.due === 1 ? '' : 's'}`, Wd.lv.weak ? `${Wd.lv.weak} you forgot last time · 3 minutes` : 'flip or type · 3 minutes']);
    if (P.next) todo.push(['#/learn/' + P.next.id, `${P.next.e} Next lesson: ${P.next.title}`, `${st()[P.next.stage].emoji} ${st()[P.next.stage].name}`]);
    const started = P.projects.filter((p) => p.done && p.done < p.total).sort((a, b) => b.done / b.total - a.done / a.total)[0];
    const ready = P.projects.find((p) => !p.done && P.stages.some((s) => s.k === p.b.stage && s.total && s.done === s.total)); // its stage is finished
    if (started) todo.push(['#/build/' + started.b.id, `${started.b.e} Finish ${started.b.title}`, `${started.done} of ${started.total} steps done`]);
    else if (ready) todo.push(['#/build/' + ready.b.id, `${ready.b.e} Start ${ready.b.title}`, 'you know enough for this one']);
    if (P.bugs.missed.length) todo.push(['#/errors/' + P.bugs.missed[0].id, `🐞 Look again: ${P.bugs.missed[0].title.split(':')[0]}`, 'you did not spot this error last time']);
    else if (P.lessons.done >= 5 && P.bugs.tried < 5) todo.push(['#/practice/bugs', '🐞 Try Spot the bug', 'guess the error before Python shows it']);
    if (P.fix.missed.length) todo.push(['#/practice/fix:' + P.fix.missed[0].id, `🧪 Try again: ${P.fix.missed[0].title}`, 'you looked at the fix last time — now do it alone']);
    else if (P.lessons.done >= 10 && P.fix.tried < 3) todo.push(['#/practice/fix', '🧪 Fix a failing test', 'real pytest in your browser: read the error, fix the code']);
    if (P.weak.length) todo.push(['#/learn/' + P.weak[0].l.id, `🔁 Re-read: ${P.weak[0].l.title}`, `you missed ${P.weak[0].n} question${P.weak[0].n === 1 ? '' : 's'} here`]);
    app.append(section('👉 What to do next', h('div', { class: 'py-next' }, todo.map(([href, t, sub]) => h('a', { class: 'card road-card', href }, h('b', null, t), h('div', { class: 'muted small' }, sub))))));

    // 🔥 12-week activity calendar
    const Cal = SD.pyCalendar();
    const fmtDay = (d) => d.date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    const tipOf = (d) => `${fmtDay(d)}: ` + (d.lessons || d.answers ? [d.lessons ? `${d.lessons} lesson${d.lessons === 1 ? '' : 's'}` : '', d.answers ? `${d.answers} answer${d.answers === 1 ? '' : 's'}` : ''].filter(Boolean).join(', ') : 'nothing');
    const months = Cal.weeks.map((col, w) => (w === 0 || col[0].date.getMonth() !== Cal.weeks[w - 1][0].date.getMonth() ? col[0].date.toLocaleDateString('en-GB', { month: 'short' }) : ''));
    app.append(section('🔥 Your last 12 weeks', h('div', { class: 'card py-cal-card' },
      h('div', { class: 'py-cal-stats' },
        h('span', null, h('b', null, `${Cal.streak}`), Cal.streak === 1 ? ' day in a row' : ' days in a row'),
        h('span', null, h('b', null, `${Cal.longest}`), ' longest run'),
        h('span', null, h('b', null, `${Cal.active}`), ' active days')),
      h('div', { class: 'py-cal-wrap' },
        h('div', { class: 'py-cal-days' }, ['', 'Mon', '', 'Wed', '', 'Fri', '', 'Sun'].map((t) => h('span', null, t))),
        h('div', null,
          h('div', { class: 'py-cal-months' }, months.map((m) => h('span', null, m))),
          h('div', { class: 'py-cal' }, Cal.weeks.flat().map((d) => h('i', { class: `l${d.level}` + (d.today ? ' today' : ''), title: d.future ? '' : tipOf(d), 'aria-label': d.future ? null : tipOf(d) }))))),
      h('div', { class: 'py-cal-legend muted small' }, 'Less ', [0, 1, 2, 3, 4].map((l) => h('i', { class: 'l' + l })), ' More'),
      h('div', { class: 'muted small' }, 'A finished lesson counts 5, a practice answer counts 1. Hover a square to see the day.'))));

    // per stage
    app.append(section('🧭 Lessons by stage', h('div', { class: 'card' }, h('div', { class: 'py-stage-rows' }, P.stages.map((s) =>
      h('a', { class: 'py-stage-row', href: '#/stage/' + s.k }, h('span', null, st()[s.k].emoji, ' ', st()[s.k].name, h('span', { class: 'muted small' }, ' · ', st()[s.k].weeks)), bar(s.done, s.total), h('b', null, `${s.done}/${s.total}`)))))));

    // 🎯 practice by stage: one row per stage, the weakest started stage marked
    {
      const rate = SD.store.get('py-rate', {});
      const rows = Object.keys(st()).map((k) => {
        const ls = SD.pyStageLessons(k), ids = new Set(ls.map((l) => l.id));
        const answers = (pre) => Object.entries(rate).filter(([key, v]) => key.startsWith(pre + ':') && ids.has(key.split(':')[1]) && (v === 0 || v === 1)).map(([, v]) => v);
        const quiz = answers('quiz'), out = answers('out');
        const P = SD.pyStagePractice ? SD.pyStagePractice(ls) : { chal: [], prove: [], solved: 0, right: 0, notYet: [] };
        const done = ls.filter((l) => SD.pyDone.has(l.id)).length;
        const pairs = ls.filter((l) => (SD.pyWrongRight || {})[l.id]).map((l) => l.id);   // ❌/✅ wrong-vs-right pairs
        const which = { all: pairs.length, right: pairs.filter((id) => rate['which:' + id] === 1).length, missed: pairs.filter((id) => rate['which:' + id] === 0).length };
        const pct = [done / (ls.length || 1), P.chal.length ? P.solved / P.chal.length : null, P.prove.length ? P.right / P.prove.length : null,
          which.right + which.missed ? which.right / which.all : null,
          quiz.length ? quiz.filter((v) => v === 1).length / quiz.length : null].filter((x) => x != null);
        const started = done > 0 || quiz.length > 0 || out.length > 0 || P.solved > 0 || P.right > 0 || which.right + which.missed > 0;
        return { k, ls, done, quiz, out, P, which, started, score: pct.reduce((a, b) => a + b, 0) / (pct.length || 1) };
      });
      const open = rows.filter((r) => r.started && r.score < 1);
      const weakest = open.length ? open.reduce((a, b) => (b.score < a.score ? b : a)) : rows.find((r) => r.score < 1);
      const cell = (n, of, href) => h('td', null, of ? (href ? h('a', { href }, `${n}/${of}`) : `${n}/${of}`) : h('span', { class: 'muted' }, '—'));
      const right = (vals) => (vals.length ? h('td', null, `${Math.round((100 * vals.filter((v) => v === 1).length) / vals.length)}%`, h('span', { class: 'muted small' }, ` of ${vals.length}`)) : h('td', null, h('span', { class: 'muted' }, '—')));
      app.append(section('🎯 Practice by stage', h('div', { class: 'card py-stage-table-card' },
        h('p', { class: 'muted small' }, 'Lessons done · quiz and 🔮 predict: how many of your answers were right · ✏️ challenges solved · 🧪 snippets proved · ❌/✅ traps picked right. ',
          h('span', { lang: 'hi' }, '🇮🇳 सबसे कमज़ोर stage पर 👉 लगा है — वहीं अभ्यास कीजिए।')),
        h('div', { class: 'py-stage-table-wrap' }, h('table', { class: 'py-ops py-stage-table' },
          h('thead', null, h('tr', null, ...['Stage', '📗 Lessons', '🧠 Quiz', '🔮 Predict', '✏️ Change', '🧪 Prove', '❌/✅ Traps'].map((t) => h('th', { scope: 'col' }, t)))),
          h('tbody', null, rows.map((r) => h('tr', { class: r === weakest ? 'weakest' : null },
            h('th', { scope: 'row' }, h('a', { href: '#/stage/' + r.k }, (r === weakest ? '👉 ' : '') + st()[r.k].emoji + ' ' + st()[r.k].name)),
            cell(r.done, r.ls.length), right(r.quiz), right(r.out),
            cell(r.P.solved, r.P.chal.length, r.P.next ? '#/practice/change:' + r.P.next.id : '#/practice/change'),
            cell(r.P.right, r.P.prove.length, r.P.notYet.length ? '#/practice/proveit:' + r.P.notYet.map((l) => l.id).join(',') : '#/practice/proveit'),
            r.which.all ? h('td', null, h('a', { href: '#/practice/which:' + r.k }, `${r.which.right}/${r.which.all}`), r.which.missed ? h('span', { class: 'muted small', title: `${r.which.missed} picked wrong last time` }, ` ${r.which.missed}❌`) : null) : cell(0, 0)))))),
        weakest ? h('p', { class: 'small', style: { marginTop: '8px' } }, '👉 ', h('b', null, `Practise ${st()[weakest.k].name} next: `),
          weakest.P.next ? h('a', { href: '#/practice/change:' + weakest.P.next.id }, '✏️ its next challenge') : null,
          weakest.P.next && weakest.P.notYet.length ? ' · ' : null,
          weakest.P.notYet.length ? h('a', { href: '#/practice/proveit:' + weakest.P.notYet.map((l) => l.id).join(',') }, '🧪 the snippets that are not proved yet') : null,
          weakest.which.missed ? [weakest.P.next || weakest.P.notYet.length ? ' · ' : null, h('a', { href: '#/practice/which:' + weakest.k }, `❌/✅ ${weakest.which.missed} trap${weakest.which.missed > 1 ? 's' : ''} you missed`)] : null,
          !weakest.P.next && !weakest.P.notYet.length && !weakest.which.missed ? h('a', { href: '#/stage/' + weakest.k }, 'open the stage') : null) : null)));
    }

    // 🃏 Python words (glossary flashcards)
    const levels = (SD.pyRuleLevels || []).map(([k]) => k);
    app.append(section('🃏 Python words', h('div', { class: 'card' },
      Wd.learned
        ? [h('p', null, h('b', null, `${Wd.learned} of ${Wd.total} words learned`), h('span', { class: 'muted small' }, ` · ${Wd.due} due today`)),
          h('div', { class: 'py-deck-bar py-words-bar', title: levels.map((k) => `${Wd.lv[k]} ${k}`).join(' · ') }, levels.filter((k) => Wd.lv[k]).map((k) => h('i', { class: 'lv-' + k, style: { flex: Wd.lv[k] } }))),
          h('div', { class: 'py-deck-legend small' }, (SD.pyRuleLevels || []).map(([k, name, tip]) => h('span', { title: tip }, h('i', { class: 'lv-' + k }), ` ${Wd.lv[k]} ${name}`))),
          h('div', { class: 'py-stage-rows' }, Wd.stages.filter((s) => s.total).map((s) =>
            h('a', { class: 'py-stage-row', href: '#/practice/words', title: `${s.strong} strong` }, h('span', null, st()[s.k].emoji, ' ', st()[s.k].name), bar(s.done, s.total), h('b', null, `${s.done}/${s.total}`)))),
          Wd.weak.length ? h('div', { class: 'py-errlinks' }, h('b', null, '🔴 Words you forgot last time: '),
            ...Wd.weak.slice(0, 12).map((c) => h('a', { class: 'tag', href: c.l ? '#/learn/' + c.l.id : '#/glossary', title: c.def.replace(/<[^>]+>/g, '') }, c.term))) : null]
        : h('p', { class: 'muted' }, `${Wd.total} Python words from the glossary, each with English and Hindi. Learn up to 15 new ones a day; the site brings each one back just before you would forget it.`),
      h('div', { class: 'recall-actions', style: { justifyContent: 'flex-start' } },
        h('a', { class: 'btn primary', href: '#/practice/words' }, Wd.due ? `🃏 Review ${Wd.due} now` : '🃏 Word cards'),
        h('a', { class: 'btn', href: '#/glossary' }, '📖 Glossary')))));

    // 📌 Rule cards: the level bar, then the exact rules to revisit (each with its lesson)
    const Ru = SD.pyRuleProgress();
    const ruleQ = (c) => (c.x ? c.x.q : `What is the key rule of ${c.l.title.split(':')[0]}?`);
    app.append(section('📌 Rule cards', h('div', { class: 'card' },
      Ru.learned
        ? [h('p', null, h('b', null, `${Ru.learned} of ${Ru.total} rules reviewed`), h('span', { class: 'muted small' }, ` · ${Ru.due} due today · ${Ru.lv.strong} strong`)),
          h('div', { class: 'py-deck-bar py-words-bar', title: levels.map((k) => `${Ru.lv[k]} ${k}`).join(' · ') }, levels.filter((k) => Ru.lv[k]).map((k) => h('i', { class: 'lv-' + k, style: { flex: Ru.lv[k] } }))),
          h('div', { class: 'py-deck-legend small' }, (SD.pyRuleLevels || []).map(([k, name, tip]) => h('span', { title: tip }, h('i', { class: 'lv-' + k }), ` ${Ru.lv[k]} ${name}`))),
          Ru.revisit.length
            ? [h('p', { class: 'small', style: { marginBottom: '4px' } }, h('b', null, '🔁 Rules to revisit'), h('span', { class: 'muted' }, ' — re-read the lesson part, then review the card again.')),
              h('ul', { class: 'plain-list py-revisit' }, Ru.revisit.slice(0, 8).map((c) => h('li', null,
                c.level === 'weak' ? '🔴 ' : '🟠 ', h('span', { html: c.l.e + ' ' + ruleQ(c) }),
                h('span', { class: 'small' }, ' · ', h('a', { href: '#/learn/' + c.l.id }, '📖 lesson'), ' · ', h('a', { href: '#/practice/rules:' + c.l.id }, '📌 review'))))),
              Ru.revisit.length > 8 ? h('p', { class: 'muted small' }, `+ ${Ru.revisit.length - 8} more`) : null]
            : h('p', { class: 'muted small' }, 'No rule to revisit: you knew every card you reviewed. 🎉')]
        : h('p', { class: 'muted' }, `${Ru.total} rule cards: each lesson’s key rule plus short extra rules with real code. Finish a lesson to add its cards to your deck; up to 10 new cards come each day.`),
      h('div', { class: 'recall-actions', style: { justifyContent: 'flex-start' } },
        h('a', { class: 'btn primary', href: '#/practice/rules' }, Ru.due ? `📌 Review ${Ru.due} now` : '📌 Rule cards')))));

    // 🗣️ Explain it back: which colleague questions you have answered (✅ all key ideas · 🟡 some · ⬜ not yet)
    if (SD.pyExplainProgress) {
      const E = SD.pyExplainProgress(), total = E.items.length;
      // next to try: a half answer first, then an open question whose lesson you finished, then the first open one
      const next = E.items.find((i) => i.state === 'part') || E.items.find((i) => i.state === 'none' && i.lessonDone) || E.items.find((i) => i.state === 'none');
      const mark = { full: '✅', part: '🟡', none: '⬜' };
      const qText = (i) => { const t = document.createElement('div'); t.innerHTML = SD.pyExplain[i.l.id].q; return t.textContent.replace(/^[^:“]*:\s*/, ''); };   // decode &gt; etc.
      app.append(section('🗣️ Explain it back', h('div', { class: 'card' },
        h('p', null, h('b', null, `${E.full} of ${total} answered with every key idea`), h('span', { class: 'muted small' }, ` · ${E.part} partly · ${E.none} not started`)),
        h('div', { class: 'py-deck-bar py-words-bar', title: `${E.full} full · ${E.part} partly · ${E.none} not started` },
          E.full ? h('i', { class: 'lv-strong', style: { flex: E.full } }) : null, E.part ? h('i', { class: 'lv-learning', style: { flex: E.part } }) : null, E.none ? h('i', { class: 'lv-new', style: { flex: E.none } }) : null),
        h('p', { class: 'muted small' }, 'Answer a colleague’s question in 2–3 sentences, in your own words. Practise one before a stand-up or a code review.'),
        (() => {   // 🎙️ weekly speaking goal (Monday–Sunday)
          const W = SD.pyExplainWeek ? SD.pyExplainWeek() : null;
          if (!W) return null;
          const byId = SD.pyById(), met = W.n >= W.goal;
          return h('div', { class: 'py-say-week' },
            h('p', null, h('b', null, `🎙️ This week: ${Math.min(W.n, W.goal)} of ${W.goal} said out loud`), h('span', { class: 'muted small' }, W.n ? ` · ${W.full} with every key idea · on ${W.days} day${W.days === 1 ? '' : 's'}` + (W.n > W.goal ? ` · ${W.n} in total` : '') : ' · use 🎙️ Say it on any question')),
            h('div', { class: 'py-say-dots', role: 'img', 'aria-label': `${W.n} of ${W.goal} this week` }, Array.from({ length: W.goal }, (_, i) => h('i', { class: i < W.n ? 'on' : '' }))),
            h('p', { class: 'muted small' }, met ? '🎉 Goal reached. Speaking a little every week is what makes stand-ups feel easy.' : W.n ? `${W.goal - W.n} more this week. One a day, before work, is enough.` : 'Goal: 5 answers out loud a week — about one each workday.'),
            W.top.length ? h('p', { class: 'small' }, h('b', null, 'Most practised: '), ...W.top.flatMap(([id, n], i) => byId[id] ? [i ? ' · ' : '', h('a', { href: '#/learn/' + id + ':explain' }, byId[id].e + ' ' + byId[id].title.split(':')[0]), h('span', { class: 'muted' }, ` ${n}×`)] : [])) : null);
        })(),
        next ? h('p', null, h('b', null, '👉 Next: '), h('span', null, next.l.e + ' ' + qText(next) + ' '), h('a', { href: '#/learn/' + next.l.id + ':explain' }, next.state === 'part' ? `add the missing idea (${next.hit}/${next.total}) →` : 'answer it →'))
          : h('p', null, '🎉 Every question answered with all key ideas. Now say them out loud, without reading.'),
        (() => {   // 🔍 Spot the mistake: score + the wrong ideas that fooled you
          const S = SD.pySpotProgress ? SD.pySpotProgress() : null;
          if (!S) return null;
          const byId = SD.pyById(), open = S.fell.filter((f) => !f.fixed);
          return h('div', { class: 'py-say-week' },
            h('p', null, h('b', null, S.tried ? `🔍 Spot the mistake: ${S.right} of ${S.tried} right` : '🔍 Spot the mistake: not tried yet'), h('span', { class: 'muted small' }, S.tried ? ` · ${S.tried} of ${S.total} questions tried` : ` · ${S.total} questions`)),
            S.tried ? null : h('p', { class: 'muted small' }, 'Two colleagues answer; you pick who is right. A quick way to learn the common wrong ideas.'),
            S.fell.length ? [h('p', { class: 'small', style: { marginBottom: '4px' } }, h('b', null, '❌ Wrong ideas that fooled you'), h('span', { class: 'muted' }, open.length ? ' — watch for these in your own code.' : ' — all fixed since. 🎉')),
              h('ul', { class: 'plain-list py-revisit' }, S.fell.slice(0, 6).map((f) => h('li', null, f.fixed ? '✅ ' : '🔴 ',
                h('span', { html: '“' + SD.pyExplainWrong[f.id][0] + '”' }),
                h('span', { class: 'muted small' }, f.n > 1 ? ` · ${f.n}×` : ''),
                byId[f.id] ? h('span', { class: 'small' }, ' · ', h('a', { href: '#/learn/' + f.id + ':explain' }, '🗣️ ' + byId[f.id].title.split(':')[0])) : null)))] : null,
            h('p', { class: 'small' }, h('a', { href: '#/practice/spot' }, S.tried ? '🔍 Practise more →' : '🔍 Try it →')));
        })(),
        (() => {   // 🧪 Prove it: guess the output, then run it — score + the outputs that fooled you
          const S = SD.pyProveProgress ? SD.pyProveProgress() : null;
          if (!S || !S.total) return null;
          const byId = SD.pyById(), open = S.fell.filter((f) => !f.fixed);
          return h('div', { class: 'py-say-week' },
            h('p', null, h('b', null, S.tried ? `🧪 Prove it: ${S.right} of ${S.tried} right` : '🧪 Prove it: not tried yet'), h('span', { class: 'muted small' }, S.tried ? ` · ${S.tried} of ${S.total} snippets tried` : ` · ${S.total} snippets`)),
            S.tried ? h('div', { class: 'nd-bar', title: `${S.tried} of ${S.total} tried` }, h('i', { style: { width: (100 * S.tried) / S.total + '%' } })) : h('p', { class: 'muted small' }, 'Guess what a short piece of code prints, then ▶ Run it. Each one breaks a common wrong idea.'),
            S.fell.length ? [h('p', { class: 'small', style: { marginBottom: '4px', marginTop: '8px' } }, h('b', null, '❌ Code that fooled you'), h('span', { class: 'muted' }, open.length ? ' — tap one to guess and run it again.' : ' — all right since. 🎉')),
              h('ul', { class: 'plain-list py-revisit' }, S.fell.slice(0, 6).map((f) => h('li', null, f.fixed ? '✅ ' : '🔴 ',
                h('a', { href: '#/practice/proveit:' + f.id }, byId[f.id] ? byId[f.id].e + ' ' + byId[f.id].title.split(':')[0] : f.id),
                h('span', { class: 'muted small' }, f.n > 1 ? ` · fooled you ${f.n}×` : ''),
                h('div', { class: 'small muted', html: 'The wrong idea: “' + SD.pyExplainWrong[f.id][0] + '”' }))))] : null,
            h('p', { class: 'small' }, open.length > 1 ? [h('a', { href: '#/practice/proveit:' + open.slice(0, 6).map((f) => f.id).join(',') }, `🧪 Run the ${Math.min(open.length, 6)} red ones again →`), ' · '] : null,
              h('a', { href: '#/practice/proveit' }, S.tried ? '🧪 Practise more →' : '🧪 Try it →')),
            (() => {   // ✏️ Change it: challenges solved
              const C = Object.keys(SD.pyChallenge || {}); if (!C.length) return null;
              const rate = SD.store.get('py-rate', {}), done = C.filter((id) => rate['chal:' + id] === 1).length, tried = C.filter((id) => rate['chal:' + id] === 0).length;
              return h('p', { class: 'small', style: { marginTop: '10px' } }, h('b', null, `✏️ Change it: ${done} of ${C.length} solved`),
                h('span', { class: 'muted' }, tried ? ` · ${tried} tried, not solved yet` : ''), ' · ',
                h('a', { href: '#/practice/change' }, done === C.length ? 'Practise again →' : done || tried ? 'Next challenge →' : 'Try one →'));
            })());
        })(),
        h('details', { class: 'py-ex-all' }, h('summary', null, `All ${total} questions`),
          h('ul', { class: 'plain-list py-revisit' }, E.items.map((i) => h('li', null, mark[i.state] + ' ', h('a', { href: '#/learn/' + i.l.id + ':explain' }, i.l.e + ' ' + i.l.title.split(':')[0]),
            h('span', { class: 'muted small' }, i.state === 'none' ? (i.lessonDone ? ' · lesson done, not answered yet' : '') : ` · ${i.hit}/${i.total} key ideas`))))))));
    }

    // projects
    app.append(section('🛠️ Guided projects', h('div', { class: 'card' }, h('div', { class: 'py-stage-rows' }, P.projects.map((p) =>
      h('a', { class: 'py-stage-row', href: '#/build/' + p.b.id }, h('span', null, p.b.e, ' ', p.b.title), bar(p.done, p.total), h('b', null, p.done === p.total ? '✓' : `${p.done}/${p.total}`)))))));

    // weak spots
    app.append(section('🔁 Weak spots (what you missed last time)', h('div', { class: 'card' }, P.weak.length
      ? h('ul', { class: 'plain-list' }, P.weak.slice(0, 8).map((w) => h('li', null, h('a', { href: '#/learn/' + w.l.id }, w.l.e, ' ', w.l.title), h('span', { class: 'muted small' }, ` — ${w.n} missed`))))
      : P.bugs.missed.length || P.fix.missed.length ? null : h('p', { class: 'muted' }, P.quiz.answered ? 'Nothing missed. 🎉 Keep practising in 🎯 Practice → quiz questions.' : 'No quiz answers yet. Try 🎯 Practice → quiz questions, or the quiz at the end of each lesson.'),
      P.fix.missed.length ? h('div', { class: 'py-errlinks' }, h('b', null, '🧪 Tests to fix again: '), ...P.fix.missed.map((x) => h('a', { class: 'tag', href: '#/practice/fix:' + x.id }, x.title))) : null,
      P.bugs.missed.length ? h('div', { class: 'py-errlinks' }, h('b', null, '🐞 Errors you did not spot: '), ...P.bugs.missed.map((x) => h('a', { class: 'tag', href: '#/errors/' + x.id }, x.e + ' ' + (x.title.length > 40 ? x.title.slice(0, 38) + '…' : x.title)))) : null,
      h('a', { class: 'btn', href: '#/practice' }, '🎯 Go to Practice'))));

    app.append(h('div', { class: 'py-w-row', style: { marginTop: '18px' } }, SD.kit.toggle('⚡ Quick review box on lessons you finished', (v) => SD.store.set('py-qr-off', !v), !SD.store.get('py-qr-off', false))));
    app.append(h('p', { class: 'muted small', style: { marginTop: '18px' } }, 'Your progress is saved in this browser only (local storage). Another browser or device starts empty.'));
  };
})(window.SD);
