// Illustrations C: office English pictures — connector road signs, the politeness dial, the anatomy of
// an email, a stand-up comic, and the meeting metro map. Also the #/pictures gallery page.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const W = en.W;
  const IL = en.ill;
  const fill = IL.fill;

  // =========================== 1. Connectors as road signs ===========================
  const SIGNS = [
    { k: 'add', name: 'Adding', icon: '<path d="M0 26 V-26" stroke-width="7"/><path d="M-12 -12 L0 -28 L12 -12" stroke-width="7" fill="none"/>', words: ['and', 'also', 'as well', 'in addition', 'plus'],
      ex: ['The API is fast. <b>Also</b>, it’s easy to use.', 'I fixed the bug <b>and</b> added a test.'], pos: 'Same direction — you add one more point.' },
    { k: 'contrast', name: 'Contrast', icon: '<path d="M-10 28 V-6 Q-10 -24 6 -24 Q20 -24 20 -8 V6" stroke-width="7" fill="none"/><path d="M8 0 L20 16 L32 0" stroke-width="7" fill="none"/>', words: ['but', 'however', 'although', 'on the other hand', 'whereas'],
      ex: ['The fix works. <b>However</b>, it’s slow.', '<b>Although</b> the demo went well, we found two bugs.'], pos: 'The road turns — the next idea goes against the first. <b>However,</b> starts a new sentence; <b>but</b> joins two parts.' },
    { k: 'cause', name: 'Cause (why?)', icon: '<circle cx="-14" cy="0" r="9" fill="currentColor"/><path d="M24 0 H-2" stroke-width="7"/><path d="M8 -12 L-6 0 L8 12" stroke-width="7" fill="none"/>', words: ['because', 'since', 'as', 'due to', 'because of'],
      ex: ['The release is late <b>because</b> the tests failed.', 'The release is late <b>due to</b> failed tests.'], pos: 'The arrow points back to the reason. <b>because</b> + sentence · <b>due to / because of</b> + noun.' },
    { k: 'result', name: 'Result (so what?)', icon: '<path d="M-26 0 H14" stroke-width="7"/><path d="M2 -14 L18 0 L2 14" stroke-width="7" fill="none"/><path d="M24 -18 V18" stroke-width="4"/>', words: ['so', 'therefore', 'as a result', 'which is why', 'that’s why'],
      ex: ['The tests failed, <b>so</b> the release is late.', 'The tests failed. <b>As a result</b>, we moved the release to Monday.'], pos: 'The arrow points forward to what happened next.' },
    { k: 'example', name: 'Example', icon: '<circle cx="-6" cy="-6" r="15" stroke-width="6" fill="none"/><path d="M5 5 L22 22" stroke-width="8"/>', words: ['for example', 'for instance', 'such as', 'like', 'e.g.'],
      ex: ['We use cloud tools, <b>such as</b> Azure and GitHub.', 'Some pages are slow. <b>For example</b>, the login page takes 5 seconds.'], pos: 'Zoom in — show one real case.' },
    { k: 'sequence', name: 'Order / steps', icon: '<text x="-22" y="10" style="font-size:22px;font-weight:900;fill:currentColor;stroke:none">1·2·3</text>', words: ['first', 'then', 'after that', 'next', 'finally'],
      ex: ['<b>First</b>, pull the latest code. <b>Then</b>, run the tests.', '<b>After that</b>, open a PR. <b>Finally</b>, ask for a review.'], pos: 'Step by step — perfect for instructions and stand-ups.' },
    { k: 'condition', name: 'Condition', icon: '<path d="M0 28 V4 L-18 -18 M0 4 L18 -18" stroke-width="7" fill="none"/><path d="M-24 -10 L-20 -24 L-8 -20 M24 -10 L20 -24 L8 -20" stroke-width="5" fill="none"/>', words: ['if', 'unless', 'as long as', 'in case', 'otherwise'],
      ex: ['<b>If</b> the build passes, we’ll deploy today.', 'We’ll deploy today <b>unless</b> the build fails. (= if it doesn’t fail)'], pos: 'A fork in the road — what happens depends on something.' },
    { k: 'clarify', name: 'Clarify', icon: '<path d="M-20 -8 H20 M-20 8 H20" stroke-width="7"/>', words: ['in other words', 'I mean', 'that is', 'to be clear', 'basically'],
      ex: ['The service is down. <b>In other words</b>, users can’t log in.', 'We need it by Friday — <b>to be clear</b>, this Friday.'], pos: 'Equals sign — say the same thing more simply.' },
    { k: 'summary', name: 'Summary', icon: '<path d="M-26 -20 H26 L6 4 V24 L-6 18 V4 Z" stroke-width="5" fill="none"/>', words: ['in short', 'overall', 'to sum up', 'all in all', 'the bottom line is'],
      ex: ['<b>Overall</b>, the sprint went well.', '<b>In short</b>: we’re on track, but we need one more tester.'], pos: 'A funnel — many points become one.' },
  ];
  const sign = (icon, col) => `<rect x="76" y="70" width="8" height="74" fill="var(--il-road)"/>
    <g transform="translate(80 58)"><rect x="-38" y="-38" width="76" height="76" rx="9" transform="rotate(45)" fill="${col}" stroke="var(--il-ink)" stroke-width="3"/>
    <g style="color:#1c2233" stroke="#1c2233" stroke-linecap="round" stroke-linejoin="round">${icon}</g></g>`;
  W['ill-signs'] = (root) => {
    const c = IL.card(root, '🚦 Connectors are road signs: they tell the listener where the sentence goes next');
    const out = h('div');
    const tiles = SIGNS.map((S, i) => {
      const t = h('button', { class: 'ill-tile', type: 'button' }, IL.stage('0 0 160 150', sign(S.icon, i === 1 ? '#fb923c' : 'var(--il-sign)'), S.name + ' sign'), h('div', { class: 'tl' }, S.name), h('div', { class: 'ts' }, S.words.slice(0, 3).join(' · ')));
      t.addEventListener('click', () => {
        tiles.forEach((x) => x.classList.toggle('on', x === t));
        fill(out, h('div', { class: 'ill-panel' }, h('h4', null, S.name), h('div', { class: 'small', html: S.pos }),
          h('div', { class: 'ill-chips' }, S.words.map((w) => h('button', { class: 'ill-chip', type: 'button', onclick: () => en.say(w) }, '🔊 ' + w))), IL.say(S.ex)));
      });
      return t;
    });
    c.append(h('div', { class: 'ill-tiles' }, tiles), out, h('div', { class: 'ill-note', html: 'Without signs, the listener gets lost. One connector per sentence is enough — don’t start every sentence with “and”.' }));
    tiles[1].click();
  };

  // =========================== 2. The politeness dial ===========================
  const POLITE = {
    'send a file': ['Send me the file.', 'Send me the file, please.', 'Can you send me the file?', 'Could you send me the file, please?', 'Would you mind sending me the file?', 'I was wondering if you could send me the file.'],
    'review my PR': ['Review my PR.', 'Review my PR, please.', 'Can you review my PR?', 'Could you take a look at my PR when you have a moment?', 'Would you mind reviewing my PR today?', 'I was wondering if you might have time to review my PR.'],
    'more time': ['I need more time.', 'I need more time, please.', 'Can I have more time?', 'Could I have two more days for this?', 'Would it be possible to move the deadline to Friday?', 'I was wondering whether we could move the deadline to Friday.'],
    'join a call': ['Join the call.', 'Join the call, please.', 'Can you join the call?', 'Could you join the call at 3?', 'Would you be able to join the call at 3?', 'I was wondering if you could join us at 3.'],
  };
  const LVL = [
    ['Too direct — sounds like an order', 'var(--il-red)'], ['Still bossy — “please” alone is not enough', '#fb923c'], ['OK with close teammates in chat', 'var(--il-amber)'],
    ['✓ Safe default at work', '#84cc16'], ['✓ Manager, client, or a big favour', 'var(--il-green)'], ['Very formal — good for emails to seniors and clients; too much in Slack', 'var(--il-blue)'],
  ];
  const WHO = { 'Slack to a teammate': [2, 3], 'Email to your manager': [3, 4], 'Email to a client': [4, 5] };
  W['ill-dial'] = (root) => {
    const c = IL.card(root, '🎛️ The politeness dial: turn it up for bigger requests and more senior people');
    let req = 'send a file', lvl = 3, who = 'Slack to a teammate';
    const box = h('div');
    const out = h('div');
    const R = 120, CXd = 260, CYd = 182;
    const pt = (a, r) => [CXd + r * Math.cos(Math.PI - a), CYd - r * Math.sin(Math.PI - a)];
    const arc = (a0, a1, r) => { const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r); return `M${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1}`; };
    const paint = () => {
      const seg = Math.PI / 6;
      const [z0, z1] = WHO[who];
      const ang = (lvl + 0.5) * seg;
      const [nx, ny] = pt(ang, R - 30);
      const mood = lvl <= 1 ? 'M-9 8 Q0 1 9 8' : lvl === 2 ? 'M-9 6 H9' : 'M-9 4 Q0 12 9 4';
      box.innerHTML = '';
      box.append(IL.stage('0 0 520 222', `
        ${LVL.map(([, col], i) => `<path d="${arc(i * seg + 0.02, (i + 1) * seg - 0.02, R)}" stroke="${col}" stroke-width="26" fill="none" opacity="${i === lvl ? 1 : 0.45}"/>`).join('')}
        <path d="${arc(z0 * seg, (z1 + 1) * seg, R + 24)}" stroke="var(--il-ink)" stroke-width="4" fill="none" stroke-linecap="round" stroke-dasharray="2 7"/>
        <text x="${pt((z0 + z1 + 1) / 2 * seg, R + 40)[0]}" y="${pt((z0 + z1 + 1) / 2 * seg, R + 40)[1]}" text-anchor="middle" class="t-s" style="font-weight:800">best zone</text>
        <text x="${pt(0.2, R + 14)[0] - 10}" y="${CYd + 20}" class="t-s mut">rude</text><text x="${pt(Math.PI - 0.2, R + 14)[0] - 30}" y="${CYd + 20}" class="t-s mut">very formal</text>
        <path d="M${CXd} ${CYd} L${nx} ${ny}" stroke="var(--il-ink)" stroke-width="5" stroke-linecap="round" style="transition:all .4s"/>
        <g transform="translate(${CXd} ${CYd})"><circle r="26" fill="${LVL[lvl][1]}" stroke="var(--il-ink)" stroke-width="2.5"/><circle cx="-8" cy="-6" r="2.8" fill="#1c2233"/><circle cx="8" cy="-6" r="2.8" fill="#1c2233"/><path d="${mood}" stroke="#1c2233" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`, 'Politeness dial'));
      const inZone = lvl >= z0 && lvl <= z1;
      fill(out, IL.say(`<b>${POLITE[req][lvl]}</b>`), h('div', { class: 'w-note ' + (inZone ? 'good' : 'bad'), html: `Level ${lvl}: ${LVL[lvl][0]}. ${inZone ? `✅ Good for: ${who}.` : `For “${who}”, try level ${z0}–${z1}.`}` }));
    };
    const range = h('input', { type: 'range', min: 0, max: 5, step: 1, value: lvl, 'aria-label': 'politeness level' });
    range.addEventListener('input', () => { lvl = +range.value; paint(); });
    const reqs = IL.chips(Object.keys(POLITE).map((k) => [k, k]), (k) => { req = k; reqs.set(k); paint(); });
    const whos = IL.chips(Object.keys(WHO).map((k) => [k, k]), (k) => { who = k; whos.set(k); paint(); });
    c.append(h('div', { class: 'mini-title' }, 'What do you want?'), reqs, h('div', { class: 'mini-title' }, 'Who are you writing to?'), whos, box,
      h('div', { class: 'ill-dial-row' }, h('span', { class: 'small' }, '😠 direct'), range, h('span', { class: 'small' }, '🎩 formal')), out,
      h('div', { class: 'ill-note', html: 'The magic words: <b>Could you…?</b> · <b>Would you mind + -ing?</b> · <b>Would it be possible to…?</b> · <b>I was wondering if…</b>. The past forms (could, would, was wondering) sound softer.' }));
    reqs.set(req); whos.set(who); paint();
  };

  // =========================== 3. The anatomy of an email ===========================
  const EMAIL = [
    { y: 64, t: 'To: priya.k@company.com  ·  Cc: sam.lead@company.com', name: 'To & Cc', why: '<b>To</b> = the person who must act. <b>Cc</b> = people who only need to know. <b>Bcc</b> = hidden copy (use rarely).', ph: ['I’ve copied Sam for visibility.', 'Adding Sam in Cc.', 'Moving Sam to Bcc.'] },
    { y: 88, t: 'Subject: Login bug fixed – ready for testing', name: 'Subject line', why: 'Topic + status or action, 3–8 words. The reader decides from this line whether to open now. ✗ “Hi” ✗ “Issue” ✗ “Urgent!!!”', ph: ['Action needed: approve the budget by Friday', 'Update: payment page release moved to Monday', 'Question about the API limits'] },
    { y: 128, t: 'Hi Priya,', name: 'Greeting', why: '<b>Hi Name,</b> is the safe default. <b>Dear Ms Khan,</b> = formal / first contact. <b>Hello team,</b> for groups. ✗ “Dear Sir” to a colleague you know.', ph: ['Hi Priya,', 'Dear Ms Khan,', 'Hello everyone,'] },
    { y: 156, t: 'Thanks for reporting this so quickly.', name: 'Opening line', why: 'One short, friendly line. Thank them or connect to the last message. Skip it in quick internal emails.', ph: ['Thanks for your quick reply.', 'I hope you’re well.', 'Following up on yesterday’s call,'] },
    { y: 184, t: 'I’m writing to let you know that the login bug is fixed.', name: 'Purpose', why: 'Say <b>why</b> you are writing in the first or second line. Don’t make the reader search for it.', ph: ['I’m writing to let you know that…', 'Just a quick update on…', 'I’m reaching out about…'] },
    { y: 212, t: 'The problem was an expired token. I’ve updated the code and added a test.', name: 'Details', why: 'Short facts. One idea per sentence. Use bullet points for 3+ items.', ph: ['The root cause was…', 'Here are the main changes:', 'You can find the details in the ticket.'] },
    { y: 248, t: 'Could you test it on staging by Thursday?', name: 'Request / action', why: 'The most important line: <b>who</b> does <b>what</b> by <b>when</b>. Put it on its own line so nobody misses it.', ph: ['Could you … by Thursday?', 'Please let me know by end of day.', 'Could you confirm that…?'] },
    { y: 276, t: 'Let me know if you have any questions.', name: 'Closing line', why: 'Offer help or show the next step.', ph: ['Let me know if you have any questions.', 'Happy to jump on a call if that helps.', 'Thanks in advance.'] },
    { y: 312, t: 'Best regards,', name: 'Sign-off', why: '<b>Best regards,</b> / <b>Kind regards,</b> (neutral–formal) · <b>Thanks,</b> / <b>Best,</b> (friendly). ✗ “Thanks and regards” is old-fashioned in many offices.', ph: ['Best regards,', 'Kind regards,', 'Thanks,'] },
    { y: 334, t: 'Alex · Backend Developer', name: 'Signature', why: 'Name and role. In internal email, the first name is enough.', ph: ['Alex', 'Alex Rao · Backend Developer'] },
  ];
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  W['ill-email'] = (root) => {
    const c = IL.card(root, '✉️ Anatomy of a good work email — tap a numbered part');
    const stage = IL.stage('0 0 560 360', `
      <rect x="20" y="14" width="520" height="336" rx="12" fill="var(--il-paper)" stroke="var(--il-line)" stroke-width="2"/>
      <path d="M20 26 Q20 14 32 14 H528 Q540 14 540 26 V42 H20 Z" fill="var(--il-line)"/>
      <circle cx="38" cy="28" r="5" fill="#ef4444"/><circle cx="54" cy="28" r="5" fill="#f59e0b"/><circle cx="70" cy="28" r="5" fill="#10b981"/>
      <text x="280" y="32" text-anchor="middle" class="t-s mut">New message</text>
      <path d="M60 100 H520 M60 296 H520" stroke="var(--il-line)"/>
      ${EMAIL.map((E, i) => `<g class="ill-hot" data-i="${i}"><rect class="hot-bg" x="58" y="${E.y - 16}" width="470" height="24" rx="6"/>
        <circle class="hot-n" cx="42" cy="${E.y - 4}" r="10"/><text class="hot-nt" x="42" y="${E.y}" text-anchor="middle">${i + 1}</text>
        <text x="68" y="${E.y}" style="font-size:${i === 1 ? 14 : 13}px;${i === 1 ? 'font-weight:800' : ''}">${esc(E.t)}</text></g>`).join('')}`, 'An example work email');
    stage.classList.add('ill-wide');
    const out = h('div');
    const hots = Array.from(stage.querySelectorAll('.ill-hot'));
    const show = (i) => {
      const E = EMAIL[i];
      hots.forEach((g) => g.classList.toggle('on', +g.dataset.i === i));
      fill(out, h('div', { class: 'ill-panel' }, h('h4', null, `${i + 1}. ${E.name}`), h('div', { html: E.why }), h('div', { style: { marginTop: '6px' } }, E.ph.map((p) => en.line(p)))));
    };
    hots.forEach((g) => g.addEventListener('click', () => show(+g.dataset.i)));
    const play = h('button', { class: 'btn', type: 'button', onclick: async () => { const alive = SD.alive(); for (let i = 2; i < 8 && alive(); i++) { show(i); await en.say(EMAIL[i].t); } } }, '▶ Read the body aloud');
    c.append(stage, h('div', { class: 'ill-row' }, h('span', { class: 'small muted' }, 'Structure: subject → greeting → why → details → ask → close.'), play), out);
    show(6);
  };

  // =========================== 4. The stand-up comic ===========================
  const STAND = [
    { k: 'Yesterday', col: 'var(--il-pink)', bubble: 'Yesterday I fixed…', tense: 'Past simple', shape: 'dot',
      ex: ['Yesterday I <b>fixed</b> the login bug.', 'I <b>reviewed</b> two PRs and <b>had</b> a call with the design team.'], tip: 'Finished actions at a finished time → <b>past simple</b>. ✗ “Yesterday I have fixed…”' },
    { k: 'Today', col: 'var(--il-blue)', bubble: 'Today I’m going to…', tense: 'going to / present continuous', shape: 'wave',
      ex: ['Today I’m <b>going to</b> write the tests for the payment page.', 'I’m <b>working on</b> the API docs this afternoon.'], tip: 'Plans for today → <b>going to</b> or <b>present continuous</b>. “I will” is for decisions you make right now.' },
    { k: 'Blockers', col: 'var(--il-amber)', bubble: 'I’m blocked by…', tense: 'Present perfect / continuous', shape: 'span',
      ex: ['I’m <b>blocked by</b> database access — I <b>haven’t got</b> the keys yet.', 'I’<b>ve been waiting</b> for a review since Monday. Could someone take a look?'], tip: 'Still a problem now → <b>present perfect</b> (haven’t got, ’ve asked) or <b>I’m waiting for</b>. No blockers? Say: “No blockers.”' },
  ];
  const shape = (k, col) => {
    const base = '<path d="M10 30 H190" stroke="var(--il-ink)" stroke-width="2"/><path d="M110 22 V38" stroke="var(--il-red)" stroke-width="2"/><text x="110" y="52" text-anchor="middle" class="t-s mut">now</text>';
    if (k === 'dot') return base + `<circle cx="55" cy="30" r="8" fill="${col}"/><text x="55" y="16" text-anchor="middle" class="t-s">yesterday</text>`;
    if (k === 'wave') return base + `<path d="M112 30 q8 -10 16 0 t16 0 t16 0 t16 0" stroke="${col}" stroke-width="4" fill="none"/><text x="150" y="16" text-anchor="middle" class="t-s">today</text>`;
    return base + `<rect x="40" y="25" width="70" height="10" rx="5" fill="${col}"/><circle cx="40" cy="30" r="6" fill="${col}"/><text x="72" y="16" text-anchor="middle" class="t-s">since Monday → still now</text>`;
  };
  W['ill-standup'] = (root) => {
    const c = IL.card(root, '🧍 The daily stand-up in three pictures — and the tense each one needs');
    const out = h('div');
    const panels = STAND.map((S, i) => {
      const p = h('button', { class: 'ill-tile', type: 'button' }, IL.stage('0 0 200 200', `
        <rect x="0" y="150" width="200" height="50" fill="var(--il-floor)"/>
        <path d="M20 14 H180 Q190 14 190 24 V64 Q190 74 180 74 H96 L80 92 L82 74 H20 Q10 74 10 64 V24 Q10 14 20 14 Z" fill="var(--il-paper)" stroke="var(--il-ink)" stroke-width="1.5"/>
        <text x="100" y="50" text-anchor="middle" class="t-m">${S.bubble}</text>
        ${IL.person(70, 160, S.col, 1.15)}
        ${i === 0 ? '<g transform="translate(140 150)"><rect x="-24" y="-40" width="48" height="40" rx="4" fill="var(--il-paper)" stroke="var(--il-ink)"/><path d="M-14 -22 l6 6 l14 -14" stroke="var(--il-green)" stroke-width="4" fill="none"/></g>' : ''}
        ${i === 1 ? IL.laptop(145, 150, 1.1) : ''}
        ${i === 2 ? '<g transform="translate(145 120)"><rect x="-22" y="0" width="44" height="30" rx="5" fill="var(--il-amber)" stroke="var(--il-ink)"/><path d="M-12 0 V-12 Q-12 -24 0 -24 Q12 -24 12 -12 V0" stroke="var(--il-ink)" stroke-width="4" fill="none"/><circle cy="14" r="4" fill="var(--il-ink)"/></g>' : ''}
        `, S.k), h('div', { class: 'tl' }, `${i + 1}. ${S.k}`), h('div', { class: 'ts' }, S.tense),
        IL.stage('0 0 200 58', shape(S.shape, S.col), S.tense));
      p.addEventListener('click', () => {
        panels.forEach((x) => x.classList.toggle('on', x === p));
        fill(out, h('div', { class: 'ill-panel', style: { borderLeftColor: S.col } }, h('h4', null, `${S.k} → ${S.tense}`), IL.say(S.ex), h('div', { class: 'ill-note', html: S.tip })));
      });
      return p;
    });
    let playing = false;
    const play = h('button', { class: 'btn primary', type: 'button' }, '▶ Play a full stand-up');
    play.addEventListener('click', async () => {
      if (playing) { playing = false; en.stopSpeech(); play.textContent = '▶ Play a full stand-up'; return; }
      playing = true; play.textContent = '⏹ Stop';
      const alive = SD.alive();
      for (let i = 0; i < 3 && playing && alive(); i++) { panels[i].click(); for (const s of STAND[i].ex) { if (!playing || !alive()) break; await en.say(s); } }
      playing = false; play.textContent = '▶ Play a full stand-up';
    });
    c.append(h('div', { class: 'ill-comic' }, panels), h('div', { class: 'ill-row' }, h('span', { class: 'small muted' }, '30–60 seconds. Yesterday → today → blockers. Then stop talking!'), play), out);
    panels[0].click();
  };

  // =========================== 5. The meeting metro map ===========================
  const STOPS = [
    { k: 'Open', x: 50, y: 150, who: 'chair', ph: ['Shall we get started?', 'Thanks for joining, everyone.', 'Let’s give it one more minute for people to join.'] },
    { k: 'Agenda', x: 130, y: 70, who: 'chair', ph: ['Today we need to cover three things.', 'The goal of this meeting is to decide on the release date.', 'We have thirty minutes, so let’s keep it short.'] },
    { k: 'Updates', x: 230, y: 50, who: 'everyone', ph: ['Can you give us a quick update on the API?', 'From my side, the backend is done.', 'We’re on track for Friday.'] },
    { k: 'Discuss', x: 320, y: 120, lab: [338, 124, 'start'], who: 'everyone', ph: ['I see your point, but I’m worried about the timeline.', 'Can I just add something here?', 'Sorry, could you go back to the last point?'] },
    { k: 'Decide', x: 400, y: 190, who: 'chair', ph: ['So, are we all agreed on Monday?', 'Let’s go with option B.', 'Let’s take this offline and decide tomorrow.'] },
    { k: 'Actions', x: 480, y: 120, lab: [462, 124, 'end'], who: 'chair', ph: ['Who’s going to take this?', 'I’ll take that one.', 'Sara will update the ticket by Thursday.'] },
    { k: 'Wrap up', x: 540, y: 50, who: 'chair', ph: ['Let’s wrap up here.', 'I’ll send the minutes after the call.', 'Thanks, everyone — that was really useful.'] },
  ];
  W['ill-meeting'] = (root) => {
    const c = IL.card(root, '🚇 A meeting is a metro line: each stop has its own phrases');
    const d = 'M' + STOPS.map((s) => `${s.x} ${s.y}`).join(' L');
    const stage = IL.stage('0 0 600 240', `
      <path d="${d}" stroke="var(--il-violet)" stroke-width="12" fill="none" stroke-linejoin="round" stroke-linecap="round" opacity=".85"/>
      <circle r="9" fill="var(--il-amber)" stroke="#fff" stroke-width="3"><animateMotion dur="9s" repeatCount="indefinite" path="${d}"/></circle>
      ${STOPS.map((s, i) => `<g class="ill-hot" data-i="${i}"><circle class="hot-bg" cx="${s.x}" cy="${s.y}" r="22"/><circle cx="${s.x}" cy="${s.y}" r="11" fill="var(--il-paper)" stroke="var(--il-ink)" stroke-width="4"/>
        <text x="${s.lab ? s.lab[0] : s.x}" y="${s.lab ? s.lab[1] : s.y + (s.y > 120 ? 36 : -24)}" text-anchor="${s.lab ? s.lab[2] : 'middle'}" class="t-m">${i + 1}. ${s.k}</text></g>`).join('')}`, 'Meeting stages as a metro line');
    stage.classList.add('ill-wide');
    const out = h('div');
    const hots = Array.from(stage.querySelectorAll('.ill-hot'));
    const show = (i) => {
      const S = STOPS[i];
      hots.forEach((g) => g.classList.toggle('on', +g.dataset.i === i));
      fill(out, h('div', { class: 'ill-panel' }, h('h4', null, `${i + 1}. ${S.k}`, h('span', { class: 'small muted' }, `  · said by: ${S.who}`)), S.ph.map((p) => en.line(p))));
    };
    hots.forEach((g) => g.addEventListener('click', () => show(+g.dataset.i)));
    c.append(stage, out, h('div', { class: 'ill-note', html: 'Tap a station. Learn one phrase per stop and you can follow — or run — any meeting.' }));
    show(0);
  };

  // =========================== #/pictures: the gallery ===========================
  const GALLERY = [
    ['🧱 Grammar you can see', [
      ['ill-place', '🐱 Where is the cat? (in, on, under…)'], ['ill-motion', '🚶 Movement: into, through, across…'], ['ill-time-span', '⏱️ for, since, until, by, ago'],
      ['ill-articles', '💡 a, the or nothing'], ['ill-uncountable', '☕ Countable or uncountable'], ['ill-compare', '📏 Comparatives'], ['ill-train', '🚂 The sentence train'],
    ]],
    ['👂 Sounds', [['ill-mouth', '👄 Mouth pictures for hard sounds']]],
    ['🏢 Office English', [
      ['ill-signs', '🚦 Connectors as road signs'], ['ill-dial', '🎛️ The politeness dial'], ['ill-email', '✉️ Anatomy of an email'], ['ill-standup', '🧍 The stand-up in pictures'], ['ill-meeting', '🚇 The meeting metro map'],
    ]],
  ];
  en.illIds = GALLERY.flatMap(([, list]) => list.map(([id]) => id));
  SD.pages.pictures = (app) => {
    const section = en.section;
    const usedIn = (id) => en.ordered().filter((l) => (l.w || []).some((x) => x.id === id));
    app.append(h('section', { class: 'hero' }, h('h1', null, '🖼️ Picture ', h('em', null, 'book')),
      h('p', { class: 'lead' }, 'English grammar and office language as pictures you can tap, move and listen to. Look at the picture, say the sentence out loud, then test yourself.'),
      h('div', { class: 'chipset no-print' }, GALLERY.flatMap(([, list]) => list).map(([id, t]) => h('a', { class: 'fchip', onclick: () => document.getElementById('pic-' + id).scrollIntoView({ behavior: 'smooth' }) }, t)))));
    GALLERY.forEach(([group, list]) => {
      app.append(h('h2', { style: { marginTop: '28px' } }, group));
      list.forEach(([id, t]) => {
        const box = h('div');
        en.widget(box, id);
        const ls = usedIn(id);
        app.append(section(t, 'pic-' + id, box, ls.length ? h('div', { class: 'small muted', style: { marginTop: '8px' } }, '📚 In the lessons: ', ls.map((l, k) => [k ? ' · ' : '', h('a', { href: '#/l/' + l.id }, l.title)])) : null));
      });
    });
  };
})(window.SD);
