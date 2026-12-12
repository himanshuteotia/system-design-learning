// #/talk — 🧾 Talk about your code: short office-English phrases for describing scripts, bugs, reviews and stand-ups.
// Each phrase has Hindi help, a 🔊 button, a small grammar note, and a gap word for the fill-the-gap drill.
(function (SD) {
  'use strict';
  const { h, kit } = SD;

  SD.pyTalk = [
    {"e": "🛠️", "name": "Describing your script", "hi": "अपनी script के बारे में बताना", "items": [{"en": "The script reads the sales export, cleans the rows and emails a summary to the team.", "gap": "to", "hi": "Script sales export पढ़ती है, rows साफ़ करती है और team को एक summary email करती है।", "note": "email something <b>to</b> someone"}, {"en": "It runs every Monday at 8 a.m. and takes about two minutes.", "gap": "at", "hi": "यह हर सोमवार सुबह 8 बजे चलती है और लगभग दो मिनट लेती है।", "note": "<b>at</b> + a time (at 8 a.m.), <b>on</b> + a day (on Monday)"}, {"en": "The input is a CSV file; the output is an Excel report with one sheet per region.", "gap": "per", "hi": "Input एक CSV file है; output एक Excel report है जिसमें हर region की एक sheet है।", "note": "<b>per</b> = for each"}, {"en": "It saves us about three hours a week.", "gap": "saves", "hi": "इससे हमारे हफ़्ते में लगभग तीन घंटे बचते हैं।", "note": "<b>save</b> time; “a week” means every week"}, {"en": "You only need to change the settings in the .env file, not the code.", "gap": "in", "hi": "आपको सिर्फ़ .env file की settings बदलनी हैं, code नहीं।", "note": "settings <b>in</b> a file"}, {"en": "If a row is broken, the script skips it and writes a warning to the log.", "gap": "skips", "hi": "अगर कोई row खराब है, तो script उसे छोड़ देती है और log में warning लिखती है।", "note": "<b>skip</b> = jump over, do not use"}]},
    {"e": "🐞", "name": "Reporting a bug", "hi": "Bug की खबर देना", "items": [{"en": "The report fails when the date column is empty.", "gap": "when", "hi": "जब date column खाली होता है, तब report fail होती है।", "note": "fails <b>when</b> … (the situation)"}, {"en": "I can reproduce it with the file from last Friday.", "gap": "reproduce", "hi": "पिछले शुक्रवार वाली file से मैं इसे दोबारा करके दिखा सकता/सकती हूँ।", "note": "<b>reproduce</b> = make the bug happen again"}, {"en": "The error message says “KeyError: amount”, so the column name has changed.", "gap": "says", "hi": "Error message में “KeyError: amount” लिखा है, यानी column का नाम बदल गया है।", "note": "a message <b>says</b> (not “tells”)"}, {"en": "It worked yesterday, but it has stopped working since the update.", "gap": "since", "hi": "कल यह चल रहा था, पर update के बाद से बंद हो गया है।", "note": "<b>since</b> + a point in time, with “has … ed”"}, {"en": "It only happens on Windows, not on my Mac.", "gap": "on", "hi": "यह सिर्फ़ Windows पर होता है, मेरे Mac पर नहीं।", "note": "<b>on</b> Windows, <b>on</b> a Mac, <b>on</b> my laptop"}, {"en": "I have attached the log and the input file to the ticket.", "gap": "attached", "hi": "मैंने ticket के साथ log और input file attach कर दी है।", "note": "<b>attach</b> something <b>to</b> a ticket or an email"}]},
    {"e": "🙋", "name": "Asking for help", "hi": "मदद माँगना", "items": [{"en": "Could you have a look at my pull request when you have a minute?", "gap": "look", "hi": "जब आपके पास एक मिनट हो, क्या आप मेरी pull request देख सकते हैं?", "note": "<b>have a look at</b> = check quickly"}, {"en": "I'm stuck on the date parsing. Do you have ten minutes today?", "gap": "stuck", "hi": "मैं date parsing पर अटका/अटकी हूँ। क्या आज आपके पास दस मिनट हैं?", "note": "<b>stuck on</b> something"}, {"en": "Which approach would you prefer: pandas or the csv module?", "gap": "prefer", "hi": "आप कौन-सा तरीका पसंद करेंगे: pandas या csv module?", "note": "<b>would you prefer</b> = polite “which do you want”"}, {"en": "I tried two things, but neither of them worked.", "gap": "neither", "hi": "मैंने दो चीज़ें आज़माईं, पर दोनों में से कोई भी नहीं चली।", "note": "<b>neither</b> of them = not one and not the other"}, {"en": "Is there a test I can run to check my change?", "gap": "check", "hi": "क्या कोई test है जिसे चलाकर मैं अपना बदलाव check कर सकूँ?", "note": "run a test <b>to</b> check something"}, {"en": "Sorry, could you explain the last part again? I didn't follow.", "gap": "follow", "hi": "माफ़ कीजिए, क्या आप आख़िरी हिस्सा फिर से समझा सकते हैं? मैं समझ नहीं पाया/पाई।", "note": "“I didn’t <b>follow</b>” = I didn’t understand"}]},
    {"e": "👀", "name": "Code review comments", "hi": "Code review में comments", "items": [{"en": "Nice work! Just one small suggestion.", "gap": "suggestion", "hi": "बढ़िया काम! बस एक छोटा-सा सुझाव।", "note": "start with something good, then the <b>suggestion</b>"}, {"en": "Could we move this into a separate function? It would be easier to test.", "gap": "easier", "hi": "क्या हम इसे एक अलग function में रख सकते हैं? तब इसे test करना आसान होगा।", "note": "easy → <b>easier</b> (comparative)"}, {"en": "This works, but it reads the whole file into memory. Maybe use a generator?", "gap": "memory", "hi": "यह चलता है, पर पूरी file memory में पढ़ लेता है। शायद generator इस्तेमाल करें?", "note": "“Maybe …?” makes a request softer"}, {"en": "What happens if the list is empty?", "gap": "happens", "hi": "अगर list खाली हो तो क्या होगा?", "note": "what <b>happens</b> if … (he/she/it → -s)"}, {"en": "Please add a test for this case before we merge.", "gap": "merge", "hi": "Merge करने से पहले कृपया इस case के लिए एक test जोड़ें।", "note": "<b>merge</b> = join the change into the main code"}, {"en": "I think the variable name could be clearer — maybe total_revenue?", "gap": "clearer", "hi": "मुझे लगता है variable का नाम और साफ़ हो सकता है — शायद total_revenue?", "note": "clear → <b>clearer</b>; “I think” makes it polite"}]},
    {"e": "📅", "name": "Stand-up updates", "hi": "Stand-up में update देना", "items": [{"en": "Yesterday I finished the Excel export and fixed two bugs.", "gap": "fixed", "hi": "कल मैंने Excel export पूरा किया और दो bugs ठीक किए।", "note": "yesterday → past simple: finish<b>ed</b>, fix<b>ed</b>"}, {"en": "Today I'm going to write the tests for the email step.", "gap": "going", "hi": "आज मैं email वाले step के tests लिखूँगा/लिखूँगी।", "note": "<b>going to</b> + verb = a plan"}, {"en": "I'm blocked by the API key; I'm waiting for IT.", "gap": "waiting", "hi": "मैं API key की वजह से रुका/रुकी हूँ; IT का इंतज़ार कर रहा/रही हूँ।", "note": "<b>wait for</b> someone (not “wait IT”)"}, {"en": "The report is almost done; I need about one more day.", "gap": "almost", "hi": "Report लगभग पूरी है; मुझे करीब एक दिन और चाहिए।", "note": "<b>almost</b> = nearly"}, {"en": "No blockers from my side.", "gap": "side", "hi": "मेरी तरफ़ से कोई रुकावट नहीं है।", "note": "from my <b>side</b> = from me"}, {"en": "I'll show a demo in the team meeting on Thursday.", "gap": "on", "hi": "मैं गुरुवार को team meeting में demo दिखाऊँगा/दिखाऊँगी।", "note": "<b>in</b> a meeting, <b>on</b> Thursday"}]},
    {"e": "🤝", "name": "Explaining a decision", "hi": "अपना फ़ैसला समझाना", "items": [{"en": "I used a dict because we look up customers by ID all the time.", "gap": "because", "hi": "मैंने dict इसलिए इस्तेमाल किया क्योंकि हम हर समय ID से customers ढूँढते हैं।", "note": "<b>because</b> + the reason"}, {"en": "pandas would be faster, but the csv module needs no extra install.", "gap": "faster", "hi": "pandas तेज़ होता, पर csv module को कोई extra install नहीं चाहिए।", "note": "fast → <b>faster</b>; “would be” = if we used it"}, {"en": "We keep the password in an environment variable, so it is never in Git.", "gap": "never", "hi": "हम password environment variable में रखते हैं, ताकि वह कभी Git में न जाए।", "note": "<b>so</b> + the result"}, {"en": "I added logging, so we can see what happened if a run fails at night.", "gap": "logging", "hi": "मैंने logging जोड़ी, ताकि अगर रात में कोई run fail हो तो हम देख सकें क्या हुआ।", "note": "<b>at</b> night, <b>in</b> the morning"}, {"en": "For now it is good enough; we can improve it later.", "gap": "enough", "hi": "अभी के लिए यह काफ़ी अच्छा है; बाद में हम इसे बेहतर कर सकते हैं।", "note": "good <b>enough</b> (enough comes after the adjective)"}, {"en": "The main risk is that the export format changes without warning.", "gap": "risk", "hi": "मुख्य खतरा यह है कि export का format बिना बताए बदल जाए।", "note": "the main <b>risk</b> is that …"}]},
  ];

  // one ready-made sentence per lesson: how you would describe that kind of script at work
  SD.pySayIt = {
    "venv": ["Each project has its own virtual environment, so the package versions don't clash.", "हर project का अपना virtual environment है, ताकि packages के versions आपस में न टकराएं।"],
    "testing": ["I added tests for the edge cases, and they all pass.", "मैंने edge cases के लिए tests जोड़े, और सब pass हो रहे हैं।"],
    "debugging": ["I found the bug with a breakpoint: the loop started at 1 instead of 0.", "मैंने breakpoint से bug ढूँढा: loop 0 की जगह 1 से शुरू हो रहा था।"],
    "apis": ["The script calls the weather API every hour and saves the results to a CSV file.", "Script हर घंटे weather API को call करती है और नतीजे एक CSV file में save करती है।"],
    "cli": ["You run it from the terminal and pass the folder name as an argument.", "आप इसे terminal से चलाते हैं और folder का नाम argument के रूप में देते हैं।"],
    "csv-reports": ["It reads the monthly export, adds up the sales by region and writes a short report.", "यह monthly export पढ़ती है, region के हिसाब से sales जोड़ती है और एक छोटी report लिखती है।"],
    "logging": ["Every run writes to a log file, so we can see what went wrong without running it again.", "हर run एक log file में लिखता है, ताकि हम उसे दोबारा चलाए बिना देख सकें कि क्या गलत हुआ।"],
    "fastapi": ["I built a small API with two endpoints: one lists the orders and one adds a new order.", "मैंने दो endpoints वाली एक छोटी API बनाई: एक orders की list देता है और एक नया order जोड़ता है।"],
    "sqlite": ["The data is stored in a small SQLite database, so we don't need a database server.", "Data एक छोटे SQLite database में रखा है, इसलिए हमें database server की ज़रूरत नहीं।"],
    "regex": ["It uses a regular expression to find every invoice number in the emails.", "यह emails में हर invoice number ढूँढने के लिए regular expression इस्तेमाल करती है।"],
    "datetime": ["All times are stored in UTC and shown in local time in the report.", "सभी times UTC में रखे जाते हैं और report में local time में दिखाए जाते हैं।"],
    "config": ["The settings come from environment variables, so the same code runs on test and on production.", "Settings environment variables से आती हैं, इसलिए वही code test और production दोनों पर चलता है।"],
    "subprocess": ["The Python script runs the backup tool for each folder and stops if one of them fails.", "Python script हर folder के लिए backup tool चलाती है और अगर कोई एक fail हो तो रुक जाती है।"],
    "excel": ["It turns the raw export into a formatted Excel report with a total row and a frozen header.", "यह raw export को total row और जमे हुए header वाली formatted Excel report में बदल देती है।"],
    "pandas": ["I loaded the export into pandas, filtered the big orders and grouped them by region — it takes three lines.", "मैंने export को pandas में load किया, बड़े orders filter किए और उन्हें region के हिसाब से group किया — इसमें तीन lines लगती हैं।"],
    "cleaning": ["Before the totals, the script cleans the export: it removes spaces, turns the amounts into numbers and drops duplicate rows.", "Totals से पहले script export को साफ़ करती है: spaces हटाती है, amounts को numbers में बदलती है और duplicate rows हटा देती है।"],
    "charts": ["The chart shows revenue by region, sorted biggest first, so you can see the answer at a glance.", "Chart region के हिसाब से revenue दिखाता है, सबसे बड़ा पहले, ताकि आप एक नज़र में जवाब देख सकें।"],
    "email-reports": ["When the report is ready, the script emails it to the team; we test it first with a dry run.", "Report तैयार होने पर script उसे team को email करती है; पहले हम dry run से test करते हैं।"],
  };
  // related lessons for each phrase group (same order as SD.pyTalk)
  SD.pyTalkRel = [["cli", "csv-reports", "excel", "email-reports"], ["debugging", "exceptions", "logging"], ["debugging", "testing"], ["functions", "testing", "generators"], ["testing", "excel", "email-reports"], ["choose-collection", "config", "sqlite"]];

  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const wordRe = (w) => new RegExp('(^|[^A-Za-z])(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![A-Za-z])');
  // the phrase as HTML with its gap word in bold (first time it appears)
  SD.pyTalkMark = (p) => esc(p.en).replace(wordRe(p.gap), '$1<b>$2</b>');
  // the phrase split around the gap: [before, after]
  SD.pyTalkSplit = (p) => { const m = p.en.match(wordRe(p.gap)); const i = m.index + m[1].length; return [p.en.slice(0, i), p.en.slice(i + p.gap.length)]; };
  SD.pyTalkAll = () => SD.pyTalk.flatMap((g, gi) => g.items.map((p, pi) => ({ ...p, g, key: `talk:${gi}:${pi}` })));

  SD.pages.talk = (app) => {
    const opt = { hi: SD.store.get('py-talk-hi', true) };
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🧾 Talk about your code'),
      h('p', { class: 'lead' }, 'Writing Python is half the job. The other half is saying what your script does, what broke, and what you need — in a stand-up, a ticket or a code review. Listen 🔊, read along, then say each sentence out loud. The drill at the bottom hides one small word: the prepositions and office words that are easy to get wrong.')));
    const body = h('div', { class: 'tk' }), drill = h('div', { class: 'card tk-drill' });
    app.append(h('div', { class: 'py-w-row', style: { flexWrap: 'wrap', gap: '8px 18px', margin: '4px 0 14px' } },
      kit.toggle('🇮🇳 Hindi', (v) => { opt.hi = v; SD.store.set('py-talk-hi', v); draw(); }, opt.hi), SD.pySaySpeed ? SD.pySaySpeed() : null,
      h('a', { href: '#tk-drill', onclick: (e) => { e.preventDefault(); drill.scrollIntoView({ behavior: 'smooth' }); } }, '🎯 Jump to the drill ↓')), body,
      h('h2', { id: 'tk-drill' }, '🎯 Fill the gap'), drill);

    function draw() {
      body.innerHTML = '';
      SD.pyTalk.forEach((g, gi) => body.append(h('section', { class: 'card tk-group' },
        h('h2', null, g.e, ' ', g.name, opt.hi ? h('span', { class: 'muted small', lang: 'hi' }, ' · ', g.hi) : null),
        h('div', { class: 'py-errlinks tk-rel' }, h('span', { class: 'muted small' }, 'Lessons: '), ...(SD.pyTalkRel[gi] || []).map((id) => SD.pyById()[id]).filter(Boolean).map((L) => h('a', { class: 'tag', href: '#/learn/' + L.id }, L.e + ' ' + L.title.split(':')[0])),
          gi === 1 ? h('a', { class: 'tag', href: '#/errors' }, '🩺 Error helper') : null),
        h('ul', { class: 'tk-list' }, g.items.map((p) => h('li', null,
          h('div', { class: 'tk-en' }, SD.pySayBtn ? SD.pySayBtn(() => p.en, 'Listen') : null, h('span', { html: SD.pyTalkMark(p) })),
          opt.hi ? h('div', { class: 'py-rem-hi', lang: 'hi' }, '🇮🇳 ', p.hi) : null,
          h('div', { class: 'tk-note muted small', html: '✏️ ' + p.note })))))));
    }

    // the drill: one phrase at a time, the gap word hidden; missed phrases come back more often
    const rate = SD.store.get('py-rate', {});
    let last = null, right = 0, tried = 0;
    function deal() {
      const all = SD.pyTalkAll().filter((p) => p.key !== last);
      const w = (p) => ({ 0: 3, 1: 0.5 }[rate[p.key]] ?? 1.5);
      let r = Math.random() * all.reduce((a, p) => a + w(p), 0);
      const p = all.find((x) => (r -= w(x)) <= 0) || all[0];
      last = p.key;
      const [before, after] = SD.pyTalkSplit(p);
      const input = h('input', { class: 'py-cloze', type: 'text', autocomplete: 'off', spellcheck: 'false', size: Math.max(4, p.gap.length + 1), 'aria-label': 'missing word' });
      const res = h('div');
      const check = h('button', { class: 'btn primary', type: 'button', onclick: () => {
        const ok = input.value.trim().toLowerCase() === p.gap.toLowerCase();
        tried++; if (ok) right++;
        rate[p.key] = ok ? 1 : 0; SD.store.set('py-rate', rate); SD.pyLogAnswer(p.key, rate[p.key]);
        input.readOnly = true; input.size = Math.max(input.size, input.value.length + 1); input.classList.add(ok ? 'ok' : 'bad'); check.remove();
        res.append(h('p', null, ok ? '✅ Right: ' : '❌ The word is: ', h('b', null, p.gap), ok || !input.value.trim() ? '' : ` (you wrote “${input.value.trim()}”)`),
          h('p', { class: 'tk-note', html: '✏️ ' + p.note }), opt.hi ? h('p', { class: 'py-rem-hi', lang: 'hi' }, '🇮🇳 ', p.hi) : null,
          h('div', { class: 'recall-actions' }, h('button', { class: 'btn primary', type: 'button', onclick: deal }, 'Next →'), h('span', { class: 'muted small' }, `${right} of ${tried} right`)));
        if (SD.pySay) SD.pySay(p.en);
      } }, 'Check');
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); (check.isConnected ? check : res.querySelector('.btn')).click(); } });
      drill.innerHTML = '';
      drill.append(h('div', { class: 'kind' }, p.g.e, ' ', p.g.name),
        h('p', { class: 'tk-gap' }, before, input, after),
        h('div', { class: 'recall-actions' }, check, SD.pySayBtn ? SD.pySayBtn(() => p.en, 'Listen to the whole sentence (you will hear the word)') : null, h('button', { class: 'btn', type: 'button', onclick: deal }, 'Skip ↻')), res);
    }
    draw(); deal();
  };
})(window.SD);
