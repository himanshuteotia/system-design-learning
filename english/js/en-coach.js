// 🧭 Coach: reads what the site already saved about you (writing patterns, listening and speaking results,
// mistakes, the week) and picks ONE focus for this week, with a short reason and a button. Shown at the top of
// #/stats and as one line on Home. Pure function of saved data — no new state.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const pct = (s) => (s && s.n ? Math.round(100 * s.r / s.n) : null);

  en.coach = () => {
    const stats = SD.store.get('en-stats', {});
    const week = en.weekStats ? en.weekStats() : [];
    const days = week.length ? week[0].now : 0;
    const tr = en.weak ? en.weak.trend() : { week: null, texts: 0 };
    const top = en.weak ? en.weak.top(1, 2)[0] : null;
    const hear = pct(stats.hear), nums = pct(stats['hear-numbers']), ear = pct(stats.hindisounds);
    const sp = (SD.store.get('en-speak1', []) || []).filter((x) => x.wpm);
    const lastWpm = sp.length ? sp[sp.length - 1].wpm : null;
    const nb = en.notebook ? en.notebook.count() : 0;
    // facts: what the coach sees (only the ones with data)
    const facts = [
      ['📆', `You practised ${days} of the last 7 days.`],
      tr.week != null ? ['✍️', `Writing: ${tr.week} mistakes per 100 words this week.`] : null,
      top ? ['🎯', `Your most repeated mistake: “${top.ex}” (${top.n}×).`] : null,
      hear != null ? ['🎧', `Voice messages: ${hear}% of details right.`] : null,
      nums != null ? ['🔢', `Numbers & times: ${nums}% right.`] : null,
      ear != null ? ['👂', `Ear training: ${ear}% right.`] : null,
      lastWpm ? ['🎙️', `Speaking speed last time: ${lastWpm} words per minute.`] : null,
      nb ? ['📓', `${nb} saved mistakes to fix.`] : null,
    ].filter(Boolean);
    // one focus — the first rule that fits
    const lessonOf = top && en.CHECK_LESSON ? en.CHECK_LESSON[top.msg] : null;
    const F = (e, t, why, href, btn) => ({ e, t, why, href, btn });
    let focus;
    if (days < 3) focus = F('▶️', 'Practise a little every day', 'Short and daily beats long and rare. Aim for 5 days this week — just the Daily 10.', '#/daily', '▶️ Start Daily 10');
    else if (top && tr.week != null && tr.week > 4) focus = F('🎯', `Fix one rule: “${top.ex}”`, 'This mistake keeps coming back in your writing. Learn the rule once — it fixes all of them.', lessonOf ? '#/l/' + lessonOf + '/short' : '#/mistakes', '📖 Learn it in 2 min');
    else if (nums != null && nums < 70) focus = F('🔢', 'Train your ear for numbers and times', 'fifteen / fifty and 3:13 / 3:30 are still hard for you — and they matter in every call.', '#/hear', '🎧 Numbers drill');
    else if (hear != null && hear < 70) focus = F('🎧', 'Listen for details', 'You miss some details in voice messages. One message a day, then shadow it.', '#/hear', '🎧 Listen & understand');
    else if (ear != null && ear < 70) focus = F('👂', 'Hear the difficult sounds', 'v / w and live / leave are still hard to hear. Your mouth follows your ear.', '#/hindisounds', '👂 Ear training');
    else if (!lastWpm || lastWpm < 90) focus = F('🎙️', 'Speak more — 1 minute a day', lastWpm ? `You spoke at ${lastWpm} words per minute. Talk a little every day and aim for 90+.` : 'You haven’t timed your speaking yet. One minute a day builds fluency fast.', '#/speak1', '🎙️ Speak for 1 minute');
    else if (nb > 10) focus = F('📓', 'Clear your mistake notebook', `${nb} saved mistakes. Fix each one twice in a row and it leaves.`, '#/mistakes', '📓 My mistakes');
    else { const L = en.nextLesson ? en.nextLesson() : null; focus = F('🧭', 'Keep going — next lesson', 'Your numbers look good. Keep the rhythm and learn something new.', L ? '#/l/' + L.id + '/short' : '#/path', '⚡ Next lesson (2 min)'); }
    return { facts, focus };
  };

  // the card (Progress page top)
  en.coachCard = () => {
    const c = en.coach();
    return h('div', { class: 'card coach-card' },
      h('div', { class: 'r-label' }, '🧭 Your coach — this week’s focus'),
      h('div', { class: 'coach-focus' }, h('span', { class: 'coach-e' }, c.focus.e), h('div', null, h('b', null, c.focus.t), h('div', { class: 'small' }, c.focus.why))),
      h('a', { class: 'btn primary', href: c.focus.href }, c.focus.btn),
      c.facts.length ? h('details', null, h('summary', { class: 'small' }, 'What the coach looked at'), h('ul', { class: 'coach-facts' }, c.facts.map(([e, t]) => h('li', null, e, ' ', t)))) : null);
  };
})(window.SD);
