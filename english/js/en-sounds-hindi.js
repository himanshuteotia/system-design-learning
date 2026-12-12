// 🔊 Sounds for Hindi speakers (#/hindisounds): the English sounds that Hindi habits change —
// व for both v and w, “iskool”, थ / द for th, ship vs sheep, “work-ed”, word stress, silent letters.
// Each group: Hindi + English tip, words to hear, minimal pairs for 👂 ear training (hear one, pick it)
// and 🎙️ mic tests (say a word — the site tells you which word it heard), and one work sentence to say.
// Group: { id, e, t, hi, tip, words: [], pairs: [[a, b]], sent, lesson }.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  en.SOUNDS_HI = [
    { id: 'vw', e: '🅥', t: 'v and w', lesson: 'snd-consonants',
      hi: 'हिंदी में “व” एक ही आवाज़ है, पर अंग्रेज़ी में दो हैं। /v/: ऊपर के दाँत नीचे के होंठ पर। /w/: होंठ गोल, दाँत नहीं — जैसे “ऊ-अ” जल्दी से।',
      tip: '/v/ = top teeth on your lower lip (very, video, VPN). /w/ = round lips, no teeth (we, west, Wednesday).',
      words: ['very', 'video', 'VPN', 'server', 'review', 'we', 'west', 'work', 'window', 'software'],
      pairs: [['vest', 'west'], ['vine', 'wine'], ['vet', 'wet'], ['veil', 'whale']],
      sent: 'We reviewed the video very well on Wednesday.' },
    { id: 'zj', e: '🅩', t: 'z and j', lesson: 'snd-consonants',
      hi: '“ज़” (नुक़्ता वाला) और “ज” अलग हैं। /z/ मधुमक्खी जैसी भिनभिनाहट है — zero, zone, resize। /dʒ/ = “ज” — job, Java।',
      tip: '/z/ buzzes like a bee (zero, zone, lazy, resize). /dʒ/ is “ज” (job, Java, page).',
      words: ['zero', 'zone', 'size', 'resize', 'easy', 'business', 'job', 'Java', 'page', 'manager'],
      pairs: [['zest', 'jest'], ['zealous', 'jealous'], ['buzz', 'budge'], ['raise', 'rage']],
      sent: 'Please resize the zone to zero before the business review.' },
    { id: 'th', e: '👅', t: 'th (think, the)', lesson: 'snd-consonants',
      hi: 'हम “th” को थ / द / ट बोलते हैं। सही तरीका: जीभ की नोक दोनों दाँतों के बीच हल्की-सी बाहर, और हवा निकालो। think, three में आवाज़ नहीं; the, this में आवाज़ है।',
      tip: 'Put your tongue tip between your teeth and blow: think, three, thanks, month. With voice: the, this, other.',
      words: ['think', 'three', 'thanks', 'month', 'both', 'the', 'this', 'other', 'together', 'whether'],
      pairs: [['thin', 'tin'], ['three', 'tree'], ['thank', 'tank'], ['they', 'day']],
      sent: 'Thanks — I think the three of them worked on it together this month.' },
    { id: 'sk', e: '🏫', t: 'no extra “i” before s + consonant', lesson: 'snd-consonants',
      hi: 'हम “school” को “इस्कूल” और “stack” को “इस्टैक” बोल देते हैं। शुरू में “इ” मत लगाओ — सीधे “स” से शुरू करो: स्कूल, स्टैक।',
      tip: 'Start directly with the “s”: school, stack, staging, sprint, status, spec — no “i” sound before it.',
      words: ['school', 'stack', 'staging', 'status', 'sprint', 'spec', 'screen', 'script', 'start', 'small'],
      pairs: [['steam', 'esteem'], ['sport', 'support'], ['state', 'estate']],
      sent: 'The staging stack is stable, so we can start the sprint.' },
    { id: 'long', e: '⏱️', t: 'short and long vowels', lesson: 'snd-vowels',
      hi: 'अंग्रेज़ी में छोटी और लंबी आवाज़ से मतलब बदल जाता है: live (रहना) / leave (छुट्टी, जाना), full / fool, ship / sheep। “I am on leave” में लंबी “ई” बोलो!',
      tip: 'Short /ɪ/ (live, ship, fill) vs long /iː/ (leave, sheep, feel). Short /ʊ/ (full) vs long /uː/ (fool). It changes the meaning.',
      words: ['live', 'leave', 'ship', 'sheep', 'fill', 'feel', 'full', 'fool', 'pull', 'pool'],
      pairs: [['live', 'leave'], ['ship', 'sheep'], ['fill', 'feel'], ['full', 'fool']],
      sent: 'I will be on leave next week, so please fill in the sheet for me.' },
    { id: 'ed', e: '🔚', t: '-ed endings (worked, updated)', lesson: 'snd-endings',
      hi: '“-ed” हर बार “एड” नहीं होता। worked = “वर्क्ट”, fixed = “फ़िक्स्ट”, deployed = “डिप्लॉयड”। “इड” सिर्फ़ t / d के बाद: updated, needed।',
      tip: '-ed is /t/ after p, k, s, sh, ch (worked, fixed, stopped), /d/ after voiced sounds (deployed, called), and /ɪd/ only after t or d (updated, needed).',
      words: ['worked', 'fixed', 'stopped', 'checked', 'deployed', 'called', 'planned', 'updated', 'needed', 'tested'],
      pairs: [['work', 'worked'], ['fix', 'fixed'], ['call', 'called'], ['test', 'tested']],
      sent: 'I fixed the bug, tested it and deployed the update yesterday.' },
    { id: 'stress', e: '🎯', t: 'word stress in office words', lesson: 'snd-word-stress',
      hi: 'ग़लत हिस्से पर ज़ोर देने से शब्द पहचान में नहीं आता। बड़े अक्षर वाले हिस्से पर ज़ोर दो: deVELop, COMpany, CAtegory, deTERmine, eVENT।',
      tip: 'Stress the CAPITAL part: deVELop, deVELopment, COMpany, CAtegory, deTERmine, aNAlysis, eVENT, PROcess.',
      words: ['develop', 'development', 'company', 'category', 'determine', 'analysis', 'event', 'process', 'comfortable', 'colleague'],
      pairs: [['desert', 'dessert']],
      sent: 'Our company will develop a new process for this category of events.' },
    { id: 'silent', e: '🤫', t: 'spelling ≠ sound (cache, queue)', lesson: 'snd-ipa',
      hi: 'कई शब्द लिखे जैसे नहीं बोले जाते: cache = “कैश”, queue = “क्यू”, suite = “स्वीट”, Wednesday = “वेन्ज़डे”, receipt = “रिसीट”, Azure = “ऐज़र”।',
      tip: 'Say: cache = “cash”, queue = “cue”, suite = “sweet”, Wednesday = “WENZ-day”, receipt = “ri-SEET”, Azure = “AZH-er”, debt = “det”.',
      words: ['cache', 'queue', 'suite', 'Wednesday', 'receipt', 'Azure', 'debt', 'island', 'colleague', 'often'],
      pairs: [['cache', 'catch'], ['suite', 'suit'], ['receipt', 'recipe']],
      sent: 'On Wednesday we cleared the cache and the queue in the test suite.' },
  ];

  // 💻 tech words people learn by reading, then say differently. { w, sp: how to say it (CAPS = stress),
  // say?: text for the speech voice when it would read the spelling wrongly, hi: Hindi note }
  en.TECH_WORDS = [
    { w: 'Azure', sp: 'AZH-er', hi: '“अज़्यूर” नहीं — “ऐज़र” (जैसे measure की “zh”)।' },
    { w: 'cache', sp: 'cash', hi: '“कैच” या “कैशे” नहीं — बिल्कुल “cash” जैसा।' },
    { w: 'nginx', sp: 'engine-X', say: 'engine x', hi: '“एन-जिंक्स” नहीं — “इंजन-एक्स”।' },
    { w: 'kubectl', sp: 'cube-control (or cube-C-T-L)', say: 'cube control', hi: '“कुबेक्टल” नहीं — “क्यूब-कंट्रोल”।' },
    { w: 'Kubernetes', sp: 'koo-ber-NET-eez', hi: 'ज़ोर “NET” पर: कू-बर-नेट-ईज़।' },
    { w: 'YAML', sp: 'YAM-ul', say: 'yammel', hi: 'अक्षर नहीं — एक शब्द: “यैमल”।' },
    { w: 'JSON', sp: 'JAY-son', say: 'jason', hi: 'नाम “Jason” जैसा: “जेसन”।' },
    { w: 'SQL', sp: 'S-Q-L or SEE-kwul', say: 'sequel', hi: 'दोनों चलते हैं: “एस-क्यू-एल” या “सीक्वल”।' },
    { w: 'PostgreSQL', sp: 'POST-gres', say: 'post gres', hi: 'आमतौर पर बस “पोस्ट-ग्रेस”।' },
    { w: 'GUI', sp: 'GOO-ee', say: 'gooey', hi: 'अक्षर नहीं — “गूई”।' },
    { w: 'sudo', sp: 'SOO-doo', hi: '“सुडो” / “सूडू” — “सू” लंबा।' },
    { w: 'Linux', sp: 'LIN-ucks', hi: '“लाइनक्स” नहीं — “लिनक्स” (छोटी “इ”)।' },
    { w: 'Ubuntu', sp: 'oo-BOON-too', hi: 'ज़ोर बीच में: ऊ-बून-टू।' },
    { w: 'daemon', sp: 'DEE-mun', hi: '“डेमन” — शुरू में “डी”।' },
    { w: 'schema', sp: 'SKEE-muh', hi: '“स्कीमा” — “श” नहीं।' },
    { w: 'queue', sp: 'cue', hi: 'सिर्फ़ “क्यू” — बाक़ी अक्षर चुप।' },
    { w: 'suite', sp: 'sweet', hi: '“सूट” (कपड़ा) नहीं — “स्वीट”।' },
    { w: 'async', sp: 'AY-sink', say: 'ay sink', hi: '“असिंक” नहीं — “ए-सिंक”।' },
    { w: 'Grafana', sp: 'gruh-FAH-nuh', hi: 'ज़ोर बीच में: ग्र-फ़ा-ना।' },
    { w: 'Jira', sp: 'JEE-ruh', hi: '“जीरा” — ज़ोर पहले हिस्से पर।' },
    { w: 'data', sp: 'DAY-tuh (or DAH-tuh)', hi: 'दोनों सही — “डेटा” या “डाटा”।' },
    { w: 'router', sp: 'ROW-ter (US) / ROO-ter (UK)', hi: 'दोनों सही — टीम जो बोले, वही बोलो।' },
    { w: 'deploy', sp: 'de-PLOY', hi: 'ज़ोर दूसरे हिस्से पर: डि-प्लॉय।' },
    { w: 'infrastructure', sp: 'IN-fra-struc-cher', hi: 'ज़ोर शुरू में: इन-फ़्रा।' },
    { w: 'hierarchy', sp: 'HY-uh-rar-kee', hi: '“हाय-अ-रार-की”।' },
    { w: 'gigabyte', sp: 'GIG-uh-bite', hi: '“गिग” — g सख़्त, “जिग” नहीं।' },
    { w: 'executable', sp: 'ig-ZEK-yoo-tuh-bul', hi: 'ज़ोर “ZEK” पर।' },
    { w: 'Wednesday', sp: 'WENZ-day', hi: 'बीच का “d” चुप: “वेन्ज़डे”।' },
  ];

  const norm = (t) => en.norm(t);
  // 🎙️ say one word: did the recognizer hear THIS word (not its pair)?
  const micTest = (word, other) => {
    const out = h('span', { class: 'snd-res small' });
    const b = h('button', { class: 'btn small-btn', type: 'button' }, '🎙️ ', word);
    b.addEventListener('click', () => {
      if (!en.canListen) { en.toast('This browser can’t listen — use Chrome or Edge. You can still use 🔊 and the ear quiz.'); return; }
      b.disabled = true; out.textContent = '👂 …';
      en.listen().promise.then((alts) => {
        const heard = alts.map((a) => norm(a));
        const w = norm(word), o = norm(other);
        const hit = heard.findIndex((a) => a.split(' ').includes(w));
        const miss = heard.findIndex((a) => a.split(' ').includes(o));
        if (hit === 0 || (hit > 0 && (miss < 0 || hit < miss))) { out.className = 'snd-res small good'; out.textContent = `✅ I heard “${word}”`; en.xp.add(1); en.mark('speak'); }
        else if (miss >= 0) { out.className = 'snd-res small bad'; out.textContent = `❌ I heard “${other}” — try again`; }
        else { out.className = 'snd-res small bad'; out.textContent = `🤔 I heard “${alts[0]}” — try again`; }
      }).catch(() => { out.textContent = 'I didn’t hear you.'; }).finally(() => { b.disabled = false; });
    });
    return h('span', { class: 'snd-mic' }, b, out);
  };

  // 👂 ear quiz: hear one word of a pair, choose which one
  function earQuiz(root, groups, n, onDone) {
    const pairs = en.shuffle(groups.flatMap((g) => g.pairs.map((p) => ({ p, g }))));
    const rounds = pairs.slice(0, n || 10).map(({ p, g }) => ({ p: en.shuffle(p), ans: p[Math.random() < 0.5 ? 0 : 1], g }));
    let i = 0, good = 0;
    const box = h('div', { class: 'card snd-quiz' });
    root.append(box);
    const show = () => {
      box.innerHTML = '';
      if (i >= rounds.length) {
        box.append(h('div', { class: 'quiz-done' }, h('div', { class: 'quiz-score' }, `${good} / ${rounds.length}`),
          h('p', null, good >= rounds.length - 1 ? '🏆 Great ears!' : 'Listen to the pairs you missed with 🐢 slow speed, then try again.'),
          h('div', { class: 'w-row', style: { justifyContent: 'center' } }, onDone ? onDone() : null, h('button', { class: onDone ? 'btn' : 'btn primary', type: 'button', onclick: () => { root.innerHTML = ''; earQuiz(root, groups, n, onDone); } }, '↻ New round'))));
        en.stat('hindisounds', good, rounds.length);
        if (good) en.xp.add(good);
        return;
      }
      const r = rounds[i];
      let done = false;
      const fb = h('div');
      box.append(h('div', { class: 'prac-head' }, h('span', { class: 'mini-title' }, `👂 Which word did you hear? · ${i + 1} / ${rounds.length}`), h('span', { class: 'muted small' }, `score ${good}`)),
        h('div', { class: 'w-row' }, en.spk(r.ans, { big: true }), en.spk(r.ans, { slow: true }), h('span', { class: 'small muted' }, `${r.g.e} ${r.g.t}`)),
        h('div', { class: 'w-row' }, r.p.map((w) => h('button', { class: 'btn big-btn', type: 'button', onclick: (ev) => {
          if (done) return; done = true;
          const ok = w === r.ans; if (ok) good++;
          ev.target.classList.add(ok ? 'right' : 'wrong');
          fb.append(h('div', { class: 'prac-why ' + (ok ? 'good' : 'bad') }, ok ? '✅ Right!' : `❌ It was “${r.ans}”. Listen to both:`,
            h('div', { class: 'w-row' }, r.p.map((x) => h('span', null, en.spk(x), ' ', x))),
            h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; show(); } }, i === rounds.length - 1 ? 'See score' : 'Next →')));
        } }, w))), fb);
      setTimeout(() => en.say(r.ans), 300);
    };
    show();
  }

  en.earQuiz = earQuiz; // Daily 10: earQuiz(root, en.SOUNDS_HI, 5, () => finishButton)

  const groupCard = (g) => h('div', { class: 'card snd-card', id: 'snd-' + g.id },
    h('div', { class: 'w-row', style: { justifyContent: 'space-between' } }, h('h3', null, g.e, ' ', g.t), h('a', { class: 'small', href: '#/l/' + g.lesson + '/short' }, '📖 lesson')),
    en.hiTextLine ? en.hiTextLine(g.hi) : null,
    h('p', { class: 'small' }, g.tip),
    h('div', { class: 'mini-title' }, '🔊 Listen and repeat'),
    h('div', { class: 'chipset' }, g.words.map((w) => h('span', { class: 'snd-word' }, en.spk(w), ' ', w))),
    g.pairs.length ? h('div', { class: 'mini-title' }, '🎙️ Say one word — I tell you which word I heard') : null,
    g.pairs.length ? h('div', { class: 'snd-pairs' }, g.pairs.map(([a, b]) => h('div', { class: 'w-row' }, micTest(a, b), h('span', { class: 'muted' }, 'vs'), micTest(b, a)))) : null,
    h('div', { class: 'mini-title' }, '💬 Say it in a work sentence'),
    en.speakCheck(g.sent, (p) => { en.mark('speak'); if (p >= 70) en.xp.add(2); }));

  SD.pages.hindisounds = (app) => {
    const G = en.SOUNDS_HI;
    app.append(h('section', { class: 'hero' },
      h('h1', null, '🔊 Sounds for ', h('em', null, 'Hindi speakers')),
      h('p', { class: 'lead' }, 'Eight sound habits from Hindi that make English harder to understand — v / w, “iskool”, th, ship / sheep, “work-ed”, word stress and tricky spellings. Listen, train your ear, then say it and see what the computer heard.'),
      h('p', { class: 'hi-m', lang: 'hi' }, h('span', { class: 'hi-tag' }, 'हिंदी में'), ' यहाँ वे आवाज़ें हैं जिन्हें हिंदी की आदत बदल देती है। पहले सुनो (👂 कान का अभ्यास), फिर बोलो (🎙️) — साइट बताएगी उसने कौन-सा शब्द सुना।'),
      h('div', { class: 'chipset no-print' }, G.map((g) => h('a', { class: 'fchip', onclick: () => document.getElementById('snd-' + g.id).scrollIntoView({ behavior: 'smooth' }) }, g.e, ' ', g.t)),
        h('a', { class: 'fchip', onclick: () => document.getElementById('snd-tech').scrollIntoView({ behavior: 'smooth' }) }, '💻 tech words (Azure, cache, nginx…)'))));
    const quiz = h('div');
    app.append(h('div', { class: 'card' }, h('h3', null, '👂 Ear training'), h('p', { class: 'small' }, 'You hear one word of a pair (vest / west, live / leave…). Choose the one you heard. Your mouth can only make a sound your ear can hear.'),
      h('button', { class: 'btn primary big-btn', type: 'button', onclick: (ev) => { ev.target.remove(); earQuiz(quiz, G); } }, '▶️ Start (10 pairs)'), quiz));
    if (!en.canListen) app.append(h('p', { class: 'w-note' }, '🎙️ This browser can’t listen, so the mic tests won’t work here. Chrome or Edge can. Everything else works.'));
    G.forEach((g) => app.append(groupCard(g)));
    // 💻 tech words
    app.append(h('div', { class: 'card snd-card', id: 'snd-tech' },
      h('h3', null, '💻 Tech words — say them like your team does'),
      en.hiTextLine ? en.hiTextLine('ये शब्द हमने ज़्यादातर पढ़कर सीखे, सुनकर नहीं — इसलिए अक्सर अलग बोलते हैं। सुनो (🔊), फिर तीन बार ज़ोर से दोहराओ।') : null,
      h('p', { class: 'small' }, 'Many of us learned these words from reading, not hearing. Tap 🔊, then say each one three times. CAPITALS show the stressed part.'),
      h('div', { class: 'tech-grid' }, en.TECH_WORDS.map((x) => h('div', { class: 'tech-word' },
        h('div', { class: 'w-row' }, en.spk(x.say || x.w), h('b', null, x.w), h('span', { class: 'tech-sp' }, '/', x.sp, '/')),
        en.hiTextLine ? en.hiTextLine(x.hi) : null))),
      h('div', { class: 'mini-title' }, '💬 Say them in a sentence'),
      en.speakCheck('We cleared the cache and redeployed to Azure on Wednesday.', (p) => { en.mark('speak'); if (p >= 70) en.xp.add(2); })));
  };
})(window.SD);
