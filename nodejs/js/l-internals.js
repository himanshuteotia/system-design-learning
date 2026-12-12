// Node.js lessons — 🔬 How Node works inside (internals).
(function (SD) {
  'use strict';
  SD.ndAdd([

    // ───────────────────────────── architecture ─────────────────────────────

    {
      id: 'architecture',
      stage: 'internals',
      level: 2,
      e: '🏗️',
      title: 'Node’s architecture: the layers under your code',
      one: 'Node is a stack: <b>your JavaScript</b> → Node’s <b>JS standard library</b> → <b>C++ bindings</b> → <b>V8</b> (runs JS) + <b>libuv</b> (event loop, async I/O, thread pool) + a set of bundled C libraries.',
      why: 'Almost every “weird” Node behaviour — why a slow hash freezes your API, why <code>dns.lookup</code> is slower under load than <code>dns.resolve</code>, why a process with “one thread” shows a dozen threads in <code>top</code> — makes sense once you know which layer does the work. This mental model is also the most common Node interview topic after the event loop.',
      analogy: { e: '🍽️', t: 'Think of a restaurant with one waiter (the main JS thread). The waiter takes orders and serves plates but never cooks. Orders go through the kitchen hatch (C++ bindings) to the kitchen: the head chef who reads recipes (V8) and the kitchen staff and delivery drivers (libuv’s thread pool and the operating system). The waiter stays fast only as long as they don’t start cooking themselves.' },
      sections: [
        {
          h: 'The layer cake',
          p: '<p>From top to bottom:</p><ol><li><b>Your code</b> and your npm dependencies — plain JavaScript (or TypeScript stripped to JS).</li><li><b>Node’s standard library</b> — <code>node:fs</code>, <code>node:http</code>, <code>node:stream</code>… Mostly written <b>in JavaScript</b> (the <code>lib/</code> folder of the Node repo) and compiled into the <code>node</code> binary. It validates your arguments and calls down into C++.</li><li><b>C++ bindings</b> (<code>src/</code> in the repo) — glue that turns JS calls into calls on the C libraries below, and turns their results back into JS values and callbacks.</li><li><b>V8</b> — Google’s JavaScript engine (also in Chrome). It parses, compiles and runs your JS and manages the heap and garbage collection. V8 knows nothing about files or sockets.</li><li><b>libuv</b> — a C library that provides the <b>event loop</b>, non-blocking network I/O on top of the OS (epoll on Linux, kqueue on macOS/BSD, IOCP on Windows), a <b>thread pool</b> for work the OS can’t do asynchronously, timers, child processes and signals.</li><li><b>Other bundled libraries</b> — <b>llhttp</b> (HTTP/1 parser), <b>OpenSSL</b> (TLS and <code>node:crypto</code>), <b>c-ares</b> (async DNS for <code>dns.resolve*</code>), <b>zlib</b>/<b>brotli</b>/<b>zstd</b> (compression), <b>simdutf</b> (very fast UTF-8/base64 conversion), <b>nghttp2</b> (HTTP/2), <b>ICU</b> (<code>Intl</code>), <b>ada</b> (URL parsing) and <b>undici</b> (the HTTP client behind global <code>fetch</code>, written in JS).</li></ol><p><code>process.versions</code> lists exactly which versions are baked into your binary:</p>',
          code: `// versions.js — the libraries bundled inside your node binary
const v = process.versions;
console.log({
  node: v.node, v8: v.v8, uv: v.uv, llhttp: v.llhttp, openssl: v.openssl,
  ares: v.ares, zlib: v.zlib, simdutf: v.simdutf, undici: v.undici,
});`,
          out: `{
  node: '24.18.0',
  v8: '13.6.233.17-node.50',
  uv: '1.52.1',
  llhttp: '9.4.2',
  openssl: '3.5.7',
  ares: '1.34.6',
  zlib: '1.3.1-e00f703',
  simdutf: '6.4.0',
  undici: '7.28.0'
}`,
          tip: 'Your numbers depend on your exact Node release. When a security advisory says “OpenSSL 3.x is affected”, <code>process.versions.openssl</code> tells you whether <i>your</i> Node is — upgrading Node is how you upgrade its bundled OpenSSL.',
        },
        {
          h: 'One fs.readFile call, end to end',
          p: '<p>What really happens when you read a file with a callback:</p><ol><li><b>JS standard library</b>: <code>fs.readFile()</code> checks your arguments, creates a small request object that remembers your callback, and calls into C++.</li><li><b>C++ binding</b>: asks libuv to open the file, passing a C callback.</li><li><b>libuv</b>: regular file I/O can’t be made non-blocking portably, so libuv puts the job on its <b>thread pool</b>. A pool thread makes the blocking <code>open()</code> system call.</li><li><b>Your code keeps running.</b> <code>readFile()</code> has already returned <code>undefined</code>; the main thread goes on with the rest of the script.</li><li>When the pool thread finishes, it notifies the event loop. On a later loop iteration the C++ side runs, then issues the next step (stat, read chunks, close) the same way.</li><li>After the last step, C++ calls back into V8 with <code>(err, data)</code>. <b>Your callback runs on the main thread</b> — never on the pool thread. Then <code>process.nextTick</code> callbacks and promise microtasks are drained.</li></ol>',
          code: `// readfile.mjs — follow one fs.readFile call through the layers
import { readFile } from 'node:fs';

console.log('1. JS calls readFile() — Node validates args, hands off to C++');
readFile(new URL(import.meta.url), 'utf8', (err, text) => {
  // runs later: a libuv pool thread did the read, the loop queued this callback
  console.log('3. callback on the main thread, first line:', text.split('\\n')[0]);
});
console.log('2. readFile() already returned — the main thread is free');`,
          lang: 'mjs',
          out: `1. JS calls readFile() — Node validates args, hands off to C++
2. readFile() already returned — the main thread is free
3. callback on the main thread, first line: // readfile.mjs — follow one fs.readFile call through the layers`,
          tip: '<code>fs.promises.readFile()</code> takes the same path through the thread pool; only the way you get the result (a promise instead of a callback) differs. <code>fs.readFileSync()</code> skips the pool and makes the system call <b>on the main thread</b>, blocking everything until it finishes.',
        },
        {
          h: '“Node is single-threaded” is a half-truth',
          p: '<p><b>Your JavaScript</b> runs on one thread: the <b>main thread</b>. Only one piece of your JS runs at a time, so you never need locks around a shared variable. But the <b>process</b> has many threads:</p><ul><li>the main thread (V8 + the event loop),</li><li>V8 helper threads for garbage collection and background compilation,</li><li>the libuv <b>thread pool</b> (4 threads by default, created on first use),</li><li>any <code>worker_threads</code> you start (each with its own V8 instance and event loop).</li></ul><p>Network sockets don’t use threads at all: libuv asks the OS kernel to tell it when a socket is readable or writable, so one thread can watch tens of thousands of connections.</p>',
          code: `# count the threads of a running node process
node -e "setTimeout(() => {}, 5000)" &
ps -M $! | tail -n +2 | wc -l          # macOS (Linux: ls /proc/$!/task | wc -l)

# same, but after something has used the thread pool
node -e "require('node:crypto').pbkdf2('pw','salt',5e6,64,'sha512',()=>{}); setTimeout(()=>{},5000)" &
sleep 1; ps -M $! | tail -n +2 | wc -l`,
          lang: 'sh',
          tip: 'On a Mac running Node 24 this printed <b>7</b> threads for the idle process and <b>11</b> once the pool had started — the 4 extra are libuv’s pool threads. Exact counts vary by OS and version; the point is that it’s never 1.',
        },
        {
          h: 'Process startup and shutdown',
          p: '<ol><li><b>Bootstrap</b>: the <code>node</code> binary parses CLI flags and <code>NODE_OPTIONS</code>, initialises V8, OpenSSL and libuv, and creates the main V8 isolate. Node’s own JS bootstrap code is loaded from a <b>startup snapshot</b> baked into the binary, which is why <code>node</code> starts in tens of milliseconds.</li><li><b>Preloading</b>: <code>--require</code> / <code>--import</code> modules and <code>--env-file</code> are applied.</li><li><b>Main module</b>: Node decides whether your entry file is CommonJS or ESM, loads it, and runs it <b>top to bottom, synchronously</b>. Timers, I/O and sockets you start are only <i>registered</i>.</li><li><b>Drain</b>: the <code>process.nextTick</code> queue, then promise microtasks.</li><li><b>Event loop</b>: libuv loops (timers → poll for I/O → <code>setImmediate</code> checks → close callbacks…) as long as something keeps it alive: a pending timer, an open server or socket, an in-flight request.</li><li><b>Exit</b>: when nothing is left, Node emits <code>\'beforeExit\'</code> (you may schedule more work there), then <code>\'exit\'</code>, where only synchronous code runs.</li></ol>',
          code: `// lifecycle.js — the phases of a Node process, in order
process.on('exit', (code) => console.log(\`6. 'exit' (code \${code}) — only sync code allowed now\`));
process.on('beforeExit', () => console.log("5. 'beforeExit' — the loop ran out of work"));

console.log('1. main module runs top to bottom, synchronously');
setTimeout(() => console.log('4. event loop: timer callback'), 0);
Promise.resolve().then(() => console.log('3. microtasks drain after the main module'));
process.nextTick(() => console.log('2. process.nextTick queue drains first'));`,
          out: `1. main module runs top to bottom, synchronously
2. process.nextTick queue drains first
3. microtasks drain after the main module
4. event loop: timer callback
5. 'beforeExit' — the loop ran out of work
6. 'exit' (code 0) — only sync code allowed now`,
          tip: 'This order holds for a CommonJS entry file. In an ES module the main module itself runs inside a promise job, so a <code>.then()</code> callback can run <b>before</b> a <code>nextTick</code> callback. See the microtasks lesson for the details.',
        },
        {
          h: 'Who does the work? A cheat sheet',
          p: '<table class="cmp-table"><tr><th>You call…</th><th>Handled by</th><th>Blocks the main thread?</th></tr><tr><td><code>JSON.parse</code>, loops, regex, sorting</td><td>V8 on the main thread</td><td><b>Yes</b>, for as long as it runs</td></tr><tr><td><code>fs.readFile</code>, <code>fs.promises.*</code></td><td>libuv thread pool</td><td>No</td></tr><tr><td><code>fs.readFileSync</code>, <code>crypto.pbkdf2Sync</code></td><td>main thread, directly</td><td><b>Yes</b></td></tr><tr><td><code>crypto.pbkdf2</code>, <code>scrypt</code>, <code>randomBytes(n, cb)</code>, async <code>zlib</code></td><td>libuv thread pool</td><td>No</td></tr><tr><td><code>dns.lookup</code> (used by <code>http.get</code>, <code>fetch</code>, <code>net.connect</code> by default)</td><td>thread pool, calling the OS resolver</td><td>No</td></tr><tr><td><code>dns.resolve4</code> and friends</td><td>c-ares, over the network</td><td>No</td></tr><tr><td>TCP/UDP sockets, HTTP servers, pipes</td><td>OS async I/O (epoll / kqueue / IOCP) via libuv</td><td>No</td></tr><tr><td><code>setTimeout</code>, <code>setImmediate</code></td><td>libuv timers / check phase</td><td>No (but the callback itself runs on the main thread)</td></tr></table>',
          tip: 'Rule of thumb: <b>I/O is cheap in Node, CPU is expensive.</b> Node is great at waiting for thousands of things at once and bad at crunching numbers on the main thread.',
        },
        {
          h: 'Native addons: your own C++ layer',
          p: '<p>Packages like <code>bcrypt</code>, <code>sharp</code> or <code>better-sqlite3</code> ship <b>native addons</b>: compiled C/C++ (or Rust) code that plugs into the same binding layer Node itself uses. They are built against <b>Node-API</b> (N-API), a stable C interface, so one compiled addon keeps working across Node major versions.</p><ul><li>Install failures with <code>node-gyp</code> errors mean the addon had no prebuilt binary for your OS/CPU/Node and tried to compile from source (needs Python and a C++ toolchain).</li><li>A crash inside an addon takes down the whole process — no JS <code>try/catch</code> can catch a segfault.</li><li>Addons that do heavy work usually run it on the libuv thread pool, so they compete with <code>fs</code> and <code>crypto</code> for the same 4 threads.</li></ul>',
        },
      ],
      gotchas: [
        'V8 is not Node. V8 runs JavaScript; everything about files, sockets, timers and processes comes from Node’s C++ layer and libuv. That’s why <code>setTimeout</code> exists in both browsers and Node but is implemented differently.',
        '“Non-blocking” only applies to I/O. A CPU-heavy function blocks the main thread in Node exactly as it would freeze a browser tab.',
        'Your callbacks always run on the main thread, even when the work behind them ran on a pool thread. You never have to synchronise JS variables between callbacks.',
        '<code>fs.readFileSync</code> at startup is fine (nothing else is happening yet). The same call inside a request handler stalls every other request.',
        '<code>fetch</code> and <code>http.get</code> resolve hostnames with <code>dns.lookup</code>, which uses the thread pool. Slow DNS can therefore delay unrelated file reads.',
        'In ES modules the order of <code>process.nextTick</code> vs promise callbacks scheduled at top level differs from CommonJS — don’t build logic on it.',
      ],
      tryit: [
        { task: 'Print the versions of V8, libuv and OpenSSL bundled in your Node binary.', sol: `console.log(process.versions.v8, process.versions.uv, process.versions.openssl);` },
        { task: 'Prove that <code>readFile</code> returns before the file is read: log before the call, inside the callback, and right after the call.', sol: `const fs = require('node:fs');
console.log('before');
fs.readFile(__filename, () => console.log('callback'));
console.log('after');   // prints before "callback"` },
        { task: 'Use <code>process.on(\'beforeExit\')</code> to schedule one more timer the first time the loop empties. How many times does <code>beforeExit</code> fire?', hint: 'Scheduling new work in <code>beforeExit</code> keeps the process alive; it fires again when that work is done.', sol: `let rounds = 0;
process.on('beforeExit', () => {
  rounds++;
  console.log('beforeExit', rounds);
  if (rounds === 1) setTimeout(() => console.log('one more job'), 10);
});
// prints: beforeExit 1, one more job, beforeExit 2` },
        { task: 'Find out how many CPU cores Node thinks you have, and compare with the default thread-pool size (4).', sol: `const os = require('node:os');
console.log('cores:', os.availableParallelism());
console.log('pool size:', process.env.UV_THREADPOOL_SIZE ?? 4);` },
      ],
      quiz: [
        { q: 'Which component actually executes your JavaScript code?', opts: ['libuv', 'llhttp', 'V8', 'The thread pool'], a: 2, why: 'V8 parses, compiles and runs JS. libuv provides the event loop and async I/O; llhttp parses HTTP.' },
        { q: 'Where does your <code>fs.readFile</code> callback run?', opts: ['On the main thread, after the event loop picks up the completion', 'On the libuv pool thread that read the file', 'On a new worker thread', 'In the operating system kernel'], a: 0, why: 'The pool thread does the blocking system call, but the result is handed back to the event loop and your callback always runs on the main JS thread.' },
        { q: 'How does Node handle 10,000 idle WebSocket connections without 10,000 threads?', opts: ['It uses the thread pool with 10,000 threads', 'V8 creates a fiber per connection', 'It polls each socket in a busy loop', 'libuv asks the OS (epoll/kqueue/IOCP) to report socket readiness, so one thread watches all of them'], a: 3, why: 'Network I/O is truly asynchronous at the OS level. libuv registers sockets with the kernel’s readiness API and is notified only when something happens.' },
        { q: 'Which library provides the global <code>fetch()</code> in Node?', opts: ['llhttp', 'undici', 'c-ares', 'OpenSSL'], a: 1, why: '<code>fetch</code> is implemented by undici, an HTTP client bundled into Node. llhttp is the parser for Node’s <code>http</code> server/client.' },
        { q: 'A teammate says “Node is single-threaded, so it can’t use more than one core for anything”. What’s most accurate?', opts: ['Correct — Node has exactly one thread', 'Node runs each callback on a different thread', 'Your JS runs on one main thread, but Node uses extra threads for the thread pool, GC and compilation, and you can add worker threads', 'Node is multi-threaded and needs locks around shared variables'], a: 2, why: 'JS execution is single-threaded per isolate, but the process has many threads, and worker_threads/cluster let you use more cores for JS.' },
        { q: 'In a CommonJS entry file, which runs first after the main module finishes?', opts: ['A setTimeout(…, 0) callback', 'A setImmediate callback', 'The beforeExit handler', 'A process.nextTick callback'], a: 3, why: 'After the main module, Node drains the nextTick queue, then promise microtasks, and only then enters the event loop where timers and immediates run.' },
      ],
      keywords: ['V8', 'libuv', 'C++ bindings', 'thread pool', 'main thread', 'event loop', 'llhttp', 'OpenSSL', 'c-ares', 'undici', 'startup snapshot', 'Node-API'],
      docs: [
        ['Introduction to Node.js', 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs'],
        ['The Node.js event loop', 'https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick'],
        ['libuv design overview', 'https://docs.libuv.org/en/v1.x/design.html'],
        ['process.versions', 'https://nodejs.org/api/process.html#processversions'],
        ['Node-API', 'https://nodejs.org/api/n-api.html'],
      ],
      related: ['event-loop', 'libuv-threadpool', 'v8-memory', 'blocking-loop', 'what-is-node'],
    },

    // ───────────────────────────── libuv-threadpool ─────────────────────────────

    {
      id: 'libuv-threadpool',
      stage: 'internals',
      level: 2,
      e: '🧵',
      title: 'libuv and the thread pool',
      one: 'libuv runs network I/O on OS async primitives, but file system, <code>dns.lookup</code>, some crypto and zlib work goes to a small <b>thread pool</b> — 4 threads by default — and that pool can become your hidden bottleneck.',
      why: 'The thread pool is shared by everything in the process. Ten concurrent password hashes, a burst of slow DNS lookups or a big file copy can queue behind each other, and suddenly <code>fs.readFile</code> takes 2 seconds while CPU sits idle. Knowing what uses the pool — and how to size it — explains a whole class of “random latency spikes”.',
      analogy: { e: '🚗', t: 'A car wash with 4 bays. Customers (tasks) that arrive when all bays are busy wait in a queue, however fast each wash is. Network sockets don’t need a bay at all — they are like drive-through mail drops the post office empties for you.' },
      sections: [
        {
          h: 'Two kinds of async in libuv',
          p: '<p>libuv gets asynchronous behaviour in two very different ways:</p><ul><li><b>OS readiness notifications</b> — for <b>TCP and UDP sockets, pipes, TTYs and signals</b>. libuv registers the file descriptor with <b>epoll</b> (Linux), <b>kqueue</b> (macOS/BSD) or <b>IOCP</b> (Windows) and the kernel says “this socket has data”. No extra threads needed; one thread can watch thousands of connections.</li><li><b>The thread pool</b> — for work that has no portable non-blocking API, so libuv runs the blocking call on a helper thread:<ul><li><b>file system</b>: almost every <code>fs</code> async and <code>fs.promises</code> call (<code>fs.watch</code> is the exception: it uses OS change notifications)</li><li><b>DNS</b>: <code>dns.lookup()</code> (calls the OS <code>getaddrinfo</code>), <code>dns.lookupService()</code></li><li><b>crypto</b>: async <code>pbkdf2</code>, <code>scrypt</code>, <code>randomBytes</code>/<code>randomFill</code> with a callback, <code>generateKeyPair</code>, and others</li><li><b>zlib</b>: all asynchronous compression/decompression</li><li>native addons that choose to use it</li></ul></li></ul><p>The pool is <b>per process</b> and shared by the main thread and every worker thread.</p>',
        },
        {
          h: 'The classic demo: 6 hashes, 4 threads',
          p: '<p><code>crypto.pbkdf2</code> is deliberately slow and runs on the pool. Start six at once with the default pool of 4 and watch them finish in <b>two waves</b>: four finish together, the last two only start when a thread frees up.</p>',
          code: `// pbkdf2.js — 6 expensive hashes, but only 4 pool threads
const crypto = require('node:crypto');

const start = Date.now();
for (let i = 1; i <= 6; i++) {
  crypto.pbkdf2('hunter2', 'salt', 1_000_000, 64, 'sha512', () => {
    console.log(\`hash \${i} done after \${Date.now() - start} ms\`);
  });
}`,
          out: `hash 2 done after 248 ms
hash 1 done after 262 ms
hash 3 done after 289 ms
hash 4 done after 307 ms
hash 5 done after 482 ms
hash 6 done after 496 ms`,
          tip: 'Your timings will differ, and the order inside a wave changes from run to run — but the <b>shape</b> (four together, then two roughly one hash-time later) is the point. Run it with <code>UV_THREADPOOL_SIZE=6 node pbkdf2.js</code> and all six finish together in a single wave (as long as you have at least 6 cores).',
        },
        {
          h: 'Sizing the pool: UV_THREADPOOL_SIZE',
          p: '<p>The pool size comes from the <code>UV_THREADPOOL_SIZE</code> environment variable. Default <b>4</b>, maximum <b>1024</b>. libuv creates the threads <b>lazily, the first time anything uses the pool</b>, and the size is fixed after that.</p><ul><li><b>Set it outside the process</b> (shell, Dockerfile <code>ENV</code>, Kubernetes env) — that always works.</li><li>Setting <code>process.env.UV_THREADPOOL_SIZE</code> as the very first line of your entry file works on Linux and macOS, but it’s fragile: any earlier <code>fs</code> call (even from a dependency you import) has already started the pool. It is also unreliable on Windows.</li><li>More threads ≠ faster. If the work is CPU-bound (hashing, compression), threads beyond your core count just fight for the CPU. If the work is I/O-wait (slow network file system, slow DNS), more threads can help a lot.</li></ul>',
          code: `# the reliable way: set it in the environment
UV_THREADPOOL_SIZE=8 node server.js

# Dockerfile
ENV UV_THREADPOOL_SIZE=8

# check from inside (only reflects what was set — default is 4 if unset)
node -e "console.log(process.env.UV_THREADPOOL_SIZE ?? 'default (4)')"`,
          lang: 'sh',
          tip: 'A reasonable starting point for a hashing- or file-heavy service is the number of cores (<code>os.availableParallelism()</code>). Measure before and after — don’t just set it to 128.',
        },
        {
          h: 'dns.lookup vs dns.resolve',
          p: '<p>Node has two DNS families that look similar but work completely differently:</p><table class="cmp-table"><tr><th></th><th><code>dns.lookup()</code></th><th><code>dns.resolve4()</code>, <code>resolveMx()</code>…</th></tr><tr><td>How</td><td>Calls the OS <code>getaddrinfo()</code> on a <b>pool thread</b></td><td>Sends DNS queries over the network with <b>c-ares</b>, no pool thread</td></tr><tr><td>Respects <code>/etc/hosts</code>, OS config</td><td>Yes — behaves like <code>ping</code> or <code>curl</code></td><td>No — always asks DNS servers</td></tr><tr><td>Used by</td><td><code>http</code>, <code>https</code>, <code>net</code>, <code>fetch</code> by default</td><td>Only when you call it</td></tr><tr><td>Risk</td><td>Slow DNS ties up pool threads → file I/O and crypto wait too</td><td>Doesn’t see <code>/etc/hosts</code> entries like <code>localhost</code> overrides</td></tr></table>',
          code: `// dns.mjs — same name, two different machines behind it
import dns from 'node:dns/promises';

// OS resolver on a pool thread: sees /etc/hosts
console.log(await dns.lookup('localhost'));          // { address: '::1', family: 6 } on many systems

// c-ares over the network: only real DNS records
console.log(await dns.resolve4('nodejs.org'));        // [ '104.20.x.x', ... ]`,
          lang: 'mjs',
          tip: 'If a service makes many outbound HTTP calls and you see latency spikes in unrelated file reads, suspect DNS on the pool. Fixes: a bigger pool, a DNS cache (keep-alive connections also mean fewer lookups), or a custom <code>lookup</code> function on your HTTP agent.',
        },
        {
          h: 'Spotting pool starvation in real life',
          p: '<p>Symptoms that point at the pool rather than the event loop:</p><ul><li>Event-loop delay is low (the main thread is idle), but <code>fs</code>, <code>crypto</code> or <code>zlib</code> calls take much longer than they should.</li><li>Latency spikes line up with bursts of <code>bcrypt</code>/<code>scrypt</code> hashing (logins), image processing, or gzip of large responses.</li><li>Outbound HTTP calls get slow when DNS is slow, even to cached IPs.</li></ul><p>Typical fixes:</p><ol><li>Raise <code>UV_THREADPOOL_SIZE</code> (cheap, try first).</li><li>Limit concurrency of expensive pool work (e.g. at most N hashes at once) so file I/O always gets a thread.</li><li>Move heavy CPU work to <code>worker_threads</code> or a separate service so it doesn’t share the pool with request I/O.</li><li>Prefer streaming (<code>fs.createReadStream</code>) over reading huge files in one go — each chunk is a short pool job instead of one long one.</li></ol>',
          code: `// limit expensive pool work so file reads never starve
const { scrypt } = require('node:crypto');
const { promisify } = require('node:util');
const scryptAsync = promisify(scrypt);

let active = 0;
const MAX_HASHES = 2;               // leave the other pool threads for fs / dns
const waiting = [];

async function hashPassword(pw, salt) {
  if (active >= MAX_HASHES) await new Promise((r) => waiting.push(r));
  active++;
  try {
    return await scryptAsync(pw, salt, 64);
  } finally {
    active--;
    waiting.shift()?.();            // wake the next caller, if any
  }
}`,
        },
      ],
      widget: 'threadpool',
      gotchas: [
        'The pool is created lazily and its size is fixed at that moment. Changing <code>process.env.UV_THREADPOOL_SIZE</code> after any <code>fs</code>/<code>crypto</code>/<code>dns.lookup</code> call has no effect.',
        'Network sockets do <b>not</b> use the pool. Adding pool threads won’t make an HTTP server accept more connections.',
        '<code>crypto.pbkdf2Sync</code>, <code>scryptSync</code>, <code>zlib.gzipSync</code> skip the pool entirely and run on the main thread — they block the event loop.',
        '<code>dns.lookup</code> sits behind <code>http.get</code>/<code>fetch</code> by default, so slow DNS can starve the pool and delay file reads in the same process.',
        'Worker threads share the same libuv pool as the main thread — spawning workers doesn’t add pool threads.',
        'More threads than cores helps only for I/O-wait work. For CPU-heavy pool work, you’ll just add context switching.',
      ],
      tryit: [
        { task: 'Run the pbkdf2 demo with pool sizes 1, 2, 4 and 6. How many “waves” do you see each time?', hint: 'With size N, about ⌈6 / N⌉ waves — limited by your core count too.', sol: `# shell
UV_THREADPOOL_SIZE=1 node pbkdf2.js   # 6 waves (one at a time)
UV_THREADPOOL_SIZE=2 node pbkdf2.js   # 3 waves
UV_THREADPOOL_SIZE=4 node pbkdf2.js   # 2 waves (4 + 2)
UV_THREADPOOL_SIZE=6 node pbkdf2.js   # 1 wave (if you have >= 6 cores)`, lang: 'sh' },
        { task: 'Show that the size is fixed once the pool starts: read a file first, then set <code>process.env.UV_THREADPOOL_SIZE = \'6\'</code> and run six pbkdf2 hashes.', sol: `const crypto = require('node:crypto');
require('node:fs').readFile(__filename, () => {
  process.env.UV_THREADPOOL_SIZE = '6';   // too late: the pool already exists
  const start = Date.now();
  for (let i = 1; i <= 6; i++)
    crypto.pbkdf2('pw', 'salt', 1_000_000, 64, 'sha512', () => console.log(i, Date.now() - start));
});
// still two waves: 4 + 2` },
        { task: 'Start 4 slow pbkdf2 hashes, then immediately time a tiny <code>fs.readFile</code>. Why is the read slow?', sol: `const crypto = require('node:crypto');
const fs = require('node:fs');
for (let i = 0; i < 4; i++) crypto.pbkdf2('pw', 'salt', 2_000_000, 64, 'sha512', () => {});
const t0 = Date.now();
fs.readFile(__filename, () => console.log('readFile took', Date.now() - t0, 'ms'));
// the read waits for a free pool thread — hundreds of ms instead of ~1 ms` },
        { task: 'Compare <code>dns.lookup</code> and <code>dns.resolve4</code> for a hostname you have in <code>/etc/hosts</code> (e.g. add <code>127.0.0.1 myapp.test</code>).', sol: `import dns from 'node:dns/promises';
console.log(await dns.lookup('myapp.test'));            // { address: '127.0.0.1', family: 4 }
console.log(await dns.resolve4('myapp.test').catch((e) => e.code)); // ENOTFOUND — c-ares ignores /etc/hosts`, lang: 'mjs' },
      ],
      quiz: [
        { q: 'Which of these does <b>not</b> use the libuv thread pool?', opts: ['Accepting TCP connections on an HTTP server', 'fs.promises.readFile', 'crypto.scrypt', 'zlib.gzip'], a: 0, why: 'Sockets use OS readiness notifications (epoll/kqueue/IOCP). File system, async crypto and zlib go through the pool.' },
        { q: 'You run 6 <code>crypto.pbkdf2</code> calls at once with the default pool on an 8-core machine. What do you see?', opts: ['All 6 finish together', 'Four finish around the same time, the other two about one hash-time later', 'They finish one at a time', 'They run on the main thread and block it'], a: 1, why: 'The default pool has 4 threads, so the first 4 run in parallel and the last 2 wait for free threads.' },
        { q: 'What is the default size and maximum of the libuv thread pool?', opts: ['1 and 64', 'Number of cores and 128', '8 and unlimited', '4 and 1024'], a: 3, why: 'Default 4, configurable with UV_THREADPOOL_SIZE up to 1024.' },
        { q: 'Why does <code>process.env.UV_THREADPOOL_SIZE = \'16\'</code> sometimes have no effect?', opts: ['Node ignores the variable', 'It must be a number, not a string', 'The pool was already started by an earlier fs/crypto/dns call; its size is fixed at creation', 'It only works on Windows'], a: 2, why: 'The pool is created lazily on first use, and its size is read at that moment. Set it in the environment before Node starts to be safe.' },
        { q: 'What is the key difference between <code>dns.lookup</code> and <code>dns.resolve4</code>?', opts: ['lookup uses the OS resolver on a pool thread (and honours /etc/hosts); resolve4 uses c-ares network queries', 'lookup is synchronous', 'resolve4 uses the thread pool', 'They are aliases'], a: 0, why: 'lookup calls getaddrinfo on a pool thread like other programs do; resolve* talk to DNS servers directly via c-ares.' },
        { q: 'Login latency spikes during traffic bursts, but event-loop delay stays low. The login route uses async <code>bcrypt</code>. Most likely cause?', opts: ['The event loop is blocked', 'V8 garbage collection', 'Hashes are queuing for the 4 pool threads', 'Too many TCP sockets'], a: 2, why: 'Async bcrypt runs on the pool. With 4 threads, a burst of logins queues up even though the main thread is free.' },
      ],
      keywords: ['libuv', 'thread pool', 'UV_THREADPOOL_SIZE', 'epoll', 'kqueue', 'IOCP', 'getaddrinfo', 'dns.lookup', 'dns.resolve', 'c-ares', 'pbkdf2', 'pool starvation'],
      docs: [
        ['libuv thread pool', 'https://docs.libuv.org/en/v1.x/threadpool.html'],
        ['libuv design overview', 'https://docs.libuv.org/en/v1.x/design.html'],
        ['UV_THREADPOOL_SIZE (CLI docs)', 'https://nodejs.org/api/cli.html#uv_threadpool_sizesize'],
        ['DNS: implementation considerations', 'https://nodejs.org/api/dns.html#implementation-considerations'],
        ['Don’t block the event loop (or the worker pool)', 'https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop'],
      ],
      related: ['architecture', 'blocking-loop', 'worker-threads', 'crypto', 'fs'],
    },

    // ───────────────────────────── v8-memory ─────────────────────────────

    {
      id: 'v8-memory',
      stage: 'internals',
      level: 3,
      e: '🧠',
      title: 'V8, memory and garbage collection',
      one: 'V8 compiles hot JavaScript into fast machine code when object shapes are predictable, stores objects on a garbage-collected heap split into young and old generations, and frees memory only when nothing references it any more.',
      why: 'The two production fires V8 knowledge helps you fight are <b>“JavaScript heap out of memory” crashes</b> and <b>slow hot paths</b>. Most leaks are a forgotten reference (a cache, a listener, a closure); most JIT slowdowns come from objects that change shape. Both are easy to cause by accident and hard to find without knowing what to look for.',
      analogy: { e: '🏠', t: 'The heap is a house. New stuff lands in the hallway (young generation) and is swept daily, because most of it is junk mail. Things that survive a couple of sweeps move to the storage rooms (old generation), which get a big, slower clean-out now and then. A memory leak is a box you keep a sticky note on (“still need this!”) — the cleaner will never throw it away.' },
      sections: [
        {
          h: 'The JIT pipeline: from bytecode to machine code',
          p: '<p>V8 doesn’t interpret your code forever, and it doesn’t compile everything up front. It uses <b>tiers</b>:</p><ol><li><b>Ignition</b> — the interpreter. Parses your function into compact <b>bytecode</b> and runs it, while collecting <b>feedback</b>: which types and object shapes each operation actually sees.</li><li><b>Sparkplug</b> — a very fast, non-optimising baseline compiler that turns bytecode into machine code for warm functions.</li><li><b>Maglev</b> — a mid-tier optimising compiler (enabled in recent V8 versions) that uses the feedback to produce good code quickly.</li><li><b>TurboFan</b> — the top-tier optimising compiler for really hot functions. Produces the fastest code, built on assumptions like “<code>user</code> always has this shape”.</li></ol><p>If an assumption breaks (a different shape or type shows up), V8 <b>deoptimises</b>: it throws the optimised code away and falls back to a lower tier. A few deopts are normal; a hot function that deopts over and over is slow.</p>',
          tip: 'Exact tier thresholds and even the set of tiers change between V8 versions — don’t tune for them. Write predictable code and let the JIT do its job. Flags like <code>--trace-opt</code> and <code>--trace-deopt</code> let you peek if you must.',
        },
        {
          h: 'Hidden classes and inline caches: why stable shapes matter',
          p: '<p>V8 gives every object a <b>hidden class</b> (V8 calls it a <i>map</i>) that describes its layout: which properties exist and at what offset. Objects created the same way share a hidden class. Each property access site then keeps an <b>inline cache</b>: “last time this was hidden class X, the property was at offset 2”.</p><ul><li><b>Monomorphic</b> (one shape seen) — fastest.</li><li><b>Polymorphic</b> (a few shapes) — still OK.</li><li><b>Megamorphic</b> (many shapes) — falls back to slow generic lookups.</li></ul><p>You change an object’s shape by adding properties in a different <b>order</b>, adding properties later, or <code>delete</code>-ing one (which can switch the object to slow “dictionary mode”). V8’s internal <code>%HaveSameMap</code> lets you see it:</p>',
          code: `// shapes.js — run with: node --allow-natives-syntax shapes.js
function makeUser(name, age) {
  return { name, age };          // always the same keys, same order
}
const a = makeUser('Ada', 36);
const b = makeUser('Linus', 54);
console.log('same shape:', %HaveSameMap(a, b));

const c = { age: 30, name: 'Grace' };   // same keys, different ORDER
console.log('order swapped:', %HaveSameMap(a, c));

const d = makeUser('Ken', 80);
d.email = 'ken@example.com';            // property added later
console.log('extra prop added:', %HaveSameMap(a, d));

const e = makeUser('Bjarne', 75);
delete e.age;                            // delete → slow "dictionary" mode
console.log('after delete, fast props:', %HasFastProperties(e));`,
          out: `same shape: true
order swapped: false
extra prop added: false
after delete, fast props: false`,
          tip: '<b>Practical rules:</b> initialise every field in the constructor or factory (use <code>null</code> for “not yet”), always in the same order; set a property to <code>undefined</code> instead of <code>delete</code> on hot objects; use a <code>Map</code> for dictionaries with dynamic keys. <code>%…</code> functions are V8 debug internals — never use them in real code.',
        },
        {
          h: 'Stack vs heap, and the generational heap',
          p: '<p>The <b>stack</b> holds call frames: local variables, arguments and return addresses. It’s small, fast and freed automatically when a function returns. Blow it with deep recursion and you get <code>RangeError: Maximum call stack size exceeded</code>.</p><p>Objects, arrays, closures and strings live on the <b>heap</b>, which V8 manages with a <b>generational garbage collector</b> (the “Orinoco” project):</p><ul><li><b>New space</b> (young generation) — small (a few MB to tens of MB). New objects are allocated here. Collected often by the <b>Scavenger</b>: it copies the few live objects to the other half and wipes the rest. Fast, because most objects die young (request bodies, temporary arrays).</li><li><b>Old space</b> (old generation) — objects that survived a couple of scavenges get <b>promoted</b> here. Collected less often by <b>Mark-Sweep-Compact</b>: mark everything reachable from roots (globals, the stack), sweep the rest, and compact fragmented pages. Most marking happens concurrently on helper threads, but there are still short pauses on the main thread.</li><li>Also: large-object space (big arrays/strings), code space (compiled code).</li></ul><p><code>Buffer</code>s and <code>ArrayBuffer</code>s keep their bytes <b>outside</b> the V8 heap (“external” memory), so a 1 GB buffer doesn’t count against the heap limit.</p>',
          code: `# watch the GC work
node --trace-gc server.js
# [12345:0x...]  31 ms: Scavenge 4.1 (5.5) -> 3.6 (6.5) MB, 0.6 / 0.0 ms ...
# [12345:0x...] 912 ms: Mark-Compact 48.2 (60.1) -> 31.0 (55.3) MB, 12.4 / 0.1 ms ...`,
          lang: 'sh',
        },
        {
          h: 'Heap limits and --max-old-space-size',
          p: '<p>V8 caps the old generation. Modern Node picks a default based on the memory available to the machine, so it differs between your laptop and a 512 MB container. When the heap reaches the cap and GC can’t free enough, the process dies with <code>FATAL ERROR: … JavaScript heap out of memory</code>.</p><ul><li><code>--max-old-space-size=&lt;MB&gt;</code> sets the old-generation cap.</li><li><code>--max-semi-space-size=&lt;MB&gt;</code> sizes the young generation; raising it can cut scavenge frequency for allocation-heavy services (measure first).</li><li>In containers, set the old-space cap to roughly <b>75% of the container memory limit</b>, leaving room for buffers, native memory and the stack. Otherwise the kernel’s OOM killer may kill the process before V8 even notices.</li></ul>',
          code: `# give the heap ~1.5 GB in a 2 GB container
node --max-old-space-size=1536 server.js

# or via NODE_OPTIONS (handy in Docker / PaaS settings)
NODE_OPTIONS="--max-old-space-size=1536" npm start

# check the effective limit (includes young generation, so it's a bit higher)
node --max-old-space-size=512 -e "console.log(require('node:v8').getHeapStatistics().heap_size_limit / 2**20, 'MB')"`,
          lang: 'sh',
          tip: 'Raising the limit hides a leak for a while; it doesn’t fix it. If memory grows steadily under constant load, find the leak first.',
        },
        {
          h: 'Reading process.memoryUsage()',
          p: '<ul><li><b>rss</b> — resident set size: all memory the OS has given the process (heap, code, stacks, native allocations, buffers). This is what container limits and <code>top</code> see.</li><li><b>heapTotal</b> — memory V8 has reserved for the JS heap.</li><li><b>heapUsed</b> — how much of that is actually occupied by live (and not-yet-collected) objects. Watch this for leaks.</li><li><b>external</b> — memory used by C++ objects tied to JS objects, including <code>Buffer</code> contents.</li><li><b>arrayBuffers</b> — the part of <code>external</code> used by <code>ArrayBuffer</code>s and <code>Buffer</code>s.</li></ul>',
          code: `// mem.js — where does memory go?
const toMB = (n) => (n / 1024 / 1024).toFixed(1) + ' MB';
const before = process.memoryUsage();
const big = Buffer.alloc(50 * 1024 * 1024);     // 50 MB outside the V8 heap
const arr = Array.from({ length: 1_000_000 }, (_, i) => ({ id: i }));  // on the heap
const after = process.memoryUsage();
for (const k of Object.keys(after)) console.log(k.padEnd(12), toMB(before[k]), '→', toMB(after[k]));`,
          out: `rss          42.8 MB → 111.9 MB
heapTotal    5.5 MB → 59.4 MB
heapUsed     3.5 MB → 41.7 MB
external     1.5 MB → 51.5 MB
arrayBuffers 0.1 MB → 50.1 MB`,
          tip: 'Exact numbers vary by machine and version, but notice: the Buffer shows up in <code>external</code>/<code>arrayBuffers</code> and <code>rss</code>, not <code>heapUsed</code>. <code>process.memoryUsage.rss()</code> is a cheaper call when you only need RSS for a metric.',
        },
        {
          h: 'The usual memory leaks',
          p: '<p>A leak in a GC language is memory that is still <b>reachable</b> but no longer useful. The classic four:</p><ol><li><b>Unbounded caches</b> — a module-level <code>Map</code> or object that only ever grows (<code>cache[userId] = …</code>). Use an LRU with a max size or TTL.</li><li><b>Event listeners</b> — adding a listener per request to a long-lived emitter and never removing it. Node warns at 11 listeners for one event.</li><li><b>Closures</b> — a callback that stays registered keeps every variable it closes over alive, including large ones.</li><li><b>Timers</b> — a <code>setInterval</code> that is never cleared keeps its callback (and everything it references) alive forever.</li></ol>',
          code: `// leak.js — a listener added per request, never removed
const { EventEmitter } = require('node:events');
const configBus = new EventEmitter();          // lives for the whole process

function handleRequest(req) {
  const bigContext = { req, buffer: Buffer.alloc(1024 * 1024) };   // 1 MB per request
  configBus.on('reload', () => console.log('reload for', bigContext.req.id));  // closure keeps bigContext alive!
}

for (let id = 1; id <= 11; id++) handleRequest({ id });
console.log('listeners:', configBus.listenerCount('reload'));`,
          out: `listeners: 11
(node:92202) MaxListenersExceededWarning: Possible EventEmitter memory leak detected. 11 reload listeners added to [EventEmitter]. MaxListeners is 10. Use emitter.setMaxListeners() to increase limit
(Use \`node --trace-warnings ...\` to show where the warning was created)`,
          tip: 'Don’t silence <code>MaxListenersExceededWarning</code> with <code>setMaxListeners(0)</code> — it’s usually a real leak. Fix: remove the listener when the request ends (<code>off</code>, <code>once</code>, or an <code>AbortSignal</code> passed to <code>events.on</code>/<code>addEventListener</code>).',
        },
        {
          h: 'Finding leaks with heap snapshots',
          p: '<p>A <b>heap snapshot</b> is a full dump of every object on the heap and who references it. The workflow:</p><ol><li>Take snapshot 1 after warm-up.</li><li>Put load on the suspected path (e.g. 1,000 requests).</li><li>Take snapshot 2 (and maybe 3).</li><li>Open them in Chrome DevTools → <b>Memory</b> tab, choose the <b>Comparison</b> view, sort by <b># Delta</b> or <b>Size Delta</b>, and follow the <b>Retainers</b> panel up to the variable that holds on to the objects.</li></ol>',
          code: `// take a snapshot from code (e.g. behind an admin-only route)
const v8 = require('node:v8');
const file = v8.writeHeapSnapshot();     // writes Heap.<date>.<pid>....heapsnapshot in cwd
console.log('snapshot written to', file);

// or from the outside, without code changes:
//   node --heapsnapshot-signal=SIGUSR2 server.js      then: kill -USR2 <pid>
//   node --heapsnapshot-near-heap-limit=2 server.js   auto-snapshot before an OOM crash
//   node --inspect server.js                          and use DevTools → Memory`,
          tip: 'Writing a snapshot is <b>synchronous</b>, pauses the process, and can need about as much extra memory as the heap itself. Do it on one instance taken out of the load balancer, not on every pod at once. Snapshots contain all your data (tokens, PII) — treat the files as secrets.',
        },
      ],
      gotchas: [
        '<code>heapUsed</code> going up and down in a saw-tooth is normal GC behaviour. A leak is when the <b>low points</b> keep rising under steady load.',
        '<code>delete obj.prop</code> on a hot object can push it into slow dictionary mode. Prefer setting the property to <code>undefined</code>, or use a <code>Map</code>.',
        'Buffers live outside the V8 heap: you can hit a container OOM kill with a “small” <code>heapUsed</code>. Watch <code>rss</code> too.',
        '<code>--max-old-space-size</code> larger than the container memory limit is a trap: the kernel OOM-kills the process before V8 runs a full GC.',
        'A <code>WeakMap</code> only helps when the <b>key</b> object becomes unreachable. A <code>Map</code> keyed by user id string will hold values forever.',
        'Micro-optimising for hidden classes rarely matters outside genuinely hot code. Measure with a profiler before restructuring objects.',
        '<code>global.gc()</code> (with <code>--expose-gc</code>) is for experiments and tests only; calling it in production just adds pauses.',
      ],
      tryit: [
        { task: 'Use <code>%HaveSameMap</code> to check whether two class instances share a hidden class, and what happens if the constructor adds properties conditionally.', hint: 'Run with <code>node --allow-natives-syntax</code>.', sol: `class Order {
  constructor(id, coupon) {
    this.id = id;
    if (coupon) this.coupon = coupon;    // conditional property = two shapes
  }
}
const a = new Order(1), b = new Order(2), c = new Order(3, 'SAVE10');
console.log(%HaveSameMap(a, b));  // true
console.log(%HaveSameMap(a, c));  // false — fix: always set this.coupon = coupon ?? null` },
        { task: 'Write a tiny leak — a module-level array that stores every request body — and log <code>heapUsed</code> every second while pushing 1 MB strings into it.', sol: `const seen = [];
setInterval(() => {
  seen.push('x'.repeat(1024 * 1024));          // "log every request body"
  const mb = process.memoryUsage().heapUsed / 2 ** 20;
  console.log('heapUsed', mb.toFixed(0), 'MB');
}, 1000);` },
        { task: 'Make the leak above crash fast with <code>--max-old-space-size=64</code>, and add <code>--heapsnapshot-near-heap-limit=1</code> so a snapshot is written first.', sol: `# shell
node --max-old-space-size=64 --heapsnapshot-near-heap-limit=1 leak.js
# ... then open the .heapsnapshot file in Chrome DevTools → Memory`, lang: 'sh' },
        { task: 'Fix the listener leak from the lesson so the listener is removed when the request finishes.', sol: `function handleRequest(req, res) {
  const onReload = () => console.log('reload for', req.id);
  configBus.on('reload', onReload);
  res.on('close', () => configBus.off('reload', onReload));   // clean up
}` },
      ],
      quiz: [
        { q: 'Which V8 component first runs your function and gathers type feedback?', opts: ['Ignition (the interpreter)', 'TurboFan', 'The Scavenger', 'libuv'], a: 0, why: 'Ignition compiles to bytecode and interprets it while collecting feedback. Higher tiers (Sparkplug, Maglev, TurboFan) compile hot code later.' },
        { q: 'Which change gives an object a <b>different</b> hidden class from objects made by the same factory?', opts: ['Changing a property’s value from 1 to 2', 'Reading a property', 'Passing it to a function', 'Adding a new property after creation'], a: 3, why: 'Hidden classes describe layout (which properties, in which order). Changing values doesn’t change the layout; adding or deleting properties does.' },
        { q: 'Why is the young generation collected so cheaply?', opts: ['It is never collected', 'Most new objects die young, so the Scavenger only copies the few survivors', 'It uses reference counting', 'It runs on the GPU'], a: 1, why: 'Scavenging cost is proportional to live objects, and most short-lived allocations are already dead by the next scavenge.' },
        { q: 'A 200 MB <code>Buffer</code> mostly shows up in which <code>process.memoryUsage()</code> fields?', opts: ['heapUsed only', 'heapTotal only', 'external, arrayBuffers and rss', 'None — buffers are free'], a: 2, why: 'Buffer bytes are allocated outside the V8 heap, so they count as external/arrayBuffers and in the process RSS.' },
        { q: 'Your service runs in a container with a 1 GB limit. A sensible <code>--max-old-space-size</code>?', opts: ['4096', '1024', '64', 'About 768'], a: 3, why: 'Leave headroom (~25%) for buffers, native memory, code and stacks, so V8 hits its own limit before the kernel OOM-kills the process.' },
        { q: 'Memory grows steadily and a heap snapshot comparison shows thousands of new closures retained by an EventEmitter. Likely cause?', opts: ['A listener added per request and never removed', 'V8 bug', 'Too small a thread pool', 'Strings are immutable'], a: 0, why: 'Each listener’s closure keeps its captured variables alive. Remove listeners when the request ends.' },
      ],
      keywords: ['V8', 'Ignition', 'TurboFan', 'deoptimisation', 'hidden class', 'inline cache', 'new space', 'old space', 'Scavenge', 'Mark-Sweep-Compact', 'heap snapshot', '--max-old-space-size'],
      docs: [
        ['process.memoryUsage()', 'https://nodejs.org/api/process.html#processmemoryusage'],
        ['node:v8 module', 'https://nodejs.org/api/v8.html'],
        ['V8 blog: Fast properties in V8', 'https://v8.dev/blog/fast-properties'],
        ['V8 blog: Trash talk — the Orinoco garbage collector', 'https://v8.dev/blog/trash-talk'],
        ['V8 blog: Maglev', 'https://v8.dev/blog/maglev'],
        ['Node.js: Using heap snapshots', 'https://nodejs.org/en/learn/diagnostics/memory/using-heap-snapshot'],
      ],
      related: ['architecture', 'profiling', 'events', 'buffers', 'perf-tuning'],
    },

    // ───────────────────────────── blocking-loop ─────────────────────────────

    {
      id: 'blocking-loop',
      stage: 'internals',
      level: 2,
      e: '🧊',
      title: 'Blocking the event loop (and how not to)',
      one: 'While any JavaScript runs, nothing else in your process can — no other request, timer or I/O callback — so one slow synchronous task freezes every user at once.',
      why: 'This is the #1 cause of “Node is slow” in production. A single endpoint that parses a 50 MB JSON body, hashes a password synchronously or runs an unlucky regex can push every other request’s latency to seconds, make health checks fail, and get your pods restarted. It’s also a security issue: a ReDoS input can take down a server with one request.',
      analogy: { e: '🚦', t: 'A single-lane bridge. Cars cross quickly one at a time, so traffic flows. But if one truck breaks down halfway across (a long synchronous task), the queue behind it grows on both sides — it doesn’t matter how fast the other cars are.' },
      sections: [
        {
          h: 'What blocking looks like',
          p: '<p>A timer can’t fire, and a request can’t be accepted, while JavaScript is running. The event loop only moves on when the current callback returns.</p>',
          code: `// late.js — a timer can't fire while JavaScript is busy
const start = Date.now();
setTimeout(() => {
  const waited = Date.now() - start;
  console.log(\`timer wanted 10 ms, fired after ~\${Math.round(waited / 100) * 100} ms\`);
}, 10);

// simulate a "slow request": 500 ms of synchronous CPU work
const end = Date.now() + 500;
while (Date.now() < end) {}          // nothing else can run during this loop
console.log('busy loop finished');`,
          out: `busy loop finished
timer wanted 10 ms, fired after ~500 ms`,
        },
        {
          h: 'One slow request freezes everyone',
          p: '<p>Here is the same effect in a real HTTP server. <code>/report</code> does a second of CPU work on the main thread. While it runs, a <code>/health</code> request that normally takes 1 ms has to wait.</p>',
          code: `// server.js — one slow request freezes everyone
const http = require('node:http');

function fib(n) { return n < 2 ? n : fib(n - 1) + fib(n - 2); }  // CPU-heavy on purpose

http.createServer((req, res) => {
  if (req.url === '/report') {
    const result = fib(40);                 // ~1 s of pure CPU on the main thread
    return res.end(\`report ready: \${result}\\n\`);
  }
  res.end('ok\\n');                          // /health should take ~1 ms
}).listen(3000, () => console.log('listening on :3000'));`,
          tip: '<p>Try it in a second terminal:</p><p><code>curl -s -o /dev/null -w "report %{time_total}s\\n" localhost:3000/report &amp; sleep 0.05; curl -s -o /dev/null -w "health %{time_total}s\\n" localhost:3000/health</code></p><p>On my machine: <code>report 1.00s</code>, <code>health 0.95s</code>. The health check waited almost the whole second — in Kubernetes that is how a busy pod fails its liveness probe and gets restarted.</p>',
        },
        {
          h: 'The usual suspects',
          p: '<ul><li><b>Sync APIs in request handlers</b>: <code>fs.readFileSync</code>, <code>crypto.pbkdf2Sync</code>/<code>scryptSync</code>, <code>zlib.gzipSync</code>, <code>child_process.execSync</code>. Fine at startup, deadly per request.</li><li><b>Huge JSON</b>: <code>JSON.parse</code> and <code>JSON.stringify</code> are synchronous and roughly linear in size. A 50 MB payload can take hundreds of milliseconds. Limit body sizes (<code>express.json({ limit: \'1mb\' })</code>).</li><li><b>Catastrophic-backtracking regex (ReDoS)</b>: nested quantifiers like <code>(a+)+</code> or <code>(\\w+\\s?)*</code> can take exponential time on almost-matching input.</li><li><b>Big loops and sorts</b>: sorting a million-row array, building a huge CSV in memory, nested loops over large lists (O(n²)).</li><li><b>Endless microtasks</b>: a promise chain or <code>process.nextTick</code> that keeps scheduling itself starves the loop just like a <code>while</code> loop.</li></ul>',
          code: `// redos.js — "words separated by single spaces"… with a nested quantifier
const displayName = /^(\\w+\\s?)*$/;

for (const n of [20, 24, 26, 28]) {
  const input = 'a'.repeat(n) + '!';          // the '!' makes it fail at the very end
  const t0 = performance.now();
  displayName.test(input);                    // tries every way to split the a's
  console.log(\`\${n + 1} chars: \${Math.round(performance.now() - t0)} ms\`);
}`,
          out: `21 chars: 44 ms
25 chars: 99 ms
27 chars: 398 ms
29 chars: 1598 ms`,
          tip: 'Every 2 extra characters roughly <b>quadruple</b> the time — 40 characters would take hours. Fixes: avoid nested quantifiers (<code>/^\\w+( \\w+)*$/</code> matches the same strings safely), cap input length before matching, and lint for unsafe regexes. Timings vary by machine; the growth rate is what matters.',
        },
        {
          h: 'Measure it: event-loop delay and utilization',
          p: '<p>You can’t fix what you don’t measure. <code>node:perf_hooks</code> gives you two production-grade signals:</p><ul><li><b><code>monitorEventLoopDelay()</code></b> — a histogram of how late the loop is compared to when it should have run. Healthy services have p99 delays of a few ms; hundreds of ms means something is blocking.</li><li><b><code>performance.eventLoopUtilization()</code></b> (ELU) — the fraction of time the loop was busy running code rather than idle waiting for I/O. ELU near 100% means the process is CPU-saturated, even if the machine has idle cores.</li></ul>',
          code: `// eld.js — measure event-loop delay and utilization
const { monitorEventLoopDelay, performance } = require('node:perf_hooks');

const h = monitorEventLoopDelay({ resolution: 10 }); // sample every 10 ms
h.enable();
const elu1 = performance.eventLoopUtilization();

// block the loop 3 times for 200 ms, with idle gaps in between
let n = 0;
const t = setInterval(() => {
  const end = Date.now() + 200;
  while (Date.now() < end) {}
  if (++n === 3) {
    clearInterval(t);
    setTimeout(report, 100);
  }
}, 100);

function report() {
  h.disable();
  const ms = (ns) => (ns / 1e6).toFixed(0) + ' ms';
  console.log('p50 delay:', ms(h.percentile(50)));
  console.log('p99 delay:', ms(h.percentile(99)));
  console.log('max delay:', ms(h.max));
  const elu = performance.eventLoopUtilization(elu1);
  console.log('utilization:', (elu.utilization * 100).toFixed(0) + '%');
}`,
          out: `p50 delay: 11 ms
p99 delay: 203 ms
max delay: 203 ms
utilization: 75%`,
          tip: 'Values are in <b>nanoseconds</b> and include the sampling resolution (that’s why p50 is ~11 ms, not 0). In production, export p99 delay and ELU as metrics every 10–30 s and call <code>h.reset()</code> after each export.',
        },
        {
          h: 'Fix 1: break the work into chunks',
          p: '<p>If the work must stay on the main thread, split it into pieces and <b>yield to the event loop</b> between pieces with <code>setImmediate</code>. Each piece is short, so other requests get a turn. The total time goes up slightly; the worst-case latency for everyone else drops dramatically.</p>',
          code: `// chunk.mjs — same work, two ways: one big block vs. chunks that yield
import { setImmediate as yieldToLoop } from 'node:timers/promises';

const rows = Array.from({ length: 5_000_000 }, (_, i) => i % 97);

function sumBlocking(rows) {
  let total = 0;
  for (const r of rows) total += r;
  return total;
}

async function sumChunked(rows, size = 250_000) {
  let total = 0;
  for (let i = 0; i < rows.length; i += size) {
    const end = Math.min(i + size, rows.length);
    for (let j = i; j < end; j++) total += rows[j];
    await yieldToLoop();               // let timers, I/O and other requests run
  }
  return total;
}

for (const [name, fn] of [['blocking', sumBlocking], ['chunked', sumChunked]]) {
  let ticks = 0;
  const heartbeat = setInterval(() => ticks++, 1);   // stands in for "other requests"
  await new Promise((r) => setTimeout(r, 5));         // let the interval start
  ticks = 0;
  const total = await fn(rows);
  clearInterval(heartbeat);
  console.log(\`\${name.padEnd(8)} total=\${total}  other work ran: \${ticks > 0 ? 'yes' : 'NO'}\`);
}`,
          lang: 'mjs',
          out: `blocking total=239998879  other work ran: NO
chunked  total=239998879  other work ran: yes`,
          tip: 'Yield with <code>setImmediate</code>, not <code>process.nextTick</code> or <code>await Promise.resolve()</code> — those run <b>before</b> the loop moves on, so they don’t let I/O in.',
        },
        {
          h: 'Fix 2: move the work somewhere else',
          p: '<ul><li><b>Use the async version</b>: <code>fs.promises</code> instead of <code>readFileSync</code>, <code>crypto.scrypt</code> instead of <code>scryptSync</code>, <code>zlib.gzip</code>/streams instead of <code>gzipSync</code>. The work moves to the thread pool.</li><li><b>Worker threads</b> for CPU-heavy JavaScript (image resizing in JS, PDF generation, big JSON transforms) — ideally a pool such as <b>piscina</b>.</li><li><b>Stream instead of loading</b>: process large files and responses chunk by chunk; for huge JSON use NDJSON (one JSON object per line) or a streaming parser package, so no single <code>JSON.parse</code> call is enormous.</li><li><b>Out of the process</b>: push slow jobs (reports, exports, video) to a queue (e.g. BullMQ on Redis, SQS) and process them in a separate worker service; respond <code>202 Accepted</code> with a job id.</li><li><b>Limit inputs</b>: max body size, max array length, max regex input length, pagination. Most blocking bugs in production are “someone sent a bigger input than we tested”.</li></ul>',
          tip: 'The official guide “Don’t Block the Event Loop (or the Worker Pool)” on nodejs.org is short and worth reading in full — it’s linked below.',
        },
      ],
      widget: 'blocking',
      gotchas: [
        '<code>async</code> doesn’t make code non-blocking. An <code>async function</code> with a big synchronous loop inside still blocks the loop for the whole loop.',
        'Wrapping CPU work in <code>new Promise(...)</code> doesn’t move it off the main thread; the executor runs synchronously.',
        '<code>process.nextTick</code> and promise microtasks run before the loop continues — a recursive chain of them starves I/O just like a <code>while</code> loop.',
        'Unbounded user input is the real culprit: <code>JSON.parse</code> on a 100 KB body is fine, on a 100 MB body it blocks. Always set body size limits.',
        'ReDoS regexes often look innocent — email, URL or “name” validators with nested <code>+</code>/<code>*</code>. Test validators against long almost-matching strings.',
        'Average latency hides blocking. Look at p99 latency and event-loop delay; one 2-second block per minute barely moves the average.',
      ],
      tryit: [
        { task: 'Run the demo server, hit <code>/report</code> and <code>/health</code> at the same time, and confirm <code>/health</code> waits.', sol: `# terminal 1
node server.js
# terminal 2
curl -s localhost:3000/report & sleep 0.05; time curl -s localhost:3000/health`, lang: 'sh' },
        { task: 'Fix the <code>/report</code> route by moving <code>fib(40)</code> into a worker thread, so <code>/health</code> answers instantly.', hint: 'Use <code>new Worker(code, { eval: true, workerData })</code> and resolve a promise on the <code>message</code> event.', sol: `const http = require('node:http');
const { Worker } = require('node:worker_threads');

const fibInWorker = (n) => new Promise((resolve, reject) => {
  const w = new Worker(\`
    const { parentPort, workerData } = require('node:worker_threads');
    const fib = (n) => n < 2 ? n : fib(n - 1) + fib(n - 2);
    parentPort.postMessage(fib(workerData));
  \`, { eval: true, workerData: n });
  w.once('message', resolve);
  w.once('error', reject);
});

http.createServer(async (req, res) => {
  if (req.url === '/report') return res.end(\`report ready: \${await fibInWorker(40)}\\n\`);
  res.end('ok\\n');
}).listen(3000);` },
        { task: 'Add an event-loop delay monitor to any server that logs the p99 delay every 5 seconds and resets the histogram.', sol: `const { monitorEventLoopDelay } = require('node:perf_hooks');
const h = monitorEventLoopDelay({ resolution: 20 });
h.enable();
setInterval(() => {
  console.log('event loop p99 delay', (h.percentile(99) / 1e6).toFixed(1), 'ms');
  h.reset();
}, 5000).unref();   // unref: don't keep the process alive just for this` },
        { task: 'Rewrite the dangerous regex <code>/^(\\w+\\s?)*$/</code> into a safe one that accepts the same “words separated by single spaces” input, and time it on 100,000 characters.', sol: `const safe = /^\\w+( \\w+)*$/;
const input = 'a'.repeat(100_000) + '!';
const t0 = performance.now();
console.log(safe.test(input), (performance.now() - t0).toFixed(1), 'ms');  // false, ~1 ms` },
      ],
      quiz: [
        { q: 'A route handler calls <code>crypto.pbkdf2Sync</code> taking 300 ms. Under 10 concurrent logins, what happens to a simple <code>/health</code> request?', opts: ['Unaffected — it runs on another thread', 'It may wait up to ~3 s, because each hash blocks the main thread in turn', 'It fails immediately with an error', 'Node spawns more threads automatically'], a: 1, why: 'Sync crypto runs on the main thread. Ten 300 ms hashes run back to back, and every other request waits behind them.' },
        { q: 'Which of these does <b>not</b> block the event loop?', opts: ['JSON.parse of a 80 MB string', 'Sorting 5 million numbers', 'A regex with catastrophic backtracking', 'fs.promises.readFile of an 80 MB file'], a: 3, why: 'The async file read happens on the thread pool. The others are synchronous JS work on the main thread.' },
        { q: 'You split work into chunks. Which call between chunks actually lets pending I/O callbacks run?', opts: ['process.nextTick', 'await Promise.resolve()', 'setImmediate (or timers/promises setImmediate)', 'queueMicrotask'], a: 2, why: 'nextTick and microtasks run before the loop proceeds. setImmediate schedules the next chunk for the check phase, after the poll phase has handled I/O.' },
        { q: 'What does <code>performance.eventLoopUtilization()</code> close to 1.0 tell you?', opts: ['The main thread is busy running code almost all the time — the process is CPU-bound', 'The loop is idle most of the time', 'The thread pool is full', 'Memory is almost exhausted'], a: 0, why: 'ELU is the ratio of time the loop spent active vs. idle. Near 100% means no spare capacity on the main thread.' },
        { q: 'Why can a single HTTP request take down a Node server through ReDoS?', opts: ['Regexes run on the thread pool and exhaust it', 'Regexes leak memory', 'A crafted input makes a vulnerable regex backtrack exponentially, blocking the main thread for minutes', 'V8 crashes on long strings'], a: 2, why: 'Regex matching is synchronous JS work. Exponential backtracking blocks the single main thread, so every other request waits.' },
        { q: 'A report endpoint takes 20 s of CPU. What is the most robust production design?', opts: ['Queue a job, process it in a separate worker service or worker thread, and return 202 with a job id', 'Make the handler async', 'Wrap it in a Promise', 'Increase UV_THREADPOOL_SIZE'], a: 0, why: 'Long CPU work should leave the request path entirely. async/Promise wrappers don’t move work off the main thread, and the pool only runs native tasks.' },
      ],
      keywords: ['blocking', 'event-loop delay', 'monitorEventLoopDelay', 'event loop utilization', 'ReDoS', 'catastrophic backtracking', 'setImmediate', 'chunking', 'worker threads', 'job queue', 'body size limit'],
      docs: [
        ['Don’t Block the Event Loop (or the Worker Pool)', 'https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop'],
        ['perf_hooks: monitorEventLoopDelay', 'https://nodejs.org/api/perf_hooks.html#perf_hooksmonitoreventloopdelayoptions'],
        ['perf_hooks: eventLoopUtilization', 'https://nodejs.org/api/perf_hooks.html#performanceeventlooputilizationutilization1-utilization2'],
        ['OWASP: Regular expression Denial of Service', 'https://owasp.org/www-community/attacks/Regular_expression_Denial_of_Service_-_ReDoS'],
      ],
      related: ['event-loop', 'blocking-vs-nonblocking', 'worker-threads', 'libuv-threadpool', 'profiling'],
    },

    // ───────────────────────────── worker-threads ─────────────────────────────

    {
      id: 'worker-threads',
      stage: 'internals',
      level: 3,
      e: '👷',
      title: 'worker_threads: real parallel JavaScript',
      one: '<code>worker_threads</code> runs JavaScript in parallel on other threads — each worker has its own V8 isolate and event loop — and talks to the main thread by message passing or shared memory.',
      why: 'When you genuinely need CPU in JavaScript — resizing images with a JS library, parsing huge files, generating PDFs, running a template engine on big inputs — doing it on the main thread freezes your server. Workers let you use all your cores from one process without blocking requests. Used wrongly (a new worker per request, giant messages copied back and forth) they make things slower.',
      analogy: { e: '🏢', t: 'Workers are colleagues in separate offices. Each has their own desk and notes (own heap and event loop). You can’t read each other’s notes; you send memos (postMessage) that get photocopied. If you both need to work on the same whiteboard, you put one in the corridor (SharedArrayBuffer) and agree on rules for who writes when (Atomics).' },
      sections: [
        {
          h: 'Your first worker',
          p: '<p>The key pieces from <code>node:worker_threads</code>:</p><ul><li><code>new Worker(file, { workerData })</code> — start a worker from a file (path or <code>URL</code>); <code>workerData</code> is cloned into it.</li><li><code>isMainThread</code> — <code>true</code> in the main thread, <code>false</code> inside a worker. Lets one file play both roles.</li><li><code>parentPort</code> — inside the worker, the channel back to the parent: <code>parentPort.postMessage()</code> / <code>parentPort.on(\'message\')</code>.</li><li>Events on the <code>Worker</code> object: <code>message</code>, <code>error</code> (uncaught exception in the worker), <code>exit</code>.</li></ul>',
          code: `// fib-worker.mjs — one file that acts as both main thread and worker
import { Worker, isMainThread, parentPort, workerData, threadId } from 'node:worker_threads';

function fib(n) { return n < 2 ? n : fib(n - 1) + fib(n - 2); }

if (isMainThread) {
  console.log('main thread, threadId =', threadId);
  const worker = new Worker(new URL(import.meta.url), { workerData: { n: 35 } });
  worker.on('message', (msg) => console.log('main got:', msg));
  worker.on('error', (err) => console.error('worker crashed:', err));
  worker.on('exit', (code) => console.log('worker exited with code', code));
  console.log('main thread is still free while the worker computes');
} else {
  const result = fib(workerData.n);
  parentPort.postMessage({ n: workerData.n, result, from: threadId });
}`,
          lang: 'mjs',
          out: `main thread, threadId = 0
main thread is still free while the worker computes
main got: { n: 35, result: 9227465, from: 1 }
worker exited with code 0`,
          tip: 'A worker exits on its own when its event loop has nothing left to do. Call <code>worker.terminate()</code> to stop one early, and always listen for <code>error</code> — an uncaught exception in a worker doesn’t crash the main thread, but it does kill that worker.',
        },
        {
          h: 'postMessage and the structured clone algorithm',
          p: '<p>Messages are <b>copied</b> with the <b>structured clone</b> algorithm (the same one behind the global <code>structuredClone()</code>). It handles much more than JSON — <code>Date</code>, <code>Map</code>, <code>Set</code>, <code>RegExp</code>, typed arrays, <code>Error</code>s, nested and circular objects — but:</p><ul><li><b>functions</b> can’t be sent (throws <code>DataCloneError</code>),</li><li><b>class instances</b> arrive as plain objects — their prototype and methods are lost,</li><li>copying is O(size): sending a 100 MB object costs real time on <b>both</b> threads.</li></ul>',
          code: `// clone.js — what survives structured clone?
class Order { constructor(id) { this.id = id; } total() { return 42; } }

const copy = structuredClone({
  when: new Date('2026-01-01T00:00:00Z'),
  tags: new Set(['vip']),
  prices: new Map([['sku-1', 9.99]]),
  order: new Order(7),
});
console.log(copy.when instanceof Date, copy.tags.has('vip'), copy.prices.get('sku-1'));
console.log(copy.order, copy.order instanceof Order);   // prototype is lost

try {
  structuredClone({ onDone: () => {} });
} catch (err) {
  console.log(err.name + ':', err.message);
}`,
          out: `true true 9.99
{ id: 7 } false
DataCloneError: () => {} could not be cloned.`,
        },
        {
          h: 'Transferring instead of copying',
          p: '<p>For big binary data, pass a <b>transferList</b>: <code>postMessage(value, [arrayBuffer])</code>. Ownership of the memory <b>moves</b> to the other thread instantly, with no copy. The sender’s <code>ArrayBuffer</code> becomes <b>detached</b> (length 0) — you can’t use it any more.</p>',
          code: `// transfer.mjs — copy vs transfer an ArrayBuffer
import { Worker } from 'node:worker_threads';

const worker = new Worker(\`
  const { parentPort } = require('node:worker_threads');
  parentPort.on('message', (buf) => {
    parentPort.postMessage('worker received ' + buf.byteLength + ' bytes');
  });
\`, { eval: true });

const copied = new ArrayBuffer(8 * 1024 * 1024);
worker.postMessage(copied);                 // structured clone: a COPY is sent
console.log('after copy, main still has', copied.byteLength, 'bytes');

const moved = new ArrayBuffer(8 * 1024 * 1024);
worker.postMessage(moved, [moved]);         // transferList: ownership MOVES
console.log('after transfer, main has', moved.byteLength, 'bytes');

let replies = 0;
worker.on('message', (m) => {
  console.log(m);
  if (++replies === 2) worker.terminate();
});`,
          lang: 'mjs',
          out: `after copy, main still has 8388608 bytes
after transfer, main has 0 bytes
worker received 8388608 bytes
worker received 8388608 bytes`,
          tip: 'Careful with Node <code>Buffer</code>s: small ones are often slices of a shared internal pool, so transferring <code>buf.buffer</code> could hand over (and detach) memory other buffers use. Transfer an <code>ArrayBuffer</code> you created yourself, or <code>Buffer.alloc()</code> (not <code>allocUnsafe</code>) output.',
        },
        {
          h: 'SharedArrayBuffer and Atomics',
          p: '<p>A <code>SharedArrayBuffer</code> is <b>shared</b>, not copied: every thread that receives it sees the same bytes. That’s powerful and dangerous — two threads doing <code>counter[0]++</code> at once can lose updates (read-modify-write race). <code>Atomics</code> gives you indivisible operations (<code>add</code>, <code>load</code>, <code>store</code>, <code>compareExchange</code>) plus <code>Atomics.wait</code>/<code>notify</code> for blocking coordination.</p>',
          code: `// sab.mjs — 4 workers increment one shared counter safely
import { Worker } from 'node:worker_threads';

const shared = new SharedArrayBuffer(4);         // 4 bytes = one Int32
const counter = new Int32Array(shared);

const code = \`
  const { workerData } = require('node:worker_threads');
  const counter = new Int32Array(workerData);
  for (let i = 0; i < 100_000; i++) Atomics.add(counter, 0, 1);
\`;

const workers = Array.from({ length: 4 }, () =>
  new Worker(code, { eval: true, workerData: shared }));   // SAB is shared, not copied

await Promise.all(workers.map((w) => new Promise((r) => w.on('exit', r))));
console.log('final count:', Atomics.load(counter, 0));`,
          lang: 'mjs',
          out: `final count: 400000`,
          tip: 'Replace <code>Atomics.add(counter, 0, 1)</code> with <code>counter[0]++</code> and the result changes every run (I got 316532 and 343534) — lost updates. Shared memory is for numeric buffers and hot paths; for most apps, message passing is simpler and safe.',
        },
        {
          h: 'Worker pools: don’t spawn per request',
          p: '<p>Starting a worker is not free: a new V8 isolate, a new event loop, loading your modules again. On a laptop an empty worker takes around <b>15–20 ms</b> to start and several MB of memory — far more if it imports a big library. For per-request work, keep a <b>pool</b> of long-lived workers and send them tasks.</p><p><b>piscina</b> is the standard pool library (maintained by Node core contributors): it queues tasks, sizes the pool, and handles errors and cancellation.</p>',
          code: `// hash-worker.mjs — runs inside a pool thread
import { scryptSync } from 'node:crypto';
export default function ({ password, salt }) {
  return scryptSync(password, salt, 64).toString('hex');   // sync is fine HERE: we're off the main thread
}

// main.mjs — a reusable pool of worker threads   (npm i piscina)
import { Piscina } from 'piscina';
import { availableParallelism } from 'node:os';

const pool = new Piscina({
  filename: new URL('./hash-worker.mjs', import.meta.url).href,
  maxThreads: availableParallelism(),
});

const hashes = await Promise.all(
  ['alice', 'bob', 'carol'].map((u) => pool.run({ password: \`pw-\${u}\`, salt: u })),
);
console.log(hashes.map((h) => h.slice(0, 16)));
await pool.destroy();`,
          lang: 'mjs',
          tip: 'Worker threads share the process’s single libuv thread pool and memory limit. Size the pool near the number of cores; more workers than cores just time-slice the CPU.',
        },
        {
          h: 'Workers vs child processes vs cluster',
          p: '<table class="cmp-table"><tr><th></th><th><code>worker_threads</code></th><th><code>child_process</code></th><th><code>cluster</code></th></tr><tr><td>What it is</td><td>Threads in the same process, separate V8 isolates</td><td>A separate OS process (any program)</td><td>N copies of your Node server sharing a port</td></tr><tr><td>Best for</td><td>CPU-heavy JS tasks inside one service</td><td>Running other programs (ffmpeg, git, Python), strong isolation</td><td>Using all cores for an HTTP server on one machine</td></tr><tr><td>Communication</td><td>Fast messages, transfer, shared memory</td><td>stdio pipes or IPC (slower, serialised)</td><td>IPC to the primary; no shared memory</td></tr><tr><td>Crash impact</td><td>Worker dies; a native crash can kill the process</td><td>Only the child dies</td><td>Only that worker process dies</td></tr><tr><td>Start cost</td><td>~tens of ms, a few MB</td><td>~tens to hundreds of ms, tens of MB</td><td>Same as child processes</td></tr></table><p><b>Don’t</b> use workers for I/O: Node is already asynchronous for files and network, so a worker just adds overhead.</p>',
        },
      ],
      gotchas: [
        'Workers don’t share JS objects or module state. Each worker loads its own copy of every module — a module-level cache in the main thread is invisible to workers.',
        'Class instances lose their prototype when posted; send plain data and rebuild objects on the other side.',
        'Transferring an <code>ArrayBuffer</code> detaches it in the sender. Code that touches it afterwards sees a zero-length buffer, not an error.',
        'Spawning a worker per request adds tens of milliseconds and memory per call. Use a pool (piscina) for request-level work.',
        '<code>Atomics.wait</code> blocks the calling thread. Calling it on the main thread freezes your event loop — use it only inside workers.',
        'An unhandled exception in a worker emits <code>error</code> on the <code>Worker</code> object. Without a listener it becomes an uncaught exception in the main thread.',
      ],
      tryit: [
        { task: 'Move a CPU-heavy function (count primes below 5 million) into a worker started from a separate file, and print the result from the main thread.', sol: `// primes-worker.mjs
import { parentPort, workerData } from 'node:worker_threads';
let count = 0;
for (let n = 2; n < workerData.limit; n++) {
  let prime = true;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
  if (prime) count++;
}
parentPort.postMessage(count);

// main.mjs
import { Worker } from 'node:worker_threads';
const w = new Worker(new URL('./primes-worker.mjs', import.meta.url), { workerData: { limit: 5_000_000 } });
w.on('message', (n) => console.log('primes:', n));   // 348513`, lang: 'mjs' },
        { task: 'Wrap a worker in a promise-returning helper <code>runInWorker(file, data)</code> that resolves on the first message and rejects on error or a non-zero exit.', sol: `import { Worker } from 'node:worker_threads';
export function runInWorker(file, data) {
  return new Promise((resolve, reject) => {
    const w = new Worker(file, { workerData: data });
    w.once('message', resolve);
    w.once('error', reject);
    w.once('exit', (code) => { if (code !== 0) reject(new Error(\`worker exited with \${code}\`)); });
  });
}`, lang: 'mjs' },
        { task: 'Measure how long it takes to start an empty worker and get its first message.', sol: `import { Worker } from 'node:worker_threads';
const t0 = performance.now();
const w = new Worker(\`require('node:worker_threads').parentPort.postMessage('ready')\`, { eval: true });
w.once('message', () => {
  console.log('worker ready after', (performance.now() - t0).toFixed(1), 'ms');  // ~15–20 ms on a laptop
  w.terminate();
});`, lang: 'mjs' },
        { task: 'Break the shared counter: replace <code>Atomics.add</code> with <code>counter[0]++</code>, run it a few times, and explain the result.', sol: `// each ++ is read → add → write; two threads can read the same old value
// and both write old+1, so one increment is lost. Results vary per run (< 400000).
for (let i = 0; i < 100_000; i++) counter[0]++;` },
      ],
      quiz: [
        { q: 'What does each worker thread have of its own?', opts: ['Nothing — it shares the main thread’s heap', 'Its own libuv thread pool', 'Its own process id', 'Its own V8 isolate (heap) and event loop'], a: 3, why: 'Workers run in the same process (same pid, same libuv pool) but each has a separate V8 isolate and event loop.' },
        { q: 'You <code>postMessage</code> an instance of <code>class Invoice</code>. What arrives?', opts: ['The same object by reference', 'A plain object with its own data properties, no Invoice methods', 'A DataCloneError', 'A JSON string'], a: 1, why: 'Structured clone copies own data properties; prototypes (and therefore methods) are not preserved.' },
        { q: 'After <code>worker.postMessage(buf, [buf])</code> with an ArrayBuffer, what is <code>buf.byteLength</code> in the sender?', opts: ['Unchanged', 'It throws', '0 — the buffer was detached by the transfer', 'Half the original'], a: 2, why: 'Transferring moves ownership; the sender’s ArrayBuffer is detached and has length 0.' },
        { q: 'Why use <code>Atomics.add</code> rather than <code>arr[0]++</code> on a SharedArrayBuffer view?', opts: ['It is shorter', 'Typed arrays don’t support ++', 'Atomics is required by Node to share memory at all', '<code>++</code> is a separate read and write, so concurrent threads can lose updates'], a: 3, why: 'Atomics operations are indivisible. A plain ++ is read-modify-write and races between threads.' },
        { q: 'An Express route must resize uploaded images using a pure-JS library. Best approach?', opts: ['Send jobs to a fixed pool of workers (e.g. piscina)', 'Do it in the handler — Node is async', 'Spawn a new Worker per request', 'Use cluster with one worker per image'], a: 0, why: 'CPU work belongs off the main thread, and a pool avoids paying the worker start-up cost on every request.' },
        { q: 'Which task is the <b>worst</b> fit for worker_threads?', opts: ['Hashing many files with a JS implementation', 'Making 1,000 concurrent HTTP requests to an API', 'Parsing a 500 MB CSV', 'Rendering large Markdown documents to HTML'], a: 1, why: 'Network I/O is already non-blocking on the main thread. Workers help with CPU-bound work, not waiting on I/O.' },
      ],
      keywords: ['worker_threads', 'Worker', 'isMainThread', 'parentPort', 'workerData', 'postMessage', 'structured clone', 'transferList', 'SharedArrayBuffer', 'Atomics', 'piscina', 'worker pool'],
      docs: [
        ['Worker threads', 'https://nodejs.org/api/worker_threads.html'],
        ['MDN: structuredClone()', 'https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone'],
        ['MDN: Atomics', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Atomics'],
        ['piscina', 'https://github.com/piscinajs/piscina'],
      ],
      related: ['blocking-loop', 'cluster', 'child-process', 'libuv-threadpool', 'scaling'],
    },

    // ───────────────────────────── cluster ─────────────────────────────

    {
      id: 'cluster',
      stage: 'internals',
      level: 2,
      e: '🐝',
      title: 'cluster and using every CPU core',
      one: '<code>node:cluster</code> forks several copies of your server that share one port, so a single machine can use all its cores — but today one process per container behind a load balancer is usually the simpler default.',
      why: 'One Node process runs your JavaScript on one core. On an 8-core VM you’re leaving 7 idle unless you run more processes. How you do that — <code>cluster</code>, PM2, or many containers — affects deploys, crash recovery, WebSockets and where state can live. Getting it wrong shows up as “logins randomly fail” (in-memory sessions) or “WebSocket connections drop” (no sticky sessions).',
      analogy: { e: '🏪', t: 'A supermarket opening more checkout lanes. The manager at the entrance (the primary) sends each new customer to the next free cashier (a worker). Cashiers don’t share their cash drawers — if a customer’s loyalty points live in one cashier’s drawer, the next cashier can’t see them. That’s why the points belong in the central system (Redis or a database).' },
      sections: [
        {
          h: 'The primary/worker model',
          p: '<p>When you start a cluster app, the first process is the <b>primary</b> (formerly “master”). It calls <code>cluster.fork()</code> to start <b>worker</b> processes — full copies of your program with their own memory, event loop and pid. Workers call <code>server.listen(3000)</code> as usual, but the port is actually owned by the primary, which hands connections to workers.</p>',
          code: `// cluster.mjs — one primary, N workers, all sharing port 3000
import cluster from 'node:cluster';
import http from 'node:http';
import { availableParallelism } from 'node:os';

if (cluster.isPrimary) {
  const n = Math.min(availableParallelism(), 4);
  console.log(\`primary \${process.pid} forking \${n} workers\`);
  for (let i = 0; i < n; i++) cluster.fork();

  cluster.on('exit', (worker, code, signal) => {
    console.log(\`worker \${worker.process.pid} died (\${signal || code}); starting a new one\`);
    cluster.fork();                       // keep capacity up
  });
} else {
  http.createServer((req, res) => {
    if (req.url === '/crash') process.exit(1);   // simulate a crash
    res.end(\`handled by worker \${process.pid}\\n\`);
  }).listen(3000);
  console.log(\`worker \${process.pid} listening\`);
}`,
          lang: 'mjs',
          tip: '<p>A run on my machine (pids will differ):</p><p><code>curl localhost:3000</code> five times → <code>handled by worker 86837</code>, <code>…86836</code>, <code>…86838</code>, <code>…86839</code>, <code>…86837</code> — requests rotate across workers. After <code>curl localhost:3000/crash</code> the primary logs <code>worker 86836 died (1); starting a new one</code> and a fresh worker starts listening.</p>',
        },
        {
          h: 'How connections are distributed',
          p: '<ul><li><b>Round-robin</b> (<code>cluster.SCHED_RR</code>) — the default on every platform <b>except Windows</b>. The primary accepts each connection and passes it to the next worker in turn. Load spreads evenly.</li><li><b>OS-level</b> (<code>cluster.SCHED_NONE</code>) — the default on Windows. Workers accept connections from a shared socket and the OS decides who wins; in practice this can be very uneven.</li></ul><p>You can override it with <code>cluster.schedulingPolicy</code> (before the first fork) or the <code>NODE_CLUSTER_SCHED_POLICY</code> environment variable (<code>rr</code> or <code>none</code>).</p><p>Distribution is <b>per connection</b>, not per request. One client with a keep-alive connection sends all its requests to the same worker.</p>',
        },
        {
          h: 'Restarting dead workers (and not crash-looping)',
          p: '<p>A worker that crashes takes only its in-flight requests with it; the others keep serving. The primary should replace it — but carefully:</p><ul><li>Check <code>worker.exitedAfterDisconnect</code>: <code>true</code> means you shut it down on purpose (e.g. a rolling restart), so don’t respawn.</li><li>Add a backoff or a “too many restarts per minute” limit, otherwise a bug that crashes on boot will fork-bomb your CPU.</li><li>For zero-downtime code reloads: fork a new worker, wait for its <code>listening</code> event, then <code>oldWorker.disconnect()</code> so it finishes in-flight requests before exiting.</li></ul>',
          code: `// primary: respawn crashed workers, with a simple crash-loop guard
const restarts = [];
cluster.on('exit', (worker, code, signal) => {
  if (worker.exitedAfterDisconnect) return;           // intentional shutdown
  const now = Date.now();
  restarts.push(now);
  while (restarts.length && restarts[0] < now - 60_000) restarts.shift();
  if (restarts.length > 10) {
    console.error('workers crash-looping; giving up');
    process.exit(1);                                   // let the supervisor/orchestrator decide
  }
  cluster.fork();
});`,
          lang: 'mjs',
        },
        {
          h: 'State isn’t shared — put it in Redis or a database',
          p: '<p>Each worker is a separate process with its own memory. Anything you keep in a variable is <b>per worker</b>:</p><ul><li>In-memory <b>sessions</b> → a user logs in on worker A, the next request lands on worker B, and they’re “logged out”.</li><li>In-memory <b>rate limits</b> → each worker counts separately, so the real limit is N × your setting.</li><li>In-memory <b>caches</b> → N copies, N times the memory, and they disagree.</li><li><b>Scheduled jobs</b> (<code>setInterval</code> cron) → run N times.</li></ul><p>Move shared state to <b>Redis</b> or your database (sessions, rate-limit counters, caches, locks), or make it stateless (JWTs). This is the same rule you’ll need anyway once you run more than one machine.</p>',
        },
        {
          h: 'WebSockets and sticky sessions',
          p: '<p>A WebSocket is a single long-lived connection, so once established it stays on one worker — fine. Problems appear with protocols that use <b>several HTTP requests per session</b>, such as Socket.IO’s HTTP long-polling fallback: if request 2 hits a different worker than request 1, the handshake fails. The fix is <b>sticky sessions</b>: route a given client to the same worker every time (by IP hash or a cookie).</p><ul><li>With cluster: the Socket.IO project publishes <code>@socket.io/sticky</code> for this.</li><li>With containers: enable session affinity on the load balancer (nginx <code>ip_hash</code>, cookie-based affinity on cloud load balancers or Kubernetes ingress).</li><li>Either way, use a <b>pub/sub adapter</b> (e.g. Redis) so a message sent from worker A reaches sockets connected to worker B.</li></ul>',
        },
        {
          h: 'cluster vs PM2 vs many containers',
          p: '<table class="cmp-table"><tr><th></th><th><code>node:cluster</code></th><th>PM2 cluster mode</th><th>N containers + load balancer</th></tr><tr><td>Setup</td><td>Code in your app</td><td><code>pm2 start app.js -i max</code>, no code changes</td><td>Orchestrator config (Kubernetes, ECS, Fly, Cloud Run…)</td></tr><tr><td>Restarts</td><td>You write it</td><td>Built in, plus log handling and zero-downtime reload</td><td>Orchestrator restarts crashed containers</td></tr><tr><td>Scales past one machine</td><td>No</td><td>No</td><td><b>Yes</b></td></tr><tr><td>Metrics/health per process</td><td>Hard (one port)</td><td>PM2 dashboard</td><td>Native: each container has its own health check and metrics</td></tr><tr><td>Typical use</td><td>Single VM, no orchestrator</td><td>VMs managed by hand</td><td>Modern default</td></tr></table><p><b>Today’s default</b>: one Node process per container, sized to ~1 CPU, and let the platform run N replicas behind its load balancer. The orchestrator already does what <code>cluster</code> does (restarts, distribution, rolling deploys) — and does it across machines. Running <code>cluster</code> inside a Kubernetes pod adds a second supervisor that the first one can’t see.</p>',
        },
        {
          h: 'How many processes? os.availableParallelism()',
          p: '<p>Use <code>os.availableParallelism()</code> (Node 18.14+/19.4+) rather than <code>os.cpus().length</code>. It returns how many tasks the process can actually run in parallel and is the recommended way to size worker counts; <code>os.cpus()</code> builds a detailed array per CPU just to count it.</p><ul><li>Leave headroom: the libuv pool, GC threads and the OS also need CPU.</li><li>In containers, check what CPU limit you actually have. Depending on your platform and Node version, the reported count may be the host’s cores rather than your container’s quota — set the worker count explicitly from config when in doubt.</li></ul>',
          code: `node -p "require('node:os').availableParallelism()"    # e.g. 8`,
          lang: 'sh',
        },
      ],
      gotchas: [
        'In-memory sessions, rate limiters and caches silently break under cluster — each worker has its own copy. Use Redis or a database.',
        '<code>setInterval</code>-based cron jobs run once <b>per worker</b>. Run them only in the primary, in a dedicated process, or use a distributed lock.',
        'Round-robin is per <b>connection</b>. A load test from one keep-alive client can hammer a single worker.',
        'Respawning on every exit without a limit turns a startup bug into a fork bomb. Add a crash-loop guard.',
        'On Windows the default scheduling is left to the OS and can be very uneven.',
        '<code>cluster.isMaster</code> is the deprecated name — use <code>cluster.isPrimary</code>.',
        'Running cluster inside each Kubernetes pod hides crashes from the orchestrator and makes CPU limits confusing; prefer more pods.',
      ],
      tryit: [
        { task: 'Run the cluster example, curl it ten times, and count how many different pids answered.', sol: `# shell
node cluster.mjs &
for i in $(seq 10); do curl -s localhost:3000/; done | sort | uniq -c`, lang: 'sh' },
        { task: 'Add an in-memory visit counter to each worker and show that the counts disagree across requests.', sol: `let visits = 0;   // per worker!
http.createServer((req, res) => {
  visits++;
  res.end(\`worker \${process.pid}: visit #\${visits}\\n\`);
}).listen(3000);
// counts jump around: each worker has its own "visits"`, lang: 'mjs' },
        { task: 'Implement a rolling restart: on <code>SIGHUP</code>, replace each worker one at a time, waiting for the new one to be listening before disconnecting the old one.', sol: `process.on('SIGHUP', async () => {
  for (const old of Object.values(cluster.workers)) {
    const fresh = cluster.fork();
    await new Promise((r) => fresh.once('listening', r));
    old.disconnect();                    // finishes in-flight requests, then exits
    await new Promise((r) => old.once('exit', r));
  }
  console.log('rolling restart complete');
});`, lang: 'mjs' },
        { task: 'Start the same app with PM2 in cluster mode using all cores, then do a zero-downtime reload.', sol: `npx pm2 start server.js -i max --name api
npx pm2 reload api
npx pm2 logs api`, lang: 'sh' },
      ],
      quiz: [
        { q: 'In a Node cluster on Linux, who accepts incoming connections by default?', opts: ['Each worker independently via the OS', 'A separate load-balancer process Node starts', 'The libuv thread pool', 'The primary, which hands them to workers round-robin'], a: 3, why: 'SCHED_RR is the default on all platforms except Windows: the primary accepts and distributes connections in turn.' },
        { q: 'Users get logged out randomly after you enable cluster with 4 workers. Most likely cause?', opts: ['Cookies are too large', 'The event loop is blocked', 'Sessions are stored in worker memory, and requests hit different workers', 'Round-robin is broken'], a: 2, why: 'Each worker has its own memory. Store sessions in Redis/DB or use stateless tokens.' },
        { q: 'Why are sticky sessions needed for Socket.IO with a long-polling fallback behind several processes?', opts: ['The handshake spans multiple HTTP requests that must reach the same process', 'WebSockets need TLS', 'Socket.IO only works on one core', 'Sticky sessions make messages faster'], a: 0, why: 'Long-polling uses several requests per session; if they land on different processes, the session isn’t found.' },
        { q: 'What does <code>worker.exitedAfterDisconnect === true</code> tell the primary?', opts: ['The worker crashed', 'The worker is still running', 'The worker was shut down intentionally via disconnect()/kill, so don’t respawn', 'The worker ran out of memory'], a: 2, why: 'It distinguishes planned shutdowns (rolling restarts) from crashes.' },
        { q: 'For a new service on Kubernetes, what is the usual recommendation?', opts: ['One Node process per container; scale with replicas behind the platform’s load balancer', 'cluster with one worker per host core inside every pod', 'PM2 inside each container', 'One giant pod with 64 cores'], a: 0, why: 'The orchestrator already restarts, distributes and scales — across machines — so one process per container keeps things simple and observable.' },
        { q: 'Which API is recommended for deciding how many workers to start?', opts: ['os.cpus().length', 'process.env.NUMBER_OF_PROCESSORS', 'os.totalmem()', 'os.availableParallelism()'], a: 3, why: '<code>os.availableParallelism()</code> is the documented, cheaper way to get the usable parallelism.' },
      ],
      keywords: ['cluster', 'primary', 'worker process', 'cluster.fork', 'round-robin', 'SCHED_RR', 'sticky sessions', 'shared state', 'Redis', 'PM2', 'availableParallelism', 'rolling restart'],
      docs: [
        ['Cluster', 'https://nodejs.org/api/cluster.html'],
        ['os.availableParallelism()', 'https://nodejs.org/api/os.html#osavailableparallelism'],
        ['PM2', 'https://github.com/Unitech/pm2'],
        ['Socket.IO sticky sessions helper', 'https://github.com/socketio/socket.io-sticky'],
      ],
      related: ['worker-threads', 'scaling', 'deploy', 'graceful-shutdown', 'websockets'],
    },

    // ───────────────────────────── profiling ─────────────────────────────

    {
      id: 'profiling',
      stage: 'internals',
      level: 3,
      e: '🔥',
      title: 'Profiling and performance measurement',
      one: 'Don’t guess where time goes: record a <b>CPU profile</b> or <b>flame graph</b>, measure code with <code>perf_hooks</code>, load-test with <b>autocannon</b>, and capture <b>diagnostic reports</b> when things crash.',
      why: 'Developers are famously bad at guessing bottlenecks. The slow part is usually somewhere surprising — a regex in a logger, a JSON deep-clone in a middleware, a sync call in a dependency. A 30-second CPU profile under realistic load shows you the answer and stops you “optimising” code that takes 1% of the time.',
      analogy: { e: '🩺', t: 'A profiler is a doctor’s scan instead of guessing from symptoms. The flame graph is the X-ray: the widest bars are where your program spends its life, and you treat those first.' },
      sections: [
        {
          h: 'The workflow',
          p: '<ol><li><b>Reproduce</b> the slowness with a repeatable load (autocannon, a script, a test). Profiling an idle server shows nothing.</li><li><b>Measure</b> a baseline: requests/s, p99 latency, event-loop delay.</li><li><b>Profile</b> under that load (CPU profile or flame graph).</li><li><b>Fix</b> the widest bar first.</li><li><b>Measure again</b> with the same load. Keep the change only if the numbers improved.</li></ol><p>Profile with <code>NODE_ENV=production</code> and production-like data — dev-mode frameworks and tiny datasets have completely different hot spots.</p>',
        },
        {
          h: 'CPU profiles: --inspect, --cpu-prof',
          p: '<p><b>Interactive</b>: start with <code>node --inspect</code>, open <code>chrome://inspect</code> in Chrome, click <b>Open dedicated DevTools for Node</b>, and record in the <b>Performance</b> (or Profiler) panel while you send load. You get a flame chart and a “Bottom-Up” table of the most expensive functions.</p><p><b>Headless</b> (servers, CI): <code>--cpu-prof</code> starts V8’s sampling profiler at startup and writes a <code>.cpuprofile</code> file when the process exits. Open it in Chrome DevTools (Performance → load profile) or VS Code. <code>--heap-prof</code> does the same for allocations (a sampling heap profile — where memory is allocated, not a full snapshot).</p>',
          code: `# interactive: attach Chrome DevTools
node --inspect server.js            # then chrome://inspect → "Open dedicated DevTools for Node"

# headless CPU profile, written on exit
node --cpu-prof server.js           # → CPU.20261017.143131.87112.0.001.cpuprofile
node --cpu-prof --cpu-prof-dir=./profiles --cpu-prof-name=api.cpuprofile server.js

# sampling heap (allocation) profile
node --heap-prof server.js          # → Heap.20261017.143131.87113.0.001.heapprofile`,
          lang: 'sh',
          tip: 'The profile is written when the process exits normally. For a server, stop it with Ctrl-C (SIGINT) after the load test finishes; a <code>kill -9</code> loses the profile.',
        },
        {
          h: 'The V8 tick profiler: --prof and --prof-process',
          p: '<p>The oldest built-in option. <code>--prof</code> writes a V8 log (<code>isolate-0x…-v8.log</code>) of sampled ticks; <code>--prof-process</code> turns it into a text report grouped into <b>[JavaScript]</b>, <b>[C++]</b> and <b>[Bottom up (heavy) profile]</b> sections. It’s handy on servers where you can’t open DevTools. A real (trimmed) report for a string-slugifying script:</p>',
          code: `node --prof app.js
node --prof-process isolate-0x*-v8.log > profile.txt

#  [JavaScript]:
#    ticks  total  nonlib   name
#       14   10.9%   11.8%  RegExp: [^a-z0-9]+
#        4    3.1%    3.4%  RegExp: (^-|-$)`,
          lang: 'sh',
          tip: 'Native frames in the [C++] section can have confusing names on macOS, because symbol resolution there is limited. Focus on the [JavaScript] and bottom-up sections, or use <code>--cpu-prof</code>, which is easier to read.',
        },
        {
          h: 'Flame graphs',
          p: '<p>A <b>flame graph</b> stacks call frames vertically (caller below, callee above) and makes each bar as <b>wide</b> as the share of samples it appeared in. Read it by width, not by colour or position: the widest plateaus at the top are where CPU time is actually burned.</p><ul><li>Chrome DevTools and VS Code draw flame charts from <code>.cpuprofile</code> files directly.</li><li><b>0x</b> (<code>npx 0x server.js</code>) produces an interactive HTML flame graph in one command.</li><li><b>Clinic.js</b> (<code>npx clinic flame -- node server.js</code>, plus <code>doctor</code> and <code>bubbleprof</code>) was very popular; its maintenance has been uneven over the years, so check the repo’s activity and your Node version support before relying on it.</li><li>On Linux, <code>perf</code> with <code>node --perf-basic-prof</code> gives system-wide flame graphs including kernel time.</li></ul>',
          code: `npx 0x -- node server.js            # run load in another terminal, then Ctrl-C → flamegraph.html`,
          lang: 'sh',
        },
        {
          h: 'Measuring code: perf_hooks',
          p: '<p><code>node:perf_hooks</code> implements the web’s <b>User Timing</b> API plus Node extras:</p><ul><li><code>performance.now()</code> — high-resolution milliseconds since process start. Use it instead of <code>Date.now()</code> for timing.</li><li><code>performance.mark(name)</code> / <code>performance.measure(name, start, end)</code> — named points and durations.</li><li><code>performance.timerify(fn)</code> — wraps a function so each call produces a <code>\'function\'</code> performance entry.</li><li><code>PerformanceObserver</code> — subscribe to entries (<code>measure</code>, <code>function</code>, <code>gc</code>, <code>http</code>…) asynchronously.</li><li><code>monitorEventLoopDelay()</code> and <code>eventLoopUtilization()</code> — the health signals covered in the blocking lesson.</li></ul>',
          code: `// perf.mjs — time sections of code with the User Timing API
import { performance, PerformanceObserver } from 'node:perf_hooks';

const obs = new PerformanceObserver((list) => {
  for (const e of list.getEntries()) console.log(e.entryType, e.name, e.duration.toFixed(1) + ' ms');
});
obs.observe({ entryTypes: ['measure', 'function'] });

function parseOrders(json) { return JSON.parse(json); }
const timedParse = performance.timerify(parseOrders);   // wraps the function

const payload = JSON.stringify(Array.from({ length: 100_000 }, (_, i) => ({ id: i, total: i * 3 })));

performance.mark('load-start');
const orders = timedParse(payload);
performance.mark('load-end');
const m = performance.measure('load-orders', 'load-start', 'load-end');
console.log('parsed', orders.length, 'orders; measure returned', m.duration.toFixed(1), 'ms');`,
          lang: 'mjs',
          out: `parsed 100000 orders; measure returned 9.8 ms
measure load-orders 9.8 ms
function parseOrders 9.6 ms`,
          tip: 'Notice the order: the observer callback runs <b>after</b> the synchronous code, because entries are delivered asynchronously. Durations differ on your machine. Clear marks you no longer need (<code>performance.clearMarks()</code>) in long-running processes.',
        },
        {
          h: 'Benchmarking pitfalls',
          p: '<ul><li><b>Warm-up</b>: the first calls run in the interpreter; later ones in optimised code. Discard the first rounds.</li><li><b>Dead code</b>: if you never use a result, the optimiser may remove the work you think you’re measuring. Consume the result.</li><li><b>Tiny inputs</b>: micro-benchmarks on 10 items tell you nothing about 10 million. Use realistic sizes and shapes.</li><li><b>Noise</b>: laptops throttle, browsers and Slack steal CPU, GC kicks in at random points. Repeat runs and look at the spread, not one number.</li><li><b>Wrong level</b>: a function 2× faster in isolation may not change request latency at all. Confirm with an end-to-end load test.</li></ul>',
          code: `// warm2.mjs — the same work gets faster as V8's JIT kicks in
function orderTotal(lines) {
  let sum = 0;
  for (const l of lines) sum += l.price * l.qty;
  return sum;
}
const lines = Array.from({ length: 1000 }, (_, i) => ({ price: i % 50, qty: 1 + (i % 3) }));

let sink = 0;                                                 // consume results so V8 can't skip the work
for (let round = 1; round <= 5; round++) {
  const t0 = performance.now();
  for (let i = 0; i < 2_000; i++) sink += orderTotal(lines);
  console.log(\`round \${round}: \${(performance.now() - t0).toFixed(2)} ms\`);
}
if (sink < 0) console.log(sink);`,
          lang: 'mjs',
          out: `round 1: 4.48 ms
round 2: 2.01 ms
round 3: 1.98 ms
round 4: 2.08 ms
round 5: 2.01 ms`,
          tip: 'Round 1 is more than twice as slow as the rest — that’s the JIT warming up. Your numbers will differ; the shape won’t. For serious micro-benchmarks use a library (e.g. <code>tinybench</code> or <code>mitata</code>) that handles warm-up and statistics.',
        },
        {
          h: 'Load testing with autocannon',
          p: '<p><b>autocannon</b> is a fast HTTP load generator written in Node. Point it at your server and it reports latency percentiles, requests/s and throughput. Always test with keep-alive connections (the default) and long enough (≥ 10–30 s) to get past warm-up.</p>',
          code: `# 100 concurrent connections for 20 seconds
npx autocannon -c 100 -d 20 http://localhost:3000/orders

# POST with a JSON body
npx autocannon -c 50 -d 10 -m POST -H 'content-type: application/json' \\
  -b '{"sku":"mug","qty":1}' http://localhost:3000/cart

# typical output columns: Latency (2.5% / 50% / 97.5% / 99% / Avg / Stdev / Max),
# Req/Sec and Bytes/Sec — compare p99 latency and Req/Sec before vs after a change`,
          lang: 'sh',
          tip: 'Run the load generator on a different machine (or at least not pinned to the same cores) for realistic numbers — on one laptop, autocannon and your server compete for CPU.',
        },
        {
          h: 'Diagnostic reports: a black box for crashes',
          p: '<p>A <b>diagnostic report</b> is a JSON file with the JS and native stack, heap statistics, libuv handles, resource usage, environment variables, loaded shared libraries and more — everything you want after a crash you can’t reproduce. Enable it with flags, or write one from code.</p>',
          code: `# write a report automatically on fatal errors (e.g. heap OOM) and uncaught exceptions
node --report-on-fatalerror --report-uncaught-exception --report-directory=/var/log/node server.js

# or on demand: --report-on-signal (default SIGUSR2), then: kill -USR2 <pid>
node --report-on-signal server.js

# from code:
node -e "console.log(process.report.writeReport())"   # → report.20261017.144005.92078.0.001.json
# top-level keys: header, javascriptStack, javascriptHeap, nativeStack, resourceUsage,
#                 uvthreadResourceUsage, libuv, workers, environmentVariables, userLimits, sharedObjects`,
          lang: 'sh',
          tip: 'Reports include <b>environment variables</b> — often secrets. Use <code>--report-exclude-env</code> (available in recent Node versions) or scrub them before sharing a report.',
        },
      ],
      gotchas: [
        'Profiling an idle process shows nothing useful. Always profile under realistic load.',
        '<code>--cpu-prof</code> writes the file only on a clean exit. <code>kill -9</code> or a crash loses the profile.',
        '<code>--inspect=0.0.0.0</code> exposes full remote code execution to anyone who can reach the port. Bind to localhost and use an SSH tunnel.',
        'Micro-benchmarks lie without warm-up and without consuming results. Confirm wins with an end-to-end load test.',
        'Heap snapshots and reports contain your data and environment (tokens, passwords). Treat the files as sensitive.',
        'Benchmark against the same Node version you run in production — V8 upgrades change performance characteristics.',
      ],
      tryit: [
        { task: 'Record a CPU profile of a script that slugifies 300,000 strings, and open it in Chrome DevTools.', sol: `// hot.js
function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}
let out = 0;
for (let i = 0; i < 300000; i++) out += slugify('Hello World ' + i + ' Node.js Profiling!').length;
console.log(out);
// shell: node --cpu-prof hot.js  → open CPU.*.cpuprofile in DevTools (Performance → Load profile)` },
        { task: 'Wrap a database-access function with <code>performance.timerify</code> and log every call’s duration with a <code>PerformanceObserver</code>.', sol: `import { performance, PerformanceObserver } from 'node:perf_hooks';
new PerformanceObserver((list) => {
  for (const e of list.getEntries()) console.log(e.name, e.duration.toFixed(1), 'ms');
}).observe({ entryTypes: ['function'] });

function findUser(id) { /* pretend: heavy sync work */ return { id }; }
const timedFindUser = performance.timerify(findUser);
timedFindUser(1); timedFindUser(2);`, lang: 'mjs' },
        { task: 'Load-test a minimal HTTP server with autocannon, then add a 5 ms busy loop to the handler and compare p99 latency and req/s.', sol: `# server.js: http.createServer((req, res) => res.end('ok')).listen(3000)
npx autocannon -c 50 -d 10 http://localhost:3000
# add: const end = Date.now() + 5; while (Date.now() < end) {}
npx autocannon -c 50 -d 10 http://localhost:3000
# req/s drops to ~200 (1000 ms / 5 ms), p99 latency jumps to roughly 50 × 5 ms`, lang: 'sh' },
        { task: 'Generate a diagnostic report from code and print the Node version and the number of active libuv handles from it.', sol: `const report = process.report.getReport();   // object, no file written
console.log(report.header.nodejsVersion);
console.log('libuv handles:', report.libuv.length);` },
      ],
      quiz: [
        { q: 'In a flame graph, what tells you a function is expensive?', opts: ['Its colour', 'How wide its bar is', 'How high it is in the stack', 'Its position from the left'], a: 1, why: 'Width is proportional to the share of samples the frame appeared in. Colour and left-right order are usually meaningless.' },
        { q: 'You need a CPU profile from a server without a GUI. Which flag?', opts: ['--inspect-brk', '--trace-gc', '--cpu-prof', '--max-old-space-size'], a: 2, why: '<code>--cpu-prof</code> writes a .cpuprofile file on exit that you can open later in DevTools or VS Code.' },
        { q: 'Your micro-benchmark shows the first iteration 3× slower than the rest. Why?', opts: ['A bug in performance.now()', 'The thread pool is starting', 'The disk cache is cold', 'JIT warm-up: early calls run in lower tiers before V8 optimises the function'], a: 3, why: 'V8 starts in the interpreter and optimises hot functions after collecting feedback, so early iterations are slower.' },
        { q: 'What does <code>performance.timerify(fn)</code> do?', opts: ['Returns a wrapped function whose calls emit "function" performance entries with durations', 'Makes fn async', 'Adds a timeout to fn', 'Runs fn in a worker'], a: 0, why: 'timerify wraps a function; each call produces a PerformanceEntry of type "function" you can observe.' },
        { q: 'Which flag captures a diagnostic report when the process dies from a JavaScript heap OOM?', opts: ['--heap-prof', '--report-on-fatalerror', '--prof', '--trace-uncaught'], a: 1, why: 'Fatal errors like heap OOM trigger a report with <code>--report-on-fatalerror</code>.' },
        { q: 'What is the main risk of starting production Node with <code>--inspect=0.0.0.0:9229</code>?', opts: ['It slows the process 10×', 'It disables GC', 'It logs passwords', 'Anyone who can reach the port can attach and execute arbitrary code'], a: 3, why: 'The inspector protocol gives full control of the process. Keep it on localhost and tunnel in.' },
      ],
      keywords: ['CPU profile', '--cpu-prof', '--heap-prof', '--prof', '--prof-process', 'flame graph', 'Clinic.js', 'perf_hooks', 'performance.mark', 'timerify', 'autocannon', 'diagnostic report'],
      docs: [
        ['Profiling Node.js applications', 'https://nodejs.org/en/learn/getting-started/profiling'],
        ['Flame graphs', 'https://nodejs.org/en/learn/diagnostics/flame-graphs'],
        ['Performance measurement APIs (perf_hooks)', 'https://nodejs.org/api/perf_hooks.html'],
        ['Diagnostic report', 'https://nodejs.org/api/report.html'],
        ['Command-line options', 'https://nodejs.org/api/cli.html'],
        ['autocannon', 'https://github.com/mcollina/autocannon'],
      ],
      related: ['v8-memory', 'blocking-loop', 'debugging', 'perf-tuning', 'observability'],
    },

  ]);
})(window.SD);
