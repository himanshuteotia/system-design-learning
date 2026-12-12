// Illustrations B: comparatives (three of everything), the sentence train (word order and questions),
// and mouth pictures for the hard consonants.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const W = en.W;
  const IL = en.ill;
  const fill = IL.fill;

  // =========================== 1. Comparatives: three of everything ===========================
  const CX = [100, 260, 420];
  const CMP = [
    { k: 'tall', f: ['tall', 'taller', 'the tallest'], rule: '1 syllable → <b>-er / -est</b>', names: ['Ana', 'Ben', 'Chen'],
      s: ['Ben is <b>taller than</b> Ana.', 'Chen is <b>the tallest</b> person in the team.'],
      draw: (i) => IL.person(CX[i], 170, ['var(--il-blue)', 'var(--il-violet)', 'var(--il-green)'][i], [0.95, 1.2, 1.5][i]) },
    { k: 'fast', f: ['fast', 'faster', 'the fastest'], rule: '1 syllable → <b>-er / -est</b>', names: ['Laptop A', 'Laptop B', 'Laptop C'],
      s: ['Laptop B is <b>faster than</b> laptop A.', 'Laptop C is <b>the fastest</b>.'],
      draw: (i) => `${IL.laptop(CX[i], 150, 1.5)}<rect x="${CX[i] - 45}" y="160" width="90" height="9" rx="4.5" fill="var(--il-line)"/><rect x="${CX[i] - 45}" y="160" width="${[30, 60, 90][i]}" height="9" rx="4.5" fill="var(--il-green)"/>${i ? `<path d="M${CX[i] - 70} 105 h${-8 - i * 8} M${CX[i] - 70} 115 h${-14 - i * 10} M${CX[i] - 70} 125 h${-8 - i * 8}" stroke="var(--il-ink)" stroke-width="2" stroke-linecap="round" opacity=".6"/>` : ''}` },
    { k: 'big', f: ['big', 'bigger', 'the biggest'], rule: 'short vowel + 1 consonant → <b>double it</b>: big → bi<b>gg</b>er', names: ['Room 1', 'Room 2', 'Room 3'],
      s: ['Room 2 is <b>bigger than</b> room 1.', 'Room 3 is <b>the biggest</b> meeting room.'],
      draw: (i) => { const sc = [0.6, 0.85, 1.15][i]; return `<g transform="translate(${CX[i]} 170) scale(${sc})"><rect x="-55" y="-90" width="110" height="90" rx="4" fill="var(--il-paper)" stroke="var(--il-ink)" stroke-width="2"/><rect x="-35" y="-40" width="70" height="12" rx="3" fill="var(--il-wood)"/><rect x="-30" y="-28" width="5" height="28" fill="var(--il-wood-2)"/><rect x="25" y="-28" width="5" height="28" fill="var(--il-wood-2)"/><rect x="-30" y="-78" width="60" height="26" rx="2" fill="var(--il-sky)" stroke="var(--il-ink)"/></g>`; } },
    { k: 'busy', f: ['busy', 'busier', 'the busiest'], rule: 'ends in <b>-y</b> → <b>-ier / -iest</b>', names: ['Monday', 'Tuesday', 'Wednesday'],
      s: ['Tuesday is <b>busier than</b> Monday.', 'Wednesday is <b>the busiest</b> day of my week.'],
      draw: (i) => `<g transform="translate(${CX[i] - 45} 60)"><rect width="90" height="110" rx="6" fill="var(--il-paper)" stroke="var(--il-ink)" stroke-width="1.5"/><rect width="90" height="20" rx="6" fill="var(--il-red)"/>${Array.from({ length: [1, 3, 6][i] }, (_, j) => `<rect x="8" y="${26 + j * 14}" width="74" height="10" rx="3" fill="${['var(--il-blue)', 'var(--il-violet)', 'var(--il-green)', 'var(--il-pink)', 'var(--il-amber)', 'var(--il-blue)'][j]}" opacity=".8"/>`).join('')}</g>` },
    { k: 'expensive', f: ['expensive', 'more expensive', 'the most expensive'], rule: '2+ syllables → <b>more / the most</b>', names: ['Plan A', 'Plan B', 'Plan C'],
      s: ['Plan B is <b>more expensive than</b> plan A.', 'Plan C is <b>the most expensive</b> option.'],
      draw: (i) => `<g transform="translate(${CX[i]} 110) rotate(-8)"><path d="M-40 -30 H30 L48 0 L30 30 H-40 Z" fill="var(--il-sign)" stroke="var(--il-ink)" stroke-width="1.5"/><circle cx="-28" cy="0" r="5" fill="var(--il-wall)" stroke="var(--il-ink)"/><text x="6" y="7" text-anchor="middle" class="t-l">${['$20', '$90', '$250'][i]}</text></g><text x="${CX[i]}" y="168" text-anchor="middle" class="t-s mut">per month</text>` },
    { k: 'good', f: ['good', 'better', 'the best'], rule: '<b>irregular</b> — learn by heart', names: ['Draft 1', 'Draft 2', 'Draft 3'],
      s: ['Draft 2 is <b>better than</b> draft 1.', 'Draft 3 is <b>the best</b>. ✗ more better · ✗ more good'],
      draw: (i) => `<g transform="translate(${CX[i] - 35} 62)"><path d="M0 0 H56 L70 14 V100 H0 Z" fill="var(--il-paper)" stroke="var(--il-ink)" stroke-width="1.5"/><path d="M10 24 H58 M10 36 H58 M10 48 H44" stroke="var(--il-line)" stroke-width="3"/></g>${[0, 1, 2, 3, 4].map((j) => `<text x="${CX[i] - 28 + j * 14}" y="148" text-anchor="middle" style="font-size:15px;fill:${j < [2, 4, 5][i] ? 'var(--il-amber)' : 'var(--il-line)'}">★</text>`).join('')}` },
    { k: 'bad', f: ['bad', 'worse', 'the worst'], rule: '<b>irregular</b> — learn by heart', names: ['Build 1', 'Build 2', 'Build 3'],
      s: ['Build 2 is <b>worse than</b> build 1.', 'Build 3 is <b>the worst</b>: nine failed tests! ✗ badder · ✗ more worse'],
      draw: (i) => `<g transform="translate(${CX[i] - 45} 62)"><rect width="90" height="96" rx="8" fill="var(--il-paper)" stroke="var(--il-ink)" stroke-width="1.5"/>${Array.from({ length: 9 }, (_, j) => `<circle cx="${18 + (j % 3) * 27}" cy="${22 + Math.floor(j / 3) * 26}" r="9" fill="${j < [1, 4, 9][i] ? 'var(--il-red)' : 'var(--il-green)'}" opacity=".85"/>`).join('')}</g>` },
    { k: 'as … as', f: ['as fast as', '= same', 'not as fast as'], rule: '<b>as + adjective + as</b> = the same · <b>not as … as</b> = less', names: ['Laptop A', 'Laptop B', 'Laptop C'],
      s: ['Laptop B is <b>as fast as</b> laptop A.', 'Laptop C is <b>not as fast as</b> laptop A. (= slower)'],
      draw: (i) => `${IL.laptop(CX[i], 150, 1.5)}<rect x="${CX[i] - 45}" y="160" width="90" height="9" rx="4.5" fill="var(--il-line)"/><rect x="${CX[i] - 45}" y="160" width="${[70, 70, 30][i]}" height="9" rx="4.5" fill="var(--il-green)"/>` },
  ];
  W['ill-compare'] = (root) => {
    const c = IL.card(root, '📏 Comparatives: one, two, three — see the difference grow');
    const stage = IL.stage('0 0 520 236', '<g class="cmp"></g>', 'Three things compared');
    const g = stage.querySelector('.cmp');
    const out = h('div');
    const show = (k) => {
      const C = CMP.find((x) => x.k === k);
      chips.set(k);
      const cols = ['var(--il-blue)', 'var(--il-violet)', 'var(--il-green)'];
      g.innerHTML = `<rect x="0" y="176" width="520" height="60" fill="var(--il-floor)"/>
        <rect x="150" y="10" width="220" height="24" rx="12" fill="var(--il-paper)" stroke="var(--il-line)"/><text x="260" y="27" text-anchor="middle" class="t-s"></text>
        ${CX.map((x, i) => `${C.draw(i)}<rect x="${x - 72}" y="186" width="144" height="26" rx="13" fill="${cols[i]}"/><text x="${x}" y="204" text-anchor="middle" class="t-m" style="fill:#fff">${C.f[i]}</text><text x="${x}" y="228" text-anchor="middle" class="t-s mut">${C.names[i]}</text>`).join('')}`;
      g.querySelector('text.t-s').innerHTML = C.rule.replace(/<\/?b>/g, '');
      fill(out, IL.say(C.s), h('div', { class: 'ill-note', html: '📐 Rule: ' + C.rule }));
    };
    const chips = IL.chips(CMP.map((x) => [x.k, x.k]), show);
    c.append(stage, chips, out,
      h('div', { class: 'ill-panel', html: '<h4>🚫 Never double it</h4>Use <b>-er</b> <i>or</i> <b>more</b>, never both: ✗ more better · ✗ more faster · ✗ most biggest. And use <b>than</b>, not “then”: faster <b>than</b> before.' }));
    show('tall');
  };

  // =========================== 2. The sentence train ===========================
  const ROLE = {
    Q: ['question', 'var(--il-red)'], A: ['helper', 'var(--il-amber)'], S: ['who', 'var(--il-blue)'], V: ['does', 'var(--il-violet)'],
    O: ['what', 'var(--il-pink)'], M: ['how', '#14b8a6'], P: ['where / to', 'var(--il-green)'], T: ['when', '#64748b'],
  };
  const TRAINS = [
    { st: [['I', 'S'], ['sent', 'V'], ['the report', 'O'], ['to my manager', 'P'], ['yesterday', 'T']],
      yn: [['Did', 'A'], ['you', 'S'], ['send', 'V'], ['the report', 'O'], ['to your manager', 'P'], ['yesterday', 'T']],
      wh: [['When', 'Q'], ['did', 'A'], ['you', 'S'], ['send', 'V'], ['the report', 'O'], ['to your manager', 'P']] },
    { st: [['She', 'S'], ['is fixing', 'V'], ['the login bug', 'O'], ['right now', 'T']],
      yn: [['Is', 'A'], ['she', 'S'], ['fixing', 'V'], ['the login bug', 'O'], ['right now', 'T']],
      wh: [['What', 'Q'], ['is', 'A'], ['she', 'S'], ['fixing', 'V'], ['right now', 'T']] },
    { st: [['The team', 'S'], ['meets', 'V'], ['in room 4', 'P'], ['every Monday', 'T']],
      yn: [['Does', 'A'], ['the team', 'S'], ['meet', 'V'], ['in room 4', 'P'], ['every Monday', 'T']],
      wh: [['Where', 'Q'], ['does', 'A'], ['the team', 'S'], ['meet', 'V'], ['every Monday', 'T']] },
    { st: [['We', 'S'], ['will deploy', 'V'], ['the update', 'O'], ['carefully', 'M'], ['on Friday', 'T']],
      yn: [['Will', 'A'], ['we', 'S'], ['deploy', 'V'], ['the update', 'O'], ['carefully', 'M'], ['on Friday', 'T']],
      wh: [['How', 'Q'], ['will', 'A'], ['we', 'S'], ['deploy', 'V'], ['the update', 'O'], ['on Friday', 'T']] },
    { st: [['They', 'S'], ['have finished', 'V'], ['the tests', 'O'], ['in staging', 'P']],
      yn: [['Have', 'A'], ['they', 'S'], ['finished', 'V'], ['the tests', 'O'], ['in staging', 'P']],
      wh: [['Why', 'Q'], ['have', 'A'], ['they', 'S'], ['finished', 'V'], ['the tests', 'O'], ['in staging', 'P']] },
  ];
  const MODE = { st: '➡️ Statement', yn: '❓ Yes / no question', wh: '🔎 Wh- question' };
  const NOTE = {
    st: 'Statement order: <b>Who → Does → What → Where → When</b>. Place usually comes <b>before</b> time: “in room 4 every Monday”, not “every Monday in room 4”.',
    yn: 'Question: the <b>helper</b> (do / does / did / is / have / will) jumps to the front. The main verb goes back to its base form: <i>sent → Did you send</i>.',
    wh: 'Wh- question: <b>question word + helper + who + verb</b>. ✗ Where the team meets? ✗ When you sent it? → <b>When did you send it?</b>',
  };
  W['ill-train'] = (root) => {
    const c = IL.card(root, '🚂 The sentence train: every word group has its own wagon');
    let ti = 0, mode = 'st';
    const box = h('div', { class: 'ill-stage ill-wide' });
    const out = h('div');
    const paint = () => {
      const cars = TRAINS[ti][mode];
      const ww = cars.map(([t]) => Math.max(66, t.length * 9 + 26));
      const total = 92 + ww.reduce((a, b) => a + b + 14, 0) + 10;
      const vw = Math.max(560, total);
      let x = 96;
      const wag = cars.map(([t, r], i) => {
        const [name, col] = ROLE[r], w = ww[i];
        const g = `<g class="ill-wagon" style="animation-delay:${i * 90}ms"><text x="${x + w / 2}" y="40" text-anchor="middle" class="t-s" style="fill:${col};font-weight:800;letter-spacing:.06em">${name.toUpperCase()}</text>
          <rect x="${x}" y="48" width="${w}" height="44" rx="8" fill="${col}"/><rect x="${x + 4}" y="52" width="${w - 8}" height="36" rx="6" fill="#fff" opacity=".18"/>
          <text x="${x + w / 2}" y="76" text-anchor="middle" class="t-m" style="fill:#fff;font-size:14px">${t}</text>
          <circle cx="${x + 16}" cy="98" r="8" fill="var(--il-ink)"/><circle cx="${x + w - 16}" cy="98" r="8" fill="var(--il-ink)"/><circle cx="${x + 16}" cy="98" r="3" fill="var(--il-line)"/><circle cx="${x + w - 16}" cy="98" r="3" fill="var(--il-line)"/>
          ${i ? `<path d="M${x - 14} 80 H${x}" stroke="var(--il-ink)" stroke-width="3"/>` : ''}</g>`;
        x += w + 14;
        return g;
      }).join('');
      const end = mode === 'st' ? '.' : '?';
      box.innerHTML = `<svg viewBox="0 0 ${vw} 116" class="ill" role="img" aria-label="Sentence train" xmlns="http://www.w3.org/2000/svg">
        <path d="M0 108 H${vw}" stroke="var(--il-ink)" stroke-width="3"/><path d="M0 113 H${vw}" stroke="var(--il-line)" stroke-width="6" stroke-dasharray="4 10"/>
        <g><path d="M10 92 V58 H44 V40 H62 V58 H82 Q90 58 90 66 V92 Z" fill="var(--il-ink)"/><rect x="18" y="64" width="18" height="14" rx="2" fill="var(--il-sky)"/><rect x="46" y="28" width="12" height="12" fill="var(--il-ink)"/>
        <circle cx="54" cy="18" r="6" fill="var(--il-line)" opacity=".8" class="ill-pulse"/><circle cx="24" cy="98" r="9" fill="var(--il-ink)"/><circle cx="66" cy="98" r="9" fill="var(--il-ink)"/><path d="M90 80 H96" stroke="var(--il-ink)" stroke-width="3"/></g>
        ${wag}<text x="${x - 6}" y="80" class="t-l" style="font-size:26px">${end}</text></svg>`;
      const sentence = cars.map(([t]) => t).join(' ').replace(/^./, (m) => m.toUpperCase()) + end;
      fill(out, IL.say(sentence), h('div', { class: 'ill-note', html: NOTE[mode] }));
    };
    const modes = IL.chips(Object.entries(MODE), (k) => { mode = k; modes.set(k); paint(); });
    const next = h('button', { class: 'btn', type: 'button', onclick: () => { ti = (ti + 1) % TRAINS.length; paint(); } }, '🔄 Another sentence');
    c.append(box, h('div', { class: 'ill-row' }, modes, next), out,
      h('div', { class: 'ill-legend' }, Object.values(ROLE).map(([n, col]) => h('span', null, h('i', { style: { background: col } }), n))));
    modes.set('st'); paint();
  };

  // =========================== 3. Mouth pictures for hard consonants ===========================
  // Front view of the mouth, drawn around (110, 80).
  const lips = (rx, ry, extra) => `<ellipse cx="110" cy="80" rx="${rx}" ry="${ry}" fill="var(--il-mouth)" stroke="var(--il-lip)" stroke-width="12" ${extra || ''}/>`;
  const clip = (id, rx, ry) => `<clipPath id="${id}"><ellipse cx="110" cy="80" rx="${rx}" ry="${ry}"/></clipPath>`;
  const teeth = (id, top, bottom, rx, ry) => `<g clip-path="url(#${id})">
    ${top ? `<rect x="${110 - rx}" y="${80 - ry - 2}" width="${rx * 2}" height="${top}" fill="var(--il-teeth)"/>${[-2, -1, 0, 1, 2].map((k) => `<path d="M${110 + k * 11} ${80 - ry} v${top - 2}" stroke="#d7d2c4" stroke-width="1"/>`).join('')}` : ''}
    ${bottom ? `<rect x="${110 - rx}" y="${80 + ry - bottom + 2}" width="${rx * 2}" height="${bottom}" fill="var(--il-teeth)"/>` : ''}</g>`;
  const MOUTH = [
    { k: 'th', ipa: '/θ/ /ð/', words: ['think', 'three', 'thanks', 'this', 'that', 'the'], pair: ['three', 'tree'],
      how: 'Put the <b>tip of your tongue between your teeth</b> and blow air out. /θ/ (think) has no voice; /ð/ (this) buzzes.', no: '✗ “tink”, “tree” for three, “dis” for this.',
      draw: (id) => `${clip(id, 40, 20)}${lips(40, 20)}${teeth(id, 11, 9, 40, 20)}<g clip-path="url(#${id})"><ellipse cx="110" cy="84" rx="26" ry="9" fill="var(--il-tongue)"/></g><ellipse cx="110" cy="87" rx="22" ry="7" fill="var(--il-tongue)"/><path d="M100 86 Q110 89 120 86" stroke="#d76a7b" fill="none"/>` },
    { k: 'v', ipa: '/v/ /f/', words: ['very', 'video', 'review', 'value', 'five', 'office'], pair: ['vest', 'west'],
      how: '<b>Top teeth touch your bottom lip</b>. Push air through: /f/ = air only, /v/ = air + voice (buzz).', no: '✗ saying v like w: “wery”, “wideo”. ✗ saying w like v.',
      draw: (id) => `${clip(id, 34, 10)}<path d="M72 74 Q110 52 148 74" fill="none" stroke="var(--il-lip)" stroke-width="12" stroke-linecap="round"/><rect x="82" y="72" width="56" height="12" rx="3" fill="var(--il-teeth)"/>${[-2, -1, 0, 1, 2].map((k) => `<path d="M${110 + k * 11} 72 v12" stroke="#d7d2c4"/>`).join('')}<path d="M74 86 Q110 80 146 86 Q110 104 74 86 Z" fill="var(--il-lip)"/>` },
    { k: 'w', ipa: '/w/', words: ['work', 'week', 'website', 'what', 'quick', 'software'], pair: ['wine', 'vine'],
      how: '<b>Round your lips</b> like a small “o” — teeth do <b>not</b> touch the lip — then open quickly into the vowel.', no: '✗ “vork”, “veek”. Your teeth must not touch your lip for w.',
      draw: () => `<circle cx="110" cy="80" r="11" fill="var(--il-mouth)" stroke="var(--il-lip)" stroke-width="15"/><path d="M70 60 l12 8 M150 60 l-12 8 M70 100 l12 -8 M150 100 l-12 -8" stroke="var(--il-ink)" stroke-width="2" stroke-linecap="round" opacity=".6"/>` },
    { k: 'r', ipa: '/r/', words: ['right', 'report', 'ready', 'red', 'very', 'problem'], pair: ['right', 'light'],
      how: 'Lips a little <b>round</b>. Pull your tongue <b>back</b> — the tip does <b>not</b> touch anything.', no: '✗ rolling the r strongly (rrr). ✗ r and l the same.',
      draw: (id) => `${clip(id, 22, 16)}${lips(22, 16)}${teeth(id, 7, 0, 22, 16)}<g clip-path="url(#${id})"><ellipse cx="110" cy="99" rx="18" ry="9" fill="#c4566a"/></g>` },
    { k: 'l', ipa: '/l/', words: ['late', 'list', 'deliver', 'deal', 'call', 'help'], pair: ['light', 'right'],
      how: 'Open your mouth. The <b>tongue tip touches the ridge behind your top teeth</b>. Air goes round the sides.', no: '✗ r and l the same. At the end of a word (call, deal) the l is “dark” — keep the tongue up.',
      draw: (id) => `${clip(id, 34, 26)}${lips(34, 26)}${teeth(id, 10, 8, 34, 26)}<g clip-path="url(#${id})"><path d="M80 110 Q84 70 106 64 Q112 62 114 64 Q136 70 140 110 Z" fill="var(--il-tongue)"/><path d="M110 70 V96" stroke="#d76a7b"/></g>` },
    { k: 'p / b', ipa: '/p/ /b/', words: ['project', 'plan', 'happy', 'budget', 'business', 'job'], pair: ['pan', 'fan'],
      how: '<b>Press both lips together</b>, then pop them open. /p/ = a puff of air (hold paper in front of your mouth — it moves), /b/ = voice.', no: '✗ p like f: “fan” for pan. The lips must close completely.',
      draw: () => `<path d="M72 80 Q90 66 110 72 Q130 66 148 80 Q110 84 72 80 Z" fill="var(--il-lip)"/><path d="M72 80 Q110 98 148 80 Q110 84 72 80 Z" fill="#c8535d"/><path d="M162 70 q8 10 0 20 M172 64 q12 16 0 32" stroke="var(--il-ink)" stroke-width="2" fill="none" opacity=".55"/><text x="185" y="84" class="t-s mut">puff!</text>` },
    { k: 's / sh', ipa: '/s/ /ʃ/', words: ['see', 'sip', 'system', 'she', 'ship', 'session'], pair: ['sip', 'ship'],
      how: '/s/: <b>smile</b>, teeth almost closed, air hisses over the tip of the tongue. /ʃ/: <b>push your lips forward</b> into a square “o”.', no: '✗ “sheet” vs “seat” mixed up. sh = lips forward, s = smile.',
      draw: (id) => `${clip(id, 42, 8)}${lips(42, 8)}${teeth(id, 7, 7, 42, 8)}<path d="M152 80 h22 M152 74 h16 M152 86 h16" stroke="var(--il-blue)" stroke-width="2" stroke-linecap="round"/><text x="110" y="128" text-anchor="middle" class="t-s mut">s = smile · sh = lips forward</text>` },
    { k: 'h', ipa: '/h/', words: ['hello', 'help', 'hour (silent!)', 'happy', 'handle', 'honest (silent!)'], pair: ['hear', 'ear'],
      how: 'Open mouth, <b>breathe out</b> like you are cleaning glasses. No noise from the throat.', no: '✗ dropping h (“’ello”). But h is <b>silent</b> in hour, honest, honour → “an hour”.',
      draw: (id) => `${clip(id, 30, 24)}${lips(30, 24)}${teeth(id, 9, 6, 30, 24)}<g clip-path="url(#${id})"><ellipse cx="110" cy="100" rx="22" ry="10" fill="var(--il-tongue)"/></g><path d="M150 64 q14 -6 22 -18 M152 78 q16 0 30 -8" stroke="var(--il-blue)" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>` },
  ];
  const face = (inner) => `<path d="M30 0 Q20 60 46 120 Q80 160 110 160 Q140 160 174 120 Q200 60 190 0 Z" fill="var(--il-skin)"/><path d="M96 26 Q110 36 124 26" stroke="#c98d68" stroke-width="2" fill="none"/>${inner}`;
  W['ill-mouth'] = (root) => {
    const c = IL.card(root, '👄 Mouth pictures: where your lips, teeth and tongue go');
    const out = h('div');
    const tiles = MOUTH.map((M) => {
      const id = IL.uid('mo');
      const t = h('button', { class: 'ill-tile', type: 'button' }, IL.stage('0 0 220 160', face(M.draw(id)), 'mouth for ' + M.k), h('div', { class: 'tl' }, M.k, ' ', h('span', { class: 'ts' }, M.ipa)));
      t.addEventListener('click', () => {
        tiles.forEach((x) => x.classList.toggle('on', x === t));
        const wordBtns = M.words.map((w) => h('button', { class: 'ill-chip', type: 'button', onclick: () => en.say(w.replace(/ \(.*\)/, '')) }, '🔊 ' + w));
        const pairBtn = h('button', { class: 'btn', type: 'button', onclick: async () => { await en.say(M.pair[0]); await SD.sleep(350); await en.say(M.pair[1]); } }, `👂 ${M.pair[0]} · ${M.pair[1]}`);
        fill(out, h('div', { class: 'ill-panel' }, h('h4', null, `${M.k} ${M.ipa}`), h('div', { html: M.how }), h('div', { class: 'ill-chips' }, wordBtns),
          h('div', { class: 'w-row' }, pairBtn, h('span', { class: 'small muted' }, 'Minimal pair — can you hear the difference? Now say both.')),
          h('div', { class: 'ill-note', html: `<span style="color:var(--bad)">${M.no}</span>` })));
      });
      return t;
    });
    c.append(h('div', { class: 'ill-tiles' }, tiles), out, h('div', { class: 'ill-note', html: '🪞 Use a mirror. Look at your mouth, then at the picture. Slow first, then normal speed.' }));
    tiles[0].click();
  };
})(window.SD);
