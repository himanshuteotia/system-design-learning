// Widgets batch 4: Redis sorted-set leaderboard, stream processing windows.
(function (SD) {
  'use strict';
  const { h, kit } = SD;

  // =====================================================================
  // Leaderboard with a sorted set (ZINCRBY / ZREVRANGE / ZREVRANK)
  // =====================================================================
  SD.widgets.leaderboard = (root) => {
    const { controls, stage, footer } = kit.shell(root);
    const NAMES = ['Asha', 'Ravi', 'Meera', 'Kabir', 'Zoya', 'Dev', 'Tara', 'Neha'];
    const scores = Object.fromEntries(NAMES.map((n, i) => [n, (8 - i) * 37 % 200 + 50]));
    let me = 'Dev', last = null;
    const board = h('div', { class: 'lb-board' });
    const cmd = h('pre', { class: 'res-card' });
    stage.append(h('div', { class: 'lb-wrap' }, h('div', null, h('div', { class: 'mini-title' }, '🏆 Top 5 (sorted set)'), board), h('div', null, h('div', { class: 'mini-title' }, '⌨️ Redis commands'), cmd)));
    const info = h('div', { class: 'small' });
    footer.append(info);
    const sorted = () => Object.entries(scores).sort((a, b) => b[1] - a[1]);
    function render(lines) {
      const s = sorted();
      board.innerHTML = '';
      s.slice(0, 5).forEach(([n, sc], i) => board.append(h('div', { class: 'lb-row' + (n === me ? ' me' : '') + (n === last ? ' flash' : '') }, h('b', null, ['🥇', '🥈', '🥉', '4', '5'][i]), h('span', null, n), h('span', { class: 'lb-sc' }, sc))));
      const rank = s.findIndex(([n]) => n === me) + 1;
      if (rank > 5) board.append(h('div', { class: 'lb-row me' }, h('b', null, rank), h('span', null, me + ' (you)'), h('span', { class: 'lb-sc' }, scores[me])));
      cmd.textContent = lines || `ZREVRANGE leaderboard 0 4 WITHSCORES   → top 5\nZREVRANK  leaderboard ${me}            → ${rank - 1} (rank ${rank})`;
      info.innerHTML = `Every update is <b>O(log N)</b>, even with 100M players — the sorted set keeps itself in order (a skip list inside), so “top 5” and “my rank” never need a full sort.`;
    }
    function score(n, pts) {
      scores[n] += pts; last = n;
      const rank = sorted().findIndex(([x]) => x === n) + 1;
      render(`ZINCRBY leaderboard ${pts} ${n}       → ${scores[n]}\nZREVRANK leaderboard ${n}            → ${rank - 1} (rank ${rank})\nZREVRANGE leaderboard 0 4 WITHSCORES → top 5`);
    }
    const sel = h('select', { onchange: () => { me = sel.value; render(); } }, NAMES.map((n) => h('option', { value: n, selected: n === me }, n)));
    controls.append(h('span', { class: 'small' }, 'You are: '), sel,
      kit.btn('🎮 You win a game (+40)', () => score(me, 40), 'primary'),
      kit.btn('🎲 Random player scores', () => score(NAMES[Math.floor(Math.random() * NAMES.length)], 10 + Math.floor(Math.random() * 60))));
    render();
  };

  // =====================================================================
  // Stream processing windows: tumbling vs sliding
  // =====================================================================
  SD.widgets.windows = (root) => {
    const { controls, stage, footer } = kit.shell(root);
    const SPAN = 30; // seconds shown
    let mode = 'tumbling', events = [], t = 0, timer = null;
    const lane = h('div', { class: 'win-lane' });
    const out = h('div', { class: 'small' });
    stage.append(h('div', { class: 'mini-title' }, '⏱️ Clicks over the last 30 seconds (each dot = one click event)'), lane, out);
    function render() {
      lane.innerHTML = '';
      const start = Math.max(0, t - SPAN);
      const x = (s) => ((s - start) / SPAN) * 100 + '%';
      if (mode === 'tumbling') {
        for (let w = Math.floor(start / 10) * 10; w < t; w += 10) {
          const n = events.filter((e) => e >= w && e < w + 10).length;
          lane.append(h('div', { class: 'win-box', style: { left: x(Math.max(w, start)), width: ((Math.min(w + 10, t) - Math.max(w, start)) / SPAN) * 100 + '%' } }, h('b', null, n)));
        }
      } else {
        const n = events.filter((e) => e > t - 10).length;
        lane.append(h('div', { class: 'win-box sliding', style: { left: x(Math.max(t - 10, start)), width: (Math.min(10, t - start) / SPAN) * 100 + '%' } }, h('b', null, n)));
      }
      events.filter((e) => e >= start).forEach((e) => lane.append(h('span', { class: 'win-dot', style: { left: x(e) } })));
      out.innerHTML = mode === 'tumbling'
        ? '<b>Tumbling window (10 s):</b> fixed, non-overlapping buckets — 0–10 s, 10–20 s… Each event is counted once. Good for “clicks per minute” reports.'
        : '<b>Sliding window (last 10 s):</b> always the most recent 10 s, moving with time. Good for alerts like “more than 5 errors in the last 10 s”.';
    }
    controls.append(kit.pills([['tumbling', '🧱 Tumbling'], ['sliding', '🪟 Sliding']], mode, (v) => { mode = v; render(); }),
      kit.btn('🖱️ Click event', () => { events.push(t); render(); }, 'primary'),
      kit.toggle('▶ Clock running (+ random clicks)', (v) => {
        if (v) timer = SD.every(() => { t += 0.5; if (Math.random() < 0.35) events.push(t); render(); }, 250);
        else clearInterval(timer);
      }));
    t = 12; events = [1, 3, 3.5, 7, 9, 11];
    render();
  };
})(window.SD);
