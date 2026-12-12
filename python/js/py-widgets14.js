// Python playground (stage 5 — packaging): which versions does a version specifier allow?
// SD.pySpecMatch copies packaging.specifiers for the simple release versions used here; checked against
// the real `packaging` library for every preset × version.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;
  const VERSIONS = ['1.9', '2.0', '2.0.5', '2.1', '2.1.3', '2.1.9', '2.2.0', '2.5', '3.0', '3.0.1'];
  const PRESETS = [
    ['==2.1.0', 'exactly one version. <code>2.1</code> and <code>2.1.0</code> are the <b>same</b> version.'],
    ['>=2.1', 'this version or newer — even 3.0, which may break your code.'],
    ['>=2,<3', 'the usual safe range for a library you depend on: any 2.x, never 3.'],
    ['~=2.1', '“compatible release”: <code>&gt;=2.1</code> and <code>==2.*</code>. Bug fixes and new 2.x features, but not 3.0.'],
    ['~=2.1.3', 'with three numbers: <code>&gt;=2.1.3</code> and <code>==2.1.*</code> — only bug-fix releases of 2.1.'],
    ['==2.*', 'a wildcard: anything that starts with 2.'],
    ['!=2.2.0', 'everything except one version (for example one that had a bad bug).'],
    ['>=2.1,!=2.2.0,<3', 'several rules joined with commas: <b>all</b> of them must be true.'],
  ];
  SD.pySpecVersions = VERSIONS;
  SD.pySpecPresets = PRESETS.map((p) => p[0]);

  const parts = (v) => v.split('.').map(Number);
  const cmp = (a, b) => { const A = parts(a), B = parts(b); for (let i = 0; i < Math.max(A.length, B.length); i++) { const d = (A[i] || 0) - (B[i] || 0); if (d) return d < 0 ? -1 : 1; } return 0; };
  const prefix = (v, p) => { const V = parts(v), P = parts(p); return P.every((x, i) => (V[i] || 0) === x); };
  const one = (v, s) => {
    const m = s.trim().match(/^(~=|==|!=|>=|<=|>|<)\s*(.+)$/);
    const [, op, t] = m;
    if (op === '==' || op === '!=') { const eq = t.endsWith('.*') ? prefix(v, t.slice(0, -2)) : cmp(v, t) === 0; return op === '==' ? eq : !eq; }
    if (op === '~=') { const P = parts(t); return cmp(v, t) >= 0 && prefix(v, P.slice(0, -1).join('.')); }
    const c = cmp(v, t);
    return { '>=': c >= 0, '<=': c <= 0, '>': c > 0, '<': c < 0 }[op];
  };
  SD.pySpecMatch = (v, spec) => spec.split(',').every((s) => one(v, s));
  SD.pySpecCode = (spec) => `from packaging.specifiers import SpecifierSet

spec = SpecifierSet("${spec}")
versions = [${VERSIONS.map((v) => `"${v}"`).join(', ')}]

for v in versions:
    print(f"{v:6} {'✓ allowed' if v in spec else '·'}")

allowed = list(spec.filter(versions))
print("pip would pick:", allowed[-1] if allowed else None)`;
  SD.pySpecExpect = (spec) => {
    const ok = VERSIONS.filter((v) => SD.pySpecMatch(v, spec));
    return [...VERSIONS.map((v) => `${v.padEnd(6)} ${SD.pySpecMatch(v, spec) ? '✓ allowed' : '·'}`), `pip would pick: ${ok.length ? ok[ok.length - 1] : 'None'}`].join('\n');
  };

  W.specplay = (root) => {
    const o = { spec: '>=2,<3' };
    const line = h('div', { class: 'py-spec' }), box = h('div'), note = h('div', { class: 'w-note' });
    function draw() {
      const ok = VERSIONS.filter((v) => SD.pySpecMatch(v, o.spec));
      line.innerHTML = '';
      VERSIONS.forEach((v) => line.append(h('span', { class: 'py-spec-v' + (SD.pySpecMatch(v, o.spec) ? ' ok' : '') + (v === ok[ok.length - 1] ? ' pick' : '') }, v)));
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pySpecCode(o.spec), 'py', SD.pySpecExpect(o.spec)));
      note.innerHTML = `<code>${o.spec.replace(/</g, '&lt;')}</code> — ${PRESETS.find((p) => p[0] === o.spec)[1]} pip installs the <b>newest</b> allowed version (outlined).`;
    }
    root.append(h('div', { class: 'py-w-row' }, kit.pills(PRESETS.map(([s]) => [s, s]), o.spec, (v) => { o.spec = v; draw(); })),
      h('div', { class: 'muted small' }, 'Versions on PyPI (oldest → newest):'), line, box, note);
    draw();
  };
})(window.SD);
