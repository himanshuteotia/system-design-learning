// Office tools: message checker (rule-based suggestions + connectors used) and the email & chat template library.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const escH = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const escRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // ---------- connector finder shared by both tools ----------
  let connRe = null, connMap = null;
  const SKIP = new Set(['as', 'like', 'for', 'to', 'and', 'too', 'plus', 'still', 'yet', 'while', 'since', 'until', 'till', 'if', 'once', 'so', 'then', 'before', 'after', 'i mean', 'basically', 'actually', 'anyway', 'e.g.', 'i.e.']);
  const KEEP_SHORT = new Set(['so', 'because', 'however', 'although', 'but', 'also', 'therefore', 'unless', 'once', 'until', 'otherwise', 'despite', 'whereas', 'meanwhile', 'instead', 'actually']);
  const buildConn = () => {
    if (connRe) return;
    connMap = {};
    (en.data.connectors || []).forEach((c) => c.w.toLowerCase().split(' / ').forEach((raw) => {
      const p = raw.replace(/\s*\(.*?\)\s*/g, ' ').trim();
      if (!p || p.includes('…') || (SKIP.has(p) && !KEEP_SHORT.has(p))) return;
      if (!connMap[p]) connMap[p] = c;
    }));
    const keys = Object.keys(connMap).sort((a, b) => b.length - a.length);
    connRe = new RegExp('(^|[^\\w’\'])(' + keys.map(escRe).join('|') + ')(?![\\w’\'])', 'gi');
  };
  en.findConnectorsIn = (text) => {
    buildConn();
    const found = {};
    let m;
    connRe.lastIndex = 0;
    while ((m = connRe.exec(text))) { const k = m[2].toLowerCase(); found[k] = (found[k] || 0) + 1; }
    return Object.entries(found).map(([k, n]) => ({ w: k, n, c: connMap[k] }));
  };
  en.markConnectors = (escapedText) => { buildConn(); return escapedText.replace(connRe, '$1<span class="hl conn">$2</span>'); };

  // ---------- the checker ----------
  en.checkMessage = (text) => {
    const issues = [];
    (en.data.checkRules || []).forEach(([re, cat, msg, better]) => {
      const flags = 'gi' + (re.multiline ? 'm' : '');
      const g = new RegExp(re.source, flags);
      let m;
      while ((m = g.exec(text))) {
        let start = m.index, str = m[0];
        const lead = str.match(/^(\s*[.!?]\s+|\n)/); // drop sentence-boundary prefix from the highlight
        if (lead) { start += lead[0].length; str = str.slice(lead[0].length); }
        if (str.trim()) issues.push({ start, end: start + str.length, str, cat, msg, better });
        if (g.lastIndex === m.index) g.lastIndex++;
      }
    });
    // long sentences
    const sents = text.split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
    sents.forEach((snt) => {
      const n = snt.split(/\s+/).length;
      if (n > 32) issues.push({ start: -1, str: snt.slice(0, 60) + '…', cat: 'clarity', msg: `This sentence has ${n} words — long sentences are hard to read in email.`, better: 'split it into two, or use bullet points' });
    });
    // whole sentences that match a known Hindi→English word-by-word mistake (Say it in English)
    (en.sayitMatch ? en.sayitMatch(text) : []).forEach((m) => issues.push({ start: -1, str: m.said, cat: 'natural', msg: `A natural way to say this: “${m.e}”${m.why ? ' — ' + m.why : ''}`, better: m.e }));
    issues.sort((a, b) => a.start - b.start);
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    return { issues, words, sents: sents.length, avg: sents.length ? Math.round(words / sents.length) : 0, conns: en.findConnectorsIn(text) };
  };

  const SAMPLES = [
    ['📧 Email with problems', 'Dear Sir,\n\nKindly find attached herewith the report. I have a doubt regarding the budget, please revert back at the earliest.\n\nAs per me we should prepone the meeting on next Monday because the client is busy, so we can discuss about the scope. Despite we are behind, the team is working since 3 years on this kind of projects and they will deliver.\n\nThanks in advance!!\nAlex'],
    ['💬 Blunt Slack message', 'Send me the logs. Why the deploy failed?? You need to fix it ASAP. I told you already the config is wrong, however nobody listen.'],
    ['✅ A good message', 'Hi Sara,\n\nJust a quick update on the migration. We finished the database move yesterday, so the new system is now live for the Sales team. However, two reports are still loading slowly, which is why I’ve asked the data team to take a look.\n\nIn the meantime, the old reports are still available. I’ll keep you posted.\n\nBest regards,\nOmar'],
  ];

  SD.pages.check = (app) => {
    const draft = SD.store.get('en-check-draft', '');
    app.append(h('section', { class: 'hero' }, h('h1', null, '🩺 Message ', h('em', null, 'checker')),
      h('p', { class: 'lead' }, 'Paste an email or chat message. It highlights phrases that confuse international colleagues, sound rude or old-fashioned, and common grammar slips — and shows which connectors you used.'),
      h('p', { class: 'small muted' }, 'It checks against a list of known patterns, so it won’t catch everything — and it never sends your text anywhere. It stays in your browser. Want the easy mistakes fixed for you? Use ', h('a', { href: '#/mywork' }, '✍️ My work English'), '.')));
    const ta = h('textarea', { class: 'fix-in', rows: 9, placeholder: 'Paste your email or Slack message here…', spellcheck: 'true' });
    ta.value = draft;
    const out = h('div');
    const run = () => {
      SD.store.set('en-check-draft', ta.value);
      out.innerHTML = '';
      const t = ta.value;
      if (!t.trim()) return;
      const r = en.checkMessage(t);
      // highlighted preview
      let html = '', pos = 0;
      r.issues.filter((x) => x.start >= 0).forEach((x) => {
        if (x.start < pos) return;
        html += en.markConnectors(escH(t.slice(pos, x.start)));
        html += `<mark class="ck ck-${x.cat}" title="${escH(x.msg)}">${escH(x.str)}</mark>`;
        pos = x.end;
      });
      html += en.markConnectors(escH(t.slice(pos)));
      const byCat = {};
      r.issues.forEach((x) => { byCat[x.cat] = (byCat[x.cat] || 0) + 1; });
      const realConns = r.conns.filter((c) => c.w !== 'and');
      const score = Math.max(0, 100 - r.issues.length * 8);
      out.append(
        h('div', { class: 'today-grid' },
          h('div', { class: 'stat-card' }, h('div', { class: 'big', style: { color: score >= 85 ? 'var(--good)' : score >= 60 ? 'var(--warn)' : 'var(--bad)' } }, r.issues.length ? r.issues.length : '✓'), h('div', { class: 'lab' }, r.issues.length ? `suggestion${r.issues.length === 1 ? '' : 's'}` : 'no issues found')),
          h('div', { class: 'stat-card' }, h('div', { class: 'big' }, '🔗 ', realConns.length), h('div', { class: 'lab' }, 'different connectors')),
          h('div', { class: 'stat-card' }, h('div', { class: 'big' }, r.words), h('div', { class: 'lab' }, `words · ${r.sents} sentences · ~${r.avg} per sentence`))),
        h('div', { class: 'chipset', style: { margin: '8px 0' } }, Object.entries(byCat).map(([c, n]) => h('span', { class: 'ck-chip', style: { '--c': en.CHECK_CAT[c][2] } }, en.CHECK_CAT[c][0], ' ', en.CHECK_CAT[c][1], ' · ', n))),
        h('div', { class: 'card', style: { marginTop: '10px' } }, h('div', { class: 'mini-title' }, 'Your message (hover a mark for the reason · blue = connector)'), h('div', { class: 'ck-preview', html })),
        r.issues.length ? h('div', { class: 'section' }, h('div', { class: 'section-title' }, 'Suggestions'), h('div', { class: 'mistake-list' }, r.issues.map((x) => h('div', { class: 'card ck-item', style: { '--c': en.CHECK_CAT[x.cat][2] } },
          h('div', { class: 'w-row' }, h('span', { class: 'ck-chip', style: { '--c': en.CHECK_CAT[x.cat][2] } }, en.CHECK_CAT[x.cat][0], ' ', en.CHECK_CAT[x.cat][1]), h('b', null, '“', x.str.trim(), '”')),
          h('div', { style: { marginTop: '4px' } }, x.msg), en.checkHiLine ? en.checkHiLine(x.msg) : null, x.better ? h('div', { class: 'small', style: { marginTop: '4px', color: 'var(--good)', fontWeight: 600 } }, '✓ Try: ', x.better) : null, en.checkLearnLink ? en.checkLearnLink(x.msg, x.cat) : null)))) : h('div', { class: 'w-note good', style: { marginTop: '10px' } }, '✅ No known problems found. Read it once more aloud — does it sound friendly and clear?'),
        h('div', { class: 'section' }, h('div', { class: 'section-title' }, '🔗 Connectors you used'),
          realConns.length ? h('div', { class: 'chipset' }, realConns.map((c) => h('span', { class: 'fchip', style: { cursor: 'default', borderColor: en.CONN_FN[c.c.fn][2] } }, c.w, c.n > 1 ? ` ×${c.n}` : '', ' · ', h('span', { class: 'small muted' }, en.CONN_FN[c.c.fn][1]))))
            : h('p', { class: 'muted' }, r.sents >= 3 ? 'None found. Can you join some sentences with so / because / however / which is why?' : 'None yet.'),
          r.sents >= 4 && realConns.length < 2 ? h('p', { class: 'small' }, '💡 Your sentences may feel disconnected. Try ', h('a', { href: '#/l/office-connectors' }, 'the connectors lesson'), '.') : null));
    };
    let t0 = null;
    ta.addEventListener('input', () => { clearTimeout(t0); t0 = setTimeout(run, 500); });
    SD.onLeave(() => clearTimeout(t0));
    app.append(h('div', { class: 'card' }, h('div', { class: 'w-row', style: { marginBottom: '8px' } }, h('span', { class: 'small muted' }, 'Try a sample:'),
      SAMPLES.map(([lab, txt]) => h('button', { class: 'fchip', type: 'button', onclick: () => { ta.value = txt; run(); } }, lab))), ta,
    h('div', { class: 'w-row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { run(); if (en.weak) en.weak.log(ta.value); } }, '🩺 Check'), h('button', { class: 'btn', type: 'button', onclick: () => { ta.value = ''; run(); } }, 'Clear'),
      h('a', { class: 'btn', href: '#/templates' }, '✉️ Start from a template'))), out);
    run();
  };

  // ---------- templates ----------
  const renderBody = (body, vals) => body.split(/(\{[^}]+\})/).map((seg) => {
    const m = seg.match(/^\{([^}]+)\}$/);
    if (m) return vals[m[1]] ? `<span class="ph filled">${escH(vals[m[1]])}</span>` : `<span class="ph">${escH(m[1])}</span>`;
    return en.markConnectors(escH(seg));
  }).join('');
  const fillText = (body, vals) => body.replace(/\{([^}]+)\}/g, (all, k) => vals[k] || `[${k}]`);

  SD.pages.templates = (app, id) => {
    const T = en.data.templates || [];
    const t = T.find((x) => x.id === id);
    if (t) {
      const vals = SD.store.get('en-tpl-' + t.id, {});
      const keys = [...new Set([...(t.subject || '').matchAll(/\{([^}]+)\}/g), ...t.body.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]))];
      const prev = h('div', { class: 'email-preview tpl-preview' });
      const subj = h('div', { class: 'tpl-subject' });
      const paint = () => {
        SD.store.set('en-tpl-' + t.id, vals);
        subj.innerHTML = t.subject ? '<b>Subject:</b> ' + renderBody(t.subject, vals) : '';
        prev.innerHTML = renderBody(t.body, vals);
      };
      const full = () => (t.subject ? 'Subject: ' + fillText(t.subject, vals) + '\n\n' : '') + fillText(t.body, vals);
      app.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/templates' }, '← All templates'), h('span', { class: 'cat-chip' }, en.TEMPLATE_CATS[t.cat])),
        h('div', { class: 'lesson-head', style: { margin: '12px 0' } }, h('div', { class: 'lesson-emoji' }, t.e), h('div', null, h('h1', null, t.title), h('p', { class: 'one-line' }, t.when), en.hiTextLine ? en.hiTextLine((en.hiTpl || {})[t.id]) : null)),
        h('div', { class: 'grid grid-2', style: { alignItems: 'start' } },
          h('div', { class: 'card' }, h('div', { class: 'w-title' }, '✏️ Fill in the blanks'), h('div', { class: 'ctrl-grid', style: { gridTemplateColumns: '1fr' } }, keys.map((k) => {
            const inp = h('input', { class: 'text-in', type: 'text', value: vals[k] || '', placeholder: k });
            inp.addEventListener('input', () => { vals[k] = inp.value; paint(); });
            return h('label', null, k, inp);
          }))),
          h('div', null, h('div', { class: 'card' }, subj, prev),
            h('div', { class: 'w-row', style: { marginTop: '10px' } },
              h('button', { class: 'btn primary', type: 'button', onclick: () => { try { navigator.clipboard.writeText(full()); en.toast('📋 Copied'); } catch (e) { /* ignore */ } } }, '📋 Copy'),
              h('button', { class: 'btn', type: 'button', onclick: () => en.say(fillText(t.body, vals).replace(/\[[^\]]+\]/g, 'blank')) }, '🔊 Read aloud'),
              h('button', { class: 'btn', type: 'button', onclick: () => { SD.store.set('en-check-draft', full()); location.hash = '#/check'; } }, '🩺 Check it'),
              h('button', { class: 'btn', type: 'button', onclick: () => { Object.keys(vals).forEach((k) => delete vals[k]); SD.render(); } }, '↺ Reset')),
            h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'Blue words are connectors. Grey boxes are blanks still to fill.'))));
      paint();
      return;
    }
    let q = '';
    const list = h('div');
    const paint = () => {
      list.innerHTML = '';
      Object.entries(en.TEMPLATE_CATS).forEach(([k, name]) => {
        const items = T.filter((x) => x.cat === k && (!q || (x.title + ' ' + x.when + ' ' + x.body).toLowerCase().includes(q)));
        if (!items.length) return;
        list.append(en.section(name, null, h('div', { class: 'game-grid' }, items.map((x) => h('a', { class: 'game-card', href: '#/templates/' + x.id }, h('div', { class: 'g-e', style: { fontSize: '1.8rem' } }, x.e), h('h3', null, x.title), h('p', null, x.when))))));
      });
    };
    const search = h('input', { class: 'search', type: 'search', placeholder: '🔍 Find a template: leave, delay, follow up…' });
    search.addEventListener('input', () => { q = search.value.toLowerCase().trim(); paint(); });
    app.append(h('section', { class: 'hero' }, h('h1', null, '✉️ Email & message ', h('em', null, 'templates')),
      h('p', { class: 'lead' }, `${T.length} ready-to-use messages for real office situations. Fill in the blanks, copy, send. Every template uses natural connectors (shown in blue) so you learn while you write.`),
      h('div', { class: 'filters' }, search, h('a', { class: 'btn', href: '#/check' }, '🩺 Message checker'))), list);
    paint();
  };
})(window.SD);
