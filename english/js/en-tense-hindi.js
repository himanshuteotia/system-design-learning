// 🇮🇳 From Hindi to English (#/fromhindi/<tense|prep|article>, widget 'hindi-map'; #/hinditense = tenses tab).
// Tenses, prepositions (से / में / पर / को / तक) and articles (a / an / the), starting from the Hindi you think in.
// Hindi speakers choose the English tense from the Hindi verb form they think in. This maps each Hindi form
// (करता हूँ, कर रहा हूँ, … से कर रहा हूँ, मैंने किया, कर दिया है …) to the English tense, with an office example
// and the typical word-by-word mistake. Row: { hp: Hindi form, when: Hindi “when”, tense, lesson, hx: Hindi
// example, e: right English, x: the common wrong English, d: another wrong option, w: why (English) }.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  en.TENSE_HI = [
    { hp: 'मैं करता हूँ', when: 'रोज़, आमतौर पर, हमेशा', tense: 'Present simple', lesson: 'core-pres-simple',
      hx: 'मैं रोज़ सुबह लॉग्स चेक करता हूँ।', e: 'I check the logs every morning.', x: 'I am checking the logs every morning.', d: 'I checked the logs every morning.', w: 'Habits and routines → present simple, not -ing.' },
    { hp: 'मैं कर रहा हूँ', when: 'अभी, इस समय', tense: 'Present continuous', lesson: 'core-pres-cont',
      hx: 'मैं अभी बिल्ड चेक कर रहा हूँ।', e: 'I’m checking the build right now.', x: 'I check the build right now.', d: 'I have checked the build right now.', w: 'Happening at this moment → am / is / are + -ing.' },
    { hp: 'मैं … से कर रहा हूँ', when: 'कब से — और अब भी चल रहा है', tense: 'Present perfect continuous', lesson: 'tense-pres-perf-cont',
      hx: 'मैं सुबह से इस बग पर काम कर रहा हूँ।', e: 'I’ve been working on this bug since this morning.', x: 'I am working on this bug since morning.', d: 'I worked on this bug since this morning.', w: 'Started in the past and still going → have been + -ing. The #1 Hindi-speaker mistake.' },
    { hp: 'मैं … साल से यहाँ हूँ', when: '“से” + अब भी सच (be / know / have)', tense: 'Present perfect', lesson: 'tense-pres-perf',
      hx: 'मैं इस टीम में दो साल से हूँ।', e: 'I’ve been in this team for two years.', x: 'I am in this team since two years.', d: 'I was in this team for two years.', w: 'State verbs (be, know, have) + “for / since” → have been / have known.' },
    { hp: 'मैंने कर दिया है', when: 'अभी-अभी पूरा, असर अब दिख रहा है', tense: 'Present perfect', lesson: 'tense-pres-perf',
      hx: 'मैंने टिकट अपडेट कर दिया है।', e: 'I’ve updated the ticket.', x: 'I have update the ticket.', d: 'I am updating the ticket.', w: 'Finished, but the result matters now, and no finished time → have + past participle.' },
    { hp: 'मैंने किया (कल / पिछले हफ़्ते)', when: 'बीता हुआ समय बताया गया है', tense: 'Past simple', lesson: 'tense-past-simple',
      hx: 'मैंने कल रिपोर्ट भेजी।', e: 'I sent the report yesterday.', x: 'I have sent the report yesterday.', d: 'I send the report yesterday.', w: 'A finished time (yesterday, last week, at 3 pm) → past simple, never have + done.' },
    { hp: 'मैंने अभी तक नहीं किया', when: 'अब तक नहीं हुआ', tense: 'Present perfect + yet', lesson: 'tense-pres-perf',
      hx: 'मैंने अभी तक PR रिव्यू नहीं किया है।', e: 'I haven’t reviewed the PR yet.', x: 'I didn’t review the PR till now.', d: 'I don’t review the PR yet.', w: 'Not done up to now → haven’t + past participle + yet.' },
    { hp: 'मैं कर रहा था', when: 'उस समय (बीच में कुछ और हुआ)', tense: 'Past continuous', lesson: 'tense-past-cont',
      hx: 'जब अलर्ट आया, मैं डिप्लॉय कर रहा था।', e: 'I was deploying when the alert came.', x: 'I deployed when the alert was coming.', d: 'I am deploying when the alert came.', w: 'A longer action in progress in the past → was / were + -ing.' },
    { hp: 'मैंने पहले ही कर दिया था', when: 'बीते समय से भी पहले', tense: 'Past perfect', lesson: 'tense-past-perf',
      hx: 'मीटिंग से पहले मैंने बग ठीक कर दिया था।', e: 'I had fixed the bug before the meeting.', x: 'I have fixed the bug before the meeting.', d: 'I fix the bug before the meeting.', w: 'Earlier than another past moment → had + past participle.' },
    { hp: 'मैं कर दूँगा', when: 'वादा, अभी लिया फ़ैसला', tense: 'Future: will', lesson: 'tense-future',
      hx: 'मैं आज शाम तक भेज दूँगा।', e: 'I’ll send it by this evening.', x: 'I will sent it by this evening.', d: 'I send it by this evening.', w: 'A promise or a decision you make now → will.' },
    { hp: 'हम करने वाले हैं', when: 'पहले से तय प्लान', tense: 'Future: going to', lesson: 'tense-future',
      hx: 'हम शुक्रवार को सर्वर बदलने वाले हैं।', e: 'We’re going to replace the server on Friday.', x: 'We are replace the server on Friday.', d: 'We replaced the server on Friday.', w: 'A plan already decided → be going to (or present continuous).' },
    { hp: 'जब … होगा, तब …', when: 'भविष्य की शर्त (when / if / once)', tense: 'Present after when / if', lesson: 'office-time-condition',
      hx: 'जब बिल्ड पूरा होगा, मैं बता दूँगा।', e: 'I’ll let you know when the build finishes.', x: 'I’ll let you know when the build will finish.', d: 'I let you know when the build finished.', w: 'After when / if / once / as soon as → present, even for the future.' },
    { hp: 'हो गया है', when: 'काम पूरा — करने वाला ज़रूरी नहीं', tense: 'Passive (present perfect)', lesson: 'tense-passive',
      hx: 'बग ठीक हो गया है।', e: 'The bug has been fixed.', x: 'The bug is fixed done.', d: 'The bug has fixed.', w: 'Who did it is not important → has been + past participle.' },
    { hp: 'मैं पहले … करता था', when: 'पुरानी आदत, अब नहीं', tense: 'used to', lesson: 'tense-used-to',
      hx: 'मैं पहले जावा में काम करता था।', e: 'I used to work in Java.', x: 'I am used to work in Java.', d: 'I use to work in Java.', w: 'A past habit that stopped → used to + base verb.' },
    { hp: 'मैं कर सकता हूँ', when: 'क्षमता या पेशकश', tense: 'can', lesson: 'tense-modals-ability',
      hx: 'मैं इसमें मदद कर सकता हूँ।', e: 'I can help with this.', x: 'I can able to help with this.', d: 'I can to help with this.', w: '“can” already means “be able to” — can + base verb, no “to”.' },
    { hp: 'मुझे करना है / करना पड़ेगा', when: 'ज़रूरी काम', tense: 'need to / have to', lesson: 'tense-modals-ability',
      hx: 'मुझे आज यह ठीक करना है।', e: 'I need to fix this today.', x: 'I must have to fix this today.', d: 'I am need to fix this today.', w: 'Something necessary → I need to / I have to + base verb.' },
  ];

  // से / में / पर / को / तक … → the English preposition (same row shape; `tense` holds the English word)
  en.PREP_HI = [
    { hp: 'से (समय का बिंदु)', when: 'सोमवार से, 9 बजे से, 2020 से', tense: 'since', lesson: 'core-prep-time',
      hx: 'मैं सोमवार से इस पर काम कर रहा हूँ।', e: 'I’ve been working on this since Monday.', x: 'I am working on this from Monday.', d: 'I’ve been working on this for Monday.', w: 'A starting point in time → since (with have been / have done).' },
    { hp: 'से (कितने समय से)', when: 'दो घंटे से, तीन दिन से', tense: 'for', lesson: 'core-prep-time',
      hx: 'सर्वर दो घंटे से डाउन है।', e: 'The server has been down for two hours.', x: 'The server is down since two hours.', d: 'The server has been down from two hours.', w: 'A length of time → for. “since” is only for a starting point.' },
    { hp: 'से (कहाँ से / किससे)', when: 'शुरुआत की जगह या भेजने वाला', tense: 'from', lesson: 'core-prep-place',
      hx: 'यह ईमेल क्लाइंट की तरफ़ से है।', e: 'This email is from the client.', x: 'This email is by the client side.', d: 'This email is since the client.', w: 'Where something starts or who sent it → from.' },
    { hp: 'से (पूछना / कहना)', when: 'उससे पूछा, उससे कहा', tense: '(no preposition)', lesson: 'fix-prepositions',
      hx: 'मैंने उससे स्टेटस पूछा।', e: 'I asked him about the status.', x: 'I asked from him the status.', d: 'I asked to him the status.', w: 'ask / tell + person, no preposition: ask him, tell her.' },
    { hp: 'से (तुलना)', when: '… से तेज़, … से बेहतर', tense: 'than', lesson: 'core-comparatives',
      hx: 'नया सर्वर पुराने से तेज़ है।', e: 'The new server is faster than the old one.', x: 'The new server is faster from the old one.', d: 'The new server is more fast than the old one.', w: 'Comparing two things → -er + than.' },
    { hp: 'से / के द्वारा (किसने किया)', when: 'passive में करने वाला', tense: 'by', lesson: 'tense-passive',
      hx: 'यह बग टॉम ने ठीक किया था (टॉम के द्वारा)।', e: 'This bug was fixed by Tom.', x: 'This bug was fixed from Tom.', d: 'This bug fixed by Tom.', w: 'Who did it, in a passive sentence → by.' },
    { hp: 'में (साल / महीना)', when: '2019 में, मार्च में', tense: 'in', lesson: 'core-prep-time',
      hx: 'मैंने 2019 में कंपनी जॉइन की।', e: 'I joined the company in 2019.', x: 'I joined the company on 2019.', d: 'I joined in the company at 2019.', w: 'Years, months, seasons → in. (join + company, no “in”.)' },
    { hp: 'में (कितनी देर में)', when: 'दस मिनट में (आगे)', tense: 'in', lesson: 'core-prep-time',
      hx: 'मैं दस मिनट में कॉल पर आता हूँ।', e: 'I’ll join the call in ten minutes.', x: 'I’ll join the call after ten minutes.', d: 'I’ll join the call on ten minutes.', w: 'Time from now → in ten minutes. “after ten minutes” sounds wrong here.' },
    { hp: 'को (दिन / तारीख)', when: 'सोमवार को, 5 मई को', tense: 'on', lesson: 'core-prep-time',
      hx: 'रिलीज़ 5 मई को है।', e: 'The release is on 5 May.', x: 'The release is at 5 May.', d: 'The release is in 5 May.', w: 'Days and dates → on.' },
    { hp: 'बजे (घड़ी का समय)', when: '3 बजे, 10:30 बजे', tense: 'at', lesson: 'core-prep-time',
      hx: 'कॉल 3 बजे है।', e: 'The call is at 3 pm.', x: 'The call is on 3 pm.', d: 'The call is in 3 pm.', w: 'Clock times → at.' },
    { hp: 'पर (काम कर रहा हूँ)', when: 'किसी टास्क / प्रोजेक्ट पर', tense: 'on', lesson: 'core-prep-place',
      hx: 'मैं नए फ़ीचर पर काम कर रहा हूँ।', e: 'I’m working on the new feature.', x: 'I’m working in the new feature.', d: 'I’m working at the new feature.', w: 'work on a task, a project, a bug.' },
    { hp: 'को (व्यक्ति — कॉल / ईमेल)', when: 'उसको कॉल करूँगा', tense: '(no preposition)', lesson: 'fix-prepositions',
      hx: 'मैं उसको कॉल करूँगा।', e: 'I’ll call him.', x: 'I’ll call to him.', d: 'I’ll call at him.', w: 'call / email / contact + person, no preposition.' },
    { hp: 'को (समझाना / भेजना)', when: 'उसको समझाओ, सारा को भेजा', tense: 'to', lesson: 'fix-prepositions',
      hx: 'कृपया उसको यह समझा दो।', e: 'Please explain it to him.', x: 'Please explain him this.', d: 'Please explain to him it.', w: 'explain / send / give something TO someone.' },
    { hp: 'तक (आख़िरी समय, डेडलाइन)', when: 'शुक्रवार तक भेज दो', tense: 'by', lesson: 'core-prep-time',
      hx: 'शुक्रवार तक रिपोर्ट भेज दो।', e: 'Please send the report by Friday.', x: 'Please send the report till Friday.', d: 'Please send the report since Friday.', w: 'A deadline → by. “till / until” means all the time up to then.' },
    { hp: 'तक (लगातार, तब तक)', when: '6 बजे तक ऑफ़िस में', tense: 'until', lesson: 'core-prep-time',
      hx: 'मैं 6 बजे तक ऑफ़िस में हूँ।', e: 'I’m in the office until 6.', x: 'I’m in the office by 6.', d: 'I’m in the office since 6.', w: 'Continuing up to a time → until / till.' },
    { hp: 'के बारे में', when: 'चर्चा करना, बात करना', tense: 'about (not after discuss)', lesson: 'fix-prepositions',
      hx: 'हमने बजट के बारे में चर्चा की।', e: 'We discussed the budget.', x: 'We discussed about the budget.', d: 'We discussed on the budget.', w: 'discuss + topic, no “about” (but: talk about, think about).' },
    { hp: 'के लिए (समय)', when: 'तीन दिन के लिए', tense: 'for', lesson: 'core-prep-time',
      hx: 'मैं तीन दिन के लिए छुट्टी पर हूँ।', e: 'I’m on leave for three days.', x: 'I’m on leave since three days.', d: 'I’m in leave for three days.', w: 'How long → for. And it is “on leave”.' },
  ];

  // Hindi has no a / an / the — when English needs one, and when it doesn’t
  en.ARTICLE_HI = [
    { hp: 'एक (कोई भी एक)', when: 'पहली बार, कोई एक', tense: 'a / an', lesson: 'core-articles',
      hx: 'मुझे एक समस्या है।', e: 'I have a problem.', x: 'I have problem.', d: 'I have the problem.', w: 'One countable thing, mentioned for the first time → a / an.' },
    { hp: 'पेशा (वह इंजीनियर है)', when: 'नौकरी या भूमिका', tense: 'a / an', lesson: 'core-articles',
      hx: 'वह इंजीनियर है।', e: 'She is an engineer.', x: 'She is engineer.', d: 'She is a engineer.', w: 'Jobs need a / an. “engineer” starts with a vowel sound → an.' },
    { hp: 'स्वर की आवाज़ (ई, ए, आ…)', when: 'email, hour, issue, API', tense: 'an', lesson: 'core-articles',
      hx: 'मैंने एक ईमेल भेजा।', e: 'I sent an email.', x: 'I sent a email.', d: 'I sent email.', w: 'Before a vowel SOUND → an: an email, an hour, an API.' },
    { hp: 'वही (जिसकी बात हो रही है)', when: 'दोनों जानते हैं कौन सा', tense: 'the', lesson: 'core-articles',
      hx: 'सर्वर फिर से डाउन है। (हमारा वाला)', e: 'The server is down again.', x: 'Server is down again.', d: 'A server are down again.', w: 'Both people know which one → the.' },
    { hp: 'सबसे … (superlative)', when: 'सबसे अच्छा, सबसे तेज़', tense: 'the', lesson: 'core-comparatives',
      hx: 'यह सबसे अच्छा विकल्प है।', e: 'This is the best option.', x: 'This is best option.', d: 'This is a best option.', w: 'Superlatives always take “the”.' },
    { hp: 'आम बात (सामान्य रूप से)', when: 'हर जगह की बात', tense: '(no article)', lesson: 'core-articles',
      hx: 'टेस्टिंग ज़रूरी है।', e: 'Testing is important.', x: 'The testing is important.', d: 'A testing is important.', w: 'General ideas → no article: Testing is important. Life is short.' },
    { hp: 'सलाह, जानकारी (गिन नहीं सकते)', when: 'advice, information, feedback', tense: 'no a / an', lesson: 'fix-articles-plurals',
      hx: 'उसने मुझे एक अच्छी सलाह दी।', e: 'He gave me some good advice.', x: 'He gave me a good advice.', d: 'He gave me good advices.', w: 'Uncountable nouns: no a / an, no -s → some advice, a piece of advice.' },
    { hp: 'और जानकारी चाहिए', when: 'uncountable + more', tense: 'no -s', lesson: 'fix-articles-plurals',
      hx: 'मुझे और जानकारी चाहिए।', e: 'I need more information.', x: 'I need more informations.', d: 'I need a more information.', w: 'information, feedback, equipment, software — never with -s.' },
    { hp: '… में से एक', when: 'मेरे दोस्तों में से एक', tense: 'one of + plural', lesson: 'fix-articles-plurals',
      hx: 'वह मेरी टीम के लोगों में से एक है।', e: 'He is one of the people in my team.', x: 'He is one of the person in my team.', d: 'He is one the people in my team.', w: 'one of + the / my + PLURAL noun.' },
    { hp: 'काम पर / घर पर', when: 'जगह जैसे शब्द', tense: '(no article)', lesson: 'core-prep-place',
      hx: 'मैं अभी काम पर हूँ।', e: 'I’m at work right now.', x: 'I’m at the work right now.', d: 'I’m on work right now.', w: 'Fixed phrases: at work, at home, in bed, by car — no article.' },
    { hp: 'मीटिंग में हूँ', when: 'एक मीटिंग', tense: 'a', lesson: 'core-articles',
      hx: 'मैं अभी मीटिंग में हूँ।', e: 'I’m in a meeting right now.', x: 'I’m in meeting right now.', d: 'I’m on meeting right now.', w: 'meeting is countable → in a meeting, on a call.' },
  ];

  // the three maps (page tabs). label = what the English column shows
  en.HINDI_MAPS = {
    tense: { e: '⏳', t: 'Tenses', hi: 'काल', rows: en.TENSE_HI, label: 'the English tense', intro: 'Find the Hindi verb form you are thinking in (करता हूँ, कर रहा हूँ, मैंने किया…). The arrow shows the English tense.' },
    prep: { e: '📍', t: 'से / में / पर / को / तक', hi: 'संबंध शब्द', rows: en.PREP_HI, label: 'the English preposition', intro: 'One Hindi word, many English words: से can be since, for, from, than or by. Find your meaning here.' },
    article: { e: '🅰️', t: 'a / an / the', hi: 'आर्टिकल', rows: en.ARTICLE_HI, label: 'the article', intro: 'Hindi has no a / an / the, so we forget them — or add them where English has none. These are the cases that matter at work.' },
  };
  en.hindiMapRows = () => Object.values(en.HINDI_MAPS).flatMap((m) => m.rows);

  // practice: read the Hindi, choose the right English (options shuffled once per build)
  en.tenseHiItems = (rows) => (rows || en.TENSE_HI).map((r) => {
    const o = en.shuffle([r.e, r.x, r.d]);
    return { q: `<span lang="hi" class="th-q">${r.hx}</span><br><span class="small muted">Which English is right?</span>`, o, a: o.indexOf(r.e), why: `${r.tense}: ${r.w}` };
  });

  en.W['hindi-map'] = (root, opts) => {
    const map = en.HINDI_MAPS[opts.map] || en.HINDI_MAPS.tense;
    const rows = map.rows;
    const list = h('div', { class: 'th-list' }, rows.map((r) => h('div', { class: 'th-row' },
      h('div', { class: 'th-hi', lang: 'hi' }, h('b', null, r.hp), h('div', { class: 'small muted' }, r.when)),
      h('div', { class: 'th-arrow', 'aria-hidden': 'true' }, '→'),
      h('div', { class: 'th-en' },
        h('a', { class: 'kw-chip', href: '#/l/' + r.lesson + '/short', title: 'Learn it in 2 minutes' }, r.tense),
        h('div', { class: 'th-ex', lang: 'hi' }, r.hx),
        h('div', { class: 'th-ok' }, en.spk(r.e), ' ', r.e),
        h('div', { class: 'th-no small' }, '❌ Not: ', h('s', null, r.x)),
        h('div', { class: 'small muted' }, r.w)))));
    const quiz = h('div');
    const n = Math.min(opts.n || 10, rows.length);
    const start = h('button', { class: 'btn primary big-btn', type: 'button', onclick: () => {
      start.remove(); quiz.innerHTML = '';
      en.practice(quiz, en.shuffle(en.tenseHiItems(rows)).slice(0, n), { title: `Hindi → English · ${map.t}`, xp: 3, kind: 'hindi-map' });
    } }, `▶️ Quiz: choose the right English (${n})`);
    // 🎙️ harder: no options — see the Hindi, say or type the English yourself (Say-it practice, en-sayit.js)
    const speak = en.sayitPractise ? h('button', { class: 'btn big-btn', type: 'button', onclick: () => {
      start.remove(); speak.remove(); quiz.innerHTML = '';
      en.sayitPractise(quiz, rows.map((r) => ({ h: r.hx, e: r.e, x: r.x, w: `${r.tense}: ${r.w}` })), `Speak it · ${map.t}`);
    } }, '🎙️ Speak it: say or type the English') : null;
    root.append(h('p', { class: 'small' }, map.intro, ' Tap the blue word to learn it in 2 minutes.'), list,
      h('div', { class: 'w-row', style: { marginTop: '14px' } }, start, speak),
      h('p', { class: 'small muted' }, 'Start with the quiz. When it feels easy, try 🎙️ Speak it — making the sentence yourself is how it sticks.'), quiz);
  };
  en.W['tense-hindi'] = (root, opts) => en.W['hindi-map'](root, Object.assign({}, opts, { map: 'tense' }));

  // #/fromhindi/<tense|prep|article>  (old link #/hinditense opens the tenses tab)
  SD.pages.fromhindi = (app, which) => {
    const key = en.HINDI_MAPS[which] ? which : 'tense';
    app.append(h('section', { class: 'hero' },
      h('h1', null, '🇮🇳 From ', h('em', null, 'Hindi'), ' to English'),
      h('p', { class: 'lead' }, 'You think in Hindi first — that is normal. These maps start from the Hindi you are thinking and show the right English, with a work example and the common word-by-word mistake.'),
      h('p', { class: 'hi-m', lang: 'hi' }, h('span', { class: 'hi-tag' }, 'हिंदी में'), ' जो हिंदी आप सोच रहे हैं, उसे ढूँढो — तीर के आगे सही अंग्रेज़ी है। ❌ वाली लाइन वह ग़लती है जो हम अक्सर शब्द-दर-शब्द अनुवाद में करते हैं।'),
      h('div', { class: 'w-row' }, Object.entries(en.HINDI_MAPS).map(([k, m]) => h('a', { class: 'tab' + (k === key ? ' on' : ''), href: '#/fromhindi/' + k }, m.e, ' ', m.t, ' ', h('span', { class: 'small muted', lang: 'hi' }, m.hi))),
        h('a', { class: 'tab', href: '#/hindisounds' }, '🔊 Sounds ', h('span', { class: 'small muted', lang: 'hi' }, 'उच्चारण')))));
    const box = h('div', { class: 'card' });
    en.widget(box, 'hindi-map', { map: key });
    app.append(box, h('div', { class: 'w-row', style: { marginTop: '16px' } }, h('a', { class: 'btn', href: '#/tenses' }, '⏳ The Tense Lab'), h('a', { class: 'btn', href: '#/sayit' }, '💬 Say it in English')));
  };
  SD.pages.hinditense = (app) => SD.pages.fromhindi(app, 'tense');
})(window.SD);
