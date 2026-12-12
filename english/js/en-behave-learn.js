// Behavioural interviews — learning layer: guided sentence-starter builder, key-word glossary, memory card,
// practice modes (shadow, from memory, follow-ups), the 7-step learning path, and the question drill.
(function (SD) {
  'use strict';
  const { h, s } = SD;
  const en = SD.en;
  const escH = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const escRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const STARC = ['var(--c-basics)', 'var(--c-comm)', 'var(--c-scale)', 'var(--c-speed)'];
  const STARN = ['Situation', 'Task', 'Action', 'Result'];
  const beh = {
    get() { return Object.assign({ done: {}, ans: {}, stories: [], learn: {} }, SD.store.get('en-beh', {})); },
    set(v) { SD.store.set('en-beh', v); },
  };

  // ---------- key-word glossary ----------
  en.glossHTML = (text, words) => {
    let out = escH(text);
    (words || []).forEach(([w, m]) => {
      const re = new RegExp('(^|[^\\w’])(' + escRe(escH(w).replace(/\s*\(.*\)$/, '')) + ')(?![\\w’])', 'i');
      out = out.replace(re, `$1<span class="gl" data-m="${escH(m)}" tabindex="0">$2</span>`);
    });
    return out;
  };
  document.addEventListener('click', (e) => {
    const g = e.target.closest && e.target.closest('.gl');
    if (!g) return;
    en.toast(`📖 ${g.textContent}: ${g.dataset.m}`);
    en.say(g.textContent);
  });

  // ---------- guided builder ----------
  const GUIDE = [
    ['S', 'co', 'In my last job at', 'company / team', ', '],
    ['S', 'proj', 'I was working on', 'the project or your role', '. '],
    ['S', 'prob', 'The problem was that', 'what was happening', '. '],
    ['T', 'goal', 'My job was to', 'your goal', '. '],
    ['A', 'a1', 'First, I', 'your first action', '. '],
    ['A', 'a2', 'Then, I', 'your next action', '. '],
    ['A', 'a3', 'Finally, I', 'your last action', '. '],
    ['R', 'res', 'As a result,', 'what changed — add a number!', '. '],
    ['R', 'learn', 'I learned that', 'the lesson', '.'],
  ];
  en.behCompose = (g) => {
    const v = (k) => (g[k] || '').trim().replace(/[.]+$/, '');
    const part = (keys, fn) => keys.filter((k) => v(k)).length ? fn() : '';
    return {
      s: part(['co', 'proj', 'prob'], () => [v('co') && v('proj') ? `In my last job at ${v('co')}, I was working on ${v('proj')}.` : v('co') ? `In my last job at ${v('co')}…` : v('proj') ? `I was working on ${v('proj')}.` : '', v('prob') ? `The problem was that ${v('prob')}.` : ''].filter(Boolean).join(' ')),
      t: v('goal') ? `My job was to ${v('goal')}.` : '',
      a: [v('a1') && `First, I ${v('a1')}.`, v('a2') && `Then, I ${v('a2')}.`, v('a3') && `Finally, I ${v('a3')}.`].filter(Boolean).join(' '),
      r: [v('res') && `As a result, ${v('res')}.`, v('learn') && `I learned that ${v('learn')}.`].filter(Boolean).join(' '),
    };
  };
  en.behGuided = (root, opts = {}) => {
    const g = Object.assign({}, opts.initial || {});
    const preview = h('div', { class: 'email-preview', style: { fontFamily: 'inherit' } });
    const paint = () => {
      const c = en.behCompose(g);
      preview.innerHTML = '';
      ['s', 't', 'a', 'r'].forEach((k, i) => { if (c[k]) preview.append(h('span', { class: 'gp', style: { '--pc': STARC[i] } }, h('b', { class: 'gp-k' }, 'STAR'[i]), ' ', c[k]), ' '); });
      if (!preview.textContent.trim()) preview.append(h('span', { class: 'muted' }, 'Your answer will appear here as you fill in the blanks.'));
      if (opts.onChange) opts.onChange(Object.assign({}, g), c);
    };
    let last = '';
    const rows = GUIDE.map(([k, key, starter, ph, end]) => {
      const inp = h('input', { class: 'text-in gi', type: 'text', value: g[key] || '', placeholder: ph });
      inp.addEventListener('input', () => { g[key] = inp.value; paint(); });
      const head = k !== last ? h('div', { class: 'gb-head', style: { '--pc': STARC['STAR'.indexOf(k)] } }, h('b', { class: 'gp-k' }, k), STARN['STAR'.indexOf(k)]) : null;
      last = k;
      return [head, h('label', { class: 'gb-row' }, h('span', { class: 'gb-starter' }, starter), inp, h('span', { class: 'muted' }, end.trim()))];
    });
    root.append(h('div', { class: 'gb' }, rows), h('div', { class: 'mini-title', style: { marginTop: '10px' } }, '👀 Your answer'), preview);
    paint();
    return { get: () => Object.assign({}, g) };
  };

  // ---------- memory card (on the question page) ----------
  en.behMemory = (wrap, q) => {
    if (!q.key) return;
    const labels = q.type === 'formula' ? q.parts.map((p) => p[0]) : STARN;
    wrap.append(en.section('🧠 Memory card — remember these keywords, not the whole text', 'sec-memory', h('div', { class: 'card' },
      h('div', { class: 'mem-card' }, q.key.map((k, i) => [h('div', { class: 'mem-key', style: { '--pc': STARC[i % 4] } }, h('span', { class: 'mem-lab' }, (q.type === 'formula' ? q.parts[i][1] + ' ' : 'STAR'[i] + ' · ') + labels[i]), h('b', null, k)), i < q.key.length - 1 ? h('span', { class: 'mem-arrow' }, '➜') : null])),
      q.short ? h('div', { class: 'short-ver' }, h('div', { class: 'mini-title' }, '⚡ The 30-second version'), en.line(q.short)) : null,
      h('p', { class: 'small muted', style: { margin: '8px 0 0' } }, '💡 Learn the keywords. In the interview, tell the story in your own words around them — never recite a memorised text.'))));
  };

  // ---------- practice modes (on the question page) ----------
  const sentences = (q) => (q.type === 'formula' ? q.parts.map((p) => p[2]) : [q.s, q.t, ...q.a, q.r]).join(' ').split(/(?<=[.!?])\s+(?=[A-Z“])/).filter((x) => x.trim());
  en.behPractice = (wrap, q) => {
    const body = h('div');
    let mode = 'shadow';
    const paint = () => {
      body.innerHTML = '';
      if (mode === 'shadow') {
        const list = sentences(q);
        let i = 0;
        const box = h('div');
        const show = () => {
          box.innerHTML = '';
          box.append(h('div', { class: 'small muted', style: { marginBottom: '6px' } }, `Sentence ${i + 1} of ${list.length} — listen 🔊, then say it 🎙️`),
            en.speakCheck(list[i], (p) => { en.mark('speak'); if (p >= 70) en.xp.add(1); }),
            h('div', { class: 'w-row', style: { marginTop: '8px' } },
              h('button', { class: 'btn', type: 'button', disabled: i === 0, onclick: () => { i--; show(); } }, '← Back'),
              h('button', { class: 'btn primary', type: 'button', disabled: i === list.length - 1, onclick: () => { i++; show(); } }, 'Next sentence →')),
            h('div', { class: 'prac-dots' }, list.map((_, k) => h('i', { class: k < i ? 'past' : k === i ? 'now' : '' }))));
        };
        body.append(h('p', { class: 'small' }, '🗣️ <b>Shadowing</b>: copy the model sentence by sentence — rhythm, stress and all. Great for fluency.'.replace(/<\/?b>/g, '')), box);
        show();
      } else if (mode === 'memory') {
        const keys = q.key || [];
        const bar = h('div', { class: 'timer-bar' }, h('i', { style: { width: '100%' } }));
        const clock = h('span', { class: 'mock-clock' }, '2:00');
        let tid = null;
        const start = h('button', { class: 'btn primary', type: 'button' }, '▶ Start 2-minute timer');
        start.addEventListener('click', () => {
          clearInterval(tid);
          const t0 = Date.now();
          tid = SD.every(() => {
            const left = 120 - (Date.now() - t0) / 1000;
            clock.textContent = `${Math.floor(Math.max(0, left) / 60)}:${String(Math.floor(Math.max(0, left) % 60)).padStart(2, '0')}`;
            bar.firstChild.style.width = Math.max(0, 100 * left / 120) + '%';
            bar.classList.toggle('low', left < 15);
            if (left <= 0) clearInterval(tid);
          }, 250);
        });
        const reveal = h('div');
        body.append(h('p', { class: 'small' }, '🙈 The model answer is hidden. Look only at the keywords, start the timer and say your answer OUT LOUD.'),
          h('div', { class: 'mem-card' }, keys.map((k, i) => [h('div', { class: 'mem-key', style: { '--pc': STARC[i % 4] } }, h('b', null, k)), i < keys.length - 1 ? h('span', { class: 'mem-arrow' }, '➜') : null])),
          h('div', { class: 'w-row', style: { margin: '12px 0' } }, start, clock, bar),
          h('div', { class: 'mini-title' }, 'When you finish, tick what you covered:'),
          h('div', { class: 'plain-list', style: { listStyle: 'none', paddingLeft: 0 } }, keys.map((k) => h('label', { class: 'w-row', style: { flexWrap: 'nowrap' } }, h('input', { type: 'checkbox' }), k)).concat(
            q.type === 'formula' ? [] : [h('label', { class: 'w-row', style: { flexWrap: 'nowrap' } }, h('input', { type: 'checkbox' }), 'I said “I” for my actions'), h('label', { class: 'w-row', style: { flexWrap: 'nowrap' } }, h('input', { type: 'checkbox' }), 'I gave a number in the result')])),
          h('div', { class: 'w-row', style: { marginTop: '10px' } }, h('button', { class: 'btn', type: 'button', onclick: (e) => { e.currentTarget.remove(); reveal.append(h('div', { class: 'w-note' }, h('b', null, 'Model (30-second version): '), q.short || '')); en.xp.add(3); } }, '👀 Compare with the model')), reveal);
      } else {
        const F = q.follow || [];
        if (!F.length) { body.append(h('p', { class: 'muted' }, 'No follow-up questions for this one.')); return; }
        body.append(h('p', { class: 'small' }, '🔎 After your answer, interviewers dig deeper. Listen to the follow-up, answer it out loud, then reveal a model reply.'),
          h('div', { class: 'grid', style: { gap: '10px' } }, F.map(([fq, fa]) => {
            const ans = h('div');
            return h('div', { class: 'card follow' }, h('div', { class: 'w-row' }, h('span', { class: 'beh-avatar sm' }, '🧑‍💼'), en.spk(fq), h('b', null, '“', fq, '”')),
              h('button', { class: 'btn', type: 'button', style: { marginTop: '8px' }, onclick: (e) => { e.currentTarget.remove(); ans.append(en.line(fa)); } }, '💡 Show a model reply'), ans);
          })));
      }
    };
    wrap.append(en.section('🎙️ Practise it', 'sec-practise', h('div', { class: 'card' },
      h('div', { class: 'w-row', style: { marginBottom: '12px' } }, en.seg([['shadow', '🗣️ Shadow sentence by sentence'], ['memory', '🙈 From memory'], ['follow', `🔎 Follow-up questions${q.follow ? ` (${q.follow.length})` : ''}`]], mode, (v) => { mode = v; paint(); })), body)));
    paint();
    if (q.words && q.words.length) wrap.append(en.section('📖 Key words in this answer', null, h('div', { class: 'phrase-grid' }, q.words.map(([w, m]) => h('div', { class: 'phrase' }, en.spk(w), h('div', null, h('div', { class: 'p-t' }, w), h('div', { class: 'p-u' }, m)))))));
  };

  // ================= 7-step learning path =================
  const STEPS = [
    ['🔮', 'What is a behavioural question?', 'Why they ask about the past, and how to spot these questions.'],
    ['⭐', 'The STAR shape', 'Sort real answers into Situation, Task, Action, Result.'],
    ['⚖️', 'Weak vs strong answers', 'See exactly what makes an answer good — side by side.'],
    ['🏅', 'Three golden habits', 'Say “I”, give numbers, end with a lesson.'],
    ['✍️', 'Build your first story', 'Fill in the blanks — sentence starters do the hard part.'],
    ['🕸️', 'One story, many questions', 'How 5–6 stories can answer 30 questions.'],
    ['🎯', 'Practise until it’s easy', 'Drill, mock interview and your 7-day plan.'],
  ];
  const learnPage = (app, n) => {
    const st = beh.get();
    const step = Math.min(STEPS.length, Math.max(1, +n || 0));
    if (!n) {
      app.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/behave' }, '← Behavioural interviews')),
        h('section', { class: 'hero' }, h('h1', null, '🪜 Learn behavioural interviews in ', h('em', null, '7 steps')), h('p', { class: 'lead' }, 'About 10 minutes per step. Each step has a picture, a short explanation and an exercise. Do them in order the first time.')),
        h('div', { class: 'road' }, STEPS.map(([e, t, sub], i) => h('div', { class: 'road-stop' + (st.learn[i + 1] ? ' done' : ''), style: { '--c': STARC[i % 4], marginBottom: '12px' } },
          h('div', { class: 'road-num' }, e), h('a', { class: 'road-card', href: '#/behave/learn/' + (i + 1) }, h('h3', null, `Step ${i + 1}: ${t}`), h('p', null, sub))))));
      return;
    }
    const [e, title, sub] = STEPS[step - 1];
    const wrap = h('div', { style: { '--c': STARC[(step - 1) % 4] } });
    app.append(wrap);
    wrap.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/behave/learn' }, '← All 7 steps'), h('span', { class: 'small muted' }, `Step ${step} of 7`)),
      h('div', { class: 'lesson-head', style: { margin: '12px 0' } }, h('div', { class: 'lesson-emoji' }, e), h('div', null, h('h1', null, title), h('p', { class: 'one-line' }, sub))),
      h('div', { class: 'progress', style: { maxWidth: '420px' } }, h('i', { style: { width: (100 * step / 7) + '%' } })));
    const quiz = (k) => { const box = h('div'); en.practice(box, (en.data.behaveQuiz || []).filter((x) => x.step === k), { title: 'Check yourself', xp: 3, kind: 'behave' }); return box; };
    const Q = en.data.behave || [];

    if (step === 1) {
      wrap.append(h('div', { class: 'card plain-eng section' }, h('div', { class: 'r-label' }, '🗣️ In simple words'),
        h('p', null, 'A behavioural question asks what you DID in a real situation. It usually starts with “Tell me about a time when…” or “Give me an example of…”.'),
        h('p', null, 'Interviewers believe that how you acted in the past is the best guess of how you will act in their company. So they want stories, not opinions.')),
        en.section('🔮 The idea in one picture', null, h('div', { class: 'card' }, h('div', { class: 'why-flow' }, [['📖', 'Your real story'], ['🧠', 'shows a skill'], ['🔮', 'predicts the future']].map(([x, y], i) => [h('div', { class: 'why-step' }, h('div', { class: 'why-e' }, x), h('b', null, y)), i < 2 ? h('div', { class: 'why-arrow' }, '➜') : null])))),
        en.section('🆚 Opinion vs story', null, h('div', { class: 'grid grid-2' },
          h('div', { class: 'card catch' }, h('h3', null, '❌ Opinion (weak)'), en.line('“I’m very good under pressure. I always stay calm.”'), h('p', { class: 'small muted' }, 'Anyone can say this. No proof.')),
          h('div', { class: 'card tips' }, h('h3', null, '✅ Story (strong)'), en.line('“On Black Friday, our shop slowed down. I led the incident call and we fixed it in 40 minutes.”'), h('p', { class: 'small muted' }, 'Specific, real, believable.')))),
        en.section('🔍 How to spot one', null, h('div', { class: 'chipset' }, ['Tell me about a time when…', 'Give me an example of…', 'Describe a situation where…', 'Have you ever…?', 'What did you do when…?'].map((t) => h('span', { class: 'fchip', style: { cursor: 'default' } }, t)))),
        en.section('✅ Check yourself', null, quiz(1)));
    } else if (step === 2) {
      const pool = Q.filter((q) => q.type !== 'formula');
      let qi = 0;
      const box = h('div');
      const round = () => {
        const q = pool[qi % pool.length];
        box.innerHTML = '';
        const items = [[q.s, 0], [q.t, 1], ...q.a.map((x) => [x, 2]), [q.r, 3]].map(([t, k]) => [t.length > 120 ? t.slice(0, 118).replace(/\s+\S*$/, '') + '…' : t, k, ['Sets the scene: where and when.', 'Your goal or problem.', 'Something YOU did.', 'What changed — the outcome.'][k]]);
        box.append(h('div', { class: 'w-note', style: { marginBottom: '8px' } }, h('b', null, 'Question: '), '“', q.q, '”'));
        en.W.sort(box, { bins: ['🌍 <b>S</b>ituation', '🎯 <b>T</b>ask', '🛠️ <b>A</b>ction', '🏆 <b>R</b>esult'], items });
        box.append(h('div', { class: 'w-row', style: { marginTop: '10px' } }, h('button', { class: 'btn primary', type: 'button', onclick: () => { qi++; round(); } }, 'Try another answer →')));
      };
      wrap.append(h('div', { class: 'card plain-eng section' }, h('div', { class: 'r-label' }, '🗣️ In simple words'),
        h('p', null, 'Every good answer has the same four parts, like a short film: the scene (Situation), your mission (Task), what you did (Action) and the ending (Result). This is called STAR.')),
        en.section('⭐ The four parts', null, h('div', { class: 'strip' }, [['🌍', 'S — Situation', 'Where? When? What was happening? (1–2 sentences)'], ['🎯', 'T — Task', 'What did YOU need to do? (1 sentence)'], ['🛠️', 'A — Action', 'What did YOU do, step by step? (the biggest part)'], ['🏆', 'R — Result', 'What happened? Numbers! What did you learn?']].map(([x, t, d], i) => [h('div', { class: 'panel', style: { '--pc': STARC[i] } }, h('div', { class: 'panel-top' }, h('span', { class: 'panel-e' }, x), h('b', null, t)), h('p', null, d)), i < 3 ? h('div', { class: 'strip-arrow' }, '➜') : null]))),
        en.section('🧩 Exercise: sort the sentences', null, h('div', { class: 'sim-try', html: '<b>Try: </b>These sentences come from a real model answer, but they’re mixed up. Put each one in the right STAR box.' }), box));
      round();
    } else if (step === 3) {
      const C = en.data.behaveCompare || [];
      let ci = 0;
      const box = h('div');
      const view = () => {
        const c = C[ci];
        box.innerHTML = '';
        const pane = (parts, kind) => {
          let n = 0;
          const notes = [];
          const text = h('p', { class: 'cmp-text' }, parts.map(([t, k, note]) => {
            if (!k) return t;
            n++; notes.push([n, note]);
            return h('span', { class: 'cmp-mark ' + k }, t, h('sup', null, n));
          }));
          return h('div', { class: 'card cmp-pane ' + kind }, h('h3', null, kind === 'bad' ? '❌ Weak answer' : '✅ Strong answer'), text,
            h('ol', { class: 'cmp-notes' }, notes.map(([k, nt]) => h('li', { value: k }, nt))),
            en.spk(parts.map((p) => p[0]).join('')));
        };
        box.append(h('div', { class: 'beh-q' }, h('span', { class: 'beh-avatar' }, '🧑‍💼'), h('h2', { style: { margin: 0 } }, '“', c.q, '”')),
          h('div', { class: 'grid grid-2', style: { alignItems: 'start' } }, pane(c.bad, 'bad'), pane(c.good, 'good')),
          h('div', { class: 'w-row', style: { marginTop: '10px' } }, C.map((_, k) => h('button', { class: 'fchip' + (k === ci ? ' on' : ''), type: 'button', onclick: () => { ci = k; view(); } }, `Example ${k + 1}`))));
      };
      wrap.append(h('div', { class: 'card plain-eng section' }, h('div', { class: 'r-label' }, '🗣️ In simple words'),
        h('p', null, 'Weak answers are vague, say “we”, blame others and have no result. Strong answers are specific, say “I”, take responsibility and end with numbers and a lesson. The numbers in the text match the notes below each answer.')),
        en.section('⚖️ Compare', null, box));
      view();
    } else if (step === 4) {
      wrap.append(h('div', { class: 'card plain-eng section' }, h('div', { class: 'r-label' }, '🗣️ In simple words'), h('p', null, 'Three small habits turn an OK answer into a great one. Interviewers listen for them.')),
        en.section('🏅 The three habits', null, h('div', { class: 'grid', style: { gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' } },
          h('div', { class: 'card habit' }, h('div', { class: 'why-e' }, '🙋'), h('h3', null, '1. Say “I”, not only “we”'), h('div', { class: 'iwe', style: { height: '18px' } }, h('i', { style: { width: '70%' } })), h('div', { class: 'small muted' }, 'Aim for mostly “I” in the Action part.'), en.line('✗ We fixed it. → ✓ I traced the problem and fixed the config.')),
          h('div', { class: 'card habit' }, h('div', { class: 'why-e' }, '📊'), h('h3', null, '2. Give numbers'), h('div', { class: 'hbars' }, h('div', { class: 'hbar' }, h('span', { class: 'hb-l' }, 'Before'), h('span', { class: 'hb-track' }, h('i', { style: { width: '100%', background: 'var(--muted)' } })), h('b', null, '25 min')), h('div', { class: 'hbar' }, h('span', { class: 'hb-l' }, 'After'), h('span', { class: 'hb-track' }, h('i', { style: { width: '40%', background: 'var(--good)' } })), h('b', null, '10 min'))), en.line('✗ Builds got faster. → ✓ Builds went from 25 to 10 minutes.')),
          h('div', { class: 'card habit' }, h('div', { class: 'why-e' }, '🌱'), h('h3', null, '3. End with a lesson'), h('div', { class: 'why-flow', style: { justifyContent: 'flex-start' } }, h('span', { class: 'fchip' }, 'Result'), h('span', { class: 'why-arrow' }, '➜'), h('span', { class: 'fchip on' }, 'What I do now')), en.line('Since then, I always check access on day one.')))),
        en.section('✅ Check yourself', null, quiz(4)));
    } else if (step === 5) {
      const out = h('div');
      wrap.append(h('div', { class: 'card plain-eng section' }, h('div', { class: 'r-label' }, '🗣️ In simple words'),
        h('p', null, 'Think of ONE time something went wrong at work, or something you’re proud of. Fill in the blanks below — you only need a few words in each box. The sentence starters build the answer for you.')),
        en.section('✍️ Build it', null, h('div', { class: 'card' }, (() => {
          const box = h('div');
          let latest = null;
          en.behGuided(box, { initial: st.learnDraft || {}, onChange: (g, c) => { const s2 = beh.get(); s2.learnDraft = g; beh.set(s2); latest = c; out.innerHTML = ''; const r = en.behAnalyze(c); out.append(h('div', { class: 'small muted', style: { marginTop: '6px' } }, `≈ ${Math.round(r.secs)} seconds to say · ${r.resNum ? '✅ result has a number' : '📈 add a number to the result'}`)); } });
          box.append(out, h('div', { class: 'w-row', style: { marginTop: '10px' } },
            h('button', { class: 'btn', type: 'button', onclick: () => latest && en.say([latest.s, latest.t, latest.a, latest.r].join(' ')) }, '🔊 Listen to my story'),
            h('button', { class: 'btn primary', type: 'button', onclick: () => {
              if (!latest || !latest.a) { en.toast('Fill in at least one action first'); return; }
              const s2 = beh.get(); s2.stories.push({ id: 'st' + Date.now(), title: (s2.learnDraft.proj || 'My first story').slice(0, 50), s: latest.s, t: latest.t, a: latest.a, r: latest.r, cats: [] }); beh.set(s2);
              en.toast('📚 Saved to your story bank'); en.xp.add(10);
            } }, '📚 Save to my story bank')));
          return box;
        })())));
    } else if (step === 6) {
      const story = 'Black Friday: shop slowed down, I led the fix';
      const qs = [['Tell me about a stressful situation.', 'pressure'], ['…a difficult technical problem.', 'problem'], ['…a time you took ownership.', 'lead'], ['…a time you communicated under pressure.', 'customer'], ['…a time you worked under a deadline.', 'pressure'], ['…a decision with little information.', 'problem']];
      const Wd = 640, Hd = 300, cx = 320, cy = 150;
      const svg = s('svg', { viewBox: `0 0 ${Wd} ${Hd}`, class: 'web-svg' });
      qs.forEach(([t], i) => {
        const ang = -Math.PI / 2 + (i * 2 * Math.PI) / qs.length;
        const x = cx + Math.cos(ang) * 230, y = cy + Math.sin(ang) * 115;
        svg.append(s('line', { x1: cx, y1: cy, x2: x, y2: y, class: 'web-line' }), s('rect', { x: x - 105, y: y - 16, width: 210, height: 32, rx: 10, class: 'web-q' }), s('text', { x, y: y + 4, class: 'web-qt' }, t));
      });
      svg.append(s('circle', { cx, cy, r: 62, class: 'web-c' }), s('text', { x: cx, y: cy - 8, class: 'web-ct', style: 'font-size:22px' }, '📖'), s('text', { x: cx, y: cy + 14, class: 'web-ct' }, 'ONE story'));
      const bx = h('div');
      wrap.append(h('div', { class: 'card plain-eng section' }, h('div', { class: 'r-label' }, '🗣️ In simple words'),
        h('p', null, 'You don’t need 30 stories for 30 questions. A good story shows several skills, so you can reuse it — just change which part you focus on. Prepare 5–6 strong stories and you’re ready for almost anything.')),
        en.section('🕸️ One story → many questions', null, h('div', { class: 'card' }, svg, h('p', { class: 'small muted', style: { margin: '6px 0 0' } }, 'Story: “', story, '”. For a “stress” question, focus on staying calm. For an “ownership” question, focus on leading the call.'))),
        en.section('🧩 Exercise: which questions could this story answer?', null, bx));
      en.W.sort(bx, { title: 'Story: “I found that our cloud bill was growing, wrote a script to switch off unused servers, and saved $4,000 a month.”', bins: ['✅ Good fit', '❌ Not a good fit'], items: [['Tell me about a time you took initiative.', 0], ['Tell me about a time you saved money or time.', 0], ['Describe a time you improved a process.', 0], ['Tell me about a time you went beyond your job.', 0], ['Tell me about a conflict with a colleague.', 1], ['Tell me about a time you received critical feedback.', 1], ['Describe a time you helped a struggling teammate.', 1]] });
      wrap.append(h('div', { class: 'w-row', style: { marginTop: '12px' } }, h('a', { class: 'btn primary', href: '#/behave/stories' }, '📚 Open my story bank & coverage map')));
    } else {
      const plan = [['Day 1', 'Steps 1–4 of this path'], ['Day 2', 'Write “Tell me about yourself” and say it 3 times'], ['Day 3', 'Write 2 stories with the builder (step 5)'], ['Day 4', 'Write 2 more stories; fill the coverage map'], ['Day 5', 'Question drill: 15 cards'], ['Day 6', 'Mock interview (5 questions)'], ['Day 7', 'Fix weak answers; practise follow-ups; one more mock']];
      wrap.append(h('div', { class: 'card plain-eng section' }, h('div', { class: 'r-label' }, '🗣️ In simple words'), h('p', null, 'Knowing STAR is not enough — you need to SAY your stories many times until they feel natural. Use the drill for memory and the mock interview for real pressure.')),
        en.section('🎯 Your practice tools', null, h('div', { class: 'game-grid' },
          h('a', { class: 'game-card', href: '#/behave/drill' }, h('div', { class: 'g-e' }, '🃏'), h('h3', null, 'Question drill'), h('p', null, 'Flashcards: see a question, recall your keywords, rate yourself.')),
          h('a', { class: 'game-card', href: '#/behave/mock' }, h('div', { class: 'g-e' }, '🎙️'), h('h3', null, 'Mock interview'), h('p', null, 'Timed questions read aloud, with a coach.')),
          h('a', { class: 'game-card', href: '#/behave/q/b-yourself' }, h('div', { class: 'g-e' }, '🎤'), h('h3', null, 'Tell me about yourself'), h('p', null, 'The question you’ll definitely get. Perfect it first.')))),
        en.section('🗓️ Your 7-day plan (tick as you go)', null, h('div', { class: 'card plan-list' }, plan.map(([d, t], i) => {
          const cb = h('input', { type: 'checkbox', checked: !!(st.plan || {})[i] });
          cb.addEventListener('change', () => { const s2 = beh.get(); s2.plan = s2.plan || {}; s2.plan[i] = cb.checked; beh.set(s2); });
          return h('label', { class: 'w-row', style: { flexWrap: 'nowrap' } }, cb, h('b', { style: { minWidth: '56px' } }, d), t);
        }))));
    }

    const done = h('button', { class: 'btn big done-btn', type: 'button' });
    const paintDone = () => { const d = !!beh.get().learn[step]; done.classList.toggle('is-done', d); done.textContent = d ? '✓ Step done' : 'Mark step as done ✓ (+10 XP)'; };
    done.addEventListener('click', () => { const s2 = beh.get(); if (s2.learn[step]) delete s2.learn[step]; else { s2.learn[step] = Date.now(); en.xp.add(10); } beh.set(s2); paintDone(); });
    paintDone();
    wrap.append(h('div', { class: 'card section got-it' }, done),
      h('div', { class: 'lesson-nav' },
        step > 1 ? h('a', { class: 'road-card', href: '#/behave/learn/' + (step - 1) }, h('div', { class: 'muted small' }, '← Previous'), h('b', null, STEPS[step - 2][1])) : h('span'),
        step < 7 ? h('a', { class: 'road-card next', href: '#/behave/learn/' + (step + 1) }, h('div', { class: 'muted small' }, 'Next step →'), h('b', null, STEPS[step][1])) : h('a', { class: 'road-card next', href: '#/behave' }, h('div', { class: 'muted small' }, 'Finished →'), h('b', null, 'All questions'))));
  };

  // ================= Question drill (flashcards for questions) =================
  const drillStore = { get: () => SD.store.get('en-beh-srs', {}), set: (v) => SD.store.set('en-beh-srs', v) };
  const drillPage = (app) => {
    const all = (en.data.behave || []);
    const srs = drillStore.get(), today = en.today();
    const due = all.filter((q) => !srs[q.id] || srs[q.id].due <= today);
    const queue = en.shuffle(due).slice(0, 12);
    const mastered = all.filter((q) => srs[q.id] && srs[q.id].b >= 3).length;
    app.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/behave' }, '← Behavioural interviews')),
      h('section', { class: 'hero' }, h('h1', null, '🃏 Question ', h('em', null, 'drill')),
        h('p', { class: 'lead' }, 'See a question. Think: which story? What are the four keywords? Say it in 30 seconds. Then flip and compare. Questions you find hard come back sooner.'),
        h('div', { class: 'small muted' }, `${due.length} due today · ${mastered} / ${all.length} mastered`)));
    const box = h('div', { class: 'fc-stage' });
    app.append(box);
    let i = 0;
    const next = () => {
      box.innerHTML = '';
      if (i >= queue.length) {
        box.append(h('div', { class: 'card quiz-done' }, h('div', { class: 'quiz-score' }, '🎉'), h('h2', null, queue.length ? 'Drill complete!' : 'Nothing due — great work!'), h('p', null, 'Come back tomorrow. Meanwhile, try a mock interview.'),
          h('div', { class: 'w-row', style: { justifyContent: 'center' } }, h('a', { class: 'btn primary', href: '#/behave/mock' }, '🎙️ Mock interview'), h('a', { class: 'btn', href: '#/behave' }, 'All questions'))));
        return;
      }
      const q = queue[i];
      const [ce, cn] = en.BEH_CATS[q.cat];
      const grades = h('div', { class: 'fc-grades', style: { visibility: 'hidden', gridTemplateColumns: 'repeat(3, 1fr)' } }, [['😬 Not yet', 0, 'g-again'], ['🙂 Almost', 1, 'g-hard'], ['😎 Got it', 2, 'g-good']].map(([l, g, cls]) => h('button', { class: 'btn ' + cls, type: 'button', onclick: () => {
        const sr = drillStore.get(); const c = sr[q.id] || { b: 0 };
        c.b = g === 0 ? 0 : Math.min(5, c.b + (g === 2 ? 1 : 0));
        c.due = today + (g === 0 ? 0 : [1, 2, 4, 8, 16, 32][c.b]);
        sr[q.id] = c; drillStore.set(sr);
        if (g === 0) queue.push(q);
        en.xp.add(g ? 3 : 1); i++; next();
      } }, l)));
      const back = h('div', { class: 'fc-face back' }, h('div', { class: 'fc-hint' }, 'Your keywords should be like:'),
        h('div', { class: 'mem-card', style: { justifyContent: 'center' } }, (q.key || []).map((k, j) => h('div', { class: 'mem-key', style: { '--pc': STARC[j % 4] } }, h('b', null, k)))),
        q.short ? h('p', { class: 'small', style: { textAlign: 'left' } }, q.short) : null,
        h('a', { href: '#/behave/q/' + q.id, class: 'small', onclick: (e) => e.stopPropagation() }, 'Open the full answer →'));
      const fc = h('div', { class: 'fc' }, h('div', { class: 'fc-inner', style: { minHeight: '340px' } },
        h('div', { class: 'fc-face' }, h('div', { class: 'fc-hint' }, ce, ' ', cn), h('span', { class: 'beh-avatar' }, '🧑‍💼'), h('div', { class: 'fc-m', style: { fontSize: '1.3rem' } }, '“', q.q, '”'), en.spk(q.q),
          h('div', { class: 'fc-hint' }, 'Think → say it out loud → tap to flip')),
        back));
      fc.addEventListener('click', () => { if (!fc.classList.contains('flipped')) { fc.classList.add('flipped'); grades.style.visibility = 'visible'; } });
      box.append(h('div', { class: 'small muted', style: { textAlign: 'center', marginBottom: '6px' } }, `${i + 1} / ${queue.length}`), fc, grades);
    };
    next();
  };

  en.behPages = { learn: learnPage, drill: drillPage };
})(window.SD);
