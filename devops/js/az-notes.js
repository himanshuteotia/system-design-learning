// Notes layer: every Azure lesson gets a one-line "remember this", and extra visuals
// (charts, interactive diagrams, annotated code) on top of its main diagram.
(function (SD) {
  'use strict';
  const R = SD.dv.R;
  const byId = SD.dv.byId();
  const X = (id, patch) => { const L = byId[id]; if (!L) return; Object.assign(L, patch); };
  const W = (id, opts) => ({ type: 'widget', id, opts });

  // ===== Module 1 =====
  X('az-what-is-cloud', {
    remember: 'Rent, don’t buy — and you still own your data and your access decisions.',
    extra: [{ title: '📈 Why “elastic” matters', try: 'drag the peak higher and switch between owning servers and the cloud.', d: W('elastic') }],
  });
  X('az-global', {
    remember: 'Zones survive a building; a second region survives a city.',
    extra: [{ title: '📊 Distance is latency', try: 'compare one region, several regions, and edge caching for users around the world.', d: W('latency') }],
  });
  X('az-hierarchy', {
    remember: 'Tenant → management group → subscription → resource group → resource. Settings flow down.',
    extra: [{ title: '🪜 The five levels, one at a time', d: W('stack', { intro: 'click each level.', layers: [
      { e: '🏛️', name: 'Entra tenant', tag: 'identity', text: '<b>Who exists.</b> One per organisation. Holds users, groups and app identities. Subscriptions trust exactly one tenant for sign-in. No resources live here.' },
      { e: '🗂️', name: 'Management groups', tag: 'govern', text: '<b>Rules for many subscriptions.</b> Up to six levels under the Tenant Root Group. Assign Policy and RBAC once here and every subscription below inherits it. Typical tree: Platform · Landing zones (corp / online) · Sandbox · Decommissioned.' },
      { e: '🔑', name: 'Subscription', tag: 'bill + quota', text: '<b>The bill and the wall.</b> Usage is invoiced per subscription; quotas (vCPUs per region etc.) are per subscription; access assigned here covers everything inside. Split prod from non-prod at minimum.' },
      { e: '📁', name: 'Resource group', tag: 'lifecycle', text: '<b>Things that live and die together.</b> A resource belongs to exactly one RG; an RG can mix regions. Deploy to it, grant access on it, delete it as one unit — and everything inside goes with it.' },
      { e: '🌐', name: 'Resource', tag: 'the thing', text: '<b>One instance of a service</b> — a web app, a database, a VNet — with a full resource ID: <code>/subscriptions/…/resourceGroups/…/providers/Microsoft.Web/sites/app-shop</code>. Tags, locks and role assignments can also sit here.' },
    ] }) }],
  });
  X('az-arm', {
    remember: 'Every tool is a client of the same API; every request passes identity, RBAC and Policy before it does anything.',
    extra: [{ title: '🔀 Control plane vs data plane', try: 'press Play — the two kinds of request take different roads.', d: { type: 'flow', w: 900, h: 300, nodes: { cli: { x: 100, y: 150, e: '⌨️', l: 'Your tool / app' }, arm: { x: 400, y: 70, e: '🧭', l: 'management.azure.com', w: 190 }, data: { x: 400, y: 230, e: '🧺', l: 'stshop.blob.core.windows.net', w: 230 }, acct: { x: 760, y: 70, e: '⚙️', l: 'Storage account (settings)', w: 190 }, blob: { x: 760, y: 230, e: '🖼️', l: 'photo.jpg', w: 120 } }, edges: [['cli', 'arm'], ['arm', 'acct'], ['cli', 'data'], ['data', 'blob']], steps: [
      { t: '<b>Control plane</b>: “create / configure / delete the storage account”. Goes to Resource Manager, checked by RBAC roles like Contributor, logged in the Activity log.', hl: ['arm', 'acct'], path: ['cli', 'arm', 'acct'], label: 'PUT' },
      { t: '<b>Data plane</b>: “upload / download photo.jpg”. Goes straight to the service’s own endpoint. Checked by <i>data</i> roles (Storage Blob Data Contributor), keys or SAS — and logged by the service’s diagnostic logs, not the Activity log.', hl: ['data', 'blob'], path: ['cli', 'data', 'blob'], label: 'GET' },
      { t: 'Same split everywhere: Key Vault (manage the vault vs read a secret), SQL (create the server vs run a query), Service Bus (create a queue vs send a message). <b>Owner on the control plane does not imply data access.</b>', hl: ['arm', 'data'] },
    ] } }],
  });

  // ===== Module 2 =====
  X('az-account', {
    remember: 'A budget warns; it never switches anything off.',
    extra: [{ title: '📈 Budget alerts in action', try: 'change the daily spend, then leave a VM running by mistake.', d: W('budget') }],
  });
  X('az-tools', {
    remember: 'Click to learn, script to repeat, code to keep.',
    d: W('tools-race'), dTry: 'build three environments three ways and watch where the mistakes creep in.',
  });
  X('az-identity', {
    remember: 'Humans get MFA; software gets a managed identity or federation. Nobody gets a stored secret.',
    extra: [{ title: '🧭 Which identity should this thing use?', d: W('decide', { hint: 'Who or what needs access?', resultLabel: 'Use', Q: {
      start: { q: 'Is it a <b>person</b> signing in?', short: 'a person', yes: 'human', no: 'runsOnAzure' },
      runsOnAzure: { q: 'Does the code <b>run on Azure</b> (App Service, Functions, Container Apps, AKS, a VM)?', short: 'runs on Azure', yes: 'mi', no: 'oidc' },
      oidc: { q: 'Is it a CI/CD system that supports OIDC (GitHub Actions, Azure DevOps, GitLab, Kubernetes elsewhere)?', short: 'supports OIDC', yes: 'fed', no: 'spsecret' },
    }, R: {
      human: ['👤 User account + MFA', 'A Microsoft Entra user (or a B2B guest for partners), protected by MFA and Conditional Access, placed in groups that hold the roles. Admin rights only via PIM.', 'az-identity'],
      mi: ['🤖 Managed identity', 'System-assigned if it belongs to one resource; user-assigned if several resources share access or get recreated often. No credential to manage — ever.', 'az-identity'],
      fed: ['🎫 Service principal + federated credential', 'An app registration whose federated credential trusts the external issuer and subject. Short-lived token exchange, nothing stored.', 'az-gh-actions'],
      spsecret: ['🔑 Service principal + certificate (secret as last resort)', 'The only option for tools that can’t do OIDC or run on Azure. Prefer a certificate, keep it in Key Vault, rotate it, and scope its roles tightly.', 'az-identity'],
    } }) }],
  });
  X('az-rbac', {
    remember: 'Who + what + where. Roles add up; assign the narrowest role at the smallest scope, to a group.',
    extra: [{ title: '🧮 Effective permissions calculator', d: W('rbac-calc') }],
  });
  X('az-governance', {
    remember: 'RBAC says who may build; Policy says what may be built. Audit first, then Deny.',
    extra: [{ title: '🏷️ Naming convention builder', d: W('namer') }],
  });

  // ===== Module 3 =====
  X('az-compute', {
    remember: 'Start with the most managed option that fits; step down only when you must.',
    extra: [{ title: '🪜 The compute ladder', d: W('stack', { intro: 'click a rung — less work as you go up, less control too.', layers: [
      { e: '⚡', name: 'Functions', tag: 'serverless code', cat: 'speed', text: 'You write functions; Azure runs them when events arrive and bills per execution. Scale to zero. No servers, no OS, no runtime patching. Limits: execution time, cold starts, less control over the host.' },
      { e: '📦', name: 'Container Apps', tag: 'serverless containers', cat: 'scale', text: 'You bring an image; Azure runs it on hidden Kubernetes with autoscaling (incl. to zero), revisions and ingress. Great default for microservices and workers.' },
      { e: '🌐', name: 'App Service', tag: 'PaaS web', cat: 'scale', text: 'You bring code or a container; Azure runs the web server, patches the OS, adds TLS, slots and autoscale. Simplest for a web app or API.' },
      { e: '☸️', name: 'AKS', tag: 'managed Kubernetes', cat: 'comm', text: 'Microsoft runs the control plane; you run nodes, upgrades, networking, ingress and add-ons. Maximum power and ecosystem — and a real operations job.' },
      { e: '🖥️', name: 'Virtual Machines', tag: 'IaaS', cat: 'basics', text: 'A whole server. Install anything; patch, secure, back up and scale it yourself. Needed for legacy software, special drivers, or software that insists on an OS.' },
    ] }) }],
  });
  X('az-vm', {
    remember: 'Deallocate to stop paying; never expose SSH/RDP to the internet; script the setup so any VM is replaceable.',
    extra: [{ title: '📈 Scale Set autoscale vs a fixed fleet vs one big VM', try: 'tune min, max and the CPU rule; watch overload minutes and instance-hours.', d: W('autoscale', { unit: 'VMs' }) }],
  });
  X('az-appservice', {
    remember: 'The plan is what you pay for; apps share it. Config lives outside the code.',
    extra: [{ title: '📈 Scale out vs scale up, over one day', try: 'compare autoscale with a fixed count and with one big instance.', d: W('autoscale', { unit: 'instances' }) }],
  });
  X('az-functions', {
    remember: 'One trigger, any bindings, short and idempotent — and pick the plan by latency needs.',
    extra: [{ title: '📊 Cold starts and cost per plan', try: 'switch plans and hover both charts.', d: W('fn-plans') }],
  });
  X('az-containers', {
    remember: 'Images in ACR tagged by commit; Container Apps by default; AKS when you truly need Kubernetes.',
    extra: [{ title: '🧭 Which container host?', d: W('decide', { hint: 'You have a Dockerfile. Where does it run?', resultLabel: 'Run it on', Q: {
      start: { q: 'Do you need the <b>Kubernetes API</b> itself — Helm charts, operators, a service mesh, custom schedulers — and people who can run a cluster?', short: 'need k8s API', yes: 'aks', no: 'job' },
      job: { q: 'Is it a <b>one-off or scheduled job</b> that runs to completion (batch, migration, build agent)?', short: 'runs to completion', yes: 'jobs', no: 'web' },
      web: { q: 'Is it a <b>single web app</b> and your team already uses App Service?', short: 'single web app', yes: 'appsvc', no: 'aca' },
    }, R: {
      aks: ['☸️ Azure Kubernetes Service', 'Managed control plane, your node pools. Use workload identity, auto-upgrade channels and Container insights from day one.', 'az-containers'],
      jobs: ['🧊 Container Apps jobs (or ACI)', 'Run, finish, stop paying. Container Apps jobs for scheduled/event-driven work inside an environment; ACI for the simplest “run this container once”.', 'az-containers'],
      appsvc: ['🌐 App Service (custom container)', 'Same slots, settings and deployment story as code-based apps, with your own image.', 'az-appservice'],
      aca: ['📦 Azure Container Apps', 'Serverless containers with revisions, traffic splitting, KEDA scaling and scale-to-zero — the default for microservices and workers.', 'az-containers'],
    } }) }],
  });

  // ===== Module 4 =====
  X('az-vnet', {
    remember: 'Plan addresses centrally, filter with NSGs (first match wins), and give subnets explicit outbound.',
    extra: [{ title: '🧮 Address-space planner', try: 'carve a VNet into subnets and see what overlap does to peering.', d: W('cidr') }],
  });
  X('az-connect', {
    remember: 'Peering is private and not transitive; private endpoints take PaaS off the internet — and DNS makes it work.',
    extra: [{ title: '🔗 Peering is not transitive', d: W('peering') }],
  });
  X('az-lb', {
    remember: 'Two questions: HTTP or not? Global or regional? Then make the health probe honest.',
    extra: [{ title: '🧭 Pick the load balancer', d: W('decide', { hint: 'Two questions decide it.', resultLabel: 'Use', Q: {
      start: { q: 'Is the traffic <b>HTTP(S)</b> (web pages, REST APIs)?', short: 'HTTP', yes: 'global', no: 'globalL4' },
      global: { q: 'Do users come from <b>several regions</b>, or do you run the app in more than one region?', short: 'global', yes: 'fd', no: 'agw' },
      globalL4: { q: 'Do you need to route between <b>several regions</b>?', short: 'global', yes: 'tm', no: 'lb' },
    }, R: {
      fd: ['🚪 Azure Front Door', 'Global Layer-7: edge TLS, caching, WAF, nearest-healthy-region routing. Often paired with Application Gateway or App Service inside each region.', 'az-lb'],
      agw: ['🧱 Application Gateway', 'Regional Layer-7 with WAF v2, path/host routing and rewrites; sits inside your VNet.', 'az-lb'],
      tm: ['🧭 Traffic Manager', 'DNS-based global routing for any protocol. Failover speed depends on DNS TTL.', 'az-lb'],
      lb: ['⚖️ Standard Load Balancer', 'Regional Layer-4, public or internal, huge throughput, zone-redundant.', 'az-lb'],
    } }) }],
  });

  // ===== Module 5 =====
  X('az-storage', {
    remember: 'ZRS or better for anything that matters; tier by access; identities instead of keys.',
    extra: [{ title: '📈 Hot, Cool, Cold or Archive?', try: 'hover the lines — the cheapest tier depends on how often you read.', d: W('storage-tiers') }],
  });
  X('az-databases', {
    remember: 'Relational unless you have a reason; Cosmos for global scale with a good partition key; Redis in front of either.',
    d: W('decide', { hint: 'What shape is your data?', resultLabel: 'Start with', Q: {
      start: { q: 'Is the data <b>relational</b> — tables, joins, transactions across rows?', short: 'relational', yes: 'engine', no: 'cache' },
      engine: { q: 'Is the app (or team) built around <b>SQL Server / .NET</b>?', short: 'SQL Server shop', yes: 'sql', no: 'pg' },
      cache: { q: 'Is it <b>hot, recomputable</b> data — sessions, counters, cached pages — that can live in memory?', short: 'in-memory', yes: 'redis', no: 'global' },
      global: { q: 'Do you need <b>massive scale or multi-region writes</b> with flexible JSON documents?', short: 'global JSON', yes: 'cosmos', no: 'blob' },
    }, R: {
      sql: ['🗄️ Azure SQL Database', 'Managed SQL Server: serverless for dev, Hyperscale for huge; failover groups for DR; Entra-only auth. Managed Instance if you need SQL Agent or cross-DB features.', 'az-databases'],
      pg: ['🐘 Azure Database for PostgreSQL – Flexible Server', 'Open-source Postgres with extensions (PostGIS, pgvector), zone-redundant HA and read replicas. (MySQL Flexible Server for MySQL apps.)', 'az-databases'],
      redis: ['⚡ Azure Managed Redis', 'In-memory cache and data structures; cache-aside in front of your database, sessions for scaled-out apps.', 'az-databases'],
      cosmos: ['🌍 Azure Cosmos DB', 'Globally distributed, partitioned NoSQL priced in RU/s. Choose the partition key carefully; Session consistency by default.', 'az-databases'],
      blob: ['🧺 Blob Storage (+ Table / Data Lake)', 'Files, documents and logs belong in Blob Storage; simple key-value lookups fit Table Storage; analytics go to Data Lake Gen2.', 'az-storage'],
    } }),
    dTry: 'answer the questions, then try the partition-key heat map below.',
    extra: [{ title: '🔥 Partition keys: hot or even?', try: 'pick a key and watch which partitions saturate.', d: W('partition') }],
  });
  X('az-messaging', {
    remember: 'Messages for work (Service Bus), events for news (Event Grid), streams for volume (Event Hubs). Handlers must be idempotent.',
    extra: [{ title: '📈 How a queue smooths a burst', try: 'remove the queue, then add workers.', d: W('queue-smooth') }],
  });
  X('az-keyvault', {
    remember: 'One vault per app per environment; apps read with their identity; the vault holds the only copy.',
    extra: [{ title: '🪜 Where could a secret live? (worst → best)', d: W('stack', { intro: 'click each option.', layers: [
      { e: '💥', name: 'In the source code', tag: 'never', cat: 'safety', text: 'Committed to Git, cloned to every laptop, visible in history forever. Secret scanners exist because this still happens daily. If it ever happened: rotate now.' },
      { e: '📄', name: 'A config / .env file on the server', tag: 'poor', cat: 'safety', text: 'Readable by anyone with server access or a path-traversal bug; copied into backups and images. No rotation story.' },
      { e: '🔁', name: 'A pipeline variable', tag: 'meh', cat: 'speed', text: 'Masked in logs, but every pipeline editor can exfiltrate it with one echo, and it is copied into each environment it deploys to.' },
      { e: '🔐', name: 'Key Vault + managed identity', tag: 'good', cat: 'scale', text: 'The only copy sits in the vault; the app fetches it at runtime with an identity Azure manages; every read is logged; rotation = add a version.' },
      { e: '✨', name: 'No secret at all', tag: 'best', cat: 'scale', text: 'SQL, Storage, Service Bus, Cosmos DB, ACR and Key Vault itself accept Entra tokens. A managed identity plus a data-plane role means there is nothing to steal.' },
    ] }) }],
  });

  // ===== Module 6 =====
  X('az-deploy-options', {
    remember: 'Build once, deploy many; environments differ only by configuration.',
    extra: [{ title: '📊 What “good” delivery looks like (DORA)', d: W('dora') }],
  });
  X('az-devops', {
    remember: 'A pipeline needs an agent to run on and a federated service connection to get in.',
    extra: [{ title: '🧭 Hosted or self-hosted agent?', d: W('decide', { hint: 'Where should the pipeline jobs run?', resultLabel: 'Use', Q: {
      start: { q: 'Must the job reach resources that are <b>private</b> — private endpoints, an internal registry, on-prem systems?', short: 'private network', yes: 'pool', no: 'special' },
      pool: { q: 'Do you want Microsoft to manage the agent VMs’ lifecycle for you?', short: 'managed lifecycle', yes: 'mdp', no: 'self' },
      special: { q: 'Do you need special hardware, licensed tools or a very large cache that a fresh VM would re-download every run?', short: 'special needs', yes: 'self', no: 'hosted' },
    }, R: {
      hosted: ['☁️ Microsoft-hosted agents', 'A clean VM per run, nothing to patch, images like ubuntu-latest. The default for most builds and public-endpoint deploys.', 'az-devops'],
      mdp: ['🧰 Managed DevOps Pools', 'Agents on VMs in your subscription and VNet, provisioned and scaled by Azure DevOps — private network access without babysitting VMs.', 'az-devops'],
      self: ['🖥️ Self-hosted agents', 'Your own VMs, scale sets or containers running the agent. Full control; you own patching and security. Keep them ephemeral where you can.', 'az-devops'],
    } }) }],
  });
  X('az-yaml-pipeline', {
    remember: 'Trigger → stages → jobs → steps; deployment jobs target environments, and environments hold the approvals.',
    extra: [{ title: '🔍 Read the pipeline line by line', d: W('annotated', { lang: 'yaml', title: 'azure-pipelines.yml', intro: 'click a highlighted line, or step through with Next.', code: R`
trigger:
  branches:
    include: [main]
pr:
  branches:
    include: [main]

variables:
  artifactName: drop

stages:
- stage: Build
  jobs:
  - job: build
    pool:
      vmImage: ubuntu-latest
    steps:
    - script: |
        npm ci
        npm test
      displayName: Install & test
    - publish: $(Build.ArtifactStagingDirectory)/app.zip
      artifact: $(artifactName)

- stage: Prod
  dependsOn: Build
  condition: and(succeeded(), eq(variables['Build.SourceBranch'], 'refs/heads/main'))
  jobs:
  - deployment: deploy_prod
    environment: prod
    pool:
      vmImage: ubuntu-latest
    strategy:
      runOnce:
        deploy:
          steps:
          - task: AzureWebApp@1
            inputs:
              azureSubscription: sc-azure-prod
              appName: app-shop-prod-01
              slotName: staging
              package: $(Pipeline.Workspace)/$(artifactName)/app.zip`, notes: [
      [1, 3, 'Trigger: when to run', 'Continuous integration: every push to <code>main</code> starts a run. You can also list paths to ignore (docs changes) and add <code>schedules</code> for cron runs.'],
      [4, 6, 'PR validation', 'Runs on pull requests targeting main so reviewers see a green build before merging. Deploy stages are skipped for PR runs by their <code>condition</code>.'],
      [8, 9, 'Variables', 'Pipeline-wide values. Secrets never go here — use secret variables, variable groups linked to Key Vault, or better, managed identities at runtime.'],
      [11, 16, 'Stage → job → pool', 'A <b>stage</b> is a big phase. A <b>job</b> runs on one agent from the <b>pool</b> — here a Microsoft-hosted Ubuntu VM that exists only for this run.'],
      [17, 21, 'Steps: scripts', '<code>script</code> runs shell commands on the agent. Fail a command and the step, job, stage and run fail — nothing downstream deploys.'],
      [22, 23, 'Publish the artifact', 'The build’s output is saved as a named artifact. Later stages download this exact zip — <b>build once, deploy many</b>.'],
      [25, 27, 'Stage dependencies and conditions', '<code>dependsOn</code> orders stages; <code>condition</code> stops PR and feature-branch runs from ever reaching prod.'],
      [28, 30, 'Deployment job + environment', 'A <b>deployment</b> job records history against the <code>prod</code> environment and pauses for its <b>approvals and checks</b>. The artifact downloads automatically.'],
      [33, 36, 'Strategy', '<code>runOnce</code> is the simple strategy; <code>rolling</code> and <code>canary</code> exist for VM-based targets. Hooks like <code>preDeploy</code> / <code>postRouteTraffic</code> let you add smoke tests.'],
      [37, 42, 'The task', '<code>AzureWebApp@1</code> deploys through the <b>service connection</b> (<code>azureSubscription</code>) — the pipeline’s identity in Azure. Here it targets the staging slot; a later task swaps it into production.'],
    ] }) }],
  });
  X('az-gh-actions', {
    remember: 'id-token: write, a federated credential whose subject matches exactly, and nothing stored.',
    extra: [{ title: '🎫 Will Entra accept this token?', try: 'change how the workflow runs and compare the subject claim with the federated credentials.', d: W('oidc') }],
  });
  X('az-release', {
    remember: 'Deploying is safe; releasing is the risk. Expose few users for a short time, and keep rollback one action away.',
    extra: [{ title: '📈 Release shapes and blast radius', try: 'move the moment the bug is noticed and compare strategies.', d: W('release-shapes') }],
  });
  X('az-iac', {
    remember: 'Describe the end state in Git, preview with what-if/plan, deploy the same file to every environment.',
    extra: [
      { title: '🔍 Read the Bicep line by line', d: W('annotated', { lang: 'bicep', title: 'main.bicep', intro: 'click a highlighted line.', code: R`
param appName string
@allowed(['dev', 'prod'])
param env string = 'dev'
param location string = resourceGroup().location

var suffix = '$\{appName}-$\{env}'

resource plan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: 'asp-$\{suffix}'
  location: location
  kind: 'linux'
  sku: { name: env == 'prod' ? 'P0v3' : 'B1' }
  properties: { reserved: true }
}

resource app 'Microsoft.Web/sites@2023-12-01' = {
  name: 'app-$\{suffix}-$\{uniqueString(resourceGroup().id)}'
  location: location
  identity: { type: 'SystemAssigned' }
  properties: {
    serverFarmId: plan.id
    httpsOnly: true
  }
}

output url string = 'https://$\{app.properties.defaultHostName}'`, notes: [
        [1, 4, 'Parameters', 'Inputs that change per environment or deployment. Decorators like <code>@allowed</code> validate them; defaults keep commands short. Parameter files (<code>dev.bicepparam</code>) supply values.'],
        [6, 6, 'Variables', 'Computed once and reused — here a naming suffix. Keeps names consistent across resources.'],
        [8, 8, 'resource type@apiVersion', 'The resource provider type and its API version. The version decides which properties exist; pin it and bump deliberately.'],
        [9, 14, 'Properties and expressions', 'Plain key/values plus expressions: a ternary picks the SKU by environment. <code>reserved: true</code> is the odd flag that means “Linux”.'],
        [16, 19, 'Globally unique names and identity', '<code>uniqueString()</code> makes a stable suffix so the public hostname is unique. <code>identity: SystemAssigned</code> creates the managed identity with the app.'],
        [21, 21, 'Implicit dependency', 'Referencing <code>plan.id</code> tells Bicep to create the plan first. No manual <code>dependsOn</code> needed.'],
        [26, 26, 'Outputs', 'Values the pipeline reads after deployment — the URL, the app name, a principal ID to grant roles to.'],
      ] }) },
      { title: '🔀 Bicep vs Terraform: where the truth lives', try: 'press Play on each tab.', d: { type: 'tabs', tabs: [
        { name: 'Bicep / ARM', d: { type: 'flow', w: 900, h: 260, nodes: { code: { x: 110, y: 130, e: '📝', l: 'main.bicep' }, arm: { x: 400, y: 130, e: '🧭', l: 'Resource Manager', w: 160 }, az: { x: 700, y: 130, e: '☁️', l: 'Azure (the truth)', w: 150 } }, edges: [['code', 'arm'], ['arm', 'az']], steps: [
          { t: 'The template is compiled to ARM JSON and sent to Resource Manager.', hl: ['code', 'arm'], path: ['code', 'arm'] },
          { t: 'Resource Manager compares the desired state with what <b>actually exists in Azure</b> and applies only the differences. No state file: Azure itself is the source of truth.', hl: ['az'], path: ['arm', 'az'] },
          { t: 'Removed a resource from the file? Plain deployments leave it in place (incremental mode). <b>Deployment stacks</b> track what a deployment manages and can delete or protect it.', hl: ['code'] },
        ] } },
        { name: 'Terraform', d: { type: 'flow', w: 900, h: 280, nodes: { code: { x: 110, y: 90, e: '📝', l: 'main.tf' }, state: { x: 110, y: 220, e: '🗃️', l: 'state file', w: 120 }, tf: { x: 400, y: 150, e: '🧮', l: 'terraform plan / apply', w: 190 }, az: { x: 700, y: 150, e: '☁️', l: 'Azure', w: 120 } }, edges: [['code', 'tf'], ['state', 'tf'], ['tf', 'az'], ['tf', 'state', 'update', true]], steps: [
          { t: '<code>plan</code> reads the code <i>and</i> the <b>state file</b> — Terraform’s own record of which real resources it created — then refreshes against Azure.', hl: ['code', 'state'], path: ['state', 'tf'] },
          { t: 'The plan lists creates, updates and <b>replacements</b> (delete + recreate — read these carefully). <code>apply</code> performs them.', hl: ['tf', 'az'], path: ['tf', 'az'] },
          { t: 'The state file is updated. Lose it, or let two people apply at once, and Terraform no longer knows what it owns — so keep state in a storage account backend with locking and tight access.', hl: ['state'], path: ['tf', 'state'] },
          { t: 'Delete a resource from the code and <code>apply</code> deletes it for real — the state knows it was managed. Powerful, and the reason plan review matters.', hl: ['code'] },
        ] } },
      ] } },
    ],
  });

  // ===== Module 7 =====
  X('az-monitor', {
    remember: 'Metrics for dashboards, logs for investigation, alerts on what users feel — each alert with an owner.',
    extra: [{ title: '🚨 Tune an alert', try: 'find a threshold and window that catch the incident without a false alarm.', d: W('alert-tune') }],
  });
  X('az-security', {
    remember: 'Identity first, private by default, assume breach — and let Defender keep score.',
    d: W('onion'), dTry: 'launch each attack and see which layer stops it.',
  });
  X('az-cost', {
    remember: 'Turn off, right-size, commit to the steady part, use spot for the interruptible part.',
    d: W('cost-levers'), dTry: 'change the hours per day and the pricing model.',
  });
  X('az-reliability', {
    remember: 'Decide RPO and RTO first; buy only the redundancy that meets them; rehearse the failover.',
    extra: [{ title: '⏱️ RPO and RTO on a timeline', try: 'combine a data-protection choice with a recovery plan.', d: W('rpo') }, { title: '📊 What a “nine” costs you in downtime', d: W('nines') }],
  });

  // ===== Module 8 =====
  X('az-capstone', { remember: 'Bicep for the infra, one artifact through dev → approval → prod, secrets in Key Vault, telemetry on, rollback one swap away.' });
})(window.SD);
