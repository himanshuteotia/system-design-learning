// Puts the picture diagrams (en-illus-*.js) at the top of the lessons they explain,
// so those lessons open with a picture before the rules. Loaded after every l-*.js file.
(function (SD) {
  'use strict';
  const en = SD.en;
  const P = {
    place: ['ill-place', 'Picture it: where is the cat?', 'Tap each word and watch the cat move. Say the sentence out loud, then press <b>Test me</b>.'],
    motion: ['ill-motion', 'Movement in pictures', 'Tap a picture. Notice the second meaning — the one you hear in the office.'],
    time: ['ill-time-span', 'Time words on one work day', 'Compare <b>by</b> and <b>until</b>, then <b>for</b> and <b>since</b>. Which one is a deadline?'],
    articles: ['ill-articles', 'Picture it: the spotlight', 'Watch where the spotlight goes: any one (a), the one we know (the), or all of them (nothing).'],
    unc: ['ill-uncountable', 'Piles and containers', 'Pick a word, then add containers. Say each phrase: “a piece of advice”, “two cups of coffee”.'],
    compare: ['ill-compare', 'Three of everything', 'Pick an adjective and read the three labels. Which ones use <b>more</b>? Which are irregular?'],
    train: ['ill-train', 'The sentence train', 'Switch between statement and question. Watch which wagon jumps to the front.'],
    mouth: ['ill-mouth', 'Mouth pictures', 'Tap a sound, look in a mirror and copy the picture. Then play the minimal pair.'],
    signs: ['ill-signs', 'Connectors as road signs', 'Tap each sign. Which connectors change direction? Which point to a result?'],
    dial: ['ill-dial', 'The politeness dial', 'Choose who you are writing to, then turn the dial until the face is happy and you are in the best zone.'],
    email: ['ill-email', 'Anatomy of an email', 'Tap each numbered part. Which line is the most important one?'],
    standup: ['ill-standup', 'The stand-up in pictures', 'Tap each panel and look at the tense shape under it. Then play the full stand-up.'],
    meeting: ['ill-meeting', 'The meeting metro map', 'Tap the stations in order and say one phrase from each.'],
  };
  const ADD = {
    'en-word-order': ['train'], 'core-questions': ['train'], 'write-sentences': ['train'],
    'snd-consonants': ['mouth'],
    'core-articles': ['articles'], 'fix-articles-plurals': ['articles', 'unc'], 'core-nouns': ['unc'],
    'core-prep-time': ['time'], 'core-prep-place': ['place', 'motion'], 'fix-prepositions': ['place', 'time'], 'tense-pres-perf': ['time'],
    'core-comparatives': ['compare'],
    'office-connectors': ['signs'], 'write-linking': ['signs'],
    'office-requests': ['dial'], 'write-tone': ['dial'], 'fix-politeness': ['dial'], 'office-professional': ['dial'],
    'write-email': ['email'], 'office-vocab-email-chat': ['email'],
    'office-updates': ['standup'], 'tense-office-fix': ['standup'],
    'speak-meetings': ['meeting'], 'office-vocab-meetings': ['meeting'],
  };
  const by = en.byId();
  Object.entries(ADD).forEach(([lid, keys]) => {
    const L = by[lid];
    if (!L) { console.warn('l-illus: no lesson ' + lid); return; }
    L.w = keys.map((k) => ({ id: P[k][0], title: P[k][1], try: P[k][2] })).concat(L.w || []);
  });
})(window.SD);
