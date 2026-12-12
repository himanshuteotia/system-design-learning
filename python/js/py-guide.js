// #/guide — "How to use this site": what each tool is for, a plan for the time you have today, and a weekly rhythm.
// Simple English with a Hindi line under each part (the learner asked for Hindi help).
(function (SD) {
  'use strict';
  const { h, kit } = SD;

  // [emoji, name, link, what it is for, when to use it, Hindi]
  SD.pyGuideTools = [
    ['📗', 'Lessons', '#/', 'Learn one idea: why it matters → a picture → small code you can ▶ Run → a playground → mistakes to avoid → exercises → quiz. Press “Mark as done” at the end. 🔊 reads the key parts aloud — listen, then read along.', 'One lesson a day (20–40 minutes).', 'हर lesson एक idea सिखाता है। Code ▶ Run करें, playground में बदलकर देखें, exercises और quiz करें, फिर “Mark as done” दबाएं। 🔊 दबाकर मुख्य बातें सुनें — सुनने की practice भी होगी।'],
    ['☀️', 'Today’s 5 minutes', '#/practice/daily', 'A short mix of 5: a quiz question, 🧪 guess what code prints (then run it), a bug (or ✏️ a code change, once you finish a lesson that has one), 🔍 spot the mistake (or ❌/✅ which code is right), and 🔮 predict or 🗣️ explain it back. Things you missed come back more often.', 'Every day, even on days without a lesson.', 'रोज़ 5 मिनट का mix practice — जो गलत हुआ वह फिर से आएगा। Lesson न हो तब भी यह करें।'],
    ['📌', 'Rule cards', '#/practice/rules', 'The one key rule of each lesson you finished, shown again after 1, 3, 7, 21 and 60 days — just before you would forget it.', 'When Home says cards are due (2 minutes).', 'हर पूरे lesson का एक मुख्य नियम 1, 3, 7, 21, 60 दिन बाद फिर दिखता है — भूलने से ठीक पहले।'],
    ['🃏', 'Word cards', '#/practice/words', 'The glossary as flashcards: see a Python word, say what it means, flip for the English and Hindi meaning. Up to 15 new words a day; the ones you forget come back first.', 'When a lesson uses a word you are not sure about (3 minutes).', 'Glossary flashcards: शब्द देखिए, मतलब बोलिए, पलटकर English और Hindi देखिए। रोज़ 15 नए शब्द तक।'],
    ['🧪', 'Fix the test', '#/practice/fix', 'A small function with a bug and its pytest tests. Read what pytest says, change the code, run the tests again — the real work loop. The tests run in your browser.', 'After the Testing lesson, once or twice a week.', 'Bug वाला छोटा function और उसके pytest tests। pytest का message पढ़ें, code बदलें, फिर tests चलाएं — असली काम का तरीका। Tests आपके browser में ही चलते हैं।'],
    ['🛠️', 'Guided projects', '#/build', 'Build a real script in small steps. The site checks your code automatically — even with other inputs, so it must really work.', 'At the end of each stage (one per week).', 'छोटे steps में असली script बनाएं। Site आपका code खुद check करती है। हर stage के अंत में एक project।'],
    ['🩺', 'Error helper', '#/errors', 'Paste an error message and get a simple explanation, the usual causes and broken + fixed code. It also appears under ▶ Run when your code fails.', 'Whenever you are stuck on an error.', 'Error आए तो message यहाँ paste करें — आसान भाषा में मतलब, कारण और सही code मिलेगा।'],
    ['🐍', 'Playground', '#/play', 'An empty editor with real Python. Try your own ideas; your code is saved in this browser.', 'When you want to test something quickly.', 'खाली editor जिसमें असली Python चलता है। अपने ideas आज़माएं; code इसी browser में save रहता है।'],
    ['📄', 'Cheat sheet & 📖 Glossary', '#/cheatsheet', 'Short reminders of the syntax, and simple meanings of every word used on the site.', 'When you forget how to write something.', 'Syntax भूल जाएं तो cheat sheet देखें; किसी शब्द का मतलब glossary में।'],
    ['📝', 'Revision sheets', '#/revise/basics', 'One page per stage: the rule of every lesson, a short example, the most common mistake and a mini test with an answer key. You can print it.', 'Before you start the next stage, and before an interview.', 'हर stage का एक page: हर lesson का नियम, छोटा example, आम गलती और एक छोटा test। Print भी कर सकते हैं। अगला stage शुरू करने से पहले पढ़ें।'],
    ['🧾', 'Talk about your code', '#/talk', 'Short office-English sentences for describing a script, reporting a bug, asking for help, code review and stand-ups. Listen, say them out loud, then fill the missing word.', 'Before a stand-up or a code review, or 5 minutes on any day.', 'Script, bug, code review और stand-up के बारे में बोलने के छोटे office-English वाक्य। सुनें, ज़ोर से बोलें, फिर खाली शब्द भरें।'],
    ['📈', 'My progress', '#/progress', 'Lessons, projects, quiz results and your last 14 days in one place — plus your weak spots and what to do next.', 'Once a week, to plan the next week.', 'हफ्ते में एक बार देखें: क्या हुआ, कहाँ कमज़ोर हैं, आगे क्या करें।'],
  ];

  // what to do with the time you have today
  SD.pyGuidePlans = [
    ['10', '⏱️ 10 minutes', [['☀️', 'Today’s 5 minutes', '#/practice/daily', 5], ['📌', 'Rule cards that are due', '#/practice/rules', 2], ['📄', 'Read one cheat-sheet box out loud', '#/cheatsheet', 3]]],
    ['30', '⏱️ 30 minutes', [['☀️', 'Today’s 5 minutes', '#/practice/daily', 5], ['📗', 'Half of the next lesson: read + ▶ Run every example', null, 20], ['🐍', 'Change one example in the playground', '#/play', 5]]],
    ['60', '⏱️ 1 hour', [['☀️', 'Today’s 5 minutes', '#/practice/daily', 5], ['📗', 'The next lesson, all of it, with the quiz', null, 35], ['✍️', 'Its exercises — type the code yourself, no copy-paste', null, 15], ['📌', 'Rule cards that are due', '#/practice/rules', 5]]],
    ['120', '⏱️ 2 hours (weekend)', [['☀️', 'Today’s 5 minutes', '#/practice/daily', 5], ['🛠️', 'The guided project of your current stage', '#/build', 75], ['📈', 'Look at your progress and weak spots', '#/progress', 10], ['🔁', 'Re-read one weak lesson', '#/progress', 30]]],
  ];

  SD.pages.guide = (app) => {
    const next = SD.pyOrdered().find((l) => !SD.pyDone.has(l.id));
    const nextHref = next ? '#/learn/' + next.id : '#/progress';
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🗺️ How to use this site'),
      h('p', { class: 'lead' }, 'You learn programming by ', h('b', null, 'doing'), ', a little every day. Reading alone is not enough: run the code, change it, break it, fix it.'),
      h('p', { class: 'py-rem-hi', html: '🇮🇳 Programming करके सीखी जाती है, थोड़ा-थोड़ा रोज़। सिर्फ़ पढ़ना काफ़ी नहीं: code चलाएं, बदलें, तोड़ें, ठीक करें।' })));

    // the daily loop as a small diagram
    const loop = [['📗', 'Learn', 'a lesson'], ['▶', 'Run', 'every example'], ['✍️', 'Write', 'the exercises'], ['☀️', 'Practise', '5 minutes'], ['📌', 'Review', 'rule cards']];
    app.append(h('div', { class: 'section' }, h('div', { class: 'section-title' }, '🔁 The daily loop'),
      h('div', { class: 'card' }, h('div', { class: 'py-loop' }, loop.map(([e, t, s], i) => [h('div', { class: 'py-loop-step' }, h('div', { class: 'big-emoji' }, e), h('b', null, t), h('span', { class: 'muted small' }, s)), i < loop.length - 1 ? h('span', { class: 'py-loop-arrow' }, '→') : null])),
        h('p', { class: 'small muted', style: { textAlign: 'center' } }, 'Then tomorrow, again. Small and regular beats big and rare.'))));

    // time picker
    let pick = '30';
    const planBox = h('div');
    const draw = () => {
      const P = SD.pyGuidePlans.find((p) => p[0] === pick);
      planBox.innerHTML = '';
      planBox.append(h('ol', { class: 'py-guide-plan' }, P[2].map(([e, t, href, min]) => h('li', null, h('span', null, e + ' '), h('a', { href: href || nextHref }, t), h('span', { class: 'muted small' }, ` · ${min} min`)))),
        h('p', { class: 'small muted' }, next ? `Your next lesson: ${next.e} ${next.title}` : 'You finished all lessons — use the time for projects and review. 🎉'));
    };
    app.append(h('div', { class: 'section' }, h('div', { class: 'section-title' }, '⏱️ How much time do you have today?'),
      h('div', { class: 'card' }, kit.pills(SD.pyGuidePlans.map((p) => [p[0], p[1]]), pick, (v) => { pick = v; draw(); }), planBox,
        h('p', { class: 'py-rem-hi', html: '🇮🇳 कम समय हो तो भी 5 मिनट practice करें — रोज़ की आदत सबसे ज़रूरी है।' }))));
    draw();

    // what each tool is for
    app.append(h('div', { class: 'section' }, h('div', { class: 'section-title' }, '🧰 What each part is for'),
      h('div', { class: 'py-guide-grid' }, SD.pyGuideTools.map(([e, name, href, what, when, hi]) =>
        h('a', { class: 'card py-guide-card', href }, h('div', null, h('span', { class: 'big-emoji' }, e), ' ', h('b', null, name)),
          h('p', null, what), h('p', { class: 'small' }, h('b', null, 'When: '), when), h('p', { class: 'py-rem-hi small', html: '🇮🇳 ' + hi }))))));

    // a week
    const week = [['Mon–Thu', '📗 one lesson + ☀️ 5 minutes'], ['Fri', '📗 one lesson, or catch up'], ['Sat', '🛠️ the guided project of the stage'], ['Sun', '📈 look at progress · 🔁 re-read a weak lesson · rest']];
    app.append(h('div', { class: 'section' }, h('div', { class: 'section-title' }, '📅 A normal week'),
      h('div', { class: 'card' }, h('table', { class: 'py-pred' }, week.map(([d, t]) => h('tr', null, h('td', null, h('b', null, d)), h('td', null, t)))),
        h('p', { class: 'small', html: 'About <b>5–7 hours a week</b> → the whole course in about 9 weeks (see the 🧭 <a href="#/plan">Study plan</a>). Slower is fine — just do not stop for many days.' }),
        h('p', { class: 'py-rem-hi small', html: '🇮🇳 हफ्ते में लगभग 5–7 घंटे → पूरा course करीब 9 हफ्तों में। धीरे चलना ठीक है — बस कई दिन तक रुकें नहीं।' }))));

    // tips
    app.append(h('div', { class: 'section' }, h('div', { class: 'section-title' }, '💡 Five habits that help'),
      h('div', { class: 'card' }, h('ol', null,
        h('li', { html: '<b>Type the code yourself.</b> Copy-paste skips the learning; typing makes your fingers and eyes remember.' }),
        h('li', { html: '<b>Guess before you run.</b> Say what it will print, then press ▶ Run. That is what 🔮 Predict practises.' }),
        h('li', { html: '<b>Read the last line of an error first.</b> Then the 🩺 helper under the output.' }),
        h('li', { html: '<b>Change one thing at a time</b> in the examples and see what happens. Breaking code on purpose is learning.' }),
        h('li', { html: '<b>Explain it in your own words</b> — to a colleague, or out loud. If you cannot, re-read the “Remember” box.' })),
        h('p', { class: 'py-rem-hi small', html: '🇮🇳 Code खुद type करें · चलाने से पहले अंदाज़ा लगाएं · error की आखिरी line पहले पढ़ें · एक बार में एक चीज़ बदलें · अपने शब्दों में समझाएं।' }))));

    app.append(h('div', { style: { textAlign: 'center', margin: '20px 0' } }, h('a', { class: 'btn primary big', href: nextHref }, next ? (SD.pyDone.count() ? `Continue: ${next.title} →` : 'Start lesson 1 →') : '📈 See my progress')));
  };
})(window.SD);
