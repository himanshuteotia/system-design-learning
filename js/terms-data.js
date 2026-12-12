// The vocabulary of system design: qualities you want, how you measure them,
// and the techniques that push them up or down. Everything on the Terms pages
// (map, lab, story, quiz) is generated from this one file.
(function (SD) {
  'use strict';
  const T = (SD.terms = {});

  T.groups = {
    speed: { name: 'Speed', emoji: '🚀', color: 'basics' },
    up: { name: 'Staying up', emoji: '🟢', color: 'scale' },
    data: { name: 'Data safety', emoji: '🗄️', color: 'data' },
    growth: { name: 'Growth', emoji: '📈', color: 'speed' },
    ops: { name: 'Running it', emoji: '🔭', color: 'comm' },
  };

  // ---------------------------------------------------------------- qualities
  // better: 'lower' means less is better for the raw metric (we still show "more bar = better").
  T.qualities = {
    latency: {
      name: 'Latency', emoji: '⏱️', group: 'speed', better: 'lower',
      short: 'How long ONE request takes, from asking to getting the answer.',
      hook: 'Latency = Lag. Lower is better.',
      analogy: 'Minutes from ordering until the plate lands on your table.',
      detail: ['Measured in milliseconds per request.', 'Users feel it directly: ~100 ms feels instant, 1 s feels slow, 10 s feels broken.', 'Always talk in percentiles: p50 is the typical user, p99 is the slowest 1%.', 'Added by distance, network hops, disk reads, locks and waiting in queues.'],
      say: ['“p99 latency on checkout jumped from 200 ms to 900 ms after the release.”', '“We can cut latency by caching the product page at the edge.”', '“This call is on the critical path, so its latency adds straight to page load.”'],
      confuse: [{ id: 'throughput', diff: 'Latency is how long ONE request takes; throughput is how MANY finish per second. A highway can move lots of cars (high throughput) even when each trip is long (high latency).' }],
      iq: 'latency-vs-throughput',
    },
    throughput: {
      name: 'Throughput', emoji: '🚚', group: 'speed', better: 'higher',
      short: 'How MANY requests or jobs the system finishes per second.',
      hook: 'Throughput = how much gets put THROUGH.',
      analogy: 'Plates the kitchen sends out per hour.',
      detail: ['Measured in requests/sec (RPS, QPS), messages/sec or MB/sec.', 'Raised by doing work in parallel: more servers, more workers, batching.', 'Capped by the slowest stage — the bottleneck.', 'Run near the limit and queues form, so latency shoots up.'],
      say: ['“The pipeline handles 50K events/sec; the sale needs 200K.”', '“Batching writes tripled throughput but added ~50 ms of latency.”', '“The database is the bottleneck — more app servers won’t raise throughput.”'],
      confuse: [{ id: 'latency', diff: 'Throughput = how many per second; latency = how long each one takes.' }, { name: 'Bandwidth', diff: 'Bandwidth is the most a link COULD carry; throughput is what actually gets through. A 1 Gbps line can still deliver 50 Mbps if the server is slow.' }],
      iq: 'latency-vs-throughput',
    },
    availability: {
      name: 'Availability', emoji: '🟢', group: 'up', better: 'higher',
      short: 'The share of time the system is up and answering.',
      hook: 'Available = it Answers when you call.',
      analogy: 'The restaurant is open whenever you show up.',
      detail: ['Measured as uptime %, the “nines”: 99.9% ≈ 8.8 h down per year, 99.99% ≈ 53 min.', 'Killed by single points of failure — one box that takes everything down.', 'Bought with redundancy, failover, load balancing and multiple zones/regions.', 'During a network split it competes with consistency (CAP theorem).'],
      say: ['“Our SLO is 99.95% availability for the public API.”', '“The database is a single point of failure — if it crashes, availability is zero.”', '“Running active-active in two regions will raise availability.”'],
      confuse: [{ id: 'reliability', diff: 'Available = it answers. Reliable = it answers CORRECTLY, consistently, over time. A site that is up but shows wrong prices is available, not reliable.' }, { id: 'durability', diff: 'Availability is about being reachable right now; durability is about data never being lost. A database can be down (unavailable) and still lose nothing (durable).' }],
      lesson: 'load-balancer', iq: 'availability-nines',
    },
    reliability: {
      name: 'Reliability', emoji: '🎯', group: 'up', better: 'higher',
      short: 'It does the right thing, correctly, every time, over a long period.',
      hook: 'Reliable = you can RELY on it.',
      analogy: 'Every order comes out right — not just the restaurant being open.',
      detail: ['Broader than availability: up AND correct AND consistent over time.', 'Measured with error rate, success rate and MTBF (time between failures).', 'Improved by redundancy, retries, validation, testing and careful rollouts.', 'Google’s SRE stands for Site RELIABILITY Engineering.'],
      say: ['“Reliability is this quarter’s focus — keep the error rate under 0.1%.”', '“Retries took the payment call from 99.5% to 99.95% success.”'],
      confuse: [{ id: 'availability', diff: 'Availability is one part of reliability. Reliable also means correct results.' }, { id: 'resilience', diff: 'Reliability = it rarely fails. Resilience = it recovers well when it does fail.' }],
    },
    resilience: {
      name: 'Resilience', emoji: '🩹', group: 'up', better: 'higher',
      short: 'How well the system takes a hit and bounces back to normal.',
      hook: 'Resilient = it REBOUNDS.',
      analogy: 'The head chef calls in sick; the sous-chef takes over and service is back to normal in minutes.',
      detail: ['About recovering and degrading gracefully — not about never failing.', 'Measured by MTTR (mean time to recover) and RTO.', 'Built with timeouts, circuit breakers, retries, bulkheads, queues, failover and good monitoring.', 'Chaos engineering tests it on purpose (Netflix’s Chaos Monkey kills servers in production).'],
      say: ['“To be resilient to a payments outage, checkout should queue orders and confirm them later.”', '“Better alerts cut MTTR from 40 to 8 minutes — that’s real resilience.”'],
      confuse: [{ id: 'fault-tolerance', diff: 'Fault tolerance = users notice NOTHING when a part fails. Resilience = things may wobble or degrade, but they recover quickly.' }, { id: 'reliability', diff: 'Reliability is about failing rarely; resilience is about recovering fast.' }],
      iq: 'circuit-breaker',
    },
    'fault-tolerance': {
      name: 'Fault tolerance', emoji: '🛟', group: 'up', better: 'higher',
      short: 'Keeps working normally even while some parts are broken.',
      hook: 'Fault? Tolerated — nobody even notices.',
      analogy: 'Two ovens: one breaks mid-service and dinners keep coming out on time.',
      detail: ['Achieved with redundancy: N+1 or N+2 copies of every critical part.', 'Described as how many simultaneous failures you survive (a 5-node Raft cluster survives 2).', 'It costs money: spare capacity sits idle until something breaks.'],
      say: ['“With three replicas across zones, we tolerate a full zone outage.”', '“The cluster is N+1 — we can lose any single node with no impact.”'],
      confuse: [{ id: 'resilience', diff: 'Fault tolerance hides the failure completely; resilience recovers from it.' }],
    },
    durability: {
      name: 'Durability', emoji: '💾', group: 'data', better: 'higher',
      short: 'Once the system says “saved”, that data is never lost.',
      hook: 'Durable = Data Doesn’t Disappear.',
      analogy: 'Your reservation is written in the book in ink — a power cut doesn’t erase it.',
      detail: ['About data, not about being up.', 'Bought with write-ahead logs, copies on several disks/zones, and backups.', 'Measured as the chance of losing data (S3 promises 11 nines) and RPO (how much recent data you could lose).', 'Saying “saved” before the data is safely copied trades durability for speed.'],
      say: ['“We only acknowledge a write after it’s on two replicas, for durability.”', '“Our RPO is 5 minutes — in the worst case we lose 5 minutes of data.”'],
      confuse: [{ id: 'availability', diff: 'Down for an hour but nothing lost = durable, not available.' }, { id: 'consistency', diff: 'Durable = not lost. Consistent = everyone sees the same, latest value.' }],
      lesson: 'replication',
    },
    consistency: {
      name: 'Consistency', emoji: '🤝', group: 'data', better: 'higher',
      short: 'Everyone reading the data sees the same, latest value.',
      hook: 'Consistent = the same story from every waiter.',
      analogy: 'Every waiter tells you the same list of today’s specials.',
      detail: ['Strong: every read sees the latest write. Eventual: copies catch up after a short delay.', 'Measured by staleness / replication lag.', 'Costs latency (nodes must agree) and, during network splits, availability (CAP).', '⚠️ The “C” in ACID is a different idea: data always obeys its rules (e.g. no negative balance).'],
      say: ['“Likes can be eventually consistent; account balances must be strongly consistent.”', '“We need read-your-writes consistency so users always see their own comment.”'],
      confuse: [{ id: 'durability', diff: 'Consistency is about everyone agreeing; durability is about not losing data.' }, { name: 'ACID’s “C”', diff: 'CAP consistency = all copies show the latest value. ACID consistency = a transaction never breaks the rules (constraints). Same word, two meanings.' }],
      lesson: 'cap-theorem', iq: 'cap-theorem',
    },
    scalability: {
      name: 'Scalability', emoji: '📈', group: 'growth', better: 'higher',
      short: 'It can handle more load by adding resources, without a redesign.',
      hook: 'Scalable = it Scales with your Sales.',
      analogy: 'Adding tables and opening new branches as the restaurant gets famous.',
      detail: ['Vertical (a bigger machine) or horizontal (more machines).', 'Good scalability: 2× machines ≈ 2× throughput, and cost per request stays flat.', 'Blocked by shared bottlenecks: one database, a global lock, a hot key.', 'Not the same as performance: fast for one user ≠ fast for a million.'],
      say: ['“The stateless API scales horizontally; the database is our scaling limit.”', '“Sharding by user_id lets storage scale linearly.”'],
      confuse: [{ id: 'elasticity', diff: 'Scalability = it CAN grow. Elasticity = it grows AND shrinks automatically with demand.' }, { name: 'Performance', diff: 'Performance = fast at today’s load. Scalability = stays fast as load grows.' }],
      lesson: 'scaling', iq: 'vertical-vs-horizontal',
    },
    elasticity: {
      name: 'Elasticity', emoji: '🪢', group: 'growth', better: 'higher',
      short: 'Adds capacity automatically when busy and removes it when quiet.',
      hook: 'Elastic = stretches and snaps back like a rubber band.',
      analogy: 'Calling in extra waiters for Friday night and sending them home on Monday.',
      detail: ['Needs scalability first — you can’t auto-add what can’t be added.', 'Done with autoscaling on CPU, requests or queue depth; serverless is very elastic.', 'Measured by time-to-scale and how closely cost follows load.'],
      say: ['“The workers are elastic — they scale on queue depth from 2 to 200.”', '“Autoscaling warm-up is 3 minutes, so we pre-scale before the 9 PM push.”'],
      confuse: [{ id: 'scalability', diff: 'You can be scalable without being elastic (someone adds servers by hand).' }],
      iq: 'auto-scaling',
    },
    observability: {
      name: 'Observability', emoji: '🔭', group: 'ops', better: 'higher',
      short: 'How well you can see what is happening inside the system from the outside.',
      hook: 'Observable = you can OBSERVE it: metrics, logs, traces.',
      analogy: 'The manager’s screen shows every ticket, every timer, and which station is falling behind.',
      detail: ['Three pillars: metrics (numbers), logs (events), traces (one request’s path).', 'You can’t fix what you can’t see — it’s what drives MTTR down.', 'Alert on what users feel (errors, latency), not on every CPU blip.'],
      say: ['“We need better observability — we couldn’t tell which service caused the slowdown.”', '“Add a trace id so we can follow one request across all services.”'],
      confuse: [{ name: 'Monitoring', diff: 'Monitoring watches known problems (dashboards, alerts). Observability lets you ask NEW questions about problems you didn’t predict.' }],
      iq: 'observability',
    },
    cost: {
      name: 'Cost efficiency', emoji: '💰', group: 'ops', better: 'higher',
      short: 'Getting the qualities you need without wasting money.',
      hook: 'Every extra “nine” costs roughly 10× more.',
      analogy: 'Not paying 20 chefs to stand around on an empty Tuesday.',
      detail: ['Every quality has a price: replicas, spares, regions and caches all cost money.', 'Measured as cost per request or per user.', 'Good engineers pick “good enough” targets (SLOs) instead of perfection.'],
      say: ['“Going from 99.9% to 99.99% doubles our infra bill — is that worth it for this feature?”', '“Moving cold data to cheaper storage cut cost per user by 30%.”'],
      confuse: [],
    },
    simplicity: {
      name: 'Simplicity', emoji: '🧩', group: 'ops', better: 'higher',
      short: 'How easy the system is to understand, build, change and fix (maintainability).',
      hook: 'Every box you add is a box that can break.',
      analogy: 'A small kitchen where every cook knows where everything is.',
      detail: ['Each technique (shards, caches, queues) adds moving parts and new ways to fail.', 'Simple systems are faster to debug, so they often end up more reliable.', 'Interviewers love hearing “start simple, add complexity only when the numbers demand it”.'],
      say: ['“A single Postgres with a read replica is enough for year one — let’s not shard yet.”', '“The queue adds operational complexity; is the latency win worth it?”'],
      confuse: [],
    },
  };

  // ---------------------------------------------------------------- measures
  T.measures = {
    percentiles: { name: 'p50 / p95 / p99', emoji: '📊', short: 'Latency of the typical request (p50) and of the slowest 5% / 1% (p95 / p99).', example: 'p50 = 80 ms, p99 = 450 ms', q: ['latency'], say: '“p50 is fine; the problem is p99 — 1 in 100 users waits 2 seconds.”' },
    qps: { name: 'Requests per second', emoji: '📈', short: 'How many requests are completed each second (RPS / QPS).', example: '12K RPS at peak', q: ['throughput', 'scalability'], say: '“We peak at 12K RPS and need headroom for 3× during sales.”' },
    bandwidth: { name: 'Bandwidth', emoji: '🚰', short: 'The maximum data a network link can carry per second.', example: '10 Gbps network card', q: ['throughput'], say: '“Video is bandwidth-bound, so we serve it from the CDN.”' },
    nines: { name: 'Uptime % (“nines”)', emoji: '9️⃣', short: 'Share of time the service is up. Each extra 9 = 10× less downtime.', example: '99.95% ≈ 4.4 h down per year', q: ['availability'], say: '“Three nines is 8.8 hours of downtime a year; four nines is 53 minutes.”' },
    'error-rate': { name: 'Error rate', emoji: '❗', short: '% of requests that fail (or its opposite, the success rate).', example: '0.05% 5xx errors', q: ['reliability'], say: '“Error rate spiked to 2% right after the deploy, so we rolled back.”' },
    mtbf: { name: 'MTBF', emoji: '🔁', short: 'Mean Time Between Failures — how long it usually runs before something breaks.', example: 'a disk: ~1M hours', q: ['reliability', 'fault-tolerance'], say: '“With 10,000 disks, even a great MTBF means a few fail every week.”' },
    mttr: { name: 'MTTR', emoji: '🩹', short: 'Mean Time To Recover — how quickly you are back after something breaks.', example: '12 minutes', q: ['resilience', 'availability', 'observability'], say: '“We can’t stop every failure, so we focus on cutting MTTR.”' },
    rpo: { name: 'RPO', emoji: '⏪', short: 'Recovery Point Objective — the most data you can afford to lose, as time since the last safe copy.', example: 'RPO 5 min', q: ['durability'], say: '“Nightly backups mean an RPO of 24 hours — finance needs minutes.”' },
    rto: { name: 'RTO', emoji: '⏲️', short: 'Recovery Time Objective — the longest you can be down before you must be back.', example: 'RTO 30 min', q: ['resilience', 'availability'], say: '“Our RTO for the API is 15 minutes, so failover must be automatic.”' },
    lag: { name: 'Replication lag', emoji: '🐌', short: 'How far behind the copies are compared with the latest write.', example: 'replicas 200 ms behind', q: ['consistency'], say: '“Replication lag hit 30 s during the batch job, so users saw stale data.”' },
    'n-plus-one': { name: 'Failures survived (N+1)', emoji: '🛟', short: 'How many parts can fail at the same time with no user impact.', example: 'N+2 = survive 2 node losses', q: ['fault-tolerance'], say: '“We run N+2 in each zone so maintenance plus a failure is still fine.”' },
    'time-to-scale': { name: 'Time to scale', emoji: '⏩', short: 'How quickly new capacity is ready to take traffic.', example: 'new servers ready in 90 s', q: ['elasticity'], say: '“Time to scale is 4 minutes, too slow for flash spikes — keep warm spares.”' },
    'cost-per-req': { name: 'Cost per request', emoji: '🧾', short: 'Money spent per million requests (or per user per month).', example: '$0.40 per 1M requests', q: ['cost', 'scalability'], say: '“Cost per request should stay flat as we grow — if it rises, we don’t scale well.”' },
    slo: { name: 'SLI → SLO → SLA', emoji: '📜', short: 'SLI = what you measure; SLO = your internal target; SLA = the promise to customers, with penalties.', example: 'SLI success rate · SLO 99.9% · SLA 99.5%', q: ['availability', 'latency', 'reliability'], say: '“We’ve burned 80% of this month’s error budget, so features wait until reliability work lands.”' },
  };

  // ---------------------------------------------------------------- techniques
  // effects: quality → [change on a 0–10 scale, why]
  T.techniques = {
    caching: {
      name: 'Caching', emoji: '⚡', short: 'Keep copies of hot data in fast memory.', lesson: 'caching',
      effects: { latency: [3, 'answers come from RAM instead of a slow database'], throughput: [2, 'the database does far less work'], availability: [1, 'you can serve slightly old data if the DB is down'], cost: [1, 'a small cache is cheaper than a bigger database'], consistency: [-1, 'cached copies can be stale'], simplicity: [-1, 'you must decide when to expire or invalidate'] },
      mitigate: 'use short TTLs and delete the cache key on every write',
    },
    cdn: {
      name: 'CDN', emoji: '🌍', short: 'Copies of files on servers near users worldwide.', lesson: 'cdn',
      effects: { latency: [3, 'files come from a nearby city, not across the world'], throughput: [1, 'the origin serves far fewer requests'], availability: [1, 'edges keep serving cached files if the origin hiccups'], consistency: [-1, 'edges may serve old files until purged'] },
      mitigate: 'version file names (app.v42.js) so new deploys fetch fresh copies',
    },
    'load-balancing': {
      name: 'Load balancing', emoji: '🚦', short: 'One entry point that spreads requests over healthy servers.', lesson: 'load-balancer',
      effects: { availability: [2, 'health checks route around dead servers'], throughput: [1, 'work is spread evenly'], scalability: [1, 'new servers can join behind one address'], simplicity: [-1, 'one more component to run (and make redundant)'] },
      mitigate: 'run two load balancers so it isn’t a single point of failure',
    },
    'horizontal-scaling': {
      name: 'More servers (scale out)', emoji: '🖥️', short: 'Add more normal machines instead of one bigger one.', lesson: 'scaling',
      effects: { throughput: [3, 'many machines serve in parallel'], scalability: [3, 'keep adding machines as you grow'], availability: [1, 'one server dying is no longer fatal'], 'fault-tolerance': [1, 'others absorb a failed server’s load'], cost: [-2, 'you pay for more machines'], simplicity: [-1, 'servers must be stateless'] },
      mitigate: 'keep servers stateless and add autoscaling so you only pay for what you need',
    },
    autoscaling: {
      name: 'Autoscaling', emoji: '🪢', short: 'Add or remove servers automatically based on load.', iq: 'auto-scaling',
      effects: { elasticity: [4, 'capacity follows demand up and down'], cost: [2, 'you stop paying for idle machines at night'], availability: [1, 'adds capacity before overload'], simplicity: [-1, 'needs good metrics, warm-up and cooldown rules'] },
      mitigate: 'keep a small warm buffer for sudden spikes because new servers take minutes to boot',
    },
    sharding: {
      name: 'Sharding', emoji: '🍕', short: 'Split data across many databases by a key.', lesson: 'sharding',
      effects: { scalability: [3, 'storage and writes grow with the number of shards'], throughput: [2, 'each shard handles a slice of the traffic'], consistency: [-1, 'cross-shard queries and transactions are hard'], simplicity: [-2, 'routing, rebalancing and hot shards to manage'] },
      mitigate: 'pick a shard key that matches the main query and use consistent hashing',
    },
    replication: {
      name: 'Read replicas (async)', emoji: '👯', short: 'Live copies of the database on other machines.', lesson: 'replication',
      effects: { availability: [2, 'a replica can take over if the primary dies'], durability: [2, 'data lives on several machines'], throughput: [2, 'reads are spread over replicas'], consistency: [-2, 'replicas lag a little behind the primary'], cost: [-1, 'extra database machines'] },
      mitigate: 'send a user’s reads to the primary right after they write (read-your-writes)',
    },
    quorum: {
      name: 'Sync / quorum writes', emoji: '🗳️', short: 'Confirm a write only after several copies have it.', iq: 'quorum',
      effects: { consistency: [3, 'every read sees the latest write'], durability: [2, 'a write is on several nodes before “OK”'], latency: [-2, 'each write waits for other nodes'], availability: [-1, 'writes fail if too many nodes are unreachable'] },
      mitigate: 'use it only for data that must be correct (money, stock), not for likes or views',
    },
    redundancy: {
      name: 'Redundancy (spares)', emoji: '🛟', short: 'Extra copies of every critical part (N+1).',
      effects: { 'fault-tolerance': [3, 'a broken part is covered by its spare'], availability: [2, 'no single point of failure'], reliability: [1, 'one failure doesn’t become an outage'], cost: [-2, 'spare capacity sits idle'] },
      mitigate: 'make spares do useful work (active-active) instead of sitting idle',
    },
    failover: {
      name: 'Automatic failover', emoji: '🔄', short: 'Switch to a standby automatically when the main one fails.', iq: 'replication',
      effects: { availability: [2, 'downtime drops from hours to seconds'], resilience: [2, 'the system heals itself without a human'], simplicity: [-1, 'needs health checks, leader election and fencing'] },
      mitigate: 'test failover regularly (game days) — untested failover usually fails',
    },
    backups: {
      name: 'Backups', emoji: '💾', short: 'Regular point-in-time copies stored somewhere else.', iq: 'gdpr-deletion',
      effects: { durability: [2, 'recover from accidental deletes and corruption'], resilience: [1, 'restore after a disaster'], cost: [-1, 'storage for old copies'] },
      mitigate: 'practise restoring — a backup you’ve never restored is just a hope',
    },
    queues: {
      name: 'Message queue', emoji: '📬', short: 'Drop work in a queue; workers do it in the background.', lesson: 'message-queue',
      effects: { throughput: [2, 'spikes are absorbed and workers run in parallel'], resilience: [2, 'work waits instead of failing when a service is down'], reliability: [1, 'failed jobs are retried'], latency: [-1, 'the work finishes a bit later'], consistency: [-1, 'results show up eventually'], simplicity: [-1, 'another system to run and monitor'] },
      mitigate: 'make consumers idempotent and alert on queue depth',
    },
    retries: {
      name: 'Retries + backoff', emoji: '🔁', short: 'Try again after a failure, waiting longer each time.', iq: 'retries-backoff',
      effects: { reliability: [2, 'brief glitches don’t become user errors'], resilience: [1, 'rides through short outages'], latency: [-1, 'each retry adds waiting time'] },
      mitigate: 'add jitter and a retry budget so retries can’t snowball into a storm',
    },
    'circuit-breaker': {
      name: 'Circuit breaker + timeouts', emoji: '🔌', short: 'Stop calling a failing dependency for a while; fail fast.', iq: 'circuit-breaker',
      effects: { resilience: [3, 'one broken service can’t drag everything down'], availability: [1, 'the rest of the app keeps working'], latency: [1, 'fail fast instead of waiting 30 s'] },
      mitigate: 'always pair it with a sensible fallback (cached data, “try later” message)',
    },
    'rate-limiting': {
      name: 'Rate limiting', emoji: '🪣', short: 'Cap how many requests each client may send.', lesson: 'rate-limiting',
      effects: { availability: [2, 'one abuser can’t knock the service over'], reliability: [1, 'normal users get steady service'], resilience: [1, 'overload is rejected cheaply at the door'] },
      mitigate: 'return 429 with Retry-After so good clients back off politely',
    },
    monitoring: {
      name: 'Monitoring & alerts', emoji: '🔭', short: 'Metrics, logs, traces and alerts on what users feel.', iq: 'observability',
      effects: { observability: [4, 'you can see what’s happening inside'], resilience: [1, 'problems are found and fixed faster (lower MTTR)'], reliability: [1, 'regressions are caught early'], cost: [-1, 'monitoring tools and storage cost money'] },
      mitigate: 'alert on symptoms (error rate, p99) to avoid alert fatigue',
    },
    batching: {
      name: 'Batching', emoji: '📦', short: 'Group many small operations into one bigger one.',
      effects: { throughput: [2, 'less overhead per item'], cost: [1, 'fewer calls, cheaper per item'], latency: [-1, 'items wait for the batch to fill'] },
      mitigate: 'flush a batch when it’s full OR after a few milliseconds, whichever comes first',
    },
  };

  // ---------------------------------------------------------------- quality ↔ quality
  T.tensions = [
    ['consistency', 'availability', 'During a network split you must choose: refuse (stay consistent) or answer with maybe-stale data (stay available). That’s the CAP theorem.'],
    ['consistency', 'latency', 'Strong consistency means nodes must agree before answering, which takes round trips (PACELC: even without failures, it’s latency vs consistency).'],
    ['latency', 'throughput', 'Batching and running machines near 100% raise throughput, but each request waits longer.'],
    ['availability', 'cost', 'Every extra nine needs more spares, zones and regions — roughly 10× more effort.'],
    ['durability', 'latency', 'Waiting for disks and replicas to confirm before saying “saved” adds time.'],
    ['scalability', 'consistency', 'The more machines the data is spread over, the harder it is for all of them to agree.'],
    ['scalability', 'simplicity', 'Every scaling trick (shards, caches, queues) adds moving parts.'],
    ['fault-tolerance', 'cost', 'Tolerating failures means paying for spare capacity that waits idle.'],
  ];
  T.helps = [
    ['fault-tolerance', 'availability', 'Tolerating faults is the main way to stay available.'],
    ['resilience', 'availability', 'Recovering fast keeps downtime short.'],
    ['availability', 'reliability', 'Being up is one part of being reliable.'],
    ['durability', 'reliability', 'Losing data is a reliability failure.'],
    ['observability', 'resilience', 'You recover faster from what you can see.'],
    ['scalability', 'throughput', 'More capacity means more work served per second.'],
    ['elasticity', 'cost', 'Shrinking when quiet saves money.'],
    ['scalability', 'elasticity', 'You can only auto-add capacity if the system can scale.'],
  ];

  // starting point for the trade-off lab: one server + one database
  T.base = { latency: 5, throughput: 3, availability: 3, reliability: 4, resilience: 2, 'fault-tolerance': 1, durability: 4, consistency: 8, scalability: 2, elasticity: 1, observability: 2, cost: 8, simplicity: 9 };

  T.presets = [
    { id: 'bank', name: '🏦 Bank ledger', needs: { consistency: 9, durability: 8, reliability: 7, availability: 6 }, on: ['quorum', 'backups', 'failover', 'redundancy', 'monitoring', 'retries', 'load-balancing'],
      why: 'Money must never be wrong or lost, so: quorum writes (consistency + durability), backups, redundancy and failover. No cache in front of balances — stale money is worse than slow money.' },
    { id: 'feed', name: '📱 Social feed', needs: { latency: 8, throughput: 8, availability: 8, scalability: 8 }, on: ['caching', 'cdn', 'load-balancing', 'horizontal-scaling', 'autoscaling', 'replication', 'sharding', 'queues', 'monitoring'],
      why: 'Hundreds of millions of readers: caches, CDN, replicas and shards for speed and scale. Consistency can drop — a like count that’s 2 seconds stale hurts nobody.' },
    { id: 'video', name: '🎬 Video streaming', needs: { latency: 8, throughput: 9, cost: 6 }, on: ['cdn', 'caching', 'load-balancing', 'horizontal-scaling', 'autoscaling', 'monitoring'],
      why: 'It’s a bandwidth problem: push bytes from CDN edges near viewers, autoscale for evening peaks, and keep cost in check.' },
    { id: 'sale', name: '🛒 Flash sale', needs: { throughput: 8, availability: 8, consistency: 7, resilience: 7 }, on: ['queues', 'rate-limiting', 'autoscaling', 'load-balancing', 'horizontal-scaling', 'circuit-breaker', 'quorum', 'caching', 'monitoring'],
      why: 'Huge spike on a few items: rate limits and a queue protect the core, autoscaling adds capacity, quorum writes keep stock counts exact so nothing is oversold.' },
  ];

  // ---------------------------------------------------------------- story
  T.story = [
    { time: '6:00 PM', e: '🍽️', title: 'A quiet evening', place: 'One chef, five tables. Food arrives in 10 minutes. The kitchen can make 30 plates an hour.', app: 'One server: 120 ms per request (latency), up to 200 requests per second (throughput).', terms: ['latency', 'throughput'] },
    { time: '7:30 PM', e: '😩', title: 'The rush hour', place: 'A line forms at the door. The chef is at full speed, so new orders wait — food now takes 40 minutes.', app: 'At max throughput, requests queue up and p99 latency explodes. Throughput is capped; latency pays the price.', terms: ['throughput', 'latency'], tech: ['queues'] },
    { time: '7:45 PM', e: '👩‍🍳', title: 'Extra cooks arrive', place: 'The manager calls in 3 more cooks (they leave after the rush). Kitchen output quadruples.', app: 'The service is stateless, so autoscaling adds servers in minutes and removes them later — scalability makes it possible, elasticity makes it automatic.', terms: ['scalability', 'elasticity', 'cost'], tech: ['autoscaling', 'horizontal-scaling'] },
    { time: '8:00 PM', e: '🍰', title: 'Desserts made in advance', place: 'Popular desserts were prepared this afternoon and sit in the fridge — served in 30 seconds.', app: 'Hot data lives in a cache: answers in 2 ms instead of 50 ms. Tiny risk: yesterday’s recipe if nobody updates the fridge.', terms: ['latency', 'consistency'], tech: ['caching'] },
    { time: '8:20 PM', e: '🔥', title: 'An oven breaks', place: 'The second oven takes over immediately. No guest notices anything.', app: 'Redundancy (N+1) means a failed server or disk is covered instantly — that’s fault tolerance.', terms: ['fault-tolerance', 'availability'], tech: ['redundancy'] },
    { time: '8:40 PM', e: '🤒', title: 'The head chef faints', place: 'The sous-chef takes charge within 3 minutes. A few orders are slow, then service is back to normal.', app: 'The primary database dies; failover promotes a replica in seconds. A short wobble, then recovery — resilience, measured by MTTR.', terms: ['resilience', 'availability'], tech: ['failover', 'replication'] },
    { time: '9:00 PM', e: '🔌', title: 'Power cut for 10 minutes', place: 'The restaurant is dark — closed for 10 minutes. But every reservation and bill is safe in the ink book.', app: 'The region is down: availability takes a hit (RTO = 10 min), but no saved data is lost (durability, RPO = 0) thanks to the write-ahead log and copies.', terms: ['availability', 'durability'], tech: ['backups', 'quorum'] },
    { time: '9:20 PM', e: '🗣️', title: 'Waiters disagree', place: 'One waiter says the fish is available, another says it’s sold out — the first hasn’t heard yet.', app: 'An async replica hasn’t caught up (replication lag): eventual consistency. Fine for menus, not fine for bank balances.', terms: ['consistency'], tech: ['replication'] },
    { time: '9:40 PM', e: '🖥️', title: 'The manager’s screen', place: 'Her screen shows the grill station is 12 minutes behind. She moves a cook there before guests complain.', app: 'Dashboards and alerts (metrics, logs, traces) spot the slow service early — observability lowers MTTR and keeps it reliable.', terms: ['observability', 'reliability'], tech: ['monitoring'] },
    { time: '11:00 PM', e: '📒', title: 'Closing time review', place: '99.8% of orders were right. Two ovens and a backup generator cost money — were they worth it?', app: 'Reliability, SLOs and error budgets decide how much redundancy is worth paying for — every quality has a cost.', terms: ['reliability', 'cost', 'simplicity'], tech: ['redundancy'] },
  ];

  // ---------------------------------------------------------------- talking
  T.wrongRight = [
    ['“Our system is reliable because it never goes down.”', '“It’s highly available. To call it reliable, it also has to return correct results, consistently.”'],
    ['“We made it scalable by optimising the query.”', '“We improved performance (latency). Scalability is handling MORE load by adding resources.”'],
    ['“Replication is our backup.”', '“Replication protects against machine failure; backups protect against mistakes — a bad DELETE is replicated instantly.”'],
    ['“Let’s add bandwidth to fix the latency.”', '“Bandwidth helps big transfers. Latency comes from distance and round trips — use a CDN or fewer round trips.”'],
    ['“The database is consistent, so the data is safe.”', '“Consistency means everyone sees the same value. Safety from crashes is durability.”'],
    ['“Fault tolerant means it recovers quickly.”', '“Fault tolerant means users don’t notice the failure at all. Recovering quickly is resilience.”'],
    ['“Our SLA is 99.99%” (about an internal goal)', '“Our SLO is 99.99%. The SLA we promise customers is 99.9%, with credits if we miss it.”'],
    ['“Average latency is 100 ms, so it’s fast.”', '“p50 is 100 ms but p99 is 2 s — one in a hundred users waits 2 seconds.”'],
    ['“It’s elastic because it runs on 50 servers.”', '“It’s scalable. Elastic means it grows and shrinks automatically with demand.”'],
  ];
})(window.SD);
