// Python playground (stage 6 — cleaning): switch each cleaning step on and off and watch a messy export
// turn into clean rows. Shows the code, the rows and the total. All 32 combinations checked in real Python.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;
  SD.pyCleanRaw = [
    [' north', '1,200.50', '2026-03-02'],
    ['North', '1200.50', '02/03/2026'],
    ['SOUTH ', '$310', '3 Mar 2026'],
    ['', '', ''],
    ['West', 'N/A', '2026-03-04'],
    ['west', '95', '2026-03-05'],
  ];
  SD.pyCleanOptions = { text: [false, true], numbers: [false, true], dates: [false, true], empty: [false, true], dupes: [false, true] };

  SD.pyCleanCode = (o) => {
    const L = [];
    if (o.dates) L.push('from datetime import datetime', '');
    L.push('rows = [');
    SD.pyCleanRaw.forEach((r) => L.push(`    (${r.map((v) => `"${v}"`).join(', ')}),`));
    L.push(']');
    if (o.text) L.push('', 'def clean_text(s):', '    return " ".join(s.split()).title()     # spaces in, spaces around, CAPITALS');
    if (o.numbers) L.push('', 'def to_number(s):', '    s = s.strip().replace(",", "").replace("$", "")', '    if s in ("", "N/A"):', '        return None                          # empty is NOT zero', '    return float(s)');
    if (o.dates) L.push('', 'def parse_date(s):', '    if not s.strip():', '        return None', '    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d %b %Y"):', '        try:', '            return datetime.strptime(s.strip(), fmt).date()', '        except ValueError:', '            pass', '    raise ValueError(f"unknown date: {s!r}")');
    L.push('', 'clean = []', 'for region, amount, when in rows:');
    if (o.text) L.push('    region = clean_text(region)');
    if (o.numbers) L.push('    amount = to_number(amount)');
    if (o.dates) L.push('    when = parse_date(when)');
    if (o.empty) L.push('    if all(v in ("", None) for v in (region, amount, when)):', '        continue                             # an empty row');
    L.push('    clean.append((region, amount, when))');
    if (o.dupes) L.push('', 'seen, unique = set(), []', 'for row in clean:', '    if row not in seen:                      # the first copy wins', '        seen.add(row)', '        unique.append(row)', 'clean = unique');
    L.push('', 'for region, amount, when in clean:', '    print(f"{region!r:9} {amount!r:11} {when}")', 'print("rows:", len(clean))');
    if (o.numbers) L.push('print(f"total: {sum(a for _, a, _ in clean if a is not None):,.2f}")');
    return L.join('\n');
  };

  // the same steps in JS, for the expected output
  const DATES = { '2026-03-02': '2026-03-02', '02/03/2026': '2026-03-02', '3 Mar 2026': '2026-03-03', '2026-03-04': '2026-03-04', '2026-03-05': '2026-03-05' };
  const titleCase = (s) => s.toLowerCase().replace(/(^|[^a-z])([a-z])/g, (m, a, b) => a + b.toUpperCase());
  SD.pyCleanRows = (o) => {
    let rows = SD.pyCleanRaw.map(([r, a, d]) => [
      o.text ? titleCase(r.split(/\s+/).filter(Boolean).join(' ')) : r,
      o.numbers ? (() => { const t = a.trim().replace(/,/g, '').replace(/\$/g, ''); return t === '' || t === 'N/A' ? null : parseFloat(t); })() : a,
      o.dates ? (d.trim() ? DATES[d.trim()] : null) : d,
    ]);
    if (o.empty) rows = rows.filter((r) => !r.every((v) => v === '' || v === null));
    if (o.dupes) { const seen = new Set(); rows = rows.filter((r) => { const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return true; }); }
    return rows;
  };
  const pyRepr = (v) => (v === null ? 'None' : typeof v === 'number' ? (Number.isInteger(v) ? v.toFixed(1) : String(v)) : `'${v}'`);
  SD.pyCleanExpect = (o) => {
    const rows = SD.pyCleanRows(o);
    const out = rows.map(([r, a, d]) => `${pyRepr(r).padEnd(9)} ${(o.numbers ? pyRepr(a) : pyRepr(a)).padEnd(11)} ${d === null ? 'None' : d}`);
    out.push('rows: ' + rows.length);
    if (o.numbers) out.push('total: ' + rows.reduce((s, r) => s + (r[1] || 0), 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
    return out.join('\n');
  };

  SD.pyCleanNote = (o) => {
    const n = [];
    if (o.dupes && !(o.text && o.numbers && o.dates)) n.push('🔁 Duplicates are only found <b>after</b> cleaning: <code>" north"</code> and <code>"North"</code>, or <code>"2026-03-02"</code> and <code>"02/03/2026"</code>, look different until they are cleaned. Switch on text, numbers and dates too.');
    if (o.dupes && o.text && o.numbers && o.dates) n.push('✅ After cleaning, rows 1 and 2 are the <b>same sale</b>, so the copy is removed and the total is right.');
    if (!o.numbers) n.push('🔢 The amounts are still <b>text</b> (<code>\'1,200.50\'</code>) — you cannot add them up. Switch on numbers.');
    else if (!o.dupes) n.push('⚠️ The total counts the North sale <b>twice</b>. Switch on “remove duplicates”.');
    if (o.numbers) n.push('<code>"N/A"</code> became <code>None</code>, not 0: an empty cell means “we don’t know”, not “zero”.');
    if (!o.empty) n.push('The empty row is still there. Switch on “drop empty rows”.');
    return n.join(' ');
  };

  W.cleanpipe = (root) => {
    const o = { text: true, numbers: true, dates: false, empty: true, dupes: true };
    const raw = h('pre', { class: 'py-rb-fixed' }), box = h('div'), note = h('div', { class: 'w-note' });
    raw.textContent = 'The export:\n' + SD.pyCleanRaw.map((r) => r.map((v) => JSON.stringify(v)).join('  ')).join('\n');
    function draw() {
      note.innerHTML = SD.pyCleanNote(o);
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyCleanCode(o), 'py', SD.pyCleanExpect(o)));
    }
    const t = (label, k) => kit.toggle(label, (v) => { o[k] = v; draw(); }, o[k]);
    root.append(raw,
      h('div', { class: 'py-w-row' }, t('✂️ clean text', 'text'), t('🔢 text → numbers', 'numbers'), t('📅 text → dates', 'dates')),
      h('div', { class: 'py-w-row' }, t('🕳️ drop empty rows', 'empty'), t('🔁 remove duplicates', 'dupes')),
      note, box);
    draw();
  };
})(window.SD);
