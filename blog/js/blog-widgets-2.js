// Widgets, part 2: story bank, topic timer, exposure ladder, 12-week tracker, progress chart, cheat sheet.
(function (B) {
  'use strict';
  const h = SD.h, s = SD.s, W = B.widgets;

  // ---------- 7. Story bank ----------
  W['story-bank'] = () => {
    const slots = [
      { k: 'fix', t: 'A time I fixed something', hint: 'An outage, a bug, a broken deploy. What broke, what you did, what happened. 3 sentences.' },
      { k: 'learn', t: 'Something I learned recently', hint: 'A tool, a trick, a fact. Why it surprised you.' },
      { k: 'mistake', t: 'A mistake I made and what I changed', hint: 'People love this one. It makes you human and shows growth.' },
      { k: 'home', t: 'Where I am from', hint: 'One place, one food, one thing people would not expect.' },
      { k: 'weekend', t: 'What I did last weekend', hint: 'Even "nothing" has a story: what you watched, cooked, walked to.' },
      { k: 'why', t: 'Why I do this job', hint: 'The moment you decided, or what you enjoy about it.' },
      { k: 'opinion', t: 'One opinion about tech I will defend', hint: 'Monolith vs microservices, remote work, AI, Linux. Pick a side and give one reason.' },
    ];
    const data = B.get('stories', {});
    const count = h('span', {});
    const bar = h('div', { class: 'progress' }, h('i'));
    function upd() { const n = slots.filter((x) => (data[x.k] || '').trim().length > 20).length; count.textContent = `${n} / ${slots.length} stories ready`; bar.firstChild.style.width = (n / slots.length) * 100 + '%'; }
    const list = h('div', { class: 'slots' }, slots.map((sl) => {
      const ta = h('textarea', { class: 'ta', rows: 3, placeholder: 'Write it as you would say it. Short sentences.', value: data[sl.k] || '', oninput: (e) => { data[sl.k] = e.target.value; B.set('stories', data); box.classList.toggle('ok', e.target.value.trim().length > 20); upd(); } });
      const box = h('div', { class: 'slot' + ((data[sl.k] || '').trim().length > 20 ? ' ok' : '') },
        h('div', { class: 'st' }, h('span', {}, sl.t), h('button', { class: 'spk', title: 'Hear it', onclick: (e) => ta.value && B.say(ta.value, e.currentTarget) }, '🔊')),
        h('div', { class: 'sh' }, sl.hint), ta);
      return box;
    }));
    upd();
    return [h('div', { class: 'lbl' }, count), bar, list, h('div', { class: 'w-note', style: { fontSize: '.88rem' } }, 'Saved on this device. Read them aloud once a day for a week. After that you will never be blank on "tell me about yourself" or "how was your weekend" again.')];
  };

  // ---------- 8. Topic timer (60 seconds, optional speech recognition) ----------
  const TOPICS = [
    'Your morning routine', 'The last thing you fixed at work', 'A tool you cannot live without', 'Why you chose your career', 'Your favourite food and how it is made',
    'A place you want to visit and why', 'What makes a meeting useless', 'The best advice you ever got', 'Remote work: good or bad?', 'Explain Docker to a 12-year-old',
    'Explain what DevOps is to your parents', 'Something you changed your mind about', 'A habit you want to build', 'Your city in three sentences', 'What you would do with a free Friday',
    'The hardest bug you remember', 'Why people avoid speaking in meetings', 'AI at work: what scares you, what excites you', 'How you learn a new technology', 'Tea or coffee, defend your choice',
    'What a good manager does', 'Describe your desk', 'The last film or series you watched', 'A mistake that taught you something', 'What you would tell yourself five years ago',
    'The difference between Azure and AWS as you see it', 'Monolith or microservices?', 'How to onboard a new team member', 'Your plan for the next 12 months', 'What a perfect weekend looks like',
  ];
  const FILLERS = /\b(um+|uh+|er+|hmm+|like|you know|basically|actually)\b/gi;
  W['topic-timer'] = () => {
    const DUR = 60;
    let left = DUR, tick = null, rec = null, transcript = '', recOk = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
    const topic = h('div', { class: 'topic-big' }, 'Press Start. A topic appears. Talk until the ring is empty.');
    const svg = s('svg', { class: 'ring', viewBox: '0 0 100 100' });
    const C = 2 * Math.PI * 42;
    const fg = s('circle', { class: 'fg', cx: 50, cy: 50, r: 42, 'stroke-dasharray': C, 'stroke-dashoffset': 0 });
    const num = s('text', { x: 50, y: 56, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 800, fill: 'var(--text)' }, DUR);
    svg.append(s('circle', { class: 'bg', cx: 50, cy: 50, r: 42 }), fg, num);
    const live = h('div', { class: 'live' }, recOk ? 'Mic will listen and count your words (Chrome / Safari).' : 'Speech recognition is not available in this browser; the timer still works. Count fillers yourself.');
    const start = h('button', { class: 'btn primary' }, '▶ Start 60 s');
    const result = h('div', {});
    const hist = h('div', {});
    function renderHist() {
      const all = B.get('talks', []);
      hist.innerHTML = '';
      if (!all.length) return;
      const last = all.slice(-12);
      const svg2 = s('svg', { class: 'diagram', viewBox: '0 0 400 90' });
      const mx = Math.max(...last.map((t) => t.words), 60);
      last.forEach((t, i) => {
        const w = 400 / last.length - 6, x = i * (400 / last.length) + 3, hgt = (t.words / mx) * 60;
        svg2.append(s('rect', { x, y: 70 - hgt, width: w, height: hgt, rx: 4, fill: i === last.length - 1 ? 'var(--blog)' : 'var(--accent)', opacity: i === last.length - 1 ? 1 : .5 }));
        svg2.append(s('text', { x: x + w / 2, y: 66 - hgt, 'text-anchor': 'middle', 'font-size': 9, class: 'muted' }, t.words));
        svg2.append(s('text', { x: x + w / 2, y: 84, 'text-anchor': 'middle', 'font-size': 8, class: 'muted' }, t.d.slice(5)));
      });
      hist.append(h('div', { class: 'lbl' }, h('span', {}, 'Words per talk, last ' + last.length + ' talks (' + all.length + ' total)')), svg2);
    }
    function finish() {
      clearInterval(tick); tick = null; if (rec) { try { rec.stop(); } catch (e) {} rec = null; }
      start.textContent = '▶ Again'; start.classList.remove('rec');
      const words = transcript.trim() ? transcript.trim().split(/\s+/).length : null;
      const fillers = transcript ? (transcript.match(FILLERS) || []).length : null;
      result.innerHTML = '';
      const stats = h('div', { class: 'stat-row' },
        h('div', { class: 'stat' }, h('div', { class: 'lab' }, 'Words'), h('div', { class: 'val' }, words == null ? '—' : words)),
        h('div', { class: 'stat' }, h('div', { class: 'lab' }, 'Words / min'), h('div', { class: 'val' }, words == null ? '—' : Math.round(words * 60 / DUR))),
        h('div', { class: 'stat' }, h('div', { class: 'lab' }, 'Fillers'), h('div', { class: 'val' }, fillers == null ? '—' : fillers)));
      let verdict = 'Done. The win is that you talked for a full minute. Do it again tomorrow.';
      if (words != null) {
        if (words < 60) verdict = 'Under 60 words. Normal at the start. Next time: do not stop to find the perfect word; say the simple one and keep going.';
        else if (words < 110) verdict = 'Good pace for clear speech (conversational English is about 120 to 150 words a minute). Now work on fewer pauses.';
        else verdict = 'Strong pace. Now slow down a little on purpose and make each sentence land.';
        if (fillers >= 5) verdict += ' Fillers are high: replace "um" with a silent pause. Silence sounds more confident than noise.';
      }
      result.append(stats, h('div', { class: 'w-note good' }, verdict), transcript ? h('details', {}, h('summary', { class: 'muted small' }, 'What the mic heard'), h('p', { class: 'small' }, transcript)) : null);
      const all = B.get('talks', []); all.push({ d: B.todayKey(), words: words || 0, fillers: fillers || 0, topic: topic.textContent }); B.set('talks', all.slice(-60));
      renderHist();
    }
    function go() {
      if (tick) { finish(); return; }
      topic.textContent = B.pick(TOPICS); transcript = ''; left = DUR; result.innerHTML = '';
      start.textContent = '■ Stop'; start.classList.add('rec');
      fg.setAttribute('stroke-dashoffset', 0); num.textContent = DUR;
      tick = setInterval(() => { left--; num.textContent = left; fg.setAttribute('stroke-dashoffset', C * (1 - left / DUR)); if (left <= 0) finish(); }, 1000);
      SD.onLeave(() => { if (tick) finish(); });
      if (recOk) {
        try {
          const R = window.SpeechRecognition || window.webkitSpeechRecognition;
          rec = new R(); rec.lang = 'en-US'; rec.continuous = true; rec.interimResults = true;
          rec.onresult = (e) => { let fin = '', tmp = ''; for (let i = 0; i < e.results.length; i++) { (e.results[i].isFinal ? (fin += e.results[i][0].transcript + ' ') : (tmp += e.results[i][0].transcript)); } transcript = fin + tmp; live.textContent = '🎙️ ' + transcript.slice(-120); };
          rec.onerror = (e) => { live.textContent = 'Mic error: ' + e.error + '. Timer continues.'; };
          rec.onend = () => { if (tick) { try { rec.start(); } catch (e) {} } };
          rec.start(); live.textContent = '🎙️ listening...';
        } catch (e) { live.textContent = 'Could not start the mic. Timer continues.'; }
      }
    }
    start.onclick = go;
    renderHist();
    return [h('div', { class: 'timer-wrap' }, svg, h('div', {}, topic, live)), h('div', { class: 'w-row' }, start, h('button', { class: 'btn', onclick: () => { if (!tick) topic.textContent = B.pick(TOPICS); } }, '🎲 Other topic')), result, hist,
      h('div', { class: 'w-note', style: { fontSize: '.88rem' } }, 'Rules: no stopping before the ring is empty, no restarting, no notes. If you run out, describe what you see around you and come back to the topic. The muscle you are training is "keep talking anyway".')];
  };

  // ---------- 9. Exposure ladder ----------
  const RUNGS = [
    { t: 'Talk for 60 s alone, recorded', f: 'fear 1/10' },
    { t: 'Say "good morning, how was your evening?" to one colleague', f: 'fear 2/10' },
    { t: 'Ask one question in a Slack thread', f: 'fear 2/10' },
    { t: 'Give your stand-up update in 3 full sentences, not 1', f: 'fear 3/10' },
    { t: 'Ask a colleague one real question about their work', f: 'fear 3/10' },
    { t: 'Say one planned point in a meeting (first 5 min)', f: 'fear 4/10' },
    { t: 'Have lunch or coffee with one colleague, 15 min', f: 'fear 5/10' },
    { t: 'Ask a question in a meeting you did not plan to speak in', f: 'fear 5/10' },
    { t: 'Disagree politely once ("I see it a bit differently...")', f: 'fear 6/10' },
    { t: 'Explain a technical topic to a teammate for 5 min', f: 'fear 6/10' },
    { t: 'Join a group conversation you were not part of', f: 'fear 7/10' },
    { t: 'Present a 5-minute demo to the team', f: 'fear 8/10' },
    { t: 'Hold your position in a disagreement for 2 rounds', f: 'fear 8/10' },
    { t: 'Give a 10-minute talk (team, meetup, Toastmasters)', f: 'fear 9/10' },
  ];
  W['ladder'] = () => {
    const done = B.get('ladder', {});
    const bar = h('div', { class: 'progress' }, h('i'));
    const lbl = h('span', {});
    function upd() { const n = Object.keys(done).filter((k) => done[k]).length; lbl.textContent = `${n} / ${RUNGS.length} rungs climbed`; bar.firstChild.style.width = (n / RUNGS.length) * 100 + '%'; }
    const list = h('div', { class: 'ladder' }, RUNGS.map((r, i) => {
      const el = h('div', { class: 'rung' + (done[i] ? ' ok' : ''), onclick: () => { done[i] = !done[i]; B.set('ladder', done); el.classList.toggle('ok', !!done[i]); upd(); if (done[i]) B.toast('Rung ' + (i + 1) + ' climbed 🎉'); } },
        h('span', { class: 'lv' }, String(i + 1).padStart(2, '0')), h('span', { class: 't' }, r.t), h('span', { class: 'fear' }, r.f));
      return el;
    }));
    upd();
    return [h('div', { class: 'lbl' }, lbl), bar, h('div', { class: 'w-note', style: { fontSize: '.88rem' } }, 'Bottom rung first. Repeat a rung until it feels boring (about fear 2/10), then climb. Boring is the goal: fear dies of boredom, not of courage.'), list];
  };

  // ---------- 10. 12-week plan tracker ----------
  W['plan-tracker'] = () => {
    const days = B.get('days', {});
    let startDate = B.get('plan-start', null);
    const box = h('div', {});
    const DN = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    function key(d) { return d.toISOString().slice(0, 10); }
    function monday(d) { const x = new Date(d); const day = (x.getDay() + 6) % 7; x.setDate(x.getDate() - day); x.setHours(12, 0, 0, 0); return x; }
    function render() {
      box.innerHTML = '';
      if (!startDate) {
        box.append(h('div', { class: 'w-note' }, 'Start the 12-week plan today. The grid tracks one thing only: did you do your 15 minutes?'),
          h('button', { class: 'btn primary', onclick: () => { startDate = key(monday(new Date())); B.set('plan-start', startDate); render(); } }, '🚀 Start the plan (week starts Monday)'));
        return;
      }
      const start = new Date(startDate + 'T12:00:00');
      const today = key(new Date());
      const grid = h('div', { class: 'weeks' }, h('span'), DN.map((d) => h('span', { class: 'wh' }, d)));
      const phases = { 0: 'Phase 1 · Foundation (solo)', 4: 'Phase 2 · Low-stakes reps', 8: 'Phase 3 · Real stakes' };
      let total = 0;
      for (let w = 0; w < 12; w++) {
        if (phases[w] != null) grid.append(h('div', { class: 'ph' }, phases[w]));
        grid.append(h('span', { class: 'wl' }, 'Week ' + (w + 1)));
        for (let d = 0; d < 7; d++) {
          const dt = new Date(start); dt.setDate(start.getDate() + w * 7 + d); const k = key(dt);
          if (days[k]) total++;
          grid.append(h('button', { class: 'day' + (days[k] ? ' on' : '') + (k === today ? ' today' : ''), title: k, onclick: (e) => { if (days[k]) delete days[k]; else days[k] = 1; B.set('days', days); e.currentTarget.classList.toggle('on', !!days[k]); render(); B.updatePill && B.updatePill(); } }));
        }
      }
      // streak
      let streak = 0; const cur = new Date();
      for (;;) { const k = key(cur); if (days[k]) { streak++; cur.setDate(cur.getDate() - 1); } else if (k === today) { cur.setDate(cur.getDate() - 1); } else break; }
      const weekNo = Math.min(12, Math.max(1, Math.floor((new Date() - start) / (7 * 864e5)) + 1));
      box.append(h('div', { class: 'stat-row' },
        h('div', { class: 'stat' }, h('div', { class: 'lab' }, 'Week'), h('div', { class: 'val' }, weekNo + ' / 12')),
        h('div', { class: 'stat' }, h('div', { class: 'lab' }, 'Days done'), h('div', { class: 'val' }, total)),
        h('div', { class: 'stat' }, h('div', { class: 'lab' }, 'Streak'), h('div', { class: 'val' }, streak + '🔥'))),
        h('div', { class: 'w-row', style: { justifyContent: 'space-between' } },
          h('button', { class: 'btn primary', onclick: () => { days[today] = 1; B.set('days', days); render(); B.updatePill && B.updatePill(); B.toast('Today marked ✅'); } }, '✅ I did my 15 minutes today'),
          h('button', { class: 'btn ghost small', onclick: () => { if (confirm('Reset the plan start date? Your marked days are kept.')) { startDate = null; B.set('plan-start', null); render(); } } }, 'reset start')),
        grid,
        h('div', { class: 'muted small' }, 'Click any day to toggle it. Missing a day is fine. Missing two in a row is the thing to avoid.'));
    }
    render();
    return box;
  };

  // ---------- 11. Avoidance vs practice chart ----------
  W['progress-chart'] = () => {
    const slider = h('input', { type: 'range', min: 1, max: 7, value: 3, style: { width: '200px' } });
    const lab = h('span', { style: { fontWeight: 700 } });
    const svg = s('svg', { class: 'diagram', viewBox: '0 0 600 260' });
    const note = h('div', { class: 'w-note' });
    function draw() {
      const reps = +slider.value; lab.textContent = reps + ' rep' + (reps > 1 ? 's' : '') + ' / week';
      svg.innerHTML = '';
      const x0 = 50, x1 = 580, y0 = 220, y1 = 20, weeks = 12;
      const X = (w) => x0 + ((x1 - x0) * w) / weeks, Y = (v) => y0 - ((y0 - y1) * v) / 10;
      [0, 2, 4, 6, 8, 10].forEach((v) => { svg.append(s('line', { x1: x0, y1: Y(v), x2: x1, y2: Y(v), class: 'grid' }), s('text', { x: x0 - 8, y: Y(v) + 4, 'text-anchor': 'end', 'font-size': 10, class: 'muted' }, v)); });
      for (let w = 0; w <= weeks; w += 2) svg.append(s('text', { x: X(w), y: y0 + 16, 'text-anchor': 'middle', 'font-size': 10, class: 'muted' }, 'wk ' + w));
      svg.append(s('text', { x: 12, y: 120, 'font-size': 10, class: 'muted', transform: 'rotate(-90 12 120)' }, 'anxiety when asked to speak (0-10)'));
      // avoid: stays high, creeps up
      let d1 = '', d2 = '';
      const k = 0.045 * reps; // decay per week
      for (let w = 0; w <= weeks; w += 0.25) {
        const avoid = Math.min(10, 8 + w * 0.12);
        // practice: exponential decay with weekly spikes (each rep spikes a bit then settles lower)
        const base = 1.5 + 6.5 * Math.exp(-k * w);
        const spike = (w % 1 < 0.3 ? 0.7 : 0) * Math.exp(-k * w);
        const prac = base + spike;
        d1 += (w ? 'L' : 'M') + X(w) + ',' + Y(avoid) + ' ';
        d2 += (w ? 'L' : 'M') + X(w) + ',' + Y(prac) + ' ';
      }
      svg.append(s('path', { d: d1, fill: 'none', stroke: 'var(--bad)', 'stroke-width': 3 }), s('path', { d: d2, fill: 'none', stroke: 'var(--good)', 'stroke-width': 3 }));
      svg.append(s('text', { x: X(9.5), y: Y(9.6) - 6, 'font-size': 11, 'font-weight': 700, fill: 'var(--bad)' }, 'avoid: "I will speak when I feel ready"'));
      const endP = 1.5 + 6.5 * Math.exp(-k * weeks);
      svg.append(s('text', { x: X(7), y: Y(endP) - 10, 'font-size': 11, 'font-weight': 700, fill: 'var(--good)' }, 'practice: speak while scared, on a schedule'));
      const at12 = endP.toFixed(1);
      note.innerHTML = `With <strong>${reps} rep${reps > 1 ? 's' : ''} a week</strong> the practice line drops to about <strong>${at12}/10 by week 12</strong>. The little bumps are real: each rep raises anxiety for a few minutes, then it settles lower than before. That bump is why people quit after one try. The avoid line never comes down, because "ready" never arrives. (Shape is illustrative, not a measurement of you.)`;
    }
    slider.oninput = draw; draw();
    return [h('div', { class: 'w-row' }, h('span', {}, 'Reps per week:'), slider, lab), svg, note];
  };

  // ---------- 12. Cheat sheet ----------
  W['cheatsheet'] = () => {
    const col = (t, items) => h('div', { class: 'cb' }, h('h5', {}, t), h('ul', {}, items.map((i) => h('li', { html: i }))));
    return [h('div', { class: 'cheat' },
      col('Blank protocol (10 s)', ['Breathe out slowly', 'Say a time-buyer: "Good question, let me think"', 'Say ONE word about the topic', 'Say what you know, not what you don\'t', 'End with a question back']),
      col('Any opinion: P · R · E', ['<b>Point</b>: "I think X."', '<b>Reason</b>: "Mainly because Y."', '<b>Example</b>: "Last week, ..."', 'Three sentences. Stop. Average is fine.']),
      col('Defend yourself', ['"Let me explain what happened from my side."', 'Facts → reason → what I will do', '"I see it differently. Here is why."', '"Let me finish this point, then yours."', '"Just so I understand, are you saying...?"']),
      col('Don\'t know', ['"I don\'t have that in my head."', '"I will confirm by 3 pm."', '"What I can say is the direction..."', 'Never guess confidently']),
      col('Meetings', ['Write ONE point before joining', 'Say something in the first 5 min', '"+1, and one more thing..."', 'A question counts as speaking', 'Slow, low, short']),
      col('Daily 15 min', ['60 s talk on a random topic, recorded', 'One P·R·E answer, out loud', 'One real rep from the ladder', 'Mark the day']),
      col('Tone', ['Slower than feels natural', 'Lower, not louder', 'Pause instead of "um"', '2 s of silence feels like 10 s to you only']),
      col('Material', ['7 stories in the bank, read aloud weekly', 'Opinion notebook: 1 line a day', '"What do I think?" after everything you read'])),
      h('div', { class: 'w-row', style: { justifyContent: 'flex-end' } }, h('button', { class: 'btn', onclick: () => window.print() }, '🖨️ Print this page'))];
  };
})(window.BLOG);
