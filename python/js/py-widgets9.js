// Python playgrounds (stage 6 — text & time): a regex tester, date arithmetic, and a time-zone meeting planner.
// Expected outputs are computed here in JS and checked against real Python (Pyodide) in the browser.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

  // ------------------------------------------------------------------
  // 1. Regex lab
  // ------------------------------------------------------------------
  const TEXT = 'Order ORD-10293 from asha.rao@example.com on 2026-03-04: 3 x pen at $1.50, total $4.50.\nCall +44 20 7946 0958 or email ben@shop.co.uk before 2026-03-10. Ref ORD-55 is too short.';
  const RX = [
    ['order id', String.raw`ORD-\d{5}`, '', '<code>\\d</code> = one digit, <code>{5}</code> = exactly five times. ORD-55 has only two digits, so it does not match.'],
    ['dates', String.raw`\d{4}-\d{2}-\d{2}`, '', 'Four digits, dash, two, dash, two. A pattern checks the <b>shape</b>, not whether the date is real (2026-99-99 would match).'],
    ['prices', String.raw`\$\d+\.\d{2}`, '', '<code>$</code> and <code>.</code> are special in regex, so they are escaped: <code>\\$</code>, <code>\\.</code>. <code>\\d+</code> = one or more digits.'],
    ['emails', String.raw`[\w.+-]+@[\w-]+(?:\.[\w-]+)+`, '', '<code>[...]</code> = one character from the set; <code>\\w</code> = letter, digit or _. <code>(?:...)+</code> repeats “.part” one or more times (co.uk has two).'],
    ['named groups', String.raw`(?P<year>\d{4})-(?P<month>\d{2})-(?P<day>\d{2})`, '', '<code>(?P&lt;name&gt;...)</code> captures a part and gives it a name. <code>m["year"]</code> or <code>m.groupdict()</code> reads them.'],
    ['or (anywhere)', 'or', '', 'Without boundaries, “or” is found inside <b>bef<u>or</u>e</b> and <b>sh<u>or</u>t</b> too.'],
    ['or (whole word)', String.raw`\bor\b`, '', '<code>\\b</code> = a word boundary. Now only the real word “or” matches.'],
    ['line starts', String.raw`^\w+`, 'M', '<code>^</code> = start. With <code>re.MULTILINE</code> it means the start of <b>every line</b>, not only of the whole text.'],
    ['phone', String.raw`\+\d{1,3}(?: \d+)+`, '', '<code>\\+</code> is a real plus sign; <code>{1,3}</code> = one to three digits; then “space + digits”, repeated.'],
  ];
  SD.pyRxPresets = RX;
  SD.pyRxText = TEXT;
  const kind = (pat) => (/\(\?P</.test(pat) ? 'named' : /\((?!\?)/.test(pat) ? 'groups' : 'plain');
  SD.pyRxCode = (pat, flags) => {
    const k = kind(pat);
    const show = k === 'named' ? 'm.start(), repr(m.group()), m.groupdict()' : k === 'groups' ? 'm.start(), repr(m.group()), m.groups()' : 'm.start(), repr(m.group())';
    return `import re

text = """${TEXT}"""

pattern = r"${pat}"
matches = list(re.finditer(pattern, text${flags === 'M' ? ', re.MULTILINE' : ''}))
print(len(matches), "match(es)")
for m in matches:
    print(${show})`;
  };
  const jsRx = (pat, flags) => new RegExp(pat.replace(/\(\?P</g, '(?<'), 'g' + (flags === 'M' ? 'm' : ''));
  const pyRepr = (s) => (s == null ? 'None' : "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'");
  SD.pyRxExpect = (pat, flags) => {
    const k = kind(pat), ms = [...TEXT.matchAll(jsRx(pat, flags))];
    const line = (m) => {
      const base = `${m.index} ${pyRepr(m[0])}`;
      if (k === 'named') return base + ' {' + Object.entries(m.groups).map(([n, v]) => `'${n}': ${pyRepr(v)}`).join(', ') + '}';
      if (k === 'groups') { const g = m.slice(1).map(pyRepr); return base + ' (' + g.join(', ') + (g.length === 1 ? ',' : '') + ')'; }
      return base;
    };
    return [`${ms.length} match(es)`, ...ms.map(line)].join('\n');
  };
  W.regexlab = (root) => {
    let k = 0, custom = false;
    const input = h('input', { type: 'text', class: 'iq-search py-mono' });
    const multi = kit.toggle('re.MULTILINE', () => draw(true), false);
    const view = h('pre', { class: 'py-file py-rx-text' }), info = h('div', { class: 'py-w-row' }), box = h('div'), note = h('div', { class: 'w-note' });
    const chips = h('div', { class: 'py-chips' }, RX.map(([label], j) => h('button', { type: 'button', class: 'py-chip', onclick: () => { k = j; custom = false; input.value = RX[j][1]; setMulti(RX[j][2] === 'M'); draw(); } }, label)));
    const flagsNow = () => (multi.querySelector('input') && multi.querySelector('input').checked ? 'M' : '');
    function setMulti(on) { const cb = multi.querySelector('input'); if (cb) cb.checked = on; }
    function draw(fromUser) {
      if (fromUser) custom = input.value !== RX[k][1] || flagsNow() !== RX[k][2];
      [...chips.children].forEach((c, j) => c.classList.toggle('on', !custom && j === k));
      const pat = input.value, flags = flagsNow();
      let ms = [], bad = null;
      try { ms = pat ? [...TEXT.matchAll(jsRx(pat, flags))].filter((m) => m[0] !== '') : []; } catch (e) { bad = e.message; }
      let html = '', at = 0;
      ms.forEach((m) => { html += esc(TEXT.slice(at, m.index)) + '<mark>' + esc(m[0]) + '</mark>'; at = m.index + m[0].length; });
      view.innerHTML = html + esc(TEXT.slice(at));
      info.innerHTML = '';
      info.append(h('span', { class: 'py-http ' + (bad ? 'bad' : ms.length ? 'good' : 'warn') }, bad ? '⚠️ pattern error' : `${ms.length} match${ms.length === 1 ? '' : 'es'}`));
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyRxCode(pat || 'x', flags), 'py', custom || bad ? null : SD.pyRxExpect(pat, flags)));
      note.innerHTML = custom ? 'Your own pattern: the yellow marks are a quick preview — press <b>▶ Run</b> for Python’s exact answer.' + (bad ? ' (The preview cannot read this pattern: ' + esc(bad) + ')' : '') : RX[k][3];
    }
    input.value = RX[0][1];
    input.addEventListener('input', () => draw(true));
    root.append(chips, h('div', { class: 'py-w-row py-rx-row' }, h('span', { class: 'py-mono' }, 'r"'), input, h('span', { class: 'py-mono' }, '"'), multi), info, view, box, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 2. Date arithmetic with timedelta
  // ------------------------------------------------------------------
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const FMTS = [
    ['%A %d %B %Y, %H:%M', 'long'],
    ['%d %b %Y', 'short'],
    ['%d/%m/%Y', 'UK'],
    ['%m/%d/%Y', 'US'],
    ['%Y-%m-%dT%H:%M', 'ISO-like'],
  ];
  const p2 = (n) => String(n).padStart(2, '0');
  SD.pyStrftime = (d, f) => f.replace(/%([AaBbdmYHM])/g, (_, c) => ({
    A: DAYS[d.getUTCDay()], a: DAYS[d.getUTCDay()].slice(0, 3), B: MONTHS[d.getUTCMonth()], b: MONTHS[d.getUTCMonth()].slice(0, 3),
    d: p2(d.getUTCDate()), m: p2(d.getUTCMonth() + 1), Y: d.getUTCFullYear(), H: p2(d.getUTCHours()), M: p2(d.getUTCMinutes()),
  })[c]);
  const isoWeek = (d) => {
    const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return Math.ceil(((t - y0) / 864e5 + 1) / 7);
  };
  SD.pyDtCode = (days, hours, fmt) => `from datetime import datetime, timedelta

start = datetime(2026, 3, 28, 9, 30)               # Saturday 28 March 2026, 09:30
end = start + timedelta(days=${days}, hours=${hours})

print(end)
print(end.strftime("${fmt}"))
print("weekday:", end.strftime("%A"), "| ISO week:", end.isocalendar().week)
print("difference:", end - start)`;
  SD.pyDtExpect = (days, hours, fmt) => {
    const total = days * 24 + hours;
    const end = new Date(Date.UTC(2026, 2, 28, 9, 30) + total * 3600e3);
    const dd = Math.floor(total / 24), rh = total - dd * 24;
    const diff = (dd ? `${dd} day${Math.abs(dd) === 1 ? '' : 's'}, ` : '') + `${rh}:00:00`;
    return [`${end.getUTCFullYear()}-${p2(end.getUTCMonth() + 1)}-${p2(end.getUTCDate())} ${p2(end.getUTCHours())}:${p2(end.getUTCMinutes())}:00`,
      SD.pyStrftime(end, fmt), `weekday: ${DAYS[end.getUTCDay()]} | ISO week: ${isoWeek(end)}`, `difference: ${diff}`].join('\n');
  };
  W.dtcalc = (root) => {
    const o = { days: 5, hours: 0, fmt: FMTS[0][0] };
    const box = h('div'), big = h('div', { class: 'py-dt-big' }), note = h('div', { class: 'w-note' });
    function draw() {
      const lines = SD.pyDtExpect(o.days, o.hours, o.fmt).split('\n');
      big.innerHTML = `<small>start</small><b>Sat 28 Mar 2026, 09:30</b><span>${o.days < 0 || (o.days === 0 && o.hours === 0) ? '' : '+'}${o.days} days ${o.hours} h →</span><b>${esc(lines[1])}</b>`;
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyDtCode(o.days, o.hours, o.fmt), 'py', SD.pyDtExpect(o.days, o.hours, o.fmt)));
      note.innerHTML = 'A <code>timedelta</code> handles month ends and leap years for you — never add days by hand. ' +
        (o.days < 0 ? 'Negative days go back in time. Notice how a negative difference prints: <code>-N days, H:00:00</code>.' : o.hours >= 24 ? '48 hours and 2 days are the same timedelta: Python normalises it.' : 'Try the <b>US</b> and <b>UK</b> formats: the same date, two different strings. In files and APIs use ISO (YYYY-MM-DD).');
    }
    root.append(h('div', { class: 'py-w-row' },
      kit.slider('days', -30, 60, 1, o.days, (v) => { o.days = v; draw(); }),
      kit.slider('hours', 0, 47, 1, o.hours, (v) => { o.hours = v; draw(); })),
    h('div', { class: 'py-w-row' }, kit.pills(FMTS.map(([f, l]) => [f, l]), o.fmt, (v) => { o.fmt = v; draw(); })), big, box, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 3. Meeting planner across time zones (zoneinfo)
  // ------------------------------------------------------------------
  const CITIES = [['New York', 'America/New_York'], ['London', 'Europe/London'], ['Dubai', 'Asia/Dubai'], ['Pune', 'Asia/Kolkata'], ['Sydney', 'Australia/Sydney']];
  const DATES = [[6, 'Fri 6 Mar'], [13, 'Fri 13 Mar'], [30, 'Mon 30 Mar']];
  const offsetMin = (utcMs, tz) => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(utcMs)).map((p) => [p.type, p.value]));
    return Math.round((Date.UTC(+parts.year, parts.month - 1, +parts.day, +parts.hour, +parts.minute) - utcMs) / 60000);
  };
  SD.pyTzPlan = (day, hour) => {
    const wall = Date.UTC(2026, 2, day, hour, 0);
    let utc = wall - offsetMin(wall, 'Europe/London') * 60000;
    utc = wall - offsetMin(utc, 'Europe/London') * 60000;
    return CITIES.map(([city, tz]) => {
      const off = offsetMin(utc, tz), local = new Date(utc + off * 60000);
      const sign = off < 0 ? '-' : '+', a = Math.abs(off);
      return { city, h: local.getUTCHours(), line: `${city.padEnd(9)} ${SD.pyStrftime(local, '%a %d %b %H:%M')} (UTC${sign}${p2(Math.floor(a / 60))}${p2(a % 60)})` };
    });
  };
  SD.pyTzCode = (day, hour) => `from datetime import datetime
from zoneinfo import ZoneInfo

meeting = datetime(2026, 3, ${day}, ${hour}, 0, tzinfo=ZoneInfo("Europe/London"))

for city, tz in [("New York", "America/New_York"), ("London", "Europe/London"),
                 ("Dubai", "Asia/Dubai"), ("Pune", "Asia/Kolkata"), ("Sydney", "Australia/Sydney")]:
    local = meeting.astimezone(ZoneInfo(tz))
    print(f"{city:9} {local:%a %d %b %H:%M} (UTC{local:%z})")`;
  SD.pyTzExpect = (day, hour) => SD.pyTzPlan(day, hour).map((r) => r.line).join('\n');
  W.tzplan = (root) => {
    const o = { day: 13, hour: 14 };
    const grid = h('div', { class: 'py-tz' }), box = h('div'), note = h('div', { class: 'w-note' });
    function draw() {
      const rows = SD.pyTzPlan(o.day, o.hour);
      grid.innerHTML = '';
      rows.forEach((r) => {
        const work = r.h >= 9 && r.h < 18;
        grid.append(h('div', { class: 'py-tz-row ' + (work ? 'good' : 'bad') }, h('b', null, r.city), h('span', null, r.line.slice(10)), h('small', null, work ? 'working hours' : r.h < 7 || r.h >= 22 ? '😴 night' : 'outside office hours')));
      });
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyTzCode(o.day, o.hour), 'py', SD.pyTzExpect(o.day, o.hour)));
      const ny = rows[0], ld = rows[1];
      const gap = (ld.h - ny.h + 24) % 24;
      note.innerHTML = `London is <b>${gap} hours</b> ahead of New York on this date. ` + (o.day === 13 ? 'The USA moved its clocks forward on 8 March, the UK only moves on 29 March — for three weeks the gap is 4 hours, not 5. Calendars that hard-code “+5” get meetings wrong.' : o.day === 30 ? 'Both are on summer time now. Sydney went the other way (its autumn), so it moved closer.' : 'Before any clock change in March. Compare with 13 March.');
    }
    root.append(h('div', { class: 'py-w-row' }, kit.pills(DATES.map(([d, l]) => [String(d), l]), String(o.day), (v) => { o.day = +v; draw(); }),
      kit.slider('London time', 6, 21, 1, o.hour, (v) => { o.hour = v; draw(); }, (v) => p2(v) + ':00')), grid, box, note);
    draw();
  };
})(window.SD);
