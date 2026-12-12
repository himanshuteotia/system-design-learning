// Behavioural interview prep: hub (STAR diagram, timing, scorecard), question pages (picture story, model
// answer, your-answer builder + analyser), story bank matrix, and a timed mock interview with the mic.
(function (SD) {
  'use strict';
  const { h, s } = SD;
  const en = SD.en;
  const C = () => en.BEH_CATS;
  const Q = () => en.data.behave || [];
  const store = {
    get() { return Object.assign({ done: {}, ans: {}, stories: [] }, SD.store.get('en-beh', {})); },
    set(v) { SD.store.set('en-beh', v); },
  };
  const STAR = [
    ['S', 'Situation', '🌍', 'Where and when? Set the scene in 1–2 sentences.', 15, 'var(--c-basics)'],
    ['T', 'Task', '🎯', 'What was YOUR goal or problem? 1 sentence.', 10, 'var(--c-comm)'],
    ['A', 'Action', '🛠️', 'What did YOU do, step by step? This is the main part — say “I”.', 60, 'var(--c-scale)'],
    ['R', 'Result', '🏆', 'What happened? Use numbers, and say what you learned.', 15, 'var(--c-speed)'],
  ];
  const CAT_SKILLS = { intro: [2], team: [1, 2], conflict: [1, 2], failure: [0, 5], pressure: [0, 3], lead: [0, 4], problem: [3, 4], customer: [2, 1], growth: [5], change: [3, 0] };
  const WPM = 130;
  const fmtSecs = (sec) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
  const words = (t) => (String(t || '').trim() ? String(t).trim().split(/\s+/).length : 0);
  const full = (q) => (q.type === 'formula' ? q.parts.map((p) => p[2]) : [q.s, q.t, ...q.a, q.r]).join(' ');

  // ---------- answer analyser ----------
  const FILLERS = /\b(um+|uh+|erm|like|basically|actually|you know|kind of|sort of|i mean)\b/gi;
  en.behAnalyze = (parts) => {
    const text = Object.values(parts).join(' ');
    const w = words(text);
    const iCount = (text.match(/\b(I|I’m|I'm|I’ve|I've|I’d|I'd|my|me)\b/g) || []).length;
    const weCount = (text.match(/\b(we|we’re|we're|we’ve|we've|our|us)\b/gi) || []).length;
    const fillers = (text.match(FILLERS) || []).length;
    const resNum = /\d|percent|%|half|twice|double|times/i.test(parts.r || parts.result || '');
    return { w, secs: (w / WPM) * 60, iCount, weCount, fillers, resNum };
  };
  const analysisView = (parts, starMode) => {
    const r = en.behAnalyze(parts);
    if (!r.w) return h('div', { class: 'w-note' }, 'Start typing — the coach will check your answer as you write.');
    const tips = [];
    if (starMode) STAR.forEach(([k, name]) => { if (!words(parts[k.toLowerCase()])) tips.push(['❌', `Missing the ${name}.`]); });
    if (r.secs < 45) tips.push(['⏱️', 'A bit short — aim for 1.5 to 2 minutes so you can show enough detail.']);
    else if (r.secs > 150) tips.push(['⏱️', 'Too long — keep it under about 2 minutes. Cut the Situation, keep the Action.']);
    else tips.push(['✅', 'Good length.']);
    if (starMode && r.weCount > r.iCount) tips.push(['🙋', 'More “we” than “I”. The interviewer needs to hear what YOU did.']);
    else if (starMode) tips.push(['✅', 'Good — you talk about your own actions.']);
    if (starMode) tips.push(r.resNum ? ['✅', 'Your result has a number — great.'] : ['📈', 'Add a number to the Result (time saved, %, users, money).']);
    if (r.fillers > 2) tips.push(['🧹', `${r.fillers} filler words (like, basically, actually…). Cut most of them.`]);
    const totalPron = Math.max(1, r.iCount + r.weCount);
    return h('div', { class: 'beh-coach' },
      h('div', { class: 'today-grid', style: { margin: '0 0 10px' } },
        h('div', { class: 'stat-card' }, h('div', { class: 'big' }, fmtSecs(r.secs)), h('div', { class: 'lab' }, `≈ speaking time · ${r.w} words`)),
        starMode ? h('div', { class: 'stat-card' }, h('div', { class: 'lab' }, '“I” vs “we”'), h('div', { class: 'iwe' }, h('i', { style: { width: (100 * r.iCount / totalPron) + '%' } })), h('div', { class: 'small muted' }, `I ×${r.iCount} · we ×${r.weCount}`)) : null),
      h('div', { class: 'plain-list', style: { listStyle: 'none', paddingLeft: 0 } }, tips.map(([e, t]) => h('div', null, e, ' ', t))));
  };

  // ---------- diagrams ----------
  const starDiagram = (onPick) => {
    const W = 640, H = 150;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'star-svg' });
    STAR.forEach(([k, name, e, , pct, col], i) => {
      const x = 80 + i * 160;
      if (i < 3) svg.append(s('path', { d: `M${x + 46} 62 L${x + 112} 62`, style: 'stroke:var(--muted);stroke-width:3;fill:none' }), s('polygon', { points: `${x + 112},55 ${x + 124},62 ${x + 112},69`, style: 'fill:var(--muted)' }));
      const g = s('g', { class: 'star-node', style: 'cursor:pointer' },
        s('circle', { cx: x, cy: 62, r: 44, style: `fill:color-mix(in srgb, ${col} 18%, var(--surface));stroke:${col};stroke-width:3` }),
        s('text', { x, y: 58, class: 'star-letter', style: `fill:${col}` }, k),
        s('text', { x, y: 80, class: 'star-emoji' }, e),
        s('text', { x, y: 128, class: 'star-name' }, name),
        s('text', { x, y: 145, class: 'star-pct' }, `${pct}% of your time`));
      g.addEventListener('click', () => onPick(i));
      svg.append(g);
    });
    return svg;
  };
  const timeBar = (pcts, total, labels) => h('div', null,
    h('div', { class: 'tbar' }, pcts.map((p, i) => h('div', { class: 'tbar-seg', style: { width: p + '%', background: STAR[i][5] } }, h('b', null, STAR[i][0]), h('span', null, labels ? labels[i] : fmtSecs(total * p / 100))))),
    h('div', { class: 'tbar-axis' }, h('span', null, '0:00'), h('span', null, fmtSecs(total / 2)), h('span', null, fmtSecs(total))));
  const metricChart = (m) => {
    const max = Math.max(m.before, m.after) || 1;
    const good = m.better === 'lower' ? m.after < m.before : m.after > m.before;
    const change = m.before ? Math.round(100 * (m.after - m.before) / m.before) : null;
    return h('div', { class: 'card metric-card' }, h('div', { class: 'mini-title' }, '📊 The result in numbers'), h('div', { class: 'w-title' }, m.label),
      h('div', { class: 'hbars' },
        h('div', { class: 'hbar' }, h('span', { class: 'hb-l' }, 'Before'), h('span', { class: 'hb-track' }, h('i', { style: { width: Math.max(2, 100 * m.before / max) + '%', background: 'var(--muted)' } })), h('b', null, m.before + (m.unit || ''))),
        h('div', { class: 'hbar' }, h('span', { class: 'hb-l' }, 'After'), h('span', { class: 'hb-track' }, h('i', { style: { width: Math.max(2, 100 * m.after / max) + '%', background: good ? 'var(--good)' : 'var(--bad)' } })), h('b', null, m.after + (m.unit || '')))),
      change != null && isFinite(change) ? h('div', { class: 'small', style: { marginTop: '6px', color: 'var(--good)', fontWeight: 700 } }, `${change > 0 ? '+' : ''}${change}% — say this number in your answer!`) : null);
  };

  // ================= Hub =================
  const hub = (app) => {
    const st = store.get();
    const all = Q(), done = all.filter((q) => st.done[q.id]).length;
    app.append(h('section', { class: 'hero' }, h('h1', null, '🎤 Behavioural interviews, ', h('em', null, 'simply')),
      h('p', { class: 'lead' }, `“Tell me about a time when…” — ${all.length} common questions with picture stories, model answers in simple English, and a coach that checks your own answers.`),
      h('div', { class: 'progress', style: { maxWidth: '520px', margin: '12px 0' } }, h('i', { style: { width: (100 * done / all.length) + '%' } })),
      h('div', { class: 'w-row' }, h('a', { class: 'btn primary', href: '#/behave/learn' }, '🪜 New here? Learn it in 7 steps'), h('a', { class: 'btn', href: '#/behave/drill' }, '🃏 Question drill'), h('a', { class: 'btn', href: '#/behave/q/b-yourself' }, '🎤 “Tell me about yourself”'),
        h('a', { class: 'btn', href: '#/behave/mock' }, '🎙️ Mock interview'), h('a', { class: 'btn', href: '#/behave/stories' }, '📚 My story bank'),
        h('span', { class: 'small muted' }, `${done} / ${all.length} practised`))));

    // why they ask
    app.append(en.section('🔮 Why do they ask about the past?', null, h('div', { class: 'card' },
      h('div', { class: 'why-flow' }, [['📖', 'A real story', 'from your past'], ['🧠', 'shows a skill', 'teamwork, ownership…'], ['🔮', 'which predicts', 'how you’ll act in their job']].map(([e, a, b], i) =>
        [h('div', { class: 'why-step' }, h('div', { class: 'why-e' }, e), h('b', null, a), h('span', { class: 'small muted' }, b)), i < 2 ? h('div', { class: 'why-arrow' }, '➜') : null])),
      h('p', { style: { margin: '12px 0 0' } }, 'So don’t answer with opinions (“I always communicate well”). Answer with ONE real story. The interviewer is listening for proof.'))));

    // STAR diagram
    const starInfo = h('div', { class: 'w-note' });
    const pick = (i) => {
      const [k, name, e, what, pct] = STAR[i];
      const ex = (Q().find((q) => q.id === 'b-mistake') || {});
      const exText = [ex.s, ex.t, (ex.a || []).join(' '), ex.r][i];
      starInfo.className = 'w-note';
      starInfo.innerHTML = '';
      starInfo.append(...[h('div', null, h('b', null, `${e} ${k} = ${name}`), ` — ${what} (about ${pct}% of your answer)`), exText ? h('div', { class: 'small', style: { marginTop: '6px' } }, h('i', null, 'Example: '), exText) : null].filter((n) => n != null));
    };
    app.append(en.section('⭐ The STAR method — the shape of every answer', null, h('div', { class: 'card' }, starDiagram(pick), starInfo,
      h('div', { class: 'mini-title', style: { marginTop: '14px' } }, '⏱️ How to split a 2-minute answer'), timeBar([15, 10, 60, 15], 120),
      h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'Most people spend too long on the Situation and too little on the Action. The Action is where you win the interview.'))));
    pick(0);

    // scorecard
    const qGrid = h('div');
    let skillOn = -1;
    const paintGrid = () => {
      qGrid.innerHTML = '';
      Object.entries(C()).forEach(([k, [e, name, col, why]]) => {
        const items = all.filter((q) => q.cat === k && (skillOn < 0 || (CAT_SKILLS[k] || []).includes(skillOn)));
        if (!items.length) return;
        qGrid.append(h('div', { class: 'mod-block', style: { '--c': col } },
          h('div', { class: 'mod-head' }, h('div', { class: 'mod-emoji' }, e), h('div', null, h('h2', null, name), h('p', null, why)), h('span', { class: 'mod-count' }, `${items.filter((q) => st.done[q.id]).length} / ${items.length}`)),
          h('div', { class: 'lesson-grid' }, items.map((q) => h('a', { class: 'lesson-card' + (st.done[q.id] ? ' done' : ''), href: '#/behave/q/' + q.id },
            h('span', { class: 'l-num' }, st.done[q.id] ? '✓' : q.type === 'formula' ? '🎤' : '⭐'),
            h('div', null, h('div', { class: 'l-title' }, q.q), h('div', { class: 'l-sub' }, q.pics ? q.pics.join(' → ') : q.parts.map((p) => p[1] + ' ' + p[0]).join(' → '))))))));
      });
    };
    const cards = en.BEH_SKILLS.map(([e, name, what], i) => {
      const b = h('button', { class: 'skill-card', type: 'button' }, h('div', { class: 'why-e' }, e), h('b', null, name), h('span', { class: 'small muted' }, what));
      b.addEventListener('click', () => { skillOn = skillOn === i ? -1 : i; cards.forEach((c, j) => c.classList.toggle('on', j === skillOn)); paintGrid(); });
      return b;
    });
    app.append(en.section('📋 What the interviewer writes on their scorecard (tap one to filter the questions)', null, h('div', { class: 'skill-grid' }, cards)));

    app.append(en.section('✅ Golden rules', null, h('div', { class: 'grid grid-2' },
      h('div', { class: 'card tips' }, h('h3', null, '👍 Do'), h('ul', { class: 'plain-list' }, ['Tell ONE specific story, not “I usually…”', 'Say “I” for your actions', 'Give numbers in the Result', 'End with what you learned', 'Keep it to about 2 minutes', 'Prepare 5–6 stories that fit many questions'].map((t) => h('li', null, t)))),
      h('div', { class: 'card catch' }, h('h3', null, '👎 Don’t'), h('ul', { class: 'plain-list' }, ['Blame colleagues, managers or clients', 'Use fake weaknesses (“I’m a perfectionist”)', 'Talk only about the team (“we did…”)', 'Use lots of jargon', 'Make up stories — follow-up questions will catch you', 'Forget the result'].map((t) => h('li', null, t)))))));
    app.append(en.section('🗂️ All questions', null, qGrid));
    paintGrid();
  };

  // ================= One question =================
  const questionPage = (app, id) => {
    const all = Q();
    const q = all.find((x) => x.id === id);
    if (!q) { location.hash = '#/behave'; return; }
    const st = store.get();
    const i = all.indexOf(q), prev = all[i - 1], next = all[i + 1];
    const [ce, cname, ccol] = C()[q.cat];
    const wrap = h('div', { style: { '--c': ccol } });
    app.append(wrap);
    wrap.append(...[h('div', { class: 'lesson-meta' }, h('a', { href: '#/behave' }, '← All questions'), h('span', { class: 'cat-chip', style: { '--c': ccol } }, ce, ' ', cname), h('span', { class: 'small muted' }, `question ${i + 1} of ${all.length}`)),
      h('div', { class: 'beh-q' }, h('span', { class: 'beh-avatar' }, '🧑‍💼'), h('div', null, h('div', { class: 'small muted' }, 'The interviewer asks:'), h('h1', null, '“', q.q, '”', ' ', en.spk(q.q))), ),
      q.also && q.also.length ? h('div', { class: 'chipset' }, h('span', { class: 'small muted' }, 'Also asked as:'), q.also.map((x) => h('span', { class: 'fchip', style: { cursor: 'default' } }, x))) : null].filter((n) => n != null));

    wrap.append(h('div', { class: 'card plain-eng section' }, h('div', { class: 'r-label' }, '🔍 What they really want to know'), h('p', null, q.want),
      h('div', { class: 'chipset' }, h('span', { class: 'small muted' }, 'They score:'), q.look.map((x) => h('span', { class: 'kw-chip' }, '✔ ', x)))));

    if (en.behMemory) en.behMemory(wrap, q);
    const gl = (t) => (en.glossHTML ? en.glossHTML(t, q.words) : t);

    // ----- picture story / formula -----
    const panels = [];
    let texts = [];
    if (q.type === 'formula') {
      texts = q.parts.map((p) => p[2]);
      wrap.append(en.section('🧩 The formula (with a model answer)', 'sec-model', h('div', { class: 'strip' }, q.parts.map(([lab, e, t], k) => {
        const p = h('div', { class: 'panel' }, h('div', { class: 'panel-top' }, h('span', { class: 'panel-e' }, e), h('b', null, `${k + 1}. ${lab}`)), h('p', { html: gl(t) }), en.spk(t));
        panels.push(p);
        return [p, k < q.parts.length - 1 ? h('div', { class: 'strip-arrow' }, '➜') : null];
      }))));
    } else {
      texts = [q.s, q.t, q.a.join(' '), q.r];
      const bodies = [h('p', { html: gl(q.s) }), h('p', { html: gl(q.t) }), h('ol', { class: 'panel-steps' }, q.a.map((x) => h('li', { html: gl(x) }))), h('p', { html: gl(q.r) })];
      wrap.append(en.section('🎞️ The story in four pictures (model answer)', 'sec-model', h('div', { class: 'strip' }, STAR.map(([k, name, , , , col], j) => {
        const p = h('div', { class: 'panel' + (j === 2 ? ' wide' : ''), style: { '--pc': col } },
          h('div', { class: 'panel-top' }, h('span', { class: 'panel-e' }, q.pics[j]), h('span', { class: 'panel-k' }, k), h('b', null, name)), bodies[j]);
        panels.push(p);
        return [p, j < 3 ? h('div', { class: 'strip-arrow' }, '➜') : null];
      }))));
      const wc = texts.map(words), tot = wc.reduce((a, b) => a + b, 0);
      wrap.append(h('div', { class: 'card', style: { marginTop: '10px' } }, h('div', { class: 'mini-title' }, `⏱️ This model answer takes about ${fmtSecs(tot / WPM * 60)} to say`),
        timeBar(wc.map((x) => 100 * x / tot), tot / WPM * 60), h('p', { class: 'small muted', style: { marginTop: '6px' } }, 'See how the Action (green) is the biggest part.')));
      if (q.metric) wrap.append(h('div', { style: { marginTop: '10px' } }, metricChart(q.metric)));
    }
    // listen to the whole answer, panel by panel
    let playing = false;
    const play = h('button', { class: 'btn primary', type: 'button' }, '▶ Listen to the whole answer');
    play.addEventListener('click', async () => {
      if (playing) { playing = false; en.stopSpeech(); play.textContent = '▶ Listen to the whole answer'; return; }
      playing = true; play.textContent = '⏹ Stop';
      const alive = SD.alive();
      for (let k = 0; k < texts.length && playing && alive(); k++) {
        panels.forEach((p, j) => p.classList.toggle('playing', j === k));
        await en.say(texts[k]);
      }
      panels.forEach((p) => p.classList.remove('playing'));
      playing = false; play.textContent = '▶ Listen to the whole answer';
    });
    wrap.append(h('div', { class: 'w-row', style: { marginTop: '10px' } }, play, h('span', { class: 'small muted' }, 'Then try saying it in your own words — don’t memorise it word for word.')));

    // phrases & red flags
    wrap.append(en.section('💬 Useful phrases for this answer', null, h('div', { class: 'phrase-grid' }, q.phrases.map((t) => h('div', { class: 'phrase' }, en.spk(t), h('div', { class: 'p-t' }, t))))));
    wrap.append(en.section('🚩 Red flags — avoid these', null, h('div', { class: 'card catch' }, h('ul', { class: 'plain-list' }, q.avoid.map((t) => h('li', null, t))))));
    if (q.tip) wrap.append(h('div', { class: 'card remember' }, h('div', { class: 'r-label' }, '🧠 Remember'), h('div', { class: 'r-text' }, q.tip)));
    if (en.behPractice) en.behPractice(wrap, q);

    // your answer
    const saved = st.ans[q.id] || {};
    const coach = h('div');
    const fields = q.type === 'formula' ? q.parts.map(([lab, e], k) => ['p' + k, `${e} ${lab}`, q.parts[k][2]]) : STAR.map(([k, name, e, what]) => [k.toLowerCase(), `${e} ${name} — ${what}`, '']);
    const vals = Object.assign({}, saved);
    const upd = () => { const all2 = store.get(); all2.ans[q.id] = vals; store.set(all2); coach.innerHTML = ''; coach.append(analysisView(q.type === 'formula' ? vals : { s: vals.s, t: vals.t, a: vals.a, r: vals.r }, q.type !== 'formula')); };
    const mkForm = () => h('div', { class: 'ans-form' }, fields.map(([k, lab]) => {
      const ta = h('textarea', { class: 'fix-in', rows: k === 'a' ? 5 : 2, placeholder: k === 's' ? 'e.g. Last year, at my previous company, …' : k === 't' ? 'e.g. I needed to… / My job was to…' : k === 'a' ? 'e.g. First, I… Then I… Finally, I…' : k === 'r' ? 'e.g. As a result, … (add a number!) I learned that…' : 'Your version…' });
      ta.value = vals[k] || '';
      ta.addEventListener('input', () => { vals[k] = ta.value; upd(); });
      return h('label', { class: 'ans-field' }, h('span', { class: 'mini-title' }, lab), ta);
    }));
    wrap.append(en.section('✍️ Now write YOUR answer (saved in this browser)', 'sec-yours', h('div', { class: 'grid grid-2', style: { alignItems: 'start' } },
      h('div', { class: 'card' }, (() => {
        const holder = h('div');
        const show = (m) => {
          holder.innerHTML = '';
          if (m === 'guided' && en.behGuided) en.behGuided(holder, { initial: vals.g || {}, onChange: (g, c) => { vals.g = g; Object.assign(vals, c); upd(); } });
          else holder.append(mkForm());
        };
        const canGuide = q.type !== 'formula' && !!en.behGuided;
        const start = canGuide && !(vals.s || vals.a) || (vals.g && Object.keys(vals.g).length) ? 'guided' : 'free';
        setTimeout(() => show(canGuide ? start : 'free'), 0);
        return h('div', null, canGuide ? h('div', { class: 'w-row', style: { marginBottom: '10px' } }, en.seg([['guided', '🧩 Fill in the blanks (easier)'], ['free', '📝 Free writing']], start, show)) : null, holder);
      })(), h('div', { class: 'w-row', style: { marginTop: '6px' } },
        h('button', { class: 'btn', type: 'button', onclick: () => en.say(fields.map(([k]) => vals[k] || '').join(' ')) }, '🔊 Read my answer aloud'),
        q.type !== 'formula' ? h('button', { class: 'btn', type: 'button', onclick: () => {
          const all2 = store.get();
          all2.stories.push({ id: 'st' + Date.now(), title: (vals.s || q.q).slice(0, 50), s: vals.s || '', t: vals.t || '', a: vals.a || '', r: vals.r || '', cats: [q.cat] });
          store.set(all2); en.toast('📚 Added to your story bank');
        } }, '📚 Save to story bank') : null)),
      h('div', { class: 'card' }, h('div', { class: 'w-title' }, '🧑‍🏫 Coach'), coach))));
    upd();

    // done + nav
    const btn = h('button', { class: 'btn big done-btn', type: 'button' });
    const paint = () => { const d = !!store.get().done[q.id]; btn.classList.toggle('is-done', d); btn.textContent = d ? '✓ Practised' : 'I can answer this out loud ✓ (+10 XP)'; };
    btn.addEventListener('click', () => { const a2 = store.get(); if (a2.done[q.id]) delete a2.done[q.id]; else { a2.done[q.id] = Date.now(); en.xp.add(10); } store.set(a2); paint(); });
    paint();
    wrap.append(h('div', { class: 'card section got-it' }, h('span', null, 'Say your answer out loud twice, with a timer. Under 2 minutes?'), btn));
    wrap.append(h('div', { class: 'lesson-nav' },
      prev ? h('a', { class: 'road-card', href: '#/behave/q/' + prev.id }, h('div', { class: 'muted small' }, '← Previous'), h('b', null, prev.q)) : h('span'),
      next ? h('a', { class: 'road-card next', href: '#/behave/q/' + next.id }, h('div', { class: 'muted small' }, 'Next →'), h('b', null, next.q)) : h('a', { class: 'road-card next', href: '#/behave/mock' }, h('div', { class: 'muted small' }, 'Finished →'), h('b', null, '🎙️ Try a mock interview'))));
  };

  // ================= Story bank =================
  const storiesPage = (app) => {
    const st = store.get();
    const cats = Object.keys(C()).filter((k) => k !== 'intro');
    app.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/behave' }, '← Behavioural interviews')),
      h('section', { class: 'hero' }, h('h1', null, '📚 My story ', h('em', null, 'bank')),
        h('p', { class: 'lead' }, 'You don’t need 30 different stories. Prepare 5–6 strong ones — each story can answer several questions. Tick which areas each story covers and look for gaps.')));
    const body = h('div');
    app.append(body);
    const save = () => store.set(st);
    const paint = () => {
      body.innerHTML = '';
      // matrix diagram
      const cover = cats.map((c) => st.stories.filter((x) => x.cats.includes(c)).length);
      body.append(en.section('🗺️ Coverage map', null, h('div', { class: 'card cmp-wrap' }, st.stories.length ? h('table', { class: 'matrix' },
        h('tr', null, h('th', null, 'Story'), cats.map((c) => h('th', { title: C()[c][1] }, C()[c][0], h('div', { class: 'small' }, C()[c][1].split(/[ &,]/)[0])))),
        st.stories.map((x) => h('tr', null, h('td', null, h('b', null, x.title || 'Untitled')), cats.map((c) => {
          const on = x.cats.includes(c);
          return h('td', { class: 'mx' + (on ? ' on' : ''), onclick: () => { if (on) x.cats = x.cats.filter((y) => y !== c); else x.cats.push(c); save(); paint(); } }, on ? '✓' : '');
        }))),
        h('tr', { class: 'mx-total' }, h('td', null, 'Stories per area'), cover.map((n) => h('td', { class: n ? 'ok' : 'gap' }, n || '⚠️'))))
        : h('p', { class: 'muted' }, 'No stories yet. Add one below, or save one from any question page.'),
      st.stories.length ? h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'Click a cell to tick or untick. ⚠️ = no story yet for that area — prepare one!') : null)));
      // story editors
      body.append(en.section('✍️ My stories', null, h('div', { class: 'grid', style: { gap: '12px' } }, st.stories.map((x) => {
        const r = en.behAnalyze({ s: x.s, t: x.t, a: x.a, r: x.r });
        const fld = (k, lab, rows) => { const ta = h('textarea', { class: 'fix-in', rows }); ta.value = x[k] || ''; ta.addEventListener('input', () => { x[k] = ta.value; save(); }); return h('label', { class: 'ans-field' }, h('span', { class: 'mini-title' }, lab), ta); };
        const title = h('input', { class: 'text-in', type: 'text', value: x.title || '', placeholder: 'Short title, e.g. “The Black Friday outage”', style: { width: '100%', fontWeight: 700 } });
        title.addEventListener('input', () => { x.title = title.value; save(); });
        title.addEventListener('change', paint);
        return h('details', { class: 'card story-card' }, h('summary', null, h('b', null, x.title || 'Untitled story'), h('span', { class: 'small muted' }, ` · ${fmtSecs(r.secs)} · ${x.cats.map((c) => C()[c][0]).join(' ')}`)),
          title, fld('s', '🌍 Situation', 2), fld('t', '🎯 Task', 2), fld('a', '🛠️ Action', 4), fld('r', '🏆 Result', 2),
          h('div', { class: 'w-row' }, h('button', { class: 'btn', type: 'button', onclick: () => en.say([x.s, x.t, x.a, x.r].join(' ')) }, '🔊 Listen'),
            h('button', { class: 'btn bad', type: 'button', onclick: () => { if (window.confirm('Delete this story?')) { st.stories = st.stories.filter((y) => y !== x); save(); paint(); } } }, '🗑️ Delete')));
      })),
      h('div', { class: 'w-row', style: { marginTop: '12px' } },
        h('button', { class: 'btn primary', type: 'button', onclick: () => { st.stories.push({ id: 'st' + Date.now(), title: '', s: '', t: '', a: '', r: '', cats: [] }); save(); paint(); } }, '+ Add a story'),
        h('button', { class: 'btn', type: 'button', onclick: () => {
          const ex = Q().find((q) => q.id === 'b-stress');
          st.stories.push({ id: 'st' + Date.now(), title: 'Example: the Black Friday slowdown', s: ex.s, t: ex.t, a: ex.a.join(' '), r: ex.r, cats: ['pressure', 'problem', 'lead'] });
          save(); paint();
        } }, '✨ Add an example story'))));
      body.append(en.section('💡 Story ideas — think about times when…', null, h('div', { class: 'chipset' }, ['something broke in production', 'you disagreed with someone senior', 'you saved time or money', 'you learned a new tool quickly', 'a project went badly', 'you helped a new colleague', 'a client was unhappy', 'requirements kept changing', 'you had too much work', 'you improved a process'].map((t) => h('span', { class: 'fchip', style: { cursor: 'default' } }, t)))));
    };
    paint();
  };

  // ================= Mock interview =================
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mockPage = (app) => {
    app.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/behave' }, '← Behavioural interviews')),
      h('section', { class: 'hero' }, h('h1', null, '🎙️ Mock ', h('em', null, 'interview')),
        h('p', { class: 'lead' }, 'The interviewer asks a question out loud. You get 20 seconds to think, then about 2 minutes to answer. If your browser supports it, your words are written down so the coach can check them.'),
        !SR ? h('p', { class: 'small muted' }, '🎙️ Live transcription needs Chrome, Edge or Safari. Here you can answer out loud and type quick notes instead.') : null));
    const stage = h('div');
    app.append(stage);
    let n = 3, includeIntro = true;
    const setup = () => {
      stage.innerHTML = '';
      stage.append(h('div', { class: 'card' }, h('div', { class: 'w-title' }, 'Set up your interview'),
        h('div', { class: 'w-row' }, h('span', { class: 'small muted' }, 'Questions:'), en.seg([['3', '3'], ['5', '5'], ['8', '8']], String(n), (v) => { n = +v; })),
        h('label', { class: 'switch', style: { margin: '10px 0' } }, (() => { const cb = h('input', { type: 'checkbox', checked: includeIntro }); cb.addEventListener('change', () => { includeIntro = cb.checked; }); return cb; })(), h('span', { class: 'switch-track' }), 'Start with “Tell me about yourself”'),
        h('div', null, h('button', { class: 'btn primary big', type: 'button', onclick: () => run() }, '▶ Start the interview'))));
    };
    const run = () => {
      const pool = en.shuffle(Q().filter((q) => q.type !== 'formula'));
      const list = (includeIntro ? [Q().find((q) => q.id === 'b-yourself')] : []).concat(pool).slice(0, n);
      const results = [];
      let idx = 0;
      const ask = () => {
        if (idx >= list.length) return summary(results);
        const q = list[idx];
        stage.innerHTML = '';
        const tBar = h('div', { class: 'timer-bar' }, h('i', { style: { width: '100%' } }));
        const clock = h('div', { class: 'mock-clock' }, '0:20');
        const phase = h('div', { class: 'mini-title' }, '🤔 Thinking time');
        const live = h('div', { class: 'mock-live muted' }, 'Plan your STAR: Situation → Task → Action → Result.');
        const notes = h('textarea', { class: 'fix-in', rows: 4, placeholder: SR ? 'Your words will appear here (you can also type).' : 'Answer out loud, and type key points here.' });
        const nextBtn = h('button', { class: 'btn primary', type: 'button' }, 'Skip thinking → answer now');
        stage.append(h('div', { class: 'card mock-card' },
          h('div', { class: 'small muted' }, `Question ${idx + 1} of ${list.length}`),
          h('div', { class: 'beh-q' }, h('span', { class: 'beh-avatar' }, '🧑‍💼'), h('h2', { style: { margin: 0 } }, '“', q.q, '”')),
          h('div', { class: 'w-row', style: { margin: '12px 0' } }, phase, clock, tBar), live, notes, h('div', { class: 'w-row', style: { marginTop: '8px' } }, nextBtn)));
        en.say(q.q);
        let rec = null, transcript = '', stopped = false, timerId = null;
        const countdown = (secs, onDone, warnAt) => {
          clearInterval(timerId);
          const t0 = Date.now();
          timerId = SD.every(() => {
            const el = (Date.now() - t0) / 1000, left = secs - el;
            clock.textContent = fmtSecs(Math.max(0, Math.abs(left)));
            tBar.firstChild.style.width = Math.max(0, 100 * left / secs) + '%';
            tBar.classList.toggle('low', warnAt != null && left < warnAt);
            if (left <= 0 && onDone) { const f = onDone; onDone = null; f(); }
          }, 250);
        };
        const startRec = () => {
          if (!SR) return;
          try {
            rec = new SR(); rec.lang = en.listenLang ? en.listenLang() : en.settings.get().accent; rec.continuous = true; rec.interimResults = true;
            let finalTxt = '';
            rec.onresult = (e) => {
              let interim = '';
              for (let k = e.resultIndex; k < e.results.length; k++) { if (e.results[k].isFinal) finalTxt += e.results[k][0].transcript + ' '; else interim += e.results[k][0].transcript; }
              transcript = finalTxt; notes.value = (finalTxt + interim).trim();
            };
            rec.onend = () => { if (!stopped) { try { rec.start(); } catch (err) { /* ignore */ } } };
            rec.onerror = (e) => { if (e.error === 'not-allowed') { stopped = true; live.textContent = '🎙️ Microphone blocked — answer out loud and type notes instead.'; } };
            rec.start();
          } catch (err) { rec = null; }
        };
        const finish = () => {
          stopped = true; clearInterval(timerId);
          try { rec && rec.stop(); } catch (err) { /* ignore */ }
          results.push({ q, text: notes.value || transcript, secs: (Date.now() - answerStart) / 1000 });
          review();
        };
        let answerStart = 0;
        const answer = () => {
          en.stopSpeech();
          phase.textContent = '🎙️ Answer now'; live.textContent = 'Speak naturally. Aim for about 2 minutes.';
          answerStart = Date.now();
          nextBtn.textContent = '⏹ I’ve finished';
          nextBtn.onclick = finish;
          countdown(120, null, 15);
          startRec();
        };
        nextBtn.onclick = answer;
        countdown(20, answer);
        SD.onLeave(() => { stopped = true; try { rec && rec.stop(); } catch (err) { /* ignore */ } });
        const review = () => {
          const r = results[results.length - 1];
          const a = en.behAnalyze({ s: '', t: '', a: r.text, r: r.text });
          stage.innerHTML = '';
          const checks = ['I described the situation briefly', 'I said what MY task was', 'I explained my actions step by step, with “I”', 'I gave a result with a number', 'I said what I learned', 'I finished in about 2 minutes'];
          stage.append(h('div', { class: 'card' }, h('div', { class: 'w-title' }, `Question ${idx + 1}: “${r.q.q}”`),
            h('div', { class: 'today-grid' },
              h('div', { class: 'stat-card' }, h('div', { class: 'big' }, fmtSecs(r.secs)), h('div', { class: 'lab' }, r.secs > 150 ? 'a bit long' : r.secs < 45 ? 'quite short' : 'good length')),
              h('div', { class: 'stat-card' }, h('div', { class: 'big' }, a.w), h('div', { class: 'lab' }, 'words captured')),
              h('div', { class: 'stat-card' }, h('div', { class: 'big' }, `${a.iCount}/${a.weCount}`), h('div', { class: 'lab' }, '“I” / “we”')),
              h('div', { class: 'stat-card' }, h('div', { class: 'big' }, a.fillers), h('div', { class: 'lab' }, 'filler words'))),
            r.text ? h('details', null, h('summary', { class: 'small' }, 'What you said'), h('p', { class: 'small' }, r.text)) : null,
            h('div', { class: 'mini-title', style: { marginTop: '10px' } }, 'Be honest — tick what you did:'),
            h('div', { class: 'plain-list', style: { listStyle: 'none', paddingLeft: 0 } }, checks.map((c) => h('label', { class: 'w-row', style: { flexWrap: 'nowrap' } }, h('input', { type: 'checkbox', onchange: (e) => { r.score = (r.score || 0) + (e.target.checked ? 1 : -1); } }), c))),
            h('div', { class: 'w-row', style: { marginTop: '12px' } }, h('a', { class: 'btn', href: '#/behave/q/' + r.q.id, target: '_blank' }, '👀 See the model answer'),
              h('button', { class: 'btn primary', type: 'button', onclick: () => { idx++; ask(); } }, idx < list.length - 1 ? 'Next question →' : 'Finish interview'))));
        };
      };
      ask();
    };
    const summary = (results) => {
      stage.innerHTML = '';
      en.xp.add(10 * results.length);
      en.stat('mock', results.reduce((a, r) => a + (r.score || 0), 0), results.length * 6);
      stage.append(h('div', { class: 'card quiz-done' }, h('div', { class: 'quiz-score' }, '🎉'), h('h2', null, 'Interview complete!'),
        h('table', { class: 'mini-table', style: { margin: '12px auto', maxWidth: '640px' } }, h('tr', null, h('th', null, 'Question'), h('th', null, 'Time'), h('th', null, 'Checklist')),
          results.map((r) => h('tr', null, h('td', { style: { textAlign: 'left' } }, h('a', { href: '#/behave/q/' + r.q.id }, r.q.q)), h('td', null, fmtSecs(r.secs)), h('td', null, `${r.score || 0} / 6`)))),
        h('div', { class: 'w-row', style: { justifyContent: 'center' } }, h('button', { class: 'btn primary', type: 'button', onclick: setup }, '↺ Another interview'), h('a', { class: 'btn', href: '#/behave/stories' }, '📚 Improve my stories'))));
    };
    setup();
  };

  SD.pages.behave = (app, arg) => {
    const sub = (location.hash.split('/')[3] || '');
    if (arg === 'q') return questionPage(app, decodeURIComponent(sub));
    if (arg === 'stories') return storiesPage(app);
    if (arg === 'mock') return mockPage(app);
    if (en.behPages && en.behPages[arg]) return en.behPages[arg](app, sub);
    return hub(app);
  };
})(window.SD);
