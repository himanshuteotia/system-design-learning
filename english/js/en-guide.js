// "How to learn English" — a blog-style guide in 10 chapters for someone who feels bad at English
// and struggles to explain things. Route: #/guide (index) and #/guide/N (one chapter).
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const COLS = ['var(--c-basics)', 'var(--c-comm)', 'var(--c-scale)', 'var(--c-speed)'];
  const gd = {
    get() { return Object.assign({ done: {}, me: {}, plan: {} }, SD.store.get('en-guide', {})); },
    set(v) { SD.store.set('en-guide', v); },
  };
  en.guideDone = () => Object.keys(gd.get().done).length;

  const CH = [
    ['🪞', 'Why you feel stuck — and why it is not your fault', 'The three real problems behind “I’m bad at English”, and the fix for each.'],
    ['🧭', 'The plan: 20 minutes a day, in the right places', 'Where your time should go, and the weekly routine that actually works.'],
    ['🗣️', 'How to explain anything (the 3-sentence rule)', 'The skill you said you’re missing. Frameworks, examples and a builder you can use today.'],
    ['🔊', 'Speak every single day — even alone', 'Shadowing, talking to yourself, the 1-minute talk. Fluency is a muscle.'],
    ['📚', 'Words: learn chunks, not single words', 'Why your words don’t come out, 5 chunks a day, and how memory really works.'],
    ['📐', 'Grammar: just enough, not everything', 'The 20% of grammar that gives 80% of clear English. Skip the rest for now.'],
    ['👂', 'Listen and read like a learner, not a student', 'Ten minutes of input a day, and the listen → repeat → read loop.'],
    ['✉️', 'Write at work without fear', 'The 3-line update, five email openers, and a checker for your drafts.'],
    ['🧠', 'Mistakes, fear and rescue phrases', 'What to say when you get stuck, and why nobody is judging you as hard as you are.'],
    ['📅', 'Your 30-day plan', 'Week by week, with boxes you can tick. Start today, not Monday.'],
  ];

  const plain = (...ps) => {
    const card = h('div', { class: 'card plain-eng section' }, h('div', { class: 'r-label read-head' }, h('span', null, '🗣️ In simple words')), ps.map((p) => h('p', { html: p })));
    if (en.readBtn && en.canSpeak) card.querySelector('.read-head').append(en.readBtn(card)); // 🔊 read it to me
    return card;
  };
  const good = (title, ...kids) => h('div', { class: 'card tips' }, h('h3', null, title), kids);
  const bad = (title, ...kids) => h('div', { class: 'card catch' }, h('h3', null, title), kids);
  const flow = (steps) => h('div', { class: 'why-flow' }, steps.map(([e, t], i) => [h('div', { class: 'why-step' }, h('div', { class: 'why-e' }, e), h('b', null, t)), i < steps.length - 1 ? h('div', { class: 'why-arrow' }, '➜') : null]));
  const strip = (panels) => h('div', { class: 'strip' }, panels.map(([e, t, d], i) => [h('div', { class: 'panel', style: { '--pc': COLS[i % 4] } }, h('div', { class: 'panel-top' }, h('span', { class: 'panel-e' }, e), h('b', null, t)), h('p', { html: d })), i < panels.length - 1 ? h('div', { class: 'strip-arrow' }, '➜') : null]));
  const checklist = (key, items) => {
    // ticks persist under en-guide.plan[key]
    const st = gd.get();
    return h('div', { class: 'g-checks' }, items.map((t, i) => {
      const id = key + i;
      const cb = h('input', { type: 'checkbox', checked: !!st.plan[id] });
      cb.addEventListener('change', () => { const s2 = gd.get(); if (cb.checked) { s2.plan[id] = 1; en.xp.add(1); } else delete s2.plan[id]; gd.set(s2); });
      return h('label', { class: 'g-check' }, cb, h('span', { html: t }));
    }));
  };
  const rescue = (list) => h('div', { class: 'phrase-grid' }, list.map(([t, use]) => h('div', { class: 'phrase' }, en.spk(t, { slow: true }), h('div', null, h('div', { class: 'p-t' }, h('span', { html: t })), h('div', { class: 'p-u', html: use })))));
  const sayList = (list) => h('div', { class: 'grid', style: { gap: '10px' } }, list.map((t) => en.speakCheck(t, (p) => { en.mark('speak'); if (p >= 70) en.xp.add(2); })));
  const widget = (id, opts, tryText) => { const box = h('div'); if (tryText) box.append(h('div', { class: 'sim-try', html: '<b>Try: </b>' + tryText })); en.widget(box, id, opts); return box; };

  // ================= Explain-it builder (chapter 3) =================
  const KINDS = {
    what: { name: 'What something is', rows: [
      ['A', 'thing', 'is a', 'kind of thing — e.g. tool / service / process'],
      ['that', 'job', '', 'what it does — e.g. stores user sessions'],
      ['We use it because', 'why', '', 'the benefit — e.g. it makes logins fast'],
      ['For example,', 'ex', '', 'one concrete example'],
    ] },
    problem: { name: 'A problem at work', rows: [
      ['The problem is that', 'what', '', 'what is happening — e.g. the API is slow after 6 pm'],
      ['It matters because', 'impact', '', 'who or what it hurts — e.g. customers wait 10 seconds'],
      ['I think the cause is', 'cause', '', 'your best guess — e.g. the database is overloaded'],
      ['So far I have', 'done', '', 'what you did — e.g. checked the logs and added an index'],
      ['Next, I will', 'next', '', 'your next step — e.g. test it on staging tomorrow'],
    ] },
    process: { name: 'How to do something', rows: [
      ['To', 'goal', ', there are three steps.', 'the goal — e.g. deploy the app'],
      ['First,', 's1', '', 'step one'],
      ['Then,', 's2', '', 'step two'],
      ['Finally,', 's3', '', 'step three'],
      ['The important thing is', 'key', '', 'the one thing people get wrong'],
    ] },
    decision: { name: 'A decision you made', rows: [
      ['We needed to', 'need', '', 'the goal — e.g. choose a database'],
      ['We chose', 'choice', 'because', 'what you picked'],
      ['', 'why', '', 'the reason — e.g. it is simple and the team knows it'],
      ['The other option was', 'alt', ', but', 'the alternative'],
      ['', 'altwhy', '', 'why not — e.g. it costs three times more'],
    ] },
  };
  const compose = (kind, v) => {
    const g = (k) => (v[k] || '').trim().replace(/[.]+$/, '');
    const K = KINDS[kind];
    if (kind === 'what') return [g('thing') && g('job') ? `${cap(g('thing'))} is a ${g('job')}.` : '', g('why') ? `We use it because ${g('why')}.` : '', g('ex') ? `For example, ${g('ex')}.` : ''].filter(Boolean).join(' ');
    if (kind === 'decision') return [g('need') ? `We needed to ${g('need')}.` : '', g('choice') ? `We chose ${g('choice')}${g('why') ? ' because ' + g('why') : ''}.` : '', g('alt') ? `The other option was ${g('alt')}${g('altwhy') ? ', but ' + g('altwhy') : ''}.` : ''].filter(Boolean).join(' ');
    if (kind === 'process') return [g('goal') ? `To ${g('goal')}, there are three steps.` : '', g('s1') ? `First, ${g('s1')}.` : '', g('s2') ? `Then, ${g('s2')}.` : '', g('s3') ? `Finally, ${g('s3')}.` : '', g('key') ? `The important thing is ${g('key')}.` : ''].filter(Boolean).join(' ');
    return K.rows.map(([st, key]) => (g(key) ? `${st} ${g(key)}.` : '')).filter(Boolean).join(' ');
  };
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const explainBuilder = (root) => {
    let kind = 'problem';
    const v = {};
    const sel = h('div', { class: 'tabs' }, Object.keys(KINDS).map((k) => h('button', { class: 'tab' + (k === kind ? ' on' : ''), type: 'button', onclick: () => { kind = k; Object.keys(v).forEach((x) => delete v[x]); paint(); } }, KINDS[k].name)));
    const form = h('div', { class: 'gb' });
    const preview = h('div', { class: 'email-preview', style: { fontFamily: 'inherit', fontSize: '1.05rem' } });
    const practise = h('div');
    const paintPreview = () => {
      const text = compose(kind, v);
      preview.textContent = text || '';
      if (!text) preview.append(h('span', { class: 'muted' }, 'Your explanation appears here as you fill in the blanks.'));
      practise.innerHTML = '';
      if (text) practise.append(h('div', { class: 'w-row' }, h('button', { class: 'btn', type: 'button', onclick: () => en.say(text) }, '🔊 Hear it'),
        h('button', { class: 'btn primary', type: 'button', onclick: () => { practise.innerHTML = ''; practise.append(en.speakCheck(text, (p) => { en.mark('speak'); if (p >= 70) en.xp.add(3); })); } }, '🎙️ Now say it yourself'),
        h('span', { class: 'small muted' }, `${text.split(/\s+/).length} words · ${text.split(/[.!?]\s/).length} sentences`)));
    };
    const paint = () => {
      sel.querySelectorAll('.tab').forEach((t, i) => t.classList.toggle('on', Object.keys(KINDS)[i] === kind));
      form.innerHTML = '';
      KINDS[kind].rows.forEach(([st, key, end, ph]) => {
        const inp = h('input', { class: 'text-in gi', type: 'text', value: v[key] || '', placeholder: ph });
        inp.addEventListener('input', () => { v[key] = inp.value; paintPreview(); });
        form.append(h('label', { class: 'gb-row' }, h('span', { class: 'gb-starter' }, st || '…'), inp, h('span', { class: 'muted' }, end)));
      });
      paintPreview();
    };
    root.append(h('div', { class: 'card' }, h('div', { class: 'w-title' }, 'What do you want to explain?'), sel, form,
      h('div', { class: 'mini-title', style: { marginTop: '10px' } }, '👀 Your explanation'), preview, practise,
      h('p', { class: 'small muted', style: { margin: '8px 0 0' } }, '💡 Notice: every sentence is short, and every sentence starts with a connector you already know. That is the whole trick.')));
    paint();
  };

  // ================= 1-minute talk (chapter 4) =================
  const TOPICS = ['What you did yesterday at work', 'A tool you use every day, and why', 'A problem you fixed recently', 'Your morning routine', 'A colleague you like working with', 'Something you want to learn this year', 'Your favourite food, and how it is made', 'What your team is building right now', 'A mistake you made and what you learned', 'Why you want better English'];
  const oneMinute = (root) => {
    const topic = h('b', { style: { fontSize: '1.15rem' } }, TOPICS[en.today() % TOPICS.length]);
    const bar = h('div', { class: 'timer-bar' }, h('i', { style: { width: '100%' } }));
    const clock = h('span', { class: 'mock-clock' }, '1:00');
    let tid = null;
    const start = h('button', { class: 'btn primary', type: 'button' }, '▶ Start the 60 seconds');
    start.addEventListener('click', () => {
      clearInterval(tid);
      const t0 = Date.now();
      start.textContent = '🎙️ Talk! Don’t stop.';
      tid = SD.every(() => {
        const left = 60 - (Date.now() - t0) / 1000;
        clock.textContent = `0:${String(Math.max(0, Math.floor(left))).padStart(2, '0')}`;
        bar.firstChild.style.width = Math.max(0, left / 60 * 100) + '%';
        if (left <= 0) { clearInterval(tid); start.textContent = '✅ Done! Again?'; en.xp.add(5); en.mark('speak'); en.toast('🎉 One minute of English. +5 XP'); }
      }, 200);
    });
    root.append(h('div', { class: 'card' },
      h('div', { class: 'w-row', style: { marginBottom: '8px' } }, h('span', { class: 'muted' }, 'Today’s topic:'), topic, h('button', { class: 'btn', type: 'button', onclick: () => { topic.textContent = TOPICS[Math.floor(Math.random() * TOPICS.length)]; } }, '🎲 Another')),
      h('div', { class: 'w-note', style: { marginBottom: '10px' } }, h('b', null, 'Use this skeleton: '), '“I’d like to talk about … There are three things. First, … Second, … Finally, … That’s why …”'),
      h('div', { class: 'w-row' }, start, clock), bar,
      h('p', { class: 'small muted', style: { margin: '8px 0 0' } }, 'Rules: no stopping, no translating, mistakes are allowed. If you get stuck, say “What I mean is…” and keep going.')));
  };

  // ================= Self-check (chapter 1) =================
  const ME = [
    ['translate', '🔁 I think in my language first, then translate to English.', 'Translation is slow and makes strange sentences. Fix: learn <b>chunks</b> (“I’m not sure about…”) not single words, and copy whole sentences out loud (chapters 4 and 5). Chunks come out without translating. Start with <a href="#/fromhindi">🇮🇳 From Hindi to English</a> and <a href="#/sayit">Say it in English</a>.'],
    ['words', '🧱 I know many words, but they don’t come out when I speak.', 'You have <b>passive</b> vocabulary, not <b>active</b>. Only speaking makes words active. Fix: say every new word in a sentence of your own, out loud (chapter 4), and <a href="#/speak1">🎙️ speak for 1 minute</a> a day.'],
    ['explain', '🗣️ I can’t explain things — I know the idea but my sentences don’t work.', 'This is a <b>structure</b> problem, not an English problem. Fix: the 3-sentence rule and the explain-it builder (chapter 3). Short sentences, one idea each. Practise daily with <a href="#/explain">🗣️ Explain in 3 sentences</a>.'],
    ['fear', '😰 I’m afraid of mistakes, so I say less than I know.', 'Fear makes you quiet, and quiet people don’t improve. Fix: rescue phrases and the “nobody is counting your mistakes” chapter (chapter 9). <a href="#/speak1">🎙️ Speak for 1 minute</a> trains you to keep going.'],
    ['grammar', '📐 I studied grammar for years and I still feel bad.', 'Grammar study ≠ English use. Fix: just-enough grammar (chapter 6) and 10× more speaking and listening.'],
    ['listen', '👂 Native speakers talk too fast for me.', 'You have not heard enough <b>connected speech</b>. Fix: 10 minutes of listening a day, with shadowing (chapters 4 and 7) — try <a href="#/hear">🎧 Listen &amp; understand</a> and its 🗣️ Shadow it.'],
  ];
  const selfCheck = (root) => {
    const st = gd.get();
    const out = h('div', { class: 'grid', style: { gap: '10px', marginTop: '12px' } });
    const paint = () => {
      const me = gd.get().me;
      out.innerHTML = '';
      const hits = ME.filter(([k]) => me[k]);
      if (!hits.length) { out.append(h('p', { class: 'small muted' }, 'Tick the lines that are true for you — you will get a personal note for each.')); return; }
      hits.forEach(([, t, fix]) => out.append(h('div', { class: 'card tips' }, h('b', null, t.replace(/^\S+\s/, '')), h('p', { html: fix, style: { margin: '4px 0 0' } }))));
      out.append(h('p', { class: 'small muted' }, `${hits.length} of 6 ticked. That is completely normal — most people who learned English at school have 4 or 5.`));
    };
    root.append(h('div', { class: 'card' }, h('div', { class: 'w-title' }, 'Which of these is you? (tick all that are true)'),
      h('div', { class: 'g-checks' }, ME.map(([k, t]) => { const cb = h('input', { type: 'checkbox', checked: !!st.me[k] }); cb.addEventListener('change', () => { const s2 = gd.get(); s2.me[k] = cb.checked; gd.set(s2); paint(); }); return h('label', { class: 'g-check' }, cb, h('span', null, t)); })), out));
    paint();
  };

  // ================= Chapters =================
  const chapter = (wrap, n) => {
    const S = (title, ...kids) => wrap.append(en.section(title, null, ...kids));
    if (n === 1) {
      wrap.append(plain('You said: “I am very bad in English, and on top of that I cannot explain things.” Here is the truth: you are not bad at English. You have <b>three specific problems</b>, and every one of them has a known fix.',
        'Most people who feel like you learned English from books and exams. You can <i>read</i> it. But speaking is a different skill — like knowing the rules of swimming and never going into the water.'));
      S('🔍 The three real problems', strip([
        ['🔁', 'You translate', 'You build the sentence in your language, then convert it. Slow, tiring, and the result sounds strange.'],
        ['🧱', 'Words don’t come out', 'You know 2,000 words but only 300 are <i>active</i>. Knowing a word and using a word are different skills.'],
        ['🧩', 'No structure', 'When you explain, you start in the middle, add details, and lose the listener. This is not an English problem — it happens in every language.'],
      ]));
      S('🪞 Honest self-check', (() => { const b = h('div'); selfCheck(b); return b; })());
      S('📊 What beginners think matters vs what actually matters', h('div', { class: 'grid grid-2' },
        bad('❌ What most people do', h('ul', { class: 'plain-list' }, h('li', null, 'Study grammar rules for hours'), h('li', null, 'Memorise long word lists'), h('li', null, 'Wait until they are “ready” to speak'), h('li', null, 'Watch videos without repeating anything'))),
        good('✅ What actually moves you', h('ul', { class: 'plain-list' }, h('li', null, 'Speak out loud every day, even to the wall'), h('li', null, 'Learn chunks and use each one immediately'), h('li', null, 'Explain things in 3 short sentences'), h('li', null, 'Listen to the same thing 3 times, then copy it')))));
      S('🧠 One thing to remember', h('div', { class: 'card remember' }, h('div', { class: 'r-label' }, '🧠 Remember this'), h('div', { class: 'r-text' }, 'You don’t need more English. You need to <b>use</b> the English you already have — out loud, every day, in short sentences.')));
    } else if (n === 2) {
      wrap.append(plain('You don’t have hours. Good — long study sessions don’t work anyway. <b>20 minutes a day, every day</b>, beats 3 hours on Sunday. The brain learns language by repetition over time, not by effort in one day.',
        'Here is where those 20 minutes should go. Speaking gets the biggest slice, because it is the skill you have practised least.'));
      S('📊 Where your 20 minutes go', h('div', { class: 'card chart-card' }, en.chart.bars({ data: [['Speak', 7, 'var(--c-speed)'], ['Listen', 5, 'var(--c-comm)'], ['Words', 4, 'var(--c-scale)'], ['Grammar', 2, 'var(--c-basics)'], ['Write', 2, 'var(--accent)']], h: 200, fmt: (v) => v + ' min' }),
        h('p', { class: 'small muted', style: { margin: '6px 0 0' } }, 'Grammar is only 2 minutes on purpose. You have done enough grammar. Speaking and listening are where you are behind.')));
      S('🔁 The daily loop on this site', h('div', { class: 'plan-list' }, [
        ['🃏', 'Review due memory cards', '5 min · opens the words you are forgetting, just in time', '#/review'],
        ['🔊', 'Shadow 3 sentences out loud', '5 min · pronunciation lab, or the “Say it” box in any lesson', '#/sounds/shadow'],
        ['📖', 'Half a lesson', '7 min · Office English first — it is the English you need at work', '#/path/office'],
        ['🗣️', 'One 1-minute talk', '3 min · Speak for 1 minute: talk, then see speed, fillers and grammar', '#/speak1'],
      ].map(([e, t, sub, href]) => h('a', { class: 'plan-item', href }, h('span', { class: 'pi-e' }, e), h('div', null, h('div', { class: 'pi-t' }, t), h('div', { class: 'pi-s' }, sub)), h('span', { class: 'muted' }, '›')))));
      S('📅 A week that works', h('div', { class: 'card', style: { padding: '12px' } }, h('div', { class: 'cmp-wrap' }, h('table', { class: 'cmp-table' },
        h('tr', null, ['Day', 'Focus', 'What exactly'].map((c) => h('th', null, c))),
        [['Mon', 'Speak', '<a href="#/speak1">🎙️ Speak for 1 minute</a> — one work topic, then the same topic again'], ['Tue', 'Write', '<a href="#/reply">💬 Reply practice</a> — answer one message, compare with the model'], ['Wed', 'Hindi → English', '<a href="#/fromhindi">🇮🇳 From Hindi</a> — one tab: quiz, then 🎙️ Speak it'], ['Thu', 'Listen', '<a href="#/hear">🎧 Listen &amp; understand</a> — one voice message + 🗣️ shadow it'], ['Fri', 'Work', '<a href="#/standup">🗓️ Stand-up builder</a> + <a href="#/mywork">✍️ My work English</a> on a real message'], ['Sat', 'Sounds', '<a href="#/hindisounds">🔊 Sounds for Hindi speakers</a> — ear training + 💻 tech words'], ['Sun', 'Rest', 'Only <a href="#/review">🃏 flashcards</a> and <a href="#/mistakes">📓 My mistakes</a>. Streaks matter more than big days.']].map((r) => h('tr', null, r.map((c, j) => h('td', { html: j === 0 ? '<b>' + c + '</b>' : c }))))))));
      S('🎯 Set your goal now', h('div', { class: 'card' }, h('p', { html: 'Open ⚙️ settings (top right) and set your daily goal to <b>50 XP</b>. That is about 20 minutes. The streak counter on the Today page is your real teacher: do not break it.' }), h('a', { class: 'btn primary', href: '#/' }, '🏠 Go to Today')));
    } else if (n === 3) {
      wrap.append(plain('This is the chapter you asked for. “I cannot explain things” almost never means “I don’t have the words.” It means the <b>order</b> is wrong: you start with details, the listener doesn’t know what you are talking about yet, and you both get lost.',
        'The fix is a shape. Every good explanation, in every language, has the same shape: <b>What → Why → Example.</b> Three sentences. Say the name of the thing first.'));
      S('⭐ The 3-sentence rule', flow([['1️⃣', 'WHAT it is (one sentence)'], ['2️⃣', 'WHY it matters'], ['3️⃣', 'ONE example']]));
      S('🆚 Same idea, two ways', h('div', { class: 'grid grid-2' },
        bad('❌ Starting in the middle', en.line('“So yesterday, the thing with the cache, I was looking, and the TTL, you know, and then the users, they were seeing old prices, so I…”'), h('p', { class: 'small muted' }, 'The listener still doesn’t know what the topic is. Details before the point.')),
        good('✅ What → Why → Example', en.line('“We had a caching bug. It matters because customers saw old prices for an hour. For example, a €20 item showed as €15 until I cleared the cache.”'), h('p', { class: 'small muted' }, 'Three short sentences. Anyone can follow it — even your manager in a hurry.'))));
      S('🧰 Four shapes for four situations', strip([
        ['❓', 'What something is', 'X is a … It does … We use it because … For example …'],
        ['🔥', 'A problem', 'The problem is … It matters because … The cause is … So far I … Next I …'],
        ['🪜', 'How to do it', 'To do X, three steps. First … Then … Finally … The important thing is …'],
        ['⚖️', 'A decision', 'We needed … We chose X because … The other option was Y, but …'],
      ]));
      S('🎮 Explain-it builder', h('div', { class: 'sim-try', html: '<b>Try: </b>Pick a shape, fill the blanks with something real from your work, then hear it and say it. Do this once a day with a different topic and in two weeks explaining will feel easy.' }), (() => { const b = h('div'); explainBuilder(b); return b; })());
      S('🪄 Five habits of people who explain well', h('div', { class: 'rule-list' }, [
        ['Say the topic first.', 'Start with “It’s about…” or “The problem is…”. Now the listener has a box to put your details in.'],
        ['One idea per sentence.', 'If you say “and” more than once, stop. Full stop. New sentence.'],
        ['Simple words win.', '“Use” beats “utilise”. “Fix” beats “remediate”. Clear is better than impressive.'],
        ['Numbers and examples, not adjectives.', '“Very slow” means nothing. “10 seconds instead of 1” means everything.'],
        ['Check, then stop.', 'End with “Does that make sense?” Then be quiet. Silence is fine.'],
      ].map(([t, d], i) => h('div', { class: 'card rule' }, h('div', { class: 'r-n' }, i + 1), h('div', null, h('div', { class: 'r-t' }, h('b', null, t)), h('p', { class: 'small', style: { margin: '4px 0 0' } }, d))))));
      S('🔄 Long and confusing → short and clear', widget('flip', { cards: [
        ['“Basically what happened was that there was this issue where the thing wasn’t working properly…”', '“The login page was broken.”<br><span class="small">Say the fact. Skip the warm-up.</span>'],
        ['“I was thinking that maybe we could possibly consider trying to…”', '“I suggest we…”<br><span class="small">One verb. Confident.</span>'],
        ['“The reason is because of the fact that…”', '“Because…”<br><span class="small">Four words became one.</span>'],
        ['“It’s kind of like a sort of a type of…”', '“It’s a…”<br><span class="small">Name it. If you are unsure, say “I think it’s a…”.</span>'],
        ['“So, um, the server, the thing is, yeah…”', '“The server is down. I’m checking why.”<br><span class="small">Fact + what you are doing.</span>'],
      ] }, 'Read the long version. Say the short version out loud. Then flip.'));
      S('🎙️ Say these until they feel natural', sayList(['The problem is that the build takes twenty minutes.', 'It matters because the whole team waits for it.', 'For example, yesterday I waited four times.', 'In short, we need a faster build.', 'Does that make sense?']));
      S('🔗 Practise explaining with real questions', h('div', { class: 'grid grid-2' },
        h('a', { class: 'card feature-card', href: '#/explain', style: { '--c-speed': '#15a34a' } }, h('div', { class: 'f-e' }, '🗣️'), h('div', null, h('h3', null, 'Explain it in 3 sentences — daily'), h('p', null, 'One real work question a day with the 3 starters. Speak or type, get feedback on structure and connectors, then compare with a model answer.'))),
        h('a', { class: 'card feature-card', href: '#/behave', style: { '--c-speed': '#0ea5e9' } }, h('div', { class: 'f-e' }, '🎤'), h('div', null, h('h3', null, 'Interview prep'), h('p', null, 'STAR is just “What → Why → Example” for stories about yourself.')), h('span', { class: 'btn' }, 'Open →')),
        h('a', { class: 'card feature-card', href: '#/path/office' }, h('div', { class: 'f-e' }, '🏢'), h('div', null, h('h3', null, 'Office English'), h('p', null, 'Connectors (“however”, “so that”, “in short”) are the glue of every explanation.')), h('span', { class: 'btn' }, 'Open →'))));
    } else if (n === 4) {
      wrap.append(plain('Fluency is a muscle, not knowledge. You cannot read your way to speaking. The only way to speak better is to <b>speak more</b> — and you do not need a partner for 90% of it.',
        'Three habits. Each takes 3–5 minutes. Do at least one every day.'));
      S('🔊 Habit 1: Shadowing', h('div', { class: 'grid grid-2' }, h('div', { class: 'card' }, h('h3', null, 'How'), h('ol', { class: 'plain-list' }, h('li', null, 'Play one sentence (every 🔊 on this site, or a podcast).'), h('li', null, 'Say it at the same time, copying the rhythm — like singing along.'), h('li', null, 'Repeat 3 times. Then say it without the audio.')), h('p', { class: 'small muted' }, 'You are not learning words here. You are training your mouth and your ear.')),
        h('div', { class: 'card' }, h('h3', null, 'Try now'), sayList(['Could you give me a quick update on the deployment?', 'I’m not sure yet, but I’ll check and get back to you.']), h('a', { class: 'btn', href: '#/sounds/shadow', style: { marginTop: '8px' } }, '👂 Open the shadowing lab'))));
      S('🗣️ Habit 2: Talk to yourself (really)', h('div', { class: 'card' }, h('p', { html: 'Narrate what you are doing, in English, quietly: <i>“I’m opening the laptop. I need to check the ticket first. Then I’ll reply to Priya.”</i> Nobody hears it. It costs nothing. It builds the habit of <b>thinking in English</b>, which kills the translation problem from chapter 1.' }),
        h('div', { class: 'chipset' }, ['While making coffee', 'Walking to the desk', 'Before a meeting: what will I say?', 'After a meeting: what happened?', 'In the shower'].map((t) => h('span', { class: 'fchip', style: { cursor: 'default' } }, t)))));
      S('⏱️ Habit 3: The 1-minute talk', (() => { const b = h('div'); oneMinute(b); return b; })());
      S('🎧 Habit 4 (weekly): Record yourself', h('div', { class: 'card' }, h('p', { html: 'Once a week, record 2 minutes on your phone. Listen back. You will hate it — everyone does. Write down <b>one</b> thing to fix (e.g. “I say ‘actually’ ten times”). Fix only that one thing next week.' }), h('p', { class: 'small muted' }, 'This is the fastest feedback loop that exists, and it is free.')));
    } else if (n === 5) {
      wrap.append(plain('You know the word “schedule”. But can you say “I’ll <b>schedule a call</b> for Monday” without thinking? That is the difference between a word and a <b>chunk</b>. Native speakers don’t build sentences word by word — they reuse thousands of ready-made pieces.',
        'Learn 5 chunks a day, not 20 words. Say each one in a sentence about <i>your</i> life, out loud. A word you have never said is a word you don’t own.'));
      S('🧩 Word vs chunk', widget('sort', { bins: ['🔤 Single word (hard to use)', '🧩 Chunk (ready to say)'], items: [['meeting', 0, 'A word. You still have to build the sentence.'], ['set up a meeting', 1, 'A chunk. Add “with Ravi on Friday” and you are done.'], ['issue', 0, 'Which verb goes with it? You have to think.'], ['run into an issue', 1, 'Ready to use: “We ran into an issue with the API.”'], ['deadline', 0, 'Word.'], ['meet the deadline', 1, 'Chunk — and “miss the deadline” is its twin.'], ['sure', 0, 'Word.'], ['I’m not sure about that', 1, 'Chunk — polite disagreement, ready to go.']] }, 'Sort these. Notice how the chunks already contain the hard part — the verb and the preposition.'));
      S('📉 Why you forget (and when to review)', widget('forgetting-curve', null, 'Turn the review days on and off. Watch what happens to memory after 30 days with and without reviews.'), h('p', { class: 'small muted' }, 'This is exactly what the flashcard deck on this site does for you: it shows a word again on the day you are about to forget it.'));
      S('📏 The rules for new words', h('div', { class: 'rule-list' }, [
        ['Only learn words you will use this month.', '“Deploy”, “follow up”, “as far as I know” — yes. “Magnanimous” — no, not yet.'],
        ['Always learn the example, not the definition.', 'Your brain remembers sentences, not dictionary lines.'],
        ['Say it 3 times, in 3 different sentences, today.', 'Then it is active. Otherwise it goes back to passive.'],
        ['Review with cards, never with lists.', 'Lists test your eyes. Cards test your memory.'],
      ].map(([t, d], i) => h('div', { class: 'card rule' }, h('div', { class: 'r-n' }, i + 1), h('div', null, h('div', { class: 'r-t' }, h('b', null, t)), h('p', { class: 'small', style: { margin: '4px 0 0' } }, d))))));
      S('🔗 Start today', h('div', { class: 'w-row' }, h('a', { class: 'btn primary', href: '#/cards' }, '🧠 Memory cards (office words first)'), h('a', { class: 'btn', href: '#/review/new' }, '📚 Learn 5 new words'), h('a', { class: 'btn', href: '#/phrases' }, '💬 Phrasebook')));
    } else if (n === 6) {
      wrap.append(plain('Here is a secret: with <b>four tenses, articles, prepositions and question order</b> you can say 90% of what you need at work. Everything else is polish.',
        'You have probably studied all 12 tenses and still feel bad. That is because study is not use. From now on, grammar is 2 minutes a day, and only when a mistake blocks understanding.'));
      S('🎯 The 20% that matters', strip([
        ['⏰', '4 tenses', 'Present simple (<i>I work</i>), past simple (<i>I fixed</i>), present perfect (<i>I have finished</i>), will (<i>I’ll send</i>). Learn these four until they are automatic.'],
        ['🔤', 'a / the / nothing', 'Most “sounds wrong” problems. Rule of thumb: first time <b>a</b>, after that <b>the</b>, plurals and ideas: nothing.'],
        ['📍', 'in / on / at', '<b>in</b> a month or a room, <b>on</b> a day or a surface, <b>at</b> a time or a place-point. Learn with chunks, not rules.'],
        ['❓', 'Question order', 'Auxiliary first: “<b>Do</b> you know…?” “<b>Can</b> we…?” Not “You know…?”'],
      ]));
      S('🩹 The mistakes that actually block understanding', widget('flip', { cards: [
        ['❌ I am agree with you.', '✅ I agree with you.<br><span class="small">“Agree” is a verb, no “am”.</span>'],
        ['❌ I have sent it yesterday.', '✅ I sent it yesterday.<br><span class="small">A finished time (yesterday) = past simple.</span>'],
        ['❌ Can you explain me this?', '✅ Can you explain this to me?<br><span class="small">Explain something <b>to</b> someone.</span>'],
        ['❌ I will revert back to you.', '✅ I’ll get back to you.<br><span class="small">“Revert” means “go back to a previous state” in global English.</span>'],
        ['❌ He don’t know.', '✅ He doesn’t know.<br><span class="small">he / she / it → does.</span>'],
        ['❌ Discuss about the plan.', '✅ Discuss the plan.<br><span class="small">No “about” after discuss.</span>'],
      ] }, 'Say the correct version before you flip. These six fix most of what people notice.'));
      S('🔗 When you need it', h('div', { class: 'w-row' }, h('a', { class: 'btn primary', href: '#/grammar' }, '📐 One-page grammar sheet'), h('a', { class: 'btn', href: '#/path/tense' }, '⏰ The tense lessons'), h('a', { class: 'btn', href: '#/check' }, '🩺 Check a sentence')));
    } else if (n === 7) {
      wrap.append(plain('You cannot output what you have never input. Ten minutes of English <b>listening</b> a day is the cheapest improvement available — and it fixes “they speak too fast” within a few weeks.',
        'The trick is not to listen to more. It is to listen to the <b>same thing again</b>, and then copy it.'));
      S('🔁 The loop', flow([['👂', 'Listen once (just understand)'], ['👂👂', 'Listen again (catch the chunks)'], ['🗣️', 'Shadow 3 sentences'], ['📖', 'Read the transcript — now it is easy']]));
      S('📻 What to listen to', h('div', { class: 'grid grid-2' },
        good('✅ Good input for you', h('ul', { class: 'plain-list' }, h('li', null, '🎙️ Tech podcasts about things you already know — your knowledge fills the gaps'), h('li', null, '📺 YouTube with English subtitles ON, then OFF on the second watch'), h('li', null, '💬 The dialogues in the Office English lessons here — slow, clear, replayable'), h('li', null, '📰 Short news in simple English (BBC Learning English, Voice of America Learning)'))),
        bad('❌ Not yet', h('ul', { class: 'plain-list' }, h('li', null, 'Fast comedy shows — slang, jokes, no mercy'), h('li', null, 'Two-hour movies with subtitles in your language'), h('li', null, 'Anything you would not listen to twice')))));
      S('📖 Reading, 5 minutes', h('div', { class: 'card' }, h('p', { html: 'Read <b>out loud</b>, not silently. Reading silently helps your eyes; reading aloud helps your mouth. Pick one paragraph from documentation, a Slack message, or an email you received, and read it aloud once a day. Steal two chunks from it.' }), h('a', { class: 'btn', href: '#/sounds' }, '👂 Pronunciation lab')));
      S('✅ This week', checklist('w7', ['Listen to one 10-minute episode three times', 'Shadow 3 sentences from it', 'Read one email out loud', 'Write down 2 chunks you stole']));
    } else if (n === 8) {
      wrap.append(plain('Writing at work is easier than speaking: you have time, and you can check. But people freeze because they try to write <b>impressive</b> English. Stop. Write <b>clear</b> English. Short sentences, one point each — the same rule as chapter 3.',
        'Nearly every message you need at work is one of three things: an update, a request, or a problem.'));
      S('📝 The 3-line update', h('div', { class: 'card' }, h('div', { class: 'email-preview', style: { fontFamily: 'inherit' } }, h('b', null, 'Done: '), 'Finished the login fix and deployed it to staging.', h('br'), h('b', null, 'Next: '), 'Testing with the QA team tomorrow morning.', h('br'), h('b', null, 'Blocked: '), 'I need access to the production logs — could you approve it?'), h('p', { class: 'small muted', style: { margin: '8px 0 0' } }, 'Done / Next / Blocked. Three lines. Your manager will love you.')));
      S('✉️ Five openers that always work', rescue([['I’m writing to ask about…', 'A request'], ['Quick update on…', 'An update'], ['Just to confirm,…', 'Checking you understood'], ['Could you take a look at… when you have a moment?', 'A polite ask for review'], ['Thanks for your help with this.', 'Any ending — never “Thanking you”']]));
      S('🩹 Three writing habits', h('div', { class: 'grid grid-2' },
        bad('❌ Stop doing', h('ul', { class: 'plain-list' }, h('li', null, '“Kindly do the needful” — it means nothing outside India'), h('li', null, 'One sentence of 60 words with 5 commas'), h('li', null, 'Starting with apologies: “Sorry to disturb you, but…”'))),
        good('✅ Start doing', h('ul', { class: 'plain-list' }, h('li', null, 'Subject line = the ask: “Approval needed: prod log access”'), h('li', null, 'Read it out loud before sending. If you run out of breath, split the sentence.'), h('li', null, 'Run it through the Checker here, then fix only what it marks')))));
      S('🔗 Tools', h('div', { class: 'w-row' }, h('a', { class: 'btn primary', href: '#/templates' }, '✉️ Email templates'), h('a', { class: 'btn', href: '#/check' }, '🩺 Check my draft'), h('a', { class: 'btn', href: '#/path/write' }, '✍️ Writing lessons')));
    } else if (n === 9) {
      wrap.append(plain('Here is something nobody tells you: <b>native speakers make mistakes all the time</b>, and nobody cares. People are listening for your idea, not counting your errors. The only mistake that really costs you is silence.',
        'Fear is the real enemy. So you need two things: a few rescue phrases for when you get stuck, and some evidence that your fear is lying to you.'));
      S('🆘 Rescue phrases — learn these first', rescue([['Sorry, let me start again.', 'When the sentence falls apart. Everyone uses it.'], ['What I mean is…', 'When the first version was unclear. Buys you a second try.'], ['How do you say… the thing that…', 'When a word is missing. Describe it; they will give you the word.'], ['Could you say that again, more slowly?', 'When you didn’t understand. Normal. Not embarrassing.'], ['Let me think for a second.', 'Buys 3 seconds of silence, which is fine.'], ['In short,…', 'When you talked too long. Rescue the ending.']]));
      S('🎙️ Say them now', sayList(['Sorry, let me start again.', 'What I mean is, the deadline is too early.', 'Could you say that again, more slowly?']));
      S('🧠 Myths vs facts', widget('flip', { cards: [
        ['“I need perfect grammar before I speak.”', 'Speaking <b>is</b> how grammar becomes automatic. You will never be “ready”. Start now.'],
        ['“My accent is bad.”', 'Everyone has an accent. Clear beats native. Stress the right syllable and slow down — that is 80% of “clear”.'],
        ['“They will think I’m stupid.”', 'They will think you are brave — most of them cannot speak a second language at all.'],
        ['“I’m too old / it’s too late.”', 'Adults learn faster than children when they practise daily. The only difference is children don’t feel embarrassed.'],
        ['“I made the same mistake again.”', 'Good — you noticed. Noticing is the step before fixing. Write it down, fix only that one.'],
      ] }, 'Read the myth. Say the fact out loud. Flip.'));
      S('🧠 One thing to remember', h('div', { class: 'card remember' }, h('div', { class: 'r-label' }, '🧠 Remember this'), h('div', { class: 'r-text' }, 'A short, simple, slightly wrong sentence that you <b>say</b> is worth more than a perfect one you keep in your head.')));
    } else if (n === 10) {
      wrap.append(plain('Thirty days is enough to feel the difference — not fluent, but <b>unstuck</b>. Tick the boxes as you go; they stay ticked. Start today, not on Monday.'));
      S('📅 Week 1 — Unfreeze', checklist('p1', ['Read chapters 1, 3 and 9 of this guide', 'Set the daily goal to 50 XP and start a streak', 'Shadow 3 sentences every day (5 days)', 'Do one 1-minute talk, alone, every day', 'Learn the 6 rescue phrases by heart', 'Finish 2 Office English lessons']));
      S('📅 Week 2 — Structure', checklist('p2', ['Build 5 explanations with the explain-it builder (one per day)', 'Explain one thing from work to a colleague using What → Why → Example', 'Learn 5 chunks a day from memory cards (25 total)', 'Write one Done / Next / Blocked update and run it through the Checker', 'Listen to one podcast episode 3 times']));
      S('📅 Week 3 — Use it for real', checklist('p3', ['Speak first in one meeting (one sentence is enough)', 'Record yourself for 2 minutes and write down ONE thing to fix', 'Finish 3 more Office English lessons', 'Review all due flashcards every day', 'Do the 6 grammar flip-cards until all are automatic']));
      S('📅 Week 4 — Make it a habit', checklist('p4', ['Explain a problem at work in 3 sentences without preparing', 'Do one mock interview answer (STAR) out loud', 'Read one email aloud every day', 'Keep the streak alive all 7 days', 'Re-do the self-check in chapter 1 and see what changed']));
      S('📈 After 30 days', h('div', { class: 'card' }, h('p', null, 'Come back to chapter 1 and tick the self-check again. Most people lose 2–3 of their 6 problems in the first month. Then do the next 30 days with the same plan: the exercises don’t change, only you do.'), h('div', { class: 'w-row' }, h('a', { class: 'btn primary', href: '#/stats' }, '📈 See your progress'), h('a', { class: 'btn', href: '#/guide/1' }, '🪞 Back to the self-check'))));
    }
  };

  // ================= Page =================
  SD.pages.guide = (app, n) => {
    const st = gd.get();
    const num = Math.min(CH.length, Math.max(0, +n || 0));
    if (!num) {
      const done = Object.keys(st.done).length;
      app.append(h('section', { class: 'hero' },
        h('h1', null, '📖 How to learn English — ', h('em', null, 'the honest guide')),
        h('p', { class: 'lead' }, 'Ten short chapters for someone who feels “bad at English” and can’t explain things well. Each one tells you exactly what to do, with something to try. Read one a day, in order, and do the exercises out loud.'),
        h('div', { class: 'progress', style: { maxWidth: '420px', margin: '12px 0' } }, h('i', { style: { width: (100 * done / CH.length) + '%' } })),
        h('div', { class: 'w-row' }, h('a', { class: 'btn primary', href: '#/guide/' + (CH.findIndex((_, i) => !st.done[i + 1]) + 1 || 1) }, done ? '▶ Continue' : '▶ Start with chapter 1'), h('span', { class: 'small muted' }, `${done} / ${CH.length} chapters read`))));
      app.append(h('div', { class: 'card plain-eng section' }, h('div', { class: 'r-label' }, '🗣️ The short version'),
        h('p', { html: 'Speak out loud every day, even alone. Learn chunks, not words. Explain things in three short sentences: <b>what, why, example</b>. Listen to the same thing three times. Grammar: only the 20% you need. Twenty minutes a day, every day. That is the whole method — the chapters below show you how.' })));
      app.append(h('div', { class: 'road', style: { marginTop: '16px' } }, CH.map(([e, t, sub], i) => h('div', { class: 'road-stop' + (st.done[i + 1] ? ' done' : ''), style: { '--c': COLS[i % 4], marginBottom: '12px' } },
        h('div', { class: 'road-num' }, e), h('a', { class: 'road-card', href: '#/guide/' + (i + 1) }, h('h3', null, `${i + 1}. ${t}`), h('p', null, sub))))));
      return;
    }
    const [e, title, sub] = CH[num - 1];
    const wrap = h('div', { style: { '--c': COLS[(num - 1) % 4] } });
    app.append(wrap);
    wrap.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/guide' }, '← All chapters'), h('span', { class: 'small muted' }, `Chapter ${num} of ${CH.length} · ~8 min`)),
      h('div', { class: 'lesson-head', style: { margin: '12px 0' } }, h('div', { class: 'lesson-emoji' }, e), h('div', null, h('h1', null, title), h('p', { class: 'one-line' }, sub))),
      h('div', { class: 'progress', style: { maxWidth: '420px' } }, h('i', { style: { width: (100 * num / CH.length) + '%' } })));
    chapter(wrap, num);
    const btn = h('button', { class: 'btn big done-btn', type: 'button' });
    const paint = () => { const d = !!gd.get().done[num]; btn.classList.toggle('is-done', d); btn.textContent = d ? '✓ Read' : 'Mark chapter as read ✓ (+10 XP)'; };
    btn.addEventListener('click', () => { const s2 = gd.get(); if (s2.done[num]) delete s2.done[num]; else { s2.done[num] = Date.now(); en.xp.add(10); } gd.set(s2); paint(); });
    paint();
    wrap.append(h('div', { class: 'card section got-it' }, h('span', null, 'Did you do the exercise out loud — not just read it?'), btn));
    const prev = num > 1 ? num - 1 : null, next = num < CH.length ? num + 1 : null;
    wrap.append(h('div', { class: 'lesson-nav' },
      prev ? h('a', { class: 'road-card', href: '#/guide/' + prev }, h('div', { class: 'muted small' }, '← Previous'), h('b', null, CH[prev - 1][0], ' ', CH[prev - 1][1])) : h('span'),
      next ? h('a', { class: 'road-card next', href: '#/guide/' + next }, h('div', { class: 'muted small' }, 'Next chapter →'), h('b', null, CH[next - 1][0], ' ', CH[next - 1][1]))
        : h('a', { class: 'road-card next', href: '#/' }, h('div', { class: 'muted small' }, 'Guide finished →'), h('b', null, 'Go to Today and start the loop'))));
  };
})(window.SD);
