// 🗂️ Which practice? — one card per practice mode: what it trains, how long, your results, and a ⭐ suggestion.
// Reads only what the site stores: py-rate (latest result per question), py-log (dated answers), py-rules, py-daily.
(function (SD) {
  'use strict';
  const { h } = SD;
  const sum = (a) => a.reduce((x, y) => x + y, 0);

  // id = the #/practice/<id> mode; pre = the py-rate key prefix; size = how many questions exist
  SD.pyPracticeModes = [
    { id: 'daily', e: '☀️', name: 'Today’s 5 minutes', min: 5, trains: 'A short mix of quiz, predict and spot-the-bug. The best daily habit.', hi: 'रोज़ की आदत: हर चीज़ का छोटा मिश्रण।' },
    { id: 'rules', e: '📌', name: 'Rule cards', min: 3, trains: 'Remember the key rule of each lesson, with spaced review.', hi: 'हर lesson का मुख्य नियम याद रखना।' },
    { id: 'words', e: '🃏', name: 'Word cards', min: 3, trains: 'Python words: flip a term to check its meaning, or read a meaning and type the term.', hi: 'Python के शब्द: term देखिए, मतलब याद कीजिए, पलटकर English और Hindi देखिए।' },
    { id: 'quiz', e: '🧠', name: 'Quiz questions', pre: 'quiz', min: 5, trains: 'Understanding: choose the right answer and read why.', hi: 'समझ: सही जवाब चुनिए और कारण पढ़िए।', size: () => sum(SD.py.map((l) => (l.quiz || []).length)) },
    { id: 'predict', e: '🔮', name: 'Predict the output', pre: 'out', min: 5, trains: 'Reading code: say what it prints before you run it.', hi: 'Code पढ़ना: चलाने से पहले बताइए क्या print होगा।', size: () => (SD.pyPredictPool ? SD.pyPredictPool().length : 0) },
    { id: 'bugs', e: '🐞', name: 'Spot the bug', pre: 'bug', min: 5, trains: 'Errors: guess the error message, then see the fix.', hi: 'Errors: error message का अंदाज़ा लगाइए, फिर fix देखिए।', size: () => (SD.pyErrors || []).length },
    { id: 'spot', e: '🔍', name: 'Spot the mistake', pre: 'spot', min: 3, trains: 'Explaining: two colleagues answer; pick the one who is right, and learn why the other is wrong.', hi: 'समझाना: दो साथी जवाब देते हैं; सही वाला चुनिए, और जानिए दूसरा क्यों ग़लत है।', size: () => Object.keys(SD.pyExplainRight || {}).length },
    { id: 'which', e: '❌', name: 'Which is right?', pre: 'which', min: 3, trains: 'Seeing a mistake before it bites you: two snippets, one has a classic trap. Pick the correct one.', hi: 'गलती पकड़ना: दो snippets, एक में आम गलती है। सही वाला चुनिए।', size: () => Object.keys(SD.pyWrongRight || {}).length },
    { id: 'change', e: '✏️', name: 'Change it', pre: 'chal', min: 4, trains: 'Fixing code: change a short program until it prints the target output. Python checks it for you.', hi: 'कोड ठीक करना: छोटे program को बदलिए जब तक वह target output न छापे। Python खुद जाँचता है।', size: () => Object.keys(SD.pyChallenge || {}).length },
    { id: 'proveit', e: '🧪', name: 'Prove it', pre: 'proveit', min: 3, trains: 'Reading code: guess what a short snippet prints, then run it. Each one breaks a common wrong idea.', hi: 'कोड पढ़ना: छोटा कोड क्या छापेगा, अंदाज़ा लगाइए, फिर चलाकर देखिए। हर एक किसी आम ग़लत सोच को तोड़ता है।', size: () => Object.keys(SD.pyProveGuess || {}).length },
    { id: 'drill', e: '🧑‍💻', name: 'Coding drills', pre: 'drill', min: 10, trains: 'Writing: solve the lesson tasks yourself.', hi: 'लिखना: lesson के tasks ख़ुद हल कीजिए।', size: () => sum(SD.py.map((l) => (l.tryit || []).length)) },
    { id: 'fix', e: '🧪', name: 'Fix the test', pre: 'fix', min: 10, trains: 'Real work: make failing pytest tests pass.', hi: 'असली काम: fail हो रहे pytest tests को pass कराइए।', size: () => (SD.pyFixTests || []).length },
    { id: 'listen', e: '🎧', name: 'Listen and fill', pre: 'listen', min: 3, trains: 'English + rules: listen and type the missing word.', hi: 'English और नियम: सुनिए और छूटा शब्द लिखिए।', size: () => SD.py.filter((l) => l.remember).length },
    { id: 'chart', e: '📊', name: 'Which chart?', pre: 'chart', min: 3, trains: 'Charts: read matplotlib code and pick the picture.', hi: 'Charts: code पढ़कर सही तस्वीर चुनिए।', size: () => (SD.pyChartQs || []).length },
    { id: 'rebuild', e: '🧩', name: 'Rebuild a chart', pre: 'rebuild', min: 5, trains: 'Charts: put code lines in order to draw a target.', hi: 'Charts: lines को सही क्रम में रखकर chart बनाइए।', size: () => (SD.pyChartQs || []).length },
  ];

  const dayKey = (t) => new Date(t).toLocaleDateString('en-CA');
  const ago = (t, now) => {
    if (!t) return '';
    const d = Math.round((new Date(dayKey(now)) - new Date(dayKey(t))) / 86400000);
    return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`;
  };

  // per mode: { tried, size, right, redo, last } — plus due rule cards and today's daily
  SD.pyPracticeStats = (now = Date.now()) => {
    const rate = SD.store.get('py-rate', {}), log = SD.store.get('py-log', []);
    const out = {};
    SD.pyPracticeModes.forEach((m) => {
      if (!m.pre) return;
      const vals = Object.entries(rate).filter(([k, v]) => k.startsWith(m.pre + ':') && (v === 0 || v === 1)).map(([, v]) => v);
      const times = log.filter(([, k]) => k.startsWith(m.pre + ':')).map(([t]) => t);
      out[m.id] = { tried: vals.length, size: m.size(), right: sum(vals), redo: vals.filter((v) => v === 0).length, last: times.length ? Math.max(...times) : 0 };
    });
    const rules = SD.store.get('py-rules', {}), today = dayKey(now);
    const ruleCards = SD.pyRuleDeck ? SD.pyRuleDeck(Object.keys(SD.pyStages)).cards : [];
    // due = reviewed before and its date has come; new = never reviewed yet
    out.rules = { tried: Object.keys(rules).length, size: ruleCards.length, due: ruleCards.filter((c) => c.state.due && c.due).length, fresh: ruleCards.filter((c) => !c.state.due).length };
    const wd = SD.pyGlossDeck ? SD.pyGlossDeck(Object.keys(SD.pyStages)).cards : [];
    out.words = { tried: wd.filter((c) => c.state.due).length, size: wd.length, due: wd.filter((c) => c.state.due && c.due).length, fresh: wd.filter((c) => !c.state.due).length };
    const daily = SD.store.get('py-daily', {});
    const days = Object.keys(daily).sort();
    out.daily = { doneToday: !!daily[today], days: days.length, lastDay: days[days.length - 1] || '' };
    return out;
  };

  // ⭐ what to do next: [modeId, reason]
  SD.pyPracticeSuggest = (S) => {
    if (!S.daily.doneToday) return ['daily', 'You have not done today’s 5 minutes yet.'];
    if (S.rules.due) return ['rules', `${S.rules.due} rule card${S.rules.due === 1 ? ' is' : 's are'} due today.`];
    if (S.words.due) return ['words', `${S.words.due} word card${S.words.due === 1 ? ' is' : 's are'} due today.`];
    const withPre = SD.pyPracticeModes.filter((m) => m.pre && S[m.id].size);
    const redo = withPre.slice().sort((a, b) => S[b.id].redo - S[a.id].redo)[0];
    if (redo && S[redo.id].redo >= 3) return [redo.id, `${S[redo.id].redo} questions here to get right again.`];
    const least = withPre.slice().sort((a, b) => S[a.id].tried / S[a.id].size - S[b.id].tried / S[b.id].size)[0];
    return [least.id, S[least.id].tried ? 'You have done the least of this one.' : 'You have not tried this one yet.'];
  };

  const line = (m, s, now) => {
    if (m.id === 'daily') return s.doneToday ? `✅ Done today · ${s.days} day${s.days === 1 ? '' : 's'} in all` : s.days ? `Not yet today · ${s.days} day${s.days === 1 ? '' : 's'} in all` : 'Not started yet';
    if (m.id === 'rules') return s.tried ? `${s.tried} card${s.tried === 1 ? '' : 's'} reviewed · ${s.due} due now` + (s.fresh ? ` · ${s.fresh} new` : '') : `Not started · ${s.fresh} cards`;
    if (m.id === 'words') return s.tried ? `${s.tried} word${s.tried === 1 ? '' : 's'} learned · ${s.due} due now · ${s.fresh} new` : `Not started · ${s.size} words`;
    if (!s.tried) return `Not started · ${s.size} questions`;
    return `${s.tried} of ${s.size} done · ${Math.round((100 * s.right) / s.tried)}% right` + (s.redo ? ` · ${s.redo} to redo` : '') + (s.last ? ` · ${ago(s.last, now)}` : '');
  };

  // the panel: a <details> with a card per mode (each a link to #/practice/<id>)
  SD.pyPracticeHub = (open, current, now = Date.now()) => {
    const S = SD.pyPracticeStats(now), [best, why] = SD.pyPracticeSuggest(S);
    const showHi = SD.store.get('py-hub-hi', false);
    const grid = h('div', { class: 'py-hub-grid' + (showHi ? '' : ' no-hi') });
    SD.pyPracticeModes.forEach((m) => {
      const s = S[m.id];
      grid.append(h('a', { class: 'py-hub-card' + (m.id === best ? ' best' : '') + (m.id === current ? ' now' : ''), href: '#/practice/' + m.id },
        h('div', { class: 'py-hub-top' }, h('b', null, m.e, ' ', m.name), h('span', { class: 'muted small' }, `~${m.min} min`)),
        m.id === best ? h('div', { class: 'py-hub-star' }, '⭐ Try this next — ', why) : null,
        h('div', { class: 'small' }, m.trains),
        h('div', { class: 'small py-hub-hi' }, '🇮🇳 ', m.hi),
        h('div', { class: 'muted small py-hub-stat' }, line(m, s, now))));
    });
    const hiT = SD.kit.toggle('Hindi', (v) => { SD.store.set('py-hub-hi', v); grid.classList.toggle('no-hi', !v); }, showHi);
    const d = h('details', { class: 'card py-hub' }, h('summary', null, '🗂️ Which practice? All ', String(SD.pyPracticeModes.length), ' kinds, what each trains and your results'),
      h('div', { class: 'py-hub-bar' }, h('span', { class: 'muted small' }, 'Pick by what you want to get better at. Short on time? ☀️ is enough.'), hiT), grid);
    d.open = !!open;
    return d;
  };
})(window.SD);
