// Scaling, traffic and caching questions.
SD.iqAdd([
  {
    id: 'vertical-vs-horizontal', cat: 'scaling', level: 1,
    q: 'What is the difference between vertical and horizontal scaling?',
    short: '<b>Vertical</b> = make one machine <b>bigger</b> (more CPU/RAM): easy but has a ceiling, gets expensive, and is a single point of failure. <b>Horizontal</b> = add <b>more machines</b> behind a load balancer: practically unlimited and fault-tolerant, but needs stateless services and shared data.',
    analogy: { e: '🚌', t: 'Too many passengers: buy a bigger bus (vertical) or run more buses (horizontal).' },
    d: { type: 'sim', id: 'scaling' },
    compare: { cols: ['Vertical (scale up)', 'Horizontal (scale out)'], rows: [['How', 'Bigger machine', 'More machines'], ['Limit', 'Hardware ceiling', 'Almost none'], ['Failure', 'One box dies = all down', 'One dies, others continue'], ['Complexity', 'Very simple', 'Load balancer, stateless apps, data sharding'], ['Typical use', 'Early stage, databases', 'Web/app tiers at scale']] },
    followups: [{ q: 'Which do you start with?', a: 'Often vertical first because it’s simple, then horizontal for the stateless app tier. Databases are usually scaled with read replicas and later sharding.' }],
    keywords: ['scale up', 'scale out', 'single point of failure', 'commodity hardware', 'elasticity'],
    related: ['lb-algorithms', 'stateless-vs-stateful', 'auto-scaling'], lesson: 'scaling',
  },
  {
    id: 'lb-algorithms', cat: 'scaling', level: 1,
    q: 'What is a load balancer and what algorithms does it use?',
    short: 'A load balancer is the <b>single front door</b> that spreads requests across many servers and skips dead ones using <b>health checks</b>. Common rules: <b>round robin</b>, <b>weighted round robin</b>, <b>least connections</b>, <b>IP hash</b> (same user → same server), and random.',
    analogy: { e: '🧍', t: 'The host at a restaurant door, sending each guest to a free table and never to a waiter who went home sick.' },
    d: { type: 'sim', id: 'load-balancer' },
    compare: {
      cols: ['How it picks', 'Good when'],
      rows: [
        ['Round robin', 'Take turns: 1, 2, 3, 1, 2…', 'Servers and requests are all similar'],
        ['Weighted RR', 'Big servers get more turns', 'Servers have different sizes'],
        ['Least connections', 'Whoever is least busy', 'Requests take very different times'],
        ['IP / consistent hash', 'Same user → same server', 'You need stickiness or local caches'],
        ['Random', 'Pick any', 'Huge fleets, simple'],
      ],
    },
    followups: [
      { q: 'Isn’t the load balancer a single point of failure?', a: 'Yes — run two (active-passive with a floating IP, or active-active behind DNS). Cloud load balancers do this for you.' },
      { q: 'What is a health check?', a: 'The LB regularly calls something like /health on each server; failing servers are taken out until they pass again.' },
    ],
    keywords: ['health check', 'round robin', 'least connections', 'sticky sessions', 'active-passive'],
    related: ['l4-vs-l7', 'proxy-vs-gateway', 'vertical-vs-horizontal'], lesson: 'load-balancer',
  },
  {
    id: 'l4-vs-l7', cat: 'scaling', level: 2,
    q: 'What is the difference between a Layer 4 and a Layer 7 load balancer?',
    short: 'A <b>Layer 4</b> balancer only looks at the <b>IP address and port</b> — it forwards raw connections, super fast, but can’t see what’s inside. A <b>Layer 7</b> balancer reads the <b>HTTP request</b> (URL, headers, cookies) so it can route <code>/api</code> to API servers and <code>/images</code> to image servers, terminate TLS, and more — a bit slower.',
    analogy: { e: '📮', t: 'L4 is a sorter who only reads the building number on the envelope. L7 opens the letter and reads “Dear Billing Department” to send it to the exact desk.' },
    d: {
      type: 'tabs', tabs: [
        { name: 'Layer 4', d: { type: 'flow', w: 860, h: 260, nodes: { u: { x: 90, y: 130, e: '👥', l: 'Users' }, lb: { x: 380, y: 130, e: '🚦', l: 'L4 balancer' }, a: { x: 700, y: 60, e: '🖥️', l: 'Server A' }, b: { x: 700, y: 200, e: '🖥️', l: 'Server B' } }, edges: [['u', 'lb'], ['lb', 'a'], ['lb', 'b']], steps: [
          { t: 'A connection arrives for <code>52.4.10.8:443</code>. The L4 balancer sees only IP + port — it can’t read the URL (it’s encrypted/irrelevant to it).', path: ['u', 'lb'], label: 'TCP :443', hl: ['lb'] },
          { t: 'It forwards the whole connection to Server A. Every request on that connection goes there. Very fast, very simple.', path: ['lb', 'a'], hl: ['a'] }] } },
        { name: 'Layer 7', d: { type: 'flow', w: 860, h: 300, nodes: { u: { x: 90, y: 150, e: '👥', l: 'Users' }, lb: { x: 360, y: 150, e: '🧠', l: 'L7 balancer' }, api: { x: 700, y: 50, e: '🔌', l: 'API servers' }, img: { x: 700, y: 150, e: '🖼️', l: 'Image servers' }, web: { x: 700, y: 250, e: '🌐', l: 'Web servers' } }, edges: [['u', 'lb'], ['lb', 'api'], ['lb', 'img'], ['lb', 'web']], steps: [
          { t: 'The L7 balancer decrypts HTTPS and <b>reads the request</b>.', path: ['u', 'lb'], label: 'HTTPS', hl: ['lb'] },
          { t: '<code>GET /api/orders</code> → API servers.', path: ['u', 'lb', 'api'], label: '/api', hl: ['api'] },
          { t: '<code>GET /images/cat.jpg</code> → image servers.', path: ['u', 'lb', 'img'], label: '/images', hl: ['img'] },
          { t: '<code>GET /</code> → web servers. It can also add headers, check cookies, do A/B tests and rate limits.', path: ['u', 'lb', 'web'], label: '/', hl: ['web'] }] } },
      ],
    },
    compare: { cols: ['Layer 4', 'Layer 7'], rows: [['Looks at', 'IP + port (TCP/UDP)', 'URL, headers, cookies (HTTP)'], ['Speed', 'Fastest', 'Slightly slower'], ['Smart routing', 'No', 'Yes — by path, host, header'], ['TLS', 'Passes through', 'Can terminate'], ['Examples', 'AWS NLB, LVS', 'AWS ALB, Nginx, Envoy, HAProxy (http mode)']] },
    keywords: ['OSI model', 'TLS termination', 'path-based routing', 'NLB vs ALB'],
    related: ['lb-algorithms', 'proxy-vs-gateway'], lesson: 'load-balancer',
  },
  {
    id: 'proxy-vs-gateway', cat: 'scaling', level: 2,
    q: 'Forward proxy vs reverse proxy vs API gateway?',
    short: 'A <b>forward proxy</b> sits in front of <b>clients</b> and talks to the internet for them (company filters, VPN-like hiding). A <b>reverse proxy</b> sits in front of <b>servers</b> and receives traffic for them (load balancing, TLS, caching). An <b>API gateway</b> is a reverse proxy made for APIs: <b>auth, rate limiting, routing to microservices</b>, request shaping.',
    analogy: { e: '🛎️', t: 'Forward proxy = your personal assistant who makes calls for you. Reverse proxy = a company receptionist who takes calls for all the staff. API gateway = a receptionist who also checks your ID, limits how often you call, and connects you to the right department.' },
    d: {
      type: 'tabs', tabs: [
        { name: 'Forward proxy', d: { type: 'flow', w: 860, h: 240, nodes: { c1: { x: 90, y: 60, e: '💻', l: 'Employee 1' }, c2: { x: 90, y: 180, e: '💻', l: 'Employee 2' }, p: { x: 420, y: 120, e: '🕵️', l: 'Forward proxy' }, net: { x: 740, y: 120, e: '🌍', l: 'Internet' } }, edges: [['c1', 'p'], ['c2', 'p'], ['p', 'net']], steps: [
          { t: 'Clients send all web traffic to the proxy.', path: ['c1', 'p'], hl: ['p'] }, { t: 'The proxy can block sites, cache, and hide who the real client is. The website only sees the proxy.', path: ['p', 'net'], hl: ['net'] }] } },
        { name: 'Reverse proxy', d: { type: 'flow', w: 860, h: 240, nodes: { u: { x: 90, y: 120, e: '👥', l: 'Users' }, p: { x: 400, y: 120, e: '🛡️', l: 'Reverse proxy' }, s1: { x: 740, y: 60, e: '🖥️', l: 'Server 1' }, s2: { x: 740, y: 180, e: '🖥️', l: 'Server 2' } }, edges: [['u', 'p'], ['p', 's1'], ['p', 's2']], steps: [
          { t: 'Users only ever see the proxy’s address.', path: ['u', 'p'], hl: ['p'] }, { t: 'It forwards to hidden servers, balancing load, caching, terminating TLS, compressing.', path: ['p', 's2'], hl: ['s2'] }] } },
        { name: 'API gateway', d: { type: 'flow', w: 860, h: 300, nodes: { u: { x: 90, y: 150, e: '📱', l: 'Apps' }, g: { x: 380, y: 150, e: '🚪', l: 'API gateway' }, o: { x: 720, y: 50, e: '🛒', l: 'Orders svc' }, p: { x: 720, y: 150, e: '💳', l: 'Payments svc' }, us: { x: 720, y: 250, e: '👤', l: 'Users svc' } }, edges: [['u', 'g'], ['g', 'o'], ['g', 'p'], ['g', 'us']], steps: [
          { t: 'Every API call enters through one gateway.', path: ['u', 'g'], hl: ['g'] }, { t: '✅ Checks auth token, ✅ rate limit, ✅ logs the call.', hl: ['g'] },
          { t: 'Routes <code>/orders</code> to the Orders service…', path: ['g', 'o'], hl: ['o'] }, { t: '…and <code>/pay</code> to Payments. Clients don’t need to know where 50 services live.', path: ['g', 'p'], hl: ['p'] }] } },
      ],
    },
    compare: { cols: ['Forward proxy', 'Reverse proxy', 'API gateway'], rows: [['Protects / serves', 'Clients', 'Servers', 'APIs / microservices'], ['Who configures it', 'Client side (company, user)', 'Server owner', 'Server owner'], ['Typical jobs', 'Filtering, anonymity, caching', 'Load balancing, TLS, caching', 'Auth, rate limits, routing, versioning'], ['Examples', 'Squid, corporate proxy', 'Nginx, HAProxy', 'Kong, AWS API Gateway, Apigee']] },
    keywords: ['reverse proxy', 'API gateway', 'TLS termination', 'single entry point', 'BFF (backend for frontend)'],
    related: ['l4-vs-l7', 'rate-limit-algorithms'],
  },
  {
    id: 'cdn-how', cat: 'scaling', level: 1,
    q: 'What is a CDN and how does it work? Push vs pull CDN?',
    short: 'A CDN keeps <b>copies of static files</b> (images, video, JS) on <b>edge servers near users</b>, so they load fast and your origin server does less work. <b>Pull CDN</b>: the edge fetches a file from origin the first time someone asks (a miss), then caches it. <b>Push CDN</b>: you upload files to the CDN ahead of time.',
    analogy: { e: '📦', t: 'Amazon warehouses in every city instead of one central warehouse.' },
    d: { type: 'sim', id: 'cdn' },
    compare: { cols: ['Pull CDN', 'Push CDN'], rows: [['How files get there', 'Fetched on first request', 'You upload them'], ['First request', 'Slow (miss)', 'Fast'], ['Effort', 'Low — automatic', 'Higher — you manage uploads'], ['Good for', 'Most websites', 'Big files you know will be popular (video releases)']] },
    followups: [{ q: 'How do you update a file on the CDN?', a: 'Purge/invalidate it, or better: version the file name (app.v42.js) so the new name is fetched fresh.' }],
    keywords: ['edge server', 'origin', 'cache hit ratio', 'TTL', 'purge', 'cache busting'],
    related: ['what-happens-url', 'cache-strategies'], lesson: 'cdn',
  },
  {
    id: 'auto-scaling', cat: 'scaling', level: 2,
    q: 'How does auto-scaling work?',
    short: 'A monitor watches a metric (CPU, requests per second, queue length). When it crosses a threshold, the system <b>adds servers</b> from a template, the load balancer starts sending them traffic after health checks pass; when load drops it <b>removes servers</b>. A <b>cooldown</b> stops it from flapping up and down.',
    analogy: { e: '🛒', t: 'A supermarket opens more checkout lanes when the lines get long, and closes them in the quiet evening.' },
    d: {
      type: 'flow', w: 900, h: 260,
      nodes: { m: { x: 110, y: 130, e: '📊', l: 'Monitor' }, as: { x: 350, y: 130, e: '🤖', l: 'Auto-scaler' }, lb: { x: 600, y: 130, e: '🚦', l: 'Load balancer' }, s1: { x: 810, y: 50, e: '🖥️', l: 'Server' }, s2: { x: 810, y: 130, e: '🖥️', l: 'Server' }, s3: { x: 810, y: 210, e: '🆕', l: 'New server', ghost: true } },
      edges: [['m', 'as'], ['as', 's3'], ['lb', 's1'], ['lb', 's2'], ['lb', 's3']],
      steps: [
        { t: 'Monitor sees CPU at <b>85%</b> for 3 minutes (threshold 70%).', hl: ['m'], bad: ['s1', 's2'] },
        { t: 'Auto-scaler launches a new server from the template (image).', path: ['m', 'as', 's3'], hl: ['as', 's3'] },
        { t: 'Health check passes → the load balancer adds it. CPU drops to ~55%.', path: ['lb', 's3'], hl: ['lb', 's3'] },
        { t: 'At night traffic falls; after a cooldown, extra servers are removed to save money.', hl: ['as'] },
      ],
    },
    followups: [{ q: 'Why not scale on CPU only?', a: 'Some apps are limited by memory, connections or queue length. Pick the metric that actually predicts pain; queue depth is great for workers.' }],
    keywords: ['scaling policy', 'threshold', 'cooldown', 'predictive scaling', 'warm-up'],
    related: ['vertical-vs-horizontal', 'lb-algorithms'],
  },
  {
    id: 'capacity-planning', cat: 'scaling', level: 2,
    q: 'How do you know how many requests one server can handle, and how many servers you need?',
    short: 'You <b>measure</b> it — don’t guess. <b>Load test one server</b> (k6, JMeter, Locust, wrk) with production-like data, slowly increasing requests per second while watching <b>p99 latency, errors and CPU/memory</b>. The <b>usable capacity</b> is the highest rate where latency still meets your SLO — not the point where it crashes. Then: <b>servers = peak traffic ÷ (capacity per server × target load ~70%)</b>, plus <b>spares (N+1)</b> so one failure or a deploy doesn’t overload the rest.',
    analogy: { e: '🍕', t: 'A pizza shop times one cook at a normal pace: 20 pizzas/hour without burning anything. Friday night needs 150/hour → 150 ÷ (20 × 0.75) ≈ 10 cooks, plus 1 extra in case someone is sick.' },
    d: {
      type: 'tabs', tabs: [
        { name: '1️⃣ Load-test one server', d: { type: 'widget', id: 'load-test' } },
        { name: '2️⃣ How many servers?', d: { type: 'widget', id: 'capacity' } },
      ],
    },
    points: [
      '<b>Find the peak, not the average.</b> From your estimates or metrics: e.g. 10M requests/day ÷ 86,400 ≈ 115/s average → peak is often <b>3–10×</b> (lunch hour, sale, match day). Plan for the peak.',
      '<b>Load test ONE server</b> in a realistic setup (same instance size, real DB/cache, real request mix — not just <code>GET /health</code>). Ramp up step by step: 100 → 200 → 400 req/s…',
      '<b>Watch the right numbers:</b> throughput (req/s actually served), <b>p95/p99 latency</b>, error rate, and saturation (CPU, memory, DB connections, thread pool, GC). Latency stays flat, then hits a <b>knee</b> and shoots up.',
      '<b>Capacity = the last rate that still meets the SLO</b> (e.g. p99 < 300 ms, errors < 0.1%). If it breaks at 1,000/s but p99 crosses 300 ms at 850/s, the capacity is <b>850/s</b>.',
      '<b>Find the bottleneck.</b> Often it’s not the app CPU but the database, a connection pool, or a downstream API. Then more app servers won’t help — fix or scale that part instead.',
      '<b>Do the math with headroom:</b> run servers at ~60–75% of capacity so spikes, slow requests and GC pauses don’t push you over. Servers = ⌈peak ÷ (capacity × 0.7)⌉.',
      '<b>Add spares and spread them:</b> N+1 (or N+2), across availability zones, so losing a server, a whole zone, or rolling out a deploy still leaves enough capacity.',
      '<b>Verify and keep watching:</b> load test the whole fleet before a big event, then let <b>auto-scaling</b> handle day-to-day changes based on real metrics.',
    ],
    compare: {
      cols: ['Load test', 'Stress test', 'Soak test', 'Spike test'],
      rows: [
        ['Question', 'Can it handle the expected peak?', 'Where does it break, and how?', 'Does it stay healthy for hours?', 'Can it survive a sudden jump?'],
        ['How', 'Ramp to target RPS and hold', 'Keep increasing past the limit', 'Normal load for 4–24 h', '10× traffic in seconds'],
        ['Finds', 'Usable capacity per server', 'Breaking point, failure mode', 'Memory leaks, connection leaks', 'Slow auto-scaling, cold caches'],
      ],
    },
    followups: [
      { q: 'Why not just use the max RPS where the server starts failing?', a: 'Near the limit, requests queue up and latency explodes long before errors appear (queueing: wait time grows like 1 ÷ (1 − load)). At 95% load users already see seconds of delay. Plan with the SLO-based capacity and keep headroom.' },
      { q: 'Requests per second is the same for every request, right?', a: 'No — a search or checkout may cost 50× a cached page view. Load test with a realistic <b>mix</b> of endpoints (replay production logs if possible), or size each service by its own heaviest endpoints.' },
      { q: 'Can you estimate without a load test?', a: 'Roughly: if one request uses ~10 ms of CPU, one core does ~100 req/s, so 8 cores ≈ 800 req/s at full use — about 500/s at 60–70%. For I/O-heavy apps, Little’s Law helps: concurrent requests = RPS × latency; e.g. 1,000 req/s × 0.2 s = 200 in flight, so you need ~200 workers/connections. Always confirm with a real test.' },
      { q: 'Peak is 10,000 req/s and one server safely handles 800 req/s. How many servers?', a: 'At 70% target: 800 × 0.7 = 560 req/s each → 10,000 ÷ 560 ≈ 17.9 → <b>18 servers</b>, plus N+1 → <b>19</b>. Spread across 3 zones (7 each = 21) so losing a whole zone still leaves 14 × 800 = 11,200 req/s.' },
    ],
    mistakes: [
      'Sizing for the <b>daily average</b> instead of the peak.',
      'Load testing only <code>/health</code> or a cached page — real traffic is a mix, and the DB is usually the bottleneck.',
      'Testing from a single weak client machine, so the <b>load generator</b> is what maxes out, not the server.',
      'Using the crash point as capacity and running at 100% — no room for spikes, failures or deploys.',
      'Adding more app servers when the database or a downstream service is the real limit.',
    ],
    keywords: ['load testing', 'RPS / QPS', 'throughput', 'p99 latency', 'SLO', 'saturation', 'knee of the curve', 'headroom', 'N+1', 'Little’s Law', 'k6 / JMeter / Locust'],
    related: ['auto-scaling', 'vertical-vs-horizontal', 'lb-algorithms'],
  },

  // ---------------- caching ----------------
  {
    id: 'cache-strategies', cat: 'caching', level: 2,
    q: 'Explain cache-aside, write-through and write-back caching.',
    short: '<b>Cache-aside</b> (most common): the app checks the cache, on a miss reads the DB and fills the cache. <b>Write-through</b>: every write goes to the cache <b>and</b> the DB at the same time — always fresh, slower writes. <b>Write-back</b>: write only to the cache and flush to the DB later — super fast writes, but you can <b>lose data</b> if the cache dies.',
    analogy: { e: '📝', t: 'Cache-aside: check your notes, if missing look it up in the book and write it in your notes. Write-through: write in notes AND book every time. Write-back: write in notes now, copy to the book at the end of the day (hope you don’t lose the notes!).' },
    d: {
      type: 'tabs', tabs: [
        { name: 'Cache-aside', d: { type: 'flow', w: 860, h: 240, nodes: { a: { x: 120, y: 120, e: '🖥️', l: 'App' }, c: { x: 430, y: 50, e: '⚡', l: 'Cache' }, d: { x: 430, y: 190, e: '🗄️', l: 'Database' } }, edges: [['a', 'c'], ['a', 'd']], steps: [
          { t: 'Read: ask the cache first.', path: ['a', 'c'], label: 'get' }, { t: 'Miss → the app reads the database itself.', path: ['c', 'a', 'd'], label: 'miss', bad: ['c'] },
          { t: 'App writes the result into the cache for next time.', path: ['d', 'a', 'c'], label: 'set', hl: ['c'] }, { t: 'On writes: update the DB, then <b>delete</b> the cache key so it’s refilled fresh.', path: ['a', 'd', 'a', 'c'], label: 'del' }] } },
        { name: 'Write-through', d: { type: 'flow', w: 860, h: 240, nodes: { a: { x: 120, y: 120, e: '🖥️', l: 'App' }, c: { x: 430, y: 120, e: '⚡', l: 'Cache' }, d: { x: 740, y: 120, e: '🗄️', l: 'Database' } }, edges: [['a', 'c'], ['c', 'd']], steps: [
          { t: 'Write goes to the cache…', path: ['a', 'c'], label: 'write' }, { t: '…which writes to the DB right away, before saying OK.', path: ['c', 'd'], label: 'write', hl: ['d'] },
          { t: 'Cache and DB always match. Reads are always fresh. Cost: every write waits for both.', path: ['d', 'c', 'a'], label: 'ok' }] } },
        { name: 'Write-back', d: { type: 'flow', w: 860, h: 240, nodes: { a: { x: 120, y: 120, e: '🖥️', l: 'App' }, c: { x: 430, y: 120, e: '⚡', l: 'Cache' }, d: { x: 740, y: 120, e: '🗄️', l: 'Database' } }, edges: [['a', 'c'], ['c', 'd', 'later', true]], steps: [
          { t: 'Write goes only to the cache → instant OK.', path: ['a', 'c', 'a'], label: 'write' }, { t: 'Later, the cache flushes many writes to the DB in a batch.', path: ['c', 'd'], label: 'batch', hl: ['d'] },
          { t: '⚠️ If the cache crashes before flushing, those writes are <b>lost</b>.', bad: ['c'] }] } },
      ],
    },
    compare: { cols: ['Cache-aside', 'Write-through', 'Write-back'], rows: [['Who fills the cache', 'App, on a miss', 'Every write', 'Every write'], ['Write speed', 'Normal', 'Slower', 'Fastest'], ['Fresh data', 'Can be stale until expiry/delete', 'Always fresh', 'DB lags behind'], ['Risk', 'First request is slow', 'Caches unused data', 'Data loss on crash'], ['Good for', 'Most read-heavy apps', 'Read-after-write must be correct', 'Counters, write-heavy, can tolerate loss']] },
    followups: [{ q: 'Why delete the cache key on update instead of updating it?', a: 'Two concurrent writes can update the cache in the wrong order. Deleting is simpler: the next read refills from the DB.' }],
    keywords: ['cache-aside / lazy loading', 'write-through', 'write-back / write-behind', 'TTL', 'invalidation'],
    related: ['cache-eviction', 'cache-stampede', 'redis-vs-memcached'], lesson: 'caching',
  },
  {
    id: 'cache-eviction', cat: 'caching', level: 1,
    q: 'What are cache eviction policies? Explain LRU.',
    short: 'A cache is small, so when it’s full it must <b>kick something out</b>. <b>LRU</b> (Least Recently Used) removes what nobody touched for the longest time — the most common choice. <b>LFU</b> removes the least often used; <b>FIFO</b> removes the oldest; <b>TTL</b> removes items after a set time.',
    analogy: { e: '🎒', t: 'A small backpack: when it’s full, you throw out the thing you haven’t used in the longest time (LRU).' },
    d: { type: 'sim', id: 'caching' },
    compare: { cols: ['Kicks out', 'Note'], rows: [['LRU', 'Not used for longest', 'Great default; hash map + doubly linked list = O(1)'], ['LFU', 'Used fewest times', 'Keeps long-term favourites; slow to adapt'], ['FIFO', 'Oldest added', 'Simple, often worse'], ['TTL', 'Expired items', 'Combine with others for freshness']] },
    followups: [{ q: 'How do you build an LRU cache in code?', a: 'A hash map for O(1) lookup + a doubly linked list ordered by use. On access, move the node to the front; evict from the back.' }],
    keywords: ['LRU', 'LFU', 'TTL', 'hit ratio', 'hash map + linked list'],
    related: ['cache-strategies', 'redis-vs-memcached'], lesson: 'caching',
  },
  {
    id: 'redis-vs-memcached', cat: 'caching', level: 2,
    q: 'Redis vs Memcached?',
    short: 'Both are fast <b>in-memory key-value caches</b>. <b>Memcached</b> is simple: strings only, multi-threaded, no persistence — a pure cache. <b>Redis</b> does much more: <b>rich data types</b> (lists, sets, sorted sets, hashes, streams), <b>persistence</b>, replication, pub/sub, Lua scripts. Most teams pick Redis today.',
    analogy: { e: '🧰', t: 'Memcached is a very fast hammer. Redis is a Swiss army knife that is also very fast.' },
    compare: { cols: ['Memcached', 'Redis'], rows: [['Data types', 'Strings only', 'Strings, lists, sets, sorted sets, hashes, streams, bitmaps…'], ['Persistence', 'No', 'Yes (snapshots, append-only log)'], ['Replication / HA', 'No (client-side)', 'Yes, plus Redis Cluster'], ['Threads', 'Multi-threaded', 'Mostly single-threaded per shard'], ['Extras', '—', 'Pub/sub, Lua, TTL per key, leaderboards, rate limiters'], ['Pick when', 'Simple, huge, flat cache', 'Almost everything else']] },
    pick: { cols: ['Memcached', 'Redis'], items: [['A game leaderboard sorted by score', 1, 'Sorted sets do this in one command.'], ['A plain HTML fragment cache, nothing else', 0, 'Simple and multi-threaded is enough.'], ['A distributed rate limiter with counters + expiry', 1, 'Atomic INCR + EXPIRE or Lua scripts.']] },
    keywords: ['in-memory', 'sorted set', 'persistence (RDB/AOF)', 'Redis Cluster', 'pub/sub'],
    related: ['cache-strategies', 'rate-limit-algorithms'],
  },
  {
    id: 'cache-stampede', cat: 'caching', level: 3,
    q: 'What is a cache stampede (thundering herd) and how do you prevent it?',
    short: 'When a <b>very popular key expires</b>, thousands of requests miss at the same moment and <b>all hit the database</b> to rebuild it — the DB can fall over. Fixes: <b>lock / single-flight</b> (only one request rebuilds, others wait), <b>random jitter on TTLs</b>, <b>refresh early</b> in the background, or serve slightly <b>stale data</b> while refreshing.',
    analogy: { e: '🐃', t: 'The shop’s only bread shelf empties and 1,000 people rush the baker at once. Better: one person goes to the baker while others wait a second.' },
    d: {
      type: 'flow', w: 900, h: 260,
      nodes: { u: { x: 100, y: 130, e: '👥', l: '10K requests' }, c: { x: 420, y: 130, e: '⚡', l: 'Cache' }, d: { x: 760, y: 130, e: '🗄️', l: 'Database' } },
      edges: [['u', 'c'], ['c', 'd']],
      steps: [
        { t: 'The key <code>homepage</code> is read 10,000 times a second — all hits. Happy.', path: ['u', 'c', 'u'], hl: ['c'] },
        { t: '⏰ Its TTL expires.', bad: ['c'] },
        { t: '💥 10,000 requests miss at once and ALL query the database for the same thing.', path: ['u', 'c', 'd'], label: '×10,000', bad: ['d'] },
        { t: '<b>Fix: lock.</b> The first miss takes a lock and rebuilds; others wait a few ms or get the old value.', path: ['c', 'd', 'c'], label: '×1', hl: ['c', 'd'] },
        { t: '<b>Also:</b> add random jitter to TTLs so keys don’t expire together, and refresh hot keys before they expire.', hl: ['c'] },
      ],
    },
    keywords: ['thundering herd', 'single-flight / request coalescing', 'TTL jitter', 'stale-while-revalidate', 'hot key'],
    related: ['cache-strategies'],
  },
]);
