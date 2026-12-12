// Azure module 5 — Storage, data, messaging & secrets.
(function (SD) {
  'use strict';
  const R = SD.dv.R;

  SD.dv.add([
    // ------------------------------------------------------------------
    {
      id: 'az-storage', mod: 'data', e: '🧺', level: 1, mins: 15,
      title: 'Storage accounts: Blob, Files, Queues, Tables & redundancy',
      sub: 'Cheap, durable storage — and how far apart you keep the copies.',
      plain: [
        'An Azure <b>storage account</b> holds four kinds of cheap, durable storage: <b>Blob</b> (objects of any size — images, backups, logs, a data lake), <b>Files</b> (SMB/NFS file shares you can mount), <b>Queues</b> (simple message queues) and <b>Tables</b> (a basic key-value NoSQL store).',
        'Every account keeps several copies of your data. You choose how far apart they are — the <b>redundancy</b> option — trading cost against which disasters you survive. You also pick <b>access tiers</b> so rarely used data costs less.',
      ],
      analogy: { e: '🏬', t: 'A self-storage facility. Blob is the boxes area (anything, any size), Files is a shared office cabinet you can open from your desk, Queues is the in-tray, Tables is a giant card index. Redundancy decides whether the spare copies sit on the same shelf, in other buildings, or in another city.' },
      d: { type: 'widget', id: 'blast', opts: { kind: 'storage' } },
      dTry: 'choose a redundancy option, then trigger each disaster. Try GRS with and without read access.',
      points: [
        '<b>Blob structure</b>: account → <b>containers</b> → blobs, at <code>https://&lt;account&gt;.blob.core.windows.net/&lt;container&gt;/&lt;path&gt;</code>. Turn on <b>hierarchical namespace</b> (Data Lake Storage Gen2) for real folders and analytics workloads.',
        '<b>Redundancy</b>: <i>LRS</i> 3 copies in one datacenter · <i>ZRS</i> 3 copies across zones · <i>GRS</i> LRS + an async copy in the paired region · <i>GZRS</i> ZRS + an async copy. Add <i>RA-</i> to read the secondary at any time. For production use ZRS at least; GZRS for critical data.',
        '<b>Access tiers</b>: <i>Hot</i> (frequent), <i>Cool</i> (kept ≥30 days; cheaper storage, pricier reads), <i>Cold</i> (≥90 days), <i>Archive</i> (≥180 days, offline — rehydrating takes hours). <b>Lifecycle management</b> rules move or delete blobs by age automatically.',
        '<b>Data protection</b>: soft delete for blobs and containers, versioning, point-in-time restore, immutable (WORM) storage for compliance, and a delete lock on the account.',
        '<b>Access</b>: prefer <b>Entra ID + RBAC</b> (e.g. <i>Storage Blob Data Contributor</i>) with managed identities. <b>SAS tokens</b> grant time-limited, scoped URLs (use <i>user delegation SAS</i>). <b>Account keys</b> are all-powerful master keys — disable shared-key access where you can.',
        '<b>Network</b>: disable anonymous blob access, restrict with the storage firewall or private endpoints, require TLS 1.2+.',
        '<b>Static websites</b>: a storage account can serve HTML/JS from its <code>$web</code> container — put Front Door in front for a custom domain, HTTPS and caching.',
      ],
      compare: {
        cols: ['Blob', 'Files', 'Queue', 'Table'],
        rows: [
          ['Stores', 'Unstructured objects', 'File shares (SMB / NFS)', 'Messages (up to 64 KB)', 'Key-value entities'],
          ['Access via', 'HTTPS REST / SDK (NFS, SFTP options)', 'Mount as a drive, or REST', 'REST / SDK', 'REST / SDK'],
          ['Typical use', 'Images, backups, logs, data lake, static sites', 'Lift-and-shift shares, shared config', 'Simple background job queues', 'Cheap lookups'],
          ['Grow into', '—', 'Azure NetApp Files for heavy I/O', 'Service Bus for enterprise messaging', 'Cosmos DB for global scale'],
        ],
      },
      code: [
        { t: 'A locked-down storage account, used with your Entra identity', c: R`
az storage account create -g rg-shop-data-dev -n stshopdev01 -l eastus2 \
  --sku Standard_ZRS --kind StorageV2 \
  --min-tls-version TLS1_2 --allow-blob-public-access false \
  --allow-shared-key-access false

# Give yourself a DATA role (Owner/Contributor alone can't read blob data this way)
az role assignment create --assignee $(az ad signed-in-user show --query id -o tsv) \
  --role "Storage Blob Data Contributor" \
  --scope $(az storage account show -n stshopdev01 --query id -o tsv)

az storage container create --account-name stshopdev01 -n invoices --auth-mode login
az storage blob upload --account-name stshopdev01 -c invoices \
  -f ./inv-001.pdf -n 2026/10/inv-001.pdf --auth-mode login
az storage blob list --account-name stshopdev01 -c invoices --auth-mode login -o table` },
        { t: 'Soft delete, versioning and a lifecycle policy', c: R`
az storage account blob-service-properties update -g rg-shop-data-dev --account-name stshopdev01 \
  --enable-delete-retention true --delete-retention-days 14 \
  --enable-container-delete-retention true --container-delete-retention-days 14 \
  --enable-versioning true

az storage account management-policy create -g rg-shop-data-dev \
  --account-name stshopdev01 --policy @policy.json` },
        { t: 'policy.json — logs go Cool after 30 days, deleted after a year', lang: 'json', c: R`
{
  "rules": [{
    "name": "age-out-logs",
    "enabled": true,
    "type": "Lifecycle",
    "definition": {
      "filters": { "blobTypes": ["blockBlob"], "prefixMatch": ["logs/"] },
      "actions": { "baseBlob": {
        "tierToCool": { "daysAfterModificationGreaterThan": 30 },
        "delete":     { "daysAfterModificationGreaterThan": 365 }
      } }
    }
  }]
}` },
      ],
      lab: {
        goal: 'Use a storage account the modern way — Entra ID instead of keys — and see the control-plane / data-plane split, a short-lived SAS link and soft delete with your own eyes.',
        cost: 'A Standard_LRS account holding a few bytes: well under one cent.',
        steps: [
          { t: 'Create a locked-down account (no public blobs, no shared keys, TLS 1.2+). Names must be 3–24 lowercase letters/digits and unique in Azure:', code: R`
az group create -n rg-storage-lab -l eastus2
az storage account create -g rg-storage-lab -n st<you>lab -l eastus2 --sku Standard_LRS --kind StorageV2 \
  --allow-blob-public-access false --allow-shared-key-access false --min-tls-version TLS1_2` },
          { t: 'Try to create a container with your Entra login — even if you are subscription <b>Owner</b>:', code: 'az storage container create --account-name st<you>lab -n reports --auth-mode login' },
          'It fails with an authorization error (403). Owner and Contributor are <b>control-plane</b> roles: they manage the account, not the data inside it.',
          { t: 'Give yourself a <b>data-plane</b> role on just this account, wait a minute for it to spread, and try again:', code: R`
az role assignment create --assignee $(az ad signed-in-user show --query id -o tsv) \
  --role "Storage Blob Data Contributor" \
  --scope $(az storage account show -g rg-storage-lab -n st<you>lab --query id -o tsv)
az storage container create --account-name st<you>lab -n reports --auth-mode login` },
          { t: 'Upload and list a file:', code: R`
echo "Q4 sales: 120" > q4.txt
az storage blob upload --account-name st<you>lab -c reports -n q4.txt -f q4.txt --auth-mode login
az storage blob list --account-name st<you>lab -c reports --auth-mode login -o table` },
          { t: 'Share it for one hour with a <b>user delegation SAS</b> — signed with your Entra identity, not an account key (in Cloud Shell / Linux bash):', code: R`
end=$(date -u -d '+1 hour' '+%Y-%m-%dT%H:%MZ')
url=$(az storage blob generate-sas --account-name st<you>lab -c reports -n q4.txt --permissions r \
  --expiry $end --auth-mode login --as-user --full-uri -o tsv)
curl -s "$url"` },
          'You see <i>Q4 sales: 120</i> without logging in — anyone with that URL can, until it expires. Keep SAS links short-lived and read-only.',
          { t: 'Turn on blob soft delete, delete the file, then bring it back:', code: R`
az storage account blob-service-properties update -g rg-storage-lab -n st<you>lab \
  --enable-delete-retention true --delete-retention-days 7
az storage blob delete --account-name st<you>lab -c reports -n q4.txt --auth-mode login
az storage blob undelete --account-name st<you>lab -c reports -n q4.txt --auth-mode login
az storage blob list --account-name st<you>lab -c reports --auth-mode login -o table` },
          'The file is back. Without soft delete, that delete would have been permanent.',
        ],
        cleanup: 'az group delete -n rg-storage-lab --yes --no-wait',
      },
      gotchas: [
        'Public containers left open “just for testing” — one of the most common cloud data leaks. Keep anonymous access disabled at the account level.',
        'Sharing the account key. It grants everything until someone rotates it. Use RBAC or short-lived user-delegation SAS.',
        'LRS for production data that matters: one datacenter incident makes it unavailable.',
        'Archive tier for data you might need in a hurry — rehydration can take hours.',
      ],
      quiz: [
        ['Which redundancy survives a zone outage AND keeps a copy in another region?', ['LRS', 'ZRS', 'GRS', 'GZRS'], 3, 'GZRS = three zones in the primary plus an async copy in the paired region.'],
        ['Blobs untouched for months should get cheaper automatically. Use…', ['A bigger account', 'Lifecycle management rules to Cool/Cold/Archive', 'Manual copying every week', 'Premium tier'], 1, 'Lifecycle policies tier or delete blobs by age.'],
        ['Best way for an app on Azure to read blobs?', ['Account key in config', 'Managed identity with Storage Blob Data Reader', 'A public container', 'A SAS that never expires'], 1, 'Identity-based access: nothing to leak or rotate.'],
      ],
      keywords: ['storage account', 'Blob', 'container', 'LRS', 'ZRS', 'GRS', 'GZRS', 'RA-GRS', 'access tier', 'lifecycle management', 'soft delete', 'SAS', 'Data Lake Gen2'],
      docs: ['Azure Storage redundancy', 'Access tiers for blob data'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-databases', mod: 'data', e: '🗄️', level: 2, mins: 16,
      title: 'Databases: Azure SQL, PostgreSQL, Cosmos DB & Redis',
      sub: 'Managed databases — pick by data shape and access pattern, not by fashion.',
      plain: [
        'Azure runs databases for you as PaaS: you get a connection string; Microsoft handles servers, patching, backups and high availability. The main choices are <b>Azure SQL Database</b> (the SQL Server engine), <b>Azure Database for PostgreSQL / MySQL – Flexible Server</b> (open-source engines), <b>Azure Cosmos DB</b> (globally distributed NoSQL with very fast reads) and <b>Azure Managed Redis</b> (an in-memory cache).',
        'Pick by data shape and access pattern: relational data with joins and transactions → SQL or PostgreSQL; huge scale, flexible JSON, global writes → Cosmos DB; hot data you can recompute → Redis in front of either.',
      ],
      analogy: { e: '🗃️', t: 'Strict filing cabinets with proper forms (SQL / PostgreSQL), an elastic warehouse of labelled boxes on several continents (Cosmos DB), and the sticky notes on your monitor for what you need right now (Redis).' },
      compare: {
        cols: ['Azure SQL Database', 'PostgreSQL Flexible', 'Cosmos DB', 'Managed Redis'],
        rows: [
          ['Model', 'Relational (T-SQL)', 'Relational (Postgres + extensions)', 'NoSQL JSON (also Mongo, Cassandra, Gremlin, Table APIs)', 'In-memory key-value + data structures'],
          ['Scale', 'Up (vCores); Hyperscale for 100+ TB; read replicas', 'Up; read replicas; elastic clusters for sharding', 'Out, by partition key; multi-region writes', 'Up / clustered'],
          ['Pricing', 'vCore (provisioned or serverless) or DTU', 'Compute + storage; burstable tiers', 'RU/s (manual / autoscale) or serverless', 'By size / memory'],
          ['HA & backup', 'Built-in HA, point-in-time restore, zone redundancy, geo-replicas', 'Zone-redundant HA option, point-in-time restore', 'Multi-region replication, continuous backup', 'Replication, persistence options'],
          ['Best for', '.NET / SQL Server shops, transactional apps', 'Open-source stacks: Node, Python, Java', 'Global apps, IoT, catalogs, massive scale', 'Caching, sessions, rate limits, leaderboards'],
        ],
      },
      pick: {
        cols: ['Azure SQL', 'PostgreSQL', 'Cosmos DB', 'Redis'],
        items: [
          ['An existing .NET app with stored procedures, moving from on-prem SQL Server', 0, 'Same engine, minimal changes (Managed Instance if you need SQL Agent or cross-database features).'],
          ['A new Django app with PostGIS location queries', 1, 'Postgres + extensions like PostGIS.'],
          ['User profiles read and written from five continents with low latency', 2, 'Cosmos DB with multi-region writes.'],
          ['Product pages hit the DB with identical reads; cache them for 60 seconds', 3, 'Cache-aside with Redis.'],
        ],
      },
      points: [
        '<b>Azure SQL family</b>: <i>SQL Database</i> (single DBs or elastic pools — most cloud-native apps), <i>SQL Managed Instance</i> (near-complete SQL Server compatibility for lift-and-shift), <i>SQL Server on VMs</i> (full control). Tiers: General Purpose, Business Critical (local replicas, fastest failover), Hyperscale (very large, fast scaling). <b>Serverless</b> compute auto-pauses when idle — perfect for dev.',
        '<b>PostgreSQL / MySQL Flexible Server</b>: Burstable (dev), General Purpose or Memory Optimized; optional zone-redundant HA (a standby in another zone); read replicas; maintenance windows you choose.',
        '<b>Cosmos DB essentials</b>: you pay in <b>Request Units (RU/s)</b>; data is spread by a <b>partition key</b> — choose one with many distinct, evenly used values (e.g. <code>/customerId</code>); it’s hard to change later. Five <b>consistency levels</b>, Strong → Bounded staleness → Session (default) → Consistent prefix → Eventual, trade freshness for latency and availability.',
        '<b>Backups</b>: managed databases back up automatically with <b>point-in-time restore</b> — restore to any moment in the retention window. Practise restoring; an untested backup is a guess.',
        '<b>Security</b>: Entra ID authentication with managed identities (no DB passwords in config), private endpoints, enforced TLS, encryption at rest (optionally with your own keys), auditing and Defender for SQL.',
        '<b>Schema changes in CI/CD</b>: run migrations from the pipeline (EF Core migrations, Flyway, Liquibase, DACPAC). Make them backward-compatible — <i>expand, migrate, contract</i> — so old and new app versions can run side by side during a rollout.',
      ],
      code: [
        { t: 'Azure SQL with Entra-only authentication (no SQL passwords)', c: R`
az sql server create -g rg-shop-data-dev -n sql-shop-dev-01 -l eastus2 \
  --enable-ad-only-auth \
  --external-admin-principal-type Group \
  --external-admin-name grp-shop-dbadmins \
  --external-admin-sid $(az ad group show --group grp-shop-dbadmins --query id -o tsv)

# A serverless database that pauses after 60 idle minutes
az sql db create -g rg-shop-data-dev -s sql-shop-dev-01 -n sqldb-shop \
  --edition GeneralPurpose --compute-model Serverless --family Gen5 \
  --capacity 2 --auto-pause-delay 60

# Restore to a point in time (creates a new database)
az sql db restore -g rg-shop-data-dev -s sql-shop-dev-01 -n sqldb-shop \
  --dest-name sqldb-shop-restored --time "2026-10-16T09:30:00Z"` },
        { t: 'Let the web app’s managed identity into the database', lang: 'sql', note: 'Run inside <code>sqldb-shop</code> while signed in as a member of the Entra admin group. The app then connects with <code>Authentication=Active Directory Default</code> — no password.', c: R`
-- The user name is the web app's name (its managed identity)
CREATE USER [app-shop-dev-01] FROM EXTERNAL PROVIDER;
ALTER ROLE db_datareader ADD MEMBER [app-shop-dev-01];
ALTER ROLE db_datawriter ADD MEMBER [app-shop-dev-01];` },
        { t: 'PostgreSQL Flexible Server and Cosmos DB quick starts', c: R`
az postgres flexible-server create -g rg-shop-data-dev -n psql-shop-dev-01 -l eastus2 \
  --tier Burstable --sku-name Standard_B1ms --storage-size 32 --version 16 \
  --public-access None
# then: add an Entra admin and switch off password authentication

az cosmosdb create -g rg-shop-data-dev -n cosmos-shop-dev-01 \
  --locations regionName=eastus2 failoverPriority=0 isZoneRedundant=true \
  --default-consistency-level Session
az cosmosdb sql database create -g rg-shop-data-dev -a cosmos-shop-dev-01 -n shop
az cosmosdb sql container create -g rg-shop-data-dev -a cosmos-shop-dev-01 -d shop -n orders \
  --partition-key-path /customerId --throughput 400` },
      ],
      gotchas: [
        'A Cosmos DB partition key like <code>/country</code>: a few huge partitions take all the traffic (“hot partitions”) and you pay for throttling. Choose high-cardinality keys.',
        'A migration that renames a column in one step breaks the old app version still running mid-rollout. Expand → migrate → contract.',
        'Connection storms: every scaled-out instance opens a big pool. Size pools sensibly (and use PgBouncer on Postgres Flexible Server).',
        'A dev database left on Business Critical or high RU/s over the weekend. Use serverless / autoscale, plus budgets.',
      ],
      quiz: [
        ['In Cosmos DB, what decides how data is spread across partitions?', ['The region', 'The partition key', 'The consistency level', 'The RU price'], 1, 'Pick a key with many distinct, evenly used values.'],
        ['Which feature restores a database to how it was at 09:30 yesterday?', ['Geo-replication', 'Point-in-time restore', 'Read replicas', 'Elastic pools'], 1, 'Automatic backups enable PITR within the retention window.'],
        ['A dev Azure SQL DB is used two hours a day. Cheapest sensible option?', ['Business Critical', 'Serverless with auto-pause', 'Hyperscale', 'A 64-vCore VM'], 1, 'Serverless bills per second of use and pauses when idle.'],
      ],
      keywords: ['Azure SQL Database', 'SQL Managed Instance', 'serverless', 'Hyperscale', 'PostgreSQL Flexible Server', 'Cosmos DB', 'Request Units', 'partition key', 'consistency levels', 'Managed Redis', 'point-in-time restore', 'expand-contract'],
      docs: ['Azure SQL Database overview', 'Cosmos DB partitioning', 'Azure Database for PostgreSQL flexible server'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-messaging', mod: 'data', e: '📬', level: 2, mins: 14,
      title: 'Messaging: Service Bus, Event Grid, Event Hubs & Storage Queues',
      sub: 'Put a message in between and services stop waiting on — and breaking — each other.',
      plain: [
        'Services shouldn’t always call each other directly. Put a message in between and the sender doesn’t wait, the receiver can be down for a while, and bursts get smoothed out. Azure has four messaging services, each for a different job.',
        '<b>Service Bus</b> is an enterprise broker (queues and pub/sub topics) for commands and business transactions that must not be lost. <b>Event Grid</b> pushes small “something happened” notifications (a blob was created, a resource changed) to many subscribers. <b>Event Hubs</b> ingests huge streams of telemetry and logs — millions of events per second, Kafka-compatible. <b>Storage Queues</b> are the simplest, cheapest queue.',
      ],
      analogy: { e: '📮', t: 'Service Bus is registered post with tracking and signatures. Event Grid is a notification pinging everyone’s phone (“parcel arrived”). Event Hubs is a conveyor belt of sensor readings that many teams can replay. Storage Queues are a simple in-tray.' },
      d: {
        type: 'flow', w: 900, h: 360,
        nodes: {
          api: { x: 90, y: 180, e: '🛒', l: 'Checkout API', w: 130 },
          sb: { x: 330, y: 180, e: '🚌', l: 'Topic: orders', w: 140 },
          bill: { x: 590, y: 85, e: '💳', l: 'Billing sub', w: 130 },
          ship: { x: 590, y: 285, e: '🚚', l: 'Shipping sub', w: 130 },
          dlq: { x: 820, y: 85, e: '☠️', l: 'Dead-letter', w: 120 },
        },
        edges: [['api', 'sb', 'send'], ['sb', 'bill'], ['sb', 'ship'], ['bill', 'dlq', 'after 10 fails', true]],
        steps: [
          { t: 'The checkout API publishes an <code>OrderPlaced</code> message to the <b>orders topic</b> and answers the user immediately — it doesn’t wait for billing or shipping.', hl: ['api', 'sb'], path: ['api', 'sb'], label: 'order' },
          { t: 'Every <b>subscription</b> gets its own copy. Billing processes its copy at its own pace…', hl: ['bill'], path: ['sb', 'bill'], label: 'copy' },
          { t: '…and Shipping gets another. Shipping down for maintenance? Its messages wait safely in its subscription until it returns.', hl: ['ship'], path: ['sb', 'ship'], label: 'copy' },
          { t: 'Receivers use <b>peek-lock</b>: the message is hidden while being processed, then <i>completed</i>. If Billing crashes mid-way, the lock expires and the message is delivered again — so handlers must be <b>idempotent</b>.', hl: ['bill'] },
          { t: 'A “poison” message that fails 10 times moves to the <b>dead-letter queue</b> for a human to inspect — instead of blocking everything behind it.', bad: ['dlq'], path: ['bill', 'dlq'], label: '☠️' },
        ],
      },
      compare: {
        cols: ['Service Bus', 'Event Grid', 'Event Hubs', 'Storage Queue'],
        rows: [
          ['Pattern', 'Queues + pub/sub topics', 'Push events to subscribers', 'Partitioned, replayable stream', 'Simple queue'],
          ['Payload', 'Commands / transactions (256 KB; larger on Premium)', 'Small event notifications', 'High-volume telemetry', 'Up to 64 KB'],
          ['Stand-out features', 'FIFO sessions, dead-letter, duplicate detection, transactions, scheduled messages', 'Filtering, retries, dead-letter, CloudEvents schema', 'Consumer groups, retention, Kafka endpoint, Capture to storage', 'Very cheap, very large queues'],
          ['Use for', 'Orders, payments, workflows', 'Blob created → process it; resource events', 'IoT, clickstream, logs → analytics', 'Simple background jobs'],
        ],
      },
      pick: {
        cols: ['Service Bus', 'Event Grid', 'Event Hubs', 'Storage Queue'],
        items: [
          ['Payment commands that must be processed in order per customer and never lost', 0, 'Service Bus sessions give FIFO per key; dead-lettering keeps failures.'],
          ['Run a function whenever a new image lands in a blob container', 1, 'Blob-created events are published through Event Grid.'],
          ['Two million sensor readings a second, analysed in near real time and replayable', 2, 'Event Hubs is the big-stream ingestion service (Kafka compatible).'],
          ['A hobby app needs a background queue for thumbnail jobs', 3, 'Cheapest and simplest.'],
        ],
      },
      points: [
        '<b>Queue vs topic</b>: a queue has one logical consumer (competing workers share the load); a topic fans out a copy to every subscription (each with optional filters).',
        '<b>Peek-lock & at-least-once</b>: receivers lock a message, process it, then complete it. Crash → the lock expires → redelivery. Handlers must be <b>idempotent</b>.',
        '<b>Dead-letter queues</b> catch messages that keep failing or expire. Monitor DLQ depth and alert on it.',
        '<b>Sessions</b> (Service Bus) guarantee ordered processing per key — e.g. per order ID.',
        '<b>Events vs messages</b>: an <i>event</i> says “this happened, react if you care” — the publisher doesn’t care who listens. A <i>message</i> says “please do this” — the sender expects it done.',
        '<b>Event Hubs</b>: partitions give parallelism and per-partition order; consumers track their own position, so many apps read the same stream at their own speed and can replay within the retention window.',
        '<b>Auth</b>: use Entra roles such as <i>Azure Service Bus Data Sender / Receiver</i> with managed identities, rather than connection strings carrying SAS keys.',
      ],
      code: [
        { t: 'Service Bus: a queue, a topic and two subscriptions', c: R`
az servicebus namespace create -g rg-shop-app-dev -n sb-shop-dev-01 -l eastus2 --sku Standard
az servicebus queue create -g rg-shop-app-dev --namespace-name sb-shop-dev-01 -n thumbnails \
  --max-delivery-count 10 --default-message-time-to-live P7D

az servicebus topic create -g rg-shop-app-dev --namespace-name sb-shop-dev-01 -n orders
az servicebus topic subscription create -g rg-shop-app-dev --namespace-name sb-shop-dev-01 --topic-name orders -n billing
az servicebus topic subscription create -g rg-shop-app-dev --namespace-name sb-shop-dev-01 --topic-name orders -n shipping

# Let the API's managed identity send messages
az role assignment create --assignee-object-id <principalId> --assignee-principal-type ServicePrincipal \
  --role "Azure Service Bus Data Sender" \
  --scope $(az servicebus namespace show -g rg-shop-app-dev -n sb-shop-dev-01 --query id -o tsv)` },
        { t: 'Send a message with no connection string (Node.js)', lang: 'js', c: R`
import { ServiceBusClient } from "@azure/service-bus";
import { DefaultAzureCredential } from "@azure/identity";

const sb = new ServiceBusClient("sb-shop-dev-01.servicebus.windows.net", new DefaultAzureCredential());
const sender = sb.createSender("orders");
// messageId lets Service Bus drop duplicates (when duplicate detection is on)
await sender.sendMessages({ body: { orderId: "o-1042", total: 59.9 }, messageId: "o-1042" });
await sender.close();` },
      ],
      gotchas: [
        'Using Event Grid for work that must be done — it has no back-pressure or long retention. Service Bus for work, Event Grid for notifications.',
        'Ignoring the dead-letter queue. Messages pile up silently — alert on DLQ count.',
        'Big payloads inside messages. Put the file in Blob Storage and send a reference (the “claim check” pattern).',
      ],
      quiz: [
        ['Billing and Shipping must both receive every order. Use…', ['One Service Bus queue', 'A Service Bus topic with two subscriptions', 'Two Storage Queues and send twice', 'An Event Hubs partition'], 1, 'Topics fan out a copy to each subscription.'],
        ['A message fails more times than the max delivery count. Then it…', ['Is deleted', 'Moves to the dead-letter queue', 'Is retried forever', 'Goes to Event Grid'], 1, 'DLQs hold poison messages for inspection.'],
        ['Which service is built for millions of telemetry events per second, with replay?', ['Storage Queues', 'Event Grid', 'Event Hubs', 'Service Bus Basic'], 2, 'Event Hubs is a partitioned, retained event stream.'],
      ],
      keywords: ['Service Bus', 'queue', 'topic', 'subscription', 'peek-lock', 'dead-letter queue', 'sessions', 'Event Grid', 'Event Hubs', 'partition', 'consumer group', 'idempotent', 'claim check'],
      docs: ['Choose between Azure messaging services', 'Service Bus queues, topics, and subscriptions'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-keyvault', mod: 'data', e: '🔐', level: 2, mins: 14,
      title: 'Key Vault & secrets: no passwords in code',
      sub: 'One guarded, audited place for the secrets you can’t avoid.',
      plain: [
        '<b>Azure Key Vault</b> is a secure store for <b>secrets</b> (passwords, connection strings, API keys), <b>keys</b> (encryption keys, optionally in hardware security modules) and <b>certificates</b> (TLS certs with automatic renewal). Apps fetch what they need at runtime using their managed identity — so nothing sensitive lives in code, config files or pipeline variables.',
        'Better still: where a service accepts Entra ID tokens (SQL, Storage, Service Bus, Cosmos DB), skip the secret entirely. Key Vault is for the secrets you genuinely can’t avoid — third-party API keys, legacy passwords, certificates.',
      ],
      analogy: { e: '🏦', t: 'A bank’s safe-deposit room. Valuables sit in the vault, every visit is logged, and only people on the list (RBAC) get in. Staff use their ID badge (managed identity) — nobody carries a copy of the key in their pocket (code).' },
      d: {
        type: 'flow', w: 900, h: 340,
        nodes: {
          pipe: { x: 120, y: 80, e: '🚀', l: 'Admin / pipeline', w: 150 },
          app: { x: 120, y: 270, e: '🌐', l: 'Web app (MI)', w: 140 },
          kv: { x: 440, y: 175, e: '🔐', l: 'Key Vault' },
          log: { x: 760, y: 175, e: '📋', l: 'Audit logs' },
        },
        edges: [['pipe', 'kv', 'set'], ['app', 'kv', 'get'], ['kv', 'log', 'every access']],
        steps: [
          { t: 'An admin or pipeline stores a secret: <code>PaymentApiKey</code>. Secrets are <b>versioned</b> — older versions stay until you disable them.', hl: ['kv'], path: ['pipe', 'kv'], label: 'set' },
          { t: 'The web app’s setting holds only a <b>reference</b>: <code>@Microsoft.KeyVault(SecretUri=https://kv-shop.vault.azure.net/secrets/PaymentApiKey/)</code>.', hl: ['app'] },
          { t: 'App Service uses the app’s <b>managed identity</b> (role <i>Key Vault Secrets User</i>) to fetch the value; your code just reads an environment variable.', hl: ['app', 'kv'], path: ['app', 'kv', 'app'], label: 'secret' },
          { t: 'Every access is logged once you enable diagnostic settings → Log Analytics: who read what, and when.', hl: ['log'], path: ['kv', 'log'] },
          { t: '<b>Rotate</b> by adding a new version. Unversioned references pick up the latest (App Service refreshes them periodically, or on restart).', hl: ['kv'] },
        ],
      },
      points: [
        '<b>Permission model</b>: use <b>Azure RBAC</b> (<i>Key Vault Secrets User</i> to read, <i>Secrets Officer</i> to manage, <i>Administrator</i> for everything) rather than legacy access policies — consistent with the rest of Azure, and assignable per secret.',
        '<b>Soft delete & purge protection</b>: deleted vaults and secrets are recoverable for 7–90 days; purge protection stops anyone — even admins — from permanently deleting during that window. Turn it on for prod.',
        '<b>Networking</b>: disable public access and use a private endpoint (allow trusted Microsoft services if needed).',
        '<b>One vault per app per environment</b> (<code>kv-shop-dev</code>, <code>kv-shop-prod</code>) keeps the blast radius small and access simple.',
        '<b>Pipelines</b>: Azure Pipelines can link a <i>variable group</i> to a vault; GitHub Actions can read secrets after OIDC login. Still, prefer apps reading at runtime over pipelines copying values around.',
        '<b>Certificates & keys</b>: Key Vault can auto-renew certificates from integrated CAs and hold customer-managed keys (CMK) that encrypt Storage, SQL and disks.',
        '<b>Azure App Configuration</b> is the companion for non-secret settings and <b>feature flags</b>, with Key Vault references for the secret ones.',
      ],
      code: [
        { t: 'Create a vault (RBAC mode) and store a secret', c: R`
az keyvault create -g rg-shop-app-dev -n kv-shop-dev-01 -l eastus2 \
  --enable-rbac-authorization true --enable-purge-protection true --retention-days 30

# Writing secrets needs a data role, even for the vault's creator
az role assignment create --assignee $(az ad signed-in-user show --query id -o tsv) \
  --role "Key Vault Secrets Officer" \
  --scope $(az keyvault show -n kv-shop-dev-01 --query id -o tsv)

az keyvault secret set --vault-name kv-shop-dev-01 -n PaymentApiKey --value "<the-key>"
az keyvault secret show --vault-name kv-shop-dev-01 -n PaymentApiKey --query value -o tsv
az keyvault secret list-versions --vault-name kv-shop-dev-01 -n PaymentApiKey -o table` },
        { t: 'Wire it into App Service with a reference', c: R`
# The app's identity must hold "Key Vault Secrets User" on the vault (see the identity lesson)
az webapp config appsettings set -g rg-shop-app-dev -n app-shop-dev-01 --settings \
  "PAYMENT_API_KEY=@Microsoft.KeyVault(VaultName=kv-shop-dev-01;SecretName=PaymentApiKey)"` },
      ],
      lab: {
        goal: 'Have an App Service app read a Key Vault secret with zero secrets in its configuration.',
        cost: 'Key Vault operations cost fractions of a cent; the B1 app is the main cost.',
        steps: [
          'Reuse the app from the App Service lab (<code>app-hello-&lt;you&gt;</code> in <code>rg-appsvc-lab</code>), or create it again.',
          { t: 'Create a vault and give yourself permission to manage secrets:', code: R`
az keyvault create -g rg-appsvc-lab -n kv-lab-<you> -l eastus2 --enable-rbac-authorization true
az role assignment create --assignee $(az ad signed-in-user show --query id -o tsv) \
  --role "Key Vault Secrets Officer" --scope $(az keyvault show -n kv-lab-<you> --query id -o tsv)` },
          { t: 'Add a secret:', code: 'az keyvault secret set --vault-name kv-lab-<you> -n Greeting --value "Hello from Key Vault"' },
          { t: 'Turn on the app’s managed identity and let it read secrets:', code: R`
principalId=$(az webapp identity assign -g rg-appsvc-lab -n app-hello-<you> --query principalId -o tsv)
az role assignment create --assignee-object-id $principalId --assignee-principal-type ServicePrincipal \
  --role "Key Vault Secrets User" --scope $(az keyvault show -n kv-lab-<you> --query id -o tsv)` },
          { t: 'Point the app setting at the secret:', code: 'az webapp config appsettings set -g rg-appsvc-lab -n app-hello-<you> \\\n  --settings "APP_ENV=@Microsoft.KeyVault(VaultName=kv-lab-<you>;SecretName=Greeting)"' },
          'Refresh the site: <i>env=Hello from Key Vault</i>. In the Portal → app → <b>Environment variables</b>, the setting shows a green Key Vault tick. Red? The role assignment hasn’t propagated yet — wait a minute and restart the app.',
          'Set a new value for the secret, restart the app, and watch the page change: rotation without touching the app’s config.',
        ],
        cleanup: 'az group delete -n rg-appsvc-lab --yes\n# Deleted vaults are soft-deleted; purge to free the name (no purge protection in this lab)\naz keyvault purge -n kv-lab-<you>',
      },
      gotchas: [
        'The secret is in Key Vault — and also in a pipeline variable, a .env file and a wiki page. The vault only helps if it holds the <i>only</i> copy.',
        'One shared vault for every app and environment: anyone who can read one app’s prod secrets can read them all.',
        'With purge protection on, a deleted vault can’t be purged until retention ends — and its name stays taken meanwhile.',
      ],
      quiz: [
        ['How should an App Service app get a secret from Key Vault?', ['Store a vault master key in app settings', 'Managed identity + Key Vault reference (or the SDK)', 'Copy the value into code', 'Make the vault public'], 1, 'Identity-based access: no secret needed to fetch the secret.'],
        ['What does purge protection do?', ['Encrypts secrets', 'Prevents permanent deletion during the soft-delete retention period', 'Rotates secrets', 'Blocks reads'], 1, 'Nobody can purge until retention expires.'],
        ['Which role lets an app READ secret values?', ['Key Vault Reader', 'Key Vault Secrets User', 'Contributor', 'Key Vault Crypto User'], 1, 'Key Vault Reader sees metadata only; Secrets User can read values.'],
      ],
      keywords: ['Key Vault', 'secret', 'key', 'certificate', 'Key Vault reference', 'RBAC permission model', 'soft delete', 'purge protection', 'rotation', 'App Configuration', 'feature flags'],
      docs: ['Azure Key Vault overview', 'Key Vault references for App Service'],
    },
  ]);
})(window.SD);
