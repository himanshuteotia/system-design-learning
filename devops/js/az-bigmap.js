// The big picture: one clickable reference architecture that every Azure lesson plugs into,
// with guided walkthroughs (a user request, a code deployment, governance).
(function (SD) {
  'use strict';
  const { h, s, kit } = SD;

  const NODES = {
    user: { x: 60, y: 300, e: '👥', l: 'Users', t: 'People (and other systems) on the internet. Everything below exists to answer them quickly, safely and cheaply.', lesson: 'az-lb' },
    fd: { x: 200, y: 300, e: '🚪', l: 'Front Door + WAF', w: 130, t: 'Global entry point: TLS at the edge, CDN caching, a web application firewall, and routing to the nearest healthy region.', lesson: 'az-lb' },
    entra: { x: 200, y: 80, e: '🪪', l: 'Entra ID', t: 'The identity provider for people, pipelines and apps. Managed identities and OIDC federation mean no stored secrets.', lesson: 'az-identity' },
    pipe: { x: 60, y: 80, e: '🔁', l: 'Pipeline', t: 'Azure Pipelines or GitHub Actions: builds one artifact, deploys infrastructure (Bicep) and code through environments with approvals.', lesson: 'az-yaml-pipeline' },
    acr: { x: 60, y: 180, e: '📦', l: 'ACR', t: 'Container registry: the pipeline pushes images tagged with the commit SHA; compute pulls them with a managed identity.', lesson: 'az-containers' },
    app: { x: 420, y: 230, e: '🌐', l: 'App Service / Container Apps', w: 190, t: 'Where the code runs: a managed web host (App Service) or serverless containers (Container Apps), scaled automatically, with slots or revisions for safe releases.', lesson: 'az-appservice' },
    fn: { x: 420, y: 370, e: '⚡', l: 'Functions', t: 'Event-driven glue: reacts to queue messages, blob uploads and timers; scales to zero.', lesson: 'az-functions' },
    sql: { x: 680, y: 190, e: '🗄️', l: 'Azure SQL / Postgres', w: 150, t: 'Managed relational database with automatic backups, point-in-time restore and zone redundancy; reached over a private endpoint with Entra auth.', lesson: 'az-databases' },
    redis: { x: 680, y: 290, e: '⚡', l: 'Redis cache', t: 'In-memory cache for hot reads and sessions, so scaled-out instances share state.', lesson: 'az-databases' },
    sb: { x: 680, y: 390, e: '📬', l: 'Service Bus', t: 'Queues and topics decouple services and absorb bursts; failures go to dead-letter queues.', lesson: 'az-messaging' },
    blob: { x: 850, y: 290, e: '🧺', l: 'Blob Storage', t: 'Files, images, backups and logs — zone- or geo-redundant, tiered by access frequency.', lesson: 'az-storage' },
    kv: { x: 420, y: 90, e: '🔐', l: 'Key Vault', t: 'The only copy of unavoidable secrets and certificates; apps read them with their managed identity.', lesson: 'az-keyvault' },
    mon: { x: 850, y: 90, e: '📈', l: 'Monitor + App Insights', w: 170, t: 'Metrics, logs and traces from everything; alerts page the on-call via action groups.', lesson: 'az-monitor' },
    policy: { x: 850, y: 460, e: '📏', l: 'Policy + RBAC', w: 130, t: 'Guardrails evaluated by Resource Manager on every change: who may act (RBAC) and what is allowed (Policy).', lesson: 'az-governance' },
  };
  // outer box first so the inner one draws on top
  const GROUPS = [
    { x: 20, y: 20, w: 920, h: 500, l: 'Subscription (prod) · resource groups', cat: 'basics' },
    { x: 330, y: 150, w: 600, h: 290, l: 'VNet · private endpoints · NSGs', cat: 'speed' },
  ];
  const EDGES = [['user', 'fd'], ['fd', 'app'], ['app', 'sql'], ['app', 'redis'], ['app', 'sb'], ['sb', 'fn'], ['fn', 'blob'], ['app', 'blob'], ['app', 'kv'], ['pipe', 'acr'], ['acr', 'app'], ['pipe', 'entra'], ['pipe', 'app'], ['app', 'mon'], ['fn', 'mon'], ['sql', 'mon'], ['entra', 'app'], ['entra', 'kv']];

  const WALKS = {
    request: { n: '🙋 A user request', steps: [
      ['user', 'fd', 'The user opens https://shop.com. DNS points at Front Door, which terminates TLS at the nearest edge, runs WAF rules and serves cached static files directly.'],
      ['fd', 'app', 'The dynamic request goes to the closest healthy region’s App Service / Container Apps, which load-balances across its instances.'],
      ['app', 'kv', 'At startup the app fetched its settings; secrets came from Key Vault via the app’s managed identity — no password in config.'],
      ['app', 'redis', 'The app checks Redis for the product page. Cache hit → respond in milliseconds.'],
      ['app', 'sql', 'Cache miss → query Azure SQL over the private endpoint, signed in with the managed identity; then populate the cache.'],
      ['app', 'sb', 'The user places an order: the API writes it, drops an OrderPlaced message on a Service Bus topic and responds immediately.'],
      ['sb', 'fn', 'A Function picks up the message, generates the invoice PDF…'],
      ['fn', 'blob', '…stores it in Blob Storage, and emails a link. If anything fails, the message retries and eventually dead-letters for a human.'],
      ['app', 'mon', 'Every hop emitted telemetry to Application Insights; an alert fires if the 5xx rate climbs.'],
    ] },
    deploy: { n: '🚀 A code deployment', steps: [
      ['pipe', 'entra', 'A developer merges to main. The pipeline signs in to Azure with workload identity federation (OIDC): a short-lived token, nothing stored.'],
      ['pipe', 'acr', 'Build stage: tests run, the container image is built and pushed to ACR tagged with the commit SHA.'],
      ['pipe', 'app', 'Infra step: Bicep deploys any changed infrastructure (idempotent). Then the new image goes to the staging slot / a new revision in dev.'],
      ['app', 'mon', 'Smoke tests hit /health; the pipeline checks App Insights shows no new errors.'],
      ['pipe', 'app', 'Prod stage waits for an approval, deploys to staging, warms it up, then swaps. Rollback is one swap back.'],
      ['policy', 'app', 'Every resource change on the way passed RBAC and Policy checks in Resource Manager — the pipeline’s identity only has Contributor on its own resource groups.'],
    ] },
    govern: { n: '📏 Governance & operations', steps: [
      ['policy', 'app', 'Azure Policy at the management group: allowed regions, required tags, diagnostics switched on, no public storage. Non-compliant deployments are denied.'],
      ['entra', 'app', 'RBAC: developers are Contributor on dev resource groups; prod is deployed only by the pipeline identity; humans get Reader (and PIM for emergencies).'],
      ['app', 'sql', 'Private endpoints and NSGs keep data services off the internet; the WAF guards the one public door.'],
      ['app', 'mon', 'Diagnostic settings send every resource’s logs to Log Analytics; budgets and cost alerts watch the spend.'],
      ['sql', 'blob', 'Backups: SQL point-in-time restore plus geo-redundant blobs; failover is rehearsed with a DR drill.'],
    ] },
  };

  SD.pages.map = (app) => {
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🗺️ The big picture'),
      h('p', { class: 'lead' }, 'One reference architecture that every lesson plugs into. Click any box to learn what it does and jump to its lesson, or play a walkthrough to watch a request, a deployment or governance flow through the whole system.')));
    const W = 960, H = 540;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'bigmap' });
    const gG = s('g'), gE = s('g'), gN = s('g');
    svg.append(gG, gE, gN);
    GROUPS.forEach((g) => gG.append(s('g', { class: 'grp', 'data-cat': g.cat }, s('rect', { x: g.x, y: g.y, width: g.w, height: g.h, rx: 18 }), s('text', { x: g.x + 12, y: g.y + 18 }, g.l))));
    const edgeEls = EDGES.map(([a, b]) => { const A = NODES[a], B = NODES[b]; const el = s('line', { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: 'medge' }); gE.append(el); return { a, b, el }; });
    const nodeEls = {};
    Object.entries(NODES).forEach(([id, n]) => {
      const w = n.w || 110, hh = 54;
      const g = s('g', { class: 'mnode', transform: `translate(${n.x},${n.y})`, tabindex: 0 }, s('rect', { x: -w / 2, y: -hh / 2, width: w, height: hh, rx: 12 }), s('text', { class: 'emo', y: -4 }, n.e), s('text', { y: 17 }, n.l));
      g.addEventListener('click', () => pick(id));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter') pick(id); });
      gN.append(g); nodeEls[id] = g;
    });
    const side = h('div', { class: 'card map-side' });
    app.append(h('div', { class: 'map-wrap' }, h('div', { class: 'card', style: { padding: '10px' } }, svg), side));
    const legend = h('div', { class: 'section' }, h('div', { class: 'section-title' }, '🧭 Walkthroughs'), h('div', { class: 'w-row' }, Object.entries(WALKS).map(([k, w]) => kit.btn(w.n, () => walk(k), 'primary'))));
    app.append(legend);

    let walkKey = null, stepI = 0;
    function light(a, b) {
      Object.entries(nodeEls).forEach(([id, g]) => { g.classList.toggle('on', id === a || id === b); g.classList.toggle('dim', !!(a || b) && id !== a && id !== b); });
      edgeEls.forEach((e) => { const on = (e.a === a && e.b === b) || (e.a === b && e.b === a); e.el.classList.toggle('on', on); e.el.classList.toggle('dim', !!(a || b) && !on); });
    }
    function pick(id) {
      walkKey = null;
      const n = NODES[id];
      light(id, null);
      edgeEls.forEach((e) => { const touch = e.a === id || e.b === id; e.el.classList.toggle('on', touch); e.el.classList.toggle('dim', !touch); });
      Object.entries(nodeEls).forEach(([k, g]) => g.classList.toggle('dim', k !== id && !edgeEls.some((e) => (e.a === id && e.b === k) || (e.b === id && e.a === k))));
      side.innerHTML = '';
      side.append(h('div', { class: 'mini-title' }, 'Component'), h('h3', null, n.e, ' ', n.l), h('p', null, n.t),
        h('p', { class: 'small muted' }, 'Talks to: ', edgeEls.filter((e) => e.a === id || e.b === id).map((e) => NODES[e.a === id ? e.b : e.a].l).join(', ')),
        n.lesson ? h('a', { class: 'btn primary', href: '#/l/' + n.lesson }, 'Open the lesson →') : null);
    }
    function walk(k) {
      walkKey = k; stepI = 0; show();
    }
    function show() {
      const w = WALKS[walkKey];
      const [a, b, text] = w.steps[stepI];
      light(a, b);
      side.innerHTML = '';
      side.append(h('div', { class: 'mini-title' }, w.n, ` · step ${stepI + 1} / ${w.steps.length}`), h('h3', null, NODES[a].e, ' ', NODES[a].l, ' → ', NODES[b].e, ' ', NODES[b].l), h('p', null, text),
        h('div', { class: 'w-row' }, kit.btn('←', () => { stepI = Math.max(0, stepI - 1); show(); }), kit.btn(stepI === w.steps.length - 1 ? 'Done ✓' : 'Next →', () => { if (stepI < w.steps.length - 1) { stepI++; show(); } else { walkKey = null; intro(); } }, 'primary'), h('a', { class: 'btn', href: '#/l/' + NODES[b].lesson }, 'lesson')),
        h('div', { class: 'map-steps' }, w.steps.map((st, i) => h('button', { type: 'button', class: 'map-step' + (i === stepI ? ' on' : ''), onclick: () => { stepI = i; show(); } }, `${i + 1}. ${NODES[st[0]].l} → ${NODES[st[1]].l}`))));
    }
    function intro() {
      light(null, null);
      edgeEls.forEach((e) => { e.el.classList.remove('on', 'dim'); });
      side.innerHTML = '';
      side.append(h('div', { class: 'mini-title' }, 'How to read this'), h('p', null, 'Boxes are Azure services; lines are who talks to whom. The dashed outer box is a subscription; the inner one is a private virtual network — data services inside it are reachable only through private endpoints.'),
        h('p', null, 'Click a box, or start a walkthrough:'), h('div', { class: 'map-steps' }, Object.entries(WALKS).map(([k, w]) => h('button', { type: 'button', class: 'map-step', onclick: () => walk(k) }, w.n))));
    }
    intro();
  };
})(window.SD);
