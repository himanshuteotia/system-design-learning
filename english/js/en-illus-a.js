// Illustrations A: shared drawing helpers + picture diagrams for place, movement, time spans,
// articles and countable / uncountable nouns.
// Every illustration is a widget (id 'ill-*') so lessons can use it in w: [...], and the
// #/pictures gallery (en-illus-c.js) shows them all. Colours come from the --il-* tokens in en.css,
// so every picture works in light and dark mode.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const W = en.W;
  const IL = (en.ill = {});

  // ---------- helpers ----------
  // stage: an <svg> inside a rounded box. `inner` is SVG markup.
  IL.stage = (vb, inner, label) => {
    const d = h('div', { class: 'ill-stage' });
    d.innerHTML = `<svg viewBox="${vb}" class="ill" role="img" aria-label="${label || 'illustration'}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
    return d;
  };
  // chips: [[key, label]] → a row of pill buttons. box.set(key) marks one as on.
  IL.chips = (list, onPick) => {
    const box = h('div', { class: 'ill-chips' });
    list.forEach(([k, label]) => box.append(h('button', { class: 'ill-chip', type: 'button', 'data-k': k, onclick: () => onPick(k) }, label)));
    box.set = (k) => box.querySelectorAll('.ill-chip').forEach((b) => { b.classList.remove('right', 'wrong'); b.classList.toggle('on', b.dataset.k === String(k)); });
    box.mark = (k, cls) => { const b = box.querySelector(`[data-k="${k}"]`); if (b) b.classList.add(cls); };
    return box;
  };
  IL.say = (lines, cls) => h('div', { class: 'ill-say ' + (cls || '') }, [].concat(lines).filter(Boolean).map((t) => en.line(t)));
  IL.card = (root, title) => { const c = en.card(root); if (title) c.append(h('div', { class: 'w-title' }, title)); return c; };
  IL.uid = (() => { let n = 0; return (p) => (p || 'il') + ++n; })();
  const fill = (el, ...kids) => { el.innerHTML = ''; el.append(...kids.flat().filter(Boolean)); return el; };
  IL.fill = fill;

  // Reusable drawings (bottom-centre anchored at 0,0)
  IL.cat = () => `
    <path d="M13 -6 C 32 -8 32 -32 22 -36" fill="none" stroke="var(--il-cat-2)" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="0" cy="-16" rx="15" ry="16" fill="var(--il-cat)"/>
    <ellipse cx="0" cy="-12" rx="8" ry="10" fill="#fde7c2"/>
    <circle cx="0" cy="-36" r="12" fill="var(--il-cat)"/>
    <path d="M-11 -41 L-10 -53 L-2 -46 Z M11 -41 L10 -53 L2 -46 Z" fill="var(--il-cat)"/>
    <path d="M-9 -43 L-8.5 -49 L-4.5 -45.5 Z M9 -43 L8.5 -49 L4.5 -45.5 Z" fill="#f9a8a8"/>
    <circle cx="-4.5" cy="-37" r="1.8" fill="#2a1a10"/><circle cx="4.5" cy="-37" r="1.8" fill="#2a1a10"/>
    <path d="M-1.5 -33 L1.5 -33 L0 -31.5 Z" fill="#e26a7a"/>
    <path d="M-12 -32 L-4 -32.5 M-12 -30 L-4 -31.5 M12 -32 L4 -32.5 M12 -30 L4 -31.5" stroke="#2a1a10" stroke-width=".6" opacity=".6"/>
    <ellipse cx="-6" cy="-1.5" rx="5" ry="3" fill="#fde7c2"/><ellipse cx="6" cy="-1.5" rx="5" ry="3" fill="#fde7c2"/>`;
  IL.laptop = (x, y, sc, extra) => `<g transform="translate(${x} ${y}) scale(${sc || 1})" ${extra || ''}>
    <rect x="-24" y="-38" width="48" height="32" rx="3" fill="var(--il-ink)"/>
    <rect x="-21" y="-35" width="42" height="26" rx="1.5" fill="var(--il-sky)"/>
    <path d="M-21 -14 L-8 -24 L2 -18 L21 -30 L21 -9 L-21 -9 Z" fill="var(--il-blue)" opacity=".35"/>
    <path d="M-30 -6 L30 -6 L26 0 L-26 0 Z" fill="var(--il-line)" stroke="var(--il-ink)" stroke-width="1"/></g>`;
  IL.person = (x, y, col, sc) => `<g transform="translate(${x} ${y}) scale(${sc || 1})">
    <path d="M-13 0 L-13 -22 Q-13 -34 0 -34 Q13 -34 13 -22 L13 0 Z" fill="${col || 'var(--il-blue)'}"/>
    <circle cx="0" cy="-44" r="10" fill="var(--il-skin)"/>
    <path d="M-10 -46 Q-9 -56 0 -56 Q10 -56 10 -46 Q5 -51 -10 -46 Z" fill="#3b2a20"/>
    <circle cx="-3.5" cy="-44" r="1.3" fill="#2a1a10"/><circle cx="3.5" cy="-44" r="1.3" fill="#2a1a10"/>
    <path d="M-3 -39.5 Q0 -37.5 3 -39.5" stroke="#2a1a10" stroke-width="1.1" fill="none" stroke-linecap="round"/></g>`;
  IL.tree = (x, y, sc) => `<g transform="translate(${x} ${y}) scale(${sc || 1})"><rect x="-4" y="-22" width="8" height="22" fill="var(--il-wood-2)"/><circle cx="0" cy="-34" r="16" fill="var(--il-plant)"/><circle cx="-9" cy="-26" r="10" fill="var(--il-plant)"/><circle cx="9" cy="-26" r="10" fill="var(--il-plant)"/></g>`;
  IL.building = (x, y, w, hgt) => `<g transform="translate(${x} ${y})"><rect x="0" y="${-hgt}" width="${w}" height="${hgt}" rx="3" fill="var(--il-line)" stroke="var(--il-ink)" stroke-width="1.2"/>
    ${[0, 1].map((r) => [0, 1].map((c) => `<rect x="${6 + c * (w - 22)}" y="${-hgt + 7 + r * 15}" width="10" height="9" fill="var(--il-sky)" stroke="var(--il-ink)" stroke-width=".6"/>`).join('')).join('')}
    <rect x="${w / 2 - 7}" y="-20" width="14" height="20" fill="var(--il-wood-2)"/><circle cx="${w / 2 + 4}" cy="-10" r="1.2" fill="var(--il-sign)"/></g>`;
  const arrowDefs = (id, col) => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="${col}"/></marker></defs>`;
  IL.arrowDefs = arrowDefs;

  // =========================== 1. Prepositions of place: where is the cat? ===========================
  const PLACE = [
    { k: 'in', p: [420, 224, 1], back: true, s: 'The cat is <b>in</b> the box.', o: 'The cables are <b>in</b> the box.', tip: '<b>in</b> = inside a space with sides: in the box, in the drawer, in the meeting room, in the email.' },
    { k: 'on', p: [300, 128, 1], s: 'The cat is <b>on</b> the desk.', o: 'Your badge is <b>on</b> the desk.', tip: '<b>on</b> = touching a surface: on the desk, on the wall, on the screen, on page 3.' },
    { k: 'under', p: [215, 228, 1], back: true, s: 'The cat is <b>under</b> the desk.', o: 'The charger is <b>under</b> the desk.', tip: '<b>under</b> = lower than something and covered by it.' },
    { k: 'next to', p: [362, 228, 1], s: 'The cat is <b>next to</b> the desk.', o: 'The printer is <b>next to</b> the kitchen.', tip: '<b>next to</b> = right at the side. Same as <b>beside</b>. (<b>near</b> = close, but maybe not touching.)' },
    { k: 'between', p: [117, 228, 1], s: 'The cat is <b>between</b> the plant and the desk.', o: 'My desk is <b>between</b> Sara’s desk and the window.', tip: '<b>between</b> A <b>and</b> B = in the middle of two things. (Among = in a group of many.)' },
    { k: 'behind', p: [450, 206, .92], back: true, s: 'The cat is <b>behind</b> the box.', o: 'The server room is <b>behind</b> reception.', tip: '<b>behind</b> = at the back of something; you can’t see all of it.' },
    { k: 'in front of', p: [415, 258, 1.12], s: 'The cat is <b>in front of</b> the box.', o: 'Let’s meet <b>in front of</b> the building.', tip: '<b>in front of</b> = before the front side. ✗ “in front of” ≠ “opposite” (opposite = across the road or table, facing you).' },
    { k: 'above', p: [240, 72, 1], s: 'The cat is <b>above</b> the desk, on the shelf.', o: 'The fire alarm is <b>above</b> the door.', tip: '<b>above</b> = higher than, not touching. (<b>over</b> often means above and covering.)' },
  ];
  W['ill-place'] = (root) => {
    const c = IL.card(root, '🐱 Where is the cat? Prepositions of place in one office picture');
    const cat = () => `<g class="ill-anim">${IL.cat()}</g>`;
    const stage = IL.stage('0 0 480 280', `
      <rect x="0" y="228" width="480" height="52" fill="var(--il-floor)"/>
      <rect x="360" y="26" width="84" height="64" rx="4" fill="var(--il-sky)" stroke="var(--il-ink)" stroke-width="1.5"/><path d="M402 26 V90 M360 58 H444" stroke="var(--il-ink)" stroke-width="1.5"/>
      <rect x="160" y="72" width="160" height="7" rx="2" fill="var(--il-wood-2)"/><path d="M175 79 L175 92 L185 79 M305 79 L305 92 L295 79" stroke="var(--il-wood-2)" stroke-width="3" fill="none"/>
      <rect x="170" y="48" width="8" height="24" fill="var(--il-blue)"/><rect x="179" y="52" width="7" height="20" fill="var(--il-pink)"/><rect x="187" y="45" width="9" height="27" fill="var(--il-green)"/>
      <path d="M40 190 L88 190 L82 228 L46 228 Z" fill="var(--il-pot)"/>
      <path d="M64 190 C 50 160 30 160 28 140 C 48 146 60 160 64 190 Z M64 190 C 70 150 90 140 100 128 C 100 150 84 170 64 190 Z M64 190 C 62 160 66 136 64 116 C 76 136 72 166 64 190 Z" fill="var(--il-plant)"/>
      <path d="M392 196 L382 182 L452 182 L462 196 Z" fill="var(--il-box-2)"/>
      <g class="lay-back"></g>
      <rect x="140" y="128" width="202" height="12" rx="2" fill="var(--il-wood)"/>
      <rect x="150" y="140" width="10" height="88" fill="var(--il-wood-2)"/>
      <rect x="270" y="140" width="66" height="88" fill="var(--il-wood-2)"/><path d="M274 168 H332 M274 198 H332" stroke="var(--il-wood)" stroke-width="2"/><rect x="296" y="152" width="14" height="4" rx="2" fill="var(--il-wood)"/><rect x="296" y="181" width="14" height="4" rx="2" fill="var(--il-wood)"/><rect x="296" y="211" width="14" height="4" rx="2" fill="var(--il-wood)"/>
      ${IL.laptop(208, 128, 1)}
      <rect x="388" y="196" width="70" height="34" fill="var(--il-box)" stroke="var(--il-box-2)" stroke-width="1.5"/><path d="M388 196 L372 186 M458 196 L472 186" stroke="var(--il-box-2)" stroke-width="3"/><rect x="415" y="206" width="16" height="7" fill="#fff" opacity=".55"/>
      <g class="lay-front"></g>
      <text x="14" y="22" class="t-s mut">tap a word ↓</text>`, 'A cat in different places around an office desk');
    const svg = stage.querySelector('svg');
    svg.querySelector('.lay-back').innerHTML = cat();
    svg.querySelector('.lay-front').innerHTML = cat();
    const cats = [svg.querySelector('.lay-back g'), svg.querySelector('.lay-front g')];
    const out = h('div');
    let quiz = null, score = 0, asked = 0;
    const move = (P) => {
      const [x, y, sc] = P.p;
      cats.forEach((g, i) => { g.style.transform = `translate(${x}px, ${y}px) scale(${sc})`; g.style.opacity = (i === 0) === !!P.back ? 1 : 0; });
    };
    const show = (k) => {
      const P = PLACE.find((x) => x.k === k);
      if (quiz) {
        asked++;
        const ok = k === quiz.k;
        if (ok) score++;
        chips.mark(k, ok ? 'right' : 'wrong'); chips.mark(quiz.k, 'right');
        fill(out, h('div', { class: 'w-note ' + (ok ? 'good' : 'bad'), html: (ok ? '✅ Yes! ' : `❌ It’s <b>${quiz.k}</b>. `) + quiz.s + ` <span class="muted small">· ${score} / ${asked}</span>` }));
        quiz = null; qBtn.textContent = '🎯 Next question';
        return;
      }
      chips.set(k); move(P);
      fill(out, IL.say([P.s, '🏢 ' + P.o]), h('div', { class: 'ill-note', html: P.tip }));
    };
    const chips = IL.chips(PLACE.map((x) => [x.k, x.k]), show);
    const qBtn = h('button', { class: 'btn', type: 'button', onclick: () => {
      quiz = en.pick(PLACE, 1)[0]; chips.set(''); move(quiz);
      fill(out, h('div', { class: 'w-note' }, '🎯 Where is the cat now? Tap the right word.'));
    } }, '🎯 Test me');
    c.append(stage, chips, out, h('div', { class: 'ill-row' }, h('span', { class: 'small muted' }, 'Look at the picture, say the sentence out loud, then test yourself.'), qBtn));
    show('on');
  };

  // =========================== 2. Prepositions of movement: picture tiles ===========================
  const MOTION = [
    { k: 'into', s: 'She walked <b>into</b> the office.', o: 'Let’s look <b>into</b> this bug.', d: 'M10 82 L104 82', land: () => IL.building(92, 90, 56, 62), fade: true },
    { k: 'out of', s: 'He came <b>out of</b> the meeting room.', o: 'We ran <b>out of</b> time.', d: 'M120 82 L18 82', land: () => IL.building(92, 90, 56, 62) },
    { k: 'through', s: 'The train went <b>through</b> the tunnel.', o: 'Let me walk you <b>through</b> the slides.', d: 'M6 80 L156 80', land: () => '<path d="M30 90 Q80 10 130 90 Z" fill="var(--il-plant)" opacity=".8"/><path d="M62 90 L62 70 Q80 52 98 70 L98 90 Z" fill="var(--il-ink)" opacity=".75"/>' },
    { k: 'across', s: 'Walk <b>across</b> the road.', o: 'This problem appears <b>across</b> all teams.', d: 'M80 94 L80 12', land: () => '<rect x="0" y="34" width="160" height="34" fill="var(--il-road)"/><path d="M4 51 H156" stroke="#fff" stroke-width="2" stroke-dasharray="10 8"/>' },
    { k: 'along', s: 'We walked <b>along</b> the river.', o: 'Bring your laptop <b>along</b>.', d: 'M8 46 L152 46', land: () => '<rect x="0" y="54" width="160" height="26" fill="var(--il-blue)" opacity=".45"/><path d="M0 62 q10 -5 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" stroke="#fff" fill="none" opacity=".7"/>' },
    { k: 'over', s: 'The ball flew <b>over</b> the fence.', o: 'Let’s go <b>over</b> the plan again.', d: 'M14 84 Q80 -6 146 84', land: () => '<path d="M64 90 V58 M80 90 V54 M96 90 V58 M58 70 H102 M58 82 H102" stroke="var(--il-wood-2)" stroke-width="5" stroke-linecap="round"/>' },
    { k: 'under', s: 'The boat went <b>under</b> the bridge.', o: 'The project is <b>under</b> review.', d: 'M8 80 L152 80', land: () => '<rect x="0" y="72" width="160" height="24" fill="var(--il-blue)" opacity=".4"/><path d="M20 50 H140 M20 50 V96 M140 50 V96" stroke="var(--il-ink)" stroke-width="5"/><path d="M20 50 Q80 20 140 50" stroke="var(--il-ink)" stroke-width="2" fill="none"/>' },
    { k: 'up', s: 'She ran <b>up</b> the stairs.', o: 'Costs went <b>up</b> by 10%.', d: 'M18 86 L126 18', land: () => '<path d="M10 92 H40 V74 H62 V56 H84 V38 H106 V20 H150 V92 Z" fill="var(--il-line)" stroke="var(--il-ink)" stroke-width="1"/>' },
    { k: 'down', s: 'He walked <b>down</b> the stairs.', o: 'The server went <b>down</b> at 3 a.m.', d: 'M126 18 L18 86', land: () => '<path d="M10 92 H40 V74 H62 V56 H84 V38 H106 V20 H150 V92 Z" fill="var(--il-line)" stroke="var(--il-ink)" stroke-width="1"/>' },
    { k: 'past', s: 'We drove <b>past</b> the office.', o: 'It’s half <b>past</b> nine.', d: 'M8 86 L152 86', land: () => IL.building(56, 74, 48, 56) },
    { k: 'around', s: 'They walked <b>around</b> the tree.', o: 'Let’s meet <b>around</b> 3 p.m. (= about)', d: 'M80 86 A44 30 0 1 1 80.1 86', land: () => IL.tree(80, 70, 1.05) },
    { k: 'towards', s: 'He walked <b>towards</b> the door.', o: 'We are working <b>towards</b> the deadline.', d: 'M8 82 L84 82', land: () => IL.building(100, 90, 50, 62) },
  ];
  W['ill-motion'] = (root) => {
    const c = IL.card(root, '🚶 Prepositions of movement: the picture, then the office meaning');
    const out = h('div', { style: { marginTop: '12px' } });
    const tiles = MOTION.map((M) => {
      const id = IL.uid('mv');
      const st = IL.stage('0 0 160 100', `${arrowDefs(id, 'var(--il-red)')}${M.land()}
        <path d="${M.d}" fill="none" stroke="var(--il-red)" stroke-width="2.6" class="ill-move" marker-end="url(#${id})"/>
        <circle r="6" fill="var(--il-red)" stroke="#fff" stroke-width="2"><animateMotion dur="2.4s" repeatCount="indefinite" path="${M.d}"/>${M.fade ? '<animate attributeName="opacity" values="1;1;0" keyTimes="0;.85;1" dur="2.4s" repeatCount="indefinite"/>' : ''}</circle>`, M.k);
      const t = h('button', { class: 'ill-tile', type: 'button' }, st, h('div', { class: 'tl' }, M.k), h('div', { class: 'ts', html: M.s }));
      t.addEventListener('click', () => {
        tiles.forEach((x) => x.classList.toggle('on', x === t));
        en.say(M.s);
        fill(out, h('div', { class: 'ill-panel' }, h('h4', null, M.k), IL.say([M.s, '🏢 ' + M.o])));
      });
      return t;
    });
    c.append(h('div', { class: 'ill-tiles' }, tiles), out,
      h('div', { class: 'ill-note', html: 'Movement words answer <b>where to?</b> — they go with verbs like <i>go, walk, run, drive, move</i>. Place words (in, on, at) answer <b>where?</b>: “I went <b>into</b> the room” → “Now I’m <b>in</b> the room.”' }));
  };

  // =========================== 3. Time spans: for, since, until, by, during, in, ago ===========================
  const X0 = 40, PX = 46; // 8:00 → x=40, 46px per hour
  const tx = (hr) => X0 + (hr - 8) * PX;
  const NOW = 14;
  const SPANS = [
    { k: 'for', s: 'I worked on the bug <b>for</b> three hours.', rule: '<b>for</b> + a length of time: for 3 hours, for two weeks, for a long time.', no: '✗ since three hours', draw: () => `<rect x="${tx(10)}" y="66" width="${3 * PX}" height="22" rx="6" fill="var(--il-blue)"/><path d="M${tx(10)} 56 V50 H${tx(13)} V56" stroke="var(--il-ink)" fill="none"/><text x="${tx(11.5)}" y="44" text-anchor="middle" class="t-m">3 hours (a length)</text>` },
    { k: 'since', s: 'I’ve been in the office <b>since</b> 9 a.m.', rule: '<b>since</b> + the starting point, up to now. Use it with the present perfect: I’ve been… / I’ve worked…', no: '✗ I am here since 9.', draw: () => `<circle cx="${tx(9)}" cy="77" r="7" fill="var(--il-green)"/><rect x="${tx(9)}" y="72" width="${tx(NOW) - tx(9)}" height="10" fill="var(--il-green)" opacity=".55"/><path d="M${tx(NOW) - 12} 68 L${tx(NOW)} 77 L${tx(NOW) - 12} 86" fill="var(--il-green)"/><text x="${tx(9)}" y="52" text-anchor="middle" class="t-m">start: 9:00</text><text x="${tx(11.5)}" y="102" text-anchor="middle" class="t-s mut">…and still true now</text>` },
    { k: 'until', s: 'I’m in meetings <b>until</b> 5 p.m.', rule: '<b>until</b> = the action continues up to that point, then stops. (till = informal)', no: '✗ Send it until Friday. → by Friday', draw: () => `<rect x="${tx(NOW)}" y="68" width="${tx(17) - tx(NOW)}" height="18" rx="4" fill="var(--il-violet)" opacity=".8"/><rect x="${tx(17)}" y="56" width="5" height="42" fill="var(--il-red)"/><text x="${tx(17)}" y="48" text-anchor="middle" class="t-m">5 p.m. — stop</text><text x="${tx(15.5)}" y="81" text-anchor="middle" class="t-s" style="fill:#fff">meeting… meeting…</text>` },
    { k: 'by', s: 'Please send the report <b>by</b> 5 p.m.', rule: '<b>by</b> = a deadline: at that time or <i>before</i>, not later. The action happens once.', no: '✗ until 5 p.m. (that means you keep sending until 5)', draw: () => `<rect x="${tx(NOW)}" y="66" width="${tx(17) - tx(NOW)}" height="22" fill="url(#hatch)" stroke="var(--il-amber)"/><path d="M${tx(17)} 98 V42" stroke="var(--il-ink)" stroke-width="2"/><path d="M${tx(17)} 42 L${tx(17) + 26} 49 L${tx(17)} 56 Z" fill="var(--il-red)"/><text x="${tx(17) + 13}" y="36" text-anchor="middle" class="t-m">deadline</text><text x="${tx(15.5)}" y="58" text-anchor="middle" class="t-s mut">any time in here is OK</text><circle cx="${tx(15.7)}" cy="77" r="8" fill="var(--il-green)"/><path d="M${tx(15.7) - 4} 77 l3 3 l5 -6" stroke="#fff" stroke-width="2" fill="none"/>` },
    { k: 'from … to', s: 'I work <b>from</b> 9 <b>to</b> 5.', rule: '<b>from</b> start <b>to</b> end (or from … until). Both points are given.', no: '✗ I work since 9 to 5.', draw: () => `<rect x="${tx(9)}" y="68" width="${8 * PX}" height="18" rx="9" fill="var(--il-blue)" opacity=".75"/><circle cx="${tx(9)}" cy="77" r="7" fill="var(--il-blue)"/><circle cx="${tx(17)}" cy="77" r="7" fill="var(--il-blue)"/><text x="${tx(9)}" y="56" text-anchor="middle" class="t-m">from 9</text><text x="${tx(17)}" y="56" text-anchor="middle" class="t-m">to 5</text>` },
    { k: 'during', s: 'My phone rang <b>during</b> the meeting.', rule: '<b>during</b> + a noun (an event): during the meeting, during the demo. ✗ during + a number.', no: '✗ during two hours → for two hours', draw: () => `<rect x="${tx(11)}" y="62" width="${PX}" height="30" rx="6" fill="var(--il-violet)" opacity=".3" stroke="var(--il-violet)"/><text x="${tx(11.5)}" y="56" text-anchor="middle" class="t-m">the meeting</text><path d="M${tx(11.4)} 66 l-6 12 h8 l-5 12" stroke="var(--il-amber)" stroke-width="3" fill="none" stroke-linejoin="round"/><text x="${tx(11.5)}" y="108" text-anchor="middle" class="t-s mut">something happened inside it</text>` },
    { k: 'in (future)', s: 'I’ll call you <b>in</b> ten minutes.', rule: '<b>in</b> + time = that long from now (future). ✗ after ten minutes (sounds strange for plans).', no: '✗ I will call you after 10 minutes.', draw: () => `<path d="M${tx(NOW)} 77 H${tx(15) - 8}" stroke="var(--il-green)" stroke-width="4" class="ill-move"/><circle cx="${tx(15)}" cy="77" r="8" fill="var(--il-green)"/><text x="${tx(14.5)}" y="56" text-anchor="middle" class="t-m">in 1 hour</text><text x="${tx(15)}" y="104" text-anchor="middle" class="t-s mut">📞 call</text>` },
    { k: 'ago', s: 'I sent it three hours <b>ago</b>.', rule: 'time + <b>ago</b> = that long before now. Use the past simple. ✗ before three hours.', no: '✗ I sent it before 3 hours.', draw: () => `<path d="M${tx(NOW)} 77 H${tx(11) + 10}" stroke="var(--il-pink)" stroke-width="4" class="ill-move"/><circle cx="${tx(11)}" cy="77" r="8" fill="var(--il-pink)"/><text x="${tx(12.5)}" y="56" text-anchor="middle" class="t-m">3 hours ago</text><text x="${tx(11)}" y="104" text-anchor="middle" class="t-s mut">✉️ sent</text>` },
    { k: 'within', s: 'We reply <b>within</b> 24 hours.', rule: '<b>within</b> = inside that time limit, not later. Common in emails and SLAs.', no: '', draw: () => `<rect x="${tx(NOW)}" y="64" width="${2 * PX}" height="26" rx="6" fill="var(--il-green)" opacity=".25" stroke="var(--il-green)" stroke-dasharray="5 4"/><text x="${tx(15)}" y="56" text-anchor="middle" class="t-m">within 2 hours</text><text x="${tx(15)}" y="81" text-anchor="middle" class="t-s">✓ any time here</text>` },
  ];
  W['ill-time-span'] = (root) => {
    const c = IL.card(root, '⏱️ for, since, until, by, during, in, ago — drawn on one work day');
    const ticks = Array.from({ length: 11 }, (_, i) => 8 + i).map((hr) => `<path d="M${tx(hr)} 116 V122" stroke="var(--il-ink)"/><text x="${tx(hr)}" y="136" text-anchor="middle" class="t-s mut">${hr > 12 ? hr - 12 : hr}${hr === 12 ? 'pm' : ''}</text>`).join('');
    const stage = IL.stage('0 0 540 150', `<defs><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="var(--il-amber)" opacity=".12"/><path d="M0 0 V8" stroke="var(--il-amber)" stroke-width="3" opacity=".5"/></pattern></defs>
      <path d="M${tx(8) - 10} 119 H${tx(18) + 10}" stroke="var(--il-ink)" stroke-width="2"/>${ticks}
      <path d="M${tx(NOW)} 30 V122" stroke="var(--il-red)" stroke-width="2" stroke-dasharray="4 4"/><rect x="${tx(NOW) - 22}" y="14" width="44" height="18" rx="9" fill="var(--il-red)"/><text x="${tx(NOW)}" y="27" text-anchor="middle" class="t-s" style="fill:#fff;font-weight:800">NOW</text>
      <g class="span"></g>`, 'A work-day timeline');
    stage.classList.add('ill-wide');
    const g = stage.querySelector('.span');
    const out = h('div');
    const show = (k) => {
      const S = SPANS.find((x) => x.k === k);
      chips.set(k); g.innerHTML = S.draw();
      fill(out, IL.say(S.s), h('div', { class: 'ill-note', html: S.rule + (S.no ? ` <span style="color:var(--bad)">${S.no}</span>` : '') }));
    };
    const chips = IL.chips(SPANS.map((x) => [x.k, x.k]), show);
    c.append(stage, chips, out,
      h('div', { class: 'ill-note', html: '🔑 The office classics: <b>by Friday</b> (deadline) vs <b>until Friday</b> (continues, then stops) · <b>for 3 years</b> (length) vs <b>since 2023</b> (start) · <b>in 10 minutes</b> (from now) vs <b>10 minutes ago</b> (before now).' }));
    show('by');
  };

  // =========================== 4. Articles: a, the, nothing ===========================
  const AX = [70, 165, 260, 355, 450];
  const ART = [
    { k: 'a / an', s: 'Can I borrow <b>a</b> laptop?', s2: 'I bought <b>a</b> new laptop yesterday.', tip: '<b>a / an</b> = one of many, it doesn’t matter which one — or the <b>first time</b> you mention it. Only with singular countable nouns.', pick: 'any' },
    { k: 'the', s: '<b>The</b> laptop on my desk is slow.', s2: 'Can you restart <b>the</b> server? (we both know which one)', tip: '<b>the</b> = the specific one. The listener knows which: we said it before, there is only one, or the words after it point to it.', pick: 'one' },
    { k: 'no article', s: '<b>Laptops</b> are expensive.', s2: 'I like working with <b>data</b>. <b>Communication</b> is important.', tip: 'Nothing (Ø) = things <b>in general</b>: plural or uncountable nouns. ✗ “The communication is important” when you mean communication in general.', pick: 'all' },
    { k: 'the + plural', s: '<b>The</b> laptops in room 4 are new.', s2: 'Did you read <b>the</b> comments on my PR?', tip: '<b>the</b> + plural = a specific group. “in room 4” tells you which ones.', pick: 'group' },
    { k: 'a → the (story)', s: 'I ordered <b>a</b> laptop. <b>The</b> laptop arrived today.', s2: 'We found <b>a</b> bug. <b>The</b> bug was in the login page.', tip: 'First mention: <b>a</b>. After that, both people know which one: <b>the</b>.', pick: 'story' },
  ];
  W['ill-articles'] = (root) => {
    const c = IL.card(root, '💡 a, the or nothing? Watch the spotlight');
    const stage = IL.stage('0 0 520 210', `
      <rect x="0" y="168" width="520" height="42" fill="var(--il-floor)"/><rect x="20" y="160" width="480" height="10" rx="3" fill="var(--il-wood)"/>
      <g class="fx"></g>
      ${AX.map((x, i) => IL.laptop(x, 160, 1.15, `class="lp" data-i="${i}" style="transition:opacity .3s"`)).join('')}
      <g class="fx2"></g>`, 'Five laptops on a long desk');
    const svg = stage.querySelector('svg');
    const fx = svg.querySelector('.fx'), fx2 = svg.querySelector('.fx2');
    const lps = Array.from(svg.querySelectorAll('.lp'));
    const dim = (keep) => lps.forEach((l, i) => { l.style.opacity = keep(i) ? 1 : 0.25; });
    const out = h('div');
    let timer = null;
    SD.onLeave(() => clearInterval(timer));
    const show = (k) => {
      const A = ART.find((x) => x.k === k);
      chips.set(k); clearInterval(timer); fx.innerHTML = ''; fx2.innerHTML = '';
      if (A.pick === 'any') {
        let i = 0;
        const hop = () => { i = (i + 1 + Math.floor(Math.random() * 3)) % 5; dim((j) => j === i); fx2.innerHTML = `<g transform="translate(${AX[i]} 92)"><circle r="16" fill="var(--il-amber)"/><text y="6" text-anchor="middle" class="t-l" style="fill:#fff">?</text></g><text x="260" y="30" text-anchor="middle" class="t-m">any one — it doesn’t matter which</text>`; };
        hop(); timer = setInterval(hop, 1100);
      } else if (A.pick === 'one') {
        dim((j) => j === 2);
        fx.innerHTML = `<path d="M240 0 L280 0 L330 160 L190 160 Z" fill="var(--il-sign)" opacity=".35"/><rect x="236" y="0" width="48" height="8" fill="var(--il-ink)"/>`;
        fx2.innerHTML = `<g transform="translate(345 96)"><rect x="0" y="-14" width="150" height="26" rx="13" fill="var(--il-paper)" stroke="var(--il-ink)"/><text x="75" y="4" text-anchor="middle" class="t-s">← the one we both know</text></g>`;
      } else if (A.pick === 'all') {
        dim(() => true);
        fx2.innerHTML = `<g><path d="M120 60 q-30 -30 10 -40 q20 -25 50 -5 q30 -20 55 5 q40 -5 35 25 q30 20 -5 35 H125 q-35 -5 -5 -20 Z" fill="var(--il-paper)" stroke="var(--il-ink)" transform="translate(110 0)"/><text x="295" y="50" text-anchor="middle" class="t-m">laptops in general</text></g>`;
      } else if (A.pick === 'group') {
        dim((j) => j >= 2);
        fx.innerHTML = `<rect x="218" y="96" width="282" height="84" rx="20" fill="var(--il-green)" opacity=".12" stroke="var(--il-green)" stroke-width="2" stroke-dasharray="7 5"/><text x="359" y="86" text-anchor="middle" class="t-m">room 4</text>`;
      } else {
        dim((j) => j === 1);
        fx2.innerHTML = `<g transform="translate(165 66)"><rect x="-34" y="-18" width="68" height="26" rx="8" fill="var(--il-amber)"/><text y="0" text-anchor="middle" class="t-m" style="fill:#fff">a laptop</text></g>
          <path d="M210 60 Q300 10 380 60" stroke="var(--il-ink)" fill="none" stroke-width="1.6" stroke-dasharray="5 4"/><text x="300" y="28" text-anchor="middle" class="t-s mut">now we both know it →</text>
          <g transform="translate(410 66)"><rect x="-42" y="-18" width="84" height="26" rx="8" fill="var(--il-blue)"/><text y="0" text-anchor="middle" class="t-m" style="fill:#fff">the laptop</text></g>`;
      }
      fill(out, IL.say([A.s, A.s2]), h('div', { class: 'ill-note', html: A.tip }));
    };
    const chips = IL.chips(ART.map((x) => [x.k, x.k]), show);
    // a or an: decided by the first SOUND
    const AN = [['hour', 'an', 'h is silent: /aʊ/'], ['email', 'an', 'vowel sound /iː/'], ['MBA', 'an', '“em” starts with a vowel sound'], ['user', 'a', '“you” starts with /j/'], ['university', 'a', '“you” again'], ['one-day trip', 'a', '“won” starts with /w/'], ['update', 'an', 'vowel sound /ʌ/'], ['SQL query', 'an', '“ess” starts with a vowel sound']];
    const anOut = h('span', { class: 'small muted' }, 'Tap a word: a or an?');
    const anRow = h('div', { class: 'ill-chips' }, AN.map(([w, a, why]) => h('button', { class: 'ill-chip', type: 'button', onclick: (ev) => { ev.currentTarget.textContent = `${a} ${w}`; ev.currentTarget.classList.add('on'); anOut.innerHTML = `<b>${a} ${w}</b> — ${why}`; en.say(`${a} ${w}`); } }, '? ' + w)));
    c.append(stage, chips, out, h('div', { class: 'ill-panel' }, h('h4', null, '🔤 a or an? Listen to the first sound, not the letter'), anRow, anOut));
    show('a / an');
  };

  // =========================== 5. Countable vs uncountable: piles and containers ===========================
  const CONT = {
    cup: (x, y, col) => `<g transform="translate(${x} ${y})"><path d="M-16 -34 H16 L13 0 H-13 Z" fill="var(--il-paper)" stroke="var(--il-ink)" stroke-width="1.4"/><path d="M-14 -27 H14 L13 -18 H-13 Z" fill="${col}"/><path d="M16 -26 q10 2 0 14" stroke="var(--il-ink)" stroke-width="1.6" fill="none"/></g>`,
    bottle: (x, y, col) => `<g transform="translate(${x} ${y})"><rect x="-5" y="-48" width="10" height="8" fill="var(--il-ink)"/><path d="M-5 -40 Q-14 -34 -14 -24 V0 H14 V-24 Q14 -34 5 -40 Z" fill="${col}" opacity=".55" stroke="var(--il-ink)" stroke-width="1.2"/></g>`,
    sheet: (x, y, col) => `<g transform="translate(${x} ${y})"><path d="M-14 -44 H8 L14 -38 V0 H-14 Z" fill="var(--il-paper)" stroke="var(--il-ink)" stroke-width="1.2"/><path d="M-9 -32 H9 M-9 -25 H9 M-9 -18 H4 M-9 -11 H7" stroke="${col}" stroke-width="2.2"/></g>`,
    bubble: (x, y, col) => `<g transform="translate(${x} ${y})"><path d="M-18 -44 H18 Q24 -44 24 -38 V-16 Q24 -10 18 -10 H-2 L-10 0 L-9 -10 H-18 Q-24 -10 -24 -16 V-38 Q-24 -44 -18 -44 Z" fill="${col}" opacity=".85"/><text y="-22" text-anchor="middle" class="t-s" style="fill:#fff;font-weight:800">tip</text></g>`,
    box: (x, y, col) => `<g transform="translate(${x} ${y})"><rect x="-18" y="-30" width="36" height="30" fill="var(--il-box)" stroke="var(--il-box-2)" stroke-width="1.4"/><rect x="-12" y="-44" width="24" height="14" rx="2" fill="${col}"/></g>`,
    note: (x, y, col) => `<g transform="translate(${x} ${y})"><rect x="-20" y="-24" width="40" height="22" rx="3" fill="${col}" opacity=".85"/><circle cx="0" cy="-13" r="6" fill="none" stroke="#fff" stroke-width="1.5"/><text x="0" y="-9" text-anchor="middle" style="fill:#fff;font-size:9px;font-weight:800">$</text></g>`,
  };
  const UNC = [
    { w: 'coffee', col: '#8b5a2b', c: 'cup', one: 'a cup of coffee', many: 'cups of coffee', no: '✗ two coffees (OK only in a café order)', ex: 'Would you like <b>some coffee</b>?' },
    { w: 'water', col: '#3b82f6', c: 'bottle', one: 'a bottle of water', many: 'bottles of water', no: '✗ a water', ex: 'Can I have <b>a glass of water</b>?' },
    { w: 'information', col: '#8b5cf6', c: 'sheet', one: 'a piece of information', many: 'pieces of information', no: '✗ informations · ✗ an information', ex: 'Thanks for <b>the information</b>. I need <b>more information</b>.' },
    { w: 'advice', col: '#10b981', c: 'bubble', one: 'a piece of advice', many: 'pieces of advice', no: '✗ an advice · ✗ advices', ex: 'Can you give me <b>some advice</b>? → or: Can you give me <b>a tip</b>?' },
    { w: 'feedback', col: '#ec4899', c: 'bubble', one: 'a piece of feedback', many: 'comments', no: '✗ feedbacks · ✗ a feedback', ex: 'Thanks for <b>the feedback</b>. I got <b>some good feedback</b> on my PR.' },
    { w: 'equipment', col: '#f59e0b', c: 'box', one: 'a piece of equipment', many: 'pieces of equipment', no: '✗ equipments', ex: 'All <b>the equipment</b> is in room 2.' },
    { w: 'money', col: '#15a34a', c: 'note', one: 'a twenty-dollar note', many: 'dollars', no: '✗ moneys · ✗ How many money?', ex: '<b>How much money</b> do we have? → <b>How many dollars</b>?' },
    { w: 'software', col: '#0ea5e9', c: 'sheet', one: 'a piece of software (or: a tool, an app)', many: 'tools / apps', no: '✗ softwares', ex: 'We use <b>a lot of</b> open-source <b>software</b>.' },
  ];
  const NUM = ['', 'a', 'two', 'three', 'four'];
  W['ill-uncountable'] = (root) => {
    const c = IL.card(root, '☕ Countable or uncountable? Put the “pile” into containers');
    let cur = UNC[0], n = 0;
    const stage = IL.stage('0 0 520 190', '<g class="pile"></g>', 'Uncountable pile and containers');
    const g = stage.querySelector('.pile');
    const out = h('div');
    const label = () => (n === 0 ? `some ${cur.w}` : n === 1 ? cur.one : `${NUM[n]} ${cur.many}`);
    const paint = () => {
      const blob = `<g transform="translate(${n ? 100 : 260} 150)" style="transition:transform .4s">
        <path d="M-90 0 C -100 -40 -60 -70 -20 -60 C 0 -90 50 -80 60 -50 C 100 -50 104 -10 90 0 Z" fill="${cur.col}" opacity="${n ? 0.35 : 0.8}"/>
        <text y="-24" text-anchor="middle" class="t-l" style="fill:#fff">${cur.w}</text></g>`;
      const cont = Array.from({ length: n }, (_, i) => CONT[cur.c](240 + i * 70, 150, cur.col) + `<text x="${240 + i * 70}" y="172" text-anchor="middle" class="t-m">${i + 1}</text>`).join('');
      g.innerHTML = `<rect x="0" y="150" width="520" height="40" fill="var(--il-floor)"/>${blob}${cont}
        <text x="20" y="26" class="t-m">${n ? '✓ You count the containers' : '✗ You can’t say “' + (cur.w === 'money' ? 'three moneys' : 'three ' + cur.w + 's') + '”'}</text>`;
      fill(out, IL.say([`<b>${label()}</b>`, cur.ex]), h('div', { class: 'ill-note', html: `<span style="color:var(--bad)">${cur.no}</span> · uncountable nouns take <b>much / a lot of / some / a little</b>, never <b>a / an</b> or <b>-s</b>.` }));
    };
    const chips = IL.chips(UNC.map((x) => [x.w, x.w]), (k) => { cur = UNC.find((x) => x.w === k); n = 0; chips.set(k); paint(); });
    const minus = h('button', { class: 'btn', type: 'button', onclick: () => { n = Math.max(0, n - 1); paint(); } }, '− container');
    const plus = h('button', { class: 'btn primary', type: 'button', onclick: () => { n = Math.min(4, n + 1); paint(); } }, '+ container');
    c.append(stage, chips, out, h('div', { class: 'ill-row' }, h('span', { class: 'small muted' }, 'Pick a word, then add containers: a cup of…, a piece of…'), h('div', { class: 'w-row' }, minus, plus)),
      h('div', { class: 'ill-legend', html: '<span>Countable: <b>a laptop, two laptops, many laptops</b></span><span>Uncountable: <b>some coffee, much information, a lot of feedback</b></span>' }));
    chips.set(cur.w); paint();
  };
})(window.SD);
