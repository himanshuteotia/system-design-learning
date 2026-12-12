// Playgrounds, part 1: Basics, Scaling, Speed.
// Each sim is SD.sims[conceptId] = (rootElement) => { ...build UI inside root... }
(function (SD) {
  'use strict';
  const { h } = SD;
  SD.sims = {};

  // ---------- small UI kit shared by all sims ----------
  const kit = (SD.kit = {});
  kit.shell = (root, cls = '') => {
    const controls = h('div', { class: 'sim-controls' });
    const stage = h('div', { class: 'stage ' + cls });
    const footer = h('div', { class: 'sim-footer' });
    root.append(controls, stage, footer);
    return { controls, stage, footer };
  };
  kit.btn = (label, onclick, cls = '') => h('button', { class: 'btn ' + cls, type: 'button', onclick }, label);
  kit.pills = (options, value, onchange) => {
    const wrap = h('div', { class: 'pills' });
    const set = (v) => { value = v; [...wrap.children].forEach((b) => b.classList.toggle('on', b.dataset.v === String(v))); };
    options.forEach(([v, l]) => wrap.append(h('button', { class: 'pill-btn', type: 'button', 'data-v': v, onclick: () => { set(v); onchange(v); } }, l)));
    set(value);
    wrap.set = set;
    return wrap;
  };
  kit.toggle = (label, onchange, checked = false) => {
    const input = h('input', { type: 'checkbox', checked, onchange: () => onchange(input.checked) });
    const el = h('label', { class: 'switch' }, input, h('span', { class: 'switch-track' }), h('span', null, label));
    el.input = input;
    return el;
  };
  kit.slider = (label, min, max, step, value, onchange, fmt = (v) => v) => {
    const out = h('b', null, fmt(value));
    const input = h('input', { type: 'range', min, max, step, value, oninput: () => { out.textContent = fmt(+input.value); onchange(+input.value); } });
    return h('label', { class: 'slider' }, h('span', null, label, ' ', out), input);
  };
  kit.log = () => {
    const el = h('div', { class: 'log', 'aria-live': 'polite' });
    el.add = (t, type = '') => {
      el.prepend(h('div', { class: 'log-line ' + type, html: t }));
      while (el.children.length > 40) el.lastChild.remove();
    };
    el.clear = () => { el.innerHTML = ''; };
    return el;
  };
  kit.box = (emoji, label, cls = '') => {
    const el = h('div', { class: 'nbox ' + cls }, h('div', { class: 'nbox-emoji' }, emoji), h('div', { class: 'nbox-label' }, label), h('div', { class: 'nbox-sub' }));
    el.emoji = el.children[0]; el.label = el.children[1]; el.sub = el.children[2];
    return el;
  };
  kit.stat = (label, value = '–') => {
    const v = h('b', null, value);
    const el = h('div', { class: 'stat' }, h('span', null, label), v);
    el.set = (x) => { v.textContent = x; };
    return el;
  };
  kit.flash = (el, cls = 'flash', ms = 700) => {
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), ms);
  };
  const wire = () => h('div', { class: 'wire' });

  // =====================================================================
  // 1. Client & Server
  // =====================================================================
  SD.sims['client-server'] = (root) => {
    const { controls, stage, footer } = kit.shell(root, 'row-stage');
    const alive = SD.alive();
    const client = kit.box('📱', 'Client (your phone)');
    const server = kit.box('🖥️', 'Server');
    stage.append(client, wire(), server);
    const log = kit.log();
    footer.append(log);
    let down = false, busy = false;

    async function ask(path, answer) {
      if (busy) return;
      busy = true;
      log.add(`📱 asks: <code>GET /${path}</code> — “give me my ${path}”`);
      client.sub.textContent = 'waiting…';
      await SD.fly(stage, client, server, { label: 'GET /' + path });
      if (!alive()) return;
      if (down) {
        server.classList.add('bad-glow');
        await SD.sleep(1500); if (!alive()) return;
        server.classList.remove('bad-glow');
        client.sub.textContent = '❌ timeout';
        log.add('⏳ No answer ever came back. The app waits, gives up, and shows “Something went wrong”.', 'bad');
        busy = false;
        return;
      }
      server.classList.add('working'); server.sub.textContent = `finding ${path}…`;
      await SD.sleep(700); if (!alive()) return;
      server.classList.remove('working'); server.sub.textContent = '';
      await SD.fly(stage, server, client, { label: '200 OK', cls: 'ok' });
      if (!alive()) return;
      client.sub.textContent = answer;
      kit.flash(client);
      log.add(`🖥️ answers: <b>200 OK</b> + <code>${answer}</code>`, 'good');
      busy = false;
    }
    controls.append(
      kit.btn('👤 Ask for my profile', () => ask('profile', '{ name: "Asha" }'), 'primary'),
      kit.btn('📰 Ask for my feed', () => ask('feed', '[3 new posts]')),
      kit.toggle('Server is down', (v) => { down = v; server.classList.toggle('dead', v); server.sub.textContent = v ? 'OFF' : ''; }));
    log.add('Press a button: the client will ask, the server will answer.');
  };

  // =====================================================================
  // 2. DNS
  // =====================================================================
  SD.sims.dns = (root) => {
    const { controls, stage, footer } = kit.shell(root, 'dns-stage');
    const alive = SD.alive();
    const hops = {
      browser: kit.box('🌐', 'Browser memory'),
      resolver: kit.box('🏢', 'Resolver (ISP)'),
      root: kit.box('🌳', 'Root server'),
      tld: kit.box('🏷️', '.com server'),
      auth: kit.box('🏠', 'Site’s name server'),
    };
    Object.values(hops).forEach((b) => stage.append(b));
    const timer = kit.stat('Lookup time'), ipOut = kit.stat('Answer');
    const log = kit.log();
    footer.append(h('div', { class: 'stats' }, timer, ipOut), log);

    const browserCache = new Map(), resolverCache = new Map();
    let domain = 'shop.com', busy = false;
    const ipFor = (d) => { let n = 7; for (const c of d) n = (n * 31 + c.charCodeAt(0)) % 99991; return `${(n % 200) + 20}.${(n * 7) % 255}.${(n * 13) % 255}.${((n * 3) % 250) + 1}`; };
    const tld = () => domain.slice(domain.lastIndexOf('.'));
    function renderCaches() {
      hops.browser.sub.textContent = browserCache.size ? '📒 ' + [...browserCache.keys()].join(', ') : 'remembers: nothing';
      hops.resolver.sub.textContent = resolverCache.size ? '📒 ' + [...resolverCache.keys()].join(', ') : 'remembers: nothing';
      hops.tld.label.textContent = tld() + ' server';
      hops.auth.label.textContent = domain + '’s server';
    }
    const hop = async (a, b, label, cls) => { await SD.fly(stage, hops[a], hops[b], { label, ms: 650, cls }); return alive(); };

    async function lookup() {
      if (busy) return;
      busy = true;
      let t = 0;
      const ip = ipFor(domain);
      const add = (ms) => { t += ms; timer.set(t + ' ms'); };
      Object.values(hops).forEach((x) => x.classList.remove('hl'));
      const mark = (k) => hops[k].classList.add('hl');
      timer.set('0 ms'); ipOut.set('…');
      log.add(`🔎 Where is <b>${domain}</b>?`);
      mark('browser');
      if (browserCache.has(domain)) {
        ipOut.set(ip);
        log.add('⚡ The browser already remembers it. <b>0 ms</b> — nobody had to be asked!', 'good');
        busy = false; return;
      }
      log.add('🌐 Browser: “Not in my memory. Let me ask the resolver.”');
      if (!await hop('browser', 'resolver', domain + '?')) return;
      add(10); mark('resolver');
      if (resolverCache.has(domain)) {
        log.add('🏢 Resolver: “Someone asked me this a minute ago. I remember!”', 'good');
      } else {
        log.add('🏢 Resolver: “I don’t know either. I’ll start from the top.”');
        if (!await hop('resolver', 'root', 'who has ' + tld() + '?')) return; add(30); mark('root');
        log.add(`🌳 Root: “I don’t know ${domain}, but the ${tld()} server does. Ask it.”`);
        if (!await hop('root', 'resolver', 'ask ' + tld())) return; add(30);
        if (!await hop('resolver', 'tld', domain + '?')) return; add(30); mark('tld');
        log.add(`🏷️ ${tld()} server: “${domain} has its own name server. Ask that one.”`);
        if (!await hop('tld', 'resolver', 'ask them')) return; add(30);
        if (!await hop('resolver', 'auth', domain + '?')) return; add(40); mark('auth');
        log.add(`🏠 ${domain}’s server: “It’s <b>${ip}</b>.”`);
        if (!await hop('auth', 'resolver', ip, 'ok')) return; add(40);
        resolverCache.set(domain, ip);
      }
      if (!await hop('resolver', 'browser', ip, 'ok')) return; add(10);
      browserCache.set(domain, ip);
      renderCaches(); ipOut.set(ip);
      log.add(`✅ Got <b>${ip}</b> in <b>${t} ms</b>. Both now remember it — look it up again!`, 'good');
      busy = false;
    }

    controls.append(
      kit.pills([['shop.com', 'shop.com'], ['cats.io', 'cats.io'], ['news.org', 'news.org']], domain, (v) => { domain = v; renderCaches(); }),
      kit.btn('🔎 Look it up', lookup, 'primary'),
      kit.btn('🧹 Clear browser memory', () => { browserCache.clear(); renderCaches(); log.add('Browser memory cleared. The resolver still remembers, though.'); }),
      kit.btn('🧹 Clear all', () => { browserCache.clear(); resolverCache.clear(); renderCaches(); log.add('Everyone forgot everything.'); }));
    renderCaches();
  };

  // =====================================================================
  // 3. HTTP & APIs
  // =====================================================================
  SD.sims['http-api'] = (root) => {
    const { controls, stage, footer } = kit.shell(root, 'api-stage');
    const alive = SD.alive();
    let users = [{ id: 1, name: 'Asha' }, { id: 2, name: 'Ravi' }, { id: 3, name: 'Meera' }];
    let nextId = 4, method = 'GET', target = 'list', id = 1, busy = false, changed = null;
    const NEW = ['Kabir', 'Zoya', 'Dev', 'Tara', 'Ishaan', 'Neha', 'Arjun', 'Priya'];

    const reqCard = h('div', { class: 'req-card' });
    const server = kit.box('🖥️', 'Server');
    const table = h('table', { class: 'mini-table' });
    stage.append(
      h('div', null, h('div', { class: 'mini-title' }, '📱 Your request'), reqCard),
      wire(),
      h('div', { class: 'api-server' }, server, h('div', { class: 'mini-title' }, 'Server’s data'), table));
    const resCard = h('pre', { class: 'res-card' }, 'The answer will appear here.');
    const CODES = [['200', 'OK'], ['201', 'Created'], ['400', 'Bad request'], ['404', 'Not found'], ['405', 'Not allowed'], ['429', 'Too many requests'], ['500', 'Server broke']];
    const codes = h('div', { class: 'codes' }, CODES.map(([c, t]) => h('span', { class: 'code-chip c' + c[0], 'data-c': c }, h('b', null, c), ' ', t)));
    footer.append(h('div', { class: 'mini-title' }, '📨 Response'), resCard, codes);

    const idSel = h('select', { onchange: () => { id = +idSel.value; renderReq(); } }, [1, 2, 3, 4, 5, 6, 7].map((i) => h('option', { value: i }, 'id ' + i)));
    const idWrap = h('span', null, idSel);

    function meaning() {
      const one = target === 'one';
      return {
        GET: one ? `“give me user ${id}”` : '“give me all users”',
        POST: one ? '“create… at a fixed id?” (that’s not how POST works)' : '“create a new user”',
        PUT: one ? `“update user ${id}”` : '“replace ALL users?!”',
        DELETE: one ? `“delete user ${id}”` : '“delete EVERY user?!”',
      }[method];
    }
    function renderReq() {
      idWrap.style.display = target === 'one' ? '' : 'none';
      reqCard.innerHTML = '';
      reqCard.append(h('span', { class: 'method m-' + method }, method), target === 'one' ? `/users/${id}` : '/users', h('div', { class: 'means' }, 'means: ', meaning()));
    }
    function renderTable() {
      table.innerHTML = '';
      table.append(h('tr', null, h('th', null, 'id'), h('th', null, 'name')));
      users.forEach((u) => table.append(h('tr', { class: u.id === changed ? 'flash' : '' }, h('td', null, u.id), h('td', null, u.name))));
      if (!users.length) table.append(h('tr', null, h('td', { colspan: 2, class: 'null' }, 'no users left')));
    }
    function handle() {
      const one = target === 'one';
      const u = users.find((x) => x.id === id);
      changed = null;
      if (method === 'GET') {
        if (!one) return [200, users];
        return u ? [200, u] : [404, { error: `User ${id} does not exist` }];
      }
      if (method === 'POST') {
        if (one) return [400, { error: 'To create, use POST /users — the server picks the id' }];
        const nu = { id: nextId++, name: NEW[(nextId - 5) % NEW.length] };
        users.push(nu); changed = nu.id;
        return [201, nu];
      }
      if (method === 'PUT') {
        if (!one) return [405, { error: 'Replacing every user at once is not allowed' }];
        if (!u) return [404, { error: `User ${id} does not exist` }];
        u.name = u.name.endsWith('✨') ? u.name : u.name + ' ✨'; changed = u.id;
        return [200, u];
      }
      if (!one) return [405, { error: 'Deleting all users is blocked (phew!)' }];
      if (!u) return [404, { error: `User ${id} does not exist` }];
      users = users.filter((x) => x.id !== id);
      return [200, { deleted: id }];
    }
    async function send() {
      if (busy) return;
      busy = true;
      [...codes.children].forEach((c) => c.classList.remove('on'));
      resCard.textContent = '…';
      await SD.fly(stage, reqCard, server, { label: method + (target === 'one' ? ' /users/' + id : ' /users') });
      if (!alive()) return;
      server.classList.add('working');
      await SD.sleep(450); if (!alive()) return;
      server.classList.remove('working');
      const [code, body] = handle();
      renderTable();
      await SD.fly(stage, server, reqCard, { label: String(code), cls: code < 300 ? 'ok' : code < 500 ? 'warn' : 'bad' });
      if (!alive()) return;
      resCard.textContent = `HTTP ${code} ${CODES.find((c) => c[0] === String(code))[1]}\n\n${JSON.stringify(body, null, 2)}`;
      codes.querySelector(`[data-c="${code}"]`).classList.add('on');
      busy = false;
    }

    controls.append(
      kit.pills([['GET', 'GET'], ['POST', 'POST'], ['PUT', 'PUT'], ['DELETE', 'DELETE']], method, (v) => { method = v; renderReq(); }),
      kit.pills([['list', '/users'], ['one', '/users/:id']], target, (v) => { target = v; renderReq(); }),
      idWrap,
      kit.btn('Send ➤', send, 'primary'));
    renderReq(); renderTable();
  };

  // =====================================================================
  // 4. Vertical vs Horizontal scaling
  // =====================================================================
  SD.sims.scaling = (root) => {
    const { controls, stage } = kit.shell(root, 'scale-stage');
    const LEVELS = [100, 1000, 10000, 50000, 200000, 1000000, 5000000];
    const PER = 10000; // one normal server handles 10K users
    const SIZES = [
      { cap: 10000, name: 'Small', cost: 50, px: 44 },
      { cap: 50000, name: 'Medium', cost: 400, px: 62 },
      { cap: 200000, name: 'Large', cost: 2500, px: 82 },
      { cap: 1000000, name: 'Monster', cost: 20000, px: 104 },
    ];
    const fmt = (n) => (n >= 1e6 ? n / 1e6 + 'M' : n >= 1e3 ? n / 1e3 + 'K' : n);
    const money = (n) => '$' + n.toLocaleString() + '/month';
    let users = 1000, dead = false;
    const vP = h('div', { class: 'scale-panel' }), hP = h('div', { class: 'scale-panel' });
    stage.append(vP, hP);

    const bar = (load) => h('div', { class: 'bar' + (load > 1 ? ' hot' : load > 0.8 ? ' warm' : '') }, h('i', { style: { width: Math.min(100, load * 100) + '%' } }));
    function render() {
      // vertical
      const size = SIZES.find((x) => x.cap >= users);
      const big = size || SIZES[SIZES.length - 1];
      const vLoad = users / big.cap;
      let vStatus, vCls;
      if (dead) { vStatus = '💀 The only machine died → the whole site is DOWN for everyone.'; vCls = 'bad'; }
      else if (!size) { vStatus = '🔥 No bigger machine exists! The site is melting.'; vCls = 'bad'; }
      else { vStatus = '✅ Handling it.'; vCls = 'good'; }
      vP.innerHTML = '';
      vP.append(h('h4', null, '⬆️ Vertical: one BIGGER machine'),
        h('div', { class: 'machine-zone' }, h('span', { class: 'big-machine', style: { fontSize: big.px + 'px', filter: dead ? 'grayscale(1)' : '' } }, dead ? '💀' : vLoad > 1 ? '🔥' : '🖥️')),
        h('div', { class: 'small' }, `${big.name} machine · load ${Math.round(vLoad * 100)}%`), bar(dead ? 0 : vLoad),
        h('div', { class: 'small muted' }, 'Cost: ' + money(big.cost)),
        h('div', { class: 'status ' + vCls }, vStatus));
      // horizontal
      const n = Math.max(1, Math.ceil(users / (PER * 0.8))); // keep ~20% spare room on each
      const working = dead ? n - 1 : n;
      const hLoad = working ? users / (working * PER) : Infinity;
      let hStatus, hCls;
      if (working === 0) { hStatus = '💀 You only had 1 machine, and it died. (Add users to get more!)'; hCls = 'bad'; }
      else if (dead && hLoad > 1) { hStatus = `⚠️ 1 of ${n} died. The rest are a bit overloaded — just add one more.`; hCls = 'warn'; }
      else if (dead) { hStatus = `✅ 1 of ${n} died. The others pick up the work. Users barely notice.`; hCls = 'good'; }
      else { hStatus = `✅ ${n} normal machine${n > 1 ? 's' : ''} sharing the work. No ceiling.`; hCls = 'good'; }
      const shown = Math.min(n, 60);
      const zone = h('div', { class: 'machine-zone' });
      for (let i = 0; i < shown; i++) zone.append(h('span', { class: 'tiny-machine' }, dead && i === 0 ? '💀' : '🖥️'));
      if (n > shown) zone.append(h('span', { class: 'small muted' }, ` +${(n - shown).toLocaleString()} more`));
      hP.innerHTML = '';
      hP.append(h('h4', null, '➡️ Horizontal: MORE normal machines'), zone,
        h('div', { class: 'small' }, `${n.toLocaleString()} × Small · each at ${working ? Math.round(Math.min(hLoad, 9.99) * 100) : 0}%`), bar(working ? hLoad : 0),
        h('div', { class: 'small muted' }, 'Cost: ' + money(n * 50)),
        h('div', { class: 'status ' + hCls }, hStatus));
    }
    controls.append(
      kit.slider('👥 Users:', 0, LEVELS.length - 1, 1, 1, (v) => { users = LEVELS[v]; render(); }, (v) => fmt(LEVELS[v])),
      kit.toggle('💥 A machine dies', (v) => { dead = v; render(); }));
    render();
  };

  // =====================================================================
  // 5. Load balancer
  // =====================================================================
  SD.sims['load-balancer'] = (root) => {
    const { controls, stage, footer } = kit.shell(root, 'lb-stage');
    const alive = SD.alive();
    const clients = kit.box('👥', 'Users');
    const lb = kit.box('🚦', 'Load balancer');
    const col = h('div', { class: 'lb-servers' });
    stage.append(clients, wire(), lb, wire(), col);
    const log = kit.log();
    const sent = kit.stat('Requests'), wait = kit.stat('Avg wait (last 20)'), algoStat = kit.stat('Rule', 'Round robin');
    footer.append(h('div', { class: 'stats' }, sent, wait, algoStat), log);

    let algo = 'rr', rr = 0, total = 0, waits = [], auto = null;
    const servers = [
      { name: 'Server 1', ms: 800 },
      { name: 'Server 2', ms: 800 },
      { name: 'Server 3 🐢', ms: 2400 },
    ].map((x) => {
      const o = { ...x, el: kit.box('🖥️', x.name, 'clickable'), active: 0, handled: 0, up: true, busyUntil: 0 };
      o.dots = h('div', { class: 'dots' });
      o.el.append(o.dots);
      o.el.title = 'Click to kill / revive this server';
      o.el.addEventListener('click', () => {
        o.up = !o.up;
        o.el.classList.toggle('dead', !o.up);
        log.add(o.up ? `✅ ${o.name} is back. Health check passes → it gets traffic again.` : `💀 ${o.name} died. Health check fails → the load balancer stops sending to it.`, o.up ? 'good' : 'bad');
        render(o);
      });
      col.append(o.el);
      return o;
    });
    function render(o) {
      o.el.sub.textContent = o.up ? `${o.ms / 1000}s per job · ✓ ${o.handled} done` : 'DOWN — click to revive';
      o.dots.textContent = o.active ? '▮'.repeat(Math.min(o.active, 24)) + (o.active > 24 ? '+' : '') + ` ${o.active} in line` : '';
    }
    servers.forEach(render);

    function pick() {
      const ups = servers.filter((x) => x.up);
      if (!ups.length) return null;
      if (algo === 'rr') return ups[rr++ % ups.length];
      if (algo === 'random') return ups[Math.floor(Math.random() * ups.length)];
      const min = Math.min(...ups.map((x) => x.active));
      const best = ups.filter((x) => x.active === min);
      return best[rr++ % best.length];
    }
    async function send() {
      total++; sent.set(total);
      await SD.fly(stage, clients, lb, { ms: 300, cls: 'small' });
      if (!alive()) return;
      const sv = pick();
      if (!sv) { log.add('🚫 No healthy servers left! Users get <b>503 Service Unavailable</b>.', 'bad'); return; }
      await SD.fly(stage, lb, sv.el, { ms: 380, cls: 'small' });
      if (!alive()) return;
      const now = performance.now();
      const start = Math.max(now, sv.busyUntil);
      sv.busyUntil = start + sv.ms;
      const w = sv.busyUntil - now;
      sv.active++; render(sv);
      SD.after(() => {
        sv.active--; sv.handled++; render(sv);
        waits.push(w); if (waits.length > 20) waits.shift();
        wait.set((waits.reduce((a, b) => a + b, 0) / waits.length / 1000).toFixed(1) + 's');
      }, w);
    }
    const NAMES = { rr: 'Round robin', lc: 'Least connections', random: 'Random' };
    controls.append(
      kit.pills([['rr', '🔁 Round robin'], ['lc', '🪶 Least connections'], ['random', '🎲 Random']], algo, (v) => {
        algo = v; algoStat.set(NAMES[v]); waits = []; wait.set('–');
        log.add(`Rule changed to <b>${NAMES[v]}</b>.`);
      }),
      kit.btn('Send 1', send),
      kit.btn('Send 10 at once', () => { for (let i = 0; i < 10; i++) SD.after(send, i * 90); }),
      kit.toggle('Auto traffic', (v) => {
        if (v) auto = SD.every(send, 450); else { clearInterval(auto); auto = null; }
      }));
    log.add('Tip: Server 3 is 3× slower. Click any server to kill it.');
  };

  // =====================================================================
  // 6. Stateless servers
  // =====================================================================
  SD.sims.stateless = (root) => {
    const { controls, stage, footer } = kit.shell(root, 'sl-stage');
    const alive = SD.alive();
    let mode = 'memory', rr = 0, busy = false;
    const user = kit.box('👤', 'You (Asha)');
    const lb = kit.box('🚦', 'Load balancer');
    const A = { name: 'Server A', el: kit.box('🖥️', 'Server A'), mem: null };
    const B = { name: 'Server B', el: kit.box('🖥️', 'Server B'), mem: null };
    const store = { el: kit.box('🧠', 'Shared store (Redis)'), mem: null };
    stage.append(user, wire(), lb, wire(), h('div', { class: 'col' }, A.el, B.el), store.el);
    const log = kit.log();
    footer.append(log);

    const fmtSess = (m) => (m ? `🔑 Asha · 🛒 ${m.cart.join('') || 'empty'}` : 'empty');
    function render() {
      [A, B].forEach((sv) => { sv.el.sub.textContent = mode === 'memory' ? 'memory: ' + fmtSess(sv.mem) : 'remembers nothing ✨'; });
      store.el.classList.toggle('faded', mode === 'memory');
      store.el.sub.textContent = mode === 'memory' ? '(not used)' : fmtSess(store.mem);
    }
    async function act(kind) {
      if (busy) return;
      busy = true;
      const sv = [A, B][rr++ % 2];
      const label = { login: 'log in', cart: 'view cart', add: 'add 🍕' }[kind];
      await SD.fly(stage, user, lb, { ms: 350, label }); if (!alive()) return;
      await SD.fly(stage, lb, sv.el, { ms: 400, label }); if (!alive()) return;
      sv.el.classList.add('hl');
      let session;
      if (mode === 'shared') {
        await SD.fly(stage, sv.el, store.el, { ms: 350, label: 'who is this?' }); if (!alive()) return;
        session = store.mem;
        await SD.fly(stage, store.el, sv.el, { ms: 350, label: session ? 'Asha ✓' : 'unknown', cls: session ? 'ok' : 'warn' }); if (!alive()) return;
      } else session = sv.mem;

      let reply, type = 'good';
      if (kind === 'login') {
        const fresh = { cart: [] };
        if (mode === 'shared') store.mem = fresh; else sv.mem = fresh;
        reply = `${sv.name}: “Welcome, Asha! 👋”`;
      } else if (!session) {
        reply = `${sv.name}: “😕 Who are you? Please log in.”`;
        type = 'bad';
      } else if (kind === 'cart') {
        reply = `${sv.name}: “Your cart: ${session.cart.join(' ') || 'empty'}”`;
      } else {
        session.cart.push('🍕');
        reply = `${sv.name}: “Added 🍕! Cart: ${session.cart.join(' ')}”`;
      }
      render();
      await SD.fly(stage, sv.el, user, { ms: 600, cls: type === 'bad' ? 'bad' : 'ok', label: type === 'bad' ? '401' : '200' });
      if (!alive()) return;
      sv.el.classList.remove('hl');
      log.add(`🚦 sent you to <b>${sv.name}</b> → ${reply}`, type);
      if (type === 'bad' && mode === 'memory') log.add('Why? Your login was saved inside the <b>other</b> server’s memory. This one has never seen you. Try the <b>Shared store</b> mode.', 'warn');
      busy = false;
    }
    controls.append(
      kit.pills([['memory', '💾 Session in server memory'], ['shared', '🧠 Session in shared store']], mode, (v) => {
        mode = v; A.mem = B.mem = store.mem = null; rr = 0; render(); log.clear();
        log.add(v === 'memory' ? 'Each server keeps logins in its own memory.' : 'Servers keep nothing. Logins live in the shared store.');
      }),
      kit.btn('1. 🔑 Log in', () => act('login'), 'primary'),
      kit.btn('2. 🛒 View cart', () => act('cart')),
      kit.btn('3. 🍕 Add to cart', () => act('add')));
    render();
    log.add('The load balancer takes turns: A, B, A, B… Log in, then view your cart.');
  };

  // =====================================================================
  // 7. Caching
  // =====================================================================
  SD.sims.caching = (root) => {
    const { controls, stage, footer } = kit.shell(root, 'cache-stage');
    const alive = SD.alive();
    const ITEMS = { cat: '🐱', dog: '🐶', fox: '🦊', panda: '🐼', frog: '🐸', owl: '🦉' };
    const CAP = 3;
    const db = Object.fromEntries(Object.keys(ITEMS).map((k) => [k, 1]));
    let cache = []; // most recently used first
    let hits = 0, misses = 0, totalMs = 0, busy = false, invalidate = false;

    const app = kit.box('🖥️', 'App server');
    const slots = h('div', { class: 'slots' });
    const cacheEl = h('div', { class: 'cache-box' }, h('div', { class: 'mini-title' }, '⚡ Cache — fast, holds only 3'), slots);
    const dbList = h('div', { class: 'db-list' });
    const dbEl = h('div', { class: 'db-box' }, h('div', { class: 'mini-title' }, '🗄️ Database — slow, has all'), dbList);
    stage.append(app, wire(), cacheEl, wire(), dbEl);

    const sHit = kit.stat('Hits', '0'), sMiss = kit.stat('Misses', '0'), sRate = kit.stat('Hit rate', '–'), sAvg = kit.stat('Avg time', '–');
    const log = kit.log();
    footer.append(h('div', { class: 'stats' }, sHit, sMiss, sRate, sAvg), log);

    function render(flashKey) {
      slots.innerHTML = '';
      for (let i = 0; i < CAP; i++) {
        const it = cache[i];
        if (!it) { slots.append(h('div', { class: 'slot' }, h('div', { class: 'tag' }, 'empty'))); continue; }
        const stale = it.v < db[it.k];
        const el = h('div', { class: 'slot full' + (stale ? ' stale' : '') },
          h('div', { class: 'e' }, ITEMS[it.k]),
          h('div', { class: 'v' }, `v${it.v}${stale ? ' ⚠️ old' : ''}`),
          h('div', { class: 'tag' }, i === 0 ? 'newest' : i === CAP - 1 ? 'next to go' : ''));
        if (it.k === flashKey) kit.flash(el);
        slots.append(el);
      }
      dbList.innerHTML = '';
      for (const k in ITEMS) dbList.append(h('span', { class: 'db-item' }, ITEMS[k], ' ', h('b', null, 'v' + db[k])));
      sHit.set(hits); sMiss.set(misses);
      if (hits + misses) { sRate.set(Math.round((hits / (hits + misses)) * 100) + '%'); sAvg.set(Math.round(totalMs / (hits + misses)) + ' ms'); }
    }

    async function read(k) {
      if (busy) return;
      busy = true;
      const e = ITEMS[k];
      await SD.fly(stage, app, cacheEl, { label: e + '?', ms: 400 }); if (!alive()) return;
      const i = cache.findIndex((c) => c.k === k);
      if (i >= 0) {
        const it = cache.splice(i, 1)[0];
        cache.unshift(it);
        hits++; totalMs += 5;
        render(k);
        await SD.fly(stage, cacheEl, app, { label: e, cls: 'ok', ms: 400 }); if (!alive()) return;
        log.add(`✅ <b>HIT</b> — ${e} was in the cache. 5 ms.`, 'good');
        if (it.v < db[k]) log.add(`⚠️ …but it’s <b>stale</b>: cache has v${it.v}, the database has v${db[k]}. The user sees old data!`, 'bad');
      } else {
        misses++; totalMs += 200;
        log.add(`❌ <b>MISS</b> — ${e} not in cache. Going to the slow database…`, 'warn');
        await SD.fly(stage, cacheEl, dbEl, { label: e + '?', ms: 500, cls: 'warn' }); if (!alive()) return;
        dbEl.classList.add('working');
        await SD.sleep(700); if (!alive()) return;
        dbEl.classList.remove('working');
        await SD.fly(stage, dbEl, cacheEl, { label: e, ms: 500 }); if (!alive()) return;
        cache.unshift({ k, v: db[k] });
        if (cache.length > CAP) {
          const out = cache.pop();
          log.add(`👋 Cache full → kicked out ${ITEMS[out.k]} (the <b>least recently used</b>).`);
        }
        render(k);
        await SD.fly(stage, cacheEl, app, { label: e, cls: 'ok', ms: 400 }); if (!alive()) return;
        log.add(`Saved a copy of ${e} in the cache. 200 ms this time — next time 5 ms.`);
      }
      busy = false;
    }
    const editSel = h('select', null, Object.entries(ITEMS).map(([k, e]) => h('option', { value: k }, e)));
    function edit() {
      const k = editSel.value;
      db[k]++;
      if (invalidate && cache.some((c) => c.k === k)) {
        cache = cache.filter((c) => c.k !== k);
        log.add(`✏️ ${ITEMS[k]} updated to v${db[k]} → 🧹 its cache copy was <b>deleted</b>, so the next read gets fresh data.`, 'good');
      } else if (cache.some((c) => c.k === k)) {
        log.add(`✏️ ${ITEMS[k]} updated to v${db[k]} in the database… but the cache still holds the old one!`, 'warn');
      } else log.add(`✏️ ${ITEMS[k]} updated to v${db[k]} in the database.`);
      render();
    }
    controls.append(
      h('div', { class: 'item-btns' }, Object.entries(ITEMS).map(([k, e]) => kit.btn(e, () => read(k)))),
      h('span', { class: 'small muted' }, '← read a profile'),
      h('span', { style: { display: 'inline-flex', gap: '6px', alignItems: 'center' } }, editSel, kit.btn('✏️ Edit in DB', edit)),
      kit.toggle('Delete cache copy on edit', (v) => { invalidate = v; }));
    render();
  };

  // =====================================================================
  // 8. CDN
  // =====================================================================
  SD.sims.cdn = (root) => {
    const { controls, stage, footer } = kit.shell(root, 'cdn-stage');
    const alive = SD.alive();
    let cdnOn = false, busy = false;
    const origin = { x: 19, y: 46 };
    const CITIES = [
      { name: 'New York', flag: '🇺🇸', x: 27, y: 20, ms: 15 },
      { name: 'London', flag: '🇬🇧', x: 50, y: 18, ms: 80 },
      { name: 'São Paulo', flag: '🇧🇷', x: 36, y: 76, ms: 120 },
      { name: 'Mumbai', flag: '🇮🇳', x: 68, y: 50, ms: 210 },
      { name: 'Tokyo', flag: '🇯🇵', x: 86, y: 30, ms: 160 },
      { name: 'Sydney', flag: '🇦🇺', x: 86, y: 80, ms: 230 },
    ];
    const pos = (el, x, y) => { el.style.left = x + '%'; el.style.top = y + '%'; return el; };
    const originEl = pos(h('div', { class: 'pin origin' }, h('div', { class: 'o' }, '🏠 Origin server (USA)')), origin.x, origin.y);
    stage.append(originEl);
    CITIES.forEach((c) => {
      c.lat = h('div', { class: 'lat' });
      c.btn = h('button', { type: 'button', onclick: () => load(c) }, c.flag, ' ', c.name);
      c.el = pos(h('div', { class: 'pin' }, c.btn, c.lat), c.x, c.y);
      c.edge = pos(h('div', { class: 'edge-pin off' }, '📦 edge'), c.x + 7, c.y + 9);
      c.cached = false;
      stage.append(c.el, c.edge);
    });
    const log = kit.log();
    const last = kit.stat('Last load');
    footer.append(h('div', { class: 'stats' }, last), log);

    function renderEdges() {
      CITIES.forEach((c) => {
        c.edge.classList.toggle('off', !cdnOn);
        c.edge.textContent = c.cached ? '📦 edge: 🖼️ copy' : '📦 edge: empty';
      });
    }
    async function load(c) {
      if (busy) return;
      busy = true;
      let ms;
      const slow = (x) => 300 + x * 4; // animation time grows with real distance
      if (!cdnOn) {
        await SD.fly(stage, c.el, originEl, { label: '🖼️?', ms: slow(c.ms) }); if (!alive()) return;
        await SD.fly(stage, originEl, c.el, { label: '🖼️', ms: slow(c.ms), cls: 'ok' }); if (!alive()) return;
        ms = c.ms * 2 + 20;
        log.add(`${c.flag} ${c.name}: image came all the way from the USA → <b>${ms} ms</b>`, ms > 200 ? 'bad' : '');
      } else {
        await SD.fly(stage, c.el, c.edge, { label: '🖼️?', ms: 300 }); if (!alive()) return;
        if (c.cached) {
          await SD.fly(stage, c.edge, c.el, { label: '🖼️', ms: 300, cls: 'ok' }); if (!alive()) return;
          ms = 20;
          log.add(`${c.flag} ${c.name}: the nearby edge had a copy → <b>${ms} ms</b> ⚡`, 'good');
        } else {
          await SD.fly(stage, c.edge, originEl, { label: 'miss', ms: slow(c.ms), cls: 'warn' }); if (!alive()) return;
          await SD.fly(stage, originEl, c.edge, { label: '🖼️', ms: slow(c.ms) }); if (!alive()) return;
          c.cached = true; renderEdges();
          await SD.fly(stage, c.edge, c.el, { label: '🖼️', ms: 300, cls: 'ok' }); if (!alive()) return;
          ms = c.ms * 2 + 40;
          log.add(`${c.flag} ${c.name}: edge was empty (miss) → fetched from origin and <b>kept a copy</b>. ${ms} ms. Try again!`, 'warn');
        }
      }
      c.lat.textContent = ms + ' ms';
      c.lat.className = 'lat ' + (ms <= 40 ? 'fast' : ms > 200 ? 'slow' : '');
      last.set(`${c.flag} ${ms} ms`);
      busy = false;
    }
    controls.append(
      kit.toggle('🌍 CDN on', (v) => { cdnOn = v; renderEdges(); log.add(v ? 'CDN on: every city now has a nearby edge server.' : 'CDN off: everything comes from the USA.'); }),
      kit.btn('🧹 Purge CDN', () => { CITIES.forEach((c) => { c.cached = false; }); renderEdges(); log.add('All edges dropped their copies (purge).'); }),
      h('span', { class: 'small muted' }, 'Click a city to load cat.jpg 🐱'));
    renderEdges();
  };
})(window.SD);
