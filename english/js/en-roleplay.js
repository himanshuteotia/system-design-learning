// 🎭 Role-play (#/roleplay): practise a real work conversation out loud. Pick a dialogue from the lessons and
// a person; the site speaks the OTHER person’s lines, you say YOUR lines into the mic and get a word-match score.
// Easy mode shows your line; memory mode shows only the first words. Without a mic: say it, then tap “I said it”.
// Data: lesson.dialog = { title, lines: [[who, text]] } (the scripts in the lessons; 2–4 people).
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;

  // any lesson dialogue with 2+ people: you take one part, the site speaks all the others
  const lessonDialogs = () => en.ordered().filter((l) => l.dialog && (l.dialog.lines || []).length && new Set(l.dialog.lines.map((x) => x[0])).size >= 2);
  // extra conversations for DevOps work (en-roleplay-data.js), shaped like a lesson so play() can use them
  const extraDialogs = () => (en.data.roleplays || []).map((r) => ({ id: r.id, e: r.e, title: r.sub, hi: r.hi, extra: true, dialog: { title: r.title, lines: r.lines } }));
  const dialogs = () => extraDialogs().concat(lessonDialogs());
  const hint = (t) => { const w = en.strip(t).split(/\s+/); return w.slice(0, 3).join(' ') + (w.length > 3 ? ' …' : ''); };

  function play(root, L, me, memory) {
    const lines = L.dialog.lines;
    const scores = [];
    let i = 0, run = 0;
    const log = h('div', { class: 'rp-log' });
    const turn = h('div', { class: 'card rp-turn' });
    root.append(log, turn);
    const bubble = (who, text, mine, extra) => h('div', { class: 'bubble' + (mine ? ' b' : '') }, en.spk(en.strip(text)), h('div', null, h('div', { class: 'who' }, mine ? `${who} (you)` : who), h('div', { html: text }), extra || null));
    const finish = () => {
      turn.innerHTML = '';
      const said = scores.filter((s) => s != null);
      const avg = said.length ? Math.round(said.reduce((a, b) => a + b, 0) / said.length) : null;
      turn.append(h('div', { class: 'quiz-done' },
        h('div', { class: 'quiz-score' }, avg != null ? `${avg}%` : '✅'),
        h('p', null, avg == null ? 'You said all your lines. Great practice!' : avg >= 80 ? '🏆 Very clear! People would understand you easily.' : avg >= 60 ? '👍 Good. Repeat the lines with low scores two more times.' : '📚 Keep going — listen with 🐢, then try again.'),
        h('div', { class: 'w-row', style: { justifyContent: 'center' } },
          h('button', { class: 'btn primary', type: 'button', onclick: () => { root.innerHTML = ''; play(root, L, me, memory); } }, '↻ Again'),
          h('button', { class: 'btn', type: 'button', onclick: () => { root.innerHTML = ''; const ppl = [...new Set(lines.map((x) => x[0]))]; play(root, L, ppl[(ppl.indexOf(me) + 1) % ppl.length], memory); } }, '🔁 Swap roles'),
          L.extra ? null : h('a', { class: 'btn', href: '#/l/' + L.id }, '📖 The lesson'))));
      if (said.length) { en.xp.add(5); en.stat('roleplay', said.filter((s) => s >= 70).length, said.length); }
      en.mark('speak');
    };
    const next = async () => {
      const my = ++run;
      if (i >= lines.length) { finish(); return; }
      const [who, text] = lines[i];
      turn.innerHTML = '';
      if (who !== me) {
        // the other person speaks
        log.append(bubble(who, text, false));
        log.lastChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        turn.append(h('p', { class: 'muted' }, `🔊 ${who} is speaking…`));
        await en.say(en.strip(text));
        if (my !== run) return;
        i++; next();
        return;
      }
      // your turn
      const target = en.strip(text);
      const out = h('div');
      const done = (score) => {
        scores.push(score);
        const res = score == null ? null : h('div', { class: 'small ' + (score >= 70 ? 'good' : 'bad') }, `${score}% of words matched`);
        log.append(bubble(who, text, true, res));
        log.lastChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        i++; next();
      };
      const mic = h('button', { class: 'btn primary big-btn', type: 'button' }, '🎙️ Say your line');
      mic.addEventListener('click', () => {
        mic.disabled = true; mic.textContent = '👂 Listening…';
        en.listen().promise.then((alts) => {
          const best = Math.max(...alts.map((a) => en.diff(target, a).score));
          out.innerHTML = '';
          const d = en.diff(target, alts[0]);
          out.append(h('div', { class: 'sc-words' }, d.words.map((w) => h('span', { class: w.ok ? 'ok' : 'miss' }, w.w, ' '))),
            h('div', { class: 'w-row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => done(best) }, best >= 70 ? '✅ Next' : 'Next anyway →'),
              h('button', { class: 'btn', type: 'button', onclick: () => { out.innerHTML = ''; mic.disabled = false; mic.textContent = '🎙️ Try again'; } }, '↻ Try again')));
          mic.textContent = `${best}% — ` + (best >= 70 ? 'clear!' : 'try once more?');
        }).catch(() => { mic.disabled = false; mic.textContent = '🎙️ Say your line'; en.toast('I didn’t hear you. Speak a bit closer to the mic.'); });
      });
      turn.append(...[h('div', { class: 'mini-title' }, `🗣️ Your turn — you are ${me}`),
        h('div', { class: 'rp-line' }, memory ? h('span', null, hint(text), ' ', h('button', { class: 'btn small-btn', type: 'button', onclick: (ev) => { ev.target.parentNode.replaceWith(h('span', { html: text })); } }, '👀 Show')) : h('span', { html: text })),
        h('div', { class: 'w-row' }, en.spk(target, { slow: true }), h('span', { class: 'small muted' }, 'Listen first if you like.')),
        en.canListen ? mic : h('p', { class: 'small muted' }, 'This browser can’t listen. Say the line out loud, then tap the button.'),
        en.canListen ? null : h('button', { class: 'btn primary', type: 'button', onclick: () => done(null) }, '✅ I said it'),
        h('button', { class: 'btn small-btn', type: 'button', onclick: () => done(null) }, 'Skip'),
        out].filter(Boolean));
    };
    SD.onLeave(() => { run++; en.stopSpeech(); });
    next();
  }

  SD.pages.roleplay = (app, id) => {
    const list = dialogs();
    app.append(h('section', { class: 'hero' },
      h('h1', null, '🎭 Role-', h('em', null, 'play')),
      h('p', { class: 'lead' }, 'Practise a real work conversation out loud. Choose a dialogue and a person. The site says the other lines — you say yours. Like a rehearsal before the real meeting.'),
      h('p', { class: 'hi-m', lang: 'hi' }, h('span', { class: 'hi-tag' }, 'हिंदी में'), ' असली बातचीत का अभ्यास: एक व्यक्ति चुनो, दूसरे की लाइनें साइट बोलेगी, अपनी लाइनें तुम ज़ोर से बोलो।')));
    const L = list.find((l) => l.id === id);
    if (!L) {
      const card = (l) => h('a', { class: 'menu-card', href: '#/roleplay/' + l.id },
        h('span', { class: 'mc-e' }, l.e), h('span', null, h('b', null, l.dialog.title), h('small', null, `${l.title} · ${l.dialog.lines.length} lines`), l.hi && en.hiTextLine ? en.hiTextLine(l.hi) : null));
      app.append(en.section('🧑‍💻 DevOps conversations', null, h('div', { class: 'menu-grid' }, list.filter((l) => l.extra).map(card))),
        en.section('💬 Conversations from the lessons', null, h('div', { class: 'menu-grid' }, list.filter((l) => !l.extra).map(card))));
      return;
    }
    const people = [...new Set(L.dialog.lines.map((x) => x[0]))];
    const st = SD.store.get('en-roleplay', {});
    let me = people.includes(st.me) ? st.me : people[1], memory = !!st.memory;
    const stage = h('div');
    const setup = h('div', { class: 'card rp-setup' });
    const paintSetup = () => {
      setup.innerHTML = '';
      setup.append(h('div', { class: 'w-row', style: { justifyContent: 'space-between' } }, h('b', null, L.e, ' ', L.dialog.title), h('a', { href: '#/roleplay' }, '← all dialogues')),
        h('div', { class: 'w-row' }, h('span', { class: 'small muted' }, 'I am:'), people.map((p) => h('button', { class: 'tab' + (p === me ? ' on' : ''), type: 'button', onclick: () => { me = p; paintSetup(); } }, p))),
        h('div', { class: 'w-row' }, h('span', { class: 'small muted' }, 'Mode:'),
          h('button', { class: 'tab' + (!memory ? ' on' : ''), type: 'button', onclick: () => { memory = false; paintSetup(); } }, '👀 Show my lines'),
          h('button', { class: 'tab' + (memory ? ' on' : ''), type: 'button', onclick: () => { memory = true; paintSetup(); } }, '🧠 From memory')),
        h('button', { class: 'btn primary big-btn', type: 'button', onclick: () => { SD.store.set('en-roleplay', { me, memory }); setup.remove(); play(stage, L, me, memory); } }, '▶️ Start the conversation'));
    };
    paintSetup();
    app.append(setup, stage);
  };
})(window.SD);
