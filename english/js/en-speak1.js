// 🎙️ Speak for 1 minute (#/speak1): choose a work topic, think for a few seconds, then talk for 60 seconds.
// The browser writes down what you say (continuous speech recognition); then you see your speed (words per
// minute), filler words, the connectors you used and grammar mistakes in your speech (checker, with Hindi).
// No mic? Type what you would say. State: SD.store 'en-speak1' = [{ d, topic, w, wpm, fillers, conns, mistakes }].
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const SECS = 60;
  // [emoji, topic, Hindi, three helper questions]
  const TOPICS = [
    ['💼', 'Describe your job to someone new', 'अपना काम किसी नए व्यक्ति को समझाओ', ['What is your role?', 'What do you do on a normal day?', 'What do you like about it?']],
    ['☁️', 'Explain the project you are working on', 'जिस प्रोजेक्ट पर काम कर रहे हो, उसे समझाओ', ['What is it for?', 'What is your part?', 'What is the next step?']],
    ['🧯', 'A problem you solved at work', 'काम पर कोई समस्या जो तुमने हल की', ['What happened?', 'What did you do?', 'What was the result?']],
    ['🐳', 'Explain Docker (or any tool) to a new colleague', 'Docker (या कोई टूल) नए साथी को समझाओ', ['What is it?', 'Why do we use it?', 'Give one example.']],
    ['🗓️', 'Your stand-up update for today', 'आज का स्टैंड-अप अपडेट', ['What did you do yesterday?', 'What will you do today?', 'Any blockers?']],
    ['🏠', 'Remote work or office — what do you prefer?', 'घर से काम या ऑफ़िस — क्या पसंद है?', ['What do you prefer?', 'Why?', 'What is one downside?']],
    ['📈', 'Something you learned this month', 'इस महीने कुछ नया जो सीखा', ['What did you learn?', 'How did you learn it?', 'How will you use it?']],
    ['☕', 'Your weekend (small talk)', 'तुम्हारा वीकेंड (हल्की बातचीत)', ['What did you do?', 'Who were you with?', 'What was the best part?']],
    ['🎤', 'Tell me about yourself (interview)', 'अपने बारे में बताओ (इंटरव्यू)', ['Who are you now?', 'What have you done?', 'Why this job?']],
    ['🚨', 'Explain an outage to your manager', 'मैनेजर को आउटेज समझाओ', ['What happened and when?', 'Why did it happen?', 'How will you stop it next time?']],
  ];
  const FILLERS = /\b(um+|uh+|erm|like|basically|actually|you know|i mean|so so|kind of|sort of)\b/gi;
  const load = () => SD.store.get('en-speak1', []);

  function feedback(root, topic, text, secs) {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const wpm = secs >= 10 ? Math.round(words / (secs / 60)) : null; // too short to measure speed
    const fillers = (text.match(FILLERS) || []).map((x) => x.toLowerCase());
    const conns = en.findConnectorsIn ? en.findConnectorsIn(text).filter((c) => c.w !== 'and') : [];
    const issues = en.checkMessage ? en.checkMessage(text).issues.filter((i) => i.cat === 'grammar' || i.cat === 'natural') : [];
    const hist = load(); hist.push({ d: en.today(), topic: topic[1], w: words, wpm, fillers: fillers.length, conns: conns.length, mistakes: issues.length }); SD.store.set('en-speak1', hist.slice(-100));
    en.xp.add(Math.min(10, Math.round(words / 10))); en.mark('speak');
    const tick = (ok, good, bad) => h('li', { class: ok ? 'ok' : 'warn' }, ok ? '✅ ' : '💡 ', ok ? good : bad);
    const prev = hist.slice(0, -1).filter((x) => x.w > 20 && x.wpm);
    const best = prev.length ? Math.max(...prev.map((x) => x.wpm)) : null;
    root.append(h('div', { class: 'card sp1-result' },
      h('div', { class: 'today-grid' },
        h('div', { class: 'stat-card' }, h('div', { class: 'big' }, wpm || '—'), h('div', { class: 'lab' }, 'words per minute')),
        h('div', { class: 'stat-card' }, h('div', { class: 'big' }, words), h('div', { class: 'lab' }, 'words')),
        h('div', { class: 'stat-card' }, h('div', { class: 'big' }, conns.length), h('div', { class: 'lab' }, 'connectors')),
        h('div', { class: 'stat-card' }, h('div', { class: 'big' }, issues.length), h('div', { class: 'lab' }, 'grammar points'))),
      h('ul', { class: 'ex-checks' },
        wpm == null ? h('li', { class: 'warn' }, '💡 Talk for at least 10 seconds — then I can measure your speed.') : wpm > 170 ? h('li', { class: 'warn' }, `💡 ${wpm} words per minute — very fast. Slow down a little and pause between ideas, so people can follow.`) : tick(wpm >= 90, `Good flow — ${wpm} words per minute${best && wpm > best ? ' (your best so far! 🎉)' : ''}.`, words < 15 ? 'Very few words were heard. Speak a bit louder and closer to the mic — or keep talking even with small mistakes.' : `${wpm} words per minute — a bit slow. Don’t stop to find the perfect word: use a simpler one and keep going.`),
        tick(fillers.length <= 3, 'Few filler words — clear and confident.', `${fillers.length} filler words (${[...new Set(fillers)].slice(0, 4).join(', ')}). Try a short silent pause instead — it sounds more confident.`),
        tick(conns.length >= 2, `Connectors: ${conns.map((c) => c.w).join(', ')} — your ideas are linked.`, 'Join your ideas: first, then, because, so, for example, however.')),
      issues.length ? h('div', null, h('div', { class: 'mini-title' }, '🔧 Grammar in your speech (the computer may mishear some words)'),
        h('ul', { class: 'mw-changes' }, issues.slice(0, 5).map((x) => h('li', null, h('b', null, '“', x.str.trim(), '”'), ' — ', x.msg, en.checkHiLine ? en.checkHiLine(x.msg) : null, en.checkLearnLink ? en.checkLearnLink(x.msg, x.cat) : null)))) : null,
      h('div', { class: 'mini-title' }, '📝 What the computer heard'),
      h('div', { class: 'hear-text' }, text ? en.spk(text) : null, h('span', null, text || '(nothing)')),
      h('p', { class: 'small muted' }, 'Say the same topic again right now — the second try is always better. That is how fluency grows.')));
  }

  function run(stage, topic, onDone) {
    stage.innerHTML = '';
    const [e, title, hi, qs] = topic;
    const clock = h('b', { class: 'sp1-clock' }, '1:00');
    const bar = h('div', { class: 'timer-bar' }, h('i', { style: { width: '100%' } }));
    const live = h('textarea', { class: 'fix-in', rows: 5, placeholder: SR ? 'Your words appear here while you speak…' : 'This browser can’t listen. Say it out loud, then type roughly what you said.' });
    const btn = h('button', { class: 'btn primary big-btn', type: 'button' }, '🎙️ Start now');
    const out = h('div');
    let rec = null, stopped = true, timer = null, t0 = 0, finalTxt = '';
    const stopAll = () => { stopped = true; clearInterval(timer); try { rec && rec.stop(); } catch (err) { /* ignore */ } };
    const finish = () => {
      if (!t0) return;
      const secs = Math.min(SECS, (Date.now() - t0) / 1000);
      stopAll(); t0 = 0;
      btn.textContent = '↻ Try again'; btn.onclick = () => run(stage, topic, onDone);
      feedback(out, topic, live.value.trim(), secs);
      if (onDone) out.append(h('div', { class: 'w-row', style: { marginTop: '10px' } }, h('button', { class: 'btn primary big-btn', type: 'button', onclick: onDone }, '✅ Finish today')));
    };
    const start = () => {
      en.stopSpeech();
      t0 = Date.now(); stopped = false; finalTxt = ''; live.value = '';
      btn.textContent = '⏹ Stop'; btn.onclick = finish;
      clearInterval(timer);
      timer = SD.every(() => {
        const left = SECS - (Date.now() - t0) / 1000;
        clock.textContent = `0:${String(Math.max(0, Math.ceil(left))).padStart(2, '0')}`;
        bar.firstChild.style.width = Math.max(0, 100 * left / SECS) + '%';
        if (left <= 0) finish();
      }, 250);
      if (!SR) return;
      try {
        rec = new SR(); rec.lang = en.listenLang(); rec.continuous = true; rec.interimResults = true;
        rec.onresult = (ev) => {
          let interim = '';
          for (let k = ev.resultIndex; k < ev.results.length; k++) { if (ev.results[k].isFinal) finalTxt += ev.results[k][0].transcript + ' '; else interim += ev.results[k][0].transcript; }
          live.value = (finalTxt + interim).trim();
        };
        rec.onend = () => { if (!stopped) { try { rec.start(); } catch (err) { /* ignore */ } } };
        rec.onerror = (ev) => { if (ev.error === 'not-allowed') { stopped = true; en.toast('🎙️ Microphone blocked — speak anyway and type roughly what you said.'); } };
        rec.start();
      } catch (err) { rec = null; }
    };
    btn.onclick = start;
    stage.append(h('div', { class: 'card sp1-card' },
      h('div', { class: 'ex-q' }, e, ' ', title),
      en.hiTextLine ? en.hiTextLine(hi) : null,
      h('ol', { class: 'ex-frame' }, qs.map((q) => h('li', null, q))),
      h('p', { class: 'small muted' }, 'Answer the three questions in order — one or two sentences each. Use: first, then, because, so, for example.'),
      h('div', { class: 'w-row' }, btn, clock), bar, live, out));
    SD.onLeave(stopAll);
  }

  // Daily 10: today’s topic (changes every day)
  en.speak1Task = (root, onDone) => run(root, TOPICS[en.today() % TOPICS.length], onDone);

  SD.pages.speak1 = (app) => {
    app.append(h('section', { class: 'hero' },
      h('h1', null, '🎙️ Speak for ', h('em', null, '1 minute')),
      h('p', { class: 'lead' }, 'Fluency grows when you speak a lot, not perfectly. Pick a work topic and talk for 60 seconds. Then see your speed, filler words, connectors and the grammar in your speech.'),
      h('p', { class: 'hi-m', lang: 'hi' }, h('span', { class: 'hi-tag' }, 'हिंदी में'), ' एक विषय चुनो और 1 मिनट बिना रुके बोलो — ग़लती हो तो भी चलते रहो। फिर देखो: रफ़्तार, filler शब्द, connectors और ग्रामर।')));
    const stage = h('div');
    const chips = h('div', { class: 'chipset section' }, TOPICS.map((tp, k) => h('button', { class: 'fchip', type: 'button', onclick: (ev) => { chips.querySelectorAll('.fchip').forEach((c) => c.classList.toggle('on', c === ev.currentTarget)); run(stage, tp); } }, tp[0], ' ', tp[1])));
    app.append(h('div', { class: 'mini-title' }, '1️⃣ Choose a topic'), chips, stage);
    const hist = load().filter((x) => x.w > 20 && x.wpm).slice(-8);
    if (hist.length >= 2) app.append(en.section('📈 Your last tries', null, h('div', { class: 'card' },
      h('div', { class: 'chart-card' }, en.chart.bars({ data: hist.map((x, k) => [String(k + 1), x.wpm, x.wpm >= 90 ? 'var(--good)' : 'var(--accent)']), fmt: (v) => String(v), h: 180 })),
      h('p', { class: 'small muted' }, 'Words per minute in your last tries (green = 90+). Natural conversation is about 110–150.'))));
    if (!SR) app.append(h('p', { class: 'w-note' }, '🎙️ This browser can’t listen (use Chrome or Edge). You can still speak out loud and type roughly what you said.'));
  };
})(window.SD);
