// Word help: hard English words used in the lessons, with a simple meaning and Hindi.
// The first time a word appears in a lesson it gets a dotted underline; hover or tap it to see the help.
// [forms ("a|b|c"), simple English, Hindi]
(function (SD) {
  'use strict';
  const { h } = SD;
  SD.pyWords = [
    ['instead', 'in place of something else', 'के बजाय'],
    ['whether', 'if (used when there are two choices)', 'कि क्या / चाहे'],
    ['silently|quietly', 'without any message or sound', 'चुपचाप'],
    ['forget|forgets|forgetting|forgot|forgotten', 'not remember', 'भूल जाना'],
    ['convert|converts|converted|converting', 'change from one form or type to another', 'बदलना (एक रूप से दूसरे में)'],
    ['duplicate|duplicates', 'an extra copy of the same thing', 'दोहराव / डुप्लिकेट'],
    ['exactly', 'with no difference at all', 'बिल्कुल / ठीक-ठीक'],
    ['usually', 'most of the time', 'आमतौर पर'],
    ['handle|handles|handled|handling', 'deal with something', 'संभालना'],
    ['validate|validates|validation', 'check that data is correct', 'जाँचना / सत्यापित करना'],
    ['refuse|refuses|refused', 'say no; not accept', 'मना करना'],
    ['belong|belongs', 'be part of; be owned by', 'का हिस्सा होना'],
    ['crash|crashes|crashed', 'stop suddenly because of an error', 'अचानक बंद हो जाना (क्रैश)'],
    ['ignore|ignores|ignored', 'not pay attention to', 'अनदेखा करना'],
    ['separate|separately', 'apart; not together', 'अलग'],
    ['remainder', 'what is left after dividing', 'शेषफल'],
    ['divisible', 'can be divided with nothing left', 'विभाज्य'],
    ['behaviour|behavior', 'the way something acts', 'व्यवहार'],
    ['surprising|surprises|surprise', 'something you did not expect', 'हैरानी / अनपेक्षित बात'],
    ['confusing', 'hard to understand', 'उलझाने वाला'],
    ['strange', 'unusual; odd', 'अजीब'],
    ['useless', 'of no use', 'बेकार'],
    ['retry|retries|retrying', 'try again', 'दोबारा कोशिश करना'],
    ['overwrite|overwrites|overwriting', 'write over old data so the old data is lost', 'पुराने को मिटाकर ऊपर लिखना'],
    ['invalid', 'not correct or not allowed', 'अमान्य'],
    ['recreate|rebuild', 'make again', 'फिर से बनाना'],
    ['meanwhile', 'at the same time; while that happens', 'इस बीच'],
    ['production', 'the live system that real users use', 'प्रोडक्शन (असली चालू सिस्टम)'],
    ['failure|failures', 'when something does not work', 'विफलता'],
    ['secret|secrets', 'private information like passwords and keys', 'गुप्त जानकारी'],
    ['specific', 'exact; this one and not another', 'खास / विशिष्ट'],
    ['several', 'more than two, but not many', 'कई'],
    ['readable', 'easy to read', 'पढ़ने में आसान'],
    ['unreadable', 'hard or impossible to read', 'पढ़ने में मुश्किल'],
    ['describe|describes|described', 'say what something is like', 'वर्णन करना'],
    ['capture|captures', 'catch and keep', 'पकड़ना / सहेजना'],
    ['environment', 'the place and settings where code runs', 'परिवेश (जहाँ कोड चलता है)'],
    ['relative', 'measured from another place or thing', 'सापेक्ष'],
    ['resource|resources', 'something a program uses: a file, a connection, memory', 'संसाधन'],
    ['instantly|instant', 'at once; with no waiting', 'तुरंत'],
    ['original', 'the first one, not a copy', 'मूल'],
    ['optional', 'you can choose to use it or not', 'वैकल्पिक'],
    ['required', 'must be there', 'ज़रूरी / आवश्यक'],
    ['sequence', 'things in a fixed order', 'क्रम'],
    ['structure', 'how the parts are arranged', 'संरचना / ढाँचा'],
    ['compute|computed|computing', 'calculate', 'गणना करना'],
    ['internal', 'inside; not for outside use', 'अंदरूनी'],
    ['automatic|automatically', 'happens by itself', 'अपने आप / स्वचालित'],
    ['similar', 'almost the same', 'मिलता-जुलता'],
    ['accept|accepts|accepted', 'take or say yes to', 'स्वीकार करना'],
    ['swallow|swallows', '(for errors) hide it so nobody sees it', '(गलती को) दबा देना'],
    ['freeze|freezes', 'stop moving or answering', 'अटक जाना / रुक जाना'],
    ['warning|warnings', 'a message that something may be wrong', 'चेतावनी'],
    ['critical', 'very serious', 'गंभीर'],
    ['scheduled|schedule', 'planned for a certain time', 'तय समय पर (निर्धारित)'],
    ['deadline|deadlines', 'the last time by which something must be done', 'अंतिम तिथि (डेडलाइन)'],
    ['condition|conditions', 'a rule that must be true', 'शर्त'],
    ['compare|compares|comparing', 'look at two things to see how they are different', 'तुलना करना'],
    ['position', 'the place of something in a row', 'स्थान / जगह'],
    ['attempt|attempts', 'a try', 'प्रयास'],
    ['guarantee|guarantees', 'a promise that something is sure', 'पक्का वादा (गारंटी)'],
    ['efficient', 'does the job without waste', 'कुशल'],
    ['ensure', 'make sure', 'सुनिश्चित करना'],
    ['temporary', 'for a short time only', 'अस्थायी'],
    ['obvious', 'easy to see or understand', 'साफ़ / ज़ाहिर'],
    ['avoid|avoids', 'keep away from', 'बचना'],
    ['prevent|prevents', 'stop something before it happens', 'रोकना'],
    ['repeatable', 'gives the same result every time', 'हर बार एक जैसा नतीजा देने वाला'],
    ['polite', 'kind and respectful', 'विनम्र'],
    ['leak|leaks', 'get out where it should not', 'लीक होना / बाहर निकल जाना'],
    ['trap|traps', 'a hidden problem you fall into', 'जाल / छिपी समस्या'],
    ['on purpose', 'because you want to; not by accident', 'जानबूझकर'],
    ['roughly', 'about; not exact', 'लगभग'],
    ['in place', 'changing the same object, without making a copy', 'उसी चीज़ में (कॉपी बनाए बिना)'],
    ['indentation|indented', 'spaces at the start of a line', 'लाइन की शुरुआत की खाली जगह (इंडेंटेशन)'],
    ['syntax', 'the grammar rules of a language', 'भाषा के लिखने के नियम (सिंटैक्स)'],
    ['explicit|explicitly', 'said clearly, not hidden', 'साफ़-साफ़ कहा गया'],
    ['consistent', 'always the same way', 'एक जैसा / सुसंगत'],
    ['messy', 'not tidy; not in order', 'बिखरा हुआ / गंदा'],
    ['tidy', 'clean and in order', 'साफ़-सुथरा'],
    ['reliable', 'you can trust it to work', 'भरोसेमंद'],
    ['loudly', 'in a way that everybody notices', 'ज़ोर से / सबके सामने'],
    ['shortcut|shortcuts', 'a quicker way', 'छोटा रास्ता'],
    ['overload', 'give too much work to', 'ज़रूरत से ज़्यादा बोझ डालना'],
    ['estimate', 'a guess about size or time', 'अनुमान'],
    ['unexpected', 'not what you thought would happen', 'अनपेक्षित'],
    ['nested', 'one inside another', 'एक के अंदर एक'],
    ['wrap|wraps|wrapper', 'put around something', 'लपेटना'],
    ['clean-up|cleanup', 'tidying and closing things at the end', 'सफ़ाई (अंत में बंद करना)'],
    ['prefer|prefers', 'like one thing more than another', 'पसंद करना / बेहतर मानना'],
    ['rarely', 'not often', 'शायद ही कभी'],
    ['spread', 'put over a wider area', 'फैलाना'],
    ['careful|carefully', 'paying attention to avoid mistakes', 'सावधान / ध्यान से'],
  ];

  const idx = {};
  SD.pyWords.forEach(([forms], i) => forms.split('|').forEach((f) => { idx[f.toLowerCase()] = i; }));
  const allForms = Object.keys(idx).sort((a, b) => b.length - a.length).map((f) => f.replace(/[-]/g, '\\-').replace(/ /g, '\\s+'));
  const RX = new RegExp('\\b(' + allForms.join('|') + ')\\b', 'gi');
  const SKIP = new Set(['CODE', 'PRE', 'A', 'BUTTON', 'TEXTAREA', 'INPUT', 'SCRIPT', 'STYLE', 'H1', 'H2', 'H3', 'SUMMARY']);
  const tip = (i) => `${SD.pyWords[i][1]}\n🇮🇳 ${SD.pyWords[i][2]}`;
  SD.pyWordSpan = (text, i) => h('span', { class: 'py-word', tabindex: '0', 'data-tip': tip(i) }, text);

  // Mark the first use of each word inside the given roots. Returns the entry indexes found, in order.
  SD.pyWordMark = (roots) => {
    const seen = new Set(), found = [];
    roots.forEach((root) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => {
        for (let p = n.parentNode; p && p !== root.parentNode; p = p.parentNode) if (SKIP.has(p.nodeName) || (p.classList && p.classList.contains('py-word'))) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      } });
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach((node) => {
        const text = node.nodeValue;
        RX.lastIndex = 0;
        let m, at = 0, frag = null;
        while ((m = RX.exec(text))) {
          const i = idx[m[1].toLowerCase().replace(/\s+/g, ' ')];
          if (i == null || seen.has(i)) continue;
          seen.add(i); found.push(i);
          frag = frag || document.createDocumentFragment();
          frag.append(text.slice(at, m.index), SD.pyWordSpan(m[1], i));
          at = m.index + m[1].length;
        }
        if (frag) { frag.append(text.slice(at)); node.replaceWith(frag); }
      });
    });
    return found;
  };

  const on = () => SD.store.get('py-wordhelp', true);
  const apply = () => document.body.classList.toggle('py-nowords', !on());
  SD.pyWordHelp = (wrap, beforeEl) => {
    apply();
    const roots = [...wrap.querySelectorAll('.one-line, .say-first p, .ag-remember p, .analogy p, .nd-prose, .nd-tip, .catch li, .nd-try-task')];
    const found = SD.pyWordMark(roots);
    if (!found.length) return;
    const toggle = SD.kit.toggle('English help: underline hard words + Hindi', (v) => { SD.store.set('py-wordhelp', v); apply(); }, on());
    const list = h('div', { class: 'py-wordlist' }, found.map((i) => h('div', null, h('b', null, SD.pyWords[i][0].split('|')[0]), h('span', null, SD.pyWords[i][1]), h('span', { class: 'py-hi', lang: 'hi' }, SD.pyWords[i][2]))));
    const sec = h('div', { class: 'section' }, h('div', { class: 'section-title' }, '🇮🇳 English help for this lesson'),
      h('div', { class: 'card' }, h('p', { class: 'muted small' }, 'Words in this lesson that are not Python words. In the text, they have a dotted line: hover or tap one to see the meaning.'), toggle, list));
    wrap.insertBefore(sec, beforeEl || null);
  };
})(window.SD);
