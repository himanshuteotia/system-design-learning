// ✍️ My work English (#/mywork): paste a real message you must send today → the checker finds mistakes →
// one tap fixes the easy ones (en.autoFix) and shows a better version with every change marked → save your
// best sentences to 📒 My phrases, where you hear them and say them out loud.
// State: SD.store 'en-mywork-draft' (text), 'en-myphrases' = [{ t, at }].
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;

  // ---------- safe automatic fixes: only changes with one clear right answer ----------
  const PAST = { went: 'go', came: 'come', sent: 'send', did: 'do', saw: 'see', took: 'take', made: 'make', got: 'get', gave: 'give', told: 'tell', wrote: 'write', knew: 'know', thought: 'think', found: 'find', left: 'leave', ran: 'run', broke: 'break', received: 'receive', understood: 'understand', replied: 'reply', joined: 'join', worked: 'work', finished: 'finish', fixed: 'fix', started: 'start', completed: 'complete', deployed: 'deploy', tested: 'test', updated: 'update', used: 'use', closed: 'close', checked: 'check', shared: 'share', called: 'call', reviewed: 'review', approved: 'approve', merged: 'merge' };
  const THIRD = { have: 'has', go: 'goes', do: 'does' };
  const ER = { easy: 'easier', fast: 'faster', cheap: 'cheaper', quick: 'quicker', big: 'bigger', small: 'smaller', late: 'later', early: 'earlier', busy: 'busier', slow: 'slower', safe: 'safer', short: 'shorter', long: 'longer', high: 'higher', low: 'lower' };
  // wrong spellings / forms with one right answer
  const FORMS = { studyed: 'studied', meeted: 'met', buyed: 'bought', tryed: 'tried', writed: 'wrote', thinked: 'thought', teached: 'taught', catched: 'caught', goed: 'went', comed: 'came', bringed: 'brought', choosed: 'chose', sended: 'sent', spended: 'spent', payed: 'paid', sayed: 'said', knowed: 'knew', maked: 'made', taked: 'took', gived: 'gave', eated: 'ate', drinked: 'drank', speaked: 'spoke', breaked: 'broke', sleeped: 'slept', feeled: 'felt', keeped: 'kept', telled: 'told', finded: 'found', runned: 'ran', builded: 'built', understanded: 'understood', forgetted: 'forgot', drived: 'drove', losed: 'lost', winned: 'won', stoped: 'stopped', writting: 'writing', comming: 'coming', runing: 'running', geting: 'getting', studys: 'studies', trys: 'tries', replys: 'replies', watchs: 'watches', fixs: 'fixes', pushs: 'pushes', teachs: 'teaches', childs: 'children', childrens: 'children', citys: 'cities', companys: 'companies', bigest: 'biggest', easyer: 'easier', fastly: 'fast', theirselves: 'themselves' };
  const GER = { hear: 'hearing', see: 'seeing', meet: 'meeting', work: 'working', receive: 'receiving', speak: 'speaking', talk: 'talking', get: 'getting', join: 'joining', learn: 'learning', help: 'helping', use: 'using', write: 'writing', take: 'taking', make: 'making', read: 'reading', go: 'going', do: 'doing', solve: 'solving', fix: 'fixing', test: 'testing', build: 'building', travel: 'travelling', code: 'coding', teach: 'teaching' };
  const MINE = { me: 'mine', him: 'his', her: 'hers', us: 'ours', them: 'theirs' };
  const HAVE = { do: 'have', doing: 'having', did: 'had', done: 'had' };
  const lc = (x) => x.toLowerCase();
  // [regex, replacement (string or fn), short reason]
  const FIXES = [
    [/\ban (user|users|university|unique|useful|usual|euro|european|one)\b/gi, 'a $1', '“a” before a “you / w” sound'],
    [/\ba (hour|honest|email|issue|update|error|answer|idea|incident|outage|engineer|example|interview|office|important|urgent|old|open|easy|extra|internal|external|alert|API|SLA|HR|MVP)\b/gi, 'an $1', '“an” before a vowel sound'],
    [/\b(a|an) (information|advice|feedback|news|equipment|software|knowledge|traffic)\b(?!\s+(?:engineer|developer|company|tool|update|team|product|project|package|bug|release|license|licence|form|session|loop|article|site|jam|light|paper|assistant|desk|policy|system|vendor|test|piece|item)s?\b)/gi, 'some $2', 'uncountable: no a / an'],
    [/\b(informations|advices|feedbacks|equipments|softwares|knowledges|luggages)\b/gi, (m) => m.slice(0, -1), 'uncountable: no -s'],
    [/\b(discuss|discussed|discussing|mention|mentioned|mentioning) about\b/gi, '$1', 'no “about” after discuss / mention'],
    [/\bexplain (me|us)\b/gi, 'explain to $1', 'explain TO someone'],
    [/\breply (me|us)\b/gi, 'reply to $1', 'reply TO someone'],
    [/\bwait (me|us)\b/gi, 'wait for $1', 'wait FOR someone'],
    [/\bcope up with\b/gi, 'cope with', 'cope with'],
    [/\battend(ed|ing)? to the (meeting|call|session|training)\b/gi, (m, e, n) => `attend${e || ''} the ${n}`, 'attend + meeting, no “to”'],
    [/\b(he|she|it) don[’']?t\b/gi, '$1 doesn’t', 'he / she / it → doesn’t'],
    [/\bI am not agree\b/gi, 'I don’t agree', '“agree” is a verb'],
    [/\bI am agree\b/gi, 'I agree', '“agree” is a verb'],
    [/\b(didn[’']?t|did not|doesn[’']?t|does not) (went|came|sent|did|saw|took|made|got|gave|told|wrote|knew|thought|found|left|ran|broke|received|understood|replied|joined|worked|finished|fixed|started|completed|deployed|tested|updated|used|closed|checked|shared|called|reviewed|approved|merged)\b/gi, (m, d, v) => `${d} ${PAST[v.toLowerCase()]}`, 'base form after did / didn’t'],
    [/\b(can|could|should|must|will|would|may|might) to (?=[a-z])/gi, '$1 ', 'no “to” after can / should / will'],
    [/\b(can|could|should|must|will|would|may|might) (worked|finished|fixed|started|completed|deployed|tested|updated|used|closed|checked|shared|called|reviewed|approved|merged|sent|went|came|did|got|made|took|gave)\b/gi, (m, md, v) => `${md} ${PAST[v.toLowerCase()]}`, 'base form after can / should / will'],
    [/\b(can|could) able to\b/gi, '$1', '“can” already means “able to”'],
    [/(?<!\b(?:did|does|do|can|could|will|would|should|must|may|might|let|make|makes|made|help|helps|to|watch|see|saw|n[’']t|not)\s+)\b(he|she|it|the server|the database|the system|the app|the build|the pipeline|the page|the service|the client|my manager|the customer)\s+(have|go|do|work|need|want|look|seem|take|make|run|fail|break|show|send|know)\b(?! to\b)/gi,
      // in a sentence about the past ("this morning the build fail") the right fix is "failed", not "fails": leave it for the checker
      (m, s, v, off, str) => (PAST_TIME.test(sentenceAt(str, off)) ? m : `${s} ${THIRD[v.toLowerCase()] || v + 's'}`), 'he / she / it + verb-s'],
    [/\bmore (better|faster|easier|bigger|cheaper|worse|quicker)\b/gi, '$1', 'double comparative'],
    [/\bmore (easy|fast|cheap|quick|big|small|late|early|busy|slow|safe|short|long|high|low)\b(?=\s+than\b|\s*[.,!?]|\s*$)/gi, (m, a) => ER[a.toLowerCase()], 'short adjective + -er'],
    [/\bmost (best|worst|easiest|fastest|biggest)\b/gi, '$1', 'double superlative'],
    [/\b(according to me|as per me)\b/gi, 'in my opinion', 'in my opinion'],
    [/\btoday (morning|evening|afternoon)\b/gi, 'this $1', 'this morning / this evening'],
    [/\btoday night\b/gi, 'tonight', 'tonight'],
    [/\byesterday night\b/gi, 'last night', 'last night'],
    [/\b(am|is|are|was|be) in leave\b/gi, '$1 on leave', 'on leave'],
    [/\b(please |kindly )?revert(ed|ing|s)? back\b/gi, (m, p) => (p ? 'please reply' : 'reply'), '“reply”, not “revert back”'],
    [/\b(please|kindly) revert\b/gi, 'please reply', '“revert” means “go back”'],
    [/\bpreponed\b/gi, 'brought forward', 'bring forward = make earlier'],
    [/\bprepone\b/gi, 'bring forward', 'bring forward = make earlier'],
    [/\bkindly\b/gi, 'please', '“please” sounds more modern'],
    [/\b(return|repeat) (back|again)\b/gi, '$1', 'no “back / again” needed'],
    [/\bwork on progress\b/gi, 'work in progress', 'work IN progress'],
    [/\bone of my (friend|colleague|client|team member|manager)\b(?!s)/gi, 'one of my $1s', 'one of my + plural'],
    [/\bon (tomorrow|yesterday|today)\b(?![’']s\b)/gi, '$1', 'no “on” before today / tomorrow'],
    [/(?<!\btake (?:this|it|that|them|something) )\b(on|in) (next|last|this) (week|month|year|monday|tuesday|wednesday|thursday|friday)\b(?![’']s\b)/gi, '$2 $3', 'no “on / in” before next / last / this'],
    [/\bvery very\b/gi, 'really', 'one strong word'],
    [/\b(pls|plz)\b/gi, 'please', 'full word at work'],
    [/\bthx\b/gi, 'thanks', 'full word at work'],
    // ---- added with the bigger checker (2026-11): only patterns with one clear right answer ----
    [new RegExp('\\b(' + Object.keys(FORMS).join('|') + ')\\b', 'gi'), (m) => FORMS[lc(m)], 'spelling / irregular form'],
    [/\b(we|they|you) was\b/gi, '$1 were', 'we / you / they → were'],
    [/\bpeople (is|was|has)\b/gi, (m, v) => 'people ' + { is: 'are', was: 'were', has: 'have' }[lc(v)], '“people” is plural'],
    [/\bthere (is|[’']s) no (blockers|issues|problems|questions|changes|bugs|errors|updates|risks)\b/gi, 'there are no $2', 'plural → there are'],
    [/\bappl(y|ied|ies|ying) (?:a|for a) leave\b/gi, 'appl$1 for leave', 'apply for leave'],
    [/\b(take|took|taking|takes) (?:an|a) off\b/gi, '$1 a day off', 'take a day off'],
    [/\b(do|doing|did|done) a (meeting|call)\b/gi, (m, v, n) => `${HAVE[lc(v)]} a ${n}`, 'have a meeting'],
    [/\b(write|writing|wrote|take|taking|took|send|share|shared|sent) the minute\b(?!s)/gi, '$1 the minutes', 'the minutes (plural)'],
    [/\bdelayed of\b/gi, 'delayed by', 'delayed BY'],
    [/\b(was|am|is|are|be|were|[’']m|[’']re) (?:in|at) holiday\b/gi, '$1 on holiday', 'on holiday'],
    [/\bagain back\b/gi, 'back', 'call you back'],
    [/\bhow do (you|we) call (it|this|that)\b/gi, 'what do $1 call $2', 'What do you call…?'],
    [/\bsuch as,/gi, 'such as', 'no comma after “such as”'],
    [/\bthink so that\b/gi, 'think that', 'I think that…'],
    [/\b(server|site|app|database|service|system|website|network|cluster|portal|vpn) (got|gets|get) down\b/gi, (m, s, v) => `${s} ${lc(v) === 'got' ? 'went' : lc(v) === 'gets' ? 'goes' : 'go'} down`, 'a server goes down'],
    [/\ba (good|great|big|huge|nice|real) progress\b/gi, '$1 progress', '“progress” is uncountable'],
    [/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty) years experience\b/gi, '$1 years of experience', 'years OF experience'],
    [/\bsaid (me|him|her|us|them)\b/gi, 'told $1', 'tell someone / say something'],
    [/\b(look|looks|looking|looked) forward to (hear|see|meet|work|receive|speak|talk|get|join)\b/gi, (m, l, v) => `${l} forward to ${GER[lc(v)]}`, 'look forward to + -ing'],
    [/\b(enjoy|enjoys|enjoyed|avoid|avoids|avoided|finish|finished|mind|consider|considered|suggest|suggested|recommend|recommended|practise|practice|miss|missed) to (work|learn|help|meet|use|write|take|make|read|talk|go|do|solve|fix|test|build|travel|code|teach)\b/gi, (m, v, w) => `${v} ${GER[lc(w)]}`, 'these verbs take -ing'],
    [/\bthe same like\b/gi, 'the same as', 'the same AS'],
    [/\bin the weekend\b/gi, 'at the weekend', 'at / on the weekend'],
    [/\bfrom house\b/gi, 'from home', 'work from home'],
    [/\bvery (better|worse|faster|slower|bigger|smaller|cheaper|easier|harder|higher|lower|longer|shorter|safer|simpler|quicker) than\b/gi, 'much $1 than', 'much + comparative'],
    [/\bas (\w+) than\b/gi, 'as $1 as', 'as … as'],
    [/\b(most good|more good|more bad|more tall)\b/gi, (m) => ({ 'most good': 'best', 'more good': 'better', 'more bad': 'worse', 'more tall': 'taller' })[lc(m)], 'good → better → best'],
    [/\b(?:in|at) (monday|tuesday|wednesday|thursday|friday|saturday|sunday)(s?)\b(?![’'])/gi, 'on $1$2', 'days take “on”'],
    [/\bat the (morning|afternoon|evening)\b(?!\s+(?:handover|meeting|call|stand-?up|shift|session|briefing|sync|update|news|report|train|flight|break)\b)/gi, 'in the $1', 'in the morning'],
    [/\bby the (bus|train|car|taxi|metro|plane|cab)\b(?! (?:stop|station|door|window)\b)/gi, 'by $1', 'by bus (no “the”)'],
    [/\bby foot\b/gi, 'on foot', 'on foot'],
    [/\b(go|goes|went|going|come|comes|came|coming|get|got|reach|reached) to home\b/gi, '$1 home', 'go home (no “to”)'],
    [/\bit[’']s own\b/gi, 'its own', 'its = belonging to it'],
    [/\b(a|an) (friend|colleague) of (me|him|her|us|them)\b/gi, (m, a, f, p) => `${a} ${f} of ${MINE[lc(p)]}`, 'a friend of mine'],
    [/\bhow much (people|users|servers|tickets|bugs|meetings|hours|days|times|emails|files|issues|machines|nodes)\b/gi, 'how many $1', 'countable → how many'],
    [/\bthe news are\b/gi, 'the news is', '“news” is singular'],
    [/\bif I (?:am|was) you\b/gi, 'if I were you', 'If I were you'],
    [/\b(will|would|must|should|might|may) can\b/gi, '$1 be able to', 'will be able to'],
    [/\bmust (has|is)\b/gi, (m, v) => (lc(v) === 'has' ? 'must have' : 'must be'), 'must + base form'],
    [/(?<!\b(?:did|didn[’']t|do|does|don[’']t|will|would|can|could|thing|tool|one|what|which|that|app|command|script|key|button)\s)\b(I|we|they|you) use to (?=(?:go|walk|work|live|play|eat|drive|have|be|take|study|visit)\b)/gi, '$1 used to ', 'past habit: used to'],
    [/\bwho[’']s (car|laptop|order|phone|team|code|name|job|account|idea|bag|house|report|ticket|desk|password|turn)\b/gi, 'whose $1', 'whose = belonging to who'],
    [/\bsince (two|three|four|five|six|seven|eight|nine|ten|\d+|many|several|a few) (years|months|weeks|days|hours|minutes)\b/gi, 'for $1 $2', '“for” + a length of time'],
    [/\b(ping|message|text|call|reach|contact|dm|tell|ask) (me|him|her|us|them|you) in (slack|whatsapp|teams)\b/gi, '$1 $2 on $3', 'apps: on Slack'],
    [/\bplease find the attached\b(?! (?:file|document|report|sheet|slides|invoice|list|deck|plan)\b)/gi, 'please find attached', 'please find attached'],
    [/\bits (been|working|not working|ok|okay|done|broken|fixed|going to)\b/gi, 'it’s $1', 'it’s = it is / it has'],
    // ---- word choice (2026-11, vocabulary audit) ----
    [/\b(do|does|did|doing|done) (a |the |many |some |so many |two |three |small |big )?(mistake|mistakes|decision|decisions)\b/gi, (m, v, q, n) => `${{ do: 'make', does: 'makes', did: 'made', doing: 'making', done: 'made' }[lc(v)]} ${q || ''}${n}`, 'make a mistake / decision'],
    [/\b(make|makes|made|making) (me |you |him |her |us |them )?a favou?r\b/gi, (m, v, p) => `${{ make: 'do', makes: 'does', made: 'did', making: 'doing' }[lc(v)]} ${p || ''}a favour`, 'do someone a favour'],
    [/\b(give|gives|gave|giving) attention\b/gi, (m, v) => `${{ give: 'pay', gives: 'pays', gave: 'paid', giving: 'paying' }[lc(v)]} attention`, 'pay attention'],
    [/\bstrong rain\b/gi, 'heavy rain', 'heavy rain'],
    [/\bprice (is|was|are|were) (very |too |so |quite )?(expensive|cheap)\b/gi, (m, v, a, x) => `price ${v} ${a || ''}${lc(x) === 'expensive' ? 'high' : 'low'}`, 'a price is high / low'],
    [/\b(very|so|really|quite|too) (success|rely|use|care|help)\b(?! (?:of|to|with|on)\b)/gi, (m, a, w) => `${a} ${{ success: 'successful', rely: 'reliable', use: 'useful', care: 'careful', help: 'helpful' }[lc(w)]}`, 'use the adjective'],
    [/\ba difference (opinion|view|idea|approach|way|team|tool|reason)\b/gi, 'a different $1', 'different (adjective)'],
    [/\b(uncorrect|unpossible|unhonest|unpolite|unregular|unresponsible|unlegal|unpatient|unformal|unlogical|unmature|unproper|unrelevant|unsecure|unaccurate|unefficient|uneffective)\b/gi, (m) => ({ uncorrect: 'incorrect', unpossible: 'impossible', unhonest: 'dishonest', unpolite: 'impolite', unregular: 'irregular', unresponsible: 'irresponsible', unlegal: 'illegal', unpatient: 'impatient', unformal: 'informal', unlogical: 'illogical', unmature: 'immature', unproper: 'improper', unrelevant: 'irrelevant', unsecure: 'insecure', unaccurate: 'inaccurate', unefficient: 'inefficient', uneffective: 'ineffective' })[lc(m)], 'the right prefix'],
    [/\b(ran|run|runs|running) out (the|our|my) (coffee|milk|time|money|space|disk|memory|budget|credits|storage|ideas|tea|paper)\b/gi, '$1 out of $2 $3', 'run out OF'],
    [/\b(pick|picked|picking|wake|woke|waking|call|called|let|bring|brought|cheer|drop|dropped|kick|kicked|log|logged|sign|signed|give|gave|take|took|turn|turned|switch|switched) (up|off|back|out|down) (me|him|her|us|them)\b/gi, '$1 $3 $2', 'pronoun in the middle'],
    [/\bon the same paper\b/gi, 'on the same page', 'on the same page'],
    [/\bbaseball figure\b/gi, 'ballpark figure', 'a ballpark figure'],
    [/\bthe head up\b/gi, 'the heads-up', 'the heads-up'],
    [/\bball is in (your|their|his|her|our) field\b/gi, 'ball is in $1 court', 'the ball is in your court'],
    [/\blisten(ing|s|ed)? (music|songs|the radio|podcasts?|me|him|her|us|them)\b/gi, 'listen$1 to $2', 'listen TO'],
    [/\b(let|lets|made|make|makes) (me|him|her|us|them|you) to (?=\w)/gi, '$1 $2 ', 'let / make + person + verb'],
    [/\btalk (English|Hindi|German|French|Arabic|Spanish|Chinese|Japanese|Tamil|Telugu|Marathi|Bengali|Urdu|Punjabi|Gujarati|Kannada|Malayalam)\b/gi, 'speak $1', 'SPEAK a language'],
    [/\b(saw|see|sees|seeing) (TV|television)\b/gi, (m, v, t) => `${{ saw: 'watched', see: 'watch', sees: 'watches', seeing: 'watching' }[lc(v)]} ${t}`, 'WATCH TV'],
    [/\bloose (your|my|the|our|his|her|their|it|them|data|money|time|access)\b/gi, 'lose $1', 'lose ≠ loose'],
    [/\bborrow (me|him|her|us|them)\b/gi, 'lend $1', 'lend = give for a while'],
    [/\b(rose|rise|rises) (our|their|the|his|her|my|your) (salaries|salary|prices|price|rates|budget|limit)\b/gi, (m, v, p, n) => `${{ rose: 'raised', rise: 'raise', rises: 'raises' }[lc(v)]} ${p} ${n}`, 'raise = make go up'],
    [/\b(?!(?:later|earlier|sooner)\b)(\w+er|more \w+) then\b/gi, '$1 than', 'comparisons: than'],
    [/\b(an|some|any|your|good|the|my|his|her|their|our) advise\b/gi, (m, d) => (lc(d) === 'an' ? 'some advice' : `${d} advice`), 'advice (noun)'],
    [/\bthey[’']re (office|team|manager|car|house|laptop|project|code|report|email|account|own)\b/gi, 'their $1', 'their = belonging to them'],
    [/\bless (bugs|people|errors|issues|tickets|users|servers|problems|meetings|mistakes|options|changes|requests)\b/gi, 'fewer $1', 'fewer + plural'],
    [/\benglish is (very |quite |so )?well\b/gi, (m, a) => `English is ${a || ''}good`, 'My English is good'],
    [/\bspeaks? (English|Hindi|German|French|Arabic|Spanish) fluent\b/gi, (m) => m.replace(/fluent$/i, 'fluently'), 'fluently (adverb)'],
    [/\bentered into the (room|office|building|meeting|house|hall|lift|car)\b/gi, 'entered the $1', 'enter (no “into”)'],
    [/!{2,}/g, '!', 'one “!” is enough'],
    [/\?{2,}/g, '?', 'one “?” is enough'],
  ];
  const PAST_TIME = /\b(yesterday|(this|today) (morning|afternoon)|last (night|week|month|year)|ago|earlier today)\b/i;
  const sentenceAt = (str, off) => str.slice(Math.max(str.lastIndexOf('.', off), str.lastIndexOf('\n', off)) + 1, (str.indexOf('.', off) + 1 || str.length + 1) - 1);
  const keepCase = (from, to) => (/^[A-Z]/.test(from) && /^[a-z]/.test(to) ? to[0].toUpperCase() + to.slice(1) : to);

  // returns { text, changes: [{ from, to, why }] }
  en.autoFix = (text) => {
    const changes = [];
    let out = text;
    FIXES.forEach(([re, rep, why]) => {
      out = out.replace(re, (...args) => {
        const m = args[0];
        const groups = args.slice(1, -2);
        let to = typeof rep === 'function' ? rep(m, ...groups, args[args.length - 2], args[args.length - 1]) : rep.replace(/\$(\d)/g, (_, k) => groups[k - 1] || '');
        to = keepCase(m, to);
        if (to !== m) changes.push({ from: m, to, why });
        return to;
      });
    });
    return { text: out, changes };
  };

  // ---------- my phrases ----------
  // saved sentences come back in Daily 10 after 1, 3, 7, 21 and 60 days (n = reviews done, due = day number)
  const GAPS = [1, 3, 7, 21, 60];
  const dayOf = (ts) => Math.floor((ts - new Date().getTimezoneOffset() * 60000) / 86400000);
  en.myPhrases = {
    all() { return SD.store.get('en-myphrases', []); },
    due() { const t = en.today(); return this.all().filter((x) => (x.n || 0) < GAPS.length && (x.due != null ? x.due : dayOf(x.at) + GAPS[0]) <= t); },
    reviewed(t, ok) {
      const a = this.all(), x = a.find((p) => p.t === t);
      if (!x) return;
      if (ok) x.n = (x.n || 0) + 1;
      x.due = en.today() + (ok ? (GAPS[x.n] || 0) : 1);
      SD.store.set('en-myphrases', a);
    },
    add(t) { const a = this.all(); t = t.trim(); if (!t || a.some((x) => x.t === t)) return false; a.unshift({ t, at: Date.now() }); SD.store.set('en-myphrases', a.slice(0, 300)); return true; },
    remove(t) { SD.store.set('en-myphrases', this.all().filter((x) => x.t !== t)); },
  };

  // ---------- page ----------
  const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sentences = (t) => t.split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter((x) => x.split(/\s+/).length >= 3);

  SD.pages.mywork = (app) => {
    app.append(h('section', { class: 'hero' },
      h('h1', null, '✍️ My ', h('em', null, 'work English')),
      h('p', { class: 'lead' }, 'Use English you really need today. Paste a message you must send. Fix it. Then save your best sentences — they become your own phrasebook.'),
      h('p', { class: 'small muted' }, 'Your text never leaves this browser.')));

    const ta = h('textarea', { class: 'fix-in', rows: 7, placeholder: 'Paste or write your email / Slack message here…\n\nExample: Hi team, today morning the build fail because database have problem. I will revert back once it is fix.' });
    ta.value = SD.store.get('en-mywork-draft', '');
    ta.addEventListener('input', () => SD.store.set('en-mywork-draft', ta.value));
    const out = h('div');
    const go = () => {
      out.innerHTML = '';
      const original = ta.value.trim();
      if (!original) return;
      const fix = en.autoFix(original);
      const left = en.checkMessage ? en.checkMessage(fix.text).issues : [];
      const saved = en.notebook ? en.notebook.fromWriting(original) : 0;
      if (en.weak) en.weak.log(original);

      // the better version, with every automatic change marked
      let html = esc(fix.text);
      [...new Set(fix.changes.map((c) => c.to))].sort((a, b) => b.length - a.length).forEach((to) => {
        html = html.replace(new RegExp(esc(to).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), (m) => `<ins>${m}</ins>`);
      });
      const better = h('div', { class: 'ck-preview mw-better', html });
      const sents = sentences(fix.text);

      out.append(...[ // filter: optional parts are null (native append would print “null”)
        h('div', { class: 'card section' },
          h('div', { class: 'mini-title' }, `✨ Better version · ${fix.changes.length} fix${fix.changes.length === 1 ? '' : 'es'} made`),
          better,
          h('div', { class: 'w-row', style: { marginTop: '10px' } },
            h('button', { class: 'btn primary', type: 'button', onclick: (ev) => { navigator.clipboard && navigator.clipboard.writeText(fix.text); ev.target.textContent = '✓ Copied'; } }, '📋 Copy better version'),
            h('button', { class: 'btn', type: 'button', onclick: () => en.say(fix.text) }, '🔊 Hear it'),
            h('button', { class: 'btn', type: 'button', onclick: () => { ta.value = fix.text; SD.store.set('en-mywork-draft', ta.value); go(); } }, '↩ Use it and check again'))),
        saved ? h('p', { class: 'w-note' }, `📓 ${saved} sentence${saved === 1 ? '' : 's'} with mistakes saved to `, h('a', { href: '#/mistakes' }, 'My mistakes'), '. You will practise fixing them in Daily 10 — that is how the mistake stops coming back.') : null,
        fix.changes.length ? h('div', { class: 'section' }, h('div', { class: 'mini-title' }, '🔧 What I changed — read why'),
          h('ul', { class: 'mw-changes' }, fix.changes.map((c) => h('li', null, h('s', null, c.from), ' → ', h('b', null, c.to), h('span', { class: 'muted' }, ' · ', c.why), en.checkHiLine ? en.checkHiLine(c.why) : null)))) : null,
        left.length ? h('div', { class: 'section' }, h('div', { class: 'mini-title' }, '✏️ Please fix these yourself (no automatic fix)'),
          h('ul', { class: 'mw-changes' }, left.map((x) => h('li', null, h('b', null, '“', x.str.trim(), '”'), ' — ', x.msg, x.better ? h('span', { class: 'muted' }, ' Try: ', x.better) : null, en.checkHiLine ? en.checkHiLine(x.msg) : null, en.checkLearnLink ? en.checkLearnLink(x.msg, x.cat) : null)))) : null,
        !fix.changes.length && !left.length ? h('p', { class: 'w-note' }, '✅ I found no common mistakes. Nice work!') : null,
        sents.length ? h('div', { class: 'section' }, h('div', { class: 'mini-title' }, '⭐ Save your good sentences to My phrases'),
          h('div', { class: 'mw-sents' }, sents.map((snt) => {
            const b = h('button', { class: 'btn small-btn', type: 'button', onclick: () => { if (en.myPhrases.add(snt)) { b.textContent = '★ Saved'; b.disabled = true; paintMine(); en.xp.add(2); } } }, en.myPhrases.all().some((x) => x.t === snt) ? '★ Saved' : '☆ Save');
            return h('div', { class: 'find-item' }, en.spk(snt), h('div', null, snt), b);
          }))) : null].filter(Boolean));
      en.mark('mywork');
    };

    // 📒 My phrases
    const mine = h('div');
    const paintMine = () => {
      mine.innerHTML = '';
      const list = en.myPhrases.all();
      mine.append(h('div', { class: 'section-title' }, `📒 My phrases (${list.length})`));
      if (!list.length) { mine.append(h('p', { class: 'muted' }, 'Sentences you save appear here. Read them out loud — they are YOUR English for work.')); return; }
      mine.append(h('div', { class: 'mw-sents' }, list.map((x) => h('div', { class: 'find-item' }, en.spk(x.t),
        h('div', null, x.t, h('div', { class: 'small muted' }, new Date(x.at).toLocaleDateString())),
        h('div', { class: 'w-row' },
          h('button', { class: 'btn small-btn', type: 'button', title: 'Say it out loud', onclick: (ev) => { const row = ev.target.closest('.find-item'); if (!row.nextSibling || !row.nextSibling.classList || !row.nextSibling.classList.contains('speak-check')) row.after(en.speakCheck(x.t, (p) => { en.mark('speak'); if (p >= 70) en.xp.add(2); })); } }, '🎙️'),
          h('button', { class: 'btn small-btn', type: 'button', title: 'Remove', onclick: () => { en.myPhrases.remove(x.t); paintMine(); } }, '✕'))))));
    };

    app.append(h('div', { class: 'card' },
      h('div', { class: 'mini-title' }, 'Step 1 · Your message'), ta,
      h('div', { class: 'w-row', style: { marginTop: '8px' } }, h('button', { class: 'btn primary big-btn', type: 'button', onclick: go }, '✨ Fix my English'),
        h('a', { class: 'btn', href: '#/templates' }, '✉️ Start from a template'))), out, h('div', { class: 'section' }, mine));
    paintMine();
    if (ta.value.trim()) go();
  };
})(window.SD);
