// Office English widgets: connector lab (join two sentences many ways), connector map (reference by job),
// and a status-update builder (stand-up / Slack / email).
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const W = en.W;
  const card = en.card, seg = en.seg;
  const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // Find the connector's dataset entry from a short name like "however" or "despite".
  en.findConnector = (name) => {
    const n = name.toLowerCase().replace(/\s*…\s*/g, ' … ').trim();
    return (en.data.connectors || []).find((c) => c.w.toLowerCase().split(' / ').some((x) => x === n || x.replace(/ \(.*\)$/, '') === n))
      || (en.data.connectors || []).find((c) => c.w.toLowerCase().includes(n.split(' … ')[0]));
  };
  // Wrap each part of the connector in a highlight.
  en.hlConnector = (sentence, name) => {
    let out = sentence.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    name.split(/\s*…\s*/).filter(Boolean).forEach((part) => {
      const re = new RegExp('(^|[^\\w’])(' + esc(part) + ')(?![\\w’])', 'i');
      out = out.replace(re, '$1<span class="hl conn">$2</span>');
    });
    return out;
  };

  W['connector-lab'] = (root, o) => {
    const c = card(root);
    const rels = o.rel ? [].concat(o.rel) : null;
    const pairs = (en.data.connPairs || []).filter((p) => !rels || rels.includes(p.rel));
    if (!pairs.length) { c.append(h('p', { class: 'muted' }, 'No sentence pairs loaded.')); return; }
    let pi = 0, ci = -1;
    const top = h('div'), chips = h('div', { class: 'chipset', style: { margin: '10px 0' } }), out = h('div');
    const paint = () => {
      const p = pairs[pi];
      const fn = en.CONN_FN[p.rel === 'result' ? 'cause' : p.rel] || en.CONN_FN.add;
      top.innerHTML = '';
      top.append(h('div', { class: 'conn-pair' },
        h('div', { class: 'conn-sent' }, h('span', { class: 'cat-tag' }, 'Sentence A'), en.line(p.a)),
        h('div', { class: 'conn-plus', style: { color: fn[2] } }, '+'),
        h('div', { class: 'conn-sent' }, h('span', { class: 'cat-tag' }, 'Sentence B'), en.line(p.b))),
      h('div', { class: 'small muted', style: { marginTop: '6px' } }, fn[0], ' Relationship: ', h('b', null, p.rel === 'result' ? 'cause → result' : fn[1].toLowerCase()), ' — pick a connector to join them:'));
      chips.innerHTML = '';
      p.combos.forEach(([name], k) => chips.append(h('button', { class: 'fchip' + (k === ci ? ' on' : ''), type: 'button', onclick: () => { ci = k; paint(); en.say(p.combos[k][1]); } }, name)));
      out.innerHTML = '';
      if (ci < 0) { out.append(h('div', { class: 'w-note' }, '👆 Tap a connector. Compare how the punctuation and word order change.')); return; }
      const [name, sent, reg, note] = p.combos[ci];
      const info = en.findConnector(name);
      const sayBox = h('div');
      out.append(...[h('div', { class: 'conn-out' }, en.spk(sent, { slow: true }), h('span', { html: en.hlConnector(sent, name) }), en.regChip(reg)),
        note ? h('div', { class: 'small', style: { marginTop: '6px' } }, '💡 ', note) : null,
        info ? h('div', { class: 'w-note', style: { marginTop: '8px' } }, h('b', null, info.w), ' — ', info.g, info.note ? h('div', { class: 'small', style: { color: 'var(--bad)', marginTop: '4px' } }, info.note) : null) : null,
        h('div', { class: 'w-row', style: { marginTop: '8px' } }, h('button', { class: 'btn', type: 'button', onclick: (e) => { e.currentTarget.remove(); sayBox.append(en.speakCheck(sent, (pct) => { en.mark('speak'); if (pct >= 70) en.xp.add(2); })); } }, '🎙️ Say it')), sayBox].filter((n) => n != null));
    };
    const sel = h('select', null, pairs.map((p, k) => h('option', { value: k }, `${p.a.replace(/\.$/, '')} + ${p.b.replace(/\.$/, '')}`)));
    sel.addEventListener('change', () => { pi = +sel.value; ci = -1; paint(); });
    c.append(h('div', { class: 'w-title' }, '🧪 Connector lab: one idea, many ways to join it'),
      h('div', { class: 'w-row' }, sel, h('button', { class: 'btn', type: 'button', onclick: () => { pi = (pi + 1) % pairs.length; sel.value = pi; ci = -1; paint(); } }, 'Next pair →')),
      h('div', { style: { marginTop: '12px' } }, top), chips, out);
    paint();
  };

  W['connector-map'] = (root, o) => {
    const c = card(root);
    const fns = o.fn ? [].concat(o.fn) : Object.keys(en.CONN_FN);
    const all = (en.data.connectors || []).filter((x) => fns.includes(x.fn));
    const det = h('div', { class: 'w-note' }, 'Tap any connector to see how to use it.');
    let q = '';
    const grid = h('div', { class: 'linker-grid' });
    const show = (x) => {
      det.className = 'w-note';
      det.innerHTML = '';
      det.append(...[h('div', { class: 'w-row' }, h('b', { style: { fontSize: '1.15rem' } }, x.w), en.regChip(x.reg), h('span', { class: 'small muted' }, en.CONN_FN[x.fn][1])),
        h('div', { style: { margin: '6px 0' } }, '📏 ', x.g), en.connHiLine ? en.connHiLine(x) : null, en.line(x.ex), x.note ? h('div', { class: 'small', style: { color: 'var(--bad)' } }, x.note) : null].filter((n) => n != null));
      en.say(x.ex);
      det.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    const paint = () => {
      grid.innerHTML = '';
      fns.forEach((f) => {
        const list = all.filter((x) => x.fn === f && (!q || (x.w + ' ' + x.ex + ' ' + x.g).toLowerCase().includes(q)));
        if (!list.length) return;
        const [e, name, col, why] = en.CONN_FN[f];
        grid.append(h('div', { class: 'linker-group', style: { '--c': col } }, h('h4', null, e, ' ', name), h('div', { class: 'small muted', style: { marginBottom: '6px' } }, why),
          h('div', { class: 'chipset' }, list.map((x) => h('button', { class: 'fchip', type: 'button', onclick: () => show(x) }, x.w, x.reg === 'f' ? ' 🎩' : x.reg === 'i' ? ' 😎' : '')))));
      });
    };
    const search = all.length > 20 ? h('input', { class: 'search', type: 'search', placeholder: '🔍 Find a connector…' }) : null;
    if (search) search.addEventListener('input', () => { q = search.value.toLowerCase().trim(); paint(); });
    c.append(...[h('div', { class: 'w-title' }, '🗺️ Connectors by job'), search ? h('div', { class: 'filters' }, search, h('span', { class: 'small muted' }, '🎩 formal · 😎 informal · no mark = neutral (safe everywhere)')) : null, grid, h('div', { style: { marginTop: '12px' } }, det)].filter((n) => n != null));
    paint();
  };

  W['update-builder'] = (root) => {
    const c = card(root);
    const st = { done1: 'fixed the login bug', done2: 'reviewed Raj’s pull request', today: 'work on the payment page', blocker: 'access to the staging server', ask: 'could someone from DevOps give me access?', add: 'also', but: 'However', style: 'standup' };
    const inp = (k, ph) => { const el = h('input', { class: 'text-in', type: 'text', value: st[k], placeholder: ph }); el.addEventListener('input', () => { st[k] = el.value; paint(); }); return el; };
    const out = h('div', { class: 'email-preview', style: { fontFamily: 'inherit', whiteSpace: 'pre-wrap' } });
    const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const text = () => {
      const d1 = st.done1.trim(), d2 = st.done2.trim(), td = st.today.trim(), bl = st.blocker.trim(), ask = st.ask.trim().replace(/\?$/, '');
      const doneTxt = d2 ? (st.add === 'and' ? `${d1} and ${d2}.` : st.add === 'also' ? `${d1}. I also ${d2}.` : `${d1}. In addition, I ${d2}.`) : `${d1}.`;
      const butTxt = { However: 'However, I’m', 'That said': 'That said, I’m', 'The only thing is': 'The only thing is, I’m' }[st.but];
      if (st.style === 'slack') return `✅ Done: ${d1}${d2 ? ', ' + d2 : ''}\n🔨 Today: ${td}${bl ? `\n🚧 Blocker: ${bl} — ${ask}?` : '\n🚧 No blockers'}`;
      if (st.style === 'email') return `Hi Sara,\n\nHere’s a quick update on my work.\n\nYesterday, I ${doneTxt} Today, I’m going to ${td}.\n\n${bl ? `${butTxt} currently blocked on ${bl}. ${cap(ask)}? Otherwise, the work may be delayed.\n\n` : 'There are no blockers at the moment.\n\n'}I’ll keep you posted.\n\nBest regards,\n[Your name]`;
      return `Yesterday, I ${doneTxt} Today, I’m going to ${td}.${bl ? ` ${butTxt} blocked on ${bl}, so ${ask}?` : ' No blockers on my side.'}`;
    };
    const conns = ['and', 'also', 'In addition', 'However', 'That said', 'The only thing is', 'Otherwise', 'so', 'Yesterday', 'Today'];
    const paint = () => {
      const t = text();
      let html = t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
      conns.forEach((w) => { html = html.replace(new RegExp('(^|[\\s\\n])(' + w + ')(?=[\\s,.])', 'g'), '$1<span class="hl conn">$2</span>'); });
      out.innerHTML = html;
    };
    c.append(h('div', { class: 'w-title' }, '📣 Build your status update'),
      h('div', { class: 'ctrl-grid' },
        h('label', null, '✅ Done (past tense)', inp('done1', 'fixed the bug')), h('label', null, '✅ Also done', inp('done2', 'optional')),
        h('label', null, '🔨 Today I’m going to…', inp('today', 'work on…')), h('label', null, '🚧 Blocked on…', inp('blocker', 'optional')),
        h('label', null, '🙋 What you need', inp('ask', 'could someone…?'))),
      h('div', { class: 'w-row', style: { marginBottom: '8px' } }, h('span', { class: 'small muted' }, 'Adding:'), seg([['and', 'and'], ['also', 'also'], ['In addition', 'In addition']], st.add, (v) => { st.add = v; paint(); }),
        h('span', { class: 'small muted' }, 'Contrast:'), seg([['However', 'However'], ['That said', 'That said'], ['The only thing is', 'The only thing is']], st.but, (v) => { st.but = v; paint(); })),
      h('div', { class: 'w-row', style: { marginBottom: '10px' } }, seg([['standup', '🗣️ Say it in stand-up'], ['slack', '💬 Slack message'], ['email', '📧 Email to manager']], st.style, (v) => { st.style = v; paint(); })),
      out, h('div', { class: 'w-row', style: { marginTop: '10px' } },
        h('button', { class: 'btn primary', type: 'button', onclick: () => en.say(text().replace(/[✅🔨🚧]/g, '')) }, '🔊 Listen'),
        h('button', { class: 'btn', type: 'button', onclick: () => { try { navigator.clipboard.writeText(text()); en.toast('📋 Copied'); } catch (e) { /* ignore */ } } }, '📋 Copy')),
      h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'Highlighted words are the connectors and time markers that hold the update together. Change them and listen to the difference.'));
    paint();
  };
})(window.SD);
