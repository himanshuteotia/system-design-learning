// All tools (#/menu): the full list of English pages, grouped, each with a "use it when…" line.
// The top bar only keeps the everyday pages; everything else is one tap away from here.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;

  // [emoji, name, href, use it when…]
  const GROUPS = en.MENU = [ // en.MENU: Find (en-find.js) searches the tools too
    ['🚀 Start here', [
      ['▶️', 'Daily 10', '#/daily', 'You have 10 minutes and don’t know what to study. Do this every day.'],
      ['📖', 'How to learn English', '#/guide', 'You feel stuck or “bad at English” and want a plan.'],
      ['🧭', 'Lessons', '#/path', 'You want to learn step by step, from the basics up.'],
    ]],
    ['🏢 For work', [
      ['🏢', 'Office English', '#/path/office', 'You want connectors and the words people really use at work.'],
      ['🇮🇳', 'Say it in English', '#/sayit', 'You know what to say in Hindi but not in English. 130+ work sentences + practice.'],
      ['🗓️', 'Stand-up builder', '#/standup', 'Your daily stand-up: tap tasks, get correct English (yesterday / today / blockers), rehearse it.'],
      ['💬', 'Reply practice', '#/reply', 'A message from your manager or a client arrives. Practise the reply, then compare with a model.'],
      ['✍️', 'My work English', '#/mywork', 'You must send a real message today. Fix it, then save your best sentences.'],
      ['✉️', 'Templates', '#/templates', 'You need to write an email or Slack message right now.'],
      ['🩺', 'Checker', '#/check', 'You wrote something and want to check it for common mistakes.'],
      ['🎤', 'Interview prep', '#/behave', 'You have an interview and need “Tell me about a time…” answers.'],
      ['💬', 'Phrasebook', '#/phrases', 'You need the right phrase for a meeting, a call or small talk.'],
    ]],
    ['🧱 Grammar', [
      ['🇮🇳', 'From Hindi to English', '#/fromhindi', 'You think “मैंने किया”, “से”, “को” in Hindi and don’t know the English tense, preposition or a / the.'],
      ['🔊', 'Sounds for Hindi speakers', '#/hindisounds', 'People ask you to repeat: v / w, “iskool”, th, live / leave, “work-ed”.'],
      ['⏳', 'Tense lab', '#/tenses', 'You are not sure which tense to use.'],
      ['🖼️', 'Picture book', '#/pictures', 'You learn better with pictures: prepositions, articles, comparisons.'],
      ['📐', 'Grammar sheet', '#/grammar', 'You want to look up one rule quickly.'],
    ]],
    ['📚 Words', [
      ['🧠', 'Memory cards', '#/cards', 'You want to learn every important word, office words first.'],
      ['🃏', 'Flashcards', '#/review', 'You have cards due — spaced repetition brings words back before you forget.'],
      ['📚', 'Word bank', '#/words', 'You want to look up a word: meaning, example, audio.'],
    ]],
    ['🎯 Practise', [
      ['🗣️', 'Explain in 3 sentences', '#/explain', 'You know the idea but can’t explain it clearly. One work question a day.'],
      ['🎙️', 'Speak for 1 minute', '#/speak1', 'You get stuck when you speak. Talk for 60 seconds, then see speed, fillers and grammar.'],
      ['🎭', 'Role-play', '#/roleplay', 'You have a meeting, call or interview soon. Say your part of a real conversation.'],
      ['🎧', 'Listen & understand', '#/hear', 'You don’t catch numbers, times or details in calls and voice messages.'],
      ['🔁', 'Listen & repeat', '#/listen', 'You are on the bus or walking. Hands-free: listen, then repeat out loud.'],
      ['📓', 'My mistakes', '#/mistakes', 'You want to fix the questions you got wrong before.'],
      ['🎮', 'Games', '#/games', 'You are tired and want to practise in a fun way.'],
      ['👂', 'Pronunciation', '#/sounds', 'People don’t understand you, or you don’t understand them.'],
    ]],
    ['📈 More', [
      ['📲', 'Use it like an app', '#/app', 'Add it to your phone’s home screen. Opens instantly and works offline.'],
      ['📈', 'Progress', '#/stats', 'You want to see your streak, XP and backup your progress.'],
      ['✍️', 'Blog', '../blog/index.html', 'You want longer guides, like speaking with confidence.'],
      ['🏛️', 'System design notes', '../index.html', 'Back to the system design site.'],
    ]],
  ];

  // “What do you need right now?” — a situation → the 2–3 tools that fit (hrefs from GROUPS)
  const NEED = [
    ['⏱️', 'I only have 2 minutes', 'सिर्फ़ 2 मिनट हैं', ['#/review', '#/mistakes', '#/hindisounds']],
    ['✉️', 'I must write a message now', 'अभी मैसेज लिखना है', ['#/mywork', '#/reply', '#/templates']],
    ['🗓️', 'I have a stand-up or meeting soon', 'जल्द मीटिंग / स्टैंड-अप है', ['#/standup', '#/roleplay', '#/phrases']],
    ['📞', 'I miss details on calls', 'कॉल में बातें छूट जाती हैं', ['#/hear', '#/listen', '#/phrases']],
    ['🤔', 'I think in Hindi first', 'पहले हिंदी में सोचता / सोचती हूँ', ['#/fromhindi', '#/sayit', '#/explain']],
    ['🔊', 'People ask me to repeat', 'लोग दोबारा बोलने को कहते हैं', ['#/hindisounds', '#/sounds', '#/listen']],
    ['🚌', 'I’m on the bus — no typing', 'बस / रास्ते में हूँ', ['#/listen', '#/hear', '#/review']],
    ['🎤', 'I have an interview', 'इंटरव्यू है', ['#/behave', '#/speak1', '#/roleplay']],
    ['😶', 'I get stuck when I speak', 'बोलते समय अटक जाता / जाती हूँ', ['#/speak1', '#/explain', '#/listen']],
  ];

  // live badges so the hub also says where work is waiting
  const badge = (href) => {
    if (href === '#/review') { const n = en.srs.due().length; return n ? n + ' due' : null; }
    if (href === '#/mistakes' && en.notebook) { const n = en.notebook.count(); return n ? n + ' saved' : null; }
    if (href === '#/daily' && en.daily) return en.daily.doneToday() ? '✅ done today' : 'not done yet';
    return null;
  };

  // 📲 how to install the site as an app (manifest.webmanifest + sw.js make it work offline)
  SD.pages.app = (app) => {
    const standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
    const step = (n, t) => h('li', null, t); // the <ol> numbers the steps
    let installBtn = null;
    if (en.installPrompt) installBtn = h('button', { class: 'btn primary big-btn', type: 'button', onclick: async () => { en.installPrompt.prompt(); en.installPrompt = null; installBtn.remove(); } }, '📲 Install the app now');
    app.append(h('section', { class: 'hero' },
      h('h1', null, '📲 Use it like an ', h('em', null, 'app')),
      h('p', { class: 'lead' }, 'Put English, Simply on your phone’s home screen. It opens in one tap, loads instantly, and works offline — on the bus, in the metro, anywhere.'),
      h('p', { class: 'hi-m', lang: 'hi' }, h('span', { class: 'hi-tag' }, 'हिंदी में'), ' इसे फ़ोन की होम स्क्रीन पर ऐप की तरह जोड़ो — एक टैप में खुलेगा और बिना इंटरनेट के भी चलेगा।')));
    if (standalone) app.append(h('div', { class: 'card', style: { borderColor: 'var(--good)' } }, '✅ You are already using it as an app. Nice!'));
    if (installBtn) app.append(h('div', { class: 'w-row', style: { margin: '0 0 16px' } }, installBtn));
    app.append(h('div', { class: 'grid grid-2' },
      h('div', { class: 'card' }, h('h3', null, '🤖 Android (Chrome)'), h('ol', null,
        step('1.', 'Open this site in Chrome.'), step('2.', 'Tap the ⋮ menu (top right).'), step('3.', 'Tap “Install app” or “Add to Home screen”.'), step('4.', 'Open it from the new icon.'))),
      h('div', { class: 'card' }, h('h3', null, '🍎 iPhone (Safari)'), h('ol', null,
        step('1.', 'Open this site in Safari.'), step('2.', 'Tap the Share button (square with ↑).'), step('3.', 'Tap “Add to Home Screen”.'), step('4.', 'Open it from the new icon.')))),
      en.section('📴 Offline', null, h('div', { class: 'card' }, h('ul', { class: 'plain-list' },
        h('li', null, 'After you open the site once with internet, everything is saved on your phone.'),
        h('li', null, 'Without internet, lessons, words, Hindi, Daily 10 and practice still work.'),
        h('li', null, 'Speaking checks (🎙️) need internet in most browsers — listening (🔊) usually works offline.'),
        h('li', null, 'Updates download quietly in the background and appear the next time you open it.')))));
  };
  // Android Chrome offers a one-tap install: keep the event so the 📲 page can show a button
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); en.installPrompt = e; });

  SD.pages.menu = (app) => {
    app.append(h('section', { class: 'hero' },
      h('h1', null, '🧰 All ', h('em', null, 'tools')),
      h('p', { class: 'lead' }, 'Everything on this site, in one place. Not sure? Read the grey line under each one — it says when to use it. If you only do one thing, do the Daily 10.')));
    const card = ([e, name, href, when]) => {
      const b = badge(href);
      return h('a', { class: 'menu-card', href },
        h('span', { class: 'mc-e' }, e),
        h('span', null, h('b', null, name, b ? h('span', { class: 'menu-badge' }, b) : null), h('small', null, when)));
    };
    // 🧭 the chooser
    const byHref = Object.fromEntries(GROUPS.flatMap(([, items]) => items.map((x) => [x[2], x])));
    const picked = h('div');
    const chips = h('div', { class: 'chipset need-chips' });
    const pick = (k) => {
      chips.querySelectorAll('.fchip').forEach((c, i) => c.classList.toggle('on', i === k));
      picked.innerHTML = '';
      const [e, label, , hrefs] = NEED[k];
      picked.append(h('div', { class: 'card need-box' }, h('div', { class: 'mini-title' }, e, ' ', label, ' → start with the first one'),
        h('div', { class: 'menu-grid' }, hrefs.map((x) => byHref[x]).filter(Boolean).map(card))));
    };
    NEED.forEach(([e, label, hi], k) => chips.append(h('button', { class: 'fchip', type: 'button', onclick: () => pick(k) }, e, ' ', label, en.settings.get().hindi === false ? null : h('span', { class: 'small muted', lang: 'hi' }, ' · ', hi))));
    app.append(en.section('🧭 What do you need right now?', null, chips, picked));
    GROUPS.forEach(([title, items]) => app.append(en.section(title, null, h('div', { class: 'menu-grid' }, items.map(card)))));
  };
})(window.SD);
