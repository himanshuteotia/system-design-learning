// Widgets C: vocabulary (word builder, word families, make/do, phrasal particles, register),
// speaking (conversation simulator) and writing (linking words, email builder).
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const W = en.W;
  const card = en.card, seg = en.seg;

  // =========================== Vocabulary ===========================
  W['word-builder'] = (root) => {
    const c = card(root);
    const B = en.data.build || [];
    if (!B.length) { c.append(h('p', { class: 'muted' }, 'No word-builder data loaded.')); return; }
    const roots = [...new Set(B.map((b) => b.root))];
    const st = { root: roots[0], pre: '', suf: '' };
    const out = h('div');
    const preBox = h('div', { class: 'chipset' }), sufBox = h('div', { class: 'chipset' });
    const found = new Set(SD.store.get('en-built', []));
    const paintChips = () => {
      const forRoot = B.filter((b) => b.root === st.root);
      const pres = [...new Set(B.map((b) => b.pre))], sufs = [...new Set(B.map((b) => b.suf))];
      preBox.innerHTML = ''; sufBox.innerHTML = '';
      pres.forEach((p) => preBox.append(h('button', { class: 'fchip' + (st.pre === p ? ' on' : ''), type: 'button', onclick: () => { st.pre = p; paint(); } }, p ? p + '-' : '(none)')));
      sufs.forEach((p) => sufBox.append(h('button', { class: 'fchip' + (st.suf === p ? ' on' : ''), type: 'button', onclick: () => { st.suf = p; paint(); } }, p ? '-' + p : '(none)')));
      return forRoot;
    };
    const paint = () => {
      const forRoot = paintChips();
      const hit = B.find((b) => b.root === st.root && b.pre === st.pre && b.suf === st.suf);
      out.innerHTML = '';
      const pieces = h('div', { class: 'sentence-out' },
        st.pre ? h('span', { class: 'part k-aux' }, st.pre) : null, h('span', { class: 'part k-subj' }, st.root), st.suf ? h('span', { class: 'part k-verb' }, st.suf) : null, ' = ',
        hit ? h('b', { style: { fontSize: '1.4em' } }, hit.w) : h('span', { class: 'muted' }, '✗ not a real word — try another combination'), hit ? en.spk(hit.w) : null);
      out.append(pieces);
      if (hit) {
        out.append(h('div', { class: 'w-note good', style: { marginTop: '8px' } }, '✅ ', h('b', null, hit.w), ' — ', hit.m));
        if (!found.has(hit.w)) { found.add(hit.w); SD.store.set('en-built', [...found]); en.xp.add(1); }
      }
      const done = forRoot.filter((b) => found.has(b.w));
      out.append(h('div', { class: 'small muted', style: { marginTop: '8px' } }, `Words found with “${st.root}”: ${done.length} / ${forRoot.length} `, h('span', null, done.map((b) => h('span', { class: 'kw-chip', style: { marginLeft: '4px' } }, b.w)))));
    };
    const rootSel = h('select', null, roots.map((r) => h('option', { value: r }, r)));
    rootSel.addEventListener('change', () => { st.root = rootSel.value; st.pre = ''; st.suf = ''; paint(); });
    c.append(h('div', { class: 'w-title' }, '🧱 Build words: prefix + root + suffix'),
      h('div', { class: 'ctrl-grid' }, h('label', null, 'Root', rootSel)),
      h('div', { class: 'mini-title' }, 'Prefix'), preBox, h('div', { class: 'mini-title', style: { marginTop: '8px' } }, 'Suffix'), sufBox,
      h('div', { style: { marginTop: '12px' } }, out));
    paint();
  };

  W['word-family'] = (root) => {
    const c = card(root);
    const F = en.data.families || [];
    if (!F.length) { c.append(h('p', { class: 'muted' }, 'No word-family data loaded.')); return; }
    let cur = F[0], quiz = false;
    const body = h('div');
    const cols = [['n', 'Noun', 'k-subj'], ['v', 'Verb', 'k-verb'], ['adj', 'Adjective', 'k-obj'], ['adv', 'Adverb', 'k-place']];
    const paint = () => {
      body.innerHTML = '';
      body.append(...[h('div', { class: 'grid', style: { gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' } }, cols.map(([k, lab, cls]) => h('div', { class: 'card', style: { padding: '12px', boxShadow: 'none' } },
        h('span', { class: 'part ' + cls }, lab),
        h('div', { style: { marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '4px' } }, (cur[k] || []).length ? cur[k].map((w) => h('div', { class: 'w-row', style: { gap: '6px' } }, en.spk(w), h('b', null, w))) : h('span', { class: 'muted small' }, '—'))))),
      cur.ex ? h('div', { style: { marginTop: '10px' } }, en.line(cur.ex)) : null].filter((n) => n != null));
      if (quiz) {
        const pool = cols.flatMap(([k, lab]) => (cur[k] || []).map((w) => [w, lab]));
        if (pool.length < 2) return;
        const [w, lab] = pool[Math.floor(Math.random() * pool.length)];
        const msg = h('div', { class: 'w-note' }, `What part of speech is “${w}”?`);
        body.append(h('div', { style: { marginTop: '12px' } }, msg, h('div', { class: 'chipset', style: { marginTop: '8px' } }, cols.map(([, l]) => h('button', { class: 'fchip', type: 'button', onclick: () => {
          const ok = l === lab; msg.className = 'w-note ' + (ok ? 'good' : 'bad'); msg.innerHTML = (ok ? '✅ ' : '❌ ') + `<b>${w}</b> is a${/^[AEIOU]/.test(lab) ? 'n' : ''} ${lab.toLowerCase()}.`; if (ok) en.xp.add(1);
          setTimeout(paint, 1200);
        } }, l)))));
      }
    };
    const sel = h('select', null, F.map((f, k) => h('option', { value: k }, f.root)));
    sel.addEventListener('change', () => { cur = F[+sel.value]; paint(); });
    c.append(h('div', { class: 'w-title' }, '🌳 Word families: one root, many forms'), h('div', { class: 'w-row', style: { marginBottom: '10px' } }, sel,
      h('button', { class: 'btn', type: 'button', onclick: () => { cur = F[Math.floor(Math.random() * F.length)]; sel.value = F.indexOf(cur); paint(); } }, '🎲 Random'),
      seg([['0', '👀 Explore'], ['1', '🧪 Quiz me']], '0', (v) => { quiz = v === '1'; paint(); })), body);
    paint();
  };

  W['make-do'] = (root) => {
    const make = ['a mistake', 'a decision', 'a phone call', 'money', 'progress', 'an effort', 'a suggestion', 'friends', 'a plan', 'a profit', 'an excuse', 'a complaint', 'a noise', 'an appointment'];
    const doo = ['homework', 'business', 'the dishes', 'your best', 'research', 'a favour', 'exercise', 'damage', 'the shopping', 'a course', 'nothing', 'well', 'harm', 'the laundry'];
    W.sort(root, {
      title: 'make or do?',
      bins: ['<b>MAKE</b><br><span class="small muted">create, produce, cause (a result you didn’t have before)</span>', '<b>DO</b><br><span class="small muted">activities, tasks, work, jobs</span>'],
      items: [...en.pick(make, 6).map((x) => [x, 0, `make ${x}`]), ...en.pick(doo, 6).map((x) => [x, 1, `do ${x}`])],
    });
  };

  const PARTICLES = {
    up: 'complete / increase / appear (finish up, speak up, show up)', out: 'remove / discover / to the end (find out, sort out, run out)', off: 'stop / leave / disconnect (turn off, take off, call off)',
    on: 'continue / start / connect (carry on, turn on, log on)', down: 'decrease / write / stop working (slow down, write down, break down)', in: 'enter / include (fill in, log in, join in)',
    over: 'again / from one to another / complete (go over, take over, think over)', away: 'leave / disappear (go away, give away, put away)', back: 'return / reply (call back, get back, pay back)',
    through: 'from start to finish (go through, get through, follow through)', around: 'without a clear aim / in many places (look around, mess around, ask around)', into: 'meet / investigate (run into, look into)',
    across: 'find / communicate (come across, get across)', after: 'follow / care for (look after, take after)', for: 'purpose / support (look for, stand for, account for)', with: 'together / deal (deal with, come up with, put up with)', ahead: 'forward / in advance (go ahead, plan ahead)',
  };
  W['phrasal-particles'] = (root) => {
    const c = card(root);
    const P = en.data.phrasal || [];
    const keys = Object.keys(PARTICLES).filter((k) => P.some((p) => p.p === k));
    let cur = keys[0] || 'up';
    const body = h('div');
    const paint = () => {
      const list = P.filter((p) => p.p === cur);
      body.innerHTML = '';
      body.append(h('div', { class: 'w-note', style: { marginBottom: '10px' } }, h('b', null, cur.toUpperCase()), ' often means: ', PARTICLES[cur] || ''),
        h('div', { class: 'phrase-grid' }, list.map((p) => h('div', { class: 'phrase' }, en.spk(p.ex), h('div', null,
          h('div', { class: 'p-t' }, p.v, ' ', h('span', { class: 'reg ' + (p.sep ? 'reg-n' : 'reg-f') }, p.sep ? 'separable' : 'inseparable'), ' ', en.lvlChip(p.lvl)),
          h('div', { class: 'p-u' }, p.m, p.syn ? ` (≈ ${p.syn})` : ''), h('div', { class: 'small', style: { fontStyle: 'italic', marginTop: '2px' } }, p.ex))))));
    };
    c.append(h('div', { class: 'w-title' }, '🧲 The particle carries the meaning'), h('div', { class: 'chipset', style: { marginBottom: '10px' } }, keys.map((k) => {
      const b = h('button', { class: 'fchip' + (k === cur ? ' on' : ''), type: 'button' }, k);
      b.addEventListener('click', () => { cur = k; b.parentNode.querySelectorAll('.fchip').forEach((x) => x.classList.toggle('on', x === b)); paint(); });
      return b;
    })), body,
    h('p', { class: 'small muted', style: { marginTop: '10px' }, html: '<b>Separable</b>: the object can go in the middle — “turn <b>it</b> off”. With a pronoun it MUST go in the middle: “turn it off” ✓, “turn off it” ✗. <b>Inseparable</b>: always together — “look after <b>the kids</b>”.' }));
    paint();
  };

  const REGISTER = [
    { t: 'Asking for something', l: [['Gimme the file.', 'Rude/slangy — only with very close friends.'], ['Send me the file?', 'Casual chat with a teammate.'], ['Can you send me the file?', 'Neutral and friendly — fine almost anywhere.'], ['Could you send me the file, please?', 'Polite — the safe default at work.'], ['Would you mind sending me the file?', 'Very polite and soft.'], ['I would be grateful if you could send me the file.', 'Formal — official emails, people you don’t know.']] },
    { t: 'Saying sorry for a delay', l: [['My bad, late again lol.', 'Slang — texting friends only.'], ['Sorry, I’m late!', 'Casual.'], ['Sorry for the delay.', 'Neutral — most work messages.'], ['Apologies for the late reply.', 'Polite / professional.'], ['Please accept my apologies for the delay in responding.', 'Formal.']] },
    { t: 'Getting information', l: [['What’s the deal with the release?', 'Very informal.'], ['Any news on the release?', 'Casual.'], ['Do you know when the release is?', 'Neutral.'], ['Could you let me know when the release is planned?', 'Polite.'], ['I would appreciate an update on the planned release date.', 'Formal.']] },
    { t: 'Ending a message', l: [['Cheers!', 'Informal (very common in the UK).'], ['Thanks!', 'Casual / neutral.'], ['Thanks, Priya', 'Neutral.'], ['Best regards,', 'Polite standard for work email.'], ['Yours sincerely,', 'Very formal letters (UK: when you know the name).']] },
  ];
  W['register-slider'] = (root) => {
    const c = card(root);
    let set = REGISTER[0];
    const rng = h('input', { type: 'range', min: 0, max: set.l.length - 1, value: 3, class: 'slider-wide' });
    const out = h('div', { class: 'reg-out' });
    const why = h('div', { class: 'small muted', style: { marginTop: '6px' } });
    const meter = h('div', { class: 'scale-ends' }, h('span', null, '😎 very informal'), h('span', null, '🎩 very formal'));
    const paint = () => {
      rng.max = set.l.length - 1;
      const [t, w] = set.l[Math.min(+rng.value, set.l.length - 1)];
      out.innerHTML = ''; out.append(en.spk(t), h('span', null, t));
      why.textContent = w;
    };
    rng.addEventListener('input', paint);
    const sel = h('select', null, REGISTER.map((r, k) => h('option', { value: k }, r.t)));
    sel.addEventListener('change', () => { set = REGISTER[+sel.value]; rng.value = Math.min(+rng.value, set.l.length - 1); paint(); });
    c.append(h('div', { class: 'w-title' }, '🎚️ Same message, different register'), h('div', { class: 'w-row', style: { marginBottom: '6px' } }, sel), meter, rng, out, why,
      h('p', { class: 'small', style: { marginTop: '10px' } }, '💡 At work, aim for the middle-to-polite zone. Too formal sounds cold; too informal can sound rude.'));
    paint();
  };

  // =========================== Speaking ===========================
  W['small-talk-sim'] = (root, o) => {
    const c = card(root);
    const D = en.data.dialogues || [];
    if (!D.length) { c.append(h('p', { class: 'muted' }, 'No dialogues loaded.')); return; }
    let d = D.find((x) => x.id === o.id) || D[0];
    const chat = h('div', { class: 'chat' }), opts = h('div', { class: 'chat-opts' }), status = h('div', { class: 'chat-score small muted' });
    let pts = 0, turns = 0;
    const bubble = (who, t, me) => { const b = h('div', { class: 'bubble' + (me ? ' b' : '') }, me ? null : en.spk(t), h('div', null, h('div', { class: 'who' }, who), h('div', null, t))); chat.append(b); return b; };
    const start = (speak) => {
      chat.innerHTML = ''; pts = 0; turns = 0;
      chat.append(h('div', { class: 'small muted' }, d.e, ' ', d.setting));
      step('start', speak);
    };
    function step(id, speak = true) {
      const n = d.nodes[id];
      opts.innerHTML = '';
      if (!n) return;
      bubble(d.who || 'Them', n.npc, false);
      if (speak) en.say(n.npc);
      if (!n.opts || !n.opts.length) {
        const pct = turns ? Math.round(100 * pts / (turns * 2)) : 0;
        en.stat('dialogue', pts, turns * 2);
        en.xp.add(Math.max(2, pts * 2));
        opts.append(h('div', { class: 'w-note ' + (pct >= 70 ? 'good' : 'bad') }, h('b', null, `Conversation score: ${pct}% `), n.end || ''),
          h('div', { class: 'w-row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => start(true) }, '↺ Try again'),
            D.length > 1 ? h('button', { class: 'btn', type: 'button', onclick: () => { d = D[(D.indexOf(d) + 1) % D.length]; sel.value = d.id; start(true); } }, 'Next scenario →') : null));
        return;
      }
      status.textContent = `Pick the most natural reply · score so far ${pts}/${turns * 2}`;
      en.shuffle(n.opts).forEach(([t, next, sc, fb]) => opts.append(h('button', { class: 'quiz-opt', type: 'button', onclick: () => {
        turns++; pts += sc;
        bubble('You', t, true);
        const tag = ['😬 Awkward', '🙂 OK', '🌟 Natural'][sc];
        opts.innerHTML = '';
        opts.append(h('div', { class: 'w-note ' + (sc === 2 ? 'good' : 'bad') }, h('b', null, tag + ': '), fb), h('button', { class: 'btn primary', type: 'button', onclick: () => step(next) }, 'Continue →'));
      } }, t)));
    }
    const sel = h('select', null, D.map((x) => h('option', { value: x.id, selected: x === d }, `${x.e} ${x.title}`)));
    sel.addEventListener('change', () => { d = D.find((x) => x.id === sel.value); start(true); });
    c.append(h('div', { class: 'w-row', style: { marginBottom: '10px' } }, sel, status), chat, opts);
    start(false);
  };

  // =========================== Writing ===========================
  const LINKERS = [
    ['➕ Adding', 'var(--c-basics)', [['and', 'I fixed the bug and deployed it.'], ['also', 'We also need a test.'], ['in addition', 'In addition, the API is faster.'], ['moreover', 'Moreover, it reduces cost. (formal)'], ['as well as', 'She speaks French as well as Arabic.']]],
    ['↔️ Contrast', 'var(--c-safety)', [['but', 'It’s fast, but it’s expensive.'], ['however', 'It’s fast. However, it’s expensive.'], ['although', 'Although it’s fast, it’s expensive.'], ['despite', 'Despite the cost, we chose it.'], ['whereas', 'I prefer tea, whereas she prefers coffee.'], ['on the other hand', 'On the other hand, it’s easy to use.']]],
    ['🔍 Cause', 'var(--c-comm)', [['because', 'We delayed it because of a bug. / because there was a bug.'], ['since', 'Since you’re here, let’s start.'], ['as', 'As it was late, we stopped.'], ['due to', 'The delay was due to a bug.'], ['because of', 'We stopped because of the rain.']]],
    ['➡️ Result', 'var(--c-scale)', [['so', 'It was late, so we stopped.'], ['therefore', 'The tests failed; therefore, we rolled back.'], ['as a result', 'As a result, sales went up.'], ['that’s why', 'That’s why I called you.']]],
    ['🔢 Sequence', 'var(--c-speed)', [['first', 'First, open the settings.'], ['then', 'Then, click Save.'], ['after that', 'After that, restart the app.'], ['finally', 'Finally, check the logs.'], ['meanwhile', 'Meanwhile, the team kept testing.']]],
    ['💡 Example', '#14b8a6', [['for example', 'Some tools, for example Jira, are paid.'], ['such as', 'Languages such as Python are easy to learn.'], ['for instance', 'For instance, we could use a queue.'], ['like', 'Apps like Slack help remote teams. (informal)']]],
    ['🎯 Summing up', '#0ea5e9', [['in short', 'In short, it works.'], ['overall', 'Overall, the project was a success.'], ['to sum up', 'To sum up, we need more time.'], ['in conclusion', 'In conclusion, … (formal writing)']]],
  ];
  W['linker-map'] = (root) => {
    const c = card(root);
    const out = h('div', { class: 'w-note' }, 'Click a linking word to see and hear it in a sentence.');
    c.append(h('div', { class: 'w-title' }, '🔗 Linking words by job'), h('div', { class: 'linker-grid' }, LINKERS.map(([t, col, items]) => h('div', { class: 'linker-group', style: { '--c': col } },
      h('h4', null, t), h('div', { class: 'chipset' }, items.map(([w, ex]) => h('button', { class: 'fchip', type: 'button', onclick: () => { out.innerHTML = ''; out.append(h('b', null, w), ' — ', en.line(ex)); en.say(ex.replace(/\(.*\)/, '')); } }, w)))))),
    h('div', { style: { marginTop: '10px' } }, out),
    h('p', { class: 'small', style: { marginTop: '10px' }, html: '✍️ Punctuation: <b>but / so</b> join two clauses with a comma (“…, but…”). <b>However / Therefore</b> start a new sentence (or follow a semicolon) and take a comma: “…. However, …”. <b>Although / because</b> + clause; <b>despite / due to / because of</b> + noun.' }));
  };

  const EMAIL = {
    purposes: {
      request: ['Asking for something', 'I’m writing to ask if you could share the latest version of the report.', 'Could you send it to me by Thursday, please?'],
      followup: ['Following up', 'I’m just following up on my email from last week about the contract.', 'Could you let me know if you’ve had a chance to look at it?'],
      update: ['Giving an update', 'I wanted to give you a quick update on the migration.', 'We’re on track to finish by Friday, and I’ll share the results on Monday.'],
      apology: ['Apologising', 'I’m sorry for the delay in getting back to you.', 'I’ve now attached the documents you asked for.'],
      meeting: ['Arranging a meeting', 'I’d like to set up a short call to discuss the next steps.', 'Would Tuesday at 2 pm or Wednesday at 10 am work for you?'],
      thanks: ['Saying thank you', 'Thank you so much for your help with the presentation yesterday.', 'Your feedback made a real difference.'],
    },
    tone: {
      formal: { hi: 'Dear Ms Khan,', open: 'I hope this email finds you well.', close: 'Please do not hesitate to contact me if you have any questions.', bye: 'Kind regards,' },
      neutral: { hi: 'Hi Sara,', open: 'I hope you’re well.', close: 'Let me know if you have any questions.', bye: 'Best regards,' },
      friendly: { hi: 'Hi Sara,', open: 'Hope you had a good weekend!', close: 'Any questions, just shout.', bye: 'Thanks,' },
    },
  };
  W['email-builder'] = (root) => {
    const c = card(root);
    const st = { p: 'request', t: 'neutral' };
    const pre = h('div', { class: 'email-preview' });
    const subj = { request: 'Request: latest report', followup: 'Following up: contract review', update: 'Update: migration status', apology: 'Documents attached — sorry for the delay', meeting: 'Call to discuss next steps?', thanks: 'Thank you!' };
    const paint = () => {
      const P = EMAIL.purposes[st.p], T = EMAIL.tone[st.t];
      const body = `Subject: ${subj[st.p]}\n\n${T.hi}\n\n${st.p === 'apology' || st.p === 'thanks' ? '' : T.open + '\n\n'}${P[1]} ${P[2]}\n\n${T.close}\n\n${T.bye}\n[Your name]`;
      pre.textContent = body;
    };
    const ps = h('select', null, Object.entries(EMAIL.purposes).map(([k, v]) => h('option', { value: k }, v[0])));
    ps.addEventListener('change', () => { st.p = ps.value; paint(); });
    c.append(h('div', { class: 'w-title' }, '📧 Email builder'), h('div', { class: 'ctrl-grid' }, h('label', null, 'Purpose', ps), h('label', null, 'Tone', seg([['formal', '🎩 Formal'], ['neutral', '👔 Neutral'], ['friendly', '😊 Friendly']], st.t, (v) => { st.t = v; paint(); }))),
      pre, h('div', { class: 'w-row', style: { marginTop: '10px' } }, h('button', { class: 'btn', type: 'button', onclick: () => { try { navigator.clipboard.writeText(pre.textContent); en.toast('📋 Copied'); } catch (e) { /* ignore */ } } }, '📋 Copy'), h('button', { class: 'btn', type: 'button', onclick: () => en.say(pre.textContent.replace(/^Subject:.*\n/, '')) }, '🔊 Read aloud')),
      h('div', { class: 'tense-info' },
        h('div', null, h('b', null, '1. Greeting'), 'Dear + title + surname (formal) · Hi + first name (most work email)'),
        h('div', null, h('b', null, '2. Purpose — first line'), 'Say WHY you’re writing in the first sentence.'),
        h('div', null, h('b', null, '3. Clear request'), 'One specific action + a deadline.'),
        h('div', null, h('b', null, '4. Close + sign-off'), 'Offer help, then Best regards / Kind regards / Thanks.')));
    paint();
  };
})(window.SD);
