// More widgets: Bloom filter, quorum reads/writes, geohash grid.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const fnv = (str, seed) => { let x = 2166136261 ^ seed; for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };

  // =====================================================================
  // Bloom filter: "definitely not" or "maybe yes"
  // =====================================================================
  SD.widgets.bloom = (root) => {
    const { controls, stage, footer } = kit.shell(root);
    const M = 24, K = 3;
    let bits = new Array(M).fill(0), added = [], focus = [];
    const pos = (w) => [...new Set([0, 1, 2].slice(0, K).map((s) => fnv(w.toLowerCase(), s * 7919) % M))];
    const row = h('div', { class: 'bloom-row' });
    const addedEl = h('div', { class: 'small muted' });
    stage.append(h('div', { class: 'mini-title' }, `🧮 ${M} bits · each word sets ${K} bits (3 different hash functions)`), row, addedEl);
    const log = kit.log();
    footer.append(log);
    function render(cls) {
      row.innerHTML = '';
      bits.forEach((b, i) => row.append(h('div', { class: 'bit' + (b ? ' on' : '') + (focus.includes(i) ? ' ' + (cls || 'look') : '') }, h('b', null, b), h('small', null, i))));
      addedEl.textContent = added.length ? 'Added: ' + added.join(', ') : 'Nothing added yet.';
    }
    const input = h('input', { class: 'iq-search', style: { maxWidth: '220px' }, placeholder: 'type a word…', value: 'alice' });
    function add(w) {
      w = (w || input.value).trim(); if (!w) return;
      focus = pos(w);
      focus.forEach((i) => { bits[i] = 1; });
      if (!added.includes(w)) added.push(w);
      render('set');
      log.add(`➕ Added “${w}” → set bits ${focus.join(', ')} to 1. (The word itself is NOT stored.)`);
    }
    function check(w) {
      w = (w || input.value).trim(); if (!w) return;
      focus = pos(w);
      const all = focus.every((i) => bits[i]);
      render(all ? 'yes' : 'no');
      if (!all) log.add(`❌ “${w}”: bit ${focus.find((i) => !bits[i])} is 0 → <b>definitely NOT</b> in the set. No database lookup needed.`, 'good');
      else if (added.includes(w)) log.add(`✅ “${w}”: bits ${focus.join(', ')} are all 1 → <b>maybe yes</b> (and it really was added).`, 'good');
      else log.add(`⚠️ “${w}”: bits ${focus.join(', ')} are all 1 → “maybe yes”… but it was never added! That’s a <b>false positive</b> — other words set those bits.`, 'warn');
    }
    controls.append(input, kit.btn('➕ Add', () => add(), 'primary'), kit.btn('🔍 Check', () => check()),
      kit.btn('Add 6 names', () => ['bob', 'carol', 'dave', 'erin', 'frank', 'grace'].forEach((w) => add(w))),
      kit.btn('↺ Reset', () => { bits.fill(0); added = []; focus = []; log.clear(); render(); }));
    render();
    log.add('Add a few words, then check words you did and didn’t add. Add many words and watch false positives appear.');
  };

  // =====================================================================
  // Quorum: N copies, write to W, read from R. Is R + W > N?
  // =====================================================================
  SD.widgets.quorum = (root) => {
    const { controls, stage, footer } = kit.shell(root);
    let N = 3, W = 2, R = 2, version = 1;
    let nodes = [];
    const row = h('div', { class: 'rep-row' });
    const rule = h('div', { class: 'quorum-rule' });
    stage.append(rule, row);
    const log = kit.log();
    footer.append(log);
    const reset = () => { nodes = Array.from({ length: N }, () => ({ v: 1, mark: '' })); version = 1; };
    function render() {
      const ok = R + W > N;
      rule.innerHTML = `R + W = ${R} + ${W} = <b>${R + W}</b> ${ok ? '&gt;' : '≤'} N = ${N} → ` + (ok ? '<span style="color:var(--good)"><b>every read overlaps the latest write ✅</b></span>' : '<span style="color:var(--bad)"><b>a read can miss the latest write ⚠️</b></span>');
      row.innerHTML = '';
      nodes.forEach((n, i) => row.append(h('div', { class: 'nbox ' + n.mark }, h('div', { class: 'nbox-emoji' }, '🗄️'), h('div', { class: 'nbox-label' }, 'Copy ' + (i + 1)), h('div', { class: 'big-val' }, 'v' + n.v))));
    }
    const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
    function write() {
      version++;
      nodes.forEach((n) => { n.mark = ''; });
      shuffle([...nodes.keys()]).slice(0, W).forEach((i) => { nodes[i].v = version; nodes[i].mark = 'good-glow'; });
      render();
      log.add(`✍️ Wrote v${version} to ${W} of ${N} copies (green). The write is “successful” once ${W} confirm; the rest catch up later.`);
    }
    function read() {
      nodes.forEach((n) => { n.mark = ''; });
      const picks = shuffle([...nodes.keys()]).slice(0, R);
      picks.forEach((i) => { nodes[i].mark = 'hl'; });
      const best = Math.max(...picks.map((i) => nodes[i].v));
      render();
      if (best === version) log.add(`👀 Read from ${R} copies (blue), took the newest version: <b>v${best}</b> ✅`, 'good');
      else log.add(`👀 Read from ${R} copies: newest seen is v${best}, but the latest is v${version} — <b>stale read</b>! (R + W ≤ N)`, 'bad');
    }
    const sN = kit.slider('N copies:', 3, 5, 1, N, (v) => { N = v; W = Math.min(W, N); R = Math.min(R, N); reset(); render(); });
    controls.append(sN,
      kit.slider('W (write to):', 1, 5, 1, W, (v) => { W = Math.min(v, N); render(); }),
      kit.slider('R (read from):', 1, 5, 1, R, (v) => { R = Math.min(v, N); render(); }),
      kit.btn('✍️ Write', write, 'primary'), kit.btn('👀 Read', read));
    reset(); render();
    log.add('Try W=1, R=1 with N=3: write, then read a few times. Then try W=2, R=2.');
  };

  // =====================================================================
  // Geohash / grid: find drivers near a rider by cell prefix
  // =====================================================================
  SD.widgets.geohash = (root) => {
    const { controls, stage, footer } = kit.shell(root);
    const S = 8; // 8×8 grid = 3 levels of 4 quadrants
    const code = (x, y) => { let s = ''; for (let lvl = 2; lvl >= 0; lvl--) s += ((y >> lvl) & 1) * 2 + ((x >> lvl) & 1); return s; };
    let drivers = [], rider = null;
    const grid = h('div', { class: 'geo-grid' });
    const side = h('div', { class: 'small' });
    stage.append(h('div', { class: 'geo-wrap' }, grid, side));
    const log = kit.log();
    footer.append(log);
    function spawn() { drivers = Array.from({ length: 14 }, () => ({ x: Math.floor(Math.random() * S), y: Math.floor(Math.random() * S) })); }
    function render() {
      grid.innerHTML = '';
      const near = new Set();
      if (rider) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const x = rider.x + dx, y = rider.y + dy; if (x >= 0 && y >= 0 && x < S && y < S) near.add(x + ',' + y); }
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const here = drivers.filter((d) => d.x === x && d.y === y).length;
        const isR = rider && rider.x === x && rider.y === y;
        const samePrefix = rider && code(x, y).slice(0, 2) === code(rider.x, rider.y).slice(0, 2);
        grid.append(h('button', { type: 'button', class: 'geo-cell' + (near.has(x + ',' + y) ? ' near' : '') + (samePrefix ? ' pre' : '') + (isR ? ' rider' : ''), title: 'cell ' + code(x, y), onclick: () => pick(x, y) },
          h('small', null, code(x, y)), isR ? '🙋' : here ? '🚕'.repeat(Math.min(here, 2)) : ''));
      }
      if (!rider) { side.innerHTML = '<b>Tap any cell</b> to stand there as a rider.'; return; }
      const found = drivers.filter((d) => near.has(d.x + ',' + d.y)).length;
      side.innerHTML = `Your cell: <b>${code(rider.x, rider.y)}</b><br>Search your cell + 8 neighbours (green): <b>${found} drivers</b> found.<br><br>Cells sharing the prefix <b>${code(rider.x, rider.y).slice(0, 2)}</b> (outlined) are in the same bigger square — a shorter code = a bigger area.`;
    }
    function pick(x, y) {
      rider = { x, y };
      render();
      log.add(`🙋 Rider in cell <b>${code(x, y)}</b>. Instead of measuring the distance to all ${drivers.length} drivers in the city, we only look in 9 nearby cells — a simple index lookup by cell id.`, 'good');
    }
    controls.append(kit.btn('🚕 Shuffle drivers', () => { spawn(); render(); }), h('span', { class: 'small muted' }, 'Each cell has an id. Neighbouring areas share the start of their id.'));
    spawn(); render();
  };
})(window.SD);
