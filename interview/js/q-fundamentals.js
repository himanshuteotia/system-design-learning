// Fundamentals questions.
SD.iqAdd([
  {
    id: 'what-happens-url', cat: 'fundamentals', level: 1,
    q: 'What happens when you type a URL in the browser and press Enter?',
    short: 'The browser finds the server’s address with <b>DNS</b>, opens a <b>TCP</b> connection (plus a <b>TLS</b> handshake for HTTPS), sends an <b>HTTP request</b>, the request passes a <b>load balancer</b> to an <b>app server</b> that reads from a <b>cache/database</b>, and the HTML comes back; the browser then fetches CSS/JS/images (often from a <b>CDN</b>) and draws the page.',
    analogy: { e: '✉️', t: 'Sending a letter: look up the address (DNS), make sure the post office is open (TCP handshake), seal it so nobody reads it (TLS), post it (HTTP request), the company’s receptionist forwards it to a free clerk (load balancer → server), the clerk checks the files (database) and mails a reply.' },
    d: {
      type: 'flow', w: 960, h: 320,
      nodes: {
        b: { x: 70, y: 160, e: '🌐', l: 'Browser' }, dns: { x: 250, y: 60, e: '📖', l: 'DNS' },
        cdn: { x: 250, y: 265, e: '🌍', l: 'CDN' }, lb: { x: 450, y: 160, e: '🚦', l: 'Load balancer' },
        app: { x: 640, y: 160, e: '🖥️', l: 'App server' }, cache: { x: 840, y: 70, e: '⚡', l: 'Cache' }, db: { x: 840, y: 250, e: '🗄️', l: 'Database' },
      },
      edges: [['b', 'dns'], ['b', 'cdn'], ['b', 'lb'], ['lb', 'app'], ['app', 'cache'], ['app', 'db']],
      steps: [
        { t: '<b>1. You press Enter</b> on <code>https://shop.com</code>. The browser checks: do I already know this site’s IP address?', hl: ['b'] },
        { t: '<b>2. DNS lookup.</b> Not cached → ask DNS: “where is shop.com?” → gets <code>52.4.10.8</code>.', hl: ['dns'], path: ['b', 'dns', 'b'], label: 'IP?' },
        { t: '<b>3. TCP + TLS handshake.</b> “Hello?” “Hello!” “OK.” Then they agree on a secret key so nobody in the middle can read the traffic (that’s the S in HTTPS).', hl: ['b', 'lb'], path: ['b', 'lb', 'b'], label: '🤝' },
        { t: '<b>4. HTTP request.</b> <code>GET /</code> goes to the load balancer, which picks a healthy app server.', hl: ['lb', 'app'], path: ['b', 'lb', 'app'], label: 'GET /' },
        { t: '<b>5. Server does the work.</b> Checks the cache first; on a miss, asks the database, then builds the HTML.', hl: ['app', 'cache', 'db'], path: ['app', 'cache', 'app', 'db', 'app'] },
        { t: '<b>6. Response.</b> <code>200 OK</code> + HTML travels back the same way.', hl: ['b'], path: ['app', 'lb', 'b'], label: '200' },
        { t: '<b>7. Browser renders.</b> It reads the HTML, then fetches CSS, JS and images — usually from a nearby CDN — and paints the page. Done in ~100–500 ms.', hl: ['b', 'cdn'], path: ['b', 'cdn', 'b'], label: 'css/js' },
      ],
    },
    points: [
      'Name the layers in order: <b>DNS → TCP → TLS → HTTP → load balancer → server → cache/DB → response → render</b>.',
      'Mention caching at every level: browser cache, DNS cache, CDN, server cache.',
      'Mention that the browser re-uses the connection (keep-alive) for the follow-up files.',
      'If you have time, mention HTTP/2 (many files over one connection) and that rendering builds the DOM, then paints.',
    ],
    followups: [
      { q: 'What if the DNS answer is cached?', a: 'Step 2 is skipped. Caches exist in the browser, the OS and the resolver, each with a TTL.' },
      { q: 'Why is HTTPS slower to start than HTTP?', a: 'It needs an extra TLS handshake to agree on encryption keys. TLS 1.3 and connection re-use make it cheap.' },
      { q: 'Where can this be made faster?', a: 'CDN for static files, caching, keep-alive connections, HTTP/2 or 3, compressing responses, and putting servers closer to users.' },
    ],
    mistakes: ['Jumping straight to “the server sends HTML” and skipping DNS/TCP.', 'Forgetting that most page bytes (images, JS) usually come from a CDN, not the app server.'],
    keywords: ['DNS resolution', 'TCP 3-way handshake', 'TLS handshake', 'HTTP request/response', 'load balancer', 'CDN', 'keep-alive', 'rendering'],
    related: ['tcp-vs-udp', 'http-vs-https', 'cdn-how'], lesson: 'dns',
  },
  {
    id: 'tcp-vs-udp', cat: 'fundamentals', level: 1,
    q: 'What is the difference between TCP and UDP?',
    short: '<b>TCP</b> is reliable: it sets up a connection, numbers every packet, resends lost ones and delivers them <b>in order</b> — slower but safe (web, APIs, payments). <b>UDP</b> just fires packets with no setup and no resends — <b>fast but may lose or reorder</b> data (video calls, games, DNS).',
    analogy: { e: '📦', t: 'TCP is a courier with tracking and signatures: every parcel arrives, in order, or gets re-sent. UDP is throwing flyers from a plane: super fast, but some land in the river and nobody goes back for them.' },
    d: { type: 'widget', id: 'tcp-udp' },
    compare: {
      cols: ['TCP', 'UDP'],
      rows: [
        ['Connection', 'Yes — 3-way handshake first', 'No — just send'],
        ['Lost packets', 'Re-sent automatically', 'Gone'],
        ['Order', 'Always in order', 'May arrive mixed up'],
        ['Speed', 'Slower (extra checks)', 'Faster, lower delay'],
        ['Used for', 'Web pages, APIs, email, file transfer, databases', 'Video/voice calls, live streaming, games, DNS'],
      ],
    },
    pick: {
      cols: ['TCP', 'UDP'],
      items: [
        ['Downloading a bank statement PDF', 0, 'Every byte must arrive correctly.'],
        ['A multiplayer shooter sending player positions 60×/sec', 1, 'A late position is useless; the next one replaces it.'],
        ['A video call', 1, 'A tiny glitch is better than freezing to wait for a resend.'],
        ['Calling a REST API to place an order', 0, 'The order must arrive complete and once.'],
      ],
    },
    followups: [
      { q: 'Why does DNS use UDP?', a: 'Queries are tiny and one round trip. If one is lost, the client just asks again — cheaper than a handshake.' },
      { q: 'What is QUIC / HTTP/3?', a: 'It builds TCP-like reliability on top of UDP, so it can start faster and avoid one lost packet blocking everything.' },
    ],
    mistakes: ['Saying UDP is “unreliable so never used” — huge real-time systems depend on it.'],
    keywords: ['3-way handshake', 'acknowledgement (ACK)', 'retransmission', 'ordering', 'head-of-line blocking', 'QUIC'],
    related: ['tcp-deep-dive', 'what-happens-url', 'polling-websocket-sse'],
  },
  {
    id: 'latency-vs-throughput', cat: 'fundamentals', level: 1,
    q: 'What is the difference between latency and throughput?',
    short: '<b>Latency</b> is how long <b>one</b> request takes (milliseconds). <b>Throughput</b> is how <b>many</b> requests you finish per second. You can have low latency but low throughput (a fast single lane) or high throughput with high latency (a slow but very wide pipe).',
    analogy: { e: '🛣️', t: 'A highway. Latency = how long one car takes to drive from A to B. Throughput = how many cars pass the toll each minute. Adding lanes raises throughput, but doesn’t make any car faster.' },
    d: { type: 'widget', id: 'latency' },
    points: [
      'Latency is measured per request — talk about <b>p50, p95, p99</b> (the slowest 1% matter a lot).',
      'Throughput is measured as requests/sec, messages/sec, or MB/sec.',
      'Caching and moving closer to users (CDN) cut <b>latency</b>. Adding servers or batching raises <b>throughput</b>.',
      'Batching often raises throughput but adds a little latency — a common trade-off.',
    ],
    compare: { cols: ['Latency', 'Throughput'], rows: [['Question it answers', 'How long does ONE take?', 'How MANY per second?'], ['Unit', 'ms', 'req/s, MB/s'], ['Improve with', 'Cache, CDN, faster code, fewer hops', 'More servers, parallelism, batching, queues']] },
    followups: [
      { q: 'Why care about p99 latency, not just the average?', a: 'The average hides the slow tail. With 100 calls per page, almost every user hits a p99-slow call somewhere.' },
    ],
    keywords: ['p50 / p95 / p99', 'tail latency', 'bandwidth', 'batching', 'QPS'],
    related: ['what-happens-url'],
  },
  {
    id: 'rest-graphql-grpc', cat: 'fundamentals', level: 2,
    q: 'REST vs GraphQL vs gRPC — when would you use each?',
    short: '<b>REST</b>: simple URLs + HTTP verbs, easy to cache, the default for public APIs. <b>GraphQL</b>: one endpoint where the client asks for <b>exactly the fields it needs</b> — great for many different front-ends. <b>gRPC</b>: fast binary calls between <b>internal services</b> with strict typed contracts and streaming.',
    analogy: { e: '🍽️', t: 'REST is a fixed menu: order “combo #3”, get the whole combo. GraphQL is a buffet: put exactly what you want on your plate. gRPC is the kitchen intercom between chefs: short, fast, coded messages.' },
    compare: {
      cols: ['REST', 'GraphQL', 'gRPC'],
      rows: [
        ['Shape', 'Many URLs: /users/7, /users/7/posts', 'One URL, client writes a query', 'Call functions: GetUser(7)'],
        ['Data format', 'JSON (text)', 'JSON (text)', 'Protobuf (binary, small)'],
        ['Over/under-fetching', 'Common', 'Solved — ask for exact fields', 'Defined by contract'],
        ['HTTP caching', 'Easy', 'Hard (mostly POST)', 'Not built in'],
        ['Speed', 'Good', 'Good', 'Fastest'],
        ['Best for', 'Public APIs, simple CRUD', 'Mobile + web apps with varied screens', 'Service-to-service, streaming'],
      ],
    },
    pick: {
      cols: ['REST', 'GraphQL', 'gRPC'],
      items: [
        ['A public API for third-party developers', 0, 'Everyone understands REST; it caches well.'],
        ['A mobile home screen that needs bits of user, posts and notifications in one trip', 1, 'One query fetches exactly those fields.'],
        ['50 internal microservices calling each other thousands of times a second', 2, 'Binary, typed, fast, supports streaming.'],
      ],
    },
    followups: [
      { q: 'What is over-fetching?', a: 'Getting more data than you need, e.g. the whole user object when you only wanted the name.' },
      { q: 'Downside of GraphQL?', a: 'Harder caching, risk of very expensive queries (need limits), more server complexity.' },
    ],
    keywords: ['over-fetching', 'under-fetching', 'Protobuf', 'HTTP/2', 'schema', 'N+1 problem'],
    related: ['polling-websocket-sse'], lesson: 'http-api',
  },
  {
    id: 'polling-websocket-sse', cat: 'fundamentals', level: 2,
    q: 'Short polling vs long polling vs WebSockets vs Server-Sent Events?',
    short: 'All are ways to get <b>new data from the server quickly</b>. <b>Short polling</b> asks again and again (wasteful). <b>Long polling</b> asks and the server waits until it has news. <b>WebSockets</b> keep one open <b>two-way</b> pipe (chat, games). <b>SSE</b> keeps one open <b>one-way</b> stream from server to client (live scores, notifications).',
    analogy: { e: '🚗', t: 'Kids in a car. Short polling: “Are we there yet?” every 5 seconds. Long polling: ask once, parent answers only when you arrive. WebSocket: an open walkie-talkie both ways. SSE: a radio — the parent broadcasts updates, kids just listen.' },
    d: {
      type: 'tabs', tabs: [
        { name: 'Short polling', d: { type: 'flow', w: 800, h: 200, nodes: { c: { x: 140, y: 100, e: '📱', l: 'Client' }, s: { x: 660, y: 100, e: '🖥️', l: 'Server' } }, edges: [['c', 's']], steps: [
          { t: '“Any new messages?” …', path: ['c', 's'], label: 'any news?' }, { t: '“No.” (wasted trip)', path: ['s', 'c'], label: 'no', bad: ['s'] },
          { t: '5 seconds later: “Any new messages?”', path: ['c', 's'], label: 'any news?' }, { t: '“No.” (wasted again — imagine 1M users doing this)', path: ['s', 'c'], label: 'no', bad: ['s'] },
          { t: '“Any new messages?”', path: ['c', 's'], label: 'any news?' }, { t: '“Yes, 1 message!” But it may have waited up to 5 s.', path: ['s', 'c'], label: '1 msg', hl: ['c'] }] } },
        { name: 'Long polling', d: { type: 'flow', w: 800, h: 200, nodes: { c: { x: 140, y: 100, e: '📱', l: 'Client' }, s: { x: 660, y: 100, e: '🖥️', l: 'Server' } }, edges: [['c', 's']], steps: [
          { t: '“Any new messages?”', path: ['c', 's'], label: 'any news?' }, { t: 'Server <b>holds the request open</b> and waits (up to ~30 s)…', hl: ['s'] },
          { t: 'A message arrives → the server answers right away.', path: ['s', 'c'], label: '1 msg', hl: ['c'] }, { t: 'Client immediately asks again and the wait starts over. Fewer wasted trips, near-instant.', path: ['c', 's'], label: 'any news?' }] } },
        { name: 'WebSocket', d: { type: 'flow', w: 800, h: 200, nodes: { c: { x: 140, y: 100, e: '📱', l: 'Client' }, s: { x: 660, y: 100, e: '🖥️', l: 'Server' } }, edges: [['c', 's']], steps: [
          { t: 'Client: “Let’s upgrade this HTTP connection to a WebSocket.”', path: ['c', 's'], label: 'Upgrade' }, { t: 'Server: “101 Switching Protocols.” The pipe stays open.', path: ['s', 'c'], label: '101' },
          { t: 'Server pushes a message whenever it wants.', path: ['s', 'c'], label: '💬 hi', hl: ['c'] }, { t: 'Client sends whenever it wants, over the same pipe. Two-way, very low delay.', path: ['c', 's'], label: '💬 hey', hl: ['s'] }] } },
        { name: 'SSE', d: { type: 'flow', w: 800, h: 200, nodes: { c: { x: 140, y: 100, e: '📱', l: 'Client' }, s: { x: 660, y: 100, e: '🖥️', l: 'Server' } }, edges: [['c', 's']], steps: [
          { t: 'Client opens a stream: <code>GET /events</code>', path: ['c', 's'], label: 'subscribe' }, { t: 'Server sends events as they happen: ⚽ goal!', path: ['s', 'c'], label: '⚽ 1-0' },
          { t: '…and another: 🟨 yellow card. Only server → client. Auto-reconnects. Plain HTTP.', path: ['s', 'c'], label: '🟨' }] } },
      ],
    },
    compare: {
      cols: ['Short polling', 'Long polling', 'WebSocket', 'SSE'],
      rows: [
        ['Direction', 'Client asks', 'Client asks', 'Both ways', 'Server → client'],
        ['Delay', 'Up to the interval', 'Near instant', 'Instant', 'Instant'],
        ['Server cost', 'High (empty requests)', 'Medium (held requests)', 'One open connection each', 'One open connection each'],
        ['Use for', 'Rare updates, simple', 'Fallback, older clients', 'Chat, multiplayer, collab editing', 'Feeds, notifications, live scores, AI streaming'],
      ],
    },
    followups: [
      { q: 'How do WebSockets scale to millions of users?', a: 'Many “connection servers” each hold lots of open sockets; a pub/sub layer (e.g. Redis) tells the right server to push to the right user.' },
    ],
    keywords: ['persistent connection', 'full-duplex', 'HTTP upgrade', 'push vs pull', 'heartbeat'],
    related: ['design-chat-app', 'tcp-vs-udp'],
  },
  {
    id: 'http-vs-https', cat: 'fundamentals', level: 1,
    q: 'How does HTTPS work? What is the difference from HTTP?',
    short: '<b>HTTPS = HTTP + TLS encryption.</b> Before sending data, the browser checks the server’s <b>certificate</b> (proving it’s really shop.com), then both sides agree on a <b>shared secret key</b>. After that every byte is encrypted, so nobody in the middle can read or change it.',
    analogy: { e: '🔒', t: 'HTTP is a postcard — the mailman can read it. HTTPS is a locked box: the shop shows an ID card checked by a trusted authority (certificate), then you agree on a lock only the two of you can open.' },
    d: {
      type: 'flow', w: 800, h: 220, nodes: { c: { x: 140, y: 110, e: '🌐', l: 'Browser' }, s: { x: 660, y: 110, e: '🖥️', l: 'shop.com' } }, edges: [['c', 's']],
      steps: [
        { t: '<b>Client hello:</b> “Hi, I speak these encryption methods.”', path: ['c', 's'], label: 'hello' },
        { t: '<b>Server hello + certificate:</b> “Let’s use this method. Here is my ID card signed by a trusted authority.”', path: ['s', 'c'], label: '📜 cert' },
        { t: '<b>Browser checks</b> the certificate against authorities it already trusts. Fake? → big red warning.', hl: ['c'] },
        { t: '<b>Key exchange:</b> both sides compute the same secret key without ever sending it in plain sight.', path: ['c', 's', 'c'], label: '🔑' },
        { t: '<b>Encrypted traffic:</b> now normal HTTP requests travel inside the locked box.', path: ['c', 's', 'c'], label: '🔒 GET /' },
      ],
    },
    followups: [
      { q: 'Asymmetric vs symmetric encryption here?', a: 'Asymmetric (public/private keys) is used to verify and agree on a key; then fast symmetric encryption protects the actual data.' },
      { q: 'What is TLS termination?', a: 'The load balancer decrypts HTTPS and forwards plain traffic inside the private network, so app servers don’t do the crypto work.' },
    ],
    keywords: ['TLS handshake', 'certificate authority', 'public/private key', 'symmetric key', 'TLS termination'],
    related: ['what-happens-url'],
  },
  {
    id: 'stateless-vs-stateful', cat: 'fundamentals', level: 1,
    q: 'What is a stateless service, and why do we prefer it?',
    short: 'A <b>stateless</b> server keeps <b>nothing about the user between requests</b> — any server can handle any request because session data lives in a shared store (Redis) or in a token (JWT). That makes scaling, restarts and failover easy. <b>Stateful</b> servers (databases, WebSocket servers) must be handled more carefully.',
    analogy: { e: '🏦', t: 'Bank counters: any clerk can help you because your account is in the central system, not in one clerk’s memory.' },
    d: { type: 'sim', id: 'stateless' },
    points: ['Stateless → add/remove servers freely behind a load balancer.', 'Avoid “sticky sessions” unless you must — they break when that server dies.', 'Some things are naturally stateful (DB, cache, open sockets); isolate them and scale them differently.'],
    followups: [{ q: 'What are sticky sessions?', a: 'The load balancer sends a user to the same server every time. Works, but load becomes uneven and sessions are lost if that server dies.' }],
    keywords: ['session store', 'JWT', 'sticky sessions', 'horizontal scaling'],
    related: ['vertical-vs-horizontal', 'lb-algorithms'], lesson: 'stateless',
  },
]);
