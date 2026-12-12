// Azure playgrounds, part 1: shared responsibility, failure "blast radius", hierarchy (RBAC + Policy), NSG rules.
// Each widget is SD.widgets[id] = (root, opts) => { ...build UI inside root... }
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.widgets;

  // ------------------------------------------------------------------
  // Who manages what: on-premises vs IaaS vs PaaS vs SaaS
  // ------------------------------------------------------------------
  W['shared-resp'] = (root) => {
    const layers = ['Your data & who can access it', 'Identities & accounts', 'Application code', 'Runtime & middleware', 'Operating system & patches', 'Virtual machines / hypervisor', 'Servers, network, datacenter'];
    // how many layers (from the top) YOU still own
    const models = [
      { k: 'onprem', n: '🏢 On-premises', you: 7, ex: 'Your own server room. You buy, rack, power, patch and fix everything.' },
      { k: 'iaas', n: '🧱 IaaS', you: 5, ex: 'Infrastructure as a Service — e.g. <b>Azure Virtual Machines</b>. Microsoft runs the hardware and hypervisor; you still patch the OS and run everything on top.' },
      { k: 'paas', n: '🧰 PaaS', you: 3, ex: 'Platform as a Service — e.g. <b>App Service, Azure SQL Database, Functions</b>. You bring code and data; Microsoft runs the OS, runtime, patching and scaling machinery.' },
      { k: 'saas', n: '📦 SaaS', you: 2, ex: 'Software as a Service — e.g. <b>Microsoft 365, GitHub</b>. You just use it. Your data and your users’ access are still always your job.' },
    ];
    let focus = 'paas';
    const grid = h('div', { class: 'sr-table' });
    const note = h('div', { class: 'w-note', style: { marginTop: '12px' } });
    root.append(h('div', { class: 'sim-try' }, h('b', null, 'Try: '), 'click a column header. Orange = you manage it. Blue = Microsoft manages it.'), grid, note);
    function draw() {
      grid.innerHTML = '';
      grid.append(h('div'), ...models.map((m) => h('div', { class: 'sr-h' + (m.k === focus ? ' on' : ''), onclick: () => { focus = m.k; draw(); } }, m.n)));
      layers.forEach((l, i) => {
        grid.append(h('div', { class: 'sr-l' }, l));
        models.forEach((m) => {
          const you = i < m.you;
          grid.append(h('div', { class: 'sr-cell ' + (you ? 'you' : 'ms') + (m.k === focus ? '' : ' dim') }, you ? 'You' : 'Microsoft'));
        });
      });
      const m = models.find((x) => x.k === focus);
      note.innerHTML = m.ex + ` <br><span class="muted small">Moving right = less to manage, less control. The top two rows never move: <b>data and access are always your responsibility</b>.</span>`;
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Blast radius: what survives a rack / zone / region failure?
  // opts.kind = 'storage' (LRS/ZRS/GRS/GZRS) or 'compute' (VM layouts)
  // ------------------------------------------------------------------
  W.blast = (root, opts) => {
    const storage = opts.kind !== 'compute';
    const REG = [{ k: 'A', n: 'East US 2', tag: 'primary' }, { k: 'B', n: 'Central US', tag: 'paired region' }];
    const place = (r, zs, label) => zs.map((z) => ({ r, z, label }));
    const OPTS = storage ? {
      LRS: { n: 'LRS', d: 'Locally redundant: 3 copies inside one datacenter.', c: place('A', [1, 1, 1], 'copy') },
      ZRS: { n: 'ZRS', d: 'Zone redundant: 3 copies, one in each availability zone.', c: place('A', [1, 2, 3], 'copy') },
      GRS: { n: 'GRS', d: 'Geo redundant: LRS in the primary region + an async LRS copy in the paired region.', c: [...place('A', [1, 1, 1], 'copy'), ...place('B', [1, 1, 1], 'geo')] },
      GZRS: { n: 'GZRS', d: 'Geo-zone redundant: ZRS in the primary + an async LRS copy in the paired region.', c: [...place('A', [1, 2, 3], 'copy'), ...place('B', [1, 1, 1], 'geo')] },
    } : {
      single: { n: '1 VM', d: 'A single VM. Simple and cheap. SLA ~99.9% (with Premium SSD).', c: place('A', [1], 'VM') },
      avset: { n: 'Availability set', d: '2 VMs on different racks (fault domains) in one datacenter. SLA ~99.95%.', c: place('A', [1, 1], 'VM') },
      zones: { n: '3 zones', d: '3 VMs spread over 3 availability zones behind a zone-redundant load balancer. SLA ~99.99%.', c: place('A', [1, 2, 3], 'VM') },
      multi: { n: '2 regions', d: 'Zones in the primary + standby VMs in the paired region, with Front Door routing between regions.', c: [...place('A', [1, 2, 3], 'VM'), ...place('B', [1, 2], 'VM')] },
    };
    let opt = storage ? 'LRS' : 'single', fail = null, ra = false;
    const world = h('div', { class: 'br-world' });
    const note = h('div', { class: 'w-note' });
    const optPills = kit.pills(Object.keys(OPTS).map((k) => [k, OPTS[k].n]), opt, (v) => { opt = v; draw(); });
    const failPills = kit.pills([['none', '✅ All healthy'], ['rack', storage ? '💽 A disk/rack fails' : '🔌 The host fails'], ['zone', '🏚️ Zone 1 goes down'], ['region', '🌪️ Whole region down']], 'none', (v) => { fail = v === 'none' ? null : v; draw(); });
    const raT = storage ? kit.toggle('Read access to secondary (RA-GRS / RA-GZRS)', (v) => { ra = v; draw(); }) : null;
    root.append(h('div', { class: 'sim-controls' }, h('span', { class: 'mini-title', style: { margin: 0 } }, storage ? 'Redundancy' : 'Layout'), optPills),
      h('div', { class: 'sim-controls' }, h('span', { class: 'mini-title', style: { margin: 0 } }, 'Disaster'), failPills, raT), world, h('div', { style: { height: '12px' } }), note);

    const deadCopy = (c, i) => (fail === 'region' && c.r === 'A') || (fail === 'zone' && c.r === 'A' && c.z === 1) || (fail === 'rack' && i === 0);
    function draw() {
      const O = OPTS[opt];
      world.innerHTML = '';
      REG.forEach((R) => {
        const rDead = fail === 'region' && R.k === 'A';
        world.append(h('div', { class: 'br-region' + (rDead ? ' dead' : '') },
          h('h4', null, h('span', null, '🌍 ', R.n), h('span', { class: 'muted small' }, rDead ? '💥 outage' : R.tag)),
          h('div', { class: 'br-zones' }, [1, 2, 3].map((z) => {
            const zDead = rDead || (fail === 'zone' && R.k === 'A' && z === 1);
            return h('div', { class: 'br-zone' + (zDead ? ' dead' : '') }, h('div', { class: 'zl' }, `Zone ${z}`),
              h('div', { class: 'br-copies' }, O.c.map((c, i) => (c.r === R.k && c.z === z ? h('span', { class: 'br-copy' + (deadCopy(c, i) ? ' dead' : c.label === 'geo' ? ' ro' : '') }, c.label === 'geo' ? '🗄️ async copy' : storage ? '🗄️ copy' : '🖥️ VM') : null))));
          }))));
      });
      const alive = O.c.filter((c, i) => !deadCopy(c, i));
      const aliveA = alive.filter((c) => c.r === 'A').length;
      let cls = 'good', t;
      if (storage) {
        if (!fail) t = `${O.d} Everything is healthy — reads and writes go to the primary region.`;
        else if (aliveA) t = `✅ Still reading and writing. ${fail === 'rack' ? 'Azure quietly rebuilds the lost copy from the others.' : 'The surviving zones keep serving — no action needed from you.'}`;
        else if (opt === 'GRS' || opt === 'GZRS') {
          cls = 'warn';
          t = `⚠️ Primary is unavailable, but your data survives in ${REG[1].n}. ` + (ra ? 'With <b>RA-</b> you can keep <b>reading</b> from the secondary endpoint right now; writes wait for a failover.' : 'Without RA- you can’t read it yet: someone triggers a <b>failover</b> to make the secondary the new primary.') + ' Because the copy is <b>asynchronous</b>, the last few minutes of writes may be missing (RPO usually under ~15 min).';
        } else { cls = 'bad'; t = `❌ Data is <b>unavailable</b> — every copy was inside the failed ${fail === 'zone' ? 'zone/datacenter' : 'region'}. If that site is destroyed, it is <b>lost</b>. This is why production data usually uses ZRS or GZRS.`; }
      } else {
        const up = alive.length;
        if (!fail) t = O.d;
        else if (aliveA) t = `✅ Still serving: ${aliveA} VM${aliveA > 1 ? 's' : ''} left in the primary region. The load balancer stops sending traffic to the dead one.`;
        else if (up) { cls = 'warn'; t = `⚠️ Primary region gone. Front Door sends every user to ${REG[1].n}. It works — if those ${up} VMs can handle full traffic (or autoscale fast enough).`; }
        else { cls = 'bad'; t = `❌ Your app is <b>down</b>. ${opt === 'single' && fail === 'rack' ? 'Azure will restart the VM on a healthy host (“service healing”), but that takes minutes.' : 'Every instance lived inside the failed ' + (fail === 'zone' ? 'datacenter/zone' : 'region') + '.'}`; }
      }
      note.className = 'w-note ' + (fail ? cls : '');
      note.innerHTML = t;
      if (raT) raT.style.display = opt === 'GRS' || opt === 'GZRS' ? '' : 'none';
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Tenant → management groups → subscriptions → resource groups → resources
  // Assign a role or a policy at any level and watch it flow down.
  // ------------------------------------------------------------------
  W.hierarchy = (root, opts) => {
    const N = [
      { id: 'tenant', p: null, k: 'Entra tenant', n: 'contoso.onmicrosoft.com', e: '🏛️' },
      { id: 'root', p: 'tenant', k: 'Management group', n: 'Tenant Root Group', e: '🗂️' },
      { id: 'mgp', p: 'root', k: 'Management group', n: 'Production', e: '🗂️' },
      { id: 'mgn', p: 'root', k: 'Management group', n: 'Non-production', e: '🗂️' },
      { id: 'subp', p: 'mgp', k: 'Subscription', n: 'sub-shop-prod', e: '🔑' },
      { id: 'rgap', p: 'subp', k: 'Resource group', n: 'rg-shop-app-prod', e: '📁' },
      { id: 'app1', p: 'rgap', k: 'Web app', n: 'app-shop-prod', e: '🌐' },
      { id: 'kv1', p: 'rgap', k: 'Key Vault', n: 'kv-shop-prod', e: '🔐' },
      { id: 'rgdp', p: 'subp', k: 'Resource group', n: 'rg-shop-data-prod', e: '📁' },
      { id: 'sql1', p: 'rgdp', k: 'SQL database', n: 'sqldb-shop-prod', e: '🗄️' },
      { id: 'subd', p: 'mgn', k: 'Subscription', n: 'sub-shop-dev', e: '🔑' },
      { id: 'rgad', p: 'subd', k: 'Resource group', n: 'rg-shop-app-dev', e: '📁' },
      { id: 'app2', p: 'rgad', k: 'Web app', n: 'app-shop-dev', e: '🌐' },
      { id: 'st2', p: 'rgad', k: 'Storage account', n: 'stshopdev01', e: '🧺' },
    ];
    const byId = Object.fromEntries(N.map((n) => [n.id, n]));
    const depth = (n) => (n.p ? 1 + depth(byId[n.p]) : 0);
    const under = (n, anc) => n && (n.id === anc || (n.p && under(byId[n.p], anc)));
    const ROLES = {
      Reader: 'can <b>see</b> everything in scope but change nothing',
      Contributor: 'can <b>create, change and delete</b> resources in scope — but cannot grant access to anyone',
      Owner: 'can do everything, <b>including granting access</b> to others — give this out rarely',
    };
    const POL = {
      loc: { n: '📍 Allowed locations: East US 2', test: 'a storage account in <b>West Europe</b>' },
      tag: { n: '🏷️ Require tag “costCenter”', test: 'a web app <b>with no costCenter tag</b>' },
      sku: { n: '💰 Block huge VM sizes', test: 'a VM of size <b>Standard_M128s</b>' },
    };
    let mode = opts.mode || 'rbac', role = 'Contributor', rAt = 'rgad', pol = 'loc', pAt = 'mgp';
    const tree = h('div', { class: 'tree' });
    const note = h('div', { class: 'w-note', style: { marginTop: '12px' } });
    const tests = h('div', { class: 'w-row', style: { marginTop: '10px' } });
    const ctl = h('div', { class: 'sim-controls' });
    const modeP = kit.pills([['rbac', '👤 Give someone a role (RBAC)'], ['policy', '📜 Apply a rule (Azure Policy)']], mode, (v) => { mode = v; draw(); });
    const roleP = kit.pills(Object.keys(ROLES).map((r) => [r, r]), role, (v) => { role = v; draw(); });
    const polP = kit.pills(Object.keys(POL).map((k) => [k, POL[k].n]), pol, (v) => { pol = v; draw(); });
    root.append(h('div', { class: 'sim-controls' }, modeP), ctl, h('div', { class: 'sim-try' }, h('b', null, 'Try: '), 'click any level in the tree to assign there. Everything below it inherits.'), tree, note, tests);

    function draw() {
      ctl.innerHTML = '';
      ctl.append(h('span', { class: 'mini-title', style: { margin: 0 } }, mode === 'rbac' ? 'Role for Asha (developer)' : 'Policy'), mode === 'rbac' ? roleP : polP);
      tree.innerHTML = '';
      const at = mode === 'rbac' ? rAt : pAt;
      N.forEach((n) => {
        const here = n.id === at, inh = !here && under(n, at);
        const cls = mode === 'rbac' ? (here ? ' assigned' : inh ? ' inherits' : '') : (here ? ' p-assigned' : inh ? ' p-inherits' : '');
        let badge = '';
        if (here) badge = mode === 'rbac' ? `Asha: ${role} (assigned here)` : 'policy assigned here';
        else if (inh) badge = mode === 'rbac' ? `${role} (inherited)` : 'policy applies (inherited)';
        tree.append(h('button', { type: 'button', class: 'tree-node' + cls, style: { marginLeft: depth(n) * 18 + 'px', width: `calc(100% - ${depth(n) * 18}px)` }, onclick: () => pick(n) },
          h('span', null, n.e), h('span', { class: 'tn-name' }, n.n), h('span', { class: 'tn-kind' }, n.k), badge ? h('span', { class: 'tn-badge' }, badge) : null));
      });
      tests.innerHTML = '';
      if (mode === 'rbac') {
        const res = N.filter((n) => !N.some((c) => c.p === n.id) && under(n, rAt));
        const scope = byId[rAt];
        note.className = 'w-note';
        note.innerHTML = `A <b>role assignment</b> = <i>who</i> (Asha) + <i>what</i> (${role}) + <i>where</i> (scope: ${scope.k.toLowerCase()} <code>${scope.n}</code>). ` +
          `Asha ${ROLES[role]}. That covers <b>${res.length}</b> resource${res.length === 1 ? '' : 's'}: ${res.map((r) => '<code>' + r.n + '</code>').join(', ') || 'none'}. Outside that branch she sees <b>nothing</b>.` +
          (['root', 'mgp', 'subp'].includes(rAt) && role !== 'Reader' ? ' <br>⚠️ That is a lot of production power — prefer the smallest scope that does the job (least privilege).' : '');
      } else {
        note.className = 'w-note';
        note.innerHTML = `Policy <b>${POL[pol].n}</b> is assigned at <code>${byId[pAt].n}</code>. Every create or update below it is checked by Azure Resource Manager <i>before</i> it happens. With the <b>Deny</b> effect, a non-compliant request is refused; with <b>Audit</b> it’s allowed but flagged. Now try deploying ${POL[pol].test}:`;
        N.filter((n) => n.k === 'Resource group').forEach((rg) => tests.append(h('button', {
          class: 'btn', type: 'button', onclick: () => {
            const denied = under(rg, pAt);
            note.className = 'w-note ' + (denied ? 'bad' : 'good');
            note.innerHTML = denied ? `❌ <b>RequestDisallowedByPolicy</b> — deploying to <code>${rg.n}</code> is blocked, because it sits under <code>${byId[pAt].n}</code> where the policy is assigned.`
              : `✅ Deployed to <code>${rg.n}</code> — this resource group is outside the policy’s scope, so nothing stopped it.`;
          },
        }, '🚀 Deploy into ', rg.n)));
      }
    }
    function pick(n) {
      if (n.id === 'tenant') { note.className = 'w-note warn'; note.innerHTML = 'The tenant is the <b>identity directory</b> (users, groups, apps). Azure resource roles and policies start one level down, at the <b>root management group</b>.'; return; }
      if (mode === 'rbac') rAt = n.id; else pAt = n.id;
      draw();
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Network Security Group: rules checked by priority, first match wins
  // ------------------------------------------------------------------
  W.nsg = (root) => {
    const extraRule = { p: 90, n: 'DenySshFromInternet', port: '22', src: 'Internet', sk: 'internet', act: 'Deny', extra: true };
    const RULES = [
      { p: 100, n: 'AllowHttpsFromInternet', port: '443', src: 'Internet', sk: 'internet', act: 'Allow' },
      { p: 110, n: 'AllowSshFromOffice', port: '22', src: '203.0.113.10/32', sk: 'office', act: 'Allow' },
      { p: 65000, n: 'AllowVnetInBound', port: 'Any', src: 'VirtualNetwork', sk: 'vnet', act: 'Allow', def: true },
      { p: 65001, n: 'AllowAzureLoadBalancerInBound', port: 'Any', src: 'AzureLoadBalancer', sk: 'lb', act: 'Allow', def: true },
      { p: 65500, n: 'DenyAllInBound', port: 'Any', src: 'Any', sk: 'any', act: 'Deny', def: true },
    ];
    const SRC = { internet: '🌍 Random internet host (198.51.100.7)', office: '🏢 Your office (203.0.113.10)', vnet: '🖥️ Another VM in the VNet (10.0.2.4)', lb: '⚖️ Azure LB health probe' };
    let src = 'internet', port = '443', extra = false;
    const table = h('table', { class: 'nsg-table' });
    const note = h('div', { class: 'w-note', style: { marginTop: '12px' } });
    root.append(
      h('div', { class: 'sim-controls' }, h('span', { class: 'mini-title', style: { margin: 0 } }, 'Packet from'), kit.pills(Object.keys(SRC).map((k) => [k, SRC[k]]), src, (v) => { src = v; draw(); })),
      h('div', { class: 'sim-controls' }, h('span', { class: 'mini-title', style: { margin: 0 } }, 'To port'), kit.pills([['443', '443 HTTPS'], ['22', '22 SSH'], ['3389', '3389 RDP'], ['8080', '8080']], port, (v) => { port = v; draw(); }),
        kit.toggle('Add rule 90: Deny SSH from Internet', (v) => { extra = v; draw(); })),
      h('div', { class: 'nsg-wrap' }, table), note);
    const srcMatch = (r) => r.sk === 'any' || r.sk === src || (r.sk === 'internet' && src === 'office');
    function draw() {
      const rules = (extra ? [extraRule] : []).concat(RULES);
      const hit = rules.findIndex((r) => srcMatch(r) && (r.port === 'Any' || r.port === port));
      table.innerHTML = '';
      table.append(h('tr', null, ['Priority', 'Name', 'Port', 'Source', 'Action'].map((x) => h('th', null, x))));
      rules.forEach((r, i) => table.append(h('tr', { class: [r.def ? 'default' : '', r.extra ? 'extra' : '', i < hit ? 'checked' : '', i === hit ? 'match' : ''].join(' ') },
        h('td', null, r.p), h('td', null, r.n, r.def ? h('span', { class: 'muted small' }, ' (default)') : ''), h('td', null, r.port), h('td', null, r.src),
        h('td', null, h('span', { class: r.act === 'Allow' ? 'act-allow' : 'act-deny' }, i === hit ? (r.act === 'Allow' ? '✅ ' : '⛔ ') : '', r.act)))));
      const r = rules[hit];
      note.className = 'w-note ' + (r.act === 'Allow' ? 'good' : 'bad');
      let t = `Checked ${hit + 1} rule${hit ? 's' : ''} from the lowest number up. <b>Rule ${r.p} (${r.n})</b> is the first match, so the packet is <b>${r.act === 'Allow' ? 'allowed' : 'dropped'}</b> and no later rule is looked at.`;
      if (extra && src === 'office' && port === '22') t += ' <br>😬 Your office is <i>also</i> on the Internet, so the new deny at 90 beat your allow at 110. Order matters — put specific allows <b>before</b> broad denies.';
      if (r.p === 65500) t += ' <br>Nothing you wrote matched, so the built-in <b>DenyAllInBound</b> caught it. Inbound is closed unless you open it.';
      if (r.p === 65001) t += ' <br>The default rule lets Azure’s load balancer probes through, so health checks work.';
      note.innerHTML = t;
    }
    draw();
  };
})(window.SD);
