// Node.js lessons — 🔁 Async & the event loop (async), part 1.
(function (SD) {
  'use strict';
  SD.ndAdd([

    // ───────────────────────── blocking-vs-nonblocking ─────────────────────────

    {
      id: 'blocking-vs-nonblocking',
      stage: 'async',
      level: 1,
      e: '🚦',
      title: 'Blocking vs non-blocking I/O',
      one: 'Blocking code makes Node’s single JavaScript thread stand still and wait; non-blocking code hands the waiting to the operating system and moves on. That one idea is why Node can serve thousands of connections at once.',
      why: 'Your JavaScript runs on <b>one thread</b>. One <code>readFileSync</code> inside a request handler, one giant <code>JSON.parse</code>, one slow regex — and <b>every other user</b> waits behind it. Knowing what blocks explains why Node shrugs at 10,000 idle sockets but falls over on one CPU-heavy request, and tells you when to reach for <code>fs/promises</code>, worker threads, or a different tool entirely.',
      analogy: { e: '🍽️', t: 'A restaurant with one waiter. A <b>blocking</b> waiter takes your order, walks into the kitchen and stands there until your food is cooked — every other table waits. A <b>non-blocking</b> waiter passes the order to the kitchen, serves other tables, and comes back when the chef rings the bell. Same single waiter, far more happy customers. The kitchen is the OS and libuv; the bell is the event loop.' },
      sections: [
        {
          h: 'What “blocking” means',
          p: '<p>A call <b>blocks</b> when the thread that made it can do nothing else until the call returns. In Node, all your JavaScript runs on one thread — the <b>main thread</b>. While that thread is stuck, nothing else of yours runs: no other request handlers, no timers, no promise callbacks.</p><p>A <b>non-blocking</b> call starts the work and returns immediately. You get the result later, through a callback, a promise or an event, when the event loop sees the work has finished.</p><p>Most Node APIs come in both flavours. The sync ones end in <code>Sync</code>; the async ones take a callback or return a promise.</p>',
          code: `const fs = require('node:fs');

console.log('1. asking for the file (sync)');
const text = fs.readFileSync(__filename, 'utf8');   // the thread STOPS here until the disk answers
console.log('2. got the file — nothing else could run meanwhile');

console.log('3. asking for the file (async)');
fs.readFile(__filename, 'utf8', (err, data) => {    // starts the read, returns at once
  if (err) throw err;
  console.log('5. got the file later, via the event loop');
});
console.log('4. free to do other work while the disk is busy');`,
          out: `1. asking for the file (sync)
2. got the file — nothing else could run meanwhile
3. asking for the file (async)
4. free to do other work while the disk is busy
5. got the file later, via the event loop`,
          tip: 'Notice line 4 prints <b>before</b> line 5. The async callback can only run after the current code finishes — JavaScript is never interrupted halfway through a function.',
        },
        {
          h: 'Seeing the cost: five requests, two styles',
          p: '<p>Imagine every request needs a 100 ms database query. If the waiting <b>blocks</b> the thread, requests are served one after another. If the waiting is <b>non-blocking</b>, all five wait at the same time and finish together.</p><p>The busy <code>while</code> loop below stands in for any blocking wait (a sync driver, <code>execSync</code>, <code>Atomics.wait</code>…). The <code>await sleep()</code> stands in for a real async query.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

// Pretend each request needs a 100 ms database query.
function handleRequestBlocking(id) {
  const end = Date.now() + 100;
  while (Date.now() < end) {}          // the thread is stuck "waiting"
  return \`response \${id}\`;
}
async function handleRequestAsync(id) {
  await sleep(100);                    // the thread is free while we wait
  return \`response \${id}\`;
}

async function main() {
  let t = Date.now();
  for (let i = 1; i <= 5; i++) handleRequestBlocking(i);
  console.log('blocking, 5 requests:', Math.round((Date.now() - t) / 100) * 100, 'ms');

  t = Date.now();
  await Promise.all([1, 2, 3, 4, 5].map(handleRequestAsync));
  console.log('non-blocking, 5 requests:', Math.round((Date.now() - t) / 100) * 100, 'ms');
}
main();`,
          out: `blocking, 5 requests: 500 ms
non-blocking, 5 requests: 100 ms`,
          tip: 'Total time for blocking work is the <b>sum</b> of the waits. For non-blocking waits it is roughly the <b>longest</b> wait. That difference is the whole value proposition of Node.',
        },
        {
          h: 'How one thread serves thousands of connections',
          p: '<p>The trick: the <b>operating system</b> does the waiting, not your thread. Node’s C library <b>libuv</b> asks the OS to watch thousands of sockets at once using its native notification system — <b>epoll</b> on Linux, <b>kqueue</b> on macOS/BSD, <b>IOCP</b> on Windows — and wakes the event loop only when one of them has data. Work the OS can’t do asynchronously (most file system calls, <code>dns.lookup</code>, <code>crypto.pbkdf2</code>/<code>scrypt</code>, <code>zlib</code>) goes to libuv’s small <b>thread pool</b> (4 threads by default).</p><p>So an idle connection costs a little memory for its socket and objects — not a whole thread. A classic thread-per-request server gives every connection its own OS thread, each with its own stack (often around a megabyte reserved) plus context-switching overhead. That is the “C10K problem” Node was designed around.</p>',
          code: `// server.js — each request "waits" 1 s for a fake database, without blocking
const http = require('node:http');
const { setTimeout: sleep } = require('node:timers/promises');

http.createServer(async (req, res) => {
  await sleep(1000);            // stand-in for a 1 s DB query: thread stays free
  res.end('ok\\n');
}).listen(3000, () => console.log('listening on http://localhost:3000'));

// In another terminal, fire 100 requests at once. They ALL finish in about 1 s:
//   time (for i in $(seq 100); do curl -s localhost:3000 > /dev/null & done; wait)
// Replace the sleep with a 1 s busy loop and the same test takes about 100 s.`,
          tip: 'Rule of thumb: Node is excellent when each request spends most of its time <b>waiting</b> (DB, other APIs, disk) and very little time <b>computing</b>.',
        },
        {
          h: 'I/O-bound vs CPU-bound',
          p: '<p>Every task is limited by something. Knowing which tells you whether Node’s model helps.</p><table class="cmp-table"><thead><tr><th></th><th>I/O-bound</th><th>CPU-bound</th></tr></thead><tbody><tr><td>Time is spent…</td><td>waiting for network, disk, database</td><td>computing on the CPU</td></tr><tr><td>Examples</td><td>REST/GraphQL APIs, proxies, chat servers, reading files, calling Stripe</td><td>password hashing (sync), image resizing, PDF rendering, big <code>JSON.parse</code>, compression, ML inference</td></tr><tr><td>Effect on the loop</td><td>none while waiting — the thread is free</td><td>the thread is busy; <b>everything</b> else waits</td></tr><tr><td>Fix in Node</td><td>use async APIs; you’re done</td><td>worker threads, a child process, the async (thread-pool) variant of the API, or a separate service</td></tr></tbody></table><p>Async syntax does <b>not</b> turn CPU work into non-blocking work. The loop below runs inside the main thread no matter how many <code>async</code> keywords surround it, and the 10 ms timer has to wait for it.</p>',
          code: `const { createHash } = require('node:crypto');

const start = performance.now();
setTimeout(() => {
  console.log(\`timer wanted 10 ms, got \${Math.round(performance.now() - start)} ms\`);
}, 10);

// CPU-bound: 200,000 SHA-256 hashes on the main thread
let h = 'seed';
for (let i = 0; i < 200_000; i++) h = createHash('sha256').update(h).digest('hex');
console.log('hashing done');`,
          tip: 'On a laptop you’ll see something like “timer wanted 10 ms, got 95 ms”. The timer was ready long before — but the thread was busy, so nobody could run it.',
        },
        {
          h: 'Sync, callback and promise APIs in the standard library',
          p: '<p>Node’s core modules usually offer three shapes of the same operation:</p><ul><li><b>Sync</b> — <code>fs.readFileSync</code>, <code>crypto.pbkdf2Sync</code>, <code>zlib.gzipSync</code>, <code>child_process.execSync</code>. Blocks. Returns the value or throws.</li><li><b>Callback</b> — <code>fs.readFile(path, cb)</code>. The original Node style; non-blocking.</li><li><b>Promise</b> — <code>node:fs/promises</code>, <code>node:timers/promises</code>, <code>node:dns/promises</code>, <code>node:stream/promises</code>. Non-blocking, works with <code>await</code>. The modern default.</li></ul><p><b>Sync is fine</b> when nothing else needs the thread: loading config <i>before</i> the server starts listening, CLI tools, build scripts. <b>Sync is a bug</b> inside anything that runs per request or per message.</p>',
          code: `import { readFileSync, readFile as readFileCb } from 'node:fs';
import { readFile } from 'node:fs/promises';

// 1. Sync: OK at startup, before the server accepts traffic
const config = JSON.parse(readFileSync('config.json', 'utf8'));

// 2. Callback: non-blocking, the classic style
readFileCb('templates/email.html', 'utf8', (err, html) => {
  if (err) return console.error('template missing', err.code);
  console.log('template length', html.length);
});

// 3. Promise: non-blocking, the modern default (top-level await works in ESM)
const users = JSON.parse(await readFile('users.json', 'utf8'));`,
          lang: 'mjs',
          tip: 'Run with <code>node --trace-sync-io app.js</code> to get a warning and stack trace every time synchronous I/O happens after the first turn of the event loop. Great for catching a stray <code>readFileSync</code> in a request path. (It isn’t exhaustive: in Node 24, <code>readFileSync(path, "utf8")</code> takes a fast path that isn’t reported.)',
        },
        {
          h: 'Concurrency vs parallelism',
          p: '<p>These are different ideas:</p><ul><li><b>Concurrency</b> — <i>dealing</i> with many tasks at once: they are all “in progress”, and work on them is interleaved. One waiter, many tables.</li><li><b>Parallelism</b> — <i>doing</i> many things at the same instant, on several CPU cores. Several waiters.</li></ul><p>Your JavaScript in Node is <b>concurrent but not parallel</b>: thousands of requests are in flight, but only one callback executes at any moment. Behind the scenes, though, things <i>are</i> parallel: the OS handles network I/O, and libuv’s thread pool runs file and crypto work on other threads. For parallel JavaScript you use <code>worker_threads</code>, <code>child_process</code> or <code>cluster</code>.</p><p>The demo shows both sides: the <b>sync</b> hashes run one after another on the main thread; the <b>async</b> hashes run in parallel on the thread pool.</p>',
          code: `const crypto = require('node:crypto');
const { promisify } = require('node:util');
const pbkdf2 = promisify(crypto.pbkdf2);
const hashArgs = ['hunter2', 'salt', 300_000, 32, 'sha256'];

let t = performance.now();
for (let i = 0; i < 4; i++) crypto.pbkdf2Sync(...hashArgs);   // main thread, one by one
console.log('4 sync hashes :', Math.round(performance.now() - t), 'ms');

t = performance.now();
Promise.all([1, 2, 3, 4].map(() => pbkdf2(...hashArgs)))     // 4 pool threads, side by side
  .then(() => console.log('4 async hashes:', Math.round(performance.now() - t), 'ms'));

// Typical on a 4+ core machine: the async batch takes about as long as ONE sync hash.`,
          tip: 'Concurrency helps when tasks <b>wait</b>. Parallelism helps when tasks <b>compute</b>. <code>Promise.all</code> gives you concurrency, never parallel JavaScript.',
        },
        {
          h: 'Rules of thumb for real servers',
          p: '<ul><li>In request handlers, use only async I/O: <code>fs/promises</code>, async DB drivers, <code>fetch</code>.</li><li>Keep each callback short. A useful budget: a few milliseconds of CPU per request. Anything longer delays every other connection.</li><li>Watch out for hidden CPU: <code>JSON.parse</code>/<code>stringify</code> on multi-megabyte payloads, sorting huge arrays, regexes with catastrophic backtracking (ReDoS), sync compression.</li><li>Move heavy CPU work to a <b>worker thread</b> or a separate service; keep the main thread for coordination.</li><li>Measure, don’t guess: <code>perf_hooks.monitorEventLoopDelay()</code> and <code>performance.eventLoopUtilization()</code> show when the loop is getting blocked.</li></ul>',
          code: `const { monitorEventLoopDelay } = require('node:perf_hooks');

const h = monitorEventLoopDelay({ resolution: 20 });
h.enable();
setInterval(() => {
  // p99 loop delay in ms: how late callbacks are running. Healthy servers stay low.
  console.log('loop delay p99:', (h.percentile(99) / 1e6).toFixed(1), 'ms');
  h.reset();
}, 5000).unref();`,
        },
      ],
      gotchas: [
        'The <code>async</code> keyword does not make code non-blocking. An <code>async</code> function with a long <code>for</code> loop blocks the thread exactly like a normal function.',
        'Wrapping sync work in a promise — <code>new Promise((r) =&gt; r(heavyWork()))</code> — still runs <code>heavyWork()</code> immediately and synchronously. The executor is not deferred.',
        'Non-blocking does not make one operation faster. A single async file read takes about as long as a sync one; what improves is how many operations the server can have in flight at once.',
        'File system calls are async only thanks to libuv’s thread pool (4 threads by default). Hundreds of concurrent big file reads or <code>crypto.pbkdf2</code> calls queue up behind each other — see <code>UV_THREADPOOL_SIZE</code>.',
        'A sync call at startup is fine, but the same line copied into a request handler becomes a latency bug that only shows up under load.',
        '“Single-threaded” refers to your JavaScript. A Node process actually has several threads: the main thread, the libuv pool, V8’s GC and compiler helpers.',
      ],
      tryit: [
        { task: 'Write a script that, inside a <code>setTimeout</code>, calls <code>fs.readFileSync</code>. Run it with <code>--trace-sync-io</code> and read the warning.', hint: 'The flag only reports sync I/O after the first loop turn, so it must be inside a callback.', sol: `// sync-io.js — run: node --trace-sync-io sync-io.js
const fs = require('node:fs');
setTimeout(() => {
  const buf = fs.readFileSync(__filename);  // → "(node:…) WARNING: Detected use of sync API" + stack
  console.log('read', buf.length, 'bytes');
}, 0);
// Note: in Node 24, readFileSync(path, 'utf8') takes a fast path that this flag
// does not report — so pass no encoding for this experiment.` },
        { task: 'Measure how late a 10 ms timer fires when you block the main thread for 200 ms with a busy loop.', sol: `const start = Date.now();
setTimeout(() => console.log('fired after', Date.now() - start, 'ms'), 10);
const end = Date.now() + 200;
while (Date.now() < end) {}   // block ~200 ms → the timer fires at ~200 ms, not 10` },
        { task: 'Convert this handler to non-blocking: <code>app.get("/report", (req, res) =&gt; res.send(fs.readFileSync("report.html", "utf8")))</code>.', sol: `const { readFile } = require('node:fs/promises');

app.get('/report', async (req, res, next) => {
  try {
    res.send(await readFile('report.html', 'utf8'));
  } catch (err) {
    next(err);
  }
});` },
        { task: 'Start the 1-second <code>sleep</code> HTTP server from this lesson and fire 50 concurrent <code>curl</code> requests at it. Then swap the sleep for a 1-second busy loop and repeat.', hint: 'Use <code>time ( … &amp; … ; wait )</code> in your shell.', sol: `# terminal 2
time (for i in $(seq 50); do curl -s localhost:3000 > /dev/null & done; wait)
# async sleep: ~1 s total.   busy loop: ~50 s total.`, lang: 'sh' },
      ],
      quiz: [
        { q: 'What happens to other incoming HTTP requests while a handler runs <code>fs.readFileSync</code> on a slow disk?', opts: ['They are handled by another JavaScript thread', 'They wait — the single JS thread is blocked', 'Node automatically switches the call to async', 'They are rejected with 503'], a: 1, why: 'All JavaScript runs on the main thread. A sync call holds it until it returns, so every other callback — including other requests — waits.' },
        { q: 'Five requests each wait 100 ms on an <b>async</b> DB call. Roughly how long until all five are answered?', opts: ['500 ms', '100 ms', '20 ms', 'It depends on the number of CPU cores'], a: 1, why: 'Non-blocking waits overlap, so the total is about the longest single wait, not the sum.' },
        { q: 'Which of these is CPU-bound?', opts: ['Calling a payments API', 'Reading a row from Postgres', 'Resizing a 20-megapixel image in JavaScript', 'Waiting for a WebSocket message'], a: 2, why: 'Image resizing is pure computation. The others spend nearly all their time waiting on the network.' },
        { q: 'How does Node watch thousands of sockets without thousands of threads?', opts: ['It polls each socket in a JS loop', 'libuv uses the OS’s notification APIs (epoll, kqueue, IOCP)', 'V8 creates a green thread per socket', 'It spawns one child process per connection'], a: 1, why: 'libuv registers sockets with the OS’s event-notification mechanism and is woken only when one is ready.' },
        { q: 'Node runs your JavaScript…', opts: ['in parallel across all cores', 'concurrently, but one callback at a time', 'sequentially — one request must finish before the next starts', 'on the libuv thread pool'], a: 1, why: 'Many operations are in flight at once (concurrency), but only one JavaScript callback executes at any instant on the main thread.' },
        { q: 'When is <code>readFileSync</code> perfectly acceptable?', opts: ['Inside a route handler if the file is small', 'Never', 'At startup, before the server begins accepting requests', 'Inside a promise, because then it becomes async'], a: 2, why: 'At startup nothing else needs the thread yet. Inside handlers it delays every other request; wrapping it in a promise doesn’t change that.' },
      ],
      keywords: ['blocking', 'non-blocking', 'main thread', 'I/O-bound', 'CPU-bound', 'libuv', 'epoll / kqueue / IOCP', 'thread pool', 'concurrency', 'parallelism', '--trace-sync-io', 'C10K'],
      docs: [
        ['Overview of Blocking vs Non-Blocking', 'https://nodejs.org/en/learn/asynchronous-work/overview-of-blocking-vs-non-blocking'],
        ['Don’t Block the Event Loop (or the Worker Pool)', 'https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop'],
        ['libuv design overview', 'https://docs.libuv.org/en/v1.x/design.html'],
        ['perf_hooks.monitorEventLoopDelay', 'https://nodejs.org/api/perf_hooks.html#perf_hooksmonitoreventloopdelayoptions'],
      ],
      related: ['event-loop', 'callbacks', 'blocking-loop', 'libuv-threadpool', 'worker-threads'],
    },

    // ───────────────────────────── callbacks ─────────────────────────────

    {
      id: 'callbacks',
      stage: 'async',
      level: 1,
      e: '📞',
      title: 'Callbacks and the error-first convention',
      one: 'A callback is a function you hand to another function so it can call you back with the result — in Node, as <code>(err, result)</code>. Simple and fast, but it hands control of your program to someone else.',
      why: 'Callbacks are the foundation everything else is built on: every promise, every <code>await</code>, every event listener ends up as a callback the event loop calls. Plenty of core APIs and older libraries still use them. And their problems — pyramids, double calls, never-called callbacks, sometimes-sync-sometimes-async — are exactly the bugs promises were designed to kill. Knowing them makes you better at both.',
      analogy: { e: '☎️', t: 'You call a busy shop and leave your number: “Call me back when my order is ready.” You go about your day. The callback is your phone number. The risk: you’re trusting the shop to call exactly once — not twice, not never, and not while you’re still on the line.' },
      sections: [
        {
          h: 'A callback is just a function you hand over',
          p: '<p>Functions are values in JavaScript, so you can pass one to another function. That passed-in function is a <b>callback</b>.</p><ul><li><b>Sync callbacks</b> run right away, before the outer call returns: <code>array.map</code>, <code>filter</code>, <code>sort</code>.</li><li><b>Async callbacks</b> run later, from the event loop, after the current code has finished: <code>setTimeout</code>, <code>fs.readFile</code>, <code>server.on("request")</code>.</li></ul>',
          code: `console.log([1, 2, 3].map((n) => n * 2));      // sync callback: runs right now, 3 times
setTimeout(() => console.log('async callback: runs later'), 0);
console.log('end of script');`,
          out: `[ 2, 4, 6 ]
end of script
async callback: runs later`,
        },
        {
          h: 'The error-first convention: (err, result)',
          p: '<p>Node’s core APIs agree on one shape for async callbacks:</p><ol><li>The callback is the <b>last</b> argument.</li><li>Its <b>first</b> parameter is an error: <code>null</code> (or <code>undefined</code>) on success, an <code>Error</code> object on failure.</li><li>Results come after the error.</li><li>It is called <b>exactly once</b>.</li></ol><p>Errors are <b>passed</b>, not thrown, because by the time the async work fails, the code that started it has long since returned — there is no <code>try</code> block left to catch anything. So the first line of every callback checks <code>err</code>, and <b>returns</b>.</p>',
          code: `const fs = require('node:fs');

fs.readFile('/no/such/config.json', 'utf8', (err, text) => {
  if (err) {                                  // ALWAYS check err first
    console.log('failed:', err.code, '-', err.message);
    return;                                   // and return, or you fall through
  }
  console.log('config:', JSON.parse(text));
});`,
          out: `failed: ENOENT - ENOENT: no such file or directory, open '/no/such/config.json'`,
          tip: 'Branch on <code>err.code</code> (<code>ENOENT</code>, <code>EACCES</code>, <code>ECONNREFUSED</code>…), not on the message text. Codes are stable; messages can change between versions.',
        },
        {
          h: 'Writing your own error-first function',
          p: '<p>When you write a callback API, follow the same contract so it plays well with <code>util.promisify</code> and everyone’s expectations. Propagate errors up with <code>return cb(err)</code>.</p><p>One subtle trap: <b>never call the callback inside the <code>try</code> block</b> that guards your own work. If the caller’s callback throws, your <code>catch</code> calls it a second time with that error.</p>',
          code: `const fs = require('node:fs');

// loadUser(id, cb) → cb(err, user)
function loadUser(id, cb) {
  if (!Number.isInteger(id)) {
    return process.nextTick(cb, new TypeError('id must be an integer')); // async, even for errors
  }
  fs.readFile(\`users/\${id}.json\`, 'utf8', (err, text) => {
    if (err) return cb(err);                 // propagate
    let user;
    try {
      user = JSON.parse(text);               // only OUR work in the try
    } catch (parseErr) {
      return cb(parseErr);
    }
    cb(null, user);                          // success: err is null — outside the try!
  });
}

loadUser('abc', (err) => console.log(err.message));`,
          out: `id must be an integer`,
        },
        {
          h: 'Callback hell (the pyramid of doom)',
          p: '<p>Each step that depends on the previous one nests one level deeper. After four or five steps you get a sideways pyramid where error handling is repeated at every level, variables leak between levels, and adding a step means re-indenting everything.</p><p>Mitigations exist — named functions, early returns, flow-control libraries like <code>async</code> — but the real fix was a different abstraction: promises, then <code>async</code>/<code>await</code>.</p>',
          code: `// ❌ The pyramid: read config → connect → query → write audit log
fs.readFile('config.json', 'utf8', (err, text) => {
  if (err) return done(err);
  db.connect(JSON.parse(text).dbUrl, (err, conn) => {
    if (err) return done(err);
    conn.query('SELECT * FROM users WHERE id = $1', [42], (err, rows) => {
      if (err) return done(err);
      fs.appendFile('audit.log', \`read user 42\\n\`, (err) => {
        if (err) return done(err);
        done(null, rows[0]);
      });
    });
  });
});

// ✅ The same flow with promises + async/await: flat, one error path
async function getUser() {
  const { dbUrl } = JSON.parse(await fs.promises.readFile('config.json', 'utf8'));
  const conn = await db.connect(dbUrl);
  const { rows } = await conn.query('SELECT * FROM users WHERE id = $1', [42]);
  await fs.promises.appendFile('audit.log', 'read user 42\\n');
  return rows[0];
}`,
        },
        {
          h: 'Inversion of control: trusting someone else to call you',
          p: '<p>The deeper problem isn’t indentation — it’s <b>trust</b>. When you pass a callback, you hand control of the rest of your program to code you don’t own. That code might:</p><ul><li><b>call it twice</b> — two receipts emailed, two DB rows inserted;</li><li><b>never call it</b> — the request hangs forever, holding memory and a socket;</li><li><b>call it synchronously sometimes</b> and asynchronously other times (“Zalgo”, next section);</li><li><b>swallow errors</b> or pass them in the wrong position;</li><li>call it with the wrong <code>this</code> or arguments.</li></ul><p>Each defence (a <code>once</code> guard, a timeout, deferring) is extra code you must remember to write everywhere.</p>',
          code: `// A buggy third-party function that calls back twice
function chargeCard(amount, cb) {
  cb(null, \`charged $\${amount}\`);
  cb(null, \`charged $\${amount}\`);   // bug!
}
let emails = 0;
chargeCard(50, (err, receipt) => {
  emails++;
  console.log(\`sending receipt email #\${emails}: \${receipt}\`);
});

// Defence: a once() wrapper
function once(fn) {
  let called = false;
  return (...args) => { if (called) return; called = true; fn(...args); };
}
chargeCard(50, once((err, receipt) => console.log('guarded:', receipt)));`,
          out: `sending receipt email #1: charged $50
sending receipt email #2: charged $50
guarded: charged $50`,
        },
        {
          h: 'Zalgo: sometimes sync, sometimes async',
          p: '<p>An API that calls back <b>synchronously</b> on some paths (a cache hit, a validation error) and <b>asynchronously</b> on others (a real fetch) is nicknamed “releasing Zalgo”, after Isaac Schlueter’s essay <i>Designing APIs for Asynchrony</i>. Callers can’t reason about what has already happened when their callback runs.</p><p>The rule: <b>a callback API must be always sync or always async</b>. To make a fast path async, defer it with <code>process.nextTick(cb, ...args)</code> (or <code>queueMicrotask</code>).</p>',
          code: `const cache = new Map();

// ❌ Zalgo: sync on a cache hit, async on a miss
function getUserBad(id, cb) {
  if (cache.has(id)) return cb(null, cache.get(id));                   // SYNC
  setTimeout(() => { cache.set(id, { id }); cb(null, { id }); }, 10); // ASYNC
}

// ✅ Always async: defer the cache hit too
function getUserGood(id, cb) {
  if (cache.has(id)) return process.nextTick(cb, null, cache.get(id));
  setTimeout(() => { cache.set(id, { id }); cb(null, { id }); }, 10);
}

function demo(label, getUser, done) {
  let ready = false;
  getUser(1, () => console.log(\`\${label}: callback sees ready =\`, ready));
  ready = true;                       // the caller sets this up AFTER calling
  if (done) setTimeout(done, 20);
}

demo('bad, 1st call (miss)', getUserBad, () => {
  demo('bad, 2nd call (hit) ', getUserBad, () => {
    demo('good, (hit)         ', getUserGood);
  });
});`,
          out: `bad, 1st call (miss): callback sees ready = true
bad, 2nd call (hit) : callback sees ready = false
good, (hit)         : callback sees ready = true`,
          tip: 'Promises fix Zalgo by design: a <code>.then</code> callback is <b>always</b> queued as a microtask, even if the promise was already settled.',
        },
        {
          h: 'util.promisify: the bridge to promises',
          p: '<p><code>util.promisify(fn)</code> turns any error-first, callback-last function into one that returns a promise: <code>cb(err)</code> becomes a rejection, <code>cb(null, value)</code> a fulfilment. Most core modules already ship promise versions (<code>node:fs/promises</code>, <code>node:timers/promises</code>, <code>node:dns/promises</code>), so reach for those first and use <code>promisify</code> for older libraries and your own code.</p><ul><li>Methods that use <code>this</code> must be bound: <code>promisify(client.get.bind(client))</code>.</li><li>A function can ship its own promise version via <code>util.promisify.custom</code>; <code>promisify</code> uses it if present.</li><li>The reverse exists too: <code>util.callbackify(asyncFn)</code>.</li></ul>',
          code: `const { promisify } = require('node:util');
const fs = require('node:fs');

const readFileAsync = promisify(fs.readFile);   // (path, enc, cb) → (path, enc) => Promise
readFileAsync('/no/such/file.txt', 'utf8')
  .then((text) => console.log(text))
  .catch((err) => console.log('promise rejected with', err.code));

// Your own error-first function works too
function lookupPrice(sku, cb) {
  setTimeout(() => (sku === 'A1' ? cb(null, 9.99) : cb(new Error(\`unknown sku \${sku}\`))), 5);
}
const lookupPriceAsync = promisify(lookupPrice);
lookupPriceAsync('A1').then((p) => console.log('price', p));`,
          out: `promise rejected with ENOENT
price 9.99`,
        },
        {
          h: 'Why promises were invented',
          p: '<p>Promises (standardised in ES2015) didn’t replace callbacks by being shorter. They fix each specific trust problem:</p><table class="cmp-table"><thead><tr><th>Callback problem</th><th>Promise fix</th></tr></thead><tbody><tr><td>Called twice</td><td>A promise settles <b>once</b>; later resolve/reject calls are ignored.</td></tr><tr><td>Sync or async? (Zalgo)</td><td><code>.then</code> callbacks are <b>always</b> async (a microtask).</td></tr><tr><td>Errors handled at every level</td><td>Errors <b>propagate</b> down the chain to one <code>.catch</code>.</td></tr><tr><td>Thrown exceptions crash the process</td><td>A throw inside <code>.then</code> becomes a rejection you can catch.</td></tr><tr><td>Pyramid of doom</td><td>Flat chains, and later <code>async</code>/<code>await</code>.</td></tr><tr><td>Hard to combine (“wait for all three”)</td><td><code>Promise.all</code>, <code>allSettled</code>, <code>race</code>, <code>any</code>.</td></tr><tr><td>You give your function away</td><td>You get a <b>value</b> back that you control, store and pass around.</td></tr></tbody></table><p>The key shift: with callbacks you hand <i>your code</i> to someone else. With promises they hand <i>you a value</i>, and you decide what to do with it.</p>',
        },
      ],
      gotchas: [
        'Forgetting <code>return</code> after <code>cb(err)</code>: the function keeps going and calls the callback a second time with <code>undefined</code> data.',
        'A <code>throw</code> inside an async callback cannot be caught by a <code>try/catch</code> around the original call — that code already returned. It becomes an <code>uncaughtException</code> and crashes the process.',
        'Calling <code>cb(null, result)</code> inside your own <code>try</code> block: if the caller’s callback throws, your <code>catch</code> calls <code>cb(err)</code> — the callback runs twice.',
        'Not every callback is error-first: <code>setTimeout</code>, array methods and <code>EventEmitter</code> listeners are not. Errors from emitters arrive as an <code>"error"</code> event instead.',
        '<code>util.promisify</code> on a method loses <code>this</code>. Bind it first: <code>promisify(obj.method.bind(obj))</code>.',
        'A callback that is never called is silent: no error, no log — just a request that hangs. Always pair external callbacks with a timeout.',
      ],
      tryit: [
        { task: 'Write <code>readJson(path, cb)</code> that reads a file and parses it, following the error-first contract (including JSON parse errors).', sol: `const fs = require('node:fs');

function readJson(path, cb) {
  fs.readFile(path, 'utf8', (err, text) => {
    if (err) return cb(err);
    let data;
    try { data = JSON.parse(text); } catch (e) { return cb(e); }
    cb(null, data);
  });
}

readJson('package.json', (err, pkg) => {
  if (err) return console.error('failed:', err.message);
  console.log(pkg.name);
});` },
        { task: 'Fix this Zalgo function so it is always async: <code>function getConfig(cb) { if (cached) return cb(null, cached); fs.readFile("c.json", "utf8", cb); }</code>', sol: `function getConfig(cb) {
  if (cached) return process.nextTick(cb, null, cached); // deferred, like the slow path
  fs.readFile('c.json', 'utf8', (err, text) => {
    if (err) return cb(err);
    cached = text;
    cb(null, cached);
  });
}` },
        { task: 'Promisify your <code>readJson</code> and use it with <code>await</code>.', sol: `const { promisify } = require('node:util');
const readJsonAsync = promisify(readJson);

(async () => {
  try {
    const pkg = await readJsonAsync('package.json');
    console.log(pkg.version);
  } catch (err) {
    console.error(err.code ?? err.message);
  }
})();` },
        { task: 'Write <code>withTimeout(fn, ms)</code> that wraps an error-first function so its callback is called exactly once: with the result, or with a timeout error after <code>ms</code>.', hint: 'Combine a <code>once</code> guard with <code>setTimeout</code> and <code>clearTimeout</code>.', sol: `function withTimeout(fn, ms) {
  return (...args) => {
    const cb = args.pop();
    let done = false;
    const finish = (err, res) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cb(err, res);
    };
    const timer = setTimeout(() => finish(new Error(\`timed out after \${ms} ms\`)), ms);
    fn(...args, finish);
  };
}` },
      ],
      quiz: [
        { q: 'In Node’s error-first convention, what is the first argument on success?', opts: ['The result', '<code>true</code>', '<code>null</code> or <code>undefined</code>', 'An empty Error'], a: 2, why: 'The first parameter is reserved for the error. On success it is null (or undefined) and the result follows.' },
        { q: 'Why do async APIs pass errors to the callback instead of throwing them?', opts: ['Throwing is slower', 'By the time the work fails, the caller’s try/catch has already finished running', 'Errors can’t be thrown in Node', 'To support older browsers'], a: 1, why: 'The original call returned long ago, so there is no enclosing try block on the stack. The only way to deliver the error is as an argument.' },
        { q: 'What is “Zalgo” in API design?', opts: ['Calling a callback twice', 'A callback that is sometimes invoked synchronously and sometimes asynchronously', 'Deeply nested callbacks', 'A callback that throws'], a: 1, why: 'Mixing sync and async invocation makes the caller’s code order unpredictable. APIs should be consistently one or the other.' },
        { q: 'Which promise property fixes the “callback called twice” problem?', opts: ['Promises are faster', 'A promise can settle only once', 'Promises use threads', 'Promises cancel automatically'], a: 1, why: 'After the first resolve or reject, further calls are silently ignored.' },
        { q: '<code>promisify(client.get)</code> rejects with “Cannot read properties of undefined”. Most likely cause?', opts: ['client.get isn’t error-first', 'The method lost its <code>this</code>; use <code>client.get.bind(client)</code>', 'promisify only works on core modules', 'You must call <code>.then</code> twice'], a: 1, why: 'Passing a method as a bare function detaches it from its object, so <code>this</code> is undefined inside it.' },
        { q: 'How should you make a cache-hit path consistent with a slow async path in a callback API?', opts: ['Call the callback directly', 'Use <code>process.nextTick(cb, null, value)</code>', 'Use a <code>while</code> loop to wait', 'Throw the cached value'], a: 1, why: 'Deferring with nextTick (or queueMicrotask) makes the callback always asynchronous.' },
      ],
      keywords: ['callback', 'error-first callback', 'callback hell', 'inversion of control', 'Zalgo', 'util.promisify', 'util.callbackify', 'process.nextTick', 'uncaughtException'],
      docs: [
        ['JavaScript Asynchronous Programming and Callbacks', 'https://nodejs.org/en/learn/asynchronous-work/javascript-asynchronous-programming-and-callbacks'],
        ['Error-first callbacks', 'https://nodejs.org/api/errors.html#error-first-callbacks'],
        ['util.promisify', 'https://nodejs.org/api/util.html#utilpromisifyoriginal'],
        ['MDN: Callback function', 'https://developer.mozilla.org/en-US/docs/Glossary/Callback_function'],
      ],
      related: ['blocking-vs-nonblocking', 'promises', 'async-await', 'errors-js', 'events'],
    },

    // ───────────────────────────── event-loop ─────────────────────────────

    {
      id: 'event-loop',
      stage: 'async',
      level: 2,
      e: '🔁',
      title: 'The event loop, phase by phase',
      one: 'The event loop is a loop in libuv, on your main thread, that waits for things to happen (timers due, data arriving, files read) and runs their callbacks in a fixed order of six phases — draining <code>process.nextTick</code> and promise microtasks after every single callback.',
      why: '<b>New to this?</b> Read <a href="#/eventloop">How the event loop works</a> first — it tells the story of one request travelling through Node, with animations. This lesson then goes phase by phase. Almost every “weird” Node bug — a timer that fires late, a callback that runs before you expected, a server that freezes, a script that won’t exit, flaky tests that depend on <code>setTimeout</code> vs <code>setImmediate</code> — is explained by the event loop. It is also one of the most common Node interview topics. Once you can predict output order on paper, async code stops being magic.',
      analogy: { e: '🎡', t: 'A Ferris wheel operator walking the same circuit over and over: first the “alarm clocks” booth (timers), then the inbox of delivered parcels (I/O), then the “do right after this” booth (setImmediate), then the exit gate (close events). At each booth they serve everyone waiting — and after each individual customer they clear the VIP rope line (nextTick and promises) before calling the next. When no booth has anyone waiting and nobody is expected, the operator goes home.' },
      sections: [
        {
          h: 'The big picture: one thread, a call stack and a loop',
          p: '<p>V8 runs your JavaScript using a <b>call stack</b>: each function call pushes a frame, each return pops one. When your main script finishes, the stack is empty — but the process keeps running if anything is still pending. That’s where the <b>event loop</b> takes over.</p><p>The loop belongs to <b>libuv</b>, Node’s C library. It runs on the <b>same main thread</b> as your JavaScript. In each turn (a “tick” or iteration) it visits phases in a fixed order; each phase has a queue of callbacks to run. A callback always <b>runs to completion</b> — the loop never interrupts it to run something else.</p><p>Here is the whole life of a Node process:</p>',
          code: `node app.js
│
├─ run the main script, top to bottom (synchronous)
├─ drain process.nextTick queue, then promise microtasks
│
└─ while (there is anything left to wait for) {     ← the event loop
     timers            expired setTimeout / setInterval callbacks
     pending callbacks a few system callbacks deferred from last turn
     idle, prepare     internal to libuv / Node
     poll              wait for I/O; run I/O callbacks
     check             setImmediate callbacks
     close callbacks   "close" handlers, e.g. socket.on('close')

     ★ after EVERY single callback in any phase:
       drain process.nextTick queue, then promise microtasks
   }
│
├─ emit process 'beforeExit' (if new work is scheduled, the loop starts again)
└─ emit process 'exit' → the process ends`,
          lang: 'text',
          tip: 'Use the interactive event-loop widget below this lesson: step through each phase and watch callbacks move between the queues.',
        },
        {
          h: 'Who does what: V8, Node, libuv, the OS',
          p: '<p>“The event loop” is often blamed for things that belong to other layers. The pieces:</p><table class="cmp-table"><thead><tr><th>Layer</th><th>Owns</th></tr></thead><tbody><tr><td><b>V8</b> (C++)</td><td>Executes JS: the call stack, the heap, garbage collection, and the <b>promise microtask queue</b>. V8 has no idea what a file or socket is.</td></tr><tr><td><b>Node.js core</b> (JS + C++)</td><td>The APIs (<code>fs</code>, <code>http</code>, timers), the <b>process.nextTick queue</b>, and the glue that drains microtasks after each callback.</td></tr><tr><td><b>libuv</b> (C)</td><td>The <b>event loop</b> and its phases, timers, a cross-platform API over OS I/O, and the <b>thread pool</b> (4 threads by default).</td></tr><tr><td><b>Operating system</b></td><td>Actually performs network I/O and notifies libuv via <b>epoll</b> (Linux), <b>kqueue</b> (macOS/BSD) or <b>IOCP</b> (Windows).</td></tr></tbody></table><p>Two routes for async work:</p>',
          code: `           your JavaScript  (main thread)
                  │ fs.readFile, http.get, setTimeout …
                  ▼
     ┌──────────────── Node.js bindings ────────────────┐
     │                                                   │
     ▼                                                   ▼
 libuv event loop  (main thread)            libuv thread pool (4 threads)
   │  watches sockets, pipes, timers,         runs blocking work:
   │  signals via epoll / kqueue / IOCP       fs.*, dns.lookup, zlib,
   │                                          crypto.pbkdf2 / scrypt / randomBytes
   │                                                   │
   │◄──────────── "done!" notification ────────────────┘
   ▼
 poll phase: your callback is queued and run on the main thread`,
          lang: 'text',
          tip: 'Network I/O (HTTP, TCP, sockets) does <b>not</b> use the thread pool — the OS handles it asynchronously. File system calls and <code>dns.lookup</code> do. That’s why 4 slow disk reads can stall other <code>fs</code> calls while thousands of sockets are fine.',
        },
        {
          h: 'The six phases, one by one',
          p: '<table class="cmp-table"><thead><tr><th>Phase</th><th>What runs there</th><th>You get here via</th></tr></thead><tbody><tr><td><b>1. timers</b></td><td>Callbacks of timers whose delay has <b>passed</b>. The delay is a <i>minimum</i>, not a promise.</td><td><code>setTimeout</code>, <code>setInterval</code></td></tr><tr><td><b>2. pending callbacks</b></td><td>A few I/O callbacks the OS reported but libuv deferred to this turn — e.g. some TCP errors such as <code>ECONNREFUSED</code> on some Unix systems.</td><td>rarely anything you call directly</td></tr><tr><td><b>3. idle, prepare</b></td><td>Internal housekeeping for libuv and Node.</td><td>—</td></tr><tr><td><b>4. poll</b></td><td>Waits for new I/O events, then runs their callbacks: new connections, data on sockets, finished thread-pool work (file reads, DNS, crypto). Nearly every callback that isn’t a timer, immediate or close handler runs here.</td><td><code>fs</code>, <code>net</code>, <code>http</code>, <code>dns</code>, <code>crypto</code>, streams</td></tr><tr><td><b>5. check</b></td><td><code>setImmediate</code> callbacks — “run right after the poll phase”.</td><td><code>setImmediate</code></td></tr><tr><td><b>6. close callbacks</b></td><td>Close handlers of handles that were closed abruptly, e.g. <code>socket.on("close")</code> after <code>socket.destroy()</code>.</td><td><code>.destroy()</code>, <code>.close()</code></td></tr></tbody></table><p>Between <b>each callback</b> in any phase, Node drains the <code>process.nextTick</code> queue and then the promise microtask queue. Those two queues are not phases: they cut in line everywhere.</p><p>Callbacks queued <i>during</i> a phase for that same phase generally wait for the next turn: an immediate scheduled from inside an immediate runs in the next check phase, so the loop can’t get stuck in one phase forever.</p>',
          tip: 'If you read libuv’s <code>uv_run()</code> source, recent versions run timers once before the loop and then at the <i>end</i> of each iteration rather than the start. It’s the same cycle written differently: timers → pending → idle/prepare → poll → check → close → timers…',
        },
        {
          h: 'The poll phase: where Node waits',
          p: '<p>The poll phase is where an idle server spends its life, using ~0% CPU. On entering it, libuv decides how long it may <b>block</b> waiting for I/O:</p><ul><li>If <code>setImmediate</code> callbacks are queued → don’t wait at all; process what’s ready and move on to check.</li><li>Else, if timers are pending → wait, but only until the <b>nearest timer</b> is due.</li><li>Else, if there are active handles (a listening server, an open socket) → wait <b>indefinitely</b> for I/O.</li></ul><p>When events arrive it runs their callbacks one by one (draining microtasks after each) until the queue is empty or a system-dependent limit is hit.</p><p>Because timers are only checked when the loop gets around to them, <b>a busy main thread delays every timer</b>:</p>',
          code: `const start = Date.now();
setTimeout(() => {
  console.log('asked for 10 ms, waited at least 50 ms?', Date.now() - start >= 50);
}, 10);
const end = start + 50;
while (Date.now() < end) {}   // busy main thread: the loop can't even look at timers`,
          out: `asked for 10 ms, waited at least 50 ms? true`,
        },
        {
          h: 'When does the process exit? Ref’d and unref’d handles',
          p: '<p>The loop keeps running while it is <b>alive</b>: there is at least one active, <b>ref’d handle</b> (a pending timer, a listening server, an open socket, a child process, a file watcher) or an in-flight request (a file read on the thread pool). When nothing is left, Node emits <code>beforeExit</code>, then <code>exit</code>, and the process ends.</p><ul><li><code>handle.unref()</code> says “don’t keep the process alive just for me”. Timers, servers, sockets and child processes support it; <code>.ref()</code> undoes it and <code>timer.hasRef()</code> checks.</li><li>A <b>pending promise is not a handle</b>. A promise nobody will ever resolve does not keep Node alive — the process simply exits.</li><li><code>process.exit()</code> ends immediately: no <code>beforeExit</code>, pending callbacks are dropped.</li></ul>',
          code: `const heartbeat = setInterval(() => console.log('heartbeat'), 1000);
heartbeat.unref();                 // "don't keep the process alive just for me"

const job = setTimeout(() => console.log('job done after 50 ms'), 50); // ref'd: keeps the loop alive

process.on('beforeExit', () => console.log('beforeExit: loop is empty'));
process.on('exit', (code) => console.log('exit with code', code));`,
          out: `job done after 50 ms
beforeExit: loop is empty
exit with code 0`,
          tip: 'Script exits early, before your async work finishes? Something you’re waiting on isn’t backed by a ref’d handle. Server won’t exit in tests? Something is still ref’d — an open DB pool, a <code>setInterval</code>, a keep-alive socket. <code>process.getActiveResourcesInfo()</code> lists what’s keeping the loop alive.',
        },
        {
          h: 'setTimeout vs setImmediate: the famous race',
          p: '<p><b>From the main module the order is not deterministic.</b> <code>setTimeout(fn, 0)</code> is really a 1 ms timer. When the loop first reaches the timers phase, has 1 ms passed since the timer was created? That depends on how fast the process started and what else the machine is doing. If yes → <code>timeout</code> first. If not → the loop moves on to the check phase → <code>immediate</code> first. Run this a few times and you may see both:</p><pre>// main module: order varies from run to run\nsetTimeout(() =&gt; console.log("timeout"), 0);\nsetImmediate(() =&gt; console.log("immediate"));</pre><p>To prove the cause, burn 5 ms at the end of the script (<code>const end = Date.now() + 5; while (Date.now() &lt; end) {}</code>). The timer is then already overdue when the loop reaches the timers phase, and <code>timeout</code> wins every time.</p><p><b>Inside an I/O callback the order is fixed</b>, on every OS and every run: <code>setImmediate</code> first. I/O callbacks run in the poll phase, the very next phase is check, and the timer has to wait for the next turn’s timers phase.</p>',
          code: `const fs = require('node:fs');

fs.readFile(__filename, () => {
  // we are in the POLL phase now; next stop is CHECK, then (next turn) TIMERS
  setTimeout(() => console.log('timeout'), 0);
  setImmediate(() => console.log('immediate'));
});`,
          out: `immediate
timeout`,
          tip: 'Never write tests or code that depend on the main-module order. If you need “right after this I/O, before timers”, use <code>setImmediate</code>; if you need a delay, use <code>setTimeout</code> with a real delay.',
        },
        {
          h: 'Microtasks run after every single callback',
          p: '<p>Since <b>Node 11</b>, the <code>process.nextTick</code> queue and the promise microtask queue are drained after <b>each</b> timer and immediate callback — not once per phase. (Before Node 11, all timers in a phase ran first, then the microtasks; this changed to match browsers.) Inside a callback, <code>nextTick</code> callbacks run before promise callbacks.</p>',
          code: `setImmediate(() => {
  console.log('immediate 1');
  process.nextTick(() => console.log('  nextTick from immediate 1'));
  Promise.resolve().then(() => console.log('  promise from immediate 1'));
});
setImmediate(() => console.log('immediate 2'));`,
          out: `immediate 1
  nextTick from immediate 1
  promise from immediate 1
immediate 2`,
          tip: 'Both immediates were already queued for the same check phase, yet the microtasks queued by the first one squeeze in before the second runs. The next lesson (microtasks) goes deep on these two queues.',
        },
        {
          h: 'Predict the output: a full walk-through',
          p: '<p>Cover the output, predict it line by line, then check. Each label says which queue or phase the line runs in. (This is CommonJS; ES modules change step 3 — see the next lesson.)</p>',
          code: `const fs = require('node:fs');

console.log('1  sync    script start');

setTimeout(() => {
  console.log('6  timers  timeout');
  process.nextTick(() => console.log('7  micro   nextTick queued by the timeout'));
  setImmediate(() => {
    console.log('8  check   immediate X');
    Promise.resolve().then(() => console.log('9  micro   promise queued by X'));
    fs.readFile(__filename, () => {
      console.log('11 poll    readFile callback');
      setTimeout(() => console.log('14 timers  timeout queued by I/O'), 0);
      setImmediate(() => console.log('13 check   immediate queued by I/O'));
      process.nextTick(() => console.log('12 micro   nextTick queued by I/O'));
    });
  });
  setImmediate(() => console.log('10 check   immediate Y'));
}, 0);

Promise.resolve()
  .then(() => console.log('4  micro   promise 1'))
  .then(() => console.log('5  micro   promise 2 (chained)'));

process.nextTick(() => console.log('3  micro   nextTick'));

console.log('2  sync    script end');`,
          out: `1  sync    script start
2  sync    script end
3  micro   nextTick
4  micro   promise 1
5  micro   promise 2 (chained)
6  timers  timeout
7  micro   nextTick queued by the timeout
8  check   immediate X
9  micro   promise queued by X
10 check   immediate Y
11 poll    readFile callback
12 micro   nextTick queued by I/O
13 check   immediate queued by I/O
14 timers  timeout queued by I/O`,
          tip: '<ol><li><b>1, 2</b> — the main script runs top to bottom. It only <i>schedules</i> the timer, the promise chain and the tick.</li><li><b>3</b> — the stack is empty: Node drains the nextTick queue first…</li><li><b>4, 5</b> — …then V8 drains the promise queue. Promise 2 was queued <i>while</i> draining (when promise 1 fulfilled) and still runs now: the queue is drained until empty.</li><li><b>6</b> — the loop starts; timers phase: the 0 ms timer is due. It queues a tick and two immediates.</li><li><b>7</b> — microtasks after <i>that one callback</i>: the tick.</li><li><b>8</b> — poll has nothing to wait for (immediates are queued), so on to check: X runs, queues a promise and starts a file read on the thread pool.</li><li><b>9</b> — the promise runs right after X, before Y.</li><li><b>10</b> — Y, same check phase.</li><li><b>11</b> — later turn, poll phase: the file read finished.</li><li><b>12</b> — the tick runs right after the I/O callback.</li><li><b>13</b> — after poll comes check: the immediate.</li><li><b>14</b> — the timer waits for the next turn’s timers phase.</li></ol>',
        },
        {
          h: 'Misconceptions to unlearn',
          p: '<ul><li><b>“The event loop is a separate thread.”</b> No. It runs on the main thread, the same one as your JavaScript. While your code runs, the loop isn’t looping; while the loop waits in poll, none of your code is running.</li><li><b>“The event loop is part of V8 / JavaScript.”</b> No. V8 provides the microtask queue only. The loop with its phases is libuv’s. Deno and Bun use different loop implementations; browsers implement the HTML spec’s loop.</li><li><b>“Everything async runs on the thread pool.”</b> No. Network I/O is handled by the OS; only fs, <code>dns.lookup</code>, some crypto and zlib use the pool.</li><li><b>“setTimeout(fn, 100) runs after 100 ms.”</b> It runs <i>no earlier than</i> 100 ms, whenever the loop next reaches timers and the thread is free.</li><li><b>“setImmediate means immediately, nextTick means next turn.”</b> Backwards! <code>process.nextTick</code> runs before the loop continues at all; <code>setImmediate</code> waits for the check phase. The Node docs admit the names should be swapped.</li><li><b>“The browser loop works the same.”</b> Similar idea, different details: no libuv phases, no <code>setImmediate</code> or <code>process.nextTick</code>, rendering steps (<code>requestAnimationFrame</code>, paint) between tasks, and several task sources. The shared rule: microtasks drain after every task.</li></ul>',
        },
      ],
      widget: 'event-loop',
      gotchas: [
        '<code>setTimeout(fn, 0)</code> vs <code>setImmediate(fn)</code> from the main module has no guaranteed order. Tests that depend on it are flaky. Inside an I/O callback, setImmediate always runs first.',
        'Timer delays are minimums. A busy main thread, a long GC pause, or a long synchronous callback makes every timer late.',
        'Even two consecutive <code>setTimeout(fn, 0)</code> calls are not guaranteed to fire in the same loop turn — each records its own start time, and if a millisecond boundary passes between them the second may wait a turn. Their relative order is still preserved.',
        'A pending promise does not keep the process alive. If your script exits early with work “in progress”, the thing you’re awaiting isn’t backed by a timer, socket or other ref’d handle.',
        'A forgotten <code>setInterval</code>, an open DB pool or a keep-alive HTTP agent keeps the process alive. Call <code>.unref()</code> on background timers, or close resources on shutdown.',
        'Since Node 11, microtasks run after every timer/immediate callback. Old blog posts that show all timers running before any promise callback describe Node 10 and earlier.',
        'In the poll phase, a long run of I/O callbacks can delay timers — the loop only gets back to timers after poll finishes its batch.',
      ],
      tryit: [
        { task: 'Run the <code>setTimeout</code> vs <code>setImmediate</code> main-module race 20 times in a shell loop and count the results. Then add a 5 ms busy-wait at the end of the script and count again.', sol: `# race.js:
#   setTimeout(() => console.log('timeout'), 0);
#   setImmediate(() => console.log('immediate'));
for i in $(seq 20); do node race.js | head -1; done | sort | uniq -c
# after adding: const end = Date.now() + 5; while (Date.now() < end) {}
# → 20 timeout`, lang: 'sh' },
        { task: 'Predict, then run: inside a <code>setImmediate</code> callback, schedule a <code>setTimeout(…, 0)</code>, another <code>setImmediate</code>, a <code>process.nextTick</code> and a <code>Promise.resolve().then</code>. Which two are guaranteed to come first?', hint: 'The tick and the promise run right after the current callback. The new immediate and the timer both go to the next turn — and their relative order is not guaranteed.', sol: `setImmediate(() => {
  setTimeout(() => console.log('timeout'), 0);
  setImmediate(() => console.log('immediate'));
  process.nextTick(() => console.log('nextTick'));     // 1st
  Promise.resolve().then(() => console.log('promise')); // 2nd
});
// nextTick, promise, then timeout/immediate in either order` },
        { task: 'Write a script that never exits because of a <code>setInterval</code>, then fix it in one line so it exits after its other work is done.', sol: `const t = setInterval(() => console.log('metrics flush'), 1000);
t.unref();                            // the fix: don't hold the loop open
setTimeout(() => console.log('real work done'), 2500);
// prints "metrics flush" twice, "real work done", then exits` },
        { task: 'Print which resources are keeping the event loop alive.', sol: `const http = require('node:http');
const server = http.createServer().listen(0);
setTimeout(() => {}, 10_000);
console.log(process.getActiveResourcesInfo()); // e.g. [ 'TCPServerWrap', 'Timeout' ]
server.close();` },
      ],
      quiz: [
        { q: 'In which phase do <code>setImmediate</code> callbacks run?', opts: ['timers', 'poll', 'check', 'close callbacks'], a: 2, why: 'The check phase exists specifically to run setImmediate callbacks, right after poll.' },
        { q: 'Inside an <code>fs.readFile</code> callback you call <code>setTimeout(a, 0)</code> and <code>setImmediate(b)</code>. What prints first?', opts: ['a, always', 'b, always', 'It varies between runs', 'Both at the same time'], a: 1, why: 'The callback runs in the poll phase; check comes next, timers only in the next turn.' },
        { q: 'From the <b>main module</b>, <code>setTimeout(a, 0)</code> and <code>setImmediate(b)</code>…', opts: ['a always first', 'b always first', 'have no guaranteed order', 'throw a warning'], a: 2, why: 'It depends on whether 1 ms has elapsed when the loop first checks timers, which depends on process performance.' },
        { q: 'Two timers fire in the same timers phase. The first queues a <code>process.nextTick</code>. When does the tick run (Node 11+)?', opts: ['After both timers', 'Right after the first timer callback, before the second', 'In the check phase', 'In the next loop iteration'], a: 1, why: 'Since Node 11, the nextTick and microtask queues are drained after every individual timer callback.' },
        { q: 'Which of these keeps a Node process from exiting?', opts: ['A promise that is never resolved', 'A listening HTTP server', 'An unref’d interval', 'A pending <code>process.nextTick</code> that has already run'], a: 1, why: 'A listening server is an active ref’d handle. Promises are not handles; unref’d timers don’t count.' },
        { q: 'Where does the event loop live?', opts: ['In V8', 'In a separate background thread', 'In libuv, running on the main thread', 'In the operating system kernel'], a: 2, why: 'libuv implements the loop, and it runs on the same thread as your JavaScript.' },
        { q: 'The loop is in the poll phase. No immediates are queued, nothing is ready, and the next timer is due in 30 ms. What happens?', opts: ['It spins at 100% CPU', 'It blocks for up to about 30 ms waiting for I/O', 'It exits', 'It jumps straight to the timers phase'], a: 1, why: 'Poll computes a timeout from the nearest timer and blocks in the OS until I/O arrives or that time is up.' },
      ],
      keywords: ['event loop', 'call stack', 'run to completion', 'libuv', 'timers phase', 'poll phase', 'check phase', 'close callbacks', 'setImmediate', 'ref / unref', 'beforeExit', 'thread pool'],
      docs: [
        ['The Node.js Event Loop', 'https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick'],
        ['libuv: Design overview (the I/O loop)', 'https://docs.libuv.org/en/v1.x/design.html'],
        ['Timers API', 'https://nodejs.org/api/timers.html'],
        ['process events: beforeExit and exit', 'https://nodejs.org/api/process.html#event-beforeexit'],
        ['MDN: The event loop (JavaScript execution model)', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Event_loop'],
      ],
      related: ['microtasks', 'blocking-vs-nonblocking', 'timers', 'libuv-threadpool', 'blocking-loop'],
    },

    // ───────────────────────────── microtasks ─────────────────────────────

    {
      id: 'microtasks',
      stage: 'async',
      level: 3,
      e: '⚡',
      title: 'Microtasks vs macrotasks: nextTick, promises, setImmediate',
      one: 'Between any two event-loop callbacks, Node empties two “cut-the-line” queues: first <code>process.nextTick</code>, then promise microtasks (<code>.then</code>, <code>await</code>, <code>queueMicrotask</code>). Knowing these rules — and the ES-module exception — lets you predict any ordering.',
      why: 'Ordering bugs are the hardest async bugs: an event emitted before anyone listens, a state update that lands one tick too late, a test that passes in CommonJS and fails in ESM, a server that stops answering because a recursive microtask never yields. Every one of them comes down to which queue a callback went into. These rules are also a staple of senior Node interviews.',
      analogy: { e: '🏥', t: 'An emergency room. Regular patients (timers, I/O, immediates) are seen in order, one per visit. But after each patient, the doctor first handles everyone in the “resuscitation” bay (nextTick), then everyone in the “urgent” bay (promises) — including new arrivals that show up while they’re working. Only when both bays are empty is the next regular patient called. Keep sending people to resuscitation and the waiting room never moves.' },
      sections: [
        {
          h: 'Two kinds of queues',
          p: '<p><b>Macrotasks</b> (the HTML spec just calls them <i>tasks</i>; Node docs don’t use the word much) are the callbacks the event loop’s phases run: timers, I/O callbacks, <code>setImmediate</code>, close handlers. The loop runs one, then checks the microtask queues.</p><p><b>Microtasks</b> are jobs that run as soon as the current callback finishes, before the loop moves on. Node has two such queues:</p><table class="cmp-table"><thead><tr><th>Queue</th><th>Owner</th><th>Fed by</th><th>Drained</th></tr></thead><tbody><tr><td><b>nextTick queue</b></td><td>Node.js</td><td><code>process.nextTick(fn, ...args)</code></td><td>first</td></tr><tr><td><b>microtask queue</b></td><td>V8</td><td><code>.then/.catch/.finally</code> callbacks, code after <code>await</code>, <code>queueMicrotask(fn)</code></td><td>second</td></tr><tr><td>check queue (macrotask)</td><td>libuv</td><td><code>setImmediate(fn)</code></td><td>check phase</td></tr><tr><td>timer queue (macrotask)</td><td>libuv</td><td><code>setTimeout</code>, <code>setInterval</code></td><td>timers phase</td></tr></tbody></table>',
          code: `console.log('sync 1');
setTimeout(() => console.log('timeout (10 ms)'), 10); // 0 ms would race setImmediate here
setImmediate(() => console.log('immediate'));
Promise.resolve().then(() => console.log('promise'));
process.nextTick(() => console.log('nextTick'));
queueMicrotask(() => console.log('queueMicrotask'));
console.log('sync 2');`,
          out: `sync 1
sync 2
nextTick
promise
queueMicrotask
immediate
timeout (10 ms)`,
          tip: 'This output is from a CommonJS file. With a 0 ms timer instead of 10 ms, the last two lines could swap between runs, because <code>setTimeout(0)</code> vs <code>setImmediate</code> from the main module is a race (see the event-loop lesson). The first five lines are always in this order.',
        },
        {
          h: 'The ordering rules',
          p: '<p>After the main script, and after <b>every single</b> macrotask callback:</p><ol><li>The current callback runs to completion. Nothing interrupts it.</li><li>Node drains the <b>nextTick queue</b> completely — including ticks that are queued <i>while</i> draining.</li><li>Node asks V8 to drain the <b>microtask queue</b> completely — again including microtasks queued while draining.</li><li>If step 3 queued new nextTicks, go back to step 2. Repeat until both are empty.</li><li>Only then does the loop run the next macrotask (in the same phase, or the next phase).</li></ol><p>So the full ordering from any point in your code is: <b>synchronous code → all nextTicks → all promise jobs → the next macrotask</b>. The order <i>within</i> a queue is first-in, first-out.</p>',
          code: `// await is just a promise job: the code after it is queued as a microtask
async function checkout() {
  console.log('2 checkout() starts synchronously');
  await null;                                   // pause: the rest becomes a microtask
  console.log('5 after await (a microtask)');
}
console.log('1 script start');
checkout();
Promise.resolve().then(() => console.log('6 then 1'));
process.nextTick(() => console.log('4 nextTick'));
console.log('3 script end');`,
          out: `1 script start
2 checkout() starts synchronously
3 script end
4 nextTick
5 after await (a microtask)
6 then 1`,
          tip: 'An <code>async</code> function runs synchronously up to its first <code>await</code>. Everything after that is a microtask, queued in order with other promise jobs.',
        },
        {
          h: 'Queues that feed themselves',
          p: '<p>What happens when a microtask queues more microtasks? Follow the rules exactly:</p>',
          code: `process.nextTick(() => {
  console.log('tick 1');
  process.nextTick(() => console.log('tick 3 (queued by tick 1)'));
  Promise.resolve().then(() => console.log('promise 2 (queued by tick 1)'));
});
Promise.resolve().then(() => {
  console.log('promise 1');
  process.nextTick(() => console.log('tick 4 (queued by promise 1)'));
  Promise.resolve().then(() => console.log('promise 3 (queued by promise 1)'));
});
process.nextTick(() => console.log('tick 2'));`,
          out: `tick 1
tick 2
tick 3 (queued by tick 1)
promise 1
promise 2 (queued by tick 1)
promise 3 (queued by promise 1)
tick 4 (queued by promise 1)`,
          tip: '<ul><li>Ticks 1, 2, 3 all run first: the nextTick queue is drained until empty, including tick 3 added mid-drain.</li><li>Promise 1 was queued by the main script, before promise 2 — so it runs first.</li><li>Promise 3 is added while V8 is draining, so V8 runs it in the same pass.</li><li>Tick 4 was queued from <i>inside</i> a promise job. V8 doesn’t hand control back to Node until its whole queue is empty, so tick 4 runs <b>last</b>.</li></ul>',
        },
        {
          h: 'Starvation: when microtasks never let go',
          p: '<p>Because both queues drain “until empty”, a callback that keeps queueing itself <b>starves the event loop</b>: no timers, no I/O, no new requests until it stops. A recursive <code>process.nextTick</code> or <code>queueMicrotask</code>, or an <code>async</code> loop that never awaits real I/O (e.g. only cached values), all do this.</p>',
          code: `let ticks = 0;
setTimeout(() => console.log('timer finally fired after', ticks, 'ticks'), 0);
function spin() {
  ticks++;
  if (ticks < 1_000_000) process.nextTick(spin); // re-queues itself
}
spin();`,
          out: `timer finally fired after 1000000 ticks`,
          tip: '<p>Swap <code>process.nextTick(spin)</code> for <code>setImmediate(spin)</code> and the timer fires after a few hundred iterations instead: an immediate queued during the check phase waits for the <b>next</b> loop turn, so timers and I/O get a chance in between.</p><p>To yield inside long <code>async</code> work: <code>import { setImmediate as yieldToLoop } from "node:timers/promises"</code> and <code>await yieldToLoop()</code> every N items.</p>',
        },
        {
          h: 'Which one should you use?',
          p: '<table class="cmp-table"><thead><tr><th>Tool</th><th>Runs</th><th>Use it for</th></tr></thead><tbody><tr><td><code>process.nextTick(fn)</code></td><td>after the current operation, before promises and before the loop continues</td><td>Node-specific; emit events after a constructor returns; make a callback API consistently async; let the caller finish setting up before you act</td></tr><tr><td><code>queueMicrotask(fn)</code></td><td>with promise jobs</td><td>the portable (browser + Node) way to defer a little work; Node’s docs recommend it over <code>nextTick</code> for most userland code</td></tr><tr><td><code>setImmediate(fn)</code></td><td>check phase, after I/O</td><td>deferring work so I/O can run first; chunking CPU work into slices; breaking long recursion</td></tr><tr><td><code>setTimeout(fn, ms)</code></td><td>timers phase, after at least <code>ms</code></td><td>when you actually want a delay (retries, debouncing, timeouts)</td></tr></tbody></table><p>The classic <code>nextTick</code> use: an object that emits an event from its constructor. If it emits synchronously, nobody has had a chance to attach a listener yet.</p>',
          code: `const { EventEmitter } = require('node:events');

class Job extends EventEmitter {
  constructor(name) {
    super();
    this.name = name;
    // BAD: this.emit('ready') here would fire before anyone could listen.
    process.nextTick(() => this.emit('ready', this.name));
  }
}
const job = new Job('resize-images');
job.on('ready', (name) => console.log('ready:', name)); // attached in time
console.log('constructor returned');`,
          out: `constructor returned
ready: resize-images`,
        },
        {
          h: 'ES modules: the top-level order flips',
          p: '<p>Run the exact same code as a <code>.cjs</code> file and as a <code>.mjs</code> file and you get <b>different output</b> at the top level:</p><table class="cmp-table"><thead><tr><th>CommonJS (<code>.cjs</code>)</th><th>ES module (<code>.mjs</code>)</th></tr></thead><tbody><tr><td><code>nextTick</code> → <code>promise</code> → <code>queueMicrotask</code></td><td><code>promise</code> → <code>queueMicrotask</code> → <code>nextTick</code></td></tr></tbody></table><p><b>Why.</b> In CommonJS, Node calls your main file like a plain function. When it returns, the stack is empty and Node runs its normal sequence: nextTick queue, then V8’s microtask queue.</p><p>Node’s ES module loader, however, is promise-based: it evaluates your module from <b>inside a promise job</b> — while V8 is already in the middle of draining the microtask queue. Every <code>.then</code> or <code>queueMicrotask</code> you schedule at the top level joins that same queue, and V8 keeps draining until it is empty. Only then does control come back to Node, which finally drains the nextTick queue.</p><p>Inside later callbacks (timers, I/O, immediates) nothing has changed: nextTick still goes first, in both module systems.</p>',
          code: `// order.mjs — run with: node order.mjs
import { nextTick } from 'node:process';

console.log('top-level start');
nextTick(() => console.log('nextTick'));
Promise.resolve().then(() => console.log('promise'));
queueMicrotask(() => console.log('queueMicrotask'));

setTimeout(() => {
  console.log('--- inside a timer callback ---');
  nextTick(() => console.log('nextTick'));
  Promise.resolve().then(() => console.log('promise'));
}, 0);
console.log('top-level end');`,
          lang: 'mjs',
          out: `top-level start
top-level end
promise
queueMicrotask
nextTick
--- inside a timer callback ---
nextTick
promise`,
          tip: 'Same file renamed to <code>.cjs</code> (with <code>require</code>) prints <code>nextTick, promise, queueMicrotask</code> at the top. The “nextTick first” rule really means: <i>nextTicks run when Node gets control back</i>. Code running inside a promise job never gives it back until the microtask queue is empty.',
        },
        {
          h: 'The same effect without ES modules',
          p: '<p>The ESM behaviour isn’t special magic — it happens anywhere your code is already running inside a promise job. In CommonJS that means inside a <code>.then</code> callback or after an <code>await</code>. A <code>nextTick</code> scheduled there waits for the whole promise queue:</p>',
          code: `async function handler() {
  await null;   // everything below now runs inside a promise job
  process.nextTick(() => console.log('nextTick'));
  Promise.resolve().then(() => console.log('promise'));
}
handler();`,
          out: `promise
nextTick`,
          tip: 'Practical advice: don’t write code whose correctness depends on nextTick-vs-promise order. If two steps must happen in sequence, chain them explicitly (<code>await</code> one, then do the other).',
        },
      ],
      widget: 'loop-order',
      gotchas: [
        '<code>process.nextTick</code> is not part of the event loop’s phases — it runs after the current operation, whatever phase that is. Its name is misleading: it fires <i>before</i> the next loop iteration, not on it.',
        'In an ES module, top-level promise callbacks run <b>before</b> top-level <code>nextTick</code> callbacks. Code ported from CommonJS to ESM can silently change order.',
        'Recursive <code>process.nextTick</code> or <code>queueMicrotask</code> starves I/O and timers completely. Use <code>setImmediate</code> to yield to the loop.',
        'An <code>async</code> function that loops over cached data and never hits real I/O never yields — every <code>await</code> on an already-resolved value is just another microtask.',
        'An exception thrown inside a <code>queueMicrotask</code> or <code>nextTick</code> callback is an <b>uncaught exception</b> (process crash), not a promise rejection.',
        '<code>setImmediate</code> is Node-only (and Bun/Deno compat); browsers don’t have it. <code>queueMicrotask</code> is the portable deferral primitive.',
      ],
      tryit: [
        { task: 'Save the “two kinds of queues” example as both <code>order.cjs</code> and <code>order.mjs</code>, run each, and explain the difference in one sentence.', sol: `# node order.cjs → sync 1, sync 2, nextTick, promise, queueMicrotask, …
# node order.mjs → sync 1, sync 2, promise, queueMicrotask, nextTick, …
# ESM top-level code runs inside a promise job, so V8 drains the promise
# queue before Node gets control back to drain nextTicks.`, lang: 'sh' },
        { task: 'Predict, then verify: <code>Promise.resolve().then(() =&gt; { process.nextTick(() =&gt; console.log("A")); queueMicrotask(() =&gt; console.log("B")); }); process.nextTick(() =&gt; console.log("C"));</code> (CommonJS)', sol: `// C  ← nextTick queued by the main script runs first
// B  ← queued from inside a promise job: same pass of the microtask queue
// A  ← nextTick queued from a promise job waits until V8's queue is empty` },
        { task: 'Write a function that sums 10 million numbers in chunks of 100k, yielding to the event loop between chunks so a 50 ms <code>setInterval</code> heartbeat keeps printing.', hint: '<code>await setImmediate()</code> from <code>node:timers/promises</code>.', sol: `const { setImmediate: yieldToLoop } = require('node:timers/promises');

async function sumChunked(n, chunk = 100_000) {
  let total = 0;
  for (let i = 0; i < n; i++) {
    total += i;
    if (i % chunk === 0) await yieldToLoop();   // let timers and I/O run
  }
  return total;
}
const hb = setInterval(() => console.log('heartbeat'), 50);
sumChunked(10_000_000).then((t) => { console.log('sum', t); clearInterval(hb); });` },
        { task: 'Build a tiny <code>Connection</code> EventEmitter whose constructor emits <code>"connect"</code>. Show that a synchronous emit is missed and a <code>process.nextTick</code> emit is caught.', sol: `const { EventEmitter } = require('node:events');
class SyncConn extends EventEmitter { constructor() { super(); this.emit('connect'); } }
class TickConn extends EventEmitter { constructor() { super(); process.nextTick(() => this.emit('connect')); } }

new SyncConn().on('connect', () => console.log('sync: never printed'));
new TickConn().on('connect', () => console.log('tick: connected'));` },
      ],
      quiz: [
        { q: 'In a CommonJS file, top-level code queues a <code>setTimeout(0)</code>, a <code>Promise.then</code> and a <code>process.nextTick</code>. Order?', opts: ['timeout, promise, nextTick', 'nextTick, promise, timeout', 'promise, nextTick, timeout', 'promise, timeout, nextTick'], a: 1, why: 'After the script: nextTick queue, then promise microtasks, then the loop’s timers phase.' },
        { q: 'A <code>process.nextTick</code> is scheduled from <i>inside</i> a <code>.then</code> callback, and more promise callbacks are already queued. When does the tick run?', opts: ['Immediately after the current .then callback', 'After all queued promise callbacks have run', 'In the next timers phase', 'In the check phase'], a: 1, why: 'V8 drains its whole microtask queue before returning control to Node, which then drains the nextTick queue.' },
        { q: 'In an <code>.mjs</code> file, top-level code calls <code>process.nextTick(a)</code> then <code>Promise.resolve().then(b)</code>. Output?', opts: ['a, b', 'b, a', 'Random', 'Only b runs'], a: 1, why: 'ES module evaluation happens inside a promise job, so the promise queue drains before Node processes nextTicks.' },
        { q: 'What does a recursive <code>process.nextTick(loop)</code> do to a pending 10 ms timer?', opts: ['Nothing; timers have priority', 'The timer fires after one tick', 'The timer can’t fire until the recursion stops', 'Node throws RangeError'], a: 2, why: 'The nextTick queue is drained until empty before the loop continues, so the loop never reaches the timers phase.' },
        { q: 'Best way to let incoming I/O be handled between chunks of a long CPU job?', opts: ['process.nextTick', 'queueMicrotask', 'setImmediate', 'Promise.resolve().then'], a: 2, why: 'setImmediate waits for the check phase, so the poll phase (I/O) gets a turn between chunks. Microtasks would never yield.' },
        { q: 'Which queue does <code>queueMicrotask(fn)</code> use?', opts: ['The nextTick queue', 'V8’s microtask queue, same as promise callbacks', 'The check queue', 'The timers queue'], a: 1, why: 'queueMicrotask is the standard API for V8’s microtask queue, the same one .then callbacks and await continuations use.' },
        { q: 'Why emit an event via <code>process.nextTick</code> in a constructor?', opts: ['It is faster', 'So the caller can attach listeners after <code>new</code> returns', 'To run it on another thread', 'To avoid memory leaks'], a: 1, why: 'A synchronous emit fires before the constructor returns, so no listener exists yet. Deferring lets the caller subscribe first.' },
      ],
      keywords: ['microtask', 'macrotask (task)', 'process.nextTick', 'queueMicrotask', 'nextTick queue', 'microtask queue', 'setImmediate', 'starvation', 'promise job', 'ESM evaluation order'],
      docs: [
        ['Understanding process.nextTick()', 'https://nodejs.org/en/learn/asynchronous-work/understanding-processnexttick'],
        ['Understanding setImmediate()', 'https://nodejs.org/en/learn/asynchronous-work/understanding-setimmediate'],
        ['process.nextTick (incl. vs queueMicrotask)', 'https://nodejs.org/api/process.html#processnexttickcallback-args'],
        ['queueMicrotask()', 'https://nodejs.org/api/globals.html#queuemicrotaskcallback'],
        ['MDN: Using microtasks in JavaScript', 'https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide'],
      ],
      related: ['event-loop', 'promises', 'async-await', 'events', 'timers'],
    },

    // ───────────────────────────── promises ─────────────────────────────

    {
      id: 'promises',
      stage: 'async',
      level: 2,
      e: '🤝',
      title: 'Promises from scratch',
      one: 'A promise is an object that stands in for a value you don’t have yet. It starts <b>pending</b>, settles exactly once as <b>fulfilled</b> or <b>rejected</b>, and lets you chain what happens next with <code>.then</code>, <code>.catch</code> and <code>.finally</code>.',
      why: 'Every modern Node API — <code>fs/promises</code>, <code>fetch</code>, database drivers, <code>async</code>/<code>await</code> — is built on promises. <code>await</code> is just nicer syntax for <code>.then</code>, so when something surprising happens (a value is <code>undefined</code>, an error vanishes, a step runs too early, the process crashes on an unhandled rejection) you need the underlying rules to understand why.',
      analogy: { e: '🧾', t: 'An order ticket at a burger counter. You get the ticket immediately — that’s the promise. Right now it’s pending. Later it’s either exchanged for a burger (fulfilled) or the cashier tells you they’re out (rejected). It can’t be both, and once it’s decided it never changes. You can tell a friend “when the ticket is ready, bring the burger to the table” — that’s <code>.then</code>.' },
      sections: [
        {
          h: 'A placeholder for a future value',
          p: '<p>An async function can’t return its result directly — the result doesn’t exist yet. Instead it returns a <b>promise</b>: an object you can hold, pass around and attach reactions to <i>now</i>, which will deliver the value <i>later</i>.</p><p>You consume a promise with <code>.then(onFulfilled)</code> and <code>.catch(onRejected)</code>, or with <code>await</code> inside an <code>async</code> function. You create one with <code>new Promise((resolve, reject) =&gt; …)</code>, or more often get one from an API.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

function getExchangeRate(currency) {
  // pretend this is a 20 ms network call
  return sleep(20).then(() => ({ USD: 1, EUR: 0.92 })[currency]);
}

const ratePromise = getExchangeRate('EUR');      // returns instantly
console.log('got a promise:', ratePromise);       // the value isn't here yet
ratePromise.then((rate) => console.log('rate arrived:', rate));`,
          out: `got a promise: Promise { <pending> }
rate arrived: 0.92`,
        },
        {
          h: 'Three states — and the words people mix up',
          p: '<ul><li><b>pending</b> — not decided yet.</li><li><b>fulfilled</b> — succeeded, with a <b>value</b>.</li><li><b>rejected</b> — failed, with a <b>reason</b> (should be an <code>Error</code>).</li></ul><p><b>Settled</b> means “fulfilled or rejected” — no longer pending. Once settled, a promise never changes again.</p><p><b>Resolved</b> is different, and often misused. It means the promise’s fate is <b>locked in</b>: either it is settled, or it has been resolved <i>with another promise</i> and will now follow that one. So a promise can be <b>resolved but still pending</b>. Calling <code>resolve(x)</code> does not always mean “fulfilled with x”: if <code>x</code> is a promise that later rejects, your promise rejects too.</p>',
          code: `const pending = new Promise(() => {});                          // never settles
const followsPending = new Promise((resolve) => resolve(pending)); // resolved... but pending!
const rejected = Promise.reject('card declined');
rejected.catch(() => {});                                       // handled, so no crash

console.log(pending);
console.log(followsPending);
console.log(Promise.resolve(42));
console.log(rejected);`,
          out: `Promise { <pending> }
Promise { <pending> }
Promise { 42 }
Promise { <rejected> 'card declined' }`,
          tip: 'Use the promise-states widget below to resolve, reject and chain promises and watch the states change.',
        },
        {
          h: 'The executor runs synchronously; callbacks never do',
          p: '<p>The function you pass to <code>new Promise</code> — the <b>executor</b> — runs <b>immediately</b>, synchronously, during the constructor call. It receives <code>resolve</code> and <code>reject</code>. If the executor throws, the promise is rejected with that error.</p><p><code>.then</code> callbacks, on the other hand, are <b>always</b> called asynchronously, as microtasks — even if the promise is already settled when you call <code>.then</code>. That guarantee (no “Zalgo”) means code after <code>.then(...)</code> always runs before the callback.</p>',
          code: `console.log('1 before');
const p = new Promise((resolve) => {
  console.log('2 executor runs immediately, synchronously');
  resolve('data');
  console.log('3 still in the executor after resolve()');
});
p.then((v) => console.log('5 then callback got', v));
console.log('4 after .then() — the callback has NOT run yet');`,
          out: `1 before
2 executor runs immediately, synchronously
3 still in the executor after resolve()
4 after .then() — the callback has NOT run yet
5 then callback got data`,
          tip: '<code>resolve()</code> doesn’t stop the executor — line 3 still runs. Write <code>return resolve(x)</code> if you want to leave early.',
        },
        {
          h: 'then, catch and finally each return a NEW promise',
          p: '<p><code>p.then(f)</code> never modifies <code>p</code>. It returns a brand-new promise whose fate depends on what <code>f</code> does:</p><table class="cmp-table"><thead><tr><th>Inside the callback you…</th><th>The new promise…</th></tr></thead><tbody><tr><td>return a value <code>v</code></td><td>fulfils with <code>v</code></td></tr><tr><td>return a promise (or thenable)</td><td>waits for it and adopts its outcome</td></tr><tr><td>throw an error</td><td>rejects with that error</td></tr><tr><td>return nothing</td><td>fulfils with <code>undefined</code></td></tr><tr><td>(no handler for this outcome)</td><td>passes the original value/reason through</td></tr></tbody></table><p><code>.catch(f)</code> is <code>.then(undefined, f)</code>. <code>.finally(f)</code> runs on both outcomes, receives no argument, and passes the original result through unchanged — unless <code>f</code> throws or returns a rejected promise.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

function getUser(id) { return sleep(10).then(() => ({ id, name: 'Ada' })); }
function getOrders(user) { return sleep(10).then(() => [{ id: 7, total: 30 }, { id: 9, total: 12 }]); }

getUser(1)
  .then((user) => {
    console.log('user:', user.name);
    return getOrders(user);            // return a PROMISE → the chain waits for it
  })
  .then((orders) => orders.reduce((sum, o) => sum + o.total, 0)) // return a VALUE
  .then((total) => console.log('total spent:', total))
  .catch((err) => console.error('failed:', err.message))
  .finally(() => console.log('done (runs either way)'));`,
          out: `user: Ada
total spent: 42
done (runs either way)`,
        },
        {
          h: 'Errors flow down the chain until something catches them',
          p: '<p>A rejection skips every <code>.then</code> success handler until it reaches a <code>.catch</code> (or a <code>.then</code> with a second argument). A <code>.catch</code> that returns normally <b>recovers</b>: the chain continues as fulfilled.</p><p><code>.then(ok, fail)</code> is not the same as <code>.then(ok).catch(fail)</code>: in the first form, <code>fail</code> does <b>not</b> see errors thrown inside <code>ok</code>.</p><p>If a rejection reaches the end of a chain with no handler, Node emits <code>unhandledRejection</code>. Since Node 15 the default (<code>--unhandled-rejections=throw</code>) turns it into an uncaught exception: the process <b>crashes</b> with exit code 1.</p>',
          code: `Promise.resolve('order-42')
  .then((id) => { throw new Error(\`payment failed for \${id}\`); })
  .then(() => console.log('never runs: skipped, the chain is rejected'))
  .then(() => console.log('never runs either'))
  .catch((err) => { console.log('caught:', err.message); return 'fallback'; })
  .then((v) => console.log('recovered with:', v));`,
          out: `caught: payment failed for order-42
recovered with: fallback`,
        },
        {
          h: 'Thenables and adoption',
          p: '<p>A <b>thenable</b> is any object with a <code>then(onFulfilled, onRejected)</code> method. Promises treat thenables like promises: when you resolve with one (or return one from a <code>.then</code> callback), the promise calls its <code>then</code> — itself in a microtask — and <b>adopts</b> the result. This is how promises from different libraries (Bluebird, old jQuery deferreds, ORM query builders) interoperate.</p>',
          code: `// A "thenable" is any object with a then(resolve, reject) method.
const legacyResult = {
  then(onFulfilled) {
    console.log('then() called by the promise machinery');
    onFulfilled('value from a thenable');
  },
};
Promise.resolve(legacyResult).then((v) => console.log(v));
console.log('sync code finished');`,
          out: `sync code finished
then() called by the promise machinery
value from a thenable`,
          tip: '<p>Adoption costs extra microtask hops. Returning a promise from <code>.then</code> settles the outer promise two ticks later than returning a plain value:</p><pre>a = p.then(() =&gt; value)              → a’s handlers run 1 microtask round later\nb = p.then(() =&gt; Promise.resolve(v)) → b’s handlers run 3 rounds later</pre><p>Never write code that depends on this, but it explains surprising orderings in puzzles.</p>',
        },
        {
          h: 'Build a tiny promise to see the machinery',
          p: '<p>A promise is surprisingly small: a state, a value, a list of waiting handlers, and two rules — “settle once” and “always call handlers in a microtask”. This toy skips spec details (strict thenable rules, unhandled-rejection tracking), but chaining, adoption and error propagation all work:</p>',
          code: `class MyPromise {
  #state = 'pending';
  #value;
  #handlers = [];

  constructor(executor) {
    const settle = (state, value) => {
      if (this.#state !== 'pending') return;               // settle only once
      if (state === 'fulfilled' && typeof value?.then === 'function') {
        return value.then((v) => settle('fulfilled', v), (e) => settle('rejected', e)); // adopt
      }
      this.#state = state;
      this.#value = value;
      this.#handlers.forEach((h) => this.#run(h));
    };
    try {
      executor((v) => settle('fulfilled', v), (e) => settle('rejected', e));
    } catch (err) {
      settle('rejected', err);                             // executor threw → reject
    }
  }

  #run({ onFulfilled, onRejected, resolve, reject }) {
    queueMicrotask(() => {                                 // ALWAYS async
      const cb = this.#state === 'fulfilled' ? onFulfilled : onRejected;
      if (typeof cb !== 'function') {                      // no handler: pass it on
        return this.#state === 'fulfilled' ? resolve(this.#value) : reject(this.#value);
      }
      try { resolve(cb(this.#value)); } catch (err) { reject(err); }
    });
  }

  then(onFulfilled, onRejected) {
    return new MyPromise((resolve, reject) => {            // a NEW promise every time
      const h = { onFulfilled, onRejected, resolve, reject };
      this.#state === 'pending' ? this.#handlers.push(h) : this.#run(h);
    });
  }

  catch(onRejected) { return this.then(undefined, onRejected); }
}

new MyPromise((resolve) => setTimeout(() => resolve(20), 10))
  .then((x) => x * 2)
  .then((x) => { throw new Error(\`too big: \${x}\`); })
  .then(() => console.log('skipped'))
  .catch((err) => console.log('caught', err.message));

new MyPromise((resolve) => resolve('sync value')).then(console.log);
console.log('end of script');`,
          out: `end of script
sync value
caught too big: 40`,
        },
        {
          h: 'Promise.resolve, Promise.reject and Promise.withResolvers',
          p: '<ul><li><code>Promise.resolve(x)</code> — wraps a value in a fulfilled promise. Given a thenable, it adopts it. Given a <b>native promise</b>, it returns <b>that same object</b> (<code>Promise.resolve(p) === p</code>). Handy to normalise “value or promise” inputs.</li><li><code>Promise.reject(reason)</code> — always a new rejected promise; it does not unwrap anything.</li><li><code>Promise.withResolvers()</code> (Node 22+) — returns <code>{ promise, resolve, reject }</code>. Useful when the code that creates the promise isn’t the code that settles it: event listeners, queues, test helpers.</li></ul>',
          code: `// Node 22+: create a promise and get its resolve/reject without the executor dance
const { EventEmitter } = require('node:events');
const { promise, resolve, reject } = Promise.withResolvers();

const socket = new EventEmitter();
socket.once('message', resolve);
socket.once('error', reject);

promise.then((msg) => console.log('first message:', msg));
setTimeout(() => socket.emit('message', 'hello'), 10);`,
          out: `first message: hello`,
          tip: 'For “wait for one event”, Node also has <code>events.once(emitter, "message")</code>, which returns a promise and rejects on <code>"error"</code> automatically.',
        },
        {
          h: 'Anti-patterns that bite',
          p: '<ul><li><b>The explicit-construction anti-pattern</b>: wrapping something that already returns a promise in <code>new Promise</code>. Errors get lost (a <code>throw</code> inside a <code>.then</code> in the executor isn’t forwarded) and it’s pure noise. Only use <code>new Promise</code> to wrap a callback or event API.</li><li><b>Forgetting to return</b>: a promise created in a <code>.then</code> but not returned “floats”. The chain doesn’t wait for it and its errors aren’t caught.</li><li><b>Nesting <code>.then</code></b> inside <code>.then</code>: rebuilds the callback pyramid. Return and chain instead.</li><li><b>An <code>async</code> executor</b> (<code>new Promise(async (resolve) =&gt; …)</code>): a throw inside rejects a <i>different</i>, invisible promise, so your promise stays pending forever.</li><li><b>Swallowing errors</b>: <code>.catch(() =&gt; {})</code> with no logging hides real failures.</li></ul>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');
const saveOrder = (order) => sleep(20).then(() => console.log('order saved'));

// ❌ forgot "return": the chain doesn't wait for saveOrder
Promise.resolve({ id: 42 })
  .then((order) => { saveOrder(order); })
  .then(() => console.log('sending confirmation email'));   // runs too early!

// ❌ explicit construction for no reason
function loadBad(id) {
  return new Promise((resolve, reject) => {
    db.findUser(id).then(resolve).catch(reject);   // just: return db.findUser(id)
  });
}

// ✅ return the promise and stay flat
// .then((order) => saveOrder(order)).then(() => sendEmail())`,
          out: `sending confirmation email
order saved`,
        },
      ],
      widget: 'promise-states',
      gotchas: [
        '“Resolved” is not the same as “fulfilled”. A promise resolved with a pending promise is still pending, and can end up rejected.',
        'The executor runs synchronously. <code>new Promise(r =&gt; r(heavyWork()))</code> does the heavy work right now, on the main thread.',
        '<code>p.then(f)</code> returns a new promise; it doesn’t change <code>p</code>. Calling <code>p.then(...)</code> twice attaches two independent branches, not a chain.',
        'A missing <code>return</code> inside <code>.then</code> silently breaks the chain: the next step gets <code>undefined</code> and runs before the inner work finishes.',
        'An unhandled rejection crashes the process (Node 15+). Every chain needs a <code>.catch</code> at the end, or an <code>await</code> inside a <code>try</code>.',
        'Attaching <code>.catch</code> too late counts as unhandled: if a promise rejects and no handler is attached by the time the microtask queue drains, Node reports it.',
        '<code>.finally</code> receives no arguments, and its return value is ignored (unless it throws or rejects). Don’t try to transform the result there.',
      ],
      tryit: [
        { task: 'Wrap <code>setTimeout</code> in a promise-returning <code>delay(ms, value)</code> by hand, then use <code>node:timers/promises</code> to do the same in one line.', sol: `function delay(ms, value) {
  return new Promise((resolve) => setTimeout(resolve, ms, value));
}
delay(50, 'hi').then(console.log);

const { setTimeout: sleep } = require('node:timers/promises');
sleep(50, 'hi again').then(console.log);` },
        { task: 'Predict the output, then run: <code>Promise.reject(new Error("x")).then(() =&gt; 1, () =&gt; 2).then(v =&gt; console.log(v))</code>', sol: `// 2 — the second argument to then() handles the rejection and
// returns 2, so the next promise fulfils with 2.` },
        { task: 'Fix this broken chain so “email sent” prints only after the order is saved, and any save error is logged.<br><code>placeOrder().then(o =&gt; { saveOrder(o) }).then(() =&gt; console.log("email sent"))</code>', sol: `placeOrder()
  .then((o) => saveOrder(o))          // return the promise
  .then(() => console.log('email sent'))
  .catch((err) => console.error('order failed:', err));` },
        { task: 'Add a <code>finally(fn)</code> method to the <code>MyPromise</code> class from this lesson.', hint: '<code>finally</code> calls <code>fn</code> on both outcomes and passes the original value or reason through.', sol: `finally(fn) {
  return this.then(
    (value) => { fn(); return value; },
    (reason) => { fn(); throw reason; },
  );
}` },
        { task: 'Use <code>Promise.withResolvers()</code> to build <code>nextLine(rl)</code> that resolves with the next line from a <code>readline</code> interface.', sol: `const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });

function nextLine(rl) {
  const { promise, resolve } = Promise.withResolvers();
  rl.once('line', resolve);
  return promise;
}
nextLine(rl).then((line) => { console.log('you typed:', line); rl.close(); });` },
      ],
      quiz: [
        { q: 'What does this print? <code>new Promise(r =&gt; { console.log("A"); r(); }); console.log("B");</code>', opts: ['B, A', 'A, B', 'Only B', 'Only A'], a: 1, why: 'The executor runs synchronously during the constructor, so A prints before B.' },
        { q: '<code>const p = new Promise(r =&gt; r(neverSettles))</code>. What state is <code>p</code> in?', opts: ['fulfilled with a promise', 'rejected', 'pending (resolved, but not settled)', 'settled'], a: 2, why: 'p is locked in to follow neverSettles, so it is “resolved” — but it stays pending as long as neverSettles does.' },
        { q: 'What does <code>p.then(f)</code> return?', opts: ['p itself', 'The return value of f', 'A new promise', 'undefined'], a: 2, why: 'then always returns a new promise whose outcome depends on what f returns or throws.' },
        { q: 'In <code>p.then(ok, fail)</code>, <code>ok</code> throws. Who handles it?', opts: ['fail', 'Nobody in this call — it rejects the returned promise, for a later .catch', 'The executor', 'Node retries ok'], a: 1, why: 'fail only handles rejection of p. Errors from ok reject the new promise returned by then.' },
        { q: 'An executor calls <code>resolve(1)</code>, then <code>resolve(2)</code>, then <code>reject(err)</code>. Result?', opts: ['Fulfilled with 2', 'Rejected with err', 'Fulfilled with 1', 'Throws an error'], a: 2, why: 'A promise settles once. Later resolve/reject calls are silently ignored.' },
        { q: 'Which is the explicit-construction anti-pattern?', opts: ['Using async/await', '<code>return new Promise((res, rej) =&gt; fetchUser().then(res, rej))</code>', 'Using Promise.all', 'Wrapping <code>fs.readFile</code> in a promise'], a: 1, why: 'fetchUser already returns a promise; just return it. Wrapping callback APIs (like fs.readFile) is the legitimate use of new Promise.' },
        { q: 'For a native promise <code>p</code>, <code>Promise.resolve(p) === p</code> is…', opts: ['true', 'false', 'a TypeError', 'true only if p is fulfilled'], a: 0, why: 'Promise.resolve returns its argument unchanged when it is already a native promise of the same constructor.' },
      ],
      keywords: ['promise', 'pending', 'fulfilled', 'rejected', 'settled', 'resolved', 'executor', 'then / catch / finally', 'chaining', 'thenable', 'unhandled rejection', 'Promise.withResolvers'],
      docs: [
        ['MDN: Promise', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise'],
        ['MDN: Using promises', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises'],
        ['MDN: Promise.withResolvers()', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/withResolvers'],
        ['Node CLI: --unhandled-rejections', 'https://nodejs.org/api/cli.html#--unhandled-rejectionsmode'],
        ['V8: Faster async functions and promises', 'https://v8.dev/blog/fast-async'],
      ],
      related: ['callbacks', 'microtasks', 'promise-combinators', 'async-await', 'async-errors'],
    },

    // ───────────────────────── promise-combinators ─────────────────────────

    {
      id: 'promise-combinators',
      stage: 'async',
      level: 2,
      e: '🧩',
      title: 'Promise.all, allSettled, race and any',
      one: 'Four static methods turn many promises into one: <code>all</code> (everything must succeed), <code>allSettled</code> (tell me every outcome), <code>race</code> (first to settle wins) and <code>any</code> (first success wins).',
      why: 'Real endpoints rarely make one call. A product page needs the product, its price, stock and reviews; a health check pings five services. Awaiting them one by one makes users wait for the <b>sum</b> of the latencies; combining them makes users wait for the <b>slowest</b>. And picking the wrong combinator is a classic bug: one optional service fails and the whole page 500s, or a “timeout” leaves the slow request running in the background.',
      analogy: { e: '🏃', t: 'Sending four runners on errands. <b>all</b>: “come back when everyone’s done — but if anyone fails, tell me straight away.” <b>allSettled</b>: “come back when everyone’s done and tell me how each went.” <b>race</b>: “tell me about whoever gets back first, good news or bad.” <b>any</b>: “tell me as soon as someone succeeds.” In every case, the runners you stopped waiting for keep running.' },
      sections: [
        {
          h: 'Start everything first, then wait once',
          p: '<p>A promise represents work that has <b>already started</b>. The combinators don’t start anything — they just wait. So the speed-up comes from creating all the promises before awaiting any of them.</p><p>Sequential <code>await</code>s are right when each step needs the previous result. When calls are independent, run them concurrently.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');
const getUser    = () => sleep(100, { name: 'Ada' });
const getOrders  = () => sleep(100, [{ id: 7 }]);
const getPrices  = () => sleep(100, { A1: 9.99 });
const ms = (t) => Math.round((performance.now() - t) / 100) * 100;

async function main() {
  let t = performance.now();
  const user = await getUser();       // wait…
  const orders = await getOrders();   // …then wait again…
  const prices = await getPrices();   // …and again
  console.log('sequential:', ms(t), 'ms');

  t = performance.now();
  const [u, o, p] = await Promise.all([getUser(), getOrders(), getPrices()]); // all start now
  console.log('concurrent:', ms(t), 'ms', u.name, o.length, p.A1);
}
main();`,
          out: `sequential: 300 ms
concurrent: 100 ms Ada 1 9.99`,
        },
        {
          h: 'Promise.all: all or nothing',
          p: '<ul><li>Takes an iterable of promises (plain values are allowed and treated as fulfilled).</li><li><b>Fulfils</b> when all fulfil, with an array of values in <b>input order</b> — not finishing order.</li><li><b>Rejects</b> as soon as <b>any</b> input rejects, with that first reason (“fail-fast”). The other results are thrown away.</li></ul><p>Use it when you need every result and one failure means the whole operation failed.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

// Fake services: resolve or reject after \`ms\` milliseconds
const service = (name, ms, fail = false) =>
  sleep(ms).then(() => {
    console.log(\`  \${name} finished (\${ms}ms)\`);
    if (fail) throw new Error(\`\${name} is down\`);
    return \`\${name} data\`;
  });

async function main() {
  console.log('Promise.all — all succeed:');
  const results = await Promise.all([
    service('users', 30), service('orders', 10), service('prices', 20),
  ]);
  console.log('  results:', results);       // order of INPUT, not of finishing

  console.log('Promise.all — one fails:');
  try {
    await Promise.all([
      service('users', 30), service('orders', 10, true), service('prices', 20),
    ]);
  } catch (err) {
    console.log('  rejected early with:', err.message);
  }
  await sleep(50);                           // watch the others keep running
}
main();`,
          out: `Promise.all — all succeed:
  orders finished (10ms)
  prices finished (20ms)
  users finished (30ms)
  results: [ 'users data', 'orders data', 'prices data' ]
Promise.all — one fails:
  orders finished (10ms)
  rejected early with: orders is down
  prices finished (20ms)
  users finished (30ms)`,
        },
        {
          h: '“In-flight”: a rejection doesn’t stop the others',
          p: '<p>Look at the end of that output: after <code>Promise.all</code> rejected, <code>prices</code> and <code>users</code> <b>still finished</b>. Promises are not cancellable. <code>Promise.all</code> rejecting only means <i>you stopped waiting</i>; the work is still <b>in flight</b>: HTTP requests complete, DB writes commit, emails get sent.</p><ul><li>Later rejections from the other inputs are silently handled by <code>Promise.all</code> — they won’t crash the process, but you never see them either.</li><li>If the remaining work should stop, you must cancel it yourself, typically with an <b><code>AbortController</code></b> whose signal every task receives.</li></ul>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

async function sendEmail(to, ms, signal) {
  await sleep(ms, undefined, { signal });       // rejects with AbortError if aborted
  if (to.endsWith('.invalid')) throw new Error(\`bad address \${to}\`);
  console.log('  sent to', to);
}

async function main() {
  const ac = new AbortController();
  const jobs = [
    sendEmail('ada@example.com', 10, ac.signal),
    sendEmail('bob@nowhere.invalid', 20, ac.signal),
    sendEmail('cy@example.com', 50, ac.signal),
  ];
  try {
    await Promise.all(jobs);
  } catch (err) {
    console.log('  failed:', err.message, '→ aborting the rest');
    ac.abort();
  }
  const outcome = await Promise.allSettled(jobs);
  console.log(outcome.map((r) => r.status === 'fulfilled' ? 'ok' : r.reason.name));
}
main();`,
          out: `  sent to ada@example.com
  failed: bad address bob@nowhere.invalid → aborting the rest
[ 'ok', 'Error', 'AbortError' ]`,
          tip: '<code>fetch</code>, <code>timers/promises</code>, <code>fs/promises</code> reads, <code>child_process</code> and many DB drivers accept a <code>signal</code>. Without one, “cancel” is impossible — the inflight-promises lesson goes deeper.',
        },
        {
          h: 'Promise.allSettled: every outcome, never rejects',
          p: '<p>Waits for <b>all</b> inputs to settle and fulfils with an array of result objects, in input order:</p><ul><li><code>{ status: "fulfilled", value }</code></li><li><code>{ status: "rejected", reason }</code></li></ul><p>It never rejects. Use it when failures are expected and independent: a dashboard where each widget can fail on its own, sending a batch of notifications, health-checking several services, cleaning up several resources.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');
const service = (name, ms, fail = false) =>
  sleep(ms).then(() => { if (fail) throw new Error(\`\${name} is down\`); return \`\${name} data\`; });

async function renderHomePage() {
  const [user, recs, prices] = await Promise.allSettled([
    service('users', 30), service('recommendations', 10, true), service('prices', 20),
  ]);
  for (const r of [user, recs, prices]) {
    if (r.status === 'fulfilled') console.log('ok  ', r.value);
    else console.log('fail', r.reason.message, '→ hide that widget');
  }
}
renderHomePage();`,
          out: `ok   users data
fail recommendations is down → hide that widget
ok   prices data`,
        },
        {
          h: 'Promise.race: first to settle wins (timeouts)',
          p: '<p>Settles the same way as whichever input settles <b>first</b> — fulfilled <i>or</i> rejected. The classic use is a timeout: race the real work against a timer that rejects.</p><p>Remember: the loser keeps running. The slow call below is still in flight after the timeout — the script stays alive until it finishes. Clean up your timer, and for real cancellation pass an <code>AbortSignal</code> to the work itself. For <code>fetch</code>, <code>AbortSignal.timeout(ms)</code> does both in one line.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

function withTimeout(promise, ms) {
  const ac = new AbortController();
  const timeout = sleep(ms, undefined, { signal: ac.signal }).then(() => {
    throw new Error(\`timed out after \${ms}ms\`);
  });
  timeout.catch(() => {});        // the abort below rejects it; silence that
  return Promise.race([promise, timeout]).finally(() => ac.abort()); // clear the timer
}

async function main() {
  console.log(await withTimeout(sleep(10, 'fast reply'), 50));
  try {
    await withTimeout(sleep(200, 'slow reply'), 50);
  } catch (err) {
    console.log(err.message);
  }
}
main();

// For HTTP, prefer real cancellation:
//   const res = await fetch(url, { signal: AbortSignal.timeout(2000) });`,
          out: `fast reply
timed out after 50ms`,
        },
        {
          h: 'Promise.any: first success wins',
          p: '<p>Fulfils with the first input that <b>fulfils</b>, ignoring rejections along the way. Only if <b>every</b> input rejects does it reject — with an <b><code>AggregateError</code></b> whose <code>.errors</code> array holds all the reasons, in input order.</p><p>Use it for redundancy: the fastest healthy mirror, replica or CDN; the first cache layer that has the key.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');
const mirror = (name, ms, fail) =>
  sleep(ms).then(() => { if (fail) throw new Error(\`\${name} unreachable\`); return name; });

async function main() {
  const fastest = await Promise.any([
    mirror('eu-mirror', 30), mirror('us-mirror', 10, true), mirror('asia-mirror', 20),
  ]);
  console.log('downloaded from', fastest);   // us failed first, asia was next

  try {
    await Promise.any([mirror('eu-mirror', 10, true), mirror('us-mirror', 20, true)]);
  } catch (err) {
    console.log(err.constructor.name, '-', err.message);
    console.log(err.errors.map((e) => e.message));
  }
}
main();`,
          out: `downloaded from asia-mirror
AggregateError - All promises were rejected
[ 'eu-mirror unreachable', 'us-mirror unreachable' ]`,
        },
        {
          h: 'Side by side, and what happens with an empty array',
          p: '<table class="cmp-table"><thead><tr><th>Method</th><th>Fulfils when</th><th>Rejects when</th><th>Result</th><th>Empty input</th></tr></thead><tbody><tr><td><code>all</code></td><td>all fulfil</td><td>the first rejection</td><td>array of values</td><td>fulfils <code>[]</code> at once</td></tr><tr><td><code>allSettled</code></td><td>all settle</td><td>never</td><td>array of <code>{status, value|reason}</code></td><td>fulfils <code>[]</code> at once</td></tr><tr><td><code>race</code></td><td>first to settle fulfils</td><td>first to settle rejects</td><td>that one value/reason</td><td><b>pending forever</b></td></tr><tr><td><code>any</code></td><td>first fulfilment</td><td>all reject</td><td>one value, or <code>AggregateError</code></td><td>rejects with <code>AggregateError</code></td></tr></tbody></table><p>The empty case matters when the array comes from data: <code>Promise.race(urls.map(fetch))</code> with no URLs hangs your request forever.</p>',
          code: `Promise.all([]).then((v) => console.log('all([])        →', v));
Promise.allSettled([]).then((v) => console.log('allSettled([]) →', v));
Promise.any([]).catch((e) => console.log('any([])        →', e.constructor.name, e.errors));
const r = Promise.race([]);
setTimeout(() => console.log('race([])       →', r), 10);`,
          out: `all([])        → []
allSettled([]) → []
any([])        → AggregateError []
race([])       → Promise { <pending> }`,
        },
        {
          h: 'Error-handling patterns',
          p: '<ul><li><b>Optional pieces with <code>all</code></b>: attach a fallback to each optional promise, so one failure becomes a default value instead of failing everything.</li><li><b>Partition with <code>allSettled</code></b>: split results into successes and failures, process the good ones, log or retry the bad ones.</li><li><b>Fail-fast + abort</b>: <code>all</code> with a shared <code>AbortController</code>, aborting in the <code>catch</code> (shown above).</li><li><b>Mind the size</b>: <code>Promise.all(ids.map(fetchUser))</code> with 50,000 ids starts 50,000 requests at once. Limit concurrency instead — see the concurrency-control lesson.</li></ul>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');
const fetchJson = (what, fail) => sleep(5).then(() => {
  if (fail) throw new Error(\`\${what} failed\`);
  return { what };
});

async function productPage() {
  // required + optional: reviews fall back to [] instead of failing the page
  const [product, reviews] = await Promise.all([
    fetchJson('product'),
    fetchJson('reviews', true).catch((err) => { console.log('warn:', err.message); return []; }),
  ]);
  console.log(product, reviews);

  // partition a batch
  const ids = [1, 2, 3, 4];
  const settled = await Promise.allSettled(ids.map((id) => fetchJson(\`user \${id}\`, id % 2 === 0)));
  const ok = settled.filter((r) => r.status === 'fulfilled').map((r) => r.value.what);
  const failed = settled.filter((r) => r.status === 'rejected').map((r) => r.reason.message);
  console.log({ ok, failed });
}
productPage();`,
          out: `warn: reviews failed
{ what: 'product' } []
{
  ok: [ 'user 1', 'user 3' ],
  failed: [ 'user 2 failed', 'user 4 failed' ]
}`,
        },
      ],
      gotchas: [
        '<code>Promise.all</code> rejecting does <b>not</b> cancel the other promises. Their side effects still happen; use an <code>AbortController</code> if they should stop.',
        '<code>Promise.all([a(), b()])</code> starts nothing itself — <code>a()</code> and <code>b()</code> started when you called them. <code>Promise.all([a, b])</code> with function references just fulfils with the functions.',
        '<code>Promise.race([])</code> stays pending forever, and <code>Promise.any([])</code> rejects immediately. Guard against empty arrays built from data.',
        'A timeout built with <code>race</code> leaves the slow operation running and its timer alive unless you clean up. Prefer <code>AbortSignal.timeout()</code> when the API accepts a signal.',
        '<code>allSettled</code> never rejects, so a <code>try/catch</code> around it catches nothing — you must inspect each <code>status</code>.',
        'Results from <code>Promise.all</code> are in <b>input order</b>, not completion order. Destructure them in the same order you passed them.',
        'Mapping a huge array straight into <code>Promise.all</code> is unbounded concurrency: it can exhaust sockets, file descriptors or the database’s connection limit.',
      ],
      tryit: [
        { task: 'Fetch three JSON endpoints concurrently with <code>fetch</code> and <code>Promise.all</code>, and print how long it took.', sol: `const urls = [
  'https://api.github.com/repos/nodejs/node',
  'https://api.github.com/repos/libuv/libuv',
  'https://api.github.com/repos/v8/v8',
];
const t = performance.now();
const repos = await Promise.all(urls.map((u) => fetch(u).then((r) => r.json())));
console.log(repos.map((r) => r.full_name), Math.round(performance.now() - t), 'ms');`, lang: 'mjs' },
        { task: 'Write <code>fetchWithTimeout(url, ms)</code> using <code>AbortSignal.timeout</code>, and show the error name when it times out.', sol: `async function fetchWithTimeout(url, ms) {
  try {
    return await fetch(url, { signal: AbortSignal.timeout(ms) });
  } catch (err) {
    if (err.name === 'TimeoutError') throw new Error(\`\${url} took longer than \${ms} ms\`);
    throw err;
  }
}
fetchWithTimeout('https://example.com', 1).catch((e) => console.log(e.message));` },
        { task: 'Implement your own <code>myAll(promises)</code> using only <code>new Promise</code> and <code>.then</code>. It must keep input order, fail fast, and handle an empty array.', sol: `function myAll(iterable) {
  return new Promise((resolve, reject) => {
    const items = [...iterable];
    const results = new Array(items.length);
    let remaining = items.length;
    if (remaining === 0) return resolve(results);
    items.forEach((item, i) => {
      Promise.resolve(item).then((value) => {
        results[i] = value;                 // keep input order
        if (--remaining === 0) resolve(results);
      }, reject);                           // first rejection wins
    });
  });
}` },
        { task: 'Health-check four services with <code>allSettled</code> and print a table of name → up/down.', sol: `const checks = { db: pingDb(), cache: pingRedis(), search: pingSearch(), mail: pingSmtp() };
const names = Object.keys(checks);
const results = await Promise.allSettled(Object.values(checks));
console.table(names.map((name, i) => ({
  name,
  status: results[i].status === 'fulfilled' ? 'up' : 'down',
  detail: results[i].reason?.message ?? '',
})));`, lang: 'mjs' },
      ],
      quiz: [
        { q: '<code>Promise.all</code> gets three promises; one rejects at 10 ms, the others fulfil at 30 ms. What happens?', opts: ['all waits 30 ms, then rejects', 'all rejects at 10 ms; the other two keep running and still finish', 'all rejects at 10 ms and cancels the others', 'all fulfils with two values'], a: 1, why: 'Promise.all fails fast but cannot cancel anything; the other operations remain in flight.' },
        { q: 'In what order are values in <code>Promise.all</code>’s result?', opts: ['Completion order', 'Input order', 'Random', 'Sorted by value'], a: 1, why: 'Each result is stored at its input index, regardless of when it finished.' },
        { q: 'All inputs to <code>Promise.any</code> reject. What do you get?', opts: ['undefined', 'The first rejection reason', 'An AggregateError with every reason in <code>.errors</code>', 'It stays pending'], a: 2, why: 'any rejects only when all reject, collecting every reason into an AggregateError.' },
        { q: 'What does <code>Promise.race([])</code> do?', opts: ['Fulfils with undefined', 'Rejects with RangeError', 'Stays pending forever', 'Fulfils with []'], a: 2, why: 'With no inputs, nothing can ever settle first, so the race never ends.' },
        { q: 'A dashboard loads five independent widgets; any may fail and the page should still render. Best choice?', opts: ['Promise.all', 'Promise.allSettled', 'Promise.race', 'Promise.any'], a: 1, why: 'allSettled waits for everything and reports each outcome without rejecting.' },
        { q: 'You implement a timeout with <code>Promise.race([work, timeoutPromise])</code>. When the timeout wins, the underlying work…', opts: ['is cancelled automatically', 'keeps running unless you abort it yourself', 'throws an AbortError', 'is retried'], a: 1, why: 'race just stops waiting. Real cancellation requires passing an AbortSignal to the work.' },
        { q: 'What does <code>Promise.all([])</code> return?', opts: ['A promise that never settles', 'A promise that fulfils with <code>[]</code>', 'A rejected promise', 'undefined'], a: 1, why: 'With nothing to wait for, all fulfils immediately with an empty array (so does allSettled).' },
      ],
      keywords: ['Promise.all', 'Promise.allSettled', 'Promise.race', 'Promise.any', 'AggregateError', 'fail-fast', 'in-flight', 'AbortController', 'AbortSignal.timeout', 'concurrent vs sequential'],
      docs: [
        ['MDN: Promise.all()', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all'],
        ['MDN: Promise.allSettled()', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled'],
        ['MDN: Promise.race()', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/race'],
        ['MDN: Promise.any()', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/any'],
        ['MDN: AggregateError', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/AggregateError'],
        ['Node: Timers Promises API', 'https://nodejs.org/api/timers.html#timers-promises-api'],
      ],
      related: ['promises', 'inflight-promises', 'concurrency-control', 'cancellation', 'async-errors'],
    },

  ]);
})(window.SD);
