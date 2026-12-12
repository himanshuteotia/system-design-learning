// 🎧 Listen & understand (#/hear): short work voice messages (voicemail, call, stand-up, announcement) in
// different accents. Listen WITHOUT the text, answer two questions about the details (time, number, name,
// action), then read the transcript with the answers marked, a Hindi summary, and replay slowly.
// Plus a 🔢 numbers & times ear drill (fifteen / fifty, 3:13 / 3:30, the 13th / the 30th…).
// Message: { id, e, kind, who, lang, text, hi, qs: [[question, [options], rightIndex, keyText]] }.
// State: SD.store 'en-hear' = { id: score } (best score per message).
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const ACC = { 'en-US': '🇺🇸 US', 'en-GB': '🇬🇧 UK', 'en-IN': '🇮🇳 India', 'en-AU': '🇦🇺 Australia' };
  en.HEAR = [
    { id: 'vm-deploy', e: '📞', kind: 'Voicemail', who: 'Sara, release manager', lang: 'en-GB',
      text: 'Hi, it’s Sara. Quick one about tonight’s deployment. We’re moving it from eight to nine thirty, because the database team needs more time for the backup. Can you be online at nine fifteen to check the dashboards? Thanks.',
      hi: 'सारा: आज रात का डिप्लॉयमेंट 8 से 9:30 कर दिया है, क्योंकि डेटाबेस टीम को बैकअप के लिए समय चाहिए। 9:15 पर ऑनलाइन आकर डैशबोर्ड देखना।',
      qs: [['What is the new deployment time?', ['8:00', '9:30', '9:15'], 1, 'nine thirty'], ['When should you be online?', ['9:15', '8:30', '9:50'], 0, 'nine fifteen']] },
    { id: 'call-outage', e: '🚨', kind: 'Phone call', who: 'Ravi, on-call engineer', lang: 'en-IN',
      text: 'Hello, this is Ravi. The payment service has been down for about fifteen minutes. Around forty percent of customers are seeing errors. I think it’s the new config, so I’m rolling back now. I’ll call you again in ten minutes.',
      hi: 'रवि: पेमेंट सर्विस लगभग 15 मिनट से डाउन है, करीब 40% ग्राहकों को एरर दिख रहा है। शायद नया config है, rollback कर रहा है। 10 मिनट में फिर कॉल करेगा।',
      qs: [['How long has the service been down?', ['50 minutes', '15 minutes', '5 minutes'], 1, 'fifteen minutes'], ['What is Ravi doing now?', ['Restarting the server', 'Rolling back the config', 'Calling the client'], 1, 'rolling back']] },
    { id: 'su-priya', e: '🗓️', kind: 'Stand-up', who: 'Priya, DBA', lang: 'en-US',
      text: 'Yesterday I upgraded the staging database and fixed two slow queries. Today I’m going to test the backup restore. I’m blocked on access to the production logs, so I’ve asked the security team.',
      hi: 'प्रिया: कल स्टेजिंग डेटाबेस अपग्रेड किया और दो धीमी queries ठीक कीं। आज बैकअप रिस्टोर टेस्ट करेगी। प्रोडक्शन लॉग्स के एक्सेस पर अटकी है, सिक्योरिटी टीम से माँगा है।',
      qs: [['What will Priya do today?', ['Upgrade the database', 'Test the backup restore', 'Fix slow queries'], 1, 'test the backup restore'], ['What is she blocked on?', ['Access to production logs', 'A code review', 'A slow query'], 0, 'access to the production logs']] },
    { id: 'ann-office', e: '📢', kind: 'Announcement', who: 'Facilities team', lang: 'en-AU',
      text: 'Good morning, everyone. Please note that the office will be closed on Friday the thirteenth for electrical work. The VPN will stay available, so please work from home that day. Normal hours return on Monday.',
      hi: 'सुविधा टीम: शुक्रवार 13 तारीख़ को बिजली के काम के लिए ऑफ़िस बंद रहेगा। VPN चालू रहेगा, उस दिन घर से काम करें। सोमवार से सामान्य।',
      qs: [['Which date is the office closed?', ['Friday the 30th', 'Friday the 13th', 'Thursday the 13th'], 1, 'Friday the thirteenth'], ['What should you do that day?', ['Take a day off', 'Work from home', 'Come in later'], 1, 'work from home']] },
    { id: 'vm-client', e: '💼', kind: 'Voicemail', who: 'Maria, client', lang: 'en-US',
      text: 'Hi, this is Maria from Northwind. We’ve checked the invoice, and the amount should be four thousand two hundred, not four thousand seven hundred. Could you send a corrected invoice by Wednesday? Thank you.',
      hi: 'मारिया (क्लाइंट): इनवॉइस की रक़म 4,200 होनी चाहिए, 4,700 नहीं। बुधवार तक सही इनवॉइस भेजो।',
      qs: [['What is the correct amount?', ['4,700', '4,200', '2,400'], 1, 'four thousand two hundred'], ['When does she need the new invoice?', ['By Wednesday', 'By Monday', 'Today'], 0, 'by Wednesday']] },
    { id: 'call-review', e: '👀', kind: 'Teams call', who: 'Tom, developer', lang: 'en-GB',
      text: 'Hey, it’s Tom. I’ve opened a pull request for the login fix. It’s quite small, only about thirty lines. Could you review it before lunch? The release is at two, so we don’t have much time.',
      hi: 'टॉम: लॉगिन फ़िक्स का PR खोला है, लगभग 30 लाइनें। लंच से पहले रिव्यू कर दो, रिलीज़ 2 बजे है।',
      qs: [['How big is the pull request?', ['About 13 lines', 'About 30 lines', 'About 300 lines'], 1, 'thirty lines'], ['When is the release?', ['At 12', 'At 2', 'At 10'], 1, 'at two']] },
    { id: 'su-kiran', e: '🗓️', kind: 'Stand-up', who: 'Kiran, cloud engineer', lang: 'en-IN',
      text: 'Yesterday I cleaned up the old Docker images and saved about sixty gigabytes. Today I’ll set up alerts for the new cluster. No blockers from my side.',
      hi: 'किरण: कल पुरानी Docker images साफ़ कीं, लगभग 60 GB बचाया। आज नए क्लस्टर के अलर्ट सेट करेगा। कोई रुकावट नहीं।',
      qs: [['How much space did Kiran save?', ['16 GB', '60 GB', '6 GB'], 1, 'sixty gigabytes'], ['Does Kiran have blockers?', ['Yes, access', 'No', 'Yes, a review'], 1, 'No blockers']] },
    { id: 'vm-hr', e: '🌴', kind: 'Voicemail', who: 'Linda, HR', lang: 'en-AU',
      text: 'Hi, Linda from HR here. Your leave for the eighteenth and nineteenth is approved. Just a reminder: please update your status in the calendar and add an out-of-office message. Have a lovely break.',
      hi: 'लिंडा (HR): 18 और 19 तारीख़ की छुट्टी मंज़ूर है। कैलेंडर में स्टेटस और out-of-office मैसेज लगा देना।',
      qs: [['Which days is your leave?', ['The 8th and 9th', 'The 18th and 19th', 'The 80th and 90th'], 1, 'eighteenth and nineteenth'], ['What should you add?', ['An out-of-office message', 'A new password', 'A ticket'], 0, 'an out-of-office message']] },
    { id: 'call-cost', e: '💸', kind: 'Phone call', who: 'Anil, manager', lang: 'en-IN',
      text: 'Hi, Anil here. Finance asked about the cloud bill. It went up by twelve percent last month. Can you find the main reason and send me two or three ideas to save money before the review on Thursday?',
      hi: 'अनिल: क्लाउड बिल पिछले महीने 12% बढ़ा। मुख्य वजह ढूँढो और गुरुवार की review से पहले पैसे बचाने के 2-3 आइडिया भेजो।',
      qs: [['How much did the bill go up?', ['12%', '20%', '2%'], 0, 'twelve percent'], ['What does Anil want before Thursday?', ['A new budget', 'Two or three ideas to save money', 'A meeting with finance'], 1, 'two or three ideas to save money']] },
    { id: 'ann-security', e: '🔐', kind: 'Announcement', who: 'Security team', lang: 'en-US',
      text: 'This is a reminder from the security team. All passwords must be changed by the end of the month. Your new password needs at least fourteen characters. If you need help, open a ticket with the service desk.',
      hi: 'सिक्योरिटी टीम: महीने के अंत तक सबको पासवर्ड बदलना है। नया पासवर्ड कम से कम 14 अक्षर का हो। मदद के लिए सर्विस डेस्क पर टिकट खोलो।',
      qs: [['How long must the new password be?', ['At least 40 characters', 'At least 14 characters', 'At least 4 characters'], 1, 'fourteen characters'], ['What is the deadline?', ['The end of the week', 'The end of the month', 'Tomorrow'], 1, 'the end of the month']] },
    { id: 'call-vendor', e: '📦', kind: 'Teams call', who: 'Sam, vendor support', lang: 'en-GB',
      text: 'Hello, Sam from Contoso support. We’ve found the cause of your storage issue. A firmware update will fix it. We can install it on Saturday between six and eight in the morning. Does that work for you?',
      hi: 'सैम (वेंडर): स्टोरेज की दिक्कत की वजह मिल गई। firmware update से ठीक होगी। शनिवार सुबह 6 से 8 के बीच इंस्टॉल कर सकते हैं।',
      qs: [['What will fix the issue?', ['A new disk', 'A firmware update', 'A restart'], 1, 'a firmware update'], ['When can they install it?', ['Saturday, 6 to 8 am', 'Sunday, 6 to 8 pm', 'Saturday, 8 to 10 am'], 0, 'Saturday between six and eight in the morning']] },
    { id: 'su-sara', e: '🗓️', kind: 'Stand-up', who: 'Sara, release manager', lang: 'en-GB',
      text: 'Yesterday I finished the release notes. Today I’m meeting the client at eleven to agree on the date. My only blocker is that the QA sign-off is still missing.',
      hi: 'सारा: कल रिलीज़ नोट्स पूरे किए। आज 11 बजे क्लाइंट से तारीख़ तय करने के लिए मिलेगी। रुकावट: QA की मंज़ूरी अभी बाक़ी है।',
      qs: [['When is Sara meeting the client?', ['At 7', 'At 11', 'At 12'], 1, 'at eleven'], ['What is her blocker?', ['The QA sign-off is missing', 'The client is late', 'The release notes'], 0, 'the QA sign-off is still missing']] },
  ];
  // 🔢 pairs that sound alike: [what is said, the other option]
  en.HEAR_NUMS = [['fifteen', 'fifty'], ['thirteen', 'thirty'], ['fourteen', 'forty'], ['sixteen', 'sixty'], ['seventeen', 'seventy'], ['eighteen', 'eighty'], ['nineteen', 'ninety'],
    ['three thirteen', 'three thirty'], ['a quarter to five', 'a quarter past five'], ['half past two', 'two thirty-five'], ['the thirteenth', 'the thirtieth'], ['two hundred and fifty', 'two thousand five hundred'], ['nought point five', 'five'], ['nine fifteen', 'nine fifty']];
  const NUMSHOW = { fifteen: '15', fifty: '50', thirteen: '13', thirty: '30', fourteen: '14', forty: '40', sixteen: '16', sixty: '60', seventeen: '17', seventy: '70', eighteen: '18', eighty: '80', nineteen: '19', ninety: '90', 'three thirteen': '3:13', 'three thirty': '3:30', 'a quarter to five': '4:45', 'a quarter past five': '5:15', 'half past two': '2:30', 'two thirty-five': '2:35', 'the thirteenth': '13th', 'the thirtieth': '30th', 'two hundred and fifty': '250', 'two thousand five hundred': '2,500', 'nought point five': '0.5', five: '5', 'nine fifteen': '9:15', 'nine fifty': '9:50' };

  // 📧 spelling on calls: hear an email / ticket ID / server name spelled out, type it.
  // { show: what to type, say: how people say it on a call }
  en.HEAR_SPELL = [
    { show: 'ravi.kumar@contoso.com', say: 'r, a, v, i, dot, kumar, k, u, m, a, r, at contoso dot com' },
    { show: 'sara_khan@northwind.io', say: 'sara, s, a, r, a, underscore, khan, k, h, a, n, at northwind dot i o' },
    { show: 'INC-4072', say: 'i, n, c, dash, four, oh, seven, two' },
    { show: 'CHG-1550', say: 'c, h, g, dash, one, double five, oh' },
    { show: 'prod-db-03', say: 'prod, dash, d, b, dash, zero, three' },
    { show: 'tom.lee@fabrikam.net', say: 'tom, t, o, m, dot, lee, l, e, e, at fabrikam, f, a, b, r, i, k, a, m, dot net' },
    { show: '10.0.4.25', say: 'ten, dot, zero, dot, four, dot, twenty-five' },
    { show: 'JIRA-889', say: 'jira, j, i, r, a, dash, double eight, nine' },
    { show: 'api-gw-eu-west', say: 'a, p, i, dash, g, w, dash, e, u, dash, west' },
    { show: 'priya.n@contoso.com', say: 'priya, p, r, i, y, a, dot, n for November, at contoso dot com' },
    { show: 'v2.14.3', say: 'version two point fourteen point three. v, two, dot, fourteen, dot, three' },
    { show: 'KB0012345', say: 'k, b, double oh, one, two, three, four, five' },
  ];
  const SPELL_RULES = [
    ['.', '“dot” in emails and web addresses (not “point”) — but “point” in numbers and versions: 2.5 = two point five'],
    ['@', '“at”'], ['_', '“underscore”'], ['-', '“dash” or “hyphen”'], ['/', '“slash”'],
    ['0', '“zero” — or “oh” in phone numbers and ticket IDs'], ['55', '“double five” (UK, India) or “five five” (US)'],
    ['N', 'unclear letter? use a word: “N for November”, “M for Mike”, “B for Bravo”'],
  ];
  const NATO = 'Alpha Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu'.split(' ');
  function spellDrill(root) {
    const items = en.shuffle(en.HEAR_SPELL).slice(0, 6);
    let i = 0, good = 0;
    const box = h('div', { class: 'card hear-card' });
    root.append(box);
    const clean = (t) => String(t).toLowerCase().replace(/\s+/g, '');
    const show = () => {
      box.innerHTML = '';
      if (i >= items.length) {
        en.stat('hear-spell', good, items.length); if (good) en.xp.add(good * 2);
        box.append(h('div', { class: 'quiz-done' }, h('div', { class: 'quiz-score' }, `${good} / ${items.length}`), h('p', null, good >= items.length - 1 ? '🏆 You can take down any email or ticket number!' : 'Listen with 🐢 slow and write each piece as you hear it.'),
          h('button', { class: 'btn primary', type: 'button', onclick: () => { root.innerHTML = ''; spellDrill(root); } }, '↻ New round')));
        return;
      }
      const it = items[i];
      const inp = h('input', { class: 'fill-in', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'Type what you hear…', style: { width: '100%' } });
      const fb = h('div');
      let done = false;
      const check = () => {
        if (done || !inp.value.trim()) return; done = true;
        const ok = clean(inp.value) === clean(it.show); if (ok) good++;
        inp.classList.add(ok ? 'right' : 'wrong'); inp.disabled = true;
        fb.append(h('div', { class: 'prac-why ' + (ok ? 'good' : 'bad') }, ok ? '✅ Exactly right!' : h('span', null, '❌ It was ', h('b', null, it.show)),
          h('div', { class: 'small muted' }, 'How it was said: “', it.say, '”'),
          h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; show(); } }, i === items.length - 1 ? 'See score' : 'Next →')));
      };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
      box.append(h('div', { class: 'prac-head' }, h('span', { class: 'mini-title' }, `📧 Write it down · ${i + 1} / ${items.length}`), h('span', { class: 'muted small' }, `score ${good}`)),
        h('div', { class: 'w-row' }, h('button', { class: 'btn', type: 'button', onclick: () => en.say(it.say, { rate: 0.9 }) }, '🔊 Play'), h('button', { class: 'btn', type: 'button', onclick: () => en.say(it.say, { rate: 0.65 }) }, '🐢 Slowly')),
        inp, h('div', { class: 'w-row' }, h('button', { class: 'btn primary', type: 'button', onclick: check }, 'Check')), fb);
      setTimeout(() => { en.say(it.say, { rate: 0.9 }); inp.focus(); }, 300);
    };
    show();
  }

  const load = () => SD.store.get('en-hear', {});
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  // the transcript with each answer’s key words marked
  const marked = (m) => m.qs.reduce((html, q) => html.replace(new RegExp(q[3].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), (x) => `<mark>${x}</mark>`), esc(m.text));

  // one message: listen (no text) → questions → transcript. onDone(score) when the answers are checked.
  en.hearTask = (root, m, onDone, nextLabel) => {
    let plays = 0;
    const playBtn = h('button', { class: 'btn primary big-btn', type: 'button' }, '▶️ Play the message');
    const slowBtn = h('button', { class: 'btn', type: 'button' }, '🐢 Slower');
    const play = (rate) => { plays++; playBtn.textContent = '🔊 Playing…'; en.say(m.text, { lang: m.lang, rate }).then(() => { playBtn.textContent = '▶️ Play again'; }); };
    playBtn.addEventListener('click', () => play(1));
    slowBtn.addEventListener('click', () => play(0.75));
    const answers = m.qs.map(() => null);
    const qBox = h('div', { class: 'hear-qs' }, m.qs.map(([q, opts], k) => h('div', { class: 'hear-q' }, h('b', null, `${k + 1}. ${q}`),
      h('div', { class: 'w-row' }, opts.map((o, i) => h('button', { class: 'btn', type: 'button', onclick: (ev) => { answers[k] = i; ev.target.parentNode.querySelectorAll('.btn').forEach((b) => b.classList.toggle('on', b === ev.target)); } }, o))))));
    const out = h('div');
    const check = h('button', { class: 'btn primary', type: 'button', onclick: () => {
      if (!plays) { en.toast('Play the message first 🎧'); return; }
      if (answers.some((a) => a == null)) { en.toast('Answer both questions first.'); return; }
      check.remove();
      const score = m.qs.filter((q, k) => answers[k] === q[2]).length;
      qBox.querySelectorAll('.hear-q').forEach((d, k) => d.querySelectorAll('.btn').forEach((b, i) => { b.disabled = true; if (i === m.qs[k][2]) b.classList.add('right'); else if (i === answers[k]) b.classList.add('wrong'); }));
      const best = load(); best[m.id] = Math.max(best[m.id] || 0, score); SD.store.set('en-hear', best);
      if (score) en.xp.add(score * 2);
      en.stat('hear', score, m.qs.length); en.mark('listen');
      out.append(h('div', { class: 'prac-why ' + (score === m.qs.length ? 'good' : 'bad') }, score === m.qs.length ? '✅ You understood the details!' : `${score} of ${m.qs.length} right. Read the message, then listen once more — can you hear the marked words now?`),
        h('div', { class: 'mini-title' }, '📄 What they said (the answers are marked)'),
        h('div', { class: 'hear-text' }, en.spk(m.text, { slow: true }), h('span', { html: marked(m) })),
        en.hiTextLine ? en.hiTextLine(m.hi) : null,
        // 🗣️ shadowing: say each sentence right after the speaker, same speed and melody
        h('details', { class: 'hear-shadow' }, h('summary', null, '🗣️ Shadow it — say each sentence like the speaker'),
          h('p', { class: 'small muted' }, 'The flag button plays the sentence in the speaker’s accent; the 🔊 / 🐢 inside play it in your usual voice. Then say it at the same speed — the mic shows which words were clear.'),
          m.text.split(/(?<=[.!?])\s+/).map((snt) => h('div', { class: 'hear-sh-row' },
            h('button', { class: 'btn small-btn', type: 'button', title: 'Hear it in the speaker’s accent', onclick: () => en.say(snt, { lang: m.lang }) }, (ACC[m.lang] || '🔊').split(' ')[0], ' 🔊'),
            en.speakCheck(snt, (p) => { en.mark('speak'); if (p >= 70) en.xp.add(1); })))),
        h('p', { class: 'small muted' }, `You played it ${plays} time${plays === 1 ? '' : 's'}. Native listeners also replay voice messages — the goal is to need it less over time.`),
        onDone ? h('div', { class: 'w-row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => onDone(score) }, nextLabel || 'Next message →')) : null);
    } }, '✅ Check my answers');
    root.append(h('div', { class: 'card hear-card' },
      h('div', { class: 'w-row', style: { justifyContent: 'space-between' } }, h('span', null, m.e, ' ', h('b', null, m.kind), ' · ', m.who), h('span', { class: 'small muted' }, ACC[m.lang] || '')),
      h('p', { class: 'small muted' }, 'Listen first — no text yet. Then answer the questions.'),
      h('div', { class: 'w-row' }, playBtn, slowBtn), qBox, h('div', { class: 'w-row' }, check), out));
  };

  // 🔢 numbers & times drill: hear one of a pair, choose it
  function numDrill(root) {
    const rounds = en.shuffle(en.HEAR_NUMS).slice(0, 8).map((p) => { const say = Math.random() < 0.5 ? p[0] : p[1]; return { p: en.shuffle(p), say }; });
    let i = 0, good = 0;
    const box = h('div', { class: 'card snd-quiz' });
    root.append(box);
    const show = () => {
      box.innerHTML = '';
      if (i >= rounds.length) {
        en.stat('hear-numbers', good, rounds.length); if (good) en.xp.add(good);
        box.append(h('div', { class: 'quiz-done' }, h('div', { class: 'quiz-score' }, `${good} / ${rounds.length}`),
          h('p', null, good >= rounds.length - 1 ? '🏆 Great ears for numbers!' : 'Tip: in “fifteen” the stress is at the END (fif-TEEN); in “fifty” at the START (FIF-ty).'),
          h('button', { class: 'btn primary', type: 'button', onclick: () => { root.innerHTML = ''; numDrill(root); } }, '↻ New round')));
        return;
      }
      const r = rounds[i];
      let done = false;
      const fb = h('div');
      box.append(h('div', { class: 'prac-head' }, h('span', { class: 'mini-title' }, `🔢 Which did you hear? · ${i + 1} / ${rounds.length}`), h('span', { class: 'muted small' }, `score ${good}`)),
        h('div', { class: 'w-row' }, en.spk(r.say, { big: true }), en.spk(r.say, { slow: true })),
        h('div', { class: 'w-row' }, r.p.map((w) => h('button', { class: 'btn big-btn', type: 'button', onclick: (ev) => {
          if (done) return; done = true;
          const ok = w === r.say; if (ok) good++;
          ev.target.classList.add(ok ? 'right' : 'wrong');
          fb.append(h('div', { class: 'prac-why ' + (ok ? 'good' : 'bad') }, ok ? '✅ Right!' : `❌ It was “${NUMSHOW[r.say] || r.say}”. Listen to both:`,
            h('div', { class: 'w-row' }, r.p.map((x) => h('span', null, en.spk(x), ' ', NUMSHOW[x] || x))),
            h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; show(); } }, i === rounds.length - 1 ? 'See score' : 'Next →')));
        } }, NUMSHOW[w] || w))), fb);
      setTimeout(() => en.say(r.say), 300);
    };
    show();
  }

  SD.pages.hear = (app, id) => {
    const best = load();
    app.append(h('section', { class: 'hero' },
      h('h1', null, '🎧 Listen & ', h('em', null, 'understand')),
      h('p', { class: 'lead' }, 'Real work voice messages — a voicemail, a call, a stand-up, an announcement — in different accents. Listen without the text, answer two questions about the details, then read what they said.'),
      h('p', { class: 'hi-m', lang: 'hi' }, h('span', { class: 'hi-tag' }, 'हिंदी में'), ' पहले बिना पढ़े सुनो, फिर समय, संख्या, नाम जैसे ज़रूरी हिस्सों के सवालों के जवाब दो। फिर लिखा हुआ पढ़ो — जवाब वाले शब्द marked होंगे।')));
    const numBox = h('div');
    app.append(h('div', { class: 'card' }, h('h3', null, '🔢 Numbers & times — the hardest part'), h('p', { class: 'small' }, 'fifteen or fifty? 3:13 or 3:30? the 13th or the 30th? Hear one and choose it. 8 quick rounds.'),
      h('button', { class: 'btn primary', type: 'button', onclick: (ev) => { ev.target.remove(); numDrill(numBox); } }, '▶️ Start the numbers drill'), numBox));
    // 📧 emails, IDs and spelling on calls
    const spBox = h('div');
    app.append(h('div', { class: 'card section' }, h('h3', null, '📧 Emails, ticket IDs & spelling on calls'),
      h('p', { class: 'small' }, 'On calls you must take down emails, ticket numbers and server names — and say yours clearly.'),
      h('div', { class: 'spell-rules' }, SPELL_RULES.map(([k, v]) => h('div', null, h('b', { class: 'spell-k' }, k), ' ', v))),
      en.hiTextLine ? en.hiTextLine('ईमेल में “.” को “dot” बोलते हैं, “point” नहीं (point सिर्फ़ संख्या में: 2.5)। मुश्किल अक्षर के लिए शब्द बोलो: “N for November”।') : null,
      h('details', null, h('summary', null, '🔤 The phone alphabet (tap a word to hear it)'),
        h('div', { class: 'chipset' }, NATO.map((w) => h('button', { class: 'fchip', type: 'button', onclick: () => en.say(w) }, h('b', null, w[0]), ' ', w)))),
      h('button', { class: 'btn primary', type: 'button', onclick: (ev) => { ev.target.remove(); spellDrill(spBox); } }, '▶️ Practise: hear it, write it down (6)'), spBox));

    let i = Math.max(0, en.HEAR.findIndex((x) => x.id === id));
    if (!id) { const n = en.HEAR.findIndex((x) => best[x.id] == null); i = n < 0 ? 0 : n; }
    const nav = h('div', { class: 'chipset section' });
    const stage = h('div');
    const show = () => {
      nav.innerHTML = ''; stage.innerHTML = '';
      const b = load();
      en.HEAR.forEach((x, k) => nav.append(h('button', { class: 'fchip' + (k === i ? ' on' : ''), type: 'button', onclick: () => { i = k; show(); } }, b[x.id] != null ? (b[x.id] === x.qs.length ? '✓ ' : '◐ ') : '', x.e, ' ', x.who.split(',')[0])));
      en.hearTask(stage, en.HEAR[i], () => { i = (i + 1) % en.HEAR.length; show(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    };
    app.append(h('div', { class: 'mini-title section' }, `🎧 Voice messages · ${Object.keys(best).filter((k) => en.HEAR.some((x) => x.id === k)).length} of ${en.HEAR.length} done`), nav, stage);
    show();
    SD.onLeave(() => en.stopSpeech());
  };
})(window.SD);
