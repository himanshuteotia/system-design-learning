// 🗓️ Stand-up builder (#/standup): tap what you did yesterday, what you will do today and what blocks you —
// it builds a correct stand-up update (past simple → going to / will → present for blockers) that you can hear,
// say, check, copy and save. 🎯 Practise: see the Hindi (कल … किया / आज … करना है), say the English.
// Task: { base: 'upgrade the staging cluster', past, pp?, hi: Hindi object + verb noun, f?: feminine → की }.
// State: SD.store 'en-standup' = { y: [i], t: [i], b: [i] } (last selection).
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  en.STANDUP_TASKS = [
    { base: 'upgrade the staging cluster', past: 'upgraded the staging cluster', hi: 'स्टेजिंग क्लस्टर अपग्रेड' },
    { base: 'fix the failing pipeline', past: 'fixed the failing pipeline', hi: 'फ़ेल हो रही पाइपलाइन ठीक', f: true },
    { base: 'review Sara’s pull request', past: 'reviewed Sara’s pull request', hi: 'सारा का पुल रिक्वेस्ट रिव्यू' },
    { base: 'deploy the new release to production', past: 'deployed the new release to production', hi: 'नया रिलीज़ प्रोडक्शन पर डिप्लॉय' },
    { base: 'set up alerts for the payment service', past: 'set up alerts for the payment service', hi: 'पेमेंट सर्विस के लिए अलर्ट सेट अप' },
    { base: 'investigate the high CPU alert', past: 'investigated the high CPU alert', hi: 'हाई CPU अलर्ट की जाँच', f: true },
    { base: 'update the Terraform modules', past: 'updated the Terraform modules', hi: 'Terraform मॉड्यूल अपडेट' },
    { base: 'migrate the database to the new server', past: 'migrated the database to the new server', hi: 'डेटाबेस नए सर्वर पर माइग्रेट' },
    { base: 'write the runbook for the backup job', past: 'wrote the runbook for the backup job', pp: 'written the runbook for the backup job', hi: 'बैकअप जॉब की रनबुक तैयार', f: true },
    { base: 'clean up old Docker images', past: 'cleaned up old Docker images', hi: 'पुरानी Docker इमेज की सफ़ाई', f: true },
    { base: 'renew the SSL certificates', past: 'renewed the SSL certificates', hi: 'SSL सर्टिफ़िकेट रिन्यू' },
    { base: 'test the backup restore', past: 'tested the backup restore', hi: 'बैकअप रिस्टोर टेस्ट' },
    { base: 'rotate the API keys', past: 'rotated the API keys', hi: 'API keys रोटेट' },
    { base: 'join the incident review', past: 'joined the incident review', hi: 'इंसिडेंट रिव्यू मीटिंग जॉइन', f: true },
    { base: 'document the new deployment process', past: 'documented the new deployment process', hi: 'नई डिप्लॉयमेंट प्रक्रिया का डॉक्यूमेंटेशन' },
    { base: 'help the QA team with the test environment', past: 'helped the QA team with the test environment', hi: 'QA टीम की टेस्ट एनवायरनमेंट में मदद', f: true },
  ];
  en.STANDUP_BLOCKERS = [
    { e: 'I’m waiting for firewall access from the network team.', hi: 'नेटवर्क टीम से फ़ायरवॉल एक्सेस का इंतज़ार है।' },
    { e: 'I’m blocked by the failing integration tests.', hi: 'इंटीग्रेशन टेस्ट फ़ेल होने से काम रुका हुआ है।' },
    { e: 'I need a review on my pull request.', hi: 'मेरे पुल रिक्वेस्ट पर रिव्यू चाहिए।' },
    { e: 'I’m waiting for the client to confirm the release date.', hi: 'क्लाइंट से रिलीज़ की तारीख़ पक्की होने का इंतज़ार है।' },
    { e: 'I still don’t have access to the production logs.', hi: 'प्रोडक्शन लॉग्स का एक्सेस अभी तक नहीं मिला है।' },
    { e: 'The staging environment has been down since this morning.', hi: 'स्टेजिंग एनवायरनमेंट सुबह से डाउन है।' },
  ];

  const list = (xs) => (xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]);
  // the update, in correct tenses: past simple for yesterday, going to / will for today
  en.standupText = (yI, tI, bI) => {
    const T = en.STANDUP_TASKS, B = en.STANDUP_BLOCKERS, out = [];
    if (yI.length) out.push(`Yesterday I ${list(yI.map((i) => T[i].past))}.`);
    if (tI.length) {
      const [first, ...rest] = tI.map((i) => T[i].base);
      out.push(`Today I’m going to ${first}` + (rest.length ? `, and then I’ll ${list(rest)}.` : '.'));
    }
    if (bI.length) { bI.forEach((i) => out.push(B[i].e)); out.push('Could someone help me with this after the stand-up?'); }
    else if (yI.length || tI.length) out.push('I have no blockers.');
    return out.join(' ');
  };

  // practice items for the Say-it trainer: Hindi → English, with the typical tense mistake
  en.standupItems = () => en.STANDUP_TASKS.flatMap((t) => [
    { h: `कल मैंने ${t.hi} ${t.f ? 'की' : 'किया'}।`, e: `Yesterday I ${t.past}.`, x: `Yesterday I have ${t.pp || t.past}.`, w: 'Yesterday (a finished time) → past simple, not have + done.' },
    { h: `आज मुझे ${t.hi} ${t.f ? 'करनी' : 'करना'} है।`, e: `Today I will ${t.base}.`, x: t.past !== t.base ? `Today I will ${t.past}.` : undefined, w: 'Today’s plan → I will / I’m going to + base verb.' },
  ]).concat(en.STANDUP_BLOCKERS.map((b) => ({ h: b.hi, e: b.e, w: 'Blockers: I’m waiting for… / I’m blocked by… / I need…' })));

  SD.pages.standup = (app) => {
    const T = en.STANDUP_TASKS, B = en.STANDUP_BLOCKERS;
    const st = Object.assign({ y: [], t: [], b: [] }, SD.store.get('en-standup', {}));
    const save = () => SD.store.set('en-standup', st);
    app.append(h('section', { class: 'hero' },
      h('h1', null, '🗓️ Stand-up ', h('em', null, 'builder')),
      h('p', { class: 'lead' }, 'Your daily stand-up in clear English. Tap what you did, what you will do and what blocks you. It builds the update with the right tenses — then say it out loud before the meeting.'),
      h('p', { class: 'hi-m', lang: 'hi' }, h('span', { class: 'hi-tag' }, 'हिंदी में'), ' कल क्या किया (past: fixed), आज क्या करोगे (will / going to + fix), कहाँ अटके हो (I’m waiting for…) — टैप करो, साइट सही अंग्रेज़ी बना देगी।')));

    const tense = h('div', { class: 'card su-tense' },
      h('div', { class: 'r-label' }, '🧠 The three tenses of a stand-up'),
      h('div', null, '✅ ', h('b', null, 'Yesterday'), ' → past simple: I ', h('b', null, 'fixed'), ' / I ', h('b', null, 'wrote'), ' (never “I have fixed yesterday”)'),
      h('div', null, '🎯 ', h('b', null, 'Today'), ' → I’m going to / I’ll + base verb: I’m going to ', h('b', null, 'fix'), ' / I’ll ', h('b', null, 'review')),
      h('div', null, '🚧 ', h('b', null, 'Blockers'), ' → now: I’m waiting for… / I’m blocked by… / I need…'));
    app.append(tense);

    const out = h('div', { class: 'card su-out' });
    const chips = (key, items, label) => h('div', { class: 'section' }, h('div', { class: 'mini-title' }, label),
      h('div', { class: 'chipset' }, items.map((txt, i) => h('button', { class: 'fchip' + (st[key].includes(i) ? ' on' : ''), type: 'button', onclick: (ev) => {
        st[key] = st[key].includes(i) ? st[key].filter((x) => x !== i) : st[key].concat(i).slice(-3);
        save(); ev.target.classList.toggle('on', st[key].includes(i));
        ev.target.parentNode.querySelectorAll('.fchip').forEach((c, k) => c.classList.toggle('on', st[key].includes(k)));
        paint();
      } }, txt))));
    app.append(chips('y', T.map((t) => t.past), '✅ Yesterday I… (choose up to 3)'),
      chips('t', T.map((t) => t.base), '🎯 Today I’m going to… (choose up to 3)'),
      chips('b', B.map((b) => b.e), '🚧 Blockers (or none)'), out);

    const paint = () => {
      out.innerHTML = '';
      const text = en.standupText(st.y, st.t, st.b);
      if (!text) { out.append(h('p', { class: 'muted' }, 'Tap a few tasks above — your update appears here.')); return; }
      const ta = h('textarea', { class: 'fix-in', rows: 4 }); ta.value = text;
      const res = h('div');
      out.append(h('div', { class: 'mini-title' }, '🗣️ Your stand-up update (you can edit it)'), ta,
        h('div', { class: 'w-row' },
          h('button', { class: 'btn', type: 'button', onclick: () => en.say(ta.value) }, '🔊 Hear it'),
          h('button', { class: 'btn', type: 'button', onclick: () => en.say(ta.value, { rate: 0.8 }) }, '🐢 Slowly'),
          h('button', { class: 'btn', type: 'button', onclick: (ev) => { if (navigator.clipboard) navigator.clipboard.writeText(ta.value); ev.target.textContent = '✓ Copied'; } }, '📋 Copy'),
          h('button', { class: 'btn', type: 'button', onclick: () => {
            res.innerHTML = '';
            const r = en.checkMessage ? en.checkMessage(ta.value) : { issues: [] };
            if (en.weak) en.weak.log(ta.value);
            res.append(r.issues.length ? h('ul', { class: 'mw-changes' }, r.issues.map((x) => h('li', null, h('b', null, '“', x.str.trim(), '”'), ' — ', x.msg, en.checkHiLine ? en.checkHiLine(x.msg) : null, en.checkLearnLink ? en.checkLearnLink(x.msg, x.cat) : null)))
              : h('p', { class: 'w-note good' }, '✅ No known mistakes. Now say it out loud!'));
          } }, '🩺 Check my edits'),
          en.myPhrases ? h('button', { class: 'btn', type: 'button', onclick: (ev) => { ta.value.split(/(?<=[.!?])\s+/).forEach((s) => en.myPhrases.add(s)); ev.target.textContent = '★ Saved to My phrases'; en.xp.add(2); } }, '☆ Save sentences') : null),
        res,
        h('div', { class: 'mini-title', style: { marginTop: '12px' } }, '🎙️ Rehearse: say it out loud'),
        en.speakCheck(text, (p) => { en.mark('speak'); en.mark('standup'); if (p >= 70) en.xp.add(3); }));
    };
    paint();

    const prac = h('div');
    app.append(en.section('🎯 Practise: from Hindi to stand-up English', null,
      h('p', { class: 'small muted' }, 'You see what you want to say in Hindi (कल … किया / आज … करना है). Say or type it in English — with the right tense.'),
      h('button', { class: 'btn primary', type: 'button', onclick: (ev) => { ev.target.remove(); if (en.sayitPractise) en.sayitPractise(prac, en.standupItems(), 'Stand-up English'); } }, '▶️ Start (8 sentences)'), prac));
  };
})(window.SD);
