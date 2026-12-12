// Azure playgrounds, part 2: a pipeline run, deployment slots, a compute picker, and a composite SLA calculator.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.widgets;

  // ------------------------------------------------------------------
  // A CI/CD pipeline run: build → dev → (approval) → prod
  // ------------------------------------------------------------------
  W.pipeline = (root) => {
    const STAGES = [
      { n: '🔨 Build & test', steps: ['Checkout code', 'Install dependencies', 'Compile / bundle', 'Run unit tests', 'Publish artifact drop.zip'] },
      { n: '🧪 Deploy → Dev', steps: ['Download artifact', 'Deploy to app-shop-dev', 'Smoke test /health'] },
      { n: '🚀 Deploy → Prod', steps: ['Approval check', 'Deploy to staging slot', 'Warm up + smoke test', 'Swap staging → production'] },
    ];
    let breakTests = false, needApproval = true, running = false, runNo = 0, approve = null;
    const alive = SD.alive();
    const stagesEl = h('div', { class: 'pl-stages' });
    const log = kit.log();
    const gate = h('div', { class: 'w-row' });
    const runBtn = kit.btn('▶ Push a commit to main', () => run(), 'primary');
    root.append(h('div', { class: 'sim-controls' }, runBtn, kit.toggle('💥 Break a unit test', (v) => { breakTests = v; }), kit.toggle('🛂 Require approval for Prod', (v) => { needApproval = v; }, true)),
      stagesEl, h('div', { style: { height: '10px' } }), gate, h('div', { class: 'sim-footer' }, log));
    const st = STAGES.map(() => ({ s: '', steps: [] }));
    function draw() {
      stagesEl.innerHTML = '';
      STAGES.forEach((S, i) => stagesEl.append(h('div', { class: 'pl-stage ' + st[i].s },
        h('h4', null, S.n, h('span', { class: 'muted small', style: { marginLeft: 'auto' } }, { run: '⏳', ok: '✅', fail: '❌', wait: '⏸️', skip: '⏭️' }[st[i].s] || '')),
        S.steps.map((x, j) => h('div', { class: 'pl-step ' + (st[i].steps[j] || '') }, h('span', null, { ok: '✔', run: '●', fail: '✖' }[st[i].steps[j]] || '○'), x)))));
    }
    const wait = (ms) => SD.sleep(ms);
    async function run() {
      if (running) return;
      running = true; runBtn.disabled = true; const me = ++runNo;
      st.forEach((x) => { x.s = ''; x.steps = []; });
      gate.innerHTML = ''; log.clear();
      const sha = Math.random().toString(16).slice(2, 9);
      log.add(`Commit <code>${sha}</code> pushed to <b>main</b> → trigger fired, a hosted agent picked up the job.`);
      draw();
      const ok = () => alive() && me === runNo;
      for (let i = 0; i < STAGES.length; i++) {
        st[i].s = 'run'; draw();
        for (let j = 0; j < STAGES[i].steps.length; j++) {
          if (!ok()) return;
          st[i].steps[j] = 'run'; draw();
          if (i === 2 && j === 0) {
            if (needApproval) {
              st[i].s = 'wait'; draw();
              log.add('⏸️ <b>Prod</b> environment has an approval check — waiting for a human.', 'warn');
              const yes = await new Promise((res) => { approve = res; gate.append(kit.btn('✅ Approve', () => res(true), 'good'), kit.btn('🚫 Reject', () => res(false), 'bad'), h('span', { class: 'muted small' }, 'The pipeline is paused here — no agent is used while it waits.')); });
              gate.innerHTML = '';
              if (!ok()) return;
              if (!yes) { st[i].steps[j] = 'fail'; st[i].s = 'skip'; draw(); log.add('🚫 Rejected. Prod never changed; Dev keeps the new build for more testing.', 'bad'); return end(); }
              log.add('✅ Approved — continuing to Prod.', 'good');
              st[i].s = 'run';
            }
          } else await wait(420);
          if (!ok()) return;
          if (i === 0 && j === 3 && breakTests) {
            st[i].steps[j] = 'fail'; st[i].s = 'fail'; st[1].s = st[2].s = 'skip'; draw();
            log.add('❌ <b>3 passed, 1 failed</b> — the build stage fails, so later stages are skipped. Broken code never reaches any environment.', 'bad');
            return end();
          }
          st[i].steps[j] = 'ok'; draw();
        }
        st[i].s = 'ok'; draw();
        log.add(['🔨 Build passed. The <b>same</b> artifact (drop.zip) will now go to every environment.', '🧪 Dev is updated and its smoke test is green.', '🚀 Swapped — Prod runs the new version with zero downtime. The old one waits in staging for an instant rollback.'][i], 'good');
      }
      end();
    }
    function end() { running = false; runBtn.disabled = false; approve = null; }
    SD.onLeave(() => { if (approve) approve(false); });
    draw();
  };

  // ------------------------------------------------------------------
  // App Service deployment slots: deploy → test → swap → rollback
  // ------------------------------------------------------------------
  W.slots = (root) => {
    let prod = 'v1', stage = null, bug = false, pct = 0, swapped = false;
    const pBox = h('div'), sBox = h('div'), users = h('div', { class: 'users' });
    const note = h('div', { class: 'w-note' });
    const deployB = kit.btn('📦 Deploy v2 to staging', () => { stage = 'v2'; swapped = false; say(`v2 is running at <code>app-shop-staging.azurewebsites.net</code>. Test it there — real users still get ${prod}.`); draw(); });
    const swapB = kit.btn('🔁 Swap staging ↔ production', () => {
      [prod, stage] = [stage, prod]; swapped = !swapped; pct = 0; slider.querySelector('input').value = 0; slider.querySelector('b').textContent = '0%';
      if (prod === 'v2' && bug) say('😱 v2 is in production and it’s broken — users are getting errors. Hit <b>Swap</b> again to roll back: v1 is still warm in staging, so it takes seconds.', 'bad');
      else if (prod === 'v2') say('✅ Swapped. Azure warmed v2 up first, then flipped the routing — no restart, no downtime. v1 now sits in staging: rollback is one more swap.', 'good');
      else say('↩️ Rolled back. v1 is serving again. Fix the bug, deploy to staging, test, swap again.', 'warn');
      draw();
    }, 'primary');
    const slider = kit.slider('Route % of prod traffic to staging:', 0, 50, 5, 0, (v) => { pct = v; draw(); }, (v) => v + '%');
    root.append(h('div', { class: 'sim-controls' }, deployB, swapB, kit.toggle('🐞 v2 has a bug', (v) => { bug = v; draw(); })),
      h('div', { class: 'slot-row' }, pBox, sBox), h('div', { class: 'sim-controls', style: { marginTop: '12px' } }, slider),
      h('div', { class: 'mini-title' }, '20 users right now'), users, h('div', { style: { height: '10px' } }), note);
    function say(t, c = '') { note.className = 'w-note ' + c; note.innerHTML = t; }
    const verEl = (v) => h('div', { class: 'ver' + (v === 'v2' && bug ? ' bug' : '') }, v ? v + (v === 'v2' && bug ? ' 🐞' : '') : '—');
    function draw() {
      pBox.className = 'slot-box prod'; sBox.className = 'slot-box';
      pBox.innerHTML = ''; sBox.innerHTML = '';
      pBox.append(h('div', { class: 'mini-title' }, '🟢 Production slot'), verEl(prod), h('div', { class: 'host' }, 'app-shop.azurewebsites.net'));
      sBox.append(h('div', { class: 'mini-title' }, '🟡 Staging slot'), verEl(stage), h('div', { class: 'host' }, 'app-shop-staging.azurewebsites.net'));
      swapB.disabled = !stage;
      deployB.disabled = !!stage && !swapped && stage === 'v2';
      users.innerHTML = '';
      const toStage = stage ? Math.round(20 * pct / 100) : 0;
      for (let i = 0; i < 20; i++) {
        const v = i < toStage ? stage : prod;
        const err = v === 'v2' && bug;
        users.append(h('span', { class: 'user-dot ' + (err ? 'err' : v), title: v }, err ? '!' : v.slice(1)));
      }
    }
    say('Production runs <b>v1</b>. Start by deploying v2 to the staging slot.');
    draw();
  };

  // ------------------------------------------------------------------
  // Which compute service? A tiny decision tree.
  // ------------------------------------------------------------------
  W['compute-picker'] = (root) => {
    const Q = {
      start: { q: 'Do you need full control of the operating system? (lift-and-shift of an old app, custom drivers, special agents, Windows software that needs installing)', yes: 'vm', no: 'event' },
      event: { q: 'Is it small bits of code that run when something happens — a queue message, a file upload, a timer, a webhook — and finish quickly?', yes: 'func', no: 'container' },
      container: { q: 'Is the app packaged as a container image (it has a Dockerfile)?', yes: 'k8s', no: 'appsvc' },
      k8s: { q: 'Do you need the full Kubernetes API — Helm charts you already run, custom operators, a service mesh, control over nodes — and people who know Kubernetes?', yes: 'aks', no: 'longrun' },
      longrun: { q: 'Is it a long-running web app, API, microservice or background worker? (vs one short job you run now and then)', yes: 'aca', no: 'aci' },
    };
    const R = {
      vm: ['🖥️ Virtual Machines (+ Scale Sets)', 'You get a whole server to configure. Most control, most work: you patch the OS, install runtimes, set up scaling. Use VM Scale Sets for many identical VMs.', 'az-vm'],
      func: ['⚡ Azure Functions', 'Event-driven code. Pay per execution on the serverless plans, scale to zero when idle, built-in triggers and bindings for queues, blobs, timers and HTTP.', 'az-functions'],
      appsvc: ['🌐 App Service', 'The easy default for web apps and APIs in .NET, Node, Python, Java or PHP. Push code; Azure runs the servers, patching, TLS, scaling and deployment slots.', 'az-appservice'],
      aks: ['☸️ Azure Kubernetes Service (AKS)', 'Managed Kubernetes. Microsoft runs the control plane; you run node pools and everything Kubernetes. Maximum flexibility for platforms with many services and teams.', 'az-containers'],
      aca: ['📦 Azure Container Apps', 'Serverless containers. Kubernetes power underneath (with KEDA autoscaling and revisions) without managing a cluster. Scales to zero. The sweet spot for most container workloads.', 'az-containers'],
      aci: ['🧊 Container Instances / Container Apps jobs', 'Run a container on demand and stop paying when it exits. Great for batch jobs, one-off tasks and build agents.', 'az-containers'],
    };
    let cur = 'start', trail = [];
    const box = h('div');
    root.append(box);
    function draw() {
      box.innerHTML = '';
      box.append(h('div', { class: 'dt-trail' }, trail.length ? trail.map((t) => h('span', null, t)) : h('span', null, 'Answer a few questions about your app')));
      if (R[cur]) {
        const [n, d, l] = R[cur];
        box.append(h('div', { class: 'dt-result', style: { marginTop: '12px' } }, h('div', { class: 'mini-title' }, 'Start with'), h('h3', null, n), h('p', null, d),
          h('div', { class: 'w-row' }, h('a', { class: 'btn primary', href: '#/l/' + l }, 'Open the lesson →'), kit.btn('↺ Start over', () => { cur = 'start'; trail = []; draw(); }))));
        return;
      }
      const q = Q[cur];
      box.append(h('div', { class: 'dt-q' }, q.q), h('div', { class: 'w-row' },
        kit.btn('👍 Yes', () => { trail.push('✔ ' + short(cur)); cur = q.yes; draw(); }, 'primary'),
        kit.btn('👎 No', () => { trail.push('✖ ' + short(cur)); cur = q.no; draw(); }),
        trail.length ? kit.btn('↺ Start over', () => { cur = 'start'; trail = []; draw(); }) : null));
    }
    const short = (k) => ({ start: 'OS control', event: 'event-driven', container: 'container', k8s: 'need Kubernetes API', longrun: 'long-running' }[k]);
    draw();
  };

  // ------------------------------------------------------------------
  // Composite SLA: chained services multiply; redundant copies multiply the failure odds.
  // ------------------------------------------------------------------
  W.sla = (root) => {
    const C = [
      { n: '🌐 App Service (Basic tier or higher)', v: 99.95, on: true },
      { n: '🗄️ Azure SQL Database (General Purpose)', v: 99.99, on: true },
      { n: '⚡ Cache (Redis)', v: 99.9, on: false },
      { n: '🧺 Blob Storage (LRS/ZRS reads, hot tier)', v: 99.9, on: false },
      { n: '📬 Service Bus', v: 99.9, on: false },
    ];
    const FD = 99.99;
    let multi = false;
    const list = h('div', { class: 'sla-list' });
    const out = h('div', { class: 'card', style: { marginTop: '12px', textAlign: 'center' } });
    root.append(h('div', { class: 'sim-try' }, h('b', null, 'Try: '), 'switch services on/off, then deploy the whole stack to two regions behind Front Door.'),
      list, h('div', { class: 'sim-controls', style: { marginTop: '12px' } }, kit.toggle('🌍 Run the stack in 2 regions (behind Front Door)', (v) => { multi = v; draw(); })), out);
    const fmtDown = (a) => {
      const m = (1 - a) * 30 * 24 * 60;
      const y = (1 - a) * 365 * 24;
      return `≈ ${m < 1 ? (m * 60).toFixed(0) + ' seconds' : m.toFixed(m < 10 ? 1 : 0) + ' minutes'} down per month · ${y < 1 ? (y * 60).toFixed(0) + ' min' : y.toFixed(1) + ' hours'} per year`;
    };
    function draw() {
      list.innerHTML = '';
      C.forEach((c) => {
        const t = kit.toggle('', (v) => { c.on = v; draw(); }, c.on);
        list.append(h('div', { class: 'sla-item' + (c.on ? '' : ' off') }, t, h('span', null, c.n), h('b', null, c.v + '%')));
      });
      if (multi) list.append(h('div', { class: 'sla-item' }, h('span', null, '🚪'), h('span', null, 'Azure Front Door (needed to route between regions)'), h('b', null, FD + '%')));
      const chain = C.filter((c) => c.on).reduce((a, c) => a * c.v / 100, 1);
      const total = multi ? (1 - Math.pow(1 - chain, 2)) * FD / 100 : chain;
      out.innerHTML = '';
      out.append(h('div', { class: 'mini-title' }, multi ? 'Two regions: 1 − (1 − one region)² × Front Door' : 'One region: every service multiplied together'),
        h('div', { class: 'sla-big' }, (total * 100).toFixed(4).replace(/0+$/, '').replace(/\.$/, '') + '%'),
        h('p', { class: 'muted', style: { margin: 0 } }, fmtDown(total)),
        h('p', { class: 'small', style: { margin: '8px 0 0' } }, multi ? 'Redundancy beats the weakest link: a request only fails if BOTH regions are down at once (assuming independent failures and that failover works).'
          : 'Each extra dependency in the request path lowers the total — the chain is weaker than any single link.'));
    }
    draw();
    root.append(h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'Figures are typical published SLAs and change over time — check Microsoft’s “Service Level Agreements for Online Services” for the tier you buy.'));
  };
})(window.SD);
