// Python playground (stage 1 — strings): build an f-string format spec piece by piece.
// SD.pyFmt copies Python's format() for the options offered here; it is checked against real Python
// for every combination (values are chosen so that no rounding ties happen).
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;
  const VALUES = [
    { k: 'big', x: 1234567.891, int: false, src: '1234567.891', label: '1234567.891' },
    { k: 'neg', x: -42.37, int: false, src: '-42.37', label: '-42.37' },
    { k: 'rate', x: 0.0756, int: false, src: '0.0756', label: '0.0756 (a rate)' },
    { k: 'int', x: 1500, int: true, src: '1500', label: '1500 (int)' },
  ];
  SD.pyFmtValues = VALUES;

  SD.pyFmtSpec = (o) => {
    const fill = o.align && o.fill !== ' ' ? o.fill : '';
    const prec = o.type === 'f' || o.type === '%' ? '.' + o.prec : '';
    return `${o.align ? fill + o.align : ''}${o.sign}${o.width || ''}${o.group}${prec}${o.type === 'none' ? '' : o.type}`;
  };
  const group = (digits, sep) => (sep ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, sep) : digits);
  SD.pyFmt = (V, o) => {
    const neg = V.x < 0, a = Math.abs(V.x);
    let body;
    if (o.type === 'f') body = a.toFixed(o.prec);
    else if (o.type === '%') body = Math.abs(V.x * 100).toFixed(o.prec) + '%';
    else body = String(a);                           // 'd' and no type: same digits as str()
    const m = body.match(/^(\d+)(.*)$/);
    body = group(m[1], o.group) + m[2];
    const s = (neg ? '-' : o.sign === '+' ? '+' : o.sign === ' ' ? ' ' : '') + body;
    const pad = Math.max(0, (o.width || 0) - s.length), f = o.align ? o.fill : ' ';
    const align = o.align || '>';                    // numbers align right by default
    if (align === '<') return s + f.repeat(pad);
    if (align === '^') return f.repeat(Math.floor(pad / 2)) + s + f.repeat(pad - Math.floor(pad / 2));
    return f.repeat(pad) + s;
  };
  SD.pyFmtCode = (V, o) => `value = ${V.src}
print(f"[{value:${SD.pyFmtSpec(o)}}]")      # the [ ] show where the padding goes`;
  SD.pyFmtExpect = (V, o) => `[${SD.pyFmt(V, o)}]`;

  const PARTS = [
    ['fill', 'the character used for padding (needs an align)'],
    ['align', '< left · > right · ^ centre'],
    ['sign', '+ always show the sign · space = a space for positives'],
    ['width', 'the minimum total width'],
    ['group', ', or _ between thousands'],
    ['.prec', 'digits after the point (with f or %)'],
    ['type', 'f fixed point · % percent · d whole number'],
  ];
  W.fmtspec = (root) => {
    const o = { v: 'big', align: '>', fill: ' ', sign: '', width: 16, group: ',', prec: 2, type: 'f' };
    const V = () => VALUES.find((x) => x.k === o.v);
    const result = h('div', { class: 'py-fmt-result' }), specBox = h('div', { class: 'py-fmt-spec' }), box = h('div'), note = h('div', { class: 'w-note' });
    const typePills = h('span');
    function drawTypes() {
      typePills.innerHTML = '';
      const opts = [['f', 'f (fixed)'], ['%', '% (percent)'], ['none', 'no type']].concat(V().int ? [['d', 'd (int)']] : []);
      if (!opts.some(([k]) => k === o.type)) o.type = 'f';
      typePills.append(kit.pills(opts, o.type, (v) => { o.type = v; draw(); }));
    }
    function draw() {
      const spec = SD.pyFmtSpec(o);
      result.innerHTML = '';
      result.append(h('span', { class: 'muted small' }, 'result'), h('code', null, '[', h('b', null, SD.pyFmt(V(), o).replace(/ /g, '·')), ']'));
      specBox.innerHTML = '';
      specBox.append(h('span', { class: 'muted small' }, 'format spec  '), h('code', null, `{value:${spec}}`));
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyFmtCode(V(), o), 'py', SD.pyFmtExpect(V(), o)));
      note.innerHTML = (o.fill !== ' ' && !o.align ? '⚠️ A fill character only works together with an align, so it is not used now. ' : '') +
        (o.type === 'none' && o.prec !== 2 ? '' : '') +
        (o.type === '%' ? '<code>%</code> multiplies by 100 and adds the % sign — store rates as 0.0756, show them as 7.56%. '
          : o.type === 'none' ? 'With no type, the number is shown exactly like <code>str()</code>, and precision is not used. '
            : o.type === 'd' ? '<code>d</code> = a whole number. It only works for ints; a float gives <code>ValueError</code>. ' : '') +
        'The order is always: <b>fill align sign width group .precision type</b> — skip the parts you do not need. Spaces are shown as <b>·</b>.';
    }
    const row = (label, el) => h('div', { class: 'py-w-row' }, h('span', { class: 'muted small', style: { minWidth: '58px' } }, label), el);
    root.append(
      row('value', kit.pills(VALUES.map((v) => [v.k, v.label]), o.v, (v) => { o.v = v; drawTypes(); draw(); })),
      row('align', kit.pills([['', 'default'], ['<', '< left'], ['>', '> right'], ['^', '^ centre']], o.align, (v) => { o.align = v; draw(); })),
      row('fill', kit.pills([[' ', 'space'], ['*', '*'], ['.', '.']], o.fill, (v) => { o.fill = v; draw(); })),
      row('sign', kit.pills([['', 'default (-)'], ['+', '+'], [' ', 'space']], o.sign, (v) => { o.sign = v; draw(); })),
      row('group', kit.pills([['', 'none'], [',', ','], ['_', '_']], o.group, (v) => { o.group = v; draw(); })),
      row('type', typePills),
      h('div', { class: 'py-w-row' },
        kit.slider('width', 0, 20, 1, o.width, (v) => { o.width = v; draw(); }),
        kit.slider('precision', 0, 4, 1, o.prec, (v) => { o.prec = v; draw(); })),
      specBox, result,
      h('details', { class: 'nd-hint' }, h('summary', null, '🧩 What each part means'), h('ul', { class: 'plain-list' }, PARTS.map(([k, d]) => h('li', null, h('code', null, k), ' — ', d)))),
      box, note);
    drawTypes(); draw();
  };
})(window.SD);
