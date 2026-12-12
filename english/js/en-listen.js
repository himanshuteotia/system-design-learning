// 🎧 Listen & repeat (#/listen): a hands-free audio drill for the commute, a walk or the kitchen.
// For each sentence: (Hindi first, if a Hindi voice exists) → English → pause so you repeat it out loud →
// English again, slowly → pause → next. Sources: Say it in English, My phrases, office phrasebook, connectors.
// State: SD.store 'en-listen' = { src, hindi, gap, shuffle }.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const OFFICE_SITS = ['meetings', 'calls', 'emails', 'requests', 'help', 'disagreeing', 'opinions', 'apologising', 'feedback'];

  const hasHindiVoice = () => { try { return (speechSynthesis.getVoices() || []).some((v) => /^hi[-_]/i.test(v.lang)); } catch (e) { return false; } };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // each source returns [{ hi?, en }]
  const SOURCES = {
    sayit: ['🇮🇳', 'Say it in English', () => (en.data.sayit || []).map((x) => ({ hi: x.h, en: x.e }))],
    mine: ['📒', 'My phrases', () => (en.myPhrases ? en.myPhrases.all() : []).map((x) => ({ en: x.t }))],
    office: ['💬', 'Office phrases', () => (en.data.situations || []).filter((s) => OFFICE_SITS.includes(s.id))
      .flatMap((s) => s.groups.flatMap((g) => g.items.map(([p]) => ({ en: p, hi: (en.hiSit || {})[s.id + '|' + g.h] }))))],
    conn: ['🔗', 'Connectors in sentences', () => (en.data.connectors || []).map((c) => ({ en: c.ex, hi: (en.hiConn || {})[c.w] }))],
  };

  SD.pages.listen = (app) => {
    const st = Object.assign({ src: 'sayit', hindi: true, gap: 3, shuffle: true }, SD.store.get('en-listen', {}));
    const save = () => SD.store.set('en-listen', st);
    let run = 0; // bump to stop the current loop
    let list = [], i = 0, playing = false, done = 0;

    app.append(h('section', { class: 'hero' },
      h('h1', null, '🎧 Listen & ', h('em', null, 'repeat')),
      h('p', { class: 'lead' }, 'Hands-free practice for the bus, a walk or the kitchen. Press play, listen, and repeat each sentence out loud in the pause. No reading needed.'),
      h('p', { class: 'hi-m', lang: 'hi' }, h('span', { class: 'hi-tag' }, 'हिंदी में'), ' बस प्ले दबाओ, सुनो, और रुकने पर ज़ोर से दोहराओ। पढ़ने की ज़रूरत नहीं।')));

    let hiOK = hasHindiVoice();
    const controls = h('div', { class: 'card listen-opts' });
    const stage = h('div', { class: 'card listen-stage' });
    app.append(controls, stage);

    const paintControls = () => {
      controls.innerHTML = '';
      const chip = (k, [e, name, get]) => {
        const n = get().length;
        return h('button', { class: 'fchip' + (st.src === k ? ' on' : ''), type: 'button', disabled: !n, onclick: () => { st.src = k; save(); stop(); load(); paintControls(); } }, `${e} ${name} (${n})`);
      };
      const gapSel = h('select', null, [2, 3, 5, 8].map((g) => h('option', { value: g, selected: g === st.gap }, `${g} seconds to repeat`)));
      gapSel.addEventListener('change', () => { st.gap = +gapSel.value; save(); });
      const hi = h('input', { type: 'checkbox', checked: st.hindi && hiOK, disabled: !hiOK });
      hi.addEventListener('change', () => { st.hindi = hi.checked; save(); });
      const sh = h('input', { type: 'checkbox', checked: st.shuffle });
      sh.addEventListener('change', () => { st.shuffle = sh.checked; save(); stop(); load(); });
      controls.append(...[h('div', { class: 'mini-title' }, 'What to listen to'), h('div', { class: 'chipset' }, Object.entries(SOURCES).map(([k, v]) => chip(k, v))),
        h('div', { class: 'w-row listen-row' },
          h('label', { class: 'w-row' }, hi, ' 🇮🇳 Hindi first'), h('label', { class: 'w-row' }, sh, ' 🔀 Shuffle'), gapSel),
        hiOK ? null : h('p', { class: 'small muted' }, 'This browser has no Hindi voice, so the Hindi is shown on screen instead of spoken.')].filter(Boolean));
    };

    const now = h('div', { class: 'listen-now' });
    const status = h('div', { class: 'listen-status' });
    const playBtn = h('button', { class: 'btn primary big-btn', type: 'button' });
    const nextBtn = h('button', { class: 'btn', type: 'button', onclick: () => { stop(); i = (i + 1) % list.length; paintNow(); } }, '⏭ Next');
    const prevBtn = h('button', { class: 'btn', type: 'button', onclick: () => { stop(); i = (i - 1 + list.length) % list.length; paintNow(); } }, '⏮ Back');
    stage.append(now, status, h('div', { class: 'w-row', style: { justifyContent: 'center' } }, prevBtn, playBtn, nextBtn),
      h('p', { class: 'small muted', style: { textAlign: 'center', margin: '8px 0 0' } }, '💡 Keep this screen on — phones may pause speech when the screen locks.'));

    const paintNow = () => {
      const x = list[i];
      now.innerHTML = '';
      if (!x) { now.append(h('p', { class: 'muted' }, 'Nothing here yet.')); return; }
      now.append(...[h('div', { class: 'small muted' }, `${i + 1} / ${list.length}`),
        x.hi ? h('div', { class: 'sayit-hi', lang: 'hi' }, x.hi) : null,
        h('div', { class: 'listen-en' }, x.en)].filter(Boolean));
      playBtn.textContent = playing ? '⏸ Pause' : '▶️ Play';
    };
    const setStatus = (t, cls) => { status.textContent = t; status.className = 'listen-status ' + (cls || ''); };

    function load() {
      const get = SOURCES[st.src][2];
      list = get().filter((x) => x.en);
      if (st.shuffle) list = en.shuffle(list);
      i = 0;
      paintNow();
      setStatus(list.length ? 'Press play when you are ready.' : 'Nothing in this list yet.');
    }
    function stop() {
      run++; playing = false; en.stopSpeech(); setStatus('Paused.'); paintNow();
    }
    async function loop() {
      const my = ++run;
      playing = true; paintNow();
      while (playing && my === run && list.length) {
        const x = list[i];
        paintNow();
        if (x.hi && st.hindi && hiOK) { setStatus('🇮🇳 Hindi…'); await en.say(x.hi, { lang: 'hi-IN' }); if (my !== run) return; await wait(500); }
        setStatus('🔊 Listen…'); await en.say(x.en); if (my !== run) return;
        setStatus('🗣️ Your turn — say it out loud!', 'turn'); await wait(st.gap * 1000); if (my !== run) return;
        setStatus('🐢 Again, slowly…'); await en.say(x.en, { rate: 0.75 }); if (my !== run) return;
        setStatus('🗣️ Say it once more!', 'turn'); await wait(st.gap * 1000); if (my !== run) return;
        done++;
        if (done % 5 === 0) { en.xp.add(2); en.mark('listen'); }
        i = (i + 1) % list.length;
      }
    }
    playBtn.addEventListener('click', () => { if (playing) stop(); else loop(); });

    // stop the audio when leaving the page
    SD.onLeave(() => { run++; playing = false; en.stopSpeech(); });
    paintControls();
    load();
    // voices load late in some browsers: refresh the Hindi option once they arrive
    if (!hiOK && en.canSpeak) setTimeout(() => { if (hasHindiVoice()) { hiOK = true; paintControls(); } }, 1200);
  };
})(window.SD);
