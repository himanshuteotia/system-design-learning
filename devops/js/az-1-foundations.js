// Azure module 1 — Cloud & Azure basics.
(function (SD) {
  'use strict';
  const R = SD.dv.R;

  SD.dv.add([
    // ------------------------------------------------------------------
    {
      id: 'az-what-is-cloud', mod: 'start', e: '☁️', level: 1, mins: 10,
      title: 'What the cloud (and Azure) really is',
      sub: 'Renting computers by the minute — and deciding how much of the stack you want to run yourself.',
      plain: [
        'The cloud is renting someone else’s computers by the minute instead of buying your own. <b>Microsoft Azure</b> is Microsoft’s cloud: 60+ regions of datacenters full of servers, storage and networking that you control from a website, a command line, or code.',
        'Instead of ordering a server and waiting weeks, you ask for one and have it in a minute. You pay for what you use and hand it back when you’re done. Azure also sells higher-level services — databases, web hosting, queues, AI — where Microsoft runs the servers and you just use the feature.',
      ],
      analogy: { e: '🍕', t: '“Pizza as a service.” <b>On-premises</b> = making pizza at home from scratch. <b>IaaS</b> = buying a take-and-bake pizza: you still need your oven. <b>PaaS</b> = delivery: you just provide the table and drinks. <b>SaaS</b> = eating at the restaurant. The further right you go, the less you do — and the less you control.' },
      d: { type: 'widget', id: 'shared-resp' },
      points: [
        '<b>On-demand & self-service</b> — you create resources yourself, in minutes, from the Portal, CLI or code. No tickets, no hardware orders.',
        '<b>Pay-as-you-go (OpEx, not CapEx)</b> — no big upfront hardware bill; you’re charged per second, hour or GB. The flip side: forgotten resources keep costing money every hour.',
        '<b>Elastic</b> — scale out for a sale weekend, scale back on Monday. Capacity follows demand instead of being bought for the peak.',
        '<b>Service models</b> — IaaS (you manage the OS), PaaS (you manage code and data), SaaS (you just use it). In DevOps you mostly live in PaaS and containers, and drop to IaaS only when you must.',
        '<b>Shared responsibility</b> — Microsoft secures the cloud (datacenters, hardware, hypervisor); you secure what you put in it (data, identities, configuration). Most cloud breaches are customer-side misconfigurations.',
        '<b>Deployment models</b> — public cloud (Azure), private cloud (your own datacenter run cloud-style), and hybrid (both, connected with VPN/ExpressRoute and managed together with tools like Azure Arc).',
      ],
      compare: {
        cols: ['On-premises', 'IaaS', 'PaaS', 'SaaS'],
        rows: [
          ['You manage', 'Everything', 'OS, runtime, app, data', 'App code and data', 'Just data and users'],
          ['Control', 'Total', 'High', 'Medium', 'Low'],
          ['Ops effort', 'Highest', 'High', 'Low', 'Lowest'],
          ['Azure examples', '—', 'Virtual Machines, VM Scale Sets', 'App Service, Functions, Azure SQL, Container Apps', 'Microsoft 365, Dynamics 365'],
        ],
      },
      pick: {
        cols: ['IaaS', 'PaaS', 'SaaS'],
        items: [
          ['A legacy Windows app that needs a special driver installed on the server', 0, 'You need the OS itself, so a VM.'],
          ['A new Node.js REST API your team is writing', 1, 'App Service or Container Apps: push code, Azure runs the platform.'],
          ['The company needs email and document sharing', 2, 'Use Microsoft 365 — never build or host email yourself.'],
          ['A relational database you don’t want to patch or back up by hand', 1, 'Azure SQL Database / PostgreSQL Flexible Server are PaaS: backups, patching and HA built in.'],
        ],
      },
      gotchas: [
        '“The cloud is always cheaper.” Only if you turn things off, right-size them and use the right pricing. A VM running 24/7 at full size costs about what owning one does, plus margin.',
        '“Microsoft handles security.” Only for the layers they manage. A public storage container or Owner handed to everyone is your problem.',
        'Lift-and-shift to VMs is a fine first step, but you keep all the OS work. Plan to modernise to PaaS or containers where it pays off.',
      ],
      quiz: [
        ['In PaaS (e.g. App Service), who patches the operating system?', ['You', 'Microsoft', 'Nobody — it never needs patching', 'Whoever deployed last'], 1, 'In PaaS Microsoft manages the OS and runtime; you manage code, data, configuration and access.'],
        ['Which responsibility <i>always</i> stays with you, in every model?', ['Physical datacenter security', 'Hypervisor patching', 'Your data and who can access it', 'Network cabling'], 2, 'Data, identities and access control are always the customer’s job — even in SaaS.'],
        ['Why is cloud spending called OpEx rather than CapEx?', ['It’s always cheaper', 'You pay for usage as an ongoing cost instead of buying hardware upfront', 'Microsoft owns your data', 'It’s tax-free'], 1, 'Capital expenditure means buying assets upfront. Cloud is an operating expense that grows and shrinks with use.'],
      ],
      keywords: ['IaaS', 'PaaS', 'SaaS', 'shared responsibility', 'pay-as-you-go', 'elasticity', 'hybrid cloud', 'OpEx vs CapEx'],
      docs: ['Azure fundamentals', 'shared responsibility in the cloud'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-global', mod: 'start', e: '🌍', level: 1, mins: 12,
      title: 'Regions, availability zones & region pairs',
      sub: 'Where your resources physically live, and how spreading them out keeps you online.',
      plain: [
        'Azure runs in <b>regions</b> — geographic areas like East US 2, West Europe or UAE North, each made of datacenters close together. Many regions also have <b>availability zones</b>: three or more physically separate datacenters with their own power, cooling and network, a few kilometres apart and joined by fast fibre.',
        'You choose where each resource lives. Spread copies across zones and a fire in one building doesn’t take you down; keep a copy in another region and even a regional disaster doesn’t. Most regions have a <b>paired region</b> in the same geography used for geo-replication and staggered platform updates.',
      ],
      analogy: { e: '🏙️', t: 'A region is a city. Availability zones are separate buildings in that city, each with its own generator. A paired region is a sister city hundreds of kilometres away. One copy in one building dies in a fire; copies across buildings survive the fire; a copy in the sister city survives the earthquake.' },
      d: { type: 'widget', id: 'blast', opts: { kind: 'compute' } },
      dTry: 'pick a VM layout, then trigger each disaster and read what happens.',
      points: [
        '<b>Region</b> = a set of datacenters in one area. Choose by: distance to users (latency), data-residency law, which services and VM sizes exist there, and price (it varies by region).',
        '<b>Availability zone</b> = a physically separate datacenter (or group of them) inside a region. Not every region has zones — check before you commit.',
        '<b>Zonal vs zone-redundant</b>: a <i>zonal</i> resource is pinned to the zone you pick (a VM in zone 2). A <i>zone-redundant</i> resource is spread across zones for you (ZRS storage, zone-redundant SQL, App Service with zone redundancy on).',
        '<b>Region pairs</b> — e.g. East US 2 ↔ Central US, North Europe ↔ West Europe, UAE North ↔ UAE Central. Azure updates the two halves of a pair at different times, and GRS storage replicates to the pair. Some newer regions have no pair; then you pick your own DR region.',
        '<b>Availability sets</b> (the older, single-datacenter option) spread VMs across racks (fault domains) and update batches (update domains). Prefer zones where the region has them.',
        '<b>Sovereign clouds</b> — Azure Government and Azure operated by 21Vianet in China are separate instances with their own portals, for compliance.',
      ],
      compare: {
        cols: ['Single VM', 'Availability set', 'Availability zones', 'Multi-region'],
        rows: [
          ['Survives', 'Disk failure (disks are replicated)', 'Rack/host failure, planned maintenance', 'A whole datacenter failing', 'A whole region failing'],
          ['Typical VM SLA', '99.9% (Premium SSD)', '99.95%', '99.99%', 'You compose it — higher'],
          ['Cost', '$', '$$', '$$ (+ small inter-zone traffic)', '$$$ (double footprint + replication)'],
          ['Complexity', 'None', 'Low', 'Low–medium', 'High: data sync, failover, global routing'],
        ],
      },
      code: [
        { t: 'List regions and check zone support', c: R`
# Every region your subscription can use
az account list-locations -o table

# Which VM sizes support zones in a region?
az vm list-skus --location eastus2 --zone --resource-type virtualMachines -o table` },
        { t: 'Create a VM pinned to zone 2', c: R`
az vm create \
  --resource-group rg-learn \
  --name vm-web-z2 \
  --image Ubuntu2404 \
  --zone 2 \
  --size Standard_B2s \
  --admin-username azureuser \
  --generate-ssh-keys` },
      ],
      gotchas: [
        'Data leaving a region costs money and adds latency — chatty services split across regions get slow and expensive.',
        'Not every service or VM size exists in every region. Check “Products available by region” before choosing.',
        'Multi-region is never automatic: the database must replicate, the app must be deployed twice, and something (Front Door / Traffic Manager) must route users. Untested failover is a hope, not a plan.',
      ],
      quiz: [
        ['What is an availability zone?', ['A pricing tier', 'A physically separate datacenter (own power, cooling, network) within a region', 'Another name for a region pair', 'A virtual network'], 1, 'Zones are separate facilities inside one region: close enough for low latency, far enough apart to fail independently.'],
        ['Your 3 VMs are in an availability set and the whole datacenter loses power. What happens?', ['Nothing — sets protect against that', 'They all go down — a set lives inside one datacenter', 'Two survive', 'Azure moves them to another region'], 1, 'Availability sets spread VMs over racks in ONE datacenter. Zones protect against datacenter failure.'],
        ['Which is NOT a good reason to choose a region?', ['Close to your users', 'Data-residency rules', 'The services you need exist there', 'It was first in the dropdown'], 3, 'Latency, compliance, service availability and price drive the choice.'],
      ],
      keywords: ['region', 'availability zone', 'zonal', 'zone-redundant', 'region pair', 'availability set', 'fault domain', 'sovereign cloud'],
      docs: ['Azure regions and availability zones', 'Azure region pairs'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-hierarchy', mod: 'start', e: '🗂️', level: 1, mins: 14,
      title: 'How Azure is organised: tenant → subscription → resource group',
      sub: 'The tree every resource sits in — and why access and rules flow down it.',
      plain: [
        'Everything in Azure sits in one tree. At the top is your <b>Microsoft Entra tenant</b> — your organisation’s identity directory. Below it, <b>management groups</b> bundle subscriptions; a <b>subscription</b> is a billing and access boundary; inside it, <b>resource groups</b> are folders of related resources; and <b>resources</b> are the real things — VMs, databases, web apps.',
        'The power of the tree: whatever you set at a level — access (RBAC), rules (Azure Policy), budgets — is <b>inherited by everything below it</b>. Organise the tree well and governance becomes almost automatic.',
      ],
      analogy: { e: '🏢', t: 'A company. The tenant is the company and its staff list. Management groups are divisions, subscriptions are departments with their own budget, resource groups are project folders, and resources are the documents inside. Give someone a key to a department and they can open every folder in it.' },
      d: { type: 'widget', id: 'hierarchy', opts: { mode: 'rbac' } },
      points: [
        '<b>Tenant (Microsoft Entra ID)</b> — one per organisation; holds users, groups and app identities. Every subscription trusts exactly one tenant for sign-in.',
        '<b>Management groups</b> — optional containers above subscriptions, up to six levels deep under one <i>Tenant Root Group</i>. Use them to apply policy and access to many subscriptions at once (e.g. “Production”, “Sandbox”).',
        '<b>Subscription</b> — the unit of billing and a hard boundary for access and quotas. Common split: one subscription per environment (dev / test / prod) or per workload. Each has limits (like vCPUs per region) that you can request to raise.',
        '<b>Resource group</b> — a folder for resources that share a lifecycle: deployed together, deleted together. A resource lives in exactly one RG; an RG can hold resources from different regions. <b>Deleting an RG deletes everything in it.</b>',
        '<b>Resource</b> — one instance of a service, identified by a full <b>resource ID</b>: <code>/subscriptions/{id}/resourceGroups/{rg}/providers/Microsoft.Web/sites/{name}</code>. You’ll paste these into commands and role assignments constantly.',
        '<b>Inheritance flows down</b>: Reader on a subscription means read access to every RG and resource in it. You can’t take away an inherited permission lower down, so assign at the <i>lowest</i> scope that works.',
      ],
      compare: {
        cols: ['Management group', 'Subscription', 'Resource group'],
        rows: [
          ['Main purpose', 'Govern many subscriptions together', 'Billing + access + quota boundary', 'Lifecycle folder for related resources'],
          ['Typical split', 'Prod / Non-prod / Sandbox / Platform', 'Per environment or per workload/team', 'Per app + environment, e.g. rg-shop-app-prod'],
          ['Contains', 'Subscriptions and child groups', 'Resource groups', 'Resources'],
          ['Deleting it', 'Only allowed when empty', 'Cancel → resources disabled, then deleted after a grace period', 'Deletes every resource inside!'],
        ],
      },
      pick: {
        cols: ['Management group', 'Subscription', 'Resource group'],
        items: [
          ['One rule — “EU regions only” — across 40 subscriptions', 0, 'Assign the policy once at a management group; all 40 inherit it.'],
          ['Finance wants the new product on its own bill', 1, 'Subscriptions are the cleanest billing boundary (tags help too).'],
          ['A web app, its plan and its Key Vault are created and retired together', 2, 'Same lifecycle → same resource group.'],
          ['A contractor should only touch one app’s resources', 2, 'Assign a role on that app’s resource group — the smallest scope that works.'],
        ],
      },
      code: [
        { t: 'Explore the tree from the CLI', c: R`
# Which tenant & subscription am I using?
az account show -o table

# All subscriptions I can see
az account list -o table

# Switch the active subscription
az account set --subscription "<name-or-id>"

# Management groups (needs permission)
az account management-group list -o table` },
        { t: 'Resource groups', c: R`
# Create one (its location only stores metadata)
az group create --name rg-shop-app-dev --location eastus2 \
  --tags env=dev app=shop owner=asha

# What's inside?
az resource list --resource-group rg-shop-app-dev -o table

# Delete it AND everything in it (asks to confirm)
az group delete --name rg-shop-app-dev` },
      ],
      gotchas: [
        'One giant resource group (or one subscription) for everything — you can’t grant clean access, can’t see cost per app, and one delete wipes the lot.',
        'Assigning roles at subscription level “to make it work”. It works — for everything in the subscription. Start at the resource group.',
        'Some names must be globally unique because they become public DNS names: storage accounts, web apps, Key Vaults, container registries.',
      ],
      quiz: [
        ['What happens when you delete a resource group?', ['Only the group goes; resources move to “default”', 'Every resource inside is deleted', 'Nothing until it is empty', 'Resources become read-only'], 1, 'An RG delete cascades to everything in it — use locks to prevent accidents.'],
        ['Asha has Reader on subscription <code>sub-shop-dev</code>. What can she do with a web app inside it?', ['Nothing — roles don’t inherit', 'Read it — the role is inherited', 'Delete it', 'See only its name'], 1, 'Assignments flow down: subscription → resource groups → resources.'],
        ['Which level is the main billing boundary?', ['Tenant', 'Management group', 'Subscription', 'Resource group'], 2, 'Invoices, spending limits and quotas are per subscription.'],
      ],
      keywords: ['Entra tenant', 'management group', 'subscription', 'resource group', 'resource ID', 'scope', 'inheritance'],
      docs: ['Azure resource organization', 'management groups overview'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-arm', mod: 'start', e: '🧭', level: 2, mins: 12,
      title: 'Azure Resource Manager: what happens when you click “Create”',
      sub: 'One front door for every tool — and the checks every request goes through.',
      plain: [
        'Every action on Azure — clicking Create in the Portal, running <code>az</code>, deploying Bicep or Terraform — becomes an HTTPS call to one service: <b>Azure Resource Manager (ARM)</b>, the control plane at <code>management.azure.com</code>.',
        'ARM checks who you are, whether you’re allowed, and whether the request follows the rules, then hands it to a <b>resource provider</b> (like <code>Microsoft.Web</code> for web apps) that builds the resource. Because every tool goes through the same door, the same permissions, policies, locks and logs apply everywhere.',
      ],
      analogy: { e: '🛎️', t: 'A hotel reception desk. Phone, email or walk in (Portal, CLI, Bicep) — the receptionist checks your ID (Entra ID), your booking rights (RBAC) and the house rules (Policy), then calls housekeeping (the resource provider) to do the work, and writes it in the logbook (Activity log).' },
      d: {
        type: 'flow', w: 900, h: 360,
        nodes: {
          portal: { x: 95, y: 70, e: '🖱️', l: 'Portal' },
          cli: { x: 95, y: 180, e: '⌨️', l: 'az CLI' },
          iac: { x: 95, y: 290, e: '📜', l: 'Bicep / Terraform' , w: 150 },
          entra: { x: 330, y: 60, e: '🪪', l: 'Entra ID' },
          arm: { x: 360, y: 200, e: '🧭', l: 'Resource Manager', w: 160 },
          rbac: { x: 590, y: 70, e: '👮', l: 'RBAC check' },
          policy: { x: 590, y: 310, e: '📏', l: 'Policy check' },
          rp: { x: 620, y: 200, e: '🏭', l: 'Microsoft.Web', w: 140 },
          res: { x: 815, y: 200, e: '🌐', l: 'Your web app' },
        },
        edges: [['portal', 'arm'], ['cli', 'arm'], ['iac', 'arm'], ['cli', 'entra', 'sign in', true], ['arm', 'rbac'], ['arm', 'policy'], ['arm', 'rp'], ['rp', 'res']],
        steps: [
          { t: 'You run <code>az webapp create</code> — or click Create in the Portal, or deploy a Bicep file. Every tool is just a different client of the same API.', hl: ['portal', 'cli', 'iac'] },
          { t: 'First you sign in to <b>Microsoft Entra ID</b>, which gives your tool an <b>access token</b> proving who you are.', hl: ['entra'], path: ['cli', 'entra', 'cli'], label: 'token' },
          { t: 'The tool sends a REST request (PUT …/Microsoft.Web/sites/app-shop) with the token to <b>Azure Resource Manager</b>.', hl: ['arm'], path: ['cli', 'arm'], label: 'PUT' },
          { t: '<b>RBAC</b>: does this identity hold a role that allows <code>Microsoft.Web/sites/write</code> at this scope? If not → <code>403 AuthorizationFailed</code>.', hl: ['rbac'], path: ['arm', 'rbac', 'arm'] },
          { t: '<b>Azure Policy</b>: does the request follow the rules (allowed region, SKU, required tags)? If not → <code>RequestDisallowedByPolicy</code>. Locks are checked here too.', hl: ['policy'], path: ['arm', 'policy', 'arm'] },
          { t: 'ARM forwards the request to the <b>resource provider</b> for that type — here <code>Microsoft.Web</code> — which actually builds the thing.', hl: ['rp'], path: ['arm', 'rp'] },
          { t: 'The web app exists, with an ID like <code>/subscriptions/…/resourceGroups/rg-shop/providers/Microsoft.Web/sites/app-shop</code>. The <b>Activity log</b> records who did what, and when.', hl: ['res'], path: ['rp', 'res'], label: '✓' },
        ],
      },
      points: [
        '<b>Control plane vs data plane</b>: ARM manages resources (create a storage account, change its settings). <i>Using</i> a resource — uploading a blob, querying a database — goes to that service’s own endpoint (the data plane), with its own permissions.',
        '<b>Resource providers</b> — namespaces like <code>Microsoft.Compute</code>, <code>Microsoft.Web</code>, <code>Microsoft.Storage</code>. A subscription must have a provider <i>registered</i> before you create its resources (most register automatically on first use).',
        '<b>Declarative & idempotent</b> — templates (ARM JSON / Bicep) describe the end state. Deploy the same template twice and the second run changes nothing. That is what makes Infrastructure as Code safe to re-run.',
        '<b>Activity log</b> — every control-plane write (who, what, when, result) is kept for 90 days per subscription. First stop for “who deleted this?”.',
        '<b>Locks</b> — <code>CanNotDelete</code> or <code>ReadOnly</code> on a resource, RG or subscription block even Owners until the lock is removed.',
        '<b>Tags</b> — key/value labels such as <code>env=prod</code> or <code>costCenter=1234</code> on resources and RGs, used for cost reports, automation and policy.',
      ],
      code: [
        { t: 'See ARM at work', c: R`
# Full resource ID of a web app
az webapp show -g rg-shop-app-dev -n app-shop-dev --query id -o tsv

# Call the ARM REST API directly (az adds the token for you)
az rest --method get \
  --url "https://management.azure.com/subscriptions/<subId>/resourcegroups?api-version=2021-04-01"

# Registered resource providers, and registering a new one
az provider list --query "[?registrationState=='Registered'].namespace" -o tsv
az provider register --namespace Microsoft.App

# Who changed what in the last day?
az monitor activity-log list --resource-group rg-shop-app-dev --offset 1d -o table` },
        { t: 'Protect important things with a lock', c: R`
az lock create --name no-delete --lock-type CanNotDelete \
  --resource-group rg-shop-data-prod` },
      ],
      gotchas: [
        'A <code>ReadOnly</code> lock breaks surprising things — listing storage keys is a POST, so it gets blocked. Use <code>CanNotDelete</code> for most cases.',
        'Owner on a storage account doesn’t let you read blobs with your Entra identity — that is the data plane, which needs roles like <i>Storage Blob Data Reader</i>.',
        '<code>MissingSubscriptionRegistration</code> just means the provider isn’t registered yet: run <code>az provider register</code>.',
      ],
      quiz: [
        ['Which statement about Azure Resource Manager is true?', ['Only the Portal uses it', 'Portal, CLI, PowerShell, Bicep and Terraform all go through it', 'It stores your blobs', 'It only manages VMs'], 1, 'ARM is the single control plane; every tool is a client of the same API.'],
        ['You deploy the same Bicep file twice with no changes. What happens the second time?', ['Duplicates are created', 'It fails', 'Nothing changes — deployments are idempotent', 'Everything is recreated'], 2, 'Declarative deployments converge on the described state; re-running is safe.'],
        ['Uploading a file to Blob Storage is a…', ['Control-plane operation via ARM', 'Data-plane operation against the storage endpoint', 'Policy evaluation', 'Lock operation'], 1, 'Working with a resource’s contents is data plane, with its own data roles.'],
      ],
      keywords: ['Azure Resource Manager', 'control plane', 'data plane', 'resource provider', 'idempotent', 'Activity log', 'resource lock', 'tags'],
      docs: ['Azure Resource Manager overview', 'lock resources'],
    },
  ]);
})(window.SD);
