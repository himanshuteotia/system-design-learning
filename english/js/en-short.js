// ⚡ Short version: any lesson as a 2-minute card — the rule to remember, the key points with one
// example each, the top mistakes, and 3 quick questions. Built from the lesson data, nothing extra to write.
// Revision: a finished lesson comes back as its short version after 3, 7, 21 and 60 days (spaced repetition
// for grammar). State: SD.store 'en-revise' = { lessonId: { n: revisions done, last: day } }.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const MAX_RULES = 6, MAX_MISTAKES = 3, MAX_Q = 3;
  const GAPS = [3, 7, 21, 60];
  const dayOf = (ts) => Math.floor((ts - new Date().getTimezoneOffset() * 60000) / 86400000);

  en.revise = {
    all() { return SD.store.get('en-revise', {}); },
    // finished lessons whose next revision day has come, most overdue first
    due() {
      const r = this.all(), done = en.done.all(), t = en.today(), byId = en.byId();
      return Object.keys(done).filter((id) => byId[id]).map((id) => {
        const st = r[id] || { n: 0 };
        if (st.n >= GAPS.length) return null;
        const over = t - (st.last != null ? st.last : dayOf(done[id])) - GAPS[st.n];
        return over >= 0 ? { L: byId[id], over } : null;
      }).filter(Boolean).sort((a, b) => b.over - a.over).map((x) => x.L);
    },
    mark(id) {
      const r = this.all(), st = r[id] || { n: 0 };
      r[id] = { n: st.n + 1, last: en.today() };
      SD.store.set('en-revise', r);
      return r[id].n < GAPS.length ? GAPS[r[id].n] : 0;
    },
  };

  en.shortVersion = (L) => {
    const rules = (L.rules || []).slice(0, MAX_RULES);
    const mistakes = (L.mistakes || []).slice(0, MAX_MISTAKES);
    // a revision gets different questions each time: rotate through the lesson's practice
    const isDue = en.revise.due().includes(L);
    const pool = (L.practice || []).filter((p) => ['mcq', 'fill', 'fix', 'tf'].includes(p.t || 'mcq'));
    const off = ((en.revise.all()[L.id] || {}).n || 0) * MAX_Q;
    const qs = pool.slice(off % Math.max(1, pool.length)).concat(pool).slice(0, MAX_Q);
    const quiz = h('div');
    let close;
    close = en.modal(h('div', { class: 'short-v' },
      h('div', { class: 'mini-title read-head' }, h('span', null, isDue ? '🔁 Revision · about 2 minutes' : '⚡ Short version · about 2 minutes')),
      isDue ? h('p', { class: 'small muted', style: { margin: 0 } }, 'You finished this lesson a while ago. Read it again quickly and answer 3 questions — this is how it moves into long-term memory.') : null,
      h('h2', null, L.e, ' ', L.title),
      L.remember ? h('div', { class: 'card remember' }, h('div', { class: 'r-label' }, '🧠 Remember this'), h('div', { class: 'r-text', html: L.remember }),
        L.hiRem && en.settings.get().hindi !== false ? h('div', { class: 'hi-m hi-rem', lang: 'hi' }, h('span', { class: 'hi-tag' }, 'हिंदी में'), ' ', L.hiRem) : null) : null,
      L.hi && en.settings.get().hindi !== false ? h('p', { class: 'hi-m hi-sum', lang: 'hi' }, h('span', { class: 'hi-tag' }, 'हिंदी में'), ' ', L.hi) : null,
      rules.length ? h('div', null, h('h3', null, '📏 Key points'), h('ol', { class: 'sv-rules' }, rules.map((r) => h('li', null,
        h('div', { html: r.t }),
        r.ex && r.ex.length ? en.line(r.ex[0]) : null)))) : null,
      mistakes.length ? h('div', null, h('h3', null, '🩹 Don’t say → Say'), h('div', { class: 'sv-mist' }, mistakes.map(([no, yes, why]) => h('div', { class: 'sv-m' },
        h('div', { class: 'sv-no' }, '❌ ', h('span', { html: no })),
        h('div', { class: 'sv-yes' }, '✅ ', h('span', { html: yes }), en.spk(en.strip(yes))),
        why ? h('div', { class: 'small muted', html: why }) : null)))) : null,
      qs.length ? h('div', null, h('h3', null, '🎯 Quick check'), quiz) : null,
      h('div', { class: 'w-row', style: { marginTop: '14px' } },
        h('button', { class: 'btn primary', type: 'button', onclick: () => close() }, 'Got it — show the full lesson'),
        h('span', { class: 'small muted' }, 'The full lesson has the games, tables and more practice.'))));
    const sv = document.querySelector('.short-v');
    if (sv && en.readBtn && en.canSpeak) sv.querySelector('.read-head').append(en.readBtn(sv, '.remember .r-text, .sv-rules li > div:first-child, .sv-yes span:not(.spk-pair)'));
    if (qs.length) en.practice(quiz, qs, { title: 'Quick check', xp: 2, kind: 'short', onFinish: () => {
      if (!isDue) return;
      const next = en.revise.mark(L.id);
      en.xp.add(5);
      en.toast(next ? `🔁 Revised! This lesson comes back in ${next} days.` : '🏆 Lesson in long-term memory — no more revisions needed.');
    } });
    en.mark('short');
  };
})(window.SD);
