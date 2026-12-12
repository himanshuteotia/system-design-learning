// 🔊 Read aloud: lets the browser read a lesson part in clear, slow English (listening practice).
// Uses the built-in Web Speech API — nothing is sent anywhere by this site. No button if the browser cannot speak.
(function (SD) {
  'use strict';
  const { h } = SD;
  const synth = window.speechSynthesis;
  SD.pyCanSay = !!(synth && window.SpeechSynthesisUtterance);
  SD.pySayRate = () => SD.store.get('py-say-rate', 0.85);

  // turn lesson HTML into text that sounds right when spoken
  SD.pySayText = (html) => {
    const d = document.createElement('div');
    d.innerHTML = html;
    return d.textContent
      .replace(/[\p{Extended_Pictographic}️‍]/gu, '')        // emojis would be read as their names
      .replace(/__(\w+?)__/g, 'dunder $1')
      .replace(/\s*→\s*/g, ', then ').replace(/\s*[—–]\s*/g, ', ')
      .replace(/[“”"]/g, '').replace(/…/g, '.')
      .replace(/==/g, ' equals equals ').replace(/!=/g, ' not equal to ').replace(/\*\*/g, ' power ').replace(/\/\//g, ' floor divide ')
      .replace(/\(\)/g, '').replace(/\be\.g\./g, 'for example')
      .replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').replace(/,\s*,/g, ',').trim();
  };

  let current = null;   // the button that is speaking now
  const reset = () => { if (current) { current.textContent = current.dataset.label; current.classList.remove('on'); current = null; } };
  SD.pySay = (html, btn) => {
    if (!SD.pyCanSay) return;
    const again = current === btn;
    synth.cancel(); reset();
    if (again) return;                                   // second click = stop
    const u = new SpeechSynthesisUtterance(SD.pySayText(html));
    const voices = synth.getVoices();
    u.voice = ['en-IN', 'en-GB', 'en-US'].map((l) => voices.find((v) => v.lang.replace('_', '-') === l)).find(Boolean) || voices.find((v) => /^en/.test(v.lang)) || null;
    u.lang = u.voice ? u.voice.lang : 'en-GB';
    u.rate = SD.pySayRate();
    u.onend = u.onerror = () => { if (current === btn) reset(); };
    if (btn) { current = btn; btn.textContent = '⏹'; btn.classList.add('on'); }
    synth.speak(u);
    return u;
  };

  // a small 🔊 button; get() returns the HTML to read (called on click, so it is always up to date)
  SD.pySayBtn = (get, title = 'Listen (read aloud)') => {
    if (!SD.pyCanSay) return null;
    const b = h('button', { class: 'py-say', type: 'button', title, 'aria-label': title, 'data-label': '🔊' }, '🔊');
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); SD.pySay(typeof get === 'function' ? get() : get, b); });
    return b;
  };

  // speed switch shown once per lesson: 🐢 slow (0.85) or normal (1)
  SD.pySaySpeed = () => {
    if (!SD.pyCanSay) return null;
    const b = h('button', { class: 'py-say py-say-speed', type: 'button', title: 'Reading speed' });
    const paint = () => { b.textContent = SD.pySayRate() < 1 ? '🐢 slow' : '🐇 normal'; };
    b.addEventListener('click', () => { SD.store.set('py-say-rate', SD.pySayRate() < 1 ? 1 : 0.85); paint(); });
    paint();
    return b;
  };

  // 🎧 Listen and fill: hide one word of a sentence (never inside <code>), return the DOM and the answer.
  // Bold words are preferred — they are the important ones.
  const SKIP = new Set('with that this from into your have when then they them than what which there their does will only also each must never always every other about after before because could would should these those where while just like make made more most some such very'.split(' '));
  SD.pyClozeWords = (html) => {
    const d = document.createElement('div'); d.innerHTML = html;
    const out = [];
    const walk = (n, bold) => n.childNodes.forEach((c) => {
      if (c.nodeType === 3) { for (const m of c.textContent.matchAll(/[A-Za-z]{4,}/g)) if (!SKIP.has(m[0].toLowerCase())) out.push({ w: m[0], bold }); }
      else if (c.nodeName !== 'CODE') walk(c, bold || c.nodeName === 'B');
    });
    walk(d, false);
    return out;
  };
  SD.pyCloze = (html, rnd = Math.random) => {
    const d = h('p'); d.innerHTML = html;
    const words = SD.pyClozeWords(html);
    if (!words.length) return null;
    const bold = words.filter((x) => x.bold), pool = bold.length ? bold : words;
    const pick = pool[Math.floor(rnd() * pool.length)];
    // find that word (its n-th time) in a text node outside <code> and swap it for an input
    let seen = 0; const nth = words.filter((x) => x.w === pick.w).indexOf(pick);
    const input = h('input', { class: 'py-cloze', type: 'text', autocomplete: 'off', spellcheck: 'false', size: Math.max(4, pick.w.length), 'aria-label': 'missing word' });
    const walk = (n) => { for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) {
        const re = new RegExp('\\b' + pick.w + '\\b', 'g'); let m;
        while ((m = re.exec(c.textContent))) { if (seen++ === nth) { const after = c.splitText(m.index); after.textContent = after.textContent.slice(pick.w.length); c.after(input); return true; } }
      } else if (c.nodeName !== 'CODE' && walk(c)) return true;
    } return false; };
    walk(d);
    return { node: d, input, answer: pick.w };
  };

  // stop talking when the page changes
  window.addEventListener('hashchange', () => { if (SD.pyCanSay) { synth.cancel(); reset(); } });
})(window.SD);
