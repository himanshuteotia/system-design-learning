// "How the event loop works": a guided, chapter-by-chapter explainer with diagrams and the animated playgrounds.
(function (SD) {
  'use strict';
  const { h } = SD;

  const svg = (vb, body) => `<svg class="ex-svg" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img">${body}</svg>`;
  // sub may be a string or an array of lines
  const box = (x, y, w, hh, cls, text, sub) => {
    const subs = sub == null ? [] : [].concat(sub);
    const top = y + hh / 2 - (subs.length ? 4 + (subs.length - 1) * 6 : -4);
    return `<rect class="box ${cls || ''}" x="${x}" y="${y}" width="${w}" height="${hh}" rx="10"/>` +
      `<text class="lbl" x="${x + w / 2}" y="${top}" text-anchor="middle">${text}</text>` +
      subs.map((l, i) => `<text class="sm muted" x="${x + w / 2}" y="${top + 16 + i * 13}" text-anchor="middle">${l}</text>`).join('');
  };
  const arrow = (x1, y1, x2, y2, cls) => `<path class="wire ${cls || ''}" d="M ${x1} ${y1} L ${x2} ${y2}" marker-end="url(#ah)"/>`;
  const DEFS = '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="var(--muted)"/></marker></defs>';

  // ---------- Diagram: thread-per-request vs one loop ----------
  function dThreads() {
    let b = DEFS;
    b += '<text class="lbl" x="10" y="18">A thread per request (classic servers)</text>';
    b += '<text class="lbl" x="450" y="18">Node: one thread + the event loop</text>';
    for (let i = 0; i < 4; i++) {
      const y = 36 + i * 34;
      b += `<text class="sm muted" x="10" y="${y + 15}">thread ${i + 1}</text><rect class="idle" x="70" y="${y}" width="340" height="22" rx="5"/>`;
      b += `<rect class="busy" x="${70 + i * 8}" y="${y}" width="10" height="22" rx="3"/><rect class="waitf" x="${82 + i * 8}" y="${y + 6}" width="${280 - i * 8}" height="10" rx="3"/><rect class="busy" x="${364}" y="${y}" width="10" height="22" rx="3"/>`;
      b += `<text class="xs muted" x="${200}" y="${y + 15}" text-anchor="middle">blocked, waiting for the database…</text>`;
    }
    b += '<text class="sm muted" x="10" y="186">4 requests = 4 threads, each ~1 MB of stack, each asleep 99% of the time.</text>';
    b += '<text class="sm muted" x="10" y="202">10,000 requests = 10,000 threads. The OS spends its time switching between them.</text>';
    // right
    const y = 36;
    b += `<text class="sm muted" x="450" y="${y + 15}">main thread</text><rect class="idle" x="520" y="${y}" width="330" height="22" rx="5"/>`;
    [0, 9, 18, 27, 150, 190, 230, 300].forEach((x) => { b += `<rect class="busy" x="${520 + x}" y="${y}" width="8" height="22" rx="3"/>`; });
    b += `<text class="xs muted" x="608" y="${y + 15}" text-anchor="middle">free — can take more requests</text>`;
    b += `<text class="sm muted" x="450" y="${y + 49}">kernel / DB</text>`;
    [[0, 150], [9, 190], [18, 230], [27, 300]].forEach(([s, e], i) => { b += `<rect class="waitf" x="${528 + s}" y="${y + 36 + i * 14}" width="${e - s}" height="10" rx="3"/>`; });
    b += `<text class="xs muted" x="528" y="${y + 36 + 4 * 14 + 10}">4 requests waiting at once — no threads needed</text>`;
    b += '<text class="sm muted" x="450" y="186">Each request costs ~0.5 ms of CPU and a few KB of memory while it waits.</text>';
    b += '<text class="sm muted" x="450" y="202">10,000 open requests is ordinary for one Node process.</text>';
    return svg('0 0 860 212', b);
  }

  // ---------- Diagram: the layers ----------
  function dLayers() {
    let b = DEFS;
    const rows = [
      ['hl', 'Your JavaScript', 'app.js, Express/Fastify, your handlers — runs on the main thread'],
      ['', 'Node’s standard library (JS)', 'http, fs, net, timers, events, streams — most of it is JavaScript too'],
      ['', 'C++ bindings', 'the thin glue between JavaScript and the C/C++ world'],
    ];
    rows.forEach((r, i) => { b += box(40, 10 + i * 52, 780, 42, r[0], r[1], r[2]); });
    b += box(40, 166, 250, 70, 'good', 'V8', 'runs your JS · call stack · heap · microtask queue');
    b += box(305, 166, 250, 70, 'vio', 'libuv', 'the event loop · timers · thread pool · async I/O');
    b += box(570, 166, 250, 70, '', 'llhttp · OpenSSL · zlib · c-ares…', 'HTTP parsing, TLS, compression, DNS');
    b += box(40, 252, 780, 52, 'io', 'Operating system kernel', 'sockets · epoll / kqueue / IOCP · files · threads · timers');
    b += box(40, 320, 780, 40, '', 'Network card · disk · the database process · other services');
    b += arrow(150, 236, 150, 252, 'dash') + arrow(430, 236, 430, 252) + arrow(700, 236, 700, 252, 'dash');
    b += arrow(430, 304, 430, 320);
    return svg('0 0 860 370', b);
  }

  // ---------- Diagram: where the waiting happens ----------
  function dWaiting() {
    let b = DEFS;
    b += box(300, 120, 260, 70, 'vio', '🔁 the event loop', 'one thread · asks “anything finished?”');
    b += box(20, 20, 250, 64, 'io', 'Sockets', 'HTTP, DB & Redis clients, WebSockets');
    b += box(20, 110, 250, 64, 'io', 'OS kernel: epoll / kqueue / IOCP', 'waits on 10,000 sockets at once');
    b += arrow(145, 84, 145, 110) + arrow(270, 150, 300, 150, 'hl');
    b += '<text class="xs muted" x="145" y="100" text-anchor="middle">“tell me when any of these is readable”</text>';
    b += box(590, 20, 250, 64, 'warn', 'Files, dns.lookup, crypto, zlib', 'no async API in the kernel');
    b += box(590, 110, 250, 64, 'warn', 'libuv thread pool', '4 threads by default (UV_THREADPOOL_SIZE)');
    b += arrow(715, 84, 715, 110) + arrow(590, 150, 560, 150, 'hl');
    b += '<text class="xs muted" x="715" y="100" text-anchor="middle">“do this blocking call for me on another thread”</text>';
    b += box(300, 230, 260, 56, 'hl', '🥞 your callback / resumed await', 'runs on the main thread when the loop gets to it');
    b += arrow(430, 190, 430, 230, 'hl');
    b += '<text class="sm muted" x="20" y="318">Timers: libuv keeps them in a heap and simply sleeps until the earliest one is due.</text>';
    b += '<text class="sm muted" x="20" y="336">CPU work (loops, JSON.parse, sync crypto): nobody else can do it — it blocks the loop.</text>';
    b += '<text class="sm muted" x="20" y="354">Worker threads: a separate V8 + loop per worker; talk to them with messages.</text>';
    return svg('0 0 860 364', b);
  }

  // ---------- Diagram: the microtask checkpoint ----------
  function dMicro() {
    let b = DEFS;
    b += box(10, 60, 150, 56, 'hl', 'a callback runs', 'timer, I/O, immediate…');
    b += arrow(160, 88, 205, 88);
    b += box(205, 40, 190, 44, 'bad', '⚡ nextTick queue', 'drain ALL of it');
    b += box(205, 96, 190, 44, 'vio', '🤝 promise microtasks', 'drain ALL of it');
    b += arrow(300, 84, 300, 96);
    b += `<path class="wire dash" d="M 395 118 C 440 118 440 62 395 62" marker-end="url(#ah)"/>`;
    b += '<text class="xs muted" x="446" y="94">repeat until</text><text class="xs muted" x="446" y="106">both are empty</text>';
    b += arrow(520, 88, 565, 88);
    b += box(565, 60, 150, 56, 'hl', 'the next callback', 'same phase, or the next one');
    b += '<text class="sm muted" x="10" y="20">Between any two callbacks — not once per phase, after every single one (Node ≥ 11):</text>';
    b += '<text class="sm muted" x="10" y="166">A nextTick or promise that queues another one runs before the loop can move on. Do it forever and you starve I/O.</text>';
    b += '<text class="sm muted" x="730" y="76">⏱ 📥 ✅</text><text class="xs muted" x="730" y="92">phases carry on</text>';
    return svg('0 0 860 176', b);
  }

  // ---------- Diagram: one request, the short version ----------
  function dRequest() {
    let b = DEFS;
    const steps = [
      ['io', '1. bytes arrive', ['kernel marks the', 'socket readable']],
      ['vio', '2. poll phase', ['loop wakes up,', 'llhttp parses']],
      ['hl', '3. your handler', ['~0.3 ms: calls', 'db.query, awaits']],
      ['', '4. thread free', ['loop sleeps or', 'serves others']],
      ['io', '5. DB replies', ['kernel marks DB', 'socket readable']],
      ['hl', '6. resumes', ['microtask after', 'await; res.json()']],
      ['good', '7. bytes leave', ['kernel sends', 'the response']],
    ];
    steps.forEach((s, i) => { const x = 10 + i * 121; b += box(x, 14, 110, 76, s[0], s[1], s[2]); if (i < steps.length - 1) b += arrow(x + 110, 52, x + 121, 52); });
    b += '<rect class="idle" x="10" y="110" width="836" height="16" rx="4"/>';
    b += '<rect class="busy" x="131" y="110" width="20" height="16" rx="3"/><rect class="busy" x="252" y="110" width="30" height="16" rx="3"/><rect class="busy" x="615" y="110" width="30" height="16" rx="3"/>';
    b += '<text class="xs muted" x="450" y="122" text-anchor="middle">main thread: idle (the kernel and the database are doing the waiting)</text>';
    b += '<text class="sm muted" x="10" y="150">Green = the only moments your single thread is actually busy. Everything else is waiting, and waiting is free.</text>';
    return svg('0 0 860 160', b);
  }

  const CHAPTERS = [
    ['one-thread', '🧵', 'One thread — that’s the whole trick'],
    ['cast', '🎭', 'Who does what: V8, libuv, the kernel'],
    ['journey', '🚶', 'A request’s journey, step by step'],
    ['many', '🤹', 'Many requests, still one thread'],
    ['waiting', '⏳', 'Where the waiting actually happens'],
    ['phases', '🔁', 'The loop’s phases'],
    ['micro', '⚡', 'Between callbacks: nextTick and promises'],
    ['blocking', '🧱', 'What breaks it: blocking'],
    ['recap', '🎓', 'Recap, the 60-second answer, and a quiz'],
  ];

  SD.pages.eventloop = (app) => {
    const sec = (id, title, ...kids) => { const n = CHAPTERS.findIndex((c) => c[0] === id); return h('section', { class: 'ex-sec', id: 'ex-' + id }, h('h2', null, h('span', { class: 'ex-num' }, n + 1), CHAPTERS[n][1] + ' ' + title), ...kids); };
    const prose = (html) => h('div', { class: 'ex-prose', html });
    const dia = (svgHtml, cap) => h('figure', { class: 'ex-diagram', style: { margin: '14px 0' } }, h('div', { html: svgHtml }), cap ? h('figcaption', { class: 'ex-diagram-cap', html: cap }) : null);
    const key = (html) => h('div', { class: 'ex-key', html });
    const widget = (id) => { const b = h('div'); SD.ndWidget(b, id); return b; };
    const lesson = (id, text) => { const l = SD.ndById()[id]; return l ? `<a href="#/learn/${id}">${text || l.title}</a>` : text || id; };

    app.append(h('div', { class: 'page-head' }, h('h1', null, '🔁 How the event loop works'),
      h('p', { class: 'lead' }, 'The one idea you must understand to be good at Node. We follow a real HTTP request from the network card, through the kernel and the loop, into your handler, out to the database and back — with animations you can step through. No prior knowledge needed; about 25 minutes.')));
    app.append(h('div', { class: 'ex-chapters' }, CHAPTERS.map(([id, e, t], n) => h('a', { class: 'ex-chapter', href: 'javascript:void 0', onclick: () => document.getElementById('ex-' + id).scrollIntoView({ behavior: 'smooth' }) }, h('span', { class: 'ex-num' }, n + 1), h('span', null, h('b', null, e + ' ' + t))))));

    // 1
    app.append(sec('one-thread', 'One thread — that’s the whole trick',
      prose(`<p>A web server’s job is mostly <b>waiting</b>: for the database to answer, for a file to load, for the next byte from a slow phone. Only a sliver of each request is actual computation.</p>
<p>Classic servers wait by giving <b>every request its own thread</b>. The thread calls the database and <i>blocks</i> — it sits there, holding memory, doing nothing — until the answer comes back. Simple to write, expensive to run: thousands of connections means thousands of sleeping threads.</p>
<p>Node makes the opposite bet. <b>All your JavaScript runs on one thread.</b> That thread is never allowed to wait. When your code needs something slow, it says “tell me when it’s done” and <b>returns immediately</b>. The waiting is done by the operating system (which is very good at it), and when the answer arrives, the <b>event loop</b> calls your function back.</p>`),
      dia(dThreads(), 'Green = CPU work. Purple = waiting. Same four requests, two ways to wait.'),
      key('Node is not fast because JavaScript is fast. It handles many connections because <b>waiting costs nothing</b>: no thread is held while a request waits for I/O.'),
      prose(`<p>This has one famous consequence, which the rest of this page keeps coming back to: if your code <i>does</i> hog the thread — a long loop, a huge <code>JSON.parse</code>, a synchronous file read — <b>nothing else can happen</b>. No other request is served. The event loop is “blocked”.</p>`)));

    // 2
    app.append(sec('cast', 'Who does what: V8, libuv, the kernel',
      prose(`<p>“Node” is really a few pieces glued together. Knowing which piece does what makes everything else make sense:</p>`),
      dia(dLayers(), 'Your code is at the top. The event loop lives in libuv, not in V8 and not in JavaScript.'),
      prose(`<ul>
<li><b>V8</b> is the JavaScript engine (the same one as Chrome). It runs your code on the <b>call stack</b>, owns the heap, and owns the <b>promise microtask queue</b>. V8 knows nothing about files or sockets.</li>
<li><b>libuv</b> is a C library that gives Node the <b>event loop</b>, timers, the <b>thread pool</b>, and a single way to do asynchronous I/O on Linux, macOS and Windows.</li>
<li>The <b>kernel</b> owns the sockets and files. Through <code>epoll</code> (Linux), <code>kqueue</code> (macOS) or <code>IOCP</code> (Windows), it can watch tens of thousands of sockets and wake libuv the instant one has data.</li>
<li><b>Node’s own code</b> (half JavaScript, half C++) ties it together: <code>http</code>, <code>fs</code>, <code>process.nextTick</code>, streams, and the <code>'request'</code> event your handler listens to.</li>
</ul>`),
      key('Your JavaScript, V8 and the event loop all share <b>one thread</b>. The kernel and the thread pool are the only places work happens in parallel.')));

    // 3
    app.append(sec('journey', 'A request’s journey, step by step',
      prose(`<p>Here is the whole story in one picture, for a handler like this:</p>`),
      SD.ndCode(`app.get('/users/:id', async (req, res) => {
  const user = await db.query('SELECT * FROM users WHERE id = $1', [req.params.id]);
  res.json(user);
});`, 'js'),
      dia(dRequest(), 'Seven steps, about 20 ms end to end, about 0.6 ms of which is your thread working.'),
      prose(`<p>Now watch it happen. Press <b>Step</b> and read each note — it names the exact component doing the work. The <b>timeline</b> at the bottom shows what the main thread was doing the whole time.</p>`),
      widget('request-journey'),
      key('<code>await</code> does not wait. It <b>returns</b> — the handler is paused, the thread is free, and the kernel holds the open socket for free. When the data arrives the loop resumes the handler exactly where it left off.')));

    // 4
    app.append(sec('many', 'Many requests, still one thread',
      prose(`<p>The moment a handler <code>await</code>s, the thread is free for the next request. Three requests arriving together are therefore <b>interleaved</b>: A starts, awaits; B starts, awaits; C starts, awaits; then whichever database reply comes first gets finished first. This is <b>concurrency without parallelism</b> — one worker, many half-finished jobs, never idle while there is work.</p>`),
      widget('request-many'),
      prose(`<p>Things to notice:</p><ul>
<li>Responses come back in a <b>different order</b> than the requests arrived. Nothing waits for anything it doesn’t need.</li>
<li>Each request <i>feels</i> like straight-line code to you (<code>await</code>, then the next line) but the thread hops between them at every <code>await</code>.</li>
<li>There are no locks and no race conditions on your variables: only one piece of JavaScript ever runs at a time. (Races on <i>external</i> state — the database — are still your problem.)</li>
</ul>`),
      key('A Node process can hold thousands of in-flight requests because an in-flight request is just an object in memory and a socket in the kernel — <b>not a thread</b>.')));

    // 5
    app.append(sec('waiting', 'Where the waiting actually happens',
      prose(`<p>If the main thread never waits, who does? Two different mechanisms, and it’s worth knowing which one you’re using:</p>`),
      dia(dWaiting(), 'Sockets go left (kernel async I/O). Files, DNS lookups, and CPU-heavy crypto/zlib go right (thread pool).'),
      h('div', { class: 'card cmp-wrap' }, h('table', { class: 'cmp-table', html: `<tr><th>Operation</th><th>Who waits</th><th>Why</th></tr>
<tr><td>TCP/HTTP sockets, DB & Redis clients, WebSockets, pipes</td><td><b>The kernel</b> (epoll / kqueue / IOCP)</td><td>Operating systems have a true async API for sockets. libuv asks “wake me when any of these is ready” and sleeps in one system call.</td></tr>
<tr><td><code>fs.*</code> (files), <code>dns.lookup</code>, <code>crypto.pbkdf2 / scrypt / randomBytes</code>, <code>zlib</code></td><td><b>libuv’s thread pool</b> (4 threads)</td><td>Most kernels have no async API for files, and hashing is pure CPU. libuv runs the blocking call on a pool thread and signals the loop when done.</td></tr>
<tr><td>Timers</td><td><b>libuv</b></td><td>Kept in a sorted heap; the loop sleeps until the earliest one is due.</td></tr>
<tr><td>CPU work in your JS (loops, JSON, sync crypto, regex)</td><td><b>Nobody — it blocks</b></td><td>It <i>is</i> the main thread. Move it to a worker thread or make it async.</td></tr>` })),
      prose(`<p>This explains two classic surprises. <b>Six <code>pbkdf2</code> calls finish in two waves</b> (4 threads, then 2), while six HTTP requests all run at once. And a slow disk can delay your password hashing, because <code>fs</code> and <code>crypto</code> share the same four threads (${lesson('libuv-threadpool', 'see the thread-pool playground')}).</p>`)));

    // 6
    app.append(sec('phases', 'The loop’s phases',
      prose(`<p>So far we have said “the loop wakes up and runs your callback”. Precisely, each turn of the loop visits a fixed sequence of <b>phases</b>, and each kind of callback has a phase where it runs:</p>`),
      h('div', { class: 'card cmp-wrap' }, h('table', { class: 'cmp-table', html: `<tr><th>Phase</th><th>What runs here</th><th>Notes</th></tr>
<tr><td>⏱ <b>timers</b></td><td><code>setTimeout</code> / <code>setInterval</code> callbacks whose time is up</td><td>A timer is a <i>minimum</i> delay. If the loop is busy, it fires late.</td></tr>
<tr><td>⏳ <b>pending callbacks</b></td><td>a few I/O callbacks deferred from the previous turn (e.g. some TCP errors)</td><td>Rarely matters to you.</td></tr>
<tr><td>💤 <b>idle, prepare</b></td><td>libuv internals</td><td>Never your code.</td></tr>
<tr><td>📥 <b>poll</b></td><td><b>almost everything</b>: incoming requests, data from sockets, finished file reads, DB replies</td><td>If nothing else is scheduled the loop <b>sleeps here</b>, in <code>epoll_wait</code>, until the kernel wakes it. This is where Node spends most of its life.</td></tr>
<tr><td>✅ <b>check</b></td><td><code>setImmediate</code> callbacks</td><td>Always right after poll — so inside an I/O callback, <code>setImmediate</code> beats <code>setTimeout(0)</code>.</td></tr>
<tr><td>🚪 <b>close callbacks</b></td><td><code>socket.on('close')</code> and friends</td><td>After a handle is destroyed.</td></tr>` })),
      prose(`<p>When a phase has several callbacks ready, it runs <b>all of them</b> before moving on (timers have a cap; poll can stop early if immediates are waiting). When the loop gets back to <b>timers</b> and nothing at all is pending — no timers, no open sockets, no immediates — the process <b>exits</b>. That’s why a script with a pending <code>setInterval</code> never ends, and why a script that only has a never-resolving promise exits immediately: a promise is not a “handle”.</p>
<p>Below is the step-by-step visualiser with small programs. Try <b>The classic</b> first, then <b>Inside an I/O callback</b>.</p>`),
      widget('event-loop'),
      key('You almost never need to think about phases for application code. You need them to explain <b>ordering puzzles</b> and to understand why <code>setImmediate</code> exists. Everything about requests happens in <b>poll</b>.')));

    // 7
    app.append(sec('micro', 'Between callbacks: nextTick and promises',
      prose(`<p>Two queues sit <i>outside</i> the loop’s phases, and they are the reason promise code always seems to “jump the queue”:</p>
<ul>
<li>The <b>nextTick queue</b> (Node’s own): <code>process.nextTick(fn)</code>.</li>
<li>The <b>microtask queue</b> (V8’s): <code>.then</code> callbacks, the code after an <code>await</code>, <code>queueMicrotask</code>.</li>
</ul>
<p>After <b>every single callback</b> finishes — a timer, an I/O callback, an immediate — Node drains <i>all</i> nextTicks, then <i>all</i> microtasks, repeating until both are empty, and only then runs the next callback:</p>`),
      dia(dMicro(), 'The “microtask checkpoint” happens between every two callbacks.'),
      prose(`<p>That is exactly how <code>await</code> resumes your handler in the journey above: the DB driver’s I/O callback <i>resolves a promise</i>, which <i>queues a microtask</i>, which runs the rest of your handler <b>immediately after that I/O callback</b> — before the loop looks at any other socket.</p>
<p>The classic ordering rule follows directly: <b>synchronous code → all nextTicks → all promise callbacks → then the loop’s phases</b>. (One twist: in an ES module the top-level code itself runs as a promise job, so there promises come before nextTick — try the <b>ES module vs CommonJS</b> program in the visualiser above.)</p>
<p>Practise it: ${lesson('microtasks', 'the microtasks lesson')} has endless <b>predict-the-output</b> puzzles, and ${lesson('promises')} explains the queue from the promise side.</p>`)));

    // 8
    app.append(sec('blocking', 'What breaks it: blocking',
      prose(`<p>Everything above depends on one rule: <b>a callback must finish quickly</b>. The loop can only turn when the call stack is empty. If your handler spends 300 ms hashing a password synchronously, then for 300 ms: no other request is accepted, no database reply is read, no timer fires, no health check answers. Every user of the process waits for that one user.</p>`),
      widget('request-block'),
      prose(`<p>Common ways to block the loop, and the fix for each:</p><ul>
<li><b>Sync APIs in request handlers</b> — <code>fs.readFileSync</code>, <code>bcrypt.hashSync</code>, <code>child_process.execSync</code>, <code>zlib.gzipSync</code>. Fix: use the async versions (they use the thread pool).</li>
<li><b>Big CPU jobs</b> — image resizing, PDF generation, huge <code>JSON.parse</code>/<code>stringify</code>, sorting millions of rows. Fix: a <b>worker thread</b> (or a separate service), or chunk the work with <code>setImmediate</code>.</li>
<li><b>Catastrophic regexes</b> on user input (ReDoS). Fix: safe patterns, input limits.</li>
<li><b>Microtask/nextTick loops</b> that keep re-queueing themselves. Fix: use <code>setImmediate</code> to yield to I/O.</li>
</ul>
<p>Measure it with <code>perf_hooks.monitorEventLoopDelay()</code> — if p99 loop delay is over ~50 ms, something is blocking. ${lesson('blocking-loop', 'The blocking lesson')} has a playground where you can watch latency spike and then fix it.</p>`),
      key('“Don’t block the event loop” means: <b>never make the main thread wait or compute for long</b>. Waiting belongs to the kernel; heavy computing belongs to a worker.')));

    // 9
    const recap = [
      ['One thread.', 'All your JavaScript runs on a single main thread, one callback at a time, with no interruptions.'],
      ['Never wait.', 'Slow things (sockets, files, timers) are handed off; your function returns at once and is called back later.'],
      ['The kernel waits.', 'epoll / kqueue / IOCP watch all sockets at once. libuv sleeps in one system call until something is ready.'],
      ['The thread pool.', 'Files, DNS, crypto and zlib run on 4 helper threads because they have no async kernel API.'],
      ['The loop.', 'libuv runs phases in order — timers, pending, poll, check, close — and runs the ready callbacks of each.'],
      ['Poll is home.', 'Requests, socket data and DB replies all arrive in the poll phase; Node sleeps there when idle.'],
      ['Microtasks between.', 'After every callback: all nextTicks, then all promise callbacks. That’s how await resumes.'],
      ['Blocking stops everything.', 'A long synchronous job freezes every request. Use async APIs or worker threads.'],
      ['Exit when empty.', 'No timers, no sockets, no immediates → the process ends. Pending promises don’t keep it alive.'],
    ];
    app.append(sec('recap', 'Recap, the 60-second answer, and a quiz',
      h('div', { class: 'ex-recap' }, recap.map(([t, d]) => h('div', null, h('b', null, t), ' ', d))),
      h('div', { class: 'mini-title', style: { marginTop: '22px' } }, '🎤 If someone asks you “how does the Node event loop work?”'),
      h('div', { class: 'ex-script', html: `“Node runs all my JavaScript on one thread, so it never waits for I/O. When a request comes in, the kernel tells libuv the socket is readable, the event loop runs my handler in its poll phase, and my handler fires off the database query and returns — the <code>await</code> just parks the function. The thread is immediately free for other requests. When the database answers, the kernel wakes the loop again, the driver resolves the promise, and a microtask resumes my handler right where it stopped; it writes the response and returns. The loop itself cycles through timers, poll and check phases, draining nextTicks and promise callbacks after every callback. The one rule is to never block that thread with long synchronous work — files and crypto go to libuv’s thread pool, heavy CPU goes to worker threads.”` }),
      h('div', { class: 'mini-title', style: { marginTop: '22px' } }, '🧠 Check yourself'),
      (() => { const q = h('div', { class: 'card' }); SD.ndQuiz(q, QUIZ); return q; })(),
      prose(`<p style="margin-top:18px">Where next: ${lesson('event-loop', 'the event-loop lesson')} goes phase by phase with exercises; ${lesson('microtasks')} and ${lesson('promises')} cover the queues; ${lesson('inflight-promises')} shows what to do with all those paused handlers; the <a href="#/lab">Lab</a> has every playground on one page.</p>`)));
  };

  const QUIZ = [
    { q: 'Your handler does <code>await db.query(...)</code>. While the database is working, what is the main thread doing?', opts: ['Blocked inside db.query until the rows arrive', 'Spinning in a loop checking the socket', 'Running other callbacks, or asleep in epoll_wait if there are none', 'Running the handler on a thread-pool thread'], a: 2, why: 'await returns to the loop. The kernel watches the DB socket; the loop serves other callbacks or sleeps until the kernel wakes it.' },
    { q: 'Which of these does <b>not</b> use libuv’s thread pool?', opts: ['fs.readFile', 'crypto.pbkdf2', 'An incoming HTTP request on a socket', 'dns.lookup'], a: 2, why: 'Sockets use the kernel’s async I/O (epoll/kqueue/IOCP). Files, pbkdf2 and dns.lookup are blocking calls that libuv runs on the pool.' },
    { q: 'In which phase does the callback for a finished database read run?', opts: ['timers', 'poll', 'check', 'close'], a: 1, why: 'All I/O callbacks (sockets, finished file reads, DB replies) run in the poll phase — where the loop also sleeps when idle.' },
    { q: 'A handler calls <code>bcrypt.hashSync()</code> taking 300 ms. What happens to a request that arrives 2 ms later?', opts: ['It is handled in parallel on another thread', 'It waits in the kernel for ~298 ms before its handler even starts', 'It is rejected with 503', 'It is handled by the thread pool'], a: 1, why: 'The call stack is not empty, so the loop cannot turn. The bytes sit in the kernel’s socket buffer until the sync work finishes.' },
    { q: 'When exactly does the code after an <code>await</code> run?', opts: ['Immediately when the promise resolves, interrupting whatever is running', 'In the next timers phase', 'As a microtask, right after the callback that resolved the promise finishes', 'In the check phase'], a: 2, why: 'Resolving a promise queues a microtask. Node drains microtasks after every callback, so the continuation runs right after the resolving callback — before any other I/O callback.' },
    { q: 'Why can one Node process hold 10,000 open requests cheaply?', opts: ['V8 is very fast', 'Each request is just an object and a kernel socket — no thread is held while it waits', 'Node uses 10,000 lightweight threads', 'The thread pool grows automatically'], a: 1, why: 'Waiting costs no thread. The kernel tracks the sockets; Node keeps a small object per request.' },
  ];
})(window.SD);
