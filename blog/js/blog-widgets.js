// Widgets, part 1: blank loop, self-diagnosis, answer builder, phrase roulette, pushback drill, meeting plan.
(function (B) {
  'use strict';
  const h = SD.h, s = SD.s, W = B.widgets;

  // ---------- 1. The blank loop ----------
  W['blank-loop'] = () => {
    const stages = [
      { k: 'ask', t: 'Someone asks you something', d: 'A question lands: "What do you think?" or "Tell us about yourself." The clock starts in your head.', cut: null },
      { k: 'inward', t: 'Attention turns inward', d: 'Instead of thinking about the topic, you think about yourself: "How do I look? They are waiting. Don\'t mess up." This is the real cause of blank. Your brain has one spotlight, and you just pointed it at yourself.', cut: 'Mindset + protocol (sections 3, 5)' },
      { k: 'memory', t: 'Working memory fills with fear', d: 'Working memory is small, roughly 4 items. Fear takes 3 of them. There is no room left to build a sentence.', cut: 'Structures (section 4) — a fixed shape needs almost no working memory' },
      { k: 'empty', t: 'Nothing comes out', d: 'You search for the perfect answer, find nothing, and say "I don\'t know" or stay silent. It feels like you have no thoughts. You do. They are just not reachable right now.', cut: 'Material (section 8) — a stocked story bank is reachable even when stressed' },
      { k: 'belief', t: '"I am just not a talker"', d: 'The brain writes a story about the silence: "I\'m bad at this." A single event becomes an identity.', cut: 'Measure reps, not feelings (section 10)' },
      { k: 'avoid', t: 'You avoid the next one', d: 'Avoiding feels good for 10 seconds and costs you the practice you need. Fewer reps means the next question hits a colder brain. Back to the top.', cut: 'Exposure ladder (section 9)' },
    ];
    const cx = 300, cy = 190, R = 140, n = stages.length;
    const pos = stages.map((_, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) }; });
    const svg = s('svg', { class: 'diagram', viewBox: '0 0 600 380' });
    svg.append(s('defs', {}, s('marker', { id: 'arr', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', fill: 'var(--muted)' }))));
    pos.forEach((p, i) => {
      const q = pos[(i + 1) % n];
      const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      svg.append(s('line', { class: 'edge', x1: p.x + ux * 48, y1: p.y + uy * 48, x2: q.x - ux * 50, y2: q.y - uy * 50, 'marker-end': 'url(#arr)' }));
    });
    svg.append(s('text', { x: cx, y: cy - 8, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 800 }, 'THE BLANK LOOP'));
    svg.append(s('text', { x: cx, y: cy + 12, 'text-anchor': 'middle', 'font-size': 11, class: 'muted' }, 'click a stage'));
    const note = h('div', { class: 'w-note' }, 'Click any stage to see what happens there and where this post cuts the loop.');
    const nodes = stages.map((st, i) => {
      const p = pos[i];
      const words = st.t.split(' ');
      const l1 = words.slice(0, Math.ceil(words.length / 2)).join(' '), l2 = words.slice(Math.ceil(words.length / 2)).join(' ');
      const g = s('g', { class: 'node', onclick: () => select(i) },
        s('circle', { cx: p.x, cy: p.y, r: 46 }),
        s('text', { x: p.x, y: p.y - 4, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700 }, l1),
        s('text', { x: p.x, y: p.y + 10, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700 }, l2),
        s('text', { x: p.x, y: p.y + 26, 'text-anchor': 'middle', 'font-size': 9, class: 'muted' }, String(i + 1)));
      svg.append(g); return g;
    });
    function select(i) {
      nodes.forEach((g, j) => g.classList.toggle('on', i === j));
      const st = stages[i];
      note.innerHTML = `<strong>${i + 1}. ${st.t}.</strong> ${st.d}` + (st.cut ? `<br><span style="color:var(--good);font-weight:700">✂️ Cut here with: ${st.cut}</span>` : '');
    }
    select(1);
    return [svg, note];
  };

  // ---------- 2. Self-diagnosis ----------
  W['diagnose'] = () => {
    const qs = [
      { c: 'fear', t: 'My heart beats fast before I speak, even when I know the answer.' },
      { c: 'fear', t: 'I replay conversations afterwards and judge what I said.' },
      { c: 'fear', t: 'I stay silent mostly because I worry how it will sound.' },
      { c: 'retrieval', t: 'I know things about the topic, but the words come 10 minutes later.' },
      { c: 'retrieval', t: 'In writing (Slack, email) I am fine. Speaking live is the problem.' },
      { c: 'retrieval', t: 'When I start a sentence I often lose the end of it.' },
      { c: 'material', t: 'On many topics I honestly have no opinion at all.' },
      { c: 'material', t: 'I rarely read, watch or think about anything outside work.' },
      { c: 'material', t: 'I do not have ready stories about myself, my work or my weekend.' },
    ];
    const vals = new Array(qs.length).fill(null);
    const out = h('div', {});
    const list = h('div', {}, qs.map((q, i) => {
      const seg = h('div', { class: 'seg' }, ['Never', 'Sometimes', 'Often'].map((lab, v) => h('button', { type: 'button', onclick: (e) => {
        vals[i] = v; [...seg.children].forEach((b, j) => b.classList.toggle('on', j === v)); render();
      } }, lab)));
      return h('div', { class: 'rate' }, h('span', {}, q.t), seg);
    }));
    function render() {
      if (vals.some((v) => v == null)) { out.innerHTML = `<div class="w-note">${vals.filter((v) => v != null).length} / ${qs.length} answered</div>`; return; }
      const score = { fear: 0, retrieval: 0, material: 0 };
      qs.forEach((q, i) => { score[q.c] += vals[i]; });
      const max = 6;
      const names = { fear: ['😰 Fear blocks you', 'Your thoughts exist; judgement blocks them. Your fix is exposure, not more knowledge: the ladder in section 9 and the protocol in section 5.', 'blank-protocol'],
        retrieval: ['🧠 Retrieval is slow', 'You have the material but not a fast path to it. Your fix is structures (section 4) and daily 60-second talks (section 9) so sentences become automatic.', 'structures'],
        material: ['📭 Not enough material', 'You cannot retrieve what you never stored. Your fix is the story bank and opinion notebook in section 8. This is the easiest one to fix.', 'material'] };
      const order = Object.keys(score).sort((a, b) => score[b] - score[a]);
      const svg = s('svg', { class: 'diagram', viewBox: '0 0 400 110' });
      order.forEach((k, i) => {
        const w = (score[k] / max) * 240;
        svg.append(s('text', { x: 0, y: 22 + i * 32, 'font-size': 12, 'font-weight': 700 }, names[k][0].slice(3)));
        svg.append(s('rect', { x: 130, y: 8 + i * 32, width: 240, height: 20, rx: 6, fill: 'var(--surface-3)' }));
        svg.append(s('rect', { x: 130, y: 8 + i * 32, width: Math.max(4, w), height: 20, rx: 6, fill: i === 0 ? 'var(--blog)' : 'var(--accent)', opacity: i === 0 ? 1 : .55 }));
        svg.append(s('text', { x: 378, y: 22 + i * 32, 'font-size': 12, class: 'muted' }, score[k] + '/6'));
      });
      const top = order[0];
      const tie = score[order[1]] === score[top];
      out.innerHTML = '';
      out.append(svg, h('div', { class: 'w-note good' },
        h('strong', {}, 'Start here: ' + names[top][0]), ' ', names[top][1],
        tie ? h('div', { class: 'small muted', style: { marginTop: '6px' } }, 'Two causes tie. That is normal: they feed each other. Do both plans, fear first.') : null,
        ' ', h('a', { href: '#/post/speak-up/' + names[top][2] }, 'Jump to that section →')));
    }
    render();
    return [list, out];
  };

  // ---------- 3. Answer builder (Point · Reason · Example) ----------
  const QUESTIONS = [
    { q: 'What do you think about working from home?', m: ['I think two or three days at home is the best mix.', 'At home I get deep work done, but in the office problems get solved faster.', 'Last week I fixed a deploy issue in five minutes just by turning to a colleague.'] },
    { q: 'Tell us a bit about yourself.', m: ['I am a DevOps engineer; I keep systems running and make deployments boring.', 'I like it because every problem is a small puzzle with a real result.', 'Outside work I am slowly building my own study website.'] },
    { q: 'How was your weekend?', m: ['It was quiet but good.', 'I needed rest after a heavy week.', 'I watched a documentary about ocean cables, which is weirdly related to my job.'] },
    { q: 'Should we move this service to Kubernetes?', m: ['Not yet, in my opinion.', 'The service has one instance and no scaling problem, so Kubernetes adds cost without benefit.', 'For example, we would need to maintain manifests and cluster upgrades for something a single VM handles.'] },
    { q: 'What is the biggest risk in this release?', m: ['The database migration.', 'It changes a column that three services read, and we cannot roll it back easily.', 'If one service still expects the old type, we will see errors only in production.'] },
    { q: 'Do you think AI will replace developers?', m: ['I think it will replace tasks, not developers.', 'Writing code is getting cheaper, but deciding what to build and keeping it running is not.', 'I use AI daily and I still spend most of my time understanding the problem, not typing.'] },
    { q: 'Why did the deployment fail yesterday?', m: ['An environment variable was missing in staging.', 'The secret was added to production but the staging config was never updated.', 'The app started, could not reach the database, and the health check failed after 30 seconds.'] },
    { q: 'What are you learning right now?', m: ['I am working on my spoken English and on Azure.', 'Speaking confidently is the skill that will change my career most.', 'Every day I talk for one minute on a random topic and record it.'] },
    { q: 'Which is better: monolith or microservices?', m: ['For most teams, a well-structured monolith.', 'Microservices solve organisational scale, and most teams do not have that problem.', 'A ten-person team with twenty services spends its week on networking, not features.'] },
    { q: 'What would you change about our team process?', m: ['I would shorten the daily stand-up.', 'We spend 25 minutes on status that is already in the board.', 'If each person gave one blocker only, we could finish in ten minutes.'] },
    { q: 'Where are you from? What is it like?', m: ['I am from India, from a mid-sized city.', 'It is busy, warm and food is everywhere.', 'My favourite thing is the street food after 8 pm.'] },
    { q: 'Do you prefer Linux or Windows for work?', m: ['Linux, without doubt.', 'Almost everything I deploy runs on Linux, so my laptop should match.', 'Writing a shell script once and running it on the server unchanged saves me hours.'] },
    { q: 'What makes a good manager?', m: ['Someone who removes blockers and gives clear priorities.', 'Engineers slow down because of unclear decisions, not because of hard problems.', 'My best manager answered every "A or B?" question within a day.'] },
    { q: 'How do you handle pressure?', m: ['I make a short list and do the first item.', 'Pressure comes from everything at once, so I shrink it to one thing.', 'During an outage I write three lines: what broke, what we know, what we try next.'] },
    { q: 'Is social media good or bad for people?', m: ['Mostly bad for attention, mostly good for learning.', 'It is designed to keep you scrolling, but it also gives free access to experts.', 'I learned most of my Kubernetes basics from short videos, and also lost many evenings to them.'] },
  ];
  W['answer-builder'] = () => {
    let cur = null, timer = null, left = 45;
    const qEl = h('div', { class: 'topic-big' }, 'Press "New question"');
    const tEl = h('span', { class: 'big-num', style: { fontSize: '1.6rem' } }, '45s');
    const ins = ['Point (your answer in one line)', 'Reason (because...)', 'Example (one concrete thing)'].map((p) => h('textarea', { class: 'ta', rows: 2, placeholder: p }));
    const model = h('div', { class: 'w-note', style: { display: 'none' } });
    const bank = h('div', {});
    function stop() { if (timer) clearInterval(timer); timer = null; }
    function newQ() {
      stop(); cur = B.pick(QUESTIONS.filter((q) => q !== cur)); qEl.textContent = cur.q; ins.forEach((i) => { i.value = ''; }); model.style.display = 'none';
      left = 45; tEl.textContent = '45s'; tEl.style.color = 'var(--blog)';
      timer = setInterval(() => { left--; tEl.textContent = left + 's'; if (left <= 10) tEl.style.color = 'var(--bad)'; if (left <= 0) { stop(); tEl.textContent = 'time'; } }, 1000);
      SD.onLeave(stop);
      ins[0].focus();
    }
    function showModel() { if (!cur) return; model.style.display = ''; model.innerHTML = '<strong>One possible answer (yours can be simpler):</strong><br>' + cur.m.map((l, i) => `<span class="tag">${['P', 'R', 'E'][i]}</span> ${l}`).join('<br>'); }
    function save() {
      if (!cur || !ins[0].value.trim()) { B.toast('Write at least the Point first'); return; }
      const all = B.get('answers', []); all.unshift({ q: cur.q, a: ins.map((i) => i.value.trim()), d: B.todayKey() }); B.set('answers', all.slice(0, 50));
      B.toast('Saved to your answer bank'); renderBank();
    }
    function renderBank() {
      const all = B.get('answers', []);
      bank.innerHTML = '';
      if (!all.length) return;
      bank.append(h('div', { class: 'lbl' }, h('span', {}, 'Your answer bank (' + all.length + ')'), h('button', { class: 'btn ghost', style: { fontSize: '.78rem', padding: '2px 8px' }, onclick: () => { if (confirm('Clear your saved answers?')) { B.set('answers', []); renderBank(); } } }, 'clear')));
      bank.append(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } }, all.slice(0, 8).map((a) =>
        h('div', { class: 'w-note', style: { fontSize: '.9rem' } }, h('strong', {}, a.q), h('br'), a.a.filter(Boolean).join(' '), ' ', B.spk(a.a.filter(Boolean).join(' '))))));
    }
    renderBank();
    return [
      h('div', { class: 'w-row', style: { justifyContent: 'space-between' } }, qEl, tEl),
      h('div', { class: 'w-note', style: { fontSize: '.88rem' } }, 'Say it out loud first, then type. The timer is there so you stop searching for the perfect answer. Average is the goal.'),
      ins,
      h('div', { class: 'w-row' },
        h('button', { class: 'btn primary', onclick: newQ }, '🎲 New question'),
        h('button', { class: 'btn', onclick: showModel }, 'Show a model answer'),
        h('button', { class: 'btn', onclick: () => { const t = ins.map((i) => i.value).join(' ').trim(); if (t) B.say(t); } }, '🔊 Hear mine'),
        h('button', { class: 'btn', onclick: save }, '💾 Save')),
      model, bank];
  };

  // ---------- 4. Phrase roulette ----------
  const PHRASES = {
    'Buy time': ['Good question. Let me think for a second.', 'Two things come to mind.', 'Let me start with the simple part.', 'Honestly, I have not thought about it much, but my first reaction is...', 'So, the way I see it...', 'Let me put it this way.'],
    'Give an opinion': ['I think X, mainly because Y.', 'My view is that...', 'From what I have seen, ...', 'I lean towards X.', 'For me the key point is...', 'In my experience, ...'],
    'Disagree politely': ['I see it a bit differently.', 'That is fair on X, but I do not agree on Y.', 'Can I push back on that?', 'I am not sure that is the whole picture.', 'I hear you. My concern is...', 'Let me offer another angle.'],
    'When you do not know': ['I do not know that off the top of my head. I will check and confirm by 3 pm.', 'I am not sure about the number, but the direction is...', 'That is outside what I have looked at. What I can say is...', 'Good question. I would rather check than guess.'],
    'Ask back': ['What made you ask?', 'What is your take on it?', 'How do you see it?', 'Which part matters most to you?', 'Can you say more about that?'],
    'In a meeting': ['Building on what Sara said, ...', 'Plus one to that, and one more thing: ...', 'Before we move on, one quick point.', 'Let me finish this point, then I would like to hear yours.', 'Can we go back to X for a second?', 'Just so I understand: are you saying ...?'],
  };
  W['phrase-roulette'] = () => {
    const cats = Object.keys(PHRASES);
    let cat = cats[0];
    const out = h('div', { class: 'topic-big', style: { minHeight: '3em' } }, 'Pick a category and spin.');
    const tabs = h('div', { class: 'w-row' }, cats.map((c) => h('button', { class: 'btn' + (c === cat ? ' on' : ''), onclick: (e) => { cat = c; [...tabs.children].forEach((b) => b.classList.toggle('on', b === e.currentTarget)); spin(); } }, c)));
    function spin() { const p = B.pick(PHRASES[cat]); out.textContent = p; }
    return [tabs, out,
      h('div', { class: 'w-row' },
        h('button', { class: 'btn primary', onclick: spin }, '🎰 Spin'),
        h('button', { class: 'btn', onclick: (e) => B.say(out.textContent, e.currentTarget) }, '🔊 Listen'),
        h('span', { class: 'muted small' }, 'Say it out loud three times. Slowly. These are your airbags.'))];
  };

  // ---------- 5. Pushback drill ----------
  const SCENES = [
    { s: 'In a 1:1 your manager says: "The outage last night was because of your change."', o: [
      { t: 'Stay silent and nod. You can explain later in writing.', v: 'bad', w: 'Silence reads as agreement. Later writing cannot undo what the room already believes.' },
      { t: '"Let me explain what happened from my side. My change went out at 6. The outage started at 9 and the logs show the cache node ran out of memory. I will send the timeline today."', v: 'good', w: 'Calm, factual, specific, and it ends with an action. This is defending yourself without attacking anyone.' },
      { t: '"That is not fair, you always blame me."', v: 'meh', w: 'You may be right, but "always" turns a fact discussion into a feelings fight. Lead with the timeline first.' }] },
    { s: 'In a group meeting a senior engineer interrupts you mid-sentence.', o: [
      { t: 'Stop talking and let them continue.', v: 'bad', w: 'Every time you give up the floor, interrupting you becomes cheaper for everyone.' },
      { t: '"One second, let me finish this point, then I want to hear yours." Then finish in one sentence.', v: 'good', w: 'Polite, firm, and you promise to listen. Most people apologise and wait.' },
      { t: 'Talk louder over them.', v: 'meh', w: 'It works sometimes but makes you look rattled. The calm sentence works better and costs less.' }] },
    { s: 'Someone asks: "Why did you choose Terraform here? Seems like overkill."', o: [
      { t: '"Maybe you are right, I can change it."', v: 'bad', w: 'You gave up a decision you probably made for a reason. Explain first; concede only if their point is better.' },
      { t: '"Fair question. I chose it because we need the same setup in three environments, and clicking through the portal three times is where our last config drift came from. Which part feels like overkill?"', v: 'good', w: 'Reason, example, then a question back. Now they must be specific, and you get time to think.' },
      { t: '"Because that is the standard."', v: 'meh', w: 'Short and a bit defensive. Add the reason and an example and it becomes a strong answer.' }] },
    { s: 'In a discussion you realise you do not know the answer to a direct question.', o: [
      { t: 'Guess confidently.', v: 'bad', w: 'A wrong confident answer costs more trust than an honest "I will check".' },
      { t: '"I do not have that number in my head. I will confirm by end of day. What I can say now is the direction: it went down after the cache change."', v: 'good', w: 'Honest, bounded, and still gives something useful. You look reliable, not weak.' },
      { t: '"I don\'t know."', v: 'meh', w: 'Honest but it ends the conversation with nothing. Add when you will know and what you do know.' }] },
    { s: 'A colleague says in Slack: "This script is a mess, who wrote it?" It was you.', o: [
      { t: 'Say nothing and quietly fix it.', v: 'bad', w: 'Someone else will say your name. Better it comes from you, with context.' },
      { t: '"That was me, written during the migration weekend to unblock the release. Agreed it needs cleanup. I can refactor it Thursday, or pair with you if you want to change the approach."', v: 'good', w: 'Own it, give context without excuses, propose a plan. This is how senior people handle criticism.' },
      { t: '"It worked fine until someone changed the input format."', v: 'meh', w: 'May be true, but it sounds like blame. Own it first, then mention the input change as a fact.' }] },
    { s: 'Your idea gets ignored in a meeting, and five minutes later someone else says the same idea and gets credit.', o: [
      { t: 'Let it go. It does not matter who said it.', v: 'meh', w: 'It matters for your visibility. You can be gracious and still be seen.' },
      { t: '"Glad we are aligned, that is what I suggested earlier. To add to it: ..." Then add one concrete detail.', v: 'good', w: 'No complaint, no drama, and you reclaim the idea by extending it.' },
      { t: '"I literally just said that."', v: 'bad', w: 'True, but it makes the room uncomfortable and gives you nothing.' }] },
  ];
  W['pushback-drill'] = () => {
    let i = 0, score = 0, answered = 0;
    const box = h('div', {});
    function render() {
      box.innerHTML = '';
      if (i >= SCENES.length) {
        box.append(h('div', { class: 'stat' }, h('div', { class: 'lab' }, 'Strong answers'), h('div', { class: 'val' }, `${score} / ${SCENES.length}`)),
          h('div', { class: 'w-note' }, 'Notice the pattern in every strong answer: calm fact, then reason or example, then an action or a question. Never silence, never attack.'),
          h('button', { class: 'btn primary', onclick: () => { i = 0; score = 0; answered = 0; render(); } }, 'Again'));
        return;
      }
      const sc = SCENES[i];
      const why = h('div', { class: 'w-note', style: { display: 'none' } });
      const next = h('button', { class: 'btn primary', style: { display: 'none' }, onclick: () => { i++; render(); } }, i === SCENES.length - 1 ? 'See score' : 'Next →');
      const opts = B.shuffle(sc.o).map((o) => h('button', { class: 'quiz-opt', onclick: (e) => {
        [...opts].forEach((b) => { b.disabled = true; });
        const b = e.currentTarget; b.classList.add(o.v === 'good' ? 'right' : o.v === 'meh' ? 'meh' : 'wrong');
        why.style.display = ''; why.className = 'w-note ' + (o.v === 'good' ? 'good' : o.v === 'meh' ? 'warn' : 'bad');
        why.innerHTML = `<strong>${o.v === 'good' ? '✅ Strong.' : o.v === 'meh' ? '🟡 Okay, not great.' : '❌ Weak.'}</strong> ${o.w}`;
        if (o.v === 'good') score++;
        next.style.display = '';
      } }, o.t));
      box.append(h('div', { class: 'lbl' }, h('span', {}, `Scenario ${i + 1} / ${SCENES.length}`)), h('div', { class: 'topic-big', style: { fontSize: '1.1rem' } }, sc.s), h('div', { class: 'opts' }, opts), why, next);
    }
    render();
    return box;
  };

  // ---------- 6. Meeting plan ----------
  W['meeting-plan'] = () => {
    const svg = s('svg', { class: 'diagram', viewBox: '0 0 600 150' });
    const x0 = 40, x1 = 560, y = 70;
    svg.append(s('line', { x1: x0, y1: y, x2: x1, y2: y, class: 'axis', 'stroke-width': 4 }));
    [0, 5, 10, 15, 20, 25, 30].forEach((m) => { const x = x0 + ((x1 - x0) * m) / 30; svg.append(s('line', { x1: x, y1: y - 6, x2: x, y2: y + 6, class: 'axis', 'stroke-width': 2 }), s('text', { x, y: y + 22, 'text-anchor': 'middle', 'font-size': 10, class: 'muted' }, m + ' min')); });
    const marks = [
      { m: 0, t: 'Before: write your ONE point', c: 'var(--blog)', d: 'Write one sentence you will say, on paper, before you join. Anything: a risk, a question, a status. Now you cannot go blank: the sentence already exists.' },
      { m: 4, t: 'First 5 min: say anything', c: 'var(--good)', d: 'Say one small thing early: "Quick note: the staging deploy is green." Speaking once makes speaking twice ten times easier. Waiting 25 minutes makes the first word heavier and heavier.' },
      { m: 14, t: 'Middle: +1 and add', c: 'var(--accent)', d: '"Plus one to what Ali said, and one more thing: ..." You do not need an original idea. Extend someone else\'s.' },
      { m: 24, t: 'Last 5 min: ask or confirm', c: 'var(--warn)', d: 'If you said nothing yet, this is the cheapest moment: "Just to confirm, I am taking the migration ticket?" or "What is the deadline for X?" A question counts as speaking.' },
    ];
    const note = h('div', { class: 'w-note' }, 'Click a marker.');
    const gs = marks.map((mk, i) => {
      const x = x0 + ((x1 - x0) * mk.m) / 30;
      const above = i % 2 === 0;
      const ly = above ? 34 : 118, lx = Math.min(Math.max(x, 90), 510);
      const g = s('g', { class: 'node', onclick: () => { gs.forEach((o) => o.classList.remove('on')); g.classList.add('on'); note.innerHTML = `<strong>${mk.t}.</strong> ${mk.d}`; } },
        s('line', { x1: x, y1: above ? y - 11 : y + 11, x2: x, y2: above ? ly + 6 : ly - 12, class: 'edge', 'stroke-width': 1 }),
        s('circle', { cx: x, cy: y, r: 11 }),
        s('circle', { cx: x, cy: y, r: 5, fill: mk.c }),
        s('text', { x: lx, y: ly, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700 }, mk.t));
      svg.append(g); return g;
    });
    const input = h('input', { class: 'ti', placeholder: 'My one point for the next meeting, e.g. "The staging DB is 80% full; we should plan cleanup."', value: B.get('onepoint', ''), oninput: (e) => B.set('onepoint', e.target.value) });
    gs[0].dispatchEvent(new Event('click'));
    return [svg, note, h('div', {}, h('div', { class: 'lbl' }, h('span', {}, 'Your one point (saved on this device)')), input, h('div', { class: 'w-row', style: { marginTop: '8px' } }, h('button', { class: 'btn', onclick: () => input.value && B.say(input.value) }, '🔊 Hear it'), h('span', { class: 'muted small' }, 'Say it out loud twice before the meeting. Then it is already a memory, not a plan.')))];
  };
})(window.BLOG);
