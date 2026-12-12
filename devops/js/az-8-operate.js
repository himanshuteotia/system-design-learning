// Azure module 7 — Operate & optimise, and module 8 — the capstone project.
(function (SD) {
  'use strict';
  const R = SD.dv.R;

  SD.dv.add([
    // ------------------------------------------------------------------
    {
      id: 'az-monitor', mod: 'operate', e: '📈', level: 2, mins: 16,
      title: 'Monitoring: Azure Monitor, Log Analytics, Application Insights & KQL',
      sub: 'Metrics for the dashboard, logs for the investigation, alerts for the 3 a.m. call.',
      plain: [
        '<b>Azure Monitor</b> is the umbrella for observability in Azure. It collects two kinds of data: <b>metrics</b> (numbers over time — CPU, requests per second, response time; fast, cheap, kept for 93 days) and <b>logs</b> (detailed records — requests, exceptions, audit events — stored in a <b>Log Analytics workspace</b> and queried with <b>KQL</b>).',
        '<b>Application Insights</b> is the application side: add the OpenTelemetry-based SDK (or switch on auto-instrumentation) and you get requests, dependency calls, exceptions, traces and a live application map. <b>Alerts</b> watch metrics or log queries and notify people or automation through <b>action groups</b>.',
      ],
      analogy: { e: '🛩️', t: 'A cockpit plus a flight recorder. Metrics are the gauges you glance at constantly. Logs are the black box recording every detail, searched when something odd happens. Alerts are the warning lights and the alarm.' },
      d: {
        type: 'flow', w: 900, h: 360,
        nodes: {
          app: { x: 110, y: 90, e: '🌐', l: 'App + App Insights', w: 170 },
          res: { x: 110, y: 280, e: '🧱', l: 'Azure resources', w: 150 },
          diag: { x: 300, y: 280, e: '⚙️', l: 'Diagnostic setting', w: 160 },
          law: { x: 480, y: 180, e: '📚', l: 'Log Analytics', w: 150 },
          alert: { x: 680, y: 80, e: '🚨', l: 'Alert rule' },
          ag: { x: 835, y: 80, e: '📣', l: 'Action group', w: 120 },
          dash: { x: 690, y: 290, e: '📊', l: 'Workbooks' },
        },
        edges: [['app', 'law', 'telemetry'], ['res', 'diag'], ['diag', 'law', 'logs'], ['law', 'alert', 'query'], ['alert', 'ag'], ['law', 'dash']],
        steps: [
          { t: 'Your app sends <b>telemetry</b> through Application Insights (OpenTelemetry): every request, dependency call (SQL, HTTP, Service Bus), exception and custom event.', hl: ['app'], path: ['app', 'law'], label: 'req' },
          { t: 'Azure resources emit <b>platform metrics</b> automatically. For their <b>logs</b> — App Service HTTP logs, Key Vault audit events, SQL errors — you add a <b>diagnostic setting</b> that routes them to the workspace.', hl: ['res', 'diag'], path: ['res', 'diag', 'law'], label: 'logs' },
          { t: 'Everything lands in a <b>Log Analytics workspace</b>, where KQL queries can join app and platform data.', hl: ['law'] },
          { t: 'An <b>alert rule</b> watches a metric or runs a query on a schedule — e.g. “5xx rate above 2% for 5 minutes” — and fires.', hl: ['alert'], path: ['law', 'alert'], label: '!' },
          { t: 'The <b>action group</b> notifies on-call (email, SMS, push, a Teams webhook) or triggers automation (Logic App, Function, runbook).', hl: ['ag'], path: ['alert', 'ag'] },
          { t: '<b>Workbooks</b>, dashboards or Azure Managed Grafana turn the same data into views the team watches daily.', hl: ['dash'], path: ['law', 'dash'] },
        ],
      },
      points: [
        '<b>Metrics vs logs</b>: metrics are light numbers for dashboards and fast alerts; logs are rich events for investigation. You need both.',
        '<b>Workspace design</b>: start with one workspace per environment (or a central platform one), control access with RBAC, set retention and a daily cap — log ingestion is often the biggest monitoring cost.',
        '<b>Diagnostic settings</b> are per resource, so enforce them with Azure Policy (DeployIfNotExists) and nothing gets forgotten.',
        '<b>Application Insights</b> (workspace-based): application map, live metrics, Failures and Performance views, availability (synthetic) tests, distributed tracing across services, and sampling to control volume. Connect an app with the <code>APPLICATIONINSIGHTS_CONNECTION_STRING</code> setting.',
        '<b>Alert types</b>: metric alerts (near real time), log search alerts (KQL on a schedule), activity log alerts (“someone deleted a resource”), service health alerts (Azure incidents in your regions).',
        '<b>Alert hygiene</b>: alert on what users feel (error rate, latency, availability) rather than every CPU blip. Each alert needs an owner and an action — otherwise people learn to ignore them.',
        '<b>VMs & containers</b>: the Azure Monitor Agent with data collection rules for VMs; Container insights plus managed Prometheus and Grafana for AKS.',
      ],
      code: [
        { t: 'KQL you’ll actually use', lang: 'kql', note: 'These use the Application Insights table names (<code>requests</code>, <code>exceptions</code>, <code>dependencies</code>). In the Log Analytics workspace the same data is in <code>AppRequests</code>, <code>AppExceptions</code>, <code>AppDependencies</code>.', c: R`
// Request rate, failure rate and p95 latency in 5-minute buckets
requests
| where timestamp > ago(6h)
| summarize total = count(),
            failed = countif(success == false),
            p95_ms = percentile(duration, 95)
          by bin(timestamp, 5m)
| extend failure_pct = round(100.0 * failed / total, 2)
| render timechart

// Top exceptions in the last day
exceptions
| where timestamp > ago(1d)
| summarize count() by type, outerMessage
| top 10 by count_

// Slowest dependencies (SQL, HTTP, Service Bus…)
dependencies
| where timestamp > ago(1h)
| summarize avg(duration), count() by target, type
| order by avg_duration desc` },
        { t: 'Wire up monitoring from the CLI', c: R`
az monitor log-analytics workspace create -g rg-ops -n log-shop-prod -l eastus2 --retention-time 30
lawId=$(az monitor log-analytics workspace show -g rg-ops -n log-shop-prod --query id -o tsv)
appId=$(az webapp show -g rg-shop-app-prod -n app-shop-prod-01 --query id -o tsv)

# Application Insights, stored in the workspace, connected to the web app
az monitor app-insights component create -g rg-ops --app appi-shop-prod -l eastus2 --workspace $lawId
az webapp config appsettings set -g rg-shop-app-prod -n app-shop-prod-01 --settings \
  APPLICATIONINSIGHTS_CONNECTION_STRING="$(az monitor app-insights component show -g rg-ops --app appi-shop-prod --query connectionString -o tsv)"

# Send the web app's platform logs to the workspace
az monitor diagnostic-settings create -n to-law --resource $appId --workspace $lawId \
  --logs '[{"category":"AppServiceHTTPLogs","enabled":true},{"category":"AppServiceConsoleLogs","enabled":true}]' \
  --metrics '[{"category":"AllMetrics","enabled":true}]'

# Who gets told, and an alert on HTTP 5xx
az monitor action-group create -g rg-ops -n ag-shop-oncall --short-name shoponcall \
  --action email oncall oncall@contoso.com
az monitor metrics alert create -g rg-ops -n alert-shop-5xx --scopes $appId \
  --condition "total Http5xx > 10" --window-size 5m --evaluation-frequency 1m \
  --action ag-shop-oncall --severity 2` },
      ],
      gotchas: [
        'Collecting everything at full verbosity “just in case”, then a surprise bill. Use sampling, pick log categories deliberately, set daily caps, and use cheaper log plans for noisy tables.',
        'Alerts that fire constantly and get muted. Tune thresholds (or use dynamic thresholds) and alert on user-facing symptoms.',
        'No correlation between services. Use distributed tracing (OpenTelemetry / App Insights) so one request can be followed end to end.',
      ],
      quiz: [
        ['Where are Azure Monitor logs stored and queried?', ['Blob Storage with SQL', 'A Log Analytics workspace, with KQL', 'Key Vault', 'Event Grid'], 1, 'Logs live in a workspace; KQL queries them.'],
        ['How do a resource’s platform logs (e.g. Key Vault audit events) reach a workspace?', ['Automatically', 'Through a diagnostic setting on the resource', 'Via a Service Bus queue', 'By enabling Always On'], 1, 'Diagnostic settings route resource logs and metrics.'],
        ['What does an action group do?', ['Groups resources for billing', 'Defines who or what is notified/triggered when an alert fires', 'Runs KQL', 'Stores secrets'], 1, 'Email, SMS, webhook, Logic App, Function, runbook…'],
      ],
      keywords: ['Azure Monitor', 'metrics', 'logs', 'Log Analytics workspace', 'KQL', 'Application Insights', 'OpenTelemetry', 'diagnostic setting', 'alert rule', 'action group', 'workbook', 'sampling'],
      docs: ['Azure Monitor overview', 'Application Insights OpenTelemetry', 'KQL tutorial'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-security', mod: 'operate', e: '🛡️', level: 2, mins: 14,
      title: 'Security baseline: zero trust, Defender for Cloud & private by default',
      sub: 'Layers that each catch what the last one missed.',
      plain: [
        'Security in Azure is layers, each catching what the last missed: <b>identity</b> (who can get in), <b>network</b> (what can reach what), <b>data</b> (encryption, keys, backups), <b>workloads</b> (patched, scanned, hardened) and <b>monitoring</b> (spotting what slips through). The mindset is <b>zero trust</b>: verify explicitly, use least privilege, and assume breach.',
        '<b>Microsoft Defender for Cloud</b> ties it together. It continuously checks your subscriptions against a security benchmark, gives you a <b>secure score</b> with prioritised fixes, and — with paid Defender plans — detects threats on servers, containers, databases, storage and Key Vault.',
      ],
      analogy: { e: '🏰', t: 'A castle: the moat (network), the gate guard checking IDs (identity), locked chests inside (encryption), patrols (monitoring) — and the assumption that someone will eventually get over the wall, so the crown jewels sit in a separate locked room (segmentation).' },
      points: [
        '<b>Identity first</b>: MFA for every human, Conditional Access, no standing Owner (PIM), managed identities and OIDC for workloads, regular access reviews. Most breaches start with a stolen credential.',
        '<b>Least privilege</b>: the smallest role at the smallest scope; separate prod and non-prod subscriptions; restrict who can edit pipelines and service connections — a pipeline is a road into prod.',
        '<b>Private by default</b>: switch off public network access on PaaS (SQL, Storage, Key Vault, ACR) and use private endpoints; no public IPs on VMs (Bastion instead); a WAF in front of web apps; DDoS Network Protection for high-value public IPs.',
        '<b>Protect data</b>: encryption at rest is on by default (customer-managed keys in Key Vault if you must control them), TLS 1.2+ in transit, soft delete and versioning, immutable backups, and no secrets in code (turn on secret scanning).',
        '<b>Defender for Cloud</b>: free foundational posture management gives the secure score and recommendations; Defender plans add threat detection (Servers, Containers, SQL, Storage, Key Vault, App Service…) and attack-path analysis.',
        '<b>Supply chain</b>: scan dependencies and container images, sign images, pin actions and tasks, protect branches, require reviews.',
        '<b>Detect & respond</b>: stream Defender alerts and activity logs to a SIEM such as <b>Microsoft Sentinel</b>, and keep an incident runbook — who to call, how to rotate secrets, how to isolate resources.',
      ],
      pick: {
        cols: ['Identity', 'Network', 'Data', 'Detection'],
        items: [
          ['Admins should request Owner and get it for only two hours, with approval', 0, 'PIM just-in-time role activation.'],
          ['The SQL server must not be reachable from the internet at all', 1, 'Private endpoint + public network access disabled.'],
          ['Regulators require you to control and rotate the storage encryption keys', 2, 'Customer-managed keys in Key Vault.'],
          ['Be alerted when someone runs suspicious commands on a VM', 3, 'Defender for Servers threat detection → Sentinel.'],
        ],
      },
      code: [
        { t: 'Check your posture from the CLI', c: R`
# Secure score and unhealthy recommendations
az security secure-scores list -o table
az security assessment list \
  --query "[?status.code=='Unhealthy'].{rec:displayName, resource:resourceDetails.Id}" -o table

# Which Defender plans are on? Turn one on.
az security pricing list -o table
az security pricing create -n KeyVaults --tier Standard` },
        { t: 'Quick hardening one-liners', c: R`
# Storage: no anonymous access, no shared keys, TLS 1.2
az storage account update -g rg-shop-data-prod -n stshopprod01 \
  --allow-blob-public-access false --allow-shared-key-access false --min-tls-version TLS1_2

# Web app: HTTPS only, no FTP, modern TLS
az webapp update -g rg-shop-app-prod -n app-shop-prod-01 --https-only true
az webapp config set -g rg-shop-app-prod -n app-shop-prod-01 --ftps-state Disabled --min-tls-version 1.2

# Key Vault & ACR: no public network access (once private endpoints exist)
az keyvault update -g rg-shop-app-prod -n kv-shop-prod-01 --public-network-access Disabled
az acr update -n crshopprod01 --public-network-enabled false` },
      ],
      lab: {
        goal: 'Review your subscription’s security posture and fix three findings.',
        cost: 'Free (foundational posture management).',
        steps: [
          'Portal → <b>Microsoft Defender for Cloud</b> → <b>Overview</b>. Note your <b>secure score</b>.',
          'Open <b>Recommendations</b> and sort by impact on score. Read three — each explains the risk, the affected resources and the fix.',
          'Fix one with <b>Fix</b> (quick fix) where offered, one by hand in the Portal, and one with the CLI hardening commands above.',
          'Open <b>Microsoft Entra ID → Security</b> and confirm MFA is required for your account (security defaults or a Conditional Access policy).',
          { t: 'List who holds Owner on your subscription — does each one still need it?', code: 'az role assignment list --role Owner --scope /subscriptions/$(az account show --query id -o tsv) -o table' },
          'Come back tomorrow: the score updates as resources are re-evaluated.',
        ],
      },
      gotchas: [
        'Treating the secure score as a game. Prioritise by real risk to <i>your</i> workloads — internet-facing, sensitive data — first.',
        'Locking down public access before deployment agents and admins have a private path — you lock yourself out. Build the private path first.',
        'A secret found in Git history. Deleting the file isn’t enough: rotate it immediately — assume it has been copied.',
      ],
      quiz: [
        ['What does “assume breach” mean in zero trust?', ['Ignore security', 'Design as if an attacker is already inside — segment, least privilege, monitor', 'Disable MFA', 'Only protect the edge'], 1, 'Limit the blast radius for when, not if, something gets in.'],
        ['What does Defender for Cloud’s secure score show?', ['Your monthly bill', 'How well resources follow security recommendations, with prioritised fixes', 'App performance', 'Number of users'], 1, 'It measures posture against a benchmark.'],
        ['A storage key was committed to GitHub last week; you deleted the file. Now what?', ['Nothing — it’s gone', 'Rotate the key now and move to identity-based access', 'Make the repo private', 'Rename the account'], 1, 'Assume it was copied: rotate, then remove the need for keys altogether.'],
      ],
      keywords: ['zero trust', 'defence in depth', 'least privilege', 'Defender for Cloud', 'secure score', 'CSPM', 'private endpoints', 'WAF', 'customer-managed keys', 'Microsoft Sentinel', 'secret scanning'],
      docs: ['Microsoft Defender for Cloud overview', 'Azure security baseline'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-cost', mod: 'operate', e: '💰', level: 1, mins: 12,
      title: 'Cost management: budgets, tags, reservations, savings plans & spot',
      sub: 'In the cloud, cost is an engineering metric — like latency.',
      plain: [
        'In the cloud, cost is an engineering metric like latency. You pay for what you <b>provision</b> (a VM costs the same busy or idle) and for what you <b>use</b> (requests, GB stored, data transferred). <b>Cost Management</b> shows where the money goes, <b>tags</b> attribute it to apps and teams, and <b>budgets</b> warn you early.',
        'Then pull four levers: <b>turn off</b> what you don’t need, <b>right-size</b> what you keep, <b>commit</b> to steady usage for discounts (reservations, savings plans), and <b>use cheaper capacity</b> where it fits (spot VMs, serverless, lower tiers for dev).',
      ],
      analogy: { e: '💡', t: 'Your electricity bill. Turn off lights in empty rooms (shut dev down at night), switch to LED bulbs (right-size), sign a fixed-rate contract for what you always use (reservations), and run the dishwasher at off-peak rates (spot).' },
      pick: {
        cols: ['Turn off', 'Right-size', 'Reservation / savings plan', 'Spot VMs'],
        items: [
          ['Dev VMs run 24/7 but are used 9–6 on weekdays', 0, 'Auto-shutdown or scheduled start/stop — roughly 70% fewer billed hours.'],
          ['A D8 VM averages 6% CPU all month', 1, 'Azure Advisor will suggest a smaller size; test and downsize.'],
          ['Prod app servers and database run steadily all year', 2, 'Commit for 1 or 3 years for a large discount.'],
          ['A nightly batch job that can restart if interrupted', 3, 'Spot capacity is deeply discounted but can be evicted.'],
        ],
      },
      points: [
        '<b>Visibility</b>: Cost Management → Cost analysis by resource group, service or tag; scheduled exports to storage for reporting; Azure Advisor’s cost recommendations (idle resources, right-sizing, reservation suggestions).',
        '<b>Tags & ownership</b>: enforce <code>app</code>, <code>env</code>, <code>owner</code>, <code>costCenter</code> with policy so every cost has an owner. Unowned resources are first in line for cleanup.',
        '<b>Budgets & anomaly alerts</b>: per subscription and per resource group; anomaly detection flags unusual spikes (a runaway loop, a misconfigured autoscale).',
        '<b>Reservations</b>: commit to a specific resource type, size and region (VMs, SQL, Cosmos DB, App Service…) for 1 or 3 years. <b>Savings plan for compute</b>: commit to an hourly spend that applies across compute services and regions — more flexible, slightly smaller discount.',
        '<b>Azure Hybrid Benefit</b>: reuse Windows Server / SQL Server licences you already own. <b>Dev/Test pricing</b> lowers rates for non-production subscriptions.',
        '<b>Architecture dominates</b>: scale-to-zero for spiky workloads, autoscale instead of peak-sized fleets, the right storage tier, caching to shrink the database, and watching <b>data egress</b> (traffic leaving Azure or crossing regions).',
        '<b>FinOps habits</b>: show each team its own costs, review monthly, and make cleanup part of “done” — labs and PR environments deleted automatically.',
      ],
      compare: {
        cols: ['Pay-as-you-go', 'Reservation', 'Savings plan', 'Spot'],
        rows: [
          ['Commitment', 'None', '1 or 3 years, specific resource + region', '1 or 3 years, an hourly spend', 'None'],
          ['Flexibility', 'Total', 'Low (exchanges allowed within rules)', 'High — any eligible compute, any region', 'Evicted at short notice'],
          ['Discount', '—', 'Largest for steady workloads', 'Large, a little below reservations', 'Very large'],
          ['Use for', 'Spiky, short-lived, experiments', 'Steady prod VMs, SQL, Cosmos DB', 'Steady but changing compute mix', 'Batch, CI agents, fault-tolerant work'],
        ],
      },
      code: [
        { t: 'Find and cut waste', c: R`
# Cost recommendations from Azure Advisor
az advisor recommendation list --category Cost -o table

# Disks attached to nothing (still billed)
az disk list --query "[?diskState=='Unattached'].{name:name, rg:resourceGroup, gb:diskSizeGb}" -o table

# Public IPs attached to nothing
az network public-ip list --query "[?ipConfiguration==null].{name:name, rg:resourceGroup}" -o table

# Resources with no owner tag
az resource list --query "[?tags.owner==null].{name:name, type:type, rg:resourceGroup}" -o table

# Stop a dev VM every evening
az vm auto-shutdown -g rg-shop-dev -n vm-build-01 --time 1900` },
      ],
      gotchas: [
        'Three-year reservations for workloads you’re about to move to containers. Commit only to steady, well-understood usage — or use a savings plan.',
        'Forgetting the quieter meters: log ingestion, data egress, firewall and NAT hours, idle App Service plans, snapshots and backups.',
        'Deleting a VM but leaving its disks, NIC and public IP behind. Delete by resource group, or hunt orphans regularly.',
      ],
      quiz: [
        ['A dev environment is used about 50 hours a week. Biggest easy win?', ['A 3-year reservation', 'Shut it down outside working hours', 'Upgrade to Premium', 'Move regions'], 1, 'Paying for ~50 instead of 168 hours is a huge cut.'],
        ['Which commitment is most flexible across VM families and regions?', ['Reservation', 'Savings plan for compute', 'Spot', 'Pay-as-you-go'], 1, 'Savings plans apply to eligible compute spend wherever it runs.'],
        ['Spot VMs suit…', ['A single production database', 'Interruptible batch jobs and CI agents', 'Domain controllers', 'Anything critical'], 1, 'Spot capacity can be reclaimed, so only use it for work that can restart.'],
      ],
      keywords: ['Cost Management', 'cost analysis', 'budget', 'anomaly alert', 'tags', 'Azure Advisor', 'reservation', 'savings plan', 'spot VM', 'Hybrid Benefit', 'egress', 'FinOps'],
      docs: ['Cost Management best practices', 'Azure savings plan for compute'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-reliability', mod: 'operate', e: '☂️', level: 3, mins: 16,
      title: 'Reliability: SLAs, backups & disaster recovery (RPO / RTO)',
      sub: 'Things will fail. Decide how much you can lose and how fast you must be back.',
      plain: [
        'Reliability is designing so that when things fail — and they will — users barely notice, and you can recover within an agreed time. Two numbers frame every conversation: <b>RTO</b> (Recovery Time Objective — how long can we be down?) and <b>RPO</b> (Recovery Point Objective — how much data can we afford to lose?).',
        'Azure gives you the building blocks: <b>availability zones</b> and zone-redundant services for local failures, <b>geo-replication</b> and multi-region deployments for regional disasters, <b>Azure Backup</b> for mistakes and ransomware, and <b>Azure Site Recovery</b> to replicate VMs to another region. The <b>Well-Architected Framework</b> balances reliability against its other pillars: security, cost, operational excellence and performance.',
      ],
      analogy: { e: '☂️', t: 'Insurance. Decide what you can afford to lose (RPO: the last hour of photos? none at all?) and how fast you must be back (RTO: by lunch? by next week?). More cover costs more — so buy the cover each system actually needs.' },
      d: { type: 'widget', id: 'sla' },
      points: [
        '<b>SLA</b> = Microsoft’s financially backed availability promise per service and tier (99.95% ≈ 22 minutes of downtime a month). Your app’s availability is roughly the <b>product</b> of everything in the request path — the chain is weaker than any single link.',
        '<b>SLO</b> = the target you set for your own service (e.g. 99.9% of requests succeed in under 300 ms). Measure it, and use the remaining <i>error budget</i> to decide between shipping features and fixing reliability.',
        '<b>Within a region</b>: zone-redundant services, several instances, health probes, plus retries with backoff, timeouts and circuit breakers in code, and queues to absorb spikes.',
        '<b>Across regions</b>: active-passive (warm standby — cheaper, RTO in minutes) or active-active (both serve — complex, RTO near zero). Either needs replicated data (geo-replicas, failover groups, GZRS, Cosmos DB multi-region), IaC to rebuild, and global routing (Front Door / Traffic Manager).',
        '<b>Backups</b>: Azure Backup (Recovery Services / Backup vaults) for VMs, disks, file shares, blobs, databases and AKS; use <b>immutable vaults</b> and soft delete against ransomware. Managed databases keep their own point-in-time backups too.',
        '<b>Azure Site Recovery</b> continuously replicates VMs to another region (or from on-prem) and orchestrates failover with recovery plans.',
        '<b>Practise</b>: game days and DR drills. <b>Azure Chaos Studio</b> injects faults (CPU pressure, a zone down, slow dependencies) so you find weaknesses on your schedule, not your customers’.',
      ],
      compare: {
        cols: ['Backup & restore', 'Warm standby', 'Active-passive (hot)', 'Active-active'],
        rows: [
          ['RTO', 'Hours to days', 'Tens of minutes to hours', 'Minutes', 'Near zero'],
          ['RPO', 'Since the last backup', 'Minutes (replication)', 'Seconds to minutes', 'Near zero (or conflict handling)'],
          ['Cost', '$', '$$', '$$$', '$$$$'],
          ['Complexity', 'Low', 'Medium', 'Medium–high', 'High: data consistency, routing'],
        ],
      },
      code: [
        { t: 'Backups and database geo-failover from the CLI', c: R`
# Back up a VM daily to a Recovery Services vault
az backup vault create -g rg-ops -n rsv-shop-prod -l eastus2
az backup protection enable-for-vm -g rg-ops --vault-name rsv-shop-prod \
  --vm $(az vm show -g rg-shop-prod -n vm-legacy-01 --query id -o tsv) --policy-name DefaultPolicy

# Azure SQL failover group with a secondary server in the paired region
az sql failover-group create -g rg-shop-data-prod -s sql-shop-prod-eus2 -n fog-shop \
  --partner-server sql-shop-prod-cus --add-db sqldb-shop \
  --failover-policy Automatic --grace-period 1
# Apps connect to fog-shop.database.windows.net and follow the primary after a failover

# DR drill: make the secondary the primary, on purpose
az sql failover-group set-primary -g rg-shop-data-prod -s sql-shop-prod-cus -n fog-shop` },
      ],
      gotchas: [
        'Backups nobody has ever restored. Schedule restore tests and time them — that’s your real RTO.',
        'A “multi-region” app whose database, Key Vault or DNS lives in one region: a hidden single point of failure. Map every dependency.',
        'Retrying instantly and forever during an outage — a retry storm that keeps the dependency down. Use exponential backoff with jitter and circuit breakers.',
        'Aiming for 99.999% everywhere. Each extra nine multiplies cost and complexity; match the target to business impact.',
      ],
      quiz: [
        ['RPO describes…', ['How long you can be down', 'How much data (time) you can afford to lose', 'Your monthly bill', 'Response time'], 1, 'Recovery Point Objective = the acceptable data-loss window.'],
        ['The request path uses App Service (99.95%) and SQL (99.99%). Composite availability is about…', ['99.99%', '99.95%', '99.94%', '100%'], 2, 'Multiply: 0.9995 × 0.9999 ≈ 0.9994.'],
        ['Which service replicates whole VMs to another region for DR?', ['Azure Backup', 'Azure Site Recovery', 'Front Door', 'Traffic Manager'], 1, 'Site Recovery replicates continuously and orchestrates failover.'],
      ],
      keywords: ['SLA', 'SLO', 'error budget', 'composite SLA', 'RTO', 'RPO', 'active-passive', 'active-active', 'Azure Backup', 'immutable vault', 'Site Recovery', 'failover group', 'Chaos Studio', 'Well-Architected Framework'],
      docs: ['Azure Well-Architected Framework reliability', 'Azure Site Recovery overview'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-capstone', mod: 'project', e: '🏁', level: 3, mins: 240,
      title: 'Capstone: ship a real app end to end',
      sub: 'Bicep infrastructure, a pipeline from commit to prod, Key Vault, monitoring and safe releases — together.',
      plain: [
        'Time to put every module together the way a real team would. You’ll build the <b>shop API</b>: a Node.js web app on App Service with a staging slot, Key Vault for its secret and Application Insights for telemetry — all defined in Bicep — deployed by a pipeline that tests once, deploys to dev, waits for approval, and swaps into prod.',
        'Do it in your own subscription with small SKUs and delete everything afterwards. Budget an afternoon, and expect to debug at least one RBAC or federation error — that’s part of the lesson.',
      ],
      analogy: { e: '🚗', t: 'The driving test after the lessons: the same roads you practised on, now all at once, with the examiner (production) in the passenger seat.' },
      d: {
        type: 'flow', w: 900, h: 360,
        nodes: {
          dev: { x: 80, y: 180, e: '👩‍💻', l: 'git push' },
          ci: { x: 260, y: 180, e: '🔁', l: 'Pipeline' },
          kv: { x: 520, y: 55, e: '🔐', l: 'Key Vault' },
          app: { x: 520, y: 180, e: '🌐', l: 'App Service + slot', w: 180 },
          ai: { x: 520, y: 310, e: '📈', l: 'App Insights', w: 140 },
          users: { x: 800, y: 180, e: '👥', l: 'Users' },
        },
        edges: [['dev', 'ci'], ['ci', 'kv', 'Bicep', true], ['ci', 'app', 'zip + swap'], ['app', 'kv', 'MI'], ['app', 'ai', 'telemetry'], ['users', 'app']],
        steps: [
          { t: 'You push to <code>main</code>. In each environment, the pipeline first runs <b>Bicep</b>: plan, web app + <code>staging</code> slot, Key Vault, App Insights, role assignments. Idempotent — usually “no change”.', hl: ['ci', 'kv'], path: ['dev', 'ci', 'kv'] },
          { t: '<b>Build</b> stage: install, test, zip — one artifact for every environment.', hl: ['ci'] },
          { t: '<b>Dev</b>, then <b>Prod</b> after approval: deploy the zip to the <b>staging slot</b>, smoke-test <code>/health</code>, then <b>swap</b>.', hl: ['app'], path: ['ci', 'app'], label: 'zip' },
          { t: 'At runtime the app reads its secret through a <b>Key Vault reference</b> using its managed identity — no secret in Git, the pipeline or app config.', hl: ['kv'], path: ['app', 'kv', 'app'], label: '🔑' },
          { t: 'Every request and error flows to <b>Application Insights</b>; an alert emails you if 5xx errors spike after a release — and rollback is one swap.', hl: ['ai'], path: ['app', 'ai'] },
          { t: 'Users only ever reach a version that was warmed up and tested in the exact production environment.', hl: ['users', 'app'], path: ['users', 'app'] },
        ],
      },
      points: [
        '<b>Repo layout</b>: <code>src/</code> (the app with a <code>/health</code> route), <code>infra/main.bicep</code>, <code>infra/dev.bicepparam</code>, <code>infra/prod.bicepparam</code>, <code>pipelines/deploy.yml</code>, <code>azure-pipelines.yml</code>, and a README explaining how it all runs.',
        '<b>Identity</b>: one federated service connection per environment, each scoped to its resource group with Contributor plus <i>Role Based Access Control Administrator</i> constrained to the one role the template assigns (Key Vault Secrets User).',
        '<b>Infrastructure</b>: everything in Bicep — the Portal is for looking, not clicking. Deployment outputs (the app name) feed the next steps.',
        '<b>Pipeline</b>: Build → Dev (Bicep → staging slot → smoke test → swap) → Prod (approval, then the same steps). PRs run Build only.',
        '<b>Secrets</b>: the single secret (a fake third-party API key) lives in Key Vault; the app setting is a Key Vault reference.',
        '<b>Observability</b>: the App Insights connection string comes from Bicep; one alert on 5xx; a saved KQL query for p95 latency.',
        '<b>Prove the safety nets</b>: a failing test deploys nothing; a failing <code>/health</code> stops the swap; a bad release is rolled back with one swap; one command deletes it all.',
      ],
      code: [
        { t: 'infra/main.bicep', lang: 'bicep', c: R`
param appName string
param env string
param location string = resourceGroup().location

var suffix = '$\{appName}-$\{env}'
var unique = take(uniqueString(resourceGroup().id), 6)

resource law 'Microsoft.OperationalInsights/workspaces@2022-10-01' = {
  name: 'log-$\{suffix}'
  location: location
  properties: { retentionInDays: 30, sku: { name: 'PerGB2018' } }
}

resource appi 'Microsoft.Insights/components@2020-02-02' = {
  name: 'appi-$\{suffix}'
  location: location
  kind: 'web'
  properties: { Application_Type: 'web', WorkspaceResourceId: law.id }
}

resource kv 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: 'kv-$\{appName}-$\{env}-$\{unique}'
  location: location
  properties: {
    tenantId: subscription().tenantId
    sku: { family: 'A', name: 'standard' }
    enableRbacAuthorization: true
  }
}

resource plan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: 'asp-$\{suffix}'
  location: location
  kind: 'linux'
  sku: { name: 'S1' }                  // Standard tier: needed for deployment slots
  properties: { reserved: true }
}

var siteConfig = {
  linuxFxVersion: 'NODE|22-lts'
  alwaysOn: true
  healthCheckPath: '/health'
  appSettings: [
    { name: 'APPLICATIONINSIGHTS_CONNECTION_STRING', value: appi.properties.ConnectionString }
    { name: 'PAYMENT_API_KEY', value: '@Microsoft.KeyVault(VaultName=$\{kv.name};SecretName=PaymentApiKey)' }
  ]
}

resource app 'Microsoft.Web/sites@2023-12-01' = {
  name: 'app-$\{suffix}-$\{unique}'
  location: location
  identity: { type: 'SystemAssigned' }
  properties: { serverFarmId: plan.id, httpsOnly: true, siteConfig: siteConfig }
}

resource staging 'Microsoft.Web/sites/slots@2023-12-01' = {
  parent: app
  name: 'staging'
  location: location
  identity: { type: 'SystemAssigned' }
  properties: { serverFarmId: plan.id, httpsOnly: true, siteConfig: siteConfig }
}

// "Key Vault Secrets User" for the app and its staging slot
var secretsUser = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '4633458b-17de-408a-b874-0445c86b69e6')

resource kvApp 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: kv
  name: guid(kv.id, app.id, secretsUser)
  properties: { roleDefinitionId: secretsUser, principalId: app.identity.principalId, principalType: 'ServicePrincipal' }
}

resource kvSlot 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: kv
  name: guid(kv.id, staging.id, secretsUser)
  properties: { roleDefinitionId: secretsUser, principalId: staging.identity.principalId, principalType: 'ServicePrincipal' }
}

output appName string = app.name
output keyVaultName string = kv.name` },
        { t: 'infra/dev.bicepparam (prod.bicepparam is the same with env = \'prod\')', lang: 'bicep', c: R`
using './main.bicep'
param appName = 'shop'
param env = 'dev'` },
        { t: 'azure-pipelines.yml', lang: 'yaml', c: R`
trigger:
  branches:
    include: [main]
pr:
  branches:
    include: [main]

stages:
- stage: Build
  jobs:
  - job: build
    pool:
      vmImage: ubuntu-latest
    steps:
    - script: |
        cd src
        npm ci
        npm test
        npm prune --omit=dev
      displayName: Install & test
    - task: ArchiveFiles@2
      inputs:
        rootFolderOrFile: src
        includeRootFolder: false
        archiveFile: $(Build.ArtifactStagingDirectory)/app.zip
    - publish: $(Build.ArtifactStagingDirectory)/app.zip
      artifact: drop
    - publish: infra
      artifact: infra

- stage: Dev
  dependsOn: Build
  condition: and(succeeded(), ne(variables['Build.Reason'], 'PullRequest'))
  jobs:
  - template: pipelines/deploy.yml
    parameters: { env: dev, serviceConnection: sc-shop-dev, resourceGroup: rg-shop-dev }

- stage: Prod
  dependsOn: Dev
  condition: and(succeeded(), eq(variables['Build.SourceBranch'], 'refs/heads/main'))
  jobs:
  - template: pipelines/deploy.yml
    parameters: { env: prod, serviceConnection: sc-shop-prod, resourceGroup: rg-shop-prod }` },
        { t: 'pipelines/deploy.yml — Bicep → staging slot → smoke test → swap', lang: 'yaml', c: R`
parameters:
- name: env
  type: string
- name: serviceConnection
  type: string
- name: resourceGroup
  type: string

jobs:
- deployment: deploy_$\{{ parameters.env }}
  environment: $\{{ parameters.env }}      # put the approval check on "prod"
  pool:
    vmImage: ubuntu-latest
  strategy:
    runOnce:
      deploy:
        steps:
        - task: AzureCLI@2
          name: infra
          displayName: Bicep (idempotent)
          inputs:
            azureSubscription: $\{{ parameters.serviceConnection }}
            scriptType: bash
            scriptLocation: inlineScript
            inlineScript: |
              out=$(az deployment group create -g $\{{ parameters.resourceGroup }} \
                --parameters $(Pipeline.Workspace)/infra/$\{{ parameters.env }}.bicepparam \
                --query properties.outputs -o json)
              echo "##vso[task.setvariable variable=appName;isOutput=true]$(echo "$out" | jq -r .appName.value)"

        - task: AzureWebApp@1
          displayName: Deploy to the staging slot
          inputs:
            azureSubscription: $\{{ parameters.serviceConnection }}
            appType: webAppLinux
            appName: $(infra.appName)
            deployToSlotOrASE: true
            resourceGroupName: $\{{ parameters.resourceGroup }}
            slotName: staging
            package: $(Pipeline.Workspace)/drop/app.zip

        - task: AzureCLI@2
          displayName: Smoke test staging, then swap
          inputs:
            azureSubscription: $\{{ parameters.serviceConnection }}
            scriptType: bash
            scriptLocation: inlineScript
            inlineScript: |
              host=$(az webapp show -g $\{{ parameters.resourceGroup }} -n $(infra.appName) --slot staging --query defaultHostName -o tsv)
              curl --fail --retry 6 --retry-delay 10 "https://$host/health"
              az webapp deployment slot swap -g $\{{ parameters.resourceGroup }} -n $(infra.appName) \
                --slot staging --target-slot production` },
      ],
      lab: {
        goal: 'Build the whole system in your own subscription, prove each safety net works, then tear it all down.',
        cost: 'Two S1 plans (Standard is needed for slots) for an afternoon — delete them when you finish.',
        steps: [
          'Create a repo with <code>src/</code> (the hello app plus a <code>/health</code> route returning 200), and the four files above under <code>infra/</code>, <code>pipelines/</code> and the root.',
          { t: 'Create the two resource groups:', code: 'az group create -n rg-shop-dev -l eastus2\naz group create -n rg-shop-prod -l eastus2' },
          'Create service connections <code>sc-shop-dev</code> and <code>sc-shop-prod</code> (workload identity federation), each scoped to its resource group.',
          'Because the template assigns a role, give each connection’s identity <b>Role Based Access Control Administrator</b> on its resource group, constrained to <i>Key Vault Secrets User</i> (resource group → Access control (IAM) → Add role assignment → Conditions).',
          'Create environments <code>dev</code> and <code>prod</code>, with an approval on <code>prod</code>.',
          'Run the pipeline. The first run builds the infrastructure; the app will report a Key Vault reference problem because the secret doesn’t exist yet — expected.',
          { t: 'Give yourself <i>Key Vault Secrets Officer</i> on each vault, add the secret, and restart the apps:', code: 'kv=$(az keyvault list -g rg-shop-dev --query "[0].name" -o tsv)\naz keyvault secret set --vault-name $kv -n PaymentApiKey --value fake-dev-key' },
          'Add the 5xx alert from the monitoring lesson, pointed at your email.',
          'Prove the safety nets: (1) break a test → nothing deploys; (2) make <code>/health</code> return 500 → the staging smoke test stops the swap; (3) ship a visible change to prod, then roll back with <code>az webapp deployment slot swap</code>.',
          'Open Application Insights → <b>Application map</b> and <b>Failures</b> to see your traffic — and the errors you caused on purpose.',
        ],
        cleanup: 'az group delete -n rg-shop-dev --yes --no-wait\naz group delete -n rg-shop-prod --yes --no-wait',
      },
      gotchas: [
        '<code>AuthorizationFailed … roleAssignments/write</code>: the pipeline can deploy resources but not assign roles. Add the constrained RBAC Administrator role, or pre-create the assignments.',
        'The Key Vault reference shows red: the role assignment is brand new (wait a few minutes) or the secret doesn’t exist yet.',
        'The swap fails during warm-up: the staging slot couldn’t start (wrong Node version, missing setting). Check the slot’s log stream before swapping.',
      ],
      quiz: [
        ['In the capstone, where does prod get its approval?', ['In main.bicep', 'On the prod environment’s approvals and checks', 'In App Insights', 'In Key Vault'], 1, 'Environments own approvals and checks.'],
        ['Why deploy to the staging slot and swap rather than deploying straight to production?', ['It’s cheaper', 'You smoke-test the real thing warm, swap with zero downtime, and keep the old version one swap away', 'Bicep requires slots', 'To avoid Key Vault'], 1, 'Test, swap, and roll back in seconds if needed.'],
        ['The pipeline identity fails to create a role assignment. Least-privilege fix?', ['Make it subscription Owner', 'Grant RBAC Administrator on that RG, constrained to the needed role', 'Disable RBAC', 'Use a personal account'], 1, 'Constrained delegation stops the pipeline from granting arbitrary access.'],
      ],
      keywords: ['end-to-end', 'build once deploy many', 'Bicep', 'deployment slot', 'Key Vault reference', 'managed identity', 'Application Insights', 'approval', 'rollback'],
      docs: ['Azure Pipelines deploy to App Service', 'Bicep role assignments'],
    },
  ]);
})(window.SD);
