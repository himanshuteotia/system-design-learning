// 🇮🇳→🇬🇧 Say it in English (#/sayit): sentences you think in Hindi at work → the natural English,
// the usual word-by-word mistake and why. Two modes: 📖 browse by situation, 🎯 practise
// (see the Hindi, type or say the English, then compare). Data: en-sayit-data.js.
// State: SD.store 'en-sayit' = { mode, group }.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const ROUND = 8;

  const card = (x) => h('div', { class: 'card sayit-card' },
    h('div', { class: 'sayit-hi', lang: 'hi' }, x.h),
    h('div', { class: 'sayit-en' }, en.spk(x.e, { slow: true }), h('b', null, x.e),
      en.myPhrases ? h('button', { class: 'btn small-btn', type: 'button', title: 'Save to My phrases', onclick: (ev) => { if (en.myPhrases.add(x.e)) { ev.target.textContent = '★ Saved'; en.xp.add(1); } else ev.target.textContent = '★ Saved'; } }, '☆ Save') : null),
    x.x ? h('div', { class: 'sayit-no' }, '❌ ', h('s', null, x.x)) : null,
    x.w ? h('div', { class: 'small muted' }, '💡 ', x.w) : null);

  // Is what you said / typed a right English version of e? Close word match is not enough: it must not be
  // closer to the known word-by-word mistake x, and the checker must find no grammar problem in it.
  const sim = (a, b) => Math.min(en.diff(a, b).score, en.diff(b, a).score);
  en.judgeSaid = (said, e, x) => {
    if (!said) return { ok: false, score: 0 };
    const score = en.diff(e, said).score;
    if (en.same(e, said) || (en.typoMatch && en.typoMatch(e, said, x))) return { ok: true, score: 100 };
    const likeWrong = !!x && sim(x, said) > sim(e, said);
    const issue = en.checkMessage ? en.checkMessage(said).issues.find((i) => i.cat === 'grammar' || i.cat === 'natural') : null;
    return { ok: score >= 70 && !likeWrong && !issue, score, likeWrong, issue };
  };

  // practise(root, list, title): items { h: Hindi, e: English, x?: common mistake, w?: why } — also used by
  // the From Hindi maps (en-tense-hindi.js) as their 🎙️ Speak mode
  function practise(root, list, title) {
    const items = en.shuffle(list).slice(0, ROUND);
    let i = 0, good = 0;
    const box = h('div', { class: 'card sayit-prac' });
    root.append(box);
    const show = () => {
      if (i >= items.length) {
        box.innerHTML = '';
        box.append(h('div', { class: 'quiz-done' }, h('div', { class: 'quiz-score' }, `${good} / ${items.length}`),
          h('p', null, good === items.length ? '🏆 Perfect — you think in English now!' : 'Good practice. Say the ones you missed out loud two more times.'),
          h('button', { class: 'btn primary', type: 'button', onclick: () => { root.innerHTML = ''; practise(root, list, title); } }, '↻ New round')));
        en.stat('sayit', good, items.length);
        return;
      }
      const x = items[i];
      const ta = h('textarea', { class: 'fix-in', rows: 2, placeholder: 'Type the English — or press 🎙️ and say it' });
      const out = h('div');
      const mic = h('button', { class: 'btn', type: 'button' }, '🎙️ Say it');
      mic.addEventListener('click', () => {
        if (!en.canListen) { en.toast('Speech recognition is not available here — please type.'); return; }
        mic.disabled = true; mic.textContent = '👂 Listening…';
        en.listen().promise.then((alts) => { ta.value = alts[0]; check(); }).catch(() => en.toast('I didn’t hear anything — try again.')).finally(() => { mic.disabled = false; mic.textContent = '🎙️ Say it'; });
      });
      let done = false;
      const check = () => {
        if (done) return;
        const said = ta.value.trim();
        done = true;
        const j = en.judgeSaid(said, x.e, x.x);
        const ok = j.ok;
        if (ok) { good++; en.xp.add(3); }
        const verdict = !said ? 'Here is a natural way to say it:'
          : ok ? (j.score === 100 ? '✅ Correct!' : `✅ Good — ${j.score}% the same as the model. Compare the small differences.`)
            : j.likeWrong ? '❌ That is the common word-by-word mistake. Look at the marked words.'
              : j.issue ? `❌ Not quite: ${j.issue.msg}`
                : `Not quite (${j.score}% of words match).`;
        const you = said && !ok ? en.markWords(said, x.e, 'mw-bad') : null;
        out.append(...[h('div', { class: 'prac-why ' + (ok ? 'good' : 'bad') }, verdict, j.issue && !ok && en.checkHiLine ? en.checkHiLine(j.issue.msg) : null),
          you ? h('div', { class: 'ans-diff' }, h('div', { html: '<span class="small muted">You said:</span> ' + you.html }), h('div', { html: '<span class="small muted">Model:</span> ' + en.markWords(x.e, said, 'mw-good').html })) : null,
          h('div', { class: 'sayit-en' }, en.spk(x.e, { slow: true }), h('b', null, x.e)),
          x.x ? h('div', { class: 'sayit-no' }, '❌ Not: ', h('s', null, x.x)) : null,
          x.w ? h('div', { class: 'small muted' }, '💡 ', x.w) : null,
          h('div', { class: 'w-row', style: { marginTop: '10px' } }, h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; show(); } }, i === items.length - 1 ? 'See score' : 'Next →'))].filter((n) => n != null));
        en.mark('sayit');
      };
      ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); check(); } });
      box.innerHTML = '';
      box.append(h('div', { class: 'prac-head' }, h('span', { class: 'mini-title' }, `🎯 ${title || 'Say it in English'} · ${i + 1} / ${items.length}`), h('span', { class: 'muted small' }, `score ${good}`)),
        h('p', { class: 'small muted', style: { margin: '4px 0' } }, 'How do you say this in English at work?'),
        h('div', { class: 'sayit-hi big', lang: 'hi' }, x.h),
        ta, h('div', { class: 'w-row' }, mic, h('button', { class: 'btn primary', type: 'button', onclick: check }, 'Check'), h('button', { class: 'btn', type: 'button', onclick: () => { ta.value = ''; check(); } }, 'Show me')), out);
      setTimeout(() => ta.focus(), 30);
    };
    show();
  }
  en.sayitPractise = practise;

  SD.pages.sayit = (app) => {
    const all = en.data.sayit || [];
    const G = en.SAYIT_GROUPS || {};
    const st = Object.assign({ mode: 'browse', group: '' }, SD.store.get('en-sayit', {}));
    const save = () => SD.store.set('en-sayit', st);
    app.append(h('section', { class: 'hero' },
      h('h1', null, '🇮🇳→🇬🇧 Say it in ', h('em', null, 'English')),
      h('p', { class: 'lead' }, `${all.length} sentences you often think in Hindi at work. See the natural English, the word-by-word mistake to avoid, and why. Then practise: see the Hindi, say the English.`),
      h('p', { class: 'hi-m', lang: 'hi' }, h('span', { class: 'hi-tag' }, 'हिंदी में'), ' हिंदी में सोचते हो? यहाँ देखो अंग्रेज़ी में सही कैसे कहते हैं — और शब्द-दर-शब्द अनुवाद की आम ग़लती क्या है।')));
    const chip = (k, label) => h('button', { class: 'fchip' + (st.group === k ? ' on' : ''), type: 'button', onclick: () => { st.group = k; save(); paint(); } }, label);
    const modeBtn = (k, label) => h('button', { class: 'tab' + (st.mode === k ? ' on' : ''), type: 'button', onclick: () => { st.mode = k; save(); paint(); } }, label);
    const head = h('div'), body = h('div');
    app.append(head, body);
    const paint = () => {
      head.innerHTML = ''; body.innerHTML = '';
      head.append(h('div', { class: 'tabs' }, modeBtn('browse', '📖 Browse'), modeBtn('practise', '🎯 Practise')),
        h('div', { class: 'chipset', style: { margin: '10px 0' } }, chip('', 'All'), Object.entries(G).map(([k, [e, t, hi]]) => chip(k, `${e} ${t} · ${hi}`))));
      const list = all.filter((x) => !st.group || x.g === st.group);
      if (st.mode === 'practise') { practise(body, list); return; }
      Object.entries(G).filter(([k]) => !st.group || k === st.group).forEach(([k, [e, t, hi]]) => {
        const xs = list.filter((x) => x.g === k);
        if (xs.length) body.append(en.section(`${e} ${t} · ${hi}`, null, h('div', { class: 'sayit-grid' }, xs.map(card))));
      });
    };
    paint();
  };
})(window.SD);
