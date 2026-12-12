// Grammar engine: irregular verbs, verb forms, the 12-tense conjugator (active + passive),
// and comparative / superlative rules. Used by the tense machine, passive flip, comparatives
// widget, irregular-verb trainer and the grammar sheet.
(function (SD) {
  'use strict';
  const en = SD.en;
  const g = (en.g = {});

  // base past participle  — "a/b" = both are correct (first one is used when generating sentences)
  const IRR = `arise arose arisen|awake awoke awoken|be was/were been|bear bore borne|beat beat beaten|become became become|begin began begun|bend bent bent|bet bet bet|bind bound bound|bite bit bitten|bleed bled bled|blow blew blown|break broke broken|breed bred bred|bring brought brought|broadcast broadcast broadcast|build built built|burn burned/burnt burned/burnt|burst burst burst|buy bought bought|catch caught caught|choose chose chosen|come came come|cost cost cost|creep crept crept|cut cut cut|deal dealt dealt|dig dug dug|do did done|draw drew drawn|dream dreamed/dreamt dreamed/dreamt|drink drank drunk|drive drove driven|eat ate eaten|fall fell fallen|feed fed fed|feel felt felt|fight fought fought|find found found|fit fit/fitted fit/fitted|flee fled fled|fly flew flown|forbid forbade forbidden|forecast forecast forecast|forget forgot forgotten|forgive forgave forgiven|freeze froze frozen|get got got/gotten|give gave given|go went gone|grind ground ground|grow grew grown|hang hung hung|have had had|hear heard heard|hide hid hidden|hit hit hit|hold held held|hurt hurt hurt|keep kept kept|kneel knelt knelt|know knew known|lay laid laid|lead led led|lean leaned/leant leaned/leant|learn learned/learnt learned/learnt|leave left left|lend lent lent|let let let|lie lay lain|light lit lit|lose lost lost|make made made|mean meant meant|meet met met|mislead misled misled|mistake mistook mistaken|overcome overcame overcome|pay paid paid|prove proved proved/proven|put put put|quit quit quit|read read read|rebuild rebuilt rebuilt|ride rode ridden|ring rang rung|rise rose risen|run ran run|say said said|see saw seen|seek sought sought|sell sold sold|send sent sent|set set set|shake shook shaken|shine shone shone|shoot shot shot|show showed shown|shrink shrank shrunk|shut shut shut|sing sang sung|sink sank sunk|sit sat sat|sleep slept slept|slide slid slid|speak spoke spoken|speed sped sped|spell spelled/spelt spelled/spelt|spend spent spent|spill spilled/spilt spilled/spilt|spin spun spun|split split split|spread spread spread|stand stood stood|steal stole stolen|stick stuck stuck|sting stung stung|strike struck struck|swear swore sworn|sweep swept swept|swim swam swum|swing swung swung|take took taken|teach taught taught|tear tore torn|tell told told|think thought thought|throw threw thrown|understand understood understood|undertake undertook undertaken|upset upset upset|wake woke woken|wear wore worn|weep wept wept|win won won|withdraw withdrew withdrawn|write wrote written`;
  g.irregular = IRR.split('|').map((row) => {
    const [base, past, pp] = row.split(' ');
    const p1 = past.split('/')[0], pp1 = pp.split('/')[0];
    const pattern = base === p1 && p1 === pp1 ? 'AAA' : p1 === pp1 ? 'ABB' : base === pp1 ? 'ABA' : 'ABC';
    return { base, past, pp, pattern };
  });
  // Rough CEFR level for the trainer: the 60 most common irregulars first
  const COMMON = 'be have do say go get make know think take see come give find tell become leave feel bring begin keep hold write stand hear let mean set meet run pay sit speak lie lead read grow lose fall send build understand draw break spend cut rise drive buy wear choose eat drink sleep sing swim fly forget teach throw win sell catch'.split(' ');
  g.irregular.forEach((v) => { const k = COMMON.indexOf(v.base); v.lvl = k < 0 ? 'B1' : k < 30 ? 'A1' : 'A2'; });
  const irrMap = Object.fromEntries(g.irregular.map((v) => [v.base, v]));

  const VOW = 'aeiou';
  const DOUBLE_2SYL = new Set(['begin', 'prefer', 'admit', 'forget', 'occur', 'refer', 'commit', 'permit', 'regret', 'submit', 'control', 'upset', 'omit', 'equip', 'transfer']);
  const doubles = (v) => DOUBLE_2SYL.has(v) || /^[^aeiou]*[aeiou][^aeiouwxy]$/.test(v) || /^qu[aeiou][^aeiouwxy]$/.test(v);

  g.third = (v) => {
    if (v === 'be') return 'is';
    if (v === 'have') return 'has';
    if (/(s|sh|ch|x|z|o)$/.test(v)) return v + 'es';
    if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies';
    return v + 's';
  };
  g.ing = (v) => {
    if (v === 'be') return 'being';
    if (/ie$/.test(v)) return v.slice(0, -2) + 'ying';
    if (/[^aeiouy]e$/.test(v) && v !== 'be') return v.slice(0, -1) + 'ing';
    if (doubles(v)) return v + v.slice(-1) + 'ing';
    return v + 'ing';
  };
  const regPast = (v) => {
    if (/e$/.test(v)) return v + 'd';
    if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ied';
    if (doubles(v)) return v + v.slice(-1) + 'ed';
    return v + 'ed';
  };
  g.past = (v) => (irrMap[v] ? irrMap[v].past.split('/')[0] : regPast(v));
  g.pp = (v) => (irrMap[v] ? irrMap[v].pp.split('/')[0] : regPast(v));
  g.isIrregular = (v) => !!irrMap[v];
  g.forms = (v) => ({ base: v, s: g.third(v), ing: g.ing(v), past: irrMap[v] ? irrMap[v].past : regPast(v), pp: irrMap[v] ? irrMap[v].pp : regPast(v), irregular: !!irrMap[v] });

  // ---------- Tenses ----------
  g.tenses = {
    'pres-simple': { name: 'Present simple', time: 'present', aspect: 'simple', when: 'every day', form: 'V / V+s · do/does', use: 'Habits, facts, routines, timetables' },
    'pres-cont': { name: 'Present continuous', time: 'present', aspect: 'continuous', when: 'right now', form: 'am/is/are + V-ing', use: 'Happening now, temporary situations, future arrangements' },
    'pres-perf': { name: 'Present perfect', time: 'present', aspect: 'perfect', when: 'this week', form: 'have/has + V3', use: 'Past action connected to now: experience, results, unfinished time' },
    'pres-perf-cont': { name: 'Present perfect continuous', time: 'present', aspect: 'perfect continuous', when: 'for two hours', form: 'have/has been + V-ing', use: 'Activity from the past up to now (focus on duration)' },
    'past-simple': { name: 'Past simple', time: 'past', aspect: 'simple', when: 'yesterday', form: 'V2 · did', use: 'Finished actions at a finished time' },
    'past-cont': { name: 'Past continuous', time: 'past', aspect: 'continuous', when: 'at 8 pm yesterday', form: 'was/were + V-ing', use: 'In progress at a past moment; background to a story' },
    'past-perf': { name: 'Past perfect', time: 'past', aspect: 'perfect', when: 'before the meeting', form: 'had + V3', use: 'Earlier than another past action (the past of the past)' },
    'past-perf-cont': { name: 'Past perfect continuous', time: 'past', aspect: 'perfect continuous', when: 'for an hour before the meeting', form: 'had been + V-ing', use: 'Duration up to a past moment' },
    'fut-will': { name: 'Future simple (will)', time: 'future', aspect: 'simple', when: 'tomorrow', form: 'will + V', use: 'Decisions made now, predictions, promises, offers' },
    'fut-going': { name: 'Be going to', time: 'future', aspect: 'plan', when: 'next week', form: 'am/is/are going to + V', use: 'Plans and intentions; predictions from evidence' },
    'fut-cont': { name: 'Future continuous', time: 'future', aspect: 'continuous', when: 'at this time tomorrow', form: 'will be + V-ing', use: 'In progress at a future moment' },
    'fut-perf': { name: 'Future perfect', time: 'future', aspect: 'perfect', when: 'by Friday', form: 'will have + V3', use: 'Completed before a future moment' },
  };
  g.tenseKeys = Object.keys(g.tenses);

  g.subjects = {
    I: { p: 1, pl: false }, you: { p: 2, pl: true }, he: { p: 3, pl: false }, she: { p: 3, pl: false }, it: { p: 3, pl: false },
    we: { p: 1, pl: true }, they: { p: 3, pl: true }, 'the team': { p: 3, pl: false }, 'my friends': { p: 3, pl: true },
  };
  const subjInfo = (sub, plural) => g.subjects[sub] || { p: 3, pl: !!plural };
  const beNow = (si, sub) => (sub === 'I' ? 'am' : si.p === 3 && !si.pl ? 'is' : 'are');
  const bePast = (si, sub) => (sub === 'I' || (si.p === 3 && !si.pl) ? 'was' : 'were');
  const hv = (si) => (si.p === 3 && !si.pl ? 'has' : 'have');
  const dz = (si) => (si.p === 3 && !si.pl ? 'does' : 'do');

  // Returns the verb chain as words. The first word is the one that carries tense (moves in questions, takes "not").
  // voice: 'active' | 'passive'. For simple active tenses the chain may need "do" support: { chain, doSupport }
  function chain(tense, si, sub, v, voice) {
    const V3 = g.pp(v), ING = g.ing(v);
    if (voice === 'passive') {
      return {
        'pres-simple': [beNow(si, sub), V3], 'pres-cont': [beNow(si, sub), 'being', V3], 'pres-perf': [hv(si), 'been', V3], 'pres-perf-cont': [hv(si), 'been', 'being', V3],
        'past-simple': [bePast(si, sub), V3], 'past-cont': [bePast(si, sub), 'being', V3], 'past-perf': ['had', 'been', V3], 'past-perf-cont': ['had', 'been', 'being', V3],
        'fut-will': ['will', 'be', V3], 'fut-going': [beNow(si, sub), 'going', 'to', 'be', V3], 'fut-cont': ['will', 'be', 'being', V3], 'fut-perf': ['will', 'have', 'been', V3],
      }[tense];
    }
    return {
      'pres-simple': v === 'be' ? [beNow(si, sub)] : [si.p === 3 && !si.pl ? g.third(v) : v], 'pres-cont': [beNow(si, sub), ING], 'pres-perf': [hv(si), V3], 'pres-perf-cont': [hv(si), 'been', ING],
      'past-simple': v === 'be' ? [bePast(si, sub)] : [g.past(v)], 'past-cont': [bePast(si, sub), ING], 'past-perf': ['had', V3], 'past-perf-cont': ['had', 'been', ING],
      'fut-will': ['will', v], 'fut-going': [beNow(si, sub), 'going', 'to', v], 'fut-cont': ['will', 'be', ING], 'fut-perf': ['will', 'have', V3],
    }[tense];
  }

  const CONTR_POS = { 'I am': "I’m", 'you are': "you’re", 'we are': "we’re", 'they are': "they’re", 'he is': "he’s", 'she is': "she’s", 'it is': "it’s", 'I have': "I’ve", 'you have': "you’ve", 'we have': "we’ve", 'they have': "they’ve", 'he has': "he’s", 'she has': "she’s", 'it has': "it’s", 'I will': "I’ll", 'you will': "you’ll", 'he will': "he’ll", 'she will': "she’ll", 'it will': "it’ll", 'we will': "we’ll", 'they will': "they’ll", 'I had': "I’d", 'you had': "you’d", 'he had': "he’d", 'she had': "she’d", 'we had': "we’d", 'they had': "they’d" };
  const CONTR_NEG = { 'is not': 'isn’t', 'are not': 'aren’t', 'was not': 'wasn’t', 'were not': 'weren’t', 'do not': 'don’t', 'does not': 'doesn’t', 'did not': 'didn’t', 'have not': 'haven’t', 'has not': 'hasn’t', 'had not': 'hadn’t', 'will not': 'won’t' };
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  // conj({ sub, plural, verb, tense, form: 'pos'|'neg'|'q', voice, rest, contract, agent })
  // → { text, parts: [{ t, k: 'subj'|'aux'|'not'|'verb'|'rest' }] }
  g.conj = (o) => {
    const sub = o.sub, si = subjInfo(sub, o.plural), v = o.verb;
    let ch = chain(o.tense, si, sub, v, o.voice || 'active').slice();
    const simple = (o.voice || 'active') === 'active' && v !== 'be' && (o.tense === 'pres-simple' || o.tense === 'past-simple');
    if (simple && o.form !== 'pos') ch = [o.tense === 'past-simple' ? 'did' : dz(si), v]; // do-support
    const P = [];
    const subjPart = { t: sub, k: 'subj' };
    const tagChain = (arr) => arr.map((w, i) => ({ t: w, k: i === arr.length - 1 ? 'verb' : 'aux' }));
    if (o.form === 'q') {
      P.push({ t: ch[0], k: ch.length === 1 && !simple ? 'verb' : 'aux' }, subjPart, ...tagChain(ch.slice(1)));
    } else if (o.form === 'neg') {
      P.push(subjPart, { t: ch[0], k: ch.length === 1 ? 'verb' : 'aux' }, { t: 'not', k: 'not' }, ...tagChain(ch.slice(1)));
    } else {
      P.push(subjPart, ...tagChain(ch));
    }
    if (o.voice === 'passive' && o.agent) P.push({ t: 'by ' + o.agent, k: 'rest' });
    if (o.rest) P.push({ t: o.rest, k: 'rest' });
    // contractions
    if (o.contract && o.form !== 'q' && P.length > 2) {
      const pair = P[1].t + ' ' + P[2].t;
      if (o.form === 'neg' && P[1].t !== 'am' && CONTR_NEG[pair]) P.splice(1, 2, { t: CONTR_NEG[pair], k: P[1].k === 'verb' ? 'verb' : 'aux' });
      else if (CONTR_POS[P[0].t + ' ' + P[1].t] && (P[1].k === 'aux' || /^(am|is|are)$/.test(P[1].t))) P.splice(0, 2, { t: CONTR_POS[P[0].t + ' ' + P[1].t], k: 'subj' });
    } else if (o.contract && o.form === 'pos' && P.length > 1) {
      const pair = P[0].t + ' ' + P[1].t;
      if (CONTR_POS[pair] && (P[1].k === 'aux' || /^(am|is|are)$/.test(P[1].t))) P.splice(0, 2, { t: CONTR_POS[pair], k: 'subj' });
    }
    const words = P.map((p) => p.t);
    let text = words.join(' ');
    text = cap(text) + (o.form === 'q' ? '?' : '.');
    if (P.length) P[0] = Object.assign({}, P[0], { t: cap(P[0].t) });
    return { text, parts: P };
  };

  // ---------- Comparatives ----------
  const IRR_ADJ = { good: ['better', 'best'], well: ['better', 'best'], bad: ['worse', 'worst'], far: ['farther / further', 'farthest / furthest'], little: ['less', 'least'], much: ['more', 'most'], many: ['more', 'most'], old: ['older (elder for family)', 'oldest (eldest for family)'] };
  const BOTH = new Set(['clever', 'narrow', 'quiet', 'simple', 'gentle', 'polite', 'common', 'shallow', 'pleasant', 'handsome', 'likely', 'friendly']);
  const MORE_1SYL = new Set(['fun', 'real', 'right', 'wrong', 'tired', 'bored', 'scared', 'pleased', 'worried', 'stressed', 'just']);
  g.syllables = (w) => {
    let x = w.toLowerCase().replace(/[^a-z]/g, '');
    if (x.length <= 3) return 1;
    x = x.replace(/(?:[^laeiouy]es|[^laeiouy]ed|[^laeiouy]e)$/, '').replace(/^y/, '');
    const m = x.match(/[aeiouy]{1,2}/g);
    return Math.max(1, m ? m.length : 1);
  };
  g.compare = (raw) => {
    const a = raw.trim().toLowerCase();
    if (!a) return null;
    if (IRR_ADJ[a]) return { comp: IRR_ADJ[a][0], sup: 'the ' + IRR_ADJ[a][1], rule: 'Irregular — you just have to learn it.' };
    const n = g.syllables(a);
    if (/ed$/.test(a) || MORE_1SYL.has(a)) return { comp: 'more ' + a, sup: 'the most ' + a, rule: 'Adjectives ending in -ed (and a few like fun, real, right, wrong) use more / most.' };
    if (BOTH.has(a)) {
      const er = /e$/.test(a) ? a + 'r' : /y$/.test(a) ? a.slice(0, -1) + 'ier' : a + 'er';
      return { comp: er + ' / more ' + a, sup: 'the ' + er.replace(/r$/, 'st').replace(/ier$/, 'iest').replace(/er$/, 'est') + ' / the most ' + a, rule: 'Some two-syllable adjectives can take either -er/-est or more/most.' };
    }
    if (n === 1) {
      if (/e$/.test(a)) return { comp: a + 'r', sup: 'the ' + a + 'st', rule: 'One syllable ending in -e: add -r / -st.' };
      if (/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(a)) return { comp: a + a.slice(-1) + 'er', sup: 'the ' + a + a.slice(-1) + 'est', rule: 'One syllable, consonant–vowel–consonant: double the last letter (big → bigger).' };
      if (/[^aeiou]y$/.test(a)) return { comp: a.slice(0, -1) + 'ier', sup: 'the ' + a.slice(0, -1) + 'iest', rule: 'Consonant + y: change y to i (dry → drier).' };
      return { comp: a + 'er', sup: 'the ' + a + 'est', rule: 'One syllable: add -er / -est.' };
    }
    if (n === 2 && /[^aeiou]y$/.test(a)) return { comp: a.slice(0, -1) + 'ier', sup: 'the ' + a.slice(0, -1) + 'iest', rule: 'Two syllables ending in -y: change y to i and add -er / -est (happy → happier).' };
    return { comp: 'more ' + a, sup: 'the most ' + a, rule: n === 2 ? 'Most two-syllable adjectives (not ending in -y) use more / most.' : 'Three or more syllables: always more / most.' };
  };
})(window.SD);
