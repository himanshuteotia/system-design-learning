// Node.js lessons — 🚀 Onboarding (start) and 🧱 JavaScript you need for Node (js).
(function (SD) {
  'use strict';
  SD.ndAdd([

    // ───────────────────────────── start ─────────────────────────────

    {
      id: 'what-is-node',
      stage: 'start',
      level: 1,
      e: '🟢',
      title: 'What Node.js is (and isn’t)',
      one: 'Node.js is a <b>runtime</b> that runs JavaScript outside the browser: Google’s V8 engine plus libuv’s event loop and non-blocking I/O, wrapped in a standard library for files, networks and processes.',
      why: 'Node powers a huge share of web APIs, real-time apps and almost all front-end tooling. Knowing <b>how</b> it works — one JavaScript thread, many I/O operations in flight — tells you when it will fly (thousands of concurrent requests on one small server) and when it will fall over (one CPU-heavy request freezing every other user). Most “Node is slow” stories are really “someone blocked the event loop”.',
      analogy: { e: '🍽️', t: 'Node is a restaurant with one very fast waiter. The waiter takes an order, hands it to the kitchen, and moves straight to the next table instead of standing by the stove. When a dish is ready, the kitchen rings a bell and the waiter delivers it. It works brilliantly — until a customer asks the waiter to personally peel 10,000 potatoes. Then every other table waits.' },
      sections: [
        {
          h: 'The one-minute picture',
          p: '<p><b>Node.js</b> is not a language and not a framework. It is a <b>runtime</b>: a program (<code>node</code>) that reads your JavaScript and runs it on your machine or server, with access to things browsers forbid — files, sockets, environment variables, child processes.</p><ul><li><b>V8</b> — Google’s JavaScript engine (the one in Chrome). It compiles your JS to fast machine code and manages memory with a garbage collector.</li><li><b>libuv</b> — a C library that provides the <b>event loop</b>, non-blocking networking, timers, and a small <b>thread pool</b> for work the OS can’t do asynchronously (most file-system calls, DNS lookups, some crypto and compression).</li><li><b>Core modules</b> — the standard library: <code>node:fs</code>, <code>node:http</code>, <code>node:crypto</code>, <code>node:stream</code>, <code>node:test</code> and more, written in JS and C++ on top of V8 and libuv.</li></ul><p>A complete web server is a handful of lines with no dependencies:</p>',
          code: `// server.js — run with: node server.js, then open http://localhost:3000
import { createServer } from 'node:http';

const server = createServer((req, res) => {
  // This callback runs once per request, on the single JS thread.
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ ok: true, path: req.url }));
});

server.listen(3000, () => console.log('listening on http://localhost:3000'));`,
          lang: 'mjs',
        },
        {
          h: 'One thread, non-blocking I/O',
          p: '<p>Your JavaScript runs on <b>one main thread</b>. Node stays fast anyway because it never <i>waits</i> for slow things. When you read a file, query a database or call another API, Node hands the job to the operating system (or libuv’s thread pool) and immediately carries on. When the result is ready, a <b>callback</b> (or a resolved promise) is queued, and the <b>event loop</b> runs it as soon as the thread is free.</p><p>Watch the order of the output: line 2 prints <b>before</b> line 3, because the read happens in the background.</p>',
          code: `const fs = require('node:fs');

console.log('1. asking the OS to read a file');
fs.readFile(__filename, 'utf8', (err, text) => {
  if (err) throw err;
  console.log(\`3. file arrived: \${text.split('\\n').length} lines\`);
});
console.log('2. not waiting — free to handle other work');`,
          out: `1. asking the OS to read a file
2. not waiting — free to handle other work
3. file arrived: 9 lines`,
          tip: 'This model is why one Node process can hold <b>tens of thousands</b> of open connections: an idle connection costs a little memory, not a whole thread. Threads-per-request servers hit their limits much sooner.',
        },
        {
          h: 'What’s inside the box',
          p: '<table class="cmp-table"><tr><th>Layer</th><th>What it does</th><th>Written in</th></tr><tr><td>Your code + npm packages</td><td>Business logic, frameworks (Express, Fastify…)</td><td>JS / TS</td></tr><tr><td>Node core modules</td><td><code>fs</code>, <code>http</code>, <code>stream</code>, <code>crypto</code>, <code>events</code>…</td><td>JS on top of C++</td></tr><tr><td>Bindings</td><td>Glue that lets JS call C/C++</td><td>C++</td></tr><tr><td><b>V8</b></td><td>Parses, compiles and runs JS; garbage collection</td><td>C++</td></tr><tr><td><b>libuv</b></td><td>Event loop, async sockets, timers, thread pool</td><td>C</td></tr><tr><td>Other libs</td><td>OpenSSL (TLS/crypto), llhttp (HTTP parsing), zlib, ICU (Intl), c-ares, nghttp2…</td><td>C / C++</td></tr></table><p>You can see the exact versions your build ships with:</p>',
          code: `node -p "process.versions"          # node, v8, uv, openssl, zlib, icu, ...
node -p "process.versions.v8"       # e.g. 13.6.233.17-node.xx on Node 24
node -p "process.arch + ' ' + process.platform"`,
          lang: 'sh',
          tip: 'You will dig into the event loop phases and the libuv thread pool in the <b>async</b> and <b>internals</b> stages. For now, remember: <b>JS runs on one thread; I/O happens elsewhere.</b>',
        },
        {
          h: 'A short history',
          p: '<ul><li><b>2009</b> — <b>Ryan Dahl</b> presents Node.js at JSConf EU. His pitch: blocking I/O is the real bottleneck of web servers, and JavaScript — with no built-in I/O and a culture of callbacks — is a perfect fit for an event-driven design.</li><li><b>2010</b> — <b>npm</b>, the package manager, appears (created by Isaac Z. Schlueter). It becomes the largest package registry in the world.</li><li><b>2014–2015</b> — frustrated by slow releases under the company Joyent, contributors fork Node as <b>io.js</b>. The two projects reunite under the new <b>Node.js Foundation</b> and release <b>Node.js 4.0</b> in 2015, with a predictable release schedule and Long-Term Support (LTS) lines.</li><li><b>2019</b> — the Node.js Foundation and the JS Foundation merge into the <b>OpenJS Foundation</b>, which hosts Node today alongside projects like Express, ESLint and webpack. Node is governed by its Technical Steering Committee — no single company owns it.</li><li><b>Today</b> — modern Node ships ES modules, <code>fetch</code>, a test runner, watch mode, <code>.env</code> loading, a permission model, and can run TypeScript files directly by stripping types.</li></ul><p>Ryan Dahl later created <b>Deno</b> (2018) to revisit his early design choices. <b>Bun</b> is another newer runtime. Both aim for Node compatibility — a sign of how central Node’s APIs have become.</p>',
        },
        {
          h: 'What Node is great at',
          p: '<ul><li><b>I/O-heavy APIs and microservices</b> — most backend time is spent waiting on databases and other services; Node waits cheaply.</li><li><b>Real-time apps</b> — chat, live dashboards, multiplayer, notifications over WebSockets or Server-Sent Events: many long-lived connections, little CPU each.</li><li><b>BFFs and API gateways</b> (“backend for frontend”) — aggregating several upstream APIs into one response shaped for a web or mobile client.</li><li><b>Tooling</b> — bundlers, linters, test runners, CLIs, dev servers. Nearly every front-end tool runs on Node.</li><li><b>Streaming</b> — proxying uploads, transforming large files or logs piece by piece without loading them into memory.</li><li><b>One language everywhere</b> — share validation logic and types between browser and server; one team, one toolchain.</li></ul>',
        },
        {
          h: 'Where it struggles: CPU-heavy work',
          p: '<p>Because there is only one JavaScript thread, <b>anything CPU-bound blocks everything</b>: image resizing, video encoding, password hashing in a hot loop, parsing a 200 MB JSON file, big regexes, heavy math. While that code runs, no other request is served — not even a health check — and timers fire late.</p>',
          code: `const start = Date.now();

// We ask for a callback in 10 ms...
setTimeout(() => {
  const waited = Date.now() - start;
  console.log(\`timer asked for 10 ms, waited \${waited >= 300 ? '300+' : waited} ms\`);
}, 10);

// ...but 300 ms of pure CPU work blocks the only JS thread.
while (Date.now() - start < 300) { /* e.g. hashing, image resizing, huge JSON */ }
console.log('CPU work done');`,
          out: `CPU work done
timer asked for 10 ms, waited 300+ ms`,
          tip: '<p>Options when you do need CPU work: <b>worker threads</b> (<code>node:worker_threads</code>) for parallel JS, <b>child processes</b> or a separate service, native addons/WASM, or a job queue so the web process stays responsive. Use several processes (cluster, containers) to use all CPU cores.</p>',
        },
        {
          h: 'Who uses it — and what it is not',
          p: '<p>Node runs in production at companies like Netflix, PayPal, LinkedIn, Walmart and Uber, and inside many desktop apps through <b>Electron</b> (VS Code, Slack, Discord). Serverless platforms (AWS Lambda, Google Cloud Functions, Azure Functions, Vercel) all offer Node runtimes.</p><p><b>Node is not:</b></p><ul><li><b>A language</b> — the language is JavaScript (or TypeScript compiled/stripped to JS).</li><li><b>A framework</b> — Express, Fastify, NestJS, Next.js are frameworks <i>built on</i> Node.</li><li><b>A browser</b> — there is no <code>window</code>, no <code>document</code>, no DOM.</li><li><b>Single-threaded all the way down</b> — <i>your JS</i> is single-threaded; libuv, V8’s garbage collector and the OS use other threads behind the scenes.</li></ul>',
        },
      ],
      gotchas: [
        '“Node is single-threaded” is only half true. <b>Your JavaScript</b> runs on one thread; I/O, the libuv thread pool and V8 internals use more. That is why <code>fs.readFile</code> doesn’t block, but a <code>for</code> loop with a billion iterations does.',
        'Async does not mean parallel. Wrapping CPU-heavy code in a <code>Promise</code> or <code>async</code> function still runs it on the main thread and still blocks the loop.',
        'Node itself has no “Node.js framework” you must use. A bare <code>node:http</code> server is real, production-capable code; frameworks add routing, validation and plugins on top.',
        'One Node process uses one CPU core for JavaScript. On an 8-core machine you need several processes (or worker threads) to use the hardware.',
        'npm is installed <b>with</b> Node, but it is a separate project with its own version number (<code>npm -v</code> ≠ <code>node -v</code>).',
      ],
      tryit: [
        { task: 'Print the versions of Node, V8 and libuv in your installation with a single command.', hint: 'Use <code>node -p</code> with <code>process.versions</code>.', sol: `node -p "const v = process.versions; \`node \${v.node}, v8 \${v.v8}, libuv \${v.uv}\`"`, lang: 'sh' },
        { task: 'Write a script that starts a 1-second <code>setTimeout</code> and then reads a file with <code>fs.readFile</code>. Log when each finishes. Which prints first and why?', sol: `const fs = require('node:fs');

setTimeout(() => console.log('timer: 1 s passed'), 1000);
fs.readFile(__filename, () => console.log('file read done'));
console.log('both started');
// "both started" first (synchronous), then "file read done" (a few ms),
// then the timer after ~1 s. Neither blocked the other.` },
        { task: 'Start the tiny HTTP server from the first section, then in a second terminal run <code>curl localhost:3000/orders</code>. Change the response to include the current time.', sol: `import { createServer } from 'node:http';

createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ path: req.url, now: new Date().toISOString() }));
}).listen(3000);`, lang: 'mjs' },
        { task: 'Make the CPU-blocking example worse: add a second <code>setTimeout</code> of 0 ms and a 1-second busy loop. Predict how late each timer fires, then run it.', sol: `const start = Date.now();
setTimeout(() => console.log('A after', Date.now() - start, 'ms'), 0);
setTimeout(() => console.log('B after', Date.now() - start, 'ms'), 10);
while (Date.now() - start < 1000) {}
// Both print ~1000 ms: neither can run until the loop gives the thread back.` },
      ],
      quiz: [
        { q: 'What is Node.js?', opts: ['A JavaScript framework like React', 'A JavaScript runtime built on V8 and libuv', 'A new programming language', 'A web browser without a UI'], a: 1, why: 'Node is a runtime: it executes JavaScript outside the browser using V8, with libuv providing the event loop and async I/O.' },
        { q: 'Which component provides Node’s event loop and thread pool?', opts: ['V8', 'npm', 'libuv', 'OpenSSL'], a: 2, why: 'libuv provides the event loop, non-blocking networking, timers and the thread pool. V8 only runs JavaScript.' },
        { q: 'A request handler computes a 2-second image filter in plain JS. What happens to other requests meanwhile?', opts: ['They run in parallel on other threads automatically', 'They wait — the single JS thread is busy', 'Node rejects them with 503', 'V8 pauses the filter to serve them'], a: 1, why: 'CPU-bound JavaScript blocks the event loop. Nothing else runs on that thread until the work finishes. Use worker threads or another process.' },
        { q: 'Which workload is Node a <b>poor</b> fit for without extra design?', opts: ['A chat server with 20,000 WebSocket clients', 'A REST API that mostly queries Postgres', 'Transcoding videos in pure JavaScript inside the web process', 'A CLI that scaffolds projects'], a: 2, why: 'Video transcoding is CPU-heavy. It would block the event loop; offload it to workers, child processes or a separate service.' },
        { q: 'Why did io.js exist?', opts: ['To add TypeScript support', 'Contributors forked Node over slow releases and governance; it merged back as Node 4 under the Node.js Foundation', 'It was Node for browsers', 'It was a commercial version of Node'], a: 1, why: 'io.js forked in 2014 over governance and release pace. The projects reunited in 2015 with Node.js 4.0 under the Node.js Foundation.' },
        { q: 'Which statement is true?', opts: ['Node has <code>window</code> and <code>document</code>', 'Every Node API is synchronous', 'Your JS runs on one thread, but Node uses other threads internally', 'Node can only run on Linux'], a: 2, why: 'Your JavaScript runs on the main thread; libuv’s thread pool, V8’s GC and the OS use additional threads.' },
      ],
      keywords: ['runtime', 'V8', 'libuv', 'event loop', 'non-blocking I/O', 'thread pool', 'core modules', 'CPU-bound', 'I/O-bound', 'OpenJS Foundation'],
      docs: [
        ['Introduction to Node.js', 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs'],
        ['Overview of Blocking vs Non-Blocking', 'https://nodejs.org/en/learn/asynchronous-work/overview-of-blocking-vs-non-blocking'],
        ['About Node.js', 'https://nodejs.org/en/about'],
        ['libuv documentation', 'https://docs.libuv.org/en/v1.x/'],
      ],
      related: ['install-node', 'node-vs-browser', 'blocking-vs-nonblocking', 'event-loop', 'architecture'],
    },

    {
      id: 'install-node',
      stage: 'start',
      level: 1,
      e: '📦',
      title: 'Install Node the right way (version managers, LTS)',
      one: 'Install Node with a <b>version manager</b> so every project can use the exact major it needs, pick an <b>LTS</b> release for real work, and pin the version in the repo.',
      why: 'Half of all “works on my machine” bugs in Node teams are version drift: one dev on Node 20, CI on 22, production on 24. Syntax, built-in APIs, native addons and even <code>package-lock.json</code> behaviour change between majors. A version manager plus a pinned version file makes that whole class of bug disappear.',
      analogy: { e: '🧰', t: 'A version manager is a toolbox with every size of wrench. Instead of owning one wrench and forcing every bolt to fit it, you open the project, it tells you which size it needs, and you grab that one.' },
      sections: [
        {
          h: 'Release lines: Current vs LTS',
          p: '<p>Node ships a new major version every <b>April</b> and <b>October</b>.</p><ul><li><b>Even-numbered</b> majors (20, 22, 24, 26) are released in April as <b>Current</b>, then become <b>LTS</b> (Long-Term Support) in October. They get a codename: 20 “Iron”, 22 “Jod”, 24 “Krypton”.</li><li>LTS has two phases: <b>Active LTS</b> (about a year of fixes and some backported features) and then <b>Maintenance LTS</b> (critical bug and security fixes only). Each LTS line lives about <b>30 months</b> in total.</li><li><b>Odd-numbered</b> majors (21, 23, 25) are Current for about six months and <b>never become LTS</b>. Good for trying new features, not for production.</li></ul><table class="cmp-table"><tr><th>Line (as of Oct 2026)</th><th>Status</th><th>Use it for</th></tr><tr><td>Node 26</td><td>Current, about to become LTS</td><td>Testing upcoming features; production once it is LTS</td></tr><tr><td>Node 24 “Krypton”</td><td>Active LTS</td><td><b>New projects and production</b></td></tr><tr><td>Node 22 “Jod”</td><td>Maintenance LTS</td><td>Existing apps — plan the upgrade</td></tr><tr><td>Node 20 “Iron”</td><td>End-of-life</td><td>Nothing — no more security fixes</td></tr></table>',
          tip: 'The Node project has discussed simplifying this schedule for future majors. Treat the official <b>Releases</b> page on nodejs.org as the source of truth for dates.',
        },
        {
          h: 'Why use a version manager',
          p: '<p>You <i>can</i> download an installer from nodejs.org, but then you have exactly one Node on your machine. Real life has a legacy service on 22, a new one on 24, and a library you test on both. A version manager:</p><ul><li>installs any number of Node versions side by side, in your home directory (no <code>sudo</code>);</li><li>switches version per terminal or automatically per project folder;</li><li>keeps global npm packages separate per version, so upgrading doesn’t break them;</li><li>makes CI and teammates match by reading a version file from the repo.</li></ul><p>Popular choices: <b>nvm</b> (macOS/Linux, the classic), <b>fnm</b> (fast, cross-platform, written in Rust), <b>Volta</b> (pins Node per project in <code>package.json</code>) and the general-purpose <b>mise</b>. On Windows, use fnm, Volta, or the separate <b>nvm-windows</b> project.</p>',
        },
        {
          h: 'nvm (macOS and Linux)',
          p: '<p>Install nvm with the one-line script from its GitHub README (it changes with each nvm release, so copy it from there), open a new terminal, then:</p>',
          code: `nvm install --lts        # newest LTS (Node 24 today)
nvm install 22           # an older line, side by side
nvm use 24               # switch this terminal to 24
nvm alias default 24     # use 24 in every new terminal
nvm ls                   # what's installed
nvm ls-remote --lts      # what's available

# inside a project that has an .nvmrc file:
nvm use                  # reads .nvmrc and switches
nvm install              # installs the version in .nvmrc if missing`,
          lang: 'sh',
          tip: 'nvm is a shell function, not a binary, so <code>which nvm</code> prints nothing. Check it with <code>command -v nvm</code>. If <code>nvm: command not found</code>, the install lines were not added to (or not loaded from) <code>~/.zshrc</code> / <code>~/.bashrc</code>.',
        },
        {
          h: 'fnm, Volta and Windows',
          p: '<p><b>fnm</b> works the same way on macOS, Linux and Windows (PowerShell), and can switch automatically when you <code>cd</code> into a folder with <code>.nvmrc</code> or <code>.node-version</code>.</p>',
          code: `# fnm — e.g. brew install fnm, or winget install Schniz.fnm on Windows
eval "$(fnm env --use-on-cd)"   # add to ~/.zshrc (auto-switch on cd)
fnm install --lts
fnm install 22
fnm default 24
fnm use                          # reads .nvmrc / .node-version

# Volta — pins the toolchain inside package.json
volta install node@24            # your default
volta pin node@24                # writes "volta": { "node": "24.x.y" } to package.json`,
          lang: 'sh',
          tip: 'Pick <b>one</b> version manager. Two of them fighting over your <code>PATH</code> (or a leftover Homebrew/official-installer Node) is the top cause of “I switched to 24 but <code>node -v</code> still says 20”. Run <code>which -a node</code> to see every <code>node</code> on your PATH.',
        },
        {
          h: 'Installers, package managers and Docker',
          p: '<ul><li><b>Official installer</b> (nodejs.org) — fine for a single version; on macOS/Windows it installs system-wide. Global npm installs may then need admin rights — a sign a version manager would be better.</li><li><b>Homebrew</b> — <code>brew install node</code> (latest) or <code>brew install node@24</code> (keg-only, you add it to PATH). Homebrew upgrades can silently bump your major.</li><li><b>Linux distro packages</b> — often several majors behind. Use a version manager or the NodeSource repositories instead.</li><li><b>Docker</b> — the official <code>node</code> image is the standard for deployment. Pin the major (or the exact version) and prefer a slim variant.</li></ul>',
          code: `# Dockerfile — production-style Node image
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .
# the image ships a non-root "node" user
USER node
CMD ["node", "server.js"]`,
          lang: 'dockerfile',
          tip: 'Tags like <code>node:24</code> are Debian-based and large; <code>node:24-slim</code> is smaller; <code>node:24-alpine</code> is smallest but uses musl libc, which occasionally breaks native addons. Never use <code>node:latest</code> in production — it jumps majors without asking.',
        },
        {
          h: 'Pin the version in your project',
          p: '<p>Write the version down in the repo so tools, CI and teammates agree:</p><ul><li><b><code>.nvmrc</code></b> (or <code>.node-version</code>) — one line like <code>24</code> or <code>lts/krypton</code>. Read by nvm, fnm, many CI setups (e.g. <code>actions/setup-node</code> with <code>node-version-file</code>).</li><li><b><code>"engines"</code></b> in <code>package.json</code> — declares which Node versions your package supports. npm only <b>warns</b> on mismatch unless you set <code>engine-strict=true</code> in <code>.npmrc</code>.</li><li><b><code>"packageManager"</code></b> — pins the package manager (e.g. <code>"pnpm@10.x.y"</code>) for <b>Corepack</b>, which downloads that exact pnpm or Yarn on demand.</li></ul>',
          code: `{
  "name": "orders-api",
  "engines": { "node": ">=24 <27" },
  "packageManager": "pnpm@10.18.0"
}`,
          lang: 'json',
          tip: 'Corepack ships with Node up to and including Node 24 (still marked experimental; run <code>corepack enable</code> once). The project decided to stop bundling it from Node 25 onward, so on newer versions install it yourself with <code>npm install -g corepack</code>.',
        },
        {
          h: 'Verify the install',
          p: '<p>Check that the right binary is on your PATH, that npm came with it, and which release line you are on.</p>',
          code: `node -v                        # v24.x.y
npm -v                         # npm has its own version, e.g. 11.x
which node                     # macOS/Linux (Windows: where node)
node -p "process.release.lts"  # Krypton on Node 24; undefined on a Current release`,
          lang: 'sh',
          tip: 'If <code>which node</code> points to <code>/usr/local/bin/node</code> or <code>/opt/homebrew/bin/node</code> while you expected nvm’s <code>~/.nvm/versions/...</code>, another install is shadowing it. Remove it or reorder your PATH.',
        },
      ],
      gotchas: [
        'Never <code>sudo npm install -g</code>. It writes root-owned files into your Node directory and causes permission errors later. A version manager installs Node in your home folder, so global installs need no sudo.',
        'Global packages are per Node version with nvm/fnm. After <code>nvm install 24</code>, your globally installed CLIs from Node 22 are “missing” — reinstall them (nvm has <code>--reinstall-packages-from=22</code>).',
        'Odd majors (23, 25) never become LTS and reach end-of-life after about six months. Don’t ship them to production.',
        'The <code>engines</code> field does not stop <code>npm install</code> on a wrong Node by default — it only prints a warning. Enforce it with <code>engine-strict=true</code> or in CI.',
        'Native addons (e.g. <code>bcrypt</code>, <code>sharp</code>, <code>better-sqlite3</code>) are compiled for one Node ABI. After switching majors, run <code>npm rebuild</code> or reinstall <code>node_modules</code> if you see “was compiled against a different Node.js version”.',
        '<code>node:latest</code> and <code>brew upgrade</code> can silently move you to a new major. Pin versions in Dockerfiles and CI.',
      ],
      tryit: [
        { task: 'Install the current LTS with your version manager, make it the default, and verify with <code>node -v</code> and <code>process.release.lts</code>.', sol: `nvm install --lts
nvm alias default 'lts/*'
node -v
node -p "process.release.lts"`, lang: 'sh' },
        { task: 'Create a project folder with an <code>.nvmrc</code> that pins Node 24 and an <code>engines</code> field requiring at least Node 24. Make <code>npm install</code> fail on older Node.', hint: '<code>engine-strict</code> lives in a project-level <code>.npmrc</code>.', sol: `mkdir orders-api && cd orders-api
echo "24" > .nvmrc
npm init -y
npm pkg set engines.node=">=24"
echo "engine-strict=true" > .npmrc
nvm use`, lang: 'sh' },
        { task: 'Install a second major version side by side and run a one-liner with it without switching your default.', hint: 'nvm has <code>nvm exec</code> and <code>nvm run</code>.', sol: `nvm install 22
nvm exec 22 node -p "process.version"
nvm run 22 -e "console.log(process.versions.v8)"
node -v   # still your default`, lang: 'sh' },
        { task: 'Write a minimal Dockerfile for a Node 24 app that installs only production dependencies and runs as a non-root user.', sol: `FROM node:24-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
USER node
CMD ["node", "server.js"]`, lang: 'dockerfile' },
      ],
      quiz: [
        { q: 'Which Node majors become LTS?', opts: ['Every major', 'Even-numbered majors', 'Odd-numbered majors', 'Only every fourth major'], a: 1, why: 'Even majors (20, 22, 24, 26…) are promoted to LTS in October; odd majors stay Current for about six months and then reach end-of-life.' },
        { q: 'In October 2026, what should a brand-new production service use?', opts: ['Node 20', 'Node 23', 'Node 24 (Active LTS)', 'Whatever <code>node:latest</code> is'], a: 2, why: 'Node 24 is Active LTS. Node 20 is end-of-life, 23 was an odd Current release, and <code>latest</code> moves without warning. (Node 26 becomes a good choice once it turns LTS.)' },
        { q: 'What does <code>.nvmrc</code> contain?', opts: ['npm credentials', 'The Node version the project expects', 'A list of dependencies', 'Environment variables'], a: 1, why: 'It holds a version like <code>24</code> or <code>lts/krypton</code>; nvm, fnm and CI tools read it to select Node.' },
        { q: 'You set <code>"engines": { "node": ">=24" }</code> and run <code>npm install</code> on Node 22. By default, what happens?', opts: ['Install fails', 'npm prints a warning and installs anyway', 'npm downloads Node 24', 'npm deletes node_modules'], a: 1, why: 'Without <code>engine-strict=true</code>, npm only warns about engine mismatches.' },
        { q: 'Why is <code>sudo npm install -g</code> discouraged?', opts: ['It’s slower', 'It creates root-owned files that cause permission errors later', 'It installs the wrong version', 'It disables the lockfile'], a: 1, why: 'Root-owned files in your Node prefix break later installs. Version managers put Node in your home directory so sudo is never needed.' },
      ],
      keywords: ['LTS', 'Current release', 'Active LTS', 'Maintenance LTS', 'nvm', 'fnm', 'Volta', '.nvmrc', 'engines', 'Corepack', 'packageManager'],
      docs: [
        ['Node.js Releases', 'https://nodejs.org/en/about/previous-releases'],
        ['Download Node.js', 'https://nodejs.org/en/download'],
        ['nvm on GitHub', 'https://github.com/nvm-sh/nvm'],
        ['package.json engines (npm docs)', 'https://docs.npmjs.com/cli/v11/configuring-npm/package-json#engines'],
        ['Corepack docs', 'https://nodejs.org/api/corepack.html'],
      ],
      related: ['what-is-node', 'first-script', 'npm-basics', 'deploy'],
    },

    {
      id: 'first-script',
      stage: 'start',
      level: 1,
      e: '▶️',
      title: 'Your first scripts: REPL, files, watch mode and CLI flags',
      one: 'Try code in the <b>REPL</b>, run files with <code>node file.js</code>, reload on save with <code>--watch</code>, and use a few flags (<code>-p</code>, <code>--env-file</code>, <code>--inspect</code>, <code>--run</code>) that save you from installing extra tools.',
      why: 'A lot of tools people install by habit — nodemon, dotenv, npm-run-all for simple cases — are now built into Node. Knowing the built-in flags means fewer dependencies, faster scripts, and a debugger one flag away. Exit codes matter too: CI pipelines, Docker and shell scripts decide “success” purely from them.',
      analogy: { e: '🧪', t: 'The REPL is a scratch notebook: jot one line, see the answer instantly. A script file is a finished recipe you can run again and again. Flags are the oven settings — same recipe, different behaviour.' },
      sections: [
        {
          h: 'The REPL: a calculator that speaks JavaScript',
          p: '<p>Run <code>node</code> with no arguments to get the <b>REPL</b> (Read–Eval–Print Loop). Type an expression, see its value. Every core module is preloaded (try <code>os.cpus().length</code>), <code>_</code> holds the last result, and top-level <code>await</code> works.</p><ul><li><code>.help</code> — list commands; <code>.editor</code> — multi-line mode (Ctrl+D to run)</li><li><code>.load file.js</code> / <code>.save file.js</code> — load or save the session</li><li><b>Tab</b> — autocomplete (try <code>fs.</code> + Tab); <b>↑</b> — history</li><li><code>.exit</code>, Ctrl+D, or Ctrl+C twice — quit</li></ul>',
          code: `$ node
Welcome to Node.js v24.18.0.
Type ".help" for more information.
> 0.1 + 0.2
0.30000000000000004
> _ * 10
3.0000000000000004
> [1, 2, 3].map(n => n * 2)
[ 2, 4, 6 ]
> const res = await fetch('https://api.github.com/zen')
undefined
> res.status
200
> .exit`,
          lang: 'text',
        },
        {
          h: 'Running a file and reading arguments',
          p: '<p><code>node greet.js Ada --shout</code> runs the file. Everything after the file name lands in <code>process.argv</code>: index 0 is the path to the <code>node</code> binary, index 1 is the script path, and your arguments start at index 2.</p>',
          code: `// greet.js — run with: node greet.js Ada --shout
const [, , name = 'world', ...flags] = process.argv;

let message = \`Hello, \${name}!\`;
if (flags.includes('--shout')) message = message.toUpperCase();

console.log(message);
console.log('argv[0] is the node binary:', process.argv[0].endsWith('node'));`,
          out: `HELLO, ADA!
argv[0] is the node binary: true`,
          tip: 'Flags for <b>Node</b> go <i>before</i> the file name, flags for <b>your script</b> go <i>after</i> it: <code>node --watch greet.js --shout</code>. Put Node flags after the file and Node never sees them.',
        },
        {
          h: 'Watch mode: restart on save',
          p: '<p><code>node --watch app.js</code> restarts the process whenever the entry file or anything it imports changes — no nodemon needed. It is stable since Node 22.</p>',
          code: `node --watch server.js                     # restart when server.js or its imports change
node --watch-path=./src --watch-path=./config server.js   # watch specific folders
node --watch --watch-preserve-output server.js  # don't clear the console on restart`,
          lang: 'sh',
          tip: 'Watch mode watches the module graph, not your whole folder. A JSON file you read with <code>fs.readFile</code> is not an import, so add <code>--watch-path</code> for it.',
        },
        {
          h: 'One-liners: -e, -p and --check',
          p: '<ul><li><code>-e "code"</code> (<code>--eval</code>) runs a string of code.</li><li><code>-p "expr"</code> (<code>--print</code>) runs it <b>and prints the result</b> — perfect for quick shell calculations.</li><li><code>--check</code> (<code>-c</code>) only checks syntax, without running the file. Useful in pre-commit hooks.</li></ul>',
          code: `node -e "console.log(['eu', 'us', 'ap'].sort().join(', '))"
node -p "2 ** 10"
node -p "new Date(0).toISOString()"
node -p "require('./package.json').name"   # CommonJS require works in -e / -p
node --check server.js && echo "syntax OK"`,
          lang: 'sh',
          out: `ap, eu, us
1024
1970-01-01T00:00:00.000Z
orders-api
syntax OK`,
        },
        {
          h: 'Flags worth knowing',
          p: '<table class="cmp-table"><tr><th>Flag</th><th>What it does</th></tr><tr><td><code>--env-file=.env</code></td><td>Loads <code>KEY=value</code> lines into <code>process.env</code> before your code runs (replaces the <code>dotenv</code> package for most apps). Can be repeated; <code>--env-file-if-exists</code> doesn’t fail when the file is missing.</td></tr><tr><td><code>--inspect</code> / <code>--inspect-brk</code></td><td>Opens the debugger on port 9229. Attach Chrome DevTools (<code>chrome://inspect</code>) or VS Code. <code>-brk</code> pauses on the first line.</td></tr><tr><td><code>--run &lt;script&gt;</code></td><td>Runs a <code>package.json</code> script, much faster than <code>npm run</code> (Node 22+).</td></tr><tr><td><code>--test</code></td><td>Runs the built-in test runner (<code>node:test</code>) on your test files.</td></tr><tr><td><code>--enable-source-maps</code></td><td>Stack traces point at your original TypeScript/bundled source lines.</td></tr><tr><td><code>--max-old-space-size=4096</code></td><td>Raises the V8 heap limit (MB) for memory-hungry scripts.</td></tr><tr><td><code>--permission</code></td><td>Turns on the permission model: file system, child processes and workers are denied unless you allow them.</td></tr></table><p>You can also put flags in the <code>NODE_OPTIONS</code> environment variable, e.g. <code>NODE_OPTIONS="--enable-source-maps"</code>, which is handy in Docker and CI.</p>',
          code: `# .env
PORT=8080
DB_URL=postgres://localhost/shop

# app.js:  console.log(process.env.PORT, process.env.DB_URL);
node --env-file=.env app.js`,
          lang: 'sh',
          out: `8080 postgres://localhost/shop`,
          tip: 'Node 22.18+ and 24 can run TypeScript directly (<code>node app.ts</code>) by <b>stripping</b> type annotations — no type-checking, and only “erasable” syntax (no <code>enum</code> or <code>namespace</code> unless you use extra flags). See the TypeScript lesson.',
        },
        {
          h: 'Parse arguments properly with util.parseArgs',
          p: '<p>Slicing <code>process.argv</code> is fine for one argument. For real CLIs use the built-in <code>parseArgs</code> from <code>node:util</code>: it handles <code>--port 8080</code>, <code>--port=8080</code>, short flags like <code>-v</code>, defaults, and throws on unknown options.</p>',
          code: `// args.mjs — node args.mjs report.csv --port 8080 -v
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    port:    { type: 'string', short: 'p', default: '3000' },
    verbose: { type: 'boolean', short: 'v', default: false },
  },
});

console.log(values, positionals);`,
          lang: 'mjs',
          out: `[Object: null prototype] { port: '8080', verbose: true } [ 'report.csv' ]`,
          tip: 'Values of <code>type: \'string\'</code> stay strings — convert with <code>Number(values.port)</code>. For bigger CLIs with sub-commands and help screens, packages like <code>commander</code> or <code>yargs</code> are still useful.',
        },
        {
          h: 'Shebang scripts and exit codes',
          p: '<p>Add <code>#!/usr/bin/env node</code> as the very first line and <code>chmod +x</code> the file, and it runs like any command: <code>./backup</code>. (npm uses the same trick for the <code>"bin"</code> field.)</p><p>When a process ends, it returns an <b>exit code</b>. <code>0</code> means success, anything else means failure — shells, CI and Docker restart policies all read it.</p><ul><li><code>0</code> — finished normally</li><li><code>1</code> — uncaught exception (or you set it)</li><li><code>9</code> — invalid argument, e.g. a missing <code>--env-file</code></li><li><code>13</code> — top-level <code>await</code> never settled</li><li><code>130</code> — killed by Ctrl+C (shell convention: 128 + SIGINT’s number 2)</li></ul><p>Prefer setting <code>process.exitCode</code> over calling <code>process.exit()</code>: <code>exit()</code> stops immediately and can cut off logs or writes still in flight.</p>',
          code: `#!/usr/bin/env node
// check-config.mjs — chmod +x check-config.mjs && ./check-config.mjs; echo "exit code: $?"
import { readFile } from 'node:fs/promises';

try {
  await readFile('missing-config.json', 'utf8');
} catch (err) {
  console.error(\`config error: \${err.code}\`);
  process.exitCode = 1;   // set the code, let Node finish naturally
}`,
          lang: 'mjs',
          out: `config error: ENOENT
exit code: 1`,
        },
      ],
      gotchas: [
        'Node flags must come <b>before</b> the script name. <code>node app.js --watch</code> passes <code>--watch</code> to your app, not to Node.',
        '<code>process.exit()</code> ends the process <b>immediately</b>, even if a log line or HTTP response is still being written. Set <code>process.exitCode</code> and let the event loop drain.',
        '<code>--env-file</code> does <b>not</b> override variables that are already set in the environment. If <code>PORT</code> is exported in your shell, the file’s <code>PORT</code> is ignored.',
        '<code>node --run</code> is faster than <code>npm run</code> because it skips npm, but it also skips <code>pre</code>/<code>post</code> scripts and doesn’t set <code>npm_*</code> environment variables like <code>npm_package_name</code>.',
        'A shebang file with Windows line endings (CRLF) fails with <code>env: node\\r: No such file or directory</code>. Save it with LF endings.',
        'Values in <code>process.argv</code> and <code>process.env</code> are always strings. <code>process.env.DEBUG = false</code> stores the string <code>"false"</code>, which is truthy.',
      ],
      tryit: [
        { task: 'In the REPL, find how many CPU cores you have and how much free memory (in GB, one decimal) the OS reports.', hint: 'Core modules like <code>os</code> are preloaded in the REPL.', sol: `os.cpus().length
(os.freemem() / 1024 ** 3).toFixed(1)` },
        { task: 'Write <code>sum.mjs</code> that adds all numeric arguments: <code>node sum.mjs 4 5 10</code> prints <code>19</code>. Exit with code 2 and an error message if any argument is not a number.', sol: `const nums = process.argv.slice(2).map(Number);

if (nums.length === 0 || nums.some(Number.isNaN)) {
  console.error('usage: node sum.mjs <number> [number...]');
  process.exitCode = 2;
} else {
  console.log(nums.reduce((a, b) => a + b, 0));
}`, lang: 'mjs' },
        { task: 'Create a <code>.env</code> with <code>GREETING=Hola</code> and a script that prints it. Run it with <code>--env-file</code> and with <code>--watch</code> at the same time, then edit the script and watch it restart.', sol: `echo "GREETING=Hola" > .env
echo "console.log(process.env.GREETING ?? 'no greeting')" > hello.js
node --watch --env-file=.env hello.js`, lang: 'sh' },
        { task: 'Turn a script into a command: add a shebang, make it executable, and run it as <code>./today</code> to print today’s date as <code>YYYY-MM-DD</code>.', sol: `#!/usr/bin/env node
console.log(new Date().toISOString().slice(0, 10));
// then: chmod +x today && ./today` },
      ],
      quiz: [
        { q: 'What does <code>node -p "6 * 7"</code> do?', opts: ['Starts the REPL', 'Evaluates the expression and prints 42', 'Checks the syntax only', 'Profiles the code'], a: 1, why: '<code>-p</code>/<code>--print</code> evaluates the code and prints the result. <code>-e</code> evaluates without printing.' },
        { q: 'In <code>node app.js --port 8080</code>, what is <code>process.argv[2]</code>?', opts: ['<code>node</code>', '<code>app.js</code>', '<code>--port</code>', '<code>8080</code>'], a: 2, why: 'argv[0] is the node binary, argv[1] the script path, and your arguments start at argv[2].' },
        { q: 'Which built-in replaces <code>nodemon</code> for simple restart-on-save?', opts: ['<code>node --inspect</code>', '<code>node --watch</code>', '<code>node --run</code>', '<code>node --check</code>'], a: 1, why: '<code>--watch</code> restarts the process when the entry file or its imports change.' },
        { q: 'Why prefer <code>process.exitCode = 1</code> over <code>process.exit(1)</code>?', opts: ['exitCode is faster', 'exit() can cut off pending writes and logs; exitCode lets Node finish naturally', 'exit() is deprecated', 'exitCode also restarts the process'], a: 1, why: '<code>process.exit()</code> terminates right away; asynchronous work like flushing logs may be lost.' },
        { q: 'You run <code>node --env-file=.env app.js</code> but <code>PORT</code> is already exported as 3000 in your shell, and <code>.env</code> says 8080. What does the app see?', opts: ['8080', '3000', 'Both, as an array', 'An error'], a: 1, why: 'Existing environment variables take precedence; <code>--env-file</code> does not override them.' },
        { q: 'A script exits because an exception was never caught. What exit code does Node use?', opts: ['0', '1', '9', '13'], a: 1, why: 'An uncaught exception exits with code 1. 9 is invalid argument, 13 is an unsettled top-level await.' },
      ],
      keywords: ['REPL', 'process.argv', '--watch', '-e / -p', '--env-file', '--inspect', '--run', 'util.parseArgs', 'shebang', 'exit code', 'process.exitCode', 'NODE_OPTIONS'],
      docs: [
        ['Command-line API', 'https://nodejs.org/api/cli.html'],
        ['REPL', 'https://nodejs.org/api/repl.html'],
        ['util.parseArgs', 'https://nodejs.org/api/util.html#utilparseargsconfig'],
        ['Process exit codes', 'https://nodejs.org/api/process.html#exit-codes'],
      ],
      related: ['install-node', 'npm-basics', 'process-env', 'debugging', 'config'],
    },

    {
      id: 'npm-basics',
      stage: 'start',
      level: 1,
      e: '📜',
      title: 'npm and package.json: dependencies, semver and scripts',
      one: '<code>package.json</code> describes your project and its dependencies; npm installs them into <code>node_modules</code>, records the exact versions in <code>package-lock.json</code>, and runs your project’s <b>scripts</b>.',
      why: 'Every Node project starts with <code>package.json</code>. Getting it right decides whether a fresh clone installs the <b>same</b> code you tested, whether production images carry 400 MB of test tools, and whether a typo-squatted or hijacked package can run code on your laptop. Most “it broke after a fresh install” incidents trace back to semver ranges and lockfiles.',
      analogy: { e: '🛒', t: '<code>package.json</code> is your shopping list (“milk, any brand, 1–2 litres”). <code>package-lock.json</code> is the receipt from last time (“Brand X, 1.5 L, aisle 4”). <code>npm install</code> shops from the list; <code>npm ci</code> buys exactly what is on the receipt.' },
      sections: [
        {
          h: 'npm in one paragraph',
          p: '<p><b>npm</b> is three things: the <b>registry</b> at npmjs.com (millions of public packages), the <b>CLI</b> that ships with Node, and the <b>file format</b> (<code>package.json</code>) every Node tool understands. Start a project with <code>npm init -y</code>, add packages with <code>npm install</code>, and they land in <code>./node_modules</code>.</p>',
          code: `mkdir orders-api && cd orders-api
npm init -y                     # creates package.json with defaults
npm install fastify             # runtime dependency  → "dependencies"
npm install -D vitest eslint    # dev-only tools      → "devDependencies"
npm uninstall eslint
npm ls --depth=0                # what's installed at the top level
npm explain fastify             # why is this package here?`,
          lang: 'sh',
        },
        {
          h: 'Anatomy of package.json',
          p: '<ul><li><b><code>name</code></b> / <b><code>version</code></b> — identity; required to publish. Versions follow semver: <code>MAJOR.MINOR.PATCH</code>.</li><li><b><code>private: true</code></b> — refuses to publish by accident. Set it on every app.</li><li><b><code>type</code></b> — <code>"module"</code> makes <code>.js</code> files ES modules; omit it (or <code>"commonjs"</code>) for CommonJS.</li><li><b><code>main</code></b> — the entry file when someone requires your package (legacy). <b><code>exports</code></b> — the modern, stricter map of public entry points; it wins over <code>main</code>.</li><li><b><code>bin</code></b> — commands your package installs (e.g. <code>"orders-cli": "./bin/cli.js"</code>).</li><li><b><code>scripts</code></b> — named shell commands: <code>npm run dev</code>, <code>npm test</code>.</li><li><b><code>engines</code></b> — supported Node versions. <b><code>files</code></b> — what goes into the published tarball.</li></ul>',
          code: `{
  "name": "orders-api",
  "version": "1.4.2",
  "private": true,
  "type": "module",
  "main": "./src/server.js",
  "exports": { ".": "./src/server.js" },
  "engines": { "node": ">=24" },
  "scripts": {
    "start": "node src/server.js",
    "dev": "node --watch --env-file=.env src/server.js",
    "test": "node --test",
    "lint": "eslint ."
  },
  "dependencies": {
    "fastify": "^5.2.0",
    "pg": "^8.13.0"
  },
  "devDependencies": {
    "eslint": "^9.20.0"
  }
}`,
          lang: 'json',
        },
        {
          h: 'dependencies, devDependencies, peerDependencies',
          p: '<table class="cmp-table"><tr><th>Field</th><th>Meaning</th><th>Example</th></tr><tr><td><code>dependencies</code></td><td>Needed at <b>runtime</b>. Installed for your users and in production.</td><td><code>fastify</code>, <code>pg</code>, <code>zod</code></td></tr><tr><td><code>devDependencies</code></td><td>Only needed to <b>develop, test or build</b>. Skipped with <code>npm ci --omit=dev</code> and not installed when others depend on your package.</td><td><code>vitest</code>, <code>eslint</code>, <code>typescript</code></td></tr><tr><td><code>peerDependencies</code></td><td>“I plug into <i>your</i> copy of X.” Used by plugins so the app and the plugin share <b>one</b> instance. npm 7+ installs peers automatically and fails with <code>ERESOLVE</code> on conflicts.</td><td>a Fastify plugin declaring <code>"fastify": "5.x"</code></td></tr><tr><td><code>optionalDependencies</code></td><td>Install if possible; don’t fail if not (e.g. platform-specific binaries).</td><td>native speed-ups</td></tr></table>',
          tip: 'Rule of thumb for apps: if <code>node src/server.js</code> needs it in production, it is a <code>dependency</code>. If only your laptop and CI need it, it is a <code>devDependency</code>. Wrong placement either bloats your image or crashes production with <code>Cannot find package</code>.',
        },
        {
          h: 'Semver ranges: ^, ~ and exact',
          p: '<p>Semantic versioning promises: <b>PATCH</b> = bug fixes, <b>MINOR</b> = new features, backwards compatible, <b>MAJOR</b> = breaking changes. Ranges in <code>package.json</code> say which future versions you accept.</p><table class="cmp-table"><tr><th>Range</th><th>Accepts</th><th>Notes</th></tr><tr><td><code>^5.2.0</code></td><td><code>&gt;=5.2.0 &lt;6.0.0</code></td><td>Default for <code>npm install</code>. Minor + patch updates.</td></tr><tr><td><code>^0.4.2</code></td><td><code>&gt;=0.4.2 &lt;0.5.0</code></td><td>Below 1.0, <code>^</code> is stricter: the minor is treated as breaking.</td></tr><tr><td><code>~5.2.0</code></td><td><code>&gt;=5.2.0 &lt;5.3.0</code></td><td>Patch updates only.</td></tr><tr><td><code>5.2.0</code></td><td>exactly 5.2.0</td><td><code>npm install --save-exact</code>, or <code>save-exact=true</code> in <code>.npmrc</code>.</td></tr><tr><td><code>&gt;=18 &lt;23</code></td><td>explicit range</td><td>Common in <code>engines</code> and <code>peerDependencies</code>.</td></tr><tr><td><code>*</code> / <code>latest</code></td><td>anything</td><td>Never in real projects.</td></tr></table>',
          code: `npm view fastify version          # latest published version
npm view fastify versions --json  # every version
npm outdated                      # wanted (fits your range) vs latest
npm update                        # upgrade within your ranges
npm install fastify@latest        # jump to a new major (edits the range)`,
          lang: 'sh',
          tip: 'Semver is a promise made by humans. A “patch” release can still break you. The lockfile, tests and reading changelogs are what actually protect you.',
        },
        {
          h: 'package-lock.json, npm install vs npm ci',
          p: '<p><code>package-lock.json</code> records the <b>exact</b> version, download URL and integrity hash of every package in the tree — including dependencies of dependencies. <b>Commit it</b> for apps.</p><table class="cmp-table"><tr><th></th><th><code>npm install</code></th><th><code>npm ci</code></th></tr><tr><td>Use it</td><td>On your machine, when adding/updating packages</td><td>In CI, Docker builds, deploys</td></tr><tr><td>Reads</td><td><code>package.json</code> + lockfile</td><td>Lockfile only (must exist)</td></tr><tr><td>May change the lockfile?</td><td>Yes</td><td>Never — fails if it disagrees with <code>package.json</code></td></tr><tr><td><code>node_modules</code></td><td>Updates in place</td><td>Deletes and reinstalls from scratch</td></tr></table>',
          code: `# CI / Dockerfile: reproducible, fails loudly on drift
npm ci
npm ci --omit=dev       # production image: skip devDependencies
npm ci --ignore-scripts # don't run install scripts (safer in CI)`,
          lang: 'sh',
          tip: 'Merge conflict in <code>package-lock.json</code>? Don’t hand-edit it. Resolve <code>package.json</code>, then run <code>npm install</code> — npm can repair conflicted lockfiles itself.',
        },
        {
          h: 'npm scripts',
          p: '<p><code>scripts</code> are named shell commands. <code>npm run &lt;name&gt;</code> runs one; <code>start</code> and <code>test</code> have shortcuts (<code>npm start</code>, <code>npm test</code>). While a script runs:</p><ul><li><code>./node_modules/.bin</code> is on the <code>PATH</code>, so <code>"lint": "eslint ."</code> uses your local ESLint, no global install needed.</li><li><code>pre&lt;name&gt;</code> and <code>post&lt;name&gt;</code> scripts run automatically before/after it.</li><li>npm sets variables like <code>npm_lifecycle_event</code> (the script name) and <code>npm_package_name</code>.</li><li>Pass extra arguments after <code>--</code>: <code>npm test -- --test-name-pattern=orders</code>.</li></ul>',
          code: `# package.json:
#   "greet": "node -p \\"'running ' + process.env.npm_lifecycle_event + ' for ' + process.env.npm_package_name\\""
npm run greet`,
          lang: 'sh',
          out: `> orders-api@1.4.2 greet
> node -p "'running ' + process.env.npm_lifecycle_event + ' for ' + process.env.npm_package_name"

running greet for orders-api`,
          tip: '<code>npm run greet --silent</code> hides the two <code>&gt;</code> header lines. <code>node --run greet</code> starts much faster but skips <code>pre</code>/<code>post</code> hooks and the <code>npm_*</code> variables.',
        },
        {
          h: 'npx, global installs, pnpm and Yarn',
          p: '<p><b><code>npx</code></b> (<code>npm exec</code>) runs a package’s command: it uses the local <code>node_modules/.bin</code> copy if there is one, otherwise it downloads the package to a cache (asking first) and runs it. Use it for one-off tools and project generators instead of global installs.</p><p><b>Global installs</b> (<code>npm i -g</code>) are for CLIs you use everywhere. For project tools, prefer devDependencies so everyone gets the same version.</p><p><b>pnpm</b> and <b>Yarn</b> are alternative package managers that read the same <code>package.json</code>. pnpm stores each package version once on disk and links it into projects, so installs are fast and <code>node_modules</code> is strict (no access to packages you didn’t declare). Pick one per repo and commit its lockfile (<code>pnpm-lock.yaml</code>, <code>yarn.lock</code>).</p>',
          code: `npx eslint .                  # local eslint from node_modules/.bin
npx cowsay "deploy done"      # not installed? npx fetches it (asks first)
npm create vite@latest web    # runs the create-vite package
npm i -g npm-check-updates    # a global CLI you use in many projects

# same tasks in pnpm
pnpm install
pnpm add fastify
pnpm add -D vitest`,
          lang: 'sh',
        },
        {
          h: 'Supply-chain hygiene and npm audit',
          p: '<p>Every dependency is code that runs with <b>your</b> permissions — and packages can run <code>preinstall</code>/<code>postinstall</code> scripts the moment you install them. Real attacks have hijacked popular packages (in 2025, maintainers of widely used packages such as <code>chalk</code> and <code>debug</code> were phished and malicious versions were briefly published).</p><ul><li><code>npm audit</code> lists known vulnerabilities in your tree; <code>npm audit fix</code> upgrades within your ranges. <code>npm audit --omit=dev</code> focuses on what ships.</li><li>Use <code>npm ci</code> with a committed lockfile so a new malicious version can’t sneak in on deploy.</li><li>Consider <code>--ignore-scripts</code> in CI, and review new dependencies: weekly downloads, maintainers, recent ownership changes.</li><li>Fewer dependencies = smaller attack surface. Node’s built-ins (<code>fetch</code>, <code>node:test</code>, <code>--env-file</code>, <code>util.parseArgs</code>, <code>crypto.randomUUID</code>) replace many tiny packages.</li></ul>',
          code: `npm audit
npm audit --omit=dev
npm audit fix            # safe upgrades within your semver ranges
npm config set ignore-scripts true   # opt out of install scripts globally`,
          lang: 'sh',
          tip: 'Typosquatting is common: <code>expres</code>, <code>reqeust</code>, <code>loadsh</code>. Copy package names from the official docs, not from memory.',
        },
      ],
      gotchas: [
        'Not committing <code>package-lock.json</code> means every fresh install may resolve different versions. “Works on my machine” guaranteed.',
        '<code>^0.x</code> ranges are much tighter than <code>^1.x</code>: <code>^0.4.2</code> never installs <code>0.5.0</code>.',
        'Putting a runtime package in <code>devDependencies</code> works locally, then crashes in production with <code>ERR_MODULE_NOT_FOUND</code> after <code>npm ci --omit=dev</code>.',
        '<code>npm install some-pkg</code> silently writes a <code>^</code> range. Use <code>--save-exact</code> if your team pins exact versions.',
        '<code>npx some-tool</code> with a typo can download and run a completely different (possibly malicious) package. Read the confirmation prompt.',
        '<code>npm audit</code> reports are noisy: many “high” findings are in dev-only tools or unreachable code paths. Triage with <code>--omit=dev</code> instead of blindly running <code>npm audit fix --force</code>, which can install breaking majors.',
      ],
      tryit: [
        { task: 'Create a new project, install <code>fastify</code> as a dependency and <code>vitest</code> as a devDependency, then check both landed in the right section.', sol: `mkdir demo && cd demo
npm init -y
npm install fastify
npm install -D vitest
npm pkg get dependencies devDependencies`, lang: 'sh' },
        { task: 'Add a <code>dev</code> script that starts <code>src/server.js</code> in watch mode with <code>.env</code> loaded, and a <code>pretest</code> script that runs the linter before tests.', sol: `{
  "scripts": {
    "dev": "node --watch --env-file=.env src/server.js",
    "lint": "eslint .",
    "pretest": "npm run lint",
    "test": "node --test"
  }
}`, lang: 'json' },
        { task: 'Which versions does each range accept? <code>^2.3.1</code>, <code>~2.3.1</code>, <code>^0.2.3</code>, <code>2.x</code>.', sol: `^2.3.1  →  >=2.3.1 <3.0.0
~2.3.1  →  >=2.3.1 <2.4.0
^0.2.3  →  >=0.2.3 <0.3.0
2.x     →  >=2.0.0 <3.0.0`, lang: 'text' },
        { task: 'Simulate CI: delete <code>node_modules</code>, install exactly from the lockfile without dev dependencies or install scripts, and list known vulnerabilities in what ships.', sol: `rm -rf node_modules
npm ci --omit=dev --ignore-scripts
npm audit --omit=dev`, lang: 'sh' },
      ],
      quiz: [
        { q: 'What does <code>"^1.4.2"</code> allow?', opts: ['Exactly 1.4.2', '<code>&gt;=1.4.2 &lt;1.5.0</code>', '<code>&gt;=1.4.2 &lt;2.0.0</code>', 'Any version'], a: 2, why: 'Caret allows minor and patch updates within the same major (for versions ≥ 1.0.0).' },
        { q: 'Which command should a CI pipeline use to install dependencies?', opts: ['<code>npm install</code>', '<code>npm update</code>', '<code>npm ci</code>', '<code>npx install</code>'], a: 2, why: '<code>npm ci</code> installs exactly from the lockfile, never modifies it, and fails if it is out of sync with package.json.' },
        { q: 'A Fastify plugin needs to use the <b>app’s</b> Fastify instance, not its own copy. Where should it list <code>fastify</code>?', opts: ['dependencies', 'devDependencies', 'peerDependencies', 'bundledDependencies'], a: 2, why: 'peerDependencies say “the host app provides this”, so there is a single shared copy.' },
        { q: 'While <code>npm run lint</code> runs <code>"eslint ."</code>, how is <code>eslint</code> found without a global install?', opts: ['npm downloads it each time', '<code>node_modules/.bin</code> is added to PATH', 'It is built into Node', 'npm searches the whole disk'], a: 1, why: 'npm prepends <code>./node_modules/.bin</code> to PATH for scripts, so locally installed CLIs just work.' },
        { q: 'Why commit <code>package-lock.json</code> in an application repo?', opts: ['npm refuses to run without it', 'So every install resolves the same exact versions you tested', 'It makes installs smaller', 'It stores your npm password'], a: 1, why: 'The lockfile pins the full dependency tree, so teammates, CI and production get identical code.' },
        { q: 'What does <code>npx some-cli</code> do if <code>some-cli</code> is not installed locally?', opts: ['Fails immediately', 'Offers to download it to a cache and run it', 'Installs it globally forever', 'Adds it to dependencies'], a: 1, why: 'npx resolves local bins first; otherwise it fetches the package to its cache (after a prompt) and runs it.' },
      ],
      keywords: ['package.json', 'semver', 'caret ^', 'tilde ~', 'package-lock.json', 'npm ci', 'devDependencies', 'peerDependencies', 'npm scripts', 'npx', 'npm audit', 'pnpm'],
      docs: [
        ['package.json reference (npm)', 'https://docs.npmjs.com/cli/v11/configuring-npm/package-json'],
        ['npm ci', 'https://docs.npmjs.com/cli/v11/commands/npm-ci'],
        ['npm scripts', 'https://docs.npmjs.com/cli/v11/using-npm/scripts'],
        ['About semantic versioning', 'https://docs.npmjs.com/about-semantic-versioning'],
        ['Node.js packages (package.json fields Node reads)', 'https://nodejs.org/api/packages.html'],
      ],
      related: ['install-node', 'modules-cjs-esm', 'first-script', 'security', 'ecosystem'],
    },

    {
      id: 'modules-cjs-esm',
      stage: 'start',
      level: 2,
      e: '🧩',
      title: 'Modules: CommonJS vs ES Modules',
      one: 'Node has two module systems: the original <b>CommonJS</b> (<code>require</code> / <code>module.exports</code>) and standard <b>ES Modules</b> (<code>import</code> / <code>export</code>). New code should use ESM; you still need to read, call and debug CommonJS.',
      ver: 'require(esm): Node 22.12+ / 20.19+',
      why: 'Module errors are some of the most confusing in Node: <code>require is not defined in ES module scope</code>, <code>Cannot use import statement outside a module</code>, <code>ERR_REQUIRE_ESM</code>, <code>ERR_PACKAGE_PATH_NOT_EXPORTED</code>. They all come from a few simple rules about <b>which</b> system a file uses and how the two talk to each other. Learn the rules once and these errors become five-second fixes.',
      analogy: { e: '🔌', t: 'CommonJS and ESM are like two plug standards in one house. Most appliances now use the new plug (ESM), some old ones still use the old plug (CJS). Node gives you adapters that work in most directions — but you need to know which plug each socket expects.' },
      sections: [
        {
          h: 'Why there are two systems',
          p: '<p>JavaScript had <b>no module system</b> when Node was born in 2009, so Node adopted <b>CommonJS</b>: <code>require()</code> loads a file synchronously and returns whatever it put on <code>module.exports</code>. In 2015 the language itself gained <b>ES Modules</b> (<code>import</code>/<code>export</code>), which browsers, Deno, Bun and bundlers all use. Node has supported ESM without flags since v12.</p><table class="cmp-table"><tr><th></th><th>CommonJS</th><th>ES Modules</th></tr><tr><td>Syntax</td><td><code>require()</code>, <code>module.exports</code></td><td><code>import</code>, <code>export</code></td></tr><tr><td>Loading</td><td>Synchronous, at runtime, anywhere in code</td><td>Static graph, parsed before running; async loading</td></tr><tr><td>Exports</td><td>A value (copied when destructured)</td><td><b>Live bindings</b></td></tr><tr><td>Top-level <code>await</code></td><td>No</td><td>Yes</td></tr><tr><td>Strict mode</td><td>Opt-in</td><td>Always</td></tr><tr><td><code>__dirname</code></td><td>Yes</td><td>Use <code>import.meta.dirname</code></td></tr><tr><td>File extensions in paths</td><td>Optional</td><td><b>Required</b> for relative imports</td></tr></table>',
        },
        {
          h: 'CommonJS: require and module.exports',
          p: '<p>Each file is a module. Whatever you assign to <code>module.exports</code> is what <code>require()</code> returns. <code>exports</code> is just a shortcut variable that starts out pointing at the same object.</p>',
          code: `// price.js
const VAT = 0.2;
function withVat(net) { return Math.round(net * (1 + VAT) * 100) / 100; }

module.exports = { withVat, VAT };     // replace the whole export object
// exports.withVat = withVat;          // or add properties one by one
// exports = { withVat };              // BUG: rebinds the local variable only

// checkout.js
const { withVat } = require('./price');   // .js extension optional
const express = require('express');       // bare name → node_modules
const fs = require('node:fs');            // core module`,
          tip: 'A <code>require()</code> call can appear anywhere — inside an <code>if</code>, inside a function. That is convenient, but it also means tools can’t know your dependency graph without running the code.',
        },
        {
          h: 'Under the hood: caching and the wrapper',
          p: '<p>The first <code>require()</code> of a file runs it and stores <code>module.exports</code> in <code>require.cache</code>. Every later <code>require()</code> of the same resolved path returns the <b>same object</b> without running the file again — which is why a module is a natural singleton (a DB pool, a config object).</p>',
          code: `// counter.js
console.log('counter.js is loading');
let count = 0;
module.exports = { increment() { return ++count; } };

// main.js
const a = require('./counter');
const b = require('./counter');   // cached: the file does NOT run again
a.increment();
console.log(b.increment());        // same object, shared state
console.log(a === b);`,
          out: `counter.js is loading
2
true`,
        },
        {
          h: 'Where __dirname comes from',
          p: '<p>Node wraps every CommonJS file in a function before running it, roughly <code>(function (exports, require, module, __filename, __dirname) { …your code… })</code>. That is why those five names exist in every CJS file without being imported, why top-level variables don’t leak into the global scope, and why top-level <code>return</code> works.</p>',
          code: `// wrapper.js — every CommonJS file is secretly wrapped in a function
console.log(arguments.length);              // the wrapper's 5 parameters
console.log(typeof exports, typeof require, typeof module);
console.log(__filename.endsWith('wrapper.js'), __dirname === require('node:path').dirname(__filename));
console.log(this === module.exports);       // top-level this is exports`,
          out: `5
object function object
true true
true`,
        },
        {
          h: 'ES Modules: import, export, live bindings',
          p: '<p>ESM uses static <code>import</code>/<code>export</code> statements. Node builds the whole module graph <b>before</b> running any code, so a typo in an import name fails immediately. Imports are <b>live bindings</b>: you see the exporter’s current value, not a copy.</p>',
          code: `// stats.mjs
export let count = 0;
export function increment() { count++; }
export default function report() { return \`count=\${count}\`; }

// main.mjs
import report, { count, increment } from './stats.mjs';   // extension required!

console.log(count);     // 0
increment();
console.log(count);     // 1 — a live view of the exporter's variable
console.log(report());`,
          lang: 'mjs',
          out: `0
1
count=1`,
          tip: 'In CommonJS, <code>const { count } = require(\'./stats.cjs\')</code> copies the number once — it stays <code>0</code> forever. Live bindings are one reason ESM handles circular imports more predictably.',
        },
        {
          h: 'How Node decides which system a file uses',
          p: '<ol><li><code>.mjs</code> → always ESM. <code>.cjs</code> → always CommonJS.</li><li><code>.js</code> → look at the <b>nearest</b> <code>package.json</code>: <code>"type": "module"</code> means ESM; <code>"type": "commonjs"</code> or no <code>type</code> means CommonJS.</li><li>No <code>type</code> field and the <code>.js</code> file uses <code>import</code>/<code>export</code>? Recent Node versions detect the ESM syntax and run it as ESM anyway (“syntax detection”), but setting <code>"type"</code> explicitly is faster and clearer.</li></ol><p>The classic errors map straight onto these rules:</p><ul><li><code>ReferenceError: require is not defined in ES module scope</code> — you are in ESM. Use <code>import</code>, or <code>createRequire</code>.</li><li><code>SyntaxError: Cannot use import statement outside a module</code> — older Node treated the file as CJS. Rename to <code>.mjs</code> or set <code>"type": "module"</code>.</li><li><code>ERR_MODULE_NOT_FOUND</code> for <code>./utils</code> — ESM needs the full path: <code>./utils.js</code> (and no automatic <code>index.js</code>).</li></ul>',
          code: `{
  "name": "billing-service",
  "type": "module"
}`,
          lang: 'json',
        },
        {
          h: 'ESM goodies: import.meta, top-level await, dynamic import()',
          p: '<p>ESM has no <code>__dirname</code>, <code>__filename</code>, <code>require</code> or <code>module</code>. Instead: <code>import.meta.dirname</code> and <code>import.meta.filename</code> (Node 20.11+), and <code>import.meta.url</code> (a <code>file://</code> URL). You can <code>await</code> at the top level, and <code>import()</code> loads a module on demand — in both ESM and CJS.</p>',
          code: `// report.mjs
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

console.log(typeof __dirname);                      // not defined in ESM
console.log(import.meta.filename.endsWith('report.mjs'));

// top-level await: no async wrapper function needed
const pkg = JSON.parse(await readFile(join(import.meta.dirname, 'package.json'), 'utf8'));
console.log(pkg.name);

// dynamic import(): load a heavy module only when needed
if (process.argv.includes('--csv')) {
  const { stringify } = await import('./csv.mjs');
  console.log(stringify([['id', 'total'], [1, 9.5]]));
}`,
          lang: 'mjs',
          out: `undefined
true
billing-service`,
          tip: 'JSON can be imported directly in ESM with an import attribute: <code>import pkg from \'./package.json\' with { type: \'json\' };</code>',
        },
        {
          h: 'Interop: mixing the two',
          p: '<p><b>ESM importing CJS</b> always works. The default import is <code>module.exports</code>; named imports work when Node can detect them by statically scanning the CJS file (patterns like <code>exports.x = …</code> and <code>module.exports = { x }</code>).</p><p><b>CJS requiring ESM</b>: for years this threw <code>ERR_REQUIRE_ESM</code>, forcing <code>await import()</code>. Since <b>Node 22.12 and 20.19</b>, <code>require()</code> can load ES modules without a flag (it no longer prints an experimental warning on Node 24), returning the module namespace object. One limit: if the ES module (or anything it imports) uses <b>top-level <code>await</code></b>, <code>require()</code> throws <code>ERR_REQUIRE_ASYNC_MODULE</code> — use <code>import()</code> for those.</p>',
          code: `// legacy.cjs — an old CommonJS helper
exports.toCents = (n) => Math.round(n * 100);
module.exports.currency = 'EUR';

// tax.mjs — a modern ES module
export const VAT = 0.2;
export default function addVat(n) { return n * (1 + VAT); }

// app.mjs — ESM importing CJS
import legacy, { toCents, currency } from './legacy.cjs';
console.log(legacy.toCents(9.99), toCents(1.5), currency);

// app.cjs — CJS requiring ESM (Node 22.12+ / 20.19+)
const tax = require('./tax.mjs');
console.log(tax.VAT, tax.default(100));`,
          out: `999 150 EUR
0.2 120`,
          tip: 'Need <code>require</code> inside ESM (e.g. for a CJS-only package or <code>require.resolve</code>)? <code>import { createRequire } from \'node:module\'; const require = createRequire(import.meta.url);</code>. Check support at runtime with <code>process.features.require_module</code>.',
        },
        {
          h: 'Resolution and the "exports" field',
          p: '<p>For a <b>bare specifier</b> like <code>\'money\'</code>, Node looks in <code>./node_modules/money</code>, then <code>../node_modules/money</code>, and so on up to the filesystem root. Core modules are matched first; always write them with the <code>node:</code> prefix (some newer ones, like <code>node:test</code> and <code>node:sqlite</code>, <b>only</b> work with it).</p><p>Inside the package, the <code>"exports"</code> field is the public API: only listed paths can be imported, and <b>conditions</b> pick different files for <code>import</code> vs <code>require</code>.</p>',
          code: `// node_modules/money/package.json
{
  "name": "money",
  "exports": {
    ".": { "import": "./lib/index.mjs", "require": "./lib/index.cjs" },
    "./format": "./lib/format.js"
  }
}

// app.mjs
import { flavour } from 'money';                    // → lib/index.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

console.log('import  →', flavour);
console.log('require →', require('money').flavour);  // → lib/index.cjs
console.log(require('money/format').format(1999));
try {
  require('money/internal/x.js');                   // not listed in "exports"
} catch (err) {
  console.log(err.code);
}`,
          lang: 'mjs',
          out: `import  → esm
require → cjs
19.99
ERR_PACKAGE_PATH_NOT_EXPORTED`,
          tip: 'Shipping a package with separate ESM and CJS builds risks the <b>dual package hazard</b>: an app can end up with two copies (two singletons, failing <code>instanceof</code>). With <code>require(esm)</code> available, many libraries now ship ESM only.',
        },
      ],
      gotchas: [
        '<code>exports = { … }</code> does nothing useful — it rebinds a local variable. Use <code>module.exports = { … }</code> or add properties to <code>exports</code>.',
        'Relative ESM imports need the file extension: <code>import \'./db.js\'</code>, even when the source is TypeScript compiled to <code>.js</code>.',
        'ESM has no <code>__dirname</code>. Use <code>import.meta.dirname</code> (Node 20.11+) or <code>path.dirname(fileURLToPath(import.meta.url))</code> on older versions.',
        '<code>"type": "module"</code> applies to every <code>.js</code> file under that <code>package.json</code> — including config files like <code>.eslintrc.js</code>. Rename those to <code>.cjs</code> if they use <code>require</code>.',
        '<code>require()</code> of an ES module that uses top-level <code>await</code> throws <code>ERR_REQUIRE_ASYNC_MODULE</code>. Use <code>await import()</code> instead.',
        'Named imports from CommonJS depend on static analysis. If a CJS library builds <code>module.exports</code> dynamically, <code>import { x } from \'lib\'</code> fails — use the default import and destructure.',
        'The module cache is keyed by resolved file path. Two copies of the same package in different <code>node_modules</code> folders are two separate modules with separate state.',
      ],
      tryit: [
        { task: 'Create a <code>config.mjs</code> that exports a default config object and a named <code>isProduction</code> boolean based on <code>NODE_ENV</code>. Import both from <code>server.mjs</code>.', sol: `// config.mjs
export const isProduction = process.env.NODE_ENV === 'production';
export default { port: Number(process.env.PORT ?? 3000), isProduction };

// server.mjs
import config, { isProduction } from './config.mjs';
console.log(config.port, isProduction);`, lang: 'mjs' },
        { task: 'In an ES module, read a <code>templates/welcome.html</code> file that lives next to the module, regardless of the current working directory.', hint: 'Use <code>import.meta.dirname</code>, not <code>process.cwd()</code>.', sol: `import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const html = await readFile(join(import.meta.dirname, 'templates', 'welcome.html'), 'utf8');
console.log(html.length);`, lang: 'mjs' },
        { task: 'Convert this CommonJS module to ESM: <code>const crypto = require(\'crypto\'); module.exports.newId = () =&gt; crypto.randomUUID();</code>', sol: `import { randomUUID } from 'node:crypto';

export const newId = () => randomUUID();`, lang: 'mjs' },
        { task: 'From a CommonJS file, load an ES module that might use top-level await. Make it work either way.', sol: `// app.cjs
async function main() {
  const { default: addVat } = await import('./tax.mjs');  // works for any ESM
  console.log(addVat(100));
}
main();` },
      ],
      quiz: [
        { q: 'A <code>.js</code> file sits in a folder whose <code>package.json</code> has <code>"type": "module"</code>. How does Node treat it?', opts: ['As CommonJS', 'As an ES module', 'As JSON', 'It depends on the file name'], a: 1, why: 'With <code>"type": "module"</code>, <code>.js</code> files are ES modules. Use <code>.cjs</code> for CommonJS files in such a package.' },
        { q: 'You <code>require(\'./db\')</code> from three different files. How many times does <code>db.js</code> execute?', opts: ['Three', 'Once — later calls return the cached exports', 'Zero until first use', 'Once per CPU core'], a: 1, why: 'require caches modules by resolved path. Later requires return the same <code>module.exports</code> object.' },
        { q: 'Which is the ESM replacement for <code>__dirname</code>?', opts: ['<code>process.cwd()</code>', '<code>import.meta.dirname</code>', '<code>module.dirname</code>', '<code>globalThis.__dirname</code>'], a: 1, why: '<code>import.meta.dirname</code> (Node 20.11+) gives the directory of the current module. <code>process.cwd()</code> is where the process was started, which is different.' },
        { q: 'In modern Node (22.12+), what happens when CommonJS calls <code>require()</code> on an ES module that uses top-level await?', opts: ['It works normally', 'It returns a promise', 'It throws <code>ERR_REQUIRE_ASYNC_MODULE</code>', 'It blocks until the await finishes'], a: 2, why: 'require(esm) only supports synchronous module graphs. Modules with top-level await must be loaded with <code>import()</code>.' },
        { q: '<code>import { helper } from \'./utils\'</code> fails with <code>ERR_MODULE_NOT_FOUND</code>, but <code>utils.js</code> exists. Why?', opts: ['ESM doesn’t support relative paths', 'ESM requires the file extension: <code>./utils.js</code>', 'helper is not exported', 'You need <code>node --experimental-modules</code>'], a: 1, why: 'Node’s ESM resolver does not guess extensions or index files for relative imports.' },
        { q: 'What does the <code>"exports"</code> field in a library’s package.json do?', opts: ['Lists the library’s dependencies', 'Defines which entry points can be imported and which file each condition (import/require) gets', 'Sets the Node version', 'Marks the package private'], a: 1, why: '<code>exports</code> encapsulates the package: unlisted subpaths throw <code>ERR_PACKAGE_PATH_NOT_EXPORTED</code>, and conditions choose files per environment.' },
        { q: 'In ESM, you <code>import { count } from \'./stats.mjs\'</code>, then call a function that increments <code>count</code> inside stats.mjs. What does your <code>count</code> show?', opts: ['The old value — imports are copies', 'The new value — imports are live bindings', 'undefined', 'A TypeError'], a: 1, why: 'ES module imports are live, read-only views of the exporter’s variables.' },
      ],
      keywords: ['CommonJS', 'ES Modules', 'require', 'module.exports', 'require.cache', 'module wrapper', 'live bindings', '"type": "module"', 'import.meta.dirname', 'dynamic import()', 'require(esm)', '"exports" field'],
      docs: [
        ['ECMAScript modules', 'https://nodejs.org/api/esm.html'],
        ['CommonJS modules', 'https://nodejs.org/api/modules.html'],
        ['Packages: "type" and "exports"', 'https://nodejs.org/api/packages.html'],
        ['Loading ECMAScript modules using require()', 'https://nodejs.org/api/modules.html#loading-ecmascript-modules-using-require'],
        ['MDN: JavaScript modules', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules'],
      ],
      related: ['npm-basics', 'node-vs-browser', 'typescript', 'path-url'],
    },

    {
      id: 'node-vs-browser',
      stage: 'start',
      level: 1,
      e: '🌍',
      title: 'Node vs the browser: same language, different world',
      one: 'Node and browsers both run JavaScript and share many <b>web APIs</b> (<code>fetch</code>, <code>URL</code>, <code>AbortController</code>, streams), but Node has no DOM, adds <code>process</code>, <code>Buffer</code>, files and sockets, and runs with your full user permissions.',
      why: 'Code copied from a front-end tutorial crashes in Node on <code>window</code> or <code>localStorage</code>; code copied from a Node tutorial crashes in the browser on <code>fs</code> or <code>process</code>. Knowing exactly which APIs are shared lets you write code that runs in both (validation, formatting, API clients) — and knowing that Node has <b>no sandbox</b> changes how you treat every npm package you install.',
      analogy: { e: '🏠', t: 'The browser is a hotel room: comfortable, but you can’t knock down walls, and the front desk (the same-origin policy) controls who you talk to. Node is your own house: you can rewire it, open any door, and talk to anyone — which also means a careless guest (a bad package) can do the same.' },
      sections: [
        {
          h: 'Same engine, different host',
          p: '<p>The language — syntax, <code>Array</code>, <code>Promise</code>, <code>Map</code>, classes — is the same <b>ECMAScript</b> everywhere. What differs is the <b>host</b>: the objects and APIs the environment adds around the language.</p><table class="cmp-table"><tr><th></th><th>Browser</th><th>Node.js</th></tr><tr><td>Main job</td><td>UI: render pages, react to clicks</td><td>Servers, CLIs, tooling, scripts</td></tr><tr><td>Global object</td><td><code>window</code> (also <code>globalThis</code>)</td><td><code>globalThis</code> (legacy alias <code>global</code>)</td></tr><tr><td>DOM</td><td><code>document</code>, <code>HTMLElement</code>…</td><td>None</td></tr><tr><td>Files</td><td>Only what the user picks</td><td>Full access via <code>node:fs</code></td></tr><tr><td>Network</td><td><code>fetch</code>, WebSocket; limited by CORS</td><td><code>fetch</code>, raw TCP/UDP, HTTP servers; no CORS</td></tr><tr><td>Modules</td><td>ESM via <code>&lt;script type="module"&gt;</code></td><td>ESM + CommonJS</td></tr><tr><td>Security</td><td>Sandboxed per origin</td><td>Runs with the OS user’s permissions</td></tr><tr><td>Who controls the version</td><td>Your users’ browsers</td><td><b>You</b> pick the Node version</td></tr></table>',
        },
        {
          h: 'Globals: what exists where',
          p: '<p><code>globalThis</code> is the portable name for the global object in every environment. Node adds its own globals — <code>process</code> (env vars, argv, exit, memory), <code>Buffer</code> (binary data) — and, in CommonJS files, the per-module <code>require</code>, <code>module</code>, <code>__dirname</code>.</p>',
          code: `// globals.mjs — which "global" things exist in Node?
console.log(typeof window, typeof document);                    // browser-only
console.log(globalThis === global);                             // Node's legacy alias
console.log(typeof process, typeof Buffer);                     // Node-only
console.log(typeof fetch, typeof URL, typeof structuredClone);  // shared web APIs
console.log(typeof navigator, typeof WebSocket);                // Node 21+ / 22+`,
          lang: 'mjs',
          out: `undefined undefined
true
object function
function function function
object function`,
          tip: 'To detect Node at runtime, check <code>typeof process !== \'undefined\' &amp;&amp; process.versions?.node</code> — not <code>typeof window</code>, since Deno, Bun, workers and test environments blur that line.',
        },
        {
          h: 'Web APIs you already know, built into Node',
          p: '<p>Modern Node implements many browser standards, so the same code works on both sides: <code>fetch</code>, <code>Request</code>/<code>Response</code>/<code>Headers</code>, <code>FormData</code>, <code>URL</code>/<code>URLSearchParams</code>, <code>AbortController</code>/<code>AbortSignal</code>, <code>EventTarget</code>, <code>TextEncoder</code>/<code>TextDecoder</code>, <code>structuredClone</code>, <code>Blob</code>, Web Streams (<code>ReadableStream</code>…), <code>crypto.randomUUID()</code> and Web Crypto (<code>crypto.subtle</code>), <code>performance.now()</code>, <code>BroadcastChannel</code>, and a <code>WebSocket</code> <b>client</b> (Node 22+).</p>',
          code: `// web.mjs — the same web APIs you know from the browser
const url = new URL('/v1/orders?status=paid&page=2', 'https://api.example.com');
console.log(url.hostname, url.searchParams.get('page'));

url.searchParams.set('page', '3');
console.log(url.href);

// Deep copy that keeps Dates, Maps and Sets (JSON can't)
const order = { id: 7, createdAt: new Date(0), tags: new Set(['gift']) };
const copy = structuredClone(order);
console.log(copy.createdAt instanceof Date, copy.tags.has('gift'), copy !== order);

// Text <-> bytes
const bytes = new TextEncoder().encode('héllo');
console.log(bytes.length, new TextDecoder().decode(bytes));

console.log(crypto.randomUUID().length);`,
          lang: 'mjs',
          out: `api.example.com 2
https://api.example.com/v1/orders?status=paid&page=3
true true true
6 héllo
36`,
          tip: 'Node’s <code>WebSocket</code> global is a <b>client</b> only. To accept WebSocket connections on a server you still need a library such as <code>ws</code> (see the WebSockets lesson).',
        },
        {
          h: 'Binary data: Buffer and Uint8Array',
          p: '<p>Browsers use <code>ArrayBuffer</code> and typed arrays like <code>Uint8Array</code>. Node has those too, plus <b><code>Buffer</code></b> — a <code>Uint8Array</code> subclass with handy methods for encodings (<code>utf8</code>, <code>base64</code>, <code>hex</code>) that most Node APIs return when you don’t ask for a string.</p>',
          code: `const buf = Buffer.from('Node ✓', 'utf8');

console.log(buf);                         // raw bytes in hex
console.log(buf.length);                  // bytes, not characters
console.log(buf.toString('base64'));
console.log(buf instanceof Uint8Array);   // Buffer IS a Uint8Array subclass`,
          out: `<Buffer 4e 6f 64 65 20 e2 9c 93>
8
Tm9kZSDinJM=
true`,
          tip: 'Writing a library that should also run in browsers? Accept and return <code>Uint8Array</code>; a <code>Buffer</code> will still be accepted because it <i>is</i> one.',
        },
        {
          h: 'Real power: files, network, processes',
          p: '<p>Node can do things no web page is allowed to: read and write any file the user can, listen on ports, open raw TCP connections, spawn other programs, read environment variables. And since there is no same-origin policy, <code>fetch</code> from Node can call <b>any</b> URL — CORS is a browser rule, enforced by browsers, not by servers or Node.</p>',
          code: `// sync-rates.mjs — fetch data from an API and cache it on disk
import { writeFile } from 'node:fs/promises';

const res = await fetch('https://api.example.com/v1/fx-rates', {
  headers: { authorization: \`Bearer \${process.env.FX_API_TOKEN}\` },  // secrets stay on the server
  signal: AbortSignal.timeout(5_000),   // give up after 5 s
});
if (!res.ok) throw new Error(\`rates API returned \${res.status}\`);

await writeFile('rates.json', JSON.stringify(await res.json(), null, 2));
console.log('saved rates.json');`,
          lang: 'mjs',
          tip: 'This is why API keys belong in Node, never in browser code: everything shipped to a browser can be read by its user.',
        },
        {
          h: 'Security model: no sandbox by default',
          p: '<p>A browser tab can’t read <code>~/.ssh</code>. A Node script can — and so can <b>every npm package it loads</b>, including deep transitive dependencies and their install scripts. Node trusts the code you run.</p><p>The <b>permission model</b> (<code>--permission</code>, stable on current LTS lines) lets you opt into restrictions: with it, file-system reads/writes, child processes, worker threads and native addons are denied unless allowed with flags like <code>--allow-fs-read</code>, <code>--allow-fs-write</code> and <code>--allow-child-process</code>. Code can check with <code>process.permission.has(\'fs.write\')</code>.</p>',
          code: `# app.mjs writes a file. Allow reads everywhere, but no writes:
node --permission --allow-fs-read="*" app.mjs

# app.mjs:
#   import { writeFile } from 'node:fs/promises';
#   try { await writeFile('x.txt', 'hi'); } catch (e) { console.log(e.code); }`,
          lang: 'sh',
          out: `ERR_ACCESS_DENIED`,
          tip: 'The permission model is a seat belt for <b>your</b> code, not a sandbox for hostile code — the docs are explicit that it does not protect against malicious code. For untrusted code, use OS-level isolation: containers, separate users, VMs.',
        },
        {
          h: 'Small differences that bite',
          p: '<ul><li><b>Timers</b>: in Node, <code>setTimeout</code> returns a <code>Timeout</code> object (with <code>.unref()</code> and <code>.ref()</code>), not a number. <code>clearTimeout</code> still works the same.</li><li><b>Top-level <code>var</code></b>: in a browser classic script it becomes a property of <code>window</code>; in a Node module it stays local to the file.</li><li><b>Top-level <code>this</code></b>: <code>undefined</code> in ES modules, <code>module.exports</code> in CommonJS, <code>window</code> in a browser classic script.</li><li><b>Missing browser APIs</b>: <code>alert</code>, <code>document</code>, <code>window.location</code>. Libraries that touch them at import time crash in Node (a classic server-side-rendering bug).</li><li><b>Where code runs</b>: “edge” runtimes (e.g. Cloudflare Workers) implement web-standard APIs but not all of Node’s; check before relying on <code>node:fs</code> or <code>node:child_process</code> there.</li></ul>',
          code: `// differences.js (CommonJS)
var region = 'eu-west-1';
console.log(globalThis.region);             // module scope: not on the global
console.log(this === module.exports);       // CJS top-level this

const t = setTimeout(() => {}, 1000);
console.log(typeof t, typeof t.unref);      // a Timeout object, not a number
clearTimeout(t);`,
          out: `undefined
true
object function`,
        },
      ],
      gotchas: [
        '<code>window</code>, <code>document</code> and <code>localStorage</code> are not available in Node. Code that touches them at module load time throws a <code>ReferenceError</code> during server-side rendering.',
        'CORS does not apply to Node. If your <code>fetch</code> works from Node but not from the browser, the server is missing CORS headers — Node simply never checks them.',
        '<code>Buffer.length</code> counts <b>bytes</b>, not characters: <code>Buffer.from(\'✓\').length</code> is 3.',
        'In Node, <code>setTimeout</code> returns an object. Code that stores timer IDs in a number-typed field (or sends them as JSON) breaks.',
        'Every npm package runs with your full permissions. A “harmless” dependency can read env vars, files and SSH keys — Node has no sandbox by default.',
        'Node’s global <code>WebSocket</code> is a client. It can’t accept incoming WebSocket connections.',
      ],
      tryit: [
        { task: 'Write a function <code>buildSearchUrl(base, params)</code> using <code>URL</code> and <code>URLSearchParams</code> that works unchanged in Node and the browser.', sol: `export function buildSearchUrl(base, params) {
  const url = new URL('/search', base);
  for (const [key, value] of Object.entries(params)) {
    if (value != null) url.searchParams.set(key, String(value));
  }
  return url.href;
}

console.log(buildSearchUrl('https://shop.example.com', { q: 'red shoes', page: 2, sort: null }));
// https://shop.example.com/search?q=red+shoes&page=2`, lang: 'mjs' },
        { task: 'Encode the string <code>"api-user:s3cret"</code> to base64 with <code>Buffer</code>, then decode it back. (This is how HTTP Basic auth headers are built.)', sol: `const encoded = Buffer.from('api-user:s3cret', 'utf8').toString('base64');
console.log(encoded);                                   // YXBpLXVzZXI6czNjcmV0
console.log(Buffer.from(encoded, 'base64').toString('utf8'));` },
        { task: 'Write an <code>isNode()</code> helper that returns <code>true</code> in Node and <code>false</code> in a browser without throwing in either.', sol: `function isNode() {
  return typeof process !== 'undefined' && typeof process.versions?.node === 'string';
}
console.log(isNode());` },
        { task: 'Run a script under the permission model that may read only its own folder. Try reading <code>/etc/hosts</code> and log the error code.', sol: `# read-test.mjs:
#   import { readFile } from 'node:fs/promises';
#   try { await readFile('/etc/hosts', 'utf8'); } catch (e) { console.log(e.code); }
node --permission --allow-fs-read="$PWD/*" read-test.mjs
# → ERR_ACCESS_DENIED`, lang: 'sh' },
      ],
      quiz: [
        { q: 'Which is <b>not</b> available as a global in Node.js?', opts: ['<code>fetch</code>', '<code>structuredClone</code>', '<code>document</code>', '<code>AbortController</code>'], a: 2, why: 'There is no DOM in Node, so <code>document</code> doesn’t exist. The others are web APIs Node implements.' },
        { q: 'What is the portable name for the global object in every JS environment?', opts: ['<code>window</code>', '<code>global</code>', '<code>globalThis</code>', '<code>self</code>'], a: 2, why: '<code>globalThis</code> works in browsers, Node, Deno, Bun and workers. <code>global</code> is Node-only, <code>window</code> is browser-only.' },
        { q: 'A <code>fetch</code> to a third-party API works from your Node script but fails in the browser with a CORS error. Why?', opts: ['Node’s fetch is a different protocol', 'CORS is enforced by browsers; Node doesn’t apply it', 'The API blocks browsers by IP', 'Node bypasses TLS'], a: 1, why: 'CORS is a browser security policy. Node never checks <code>Access-Control-Allow-Origin</code> headers.' },
        { q: 'What is <code>Buffer</code> in relation to <code>Uint8Array</code>?', opts: ['Unrelated', 'A subclass of Uint8Array', 'A wrapper holding a Uint8Array', 'A string type'], a: 1, why: '<code>Buffer</code> extends <code>Uint8Array</code>, adding encoding helpers like <code>toString(\'base64\')</code>.' },
        { q: 'By default, what can an npm package you install and import do?', opts: ['Only compute values', 'Only what the browser allows', 'Anything your OS user can: read files, env vars, open sockets', 'Nothing until you grant permissions'], a: 2, why: 'Node runs code with the full permissions of the user. The permission model is opt-in.' },
        { q: 'In Node, what does <code>setTimeout(fn, 100)</code> return?', opts: ['A number ID', 'A Promise', 'A <code>Timeout</code> object', 'undefined'], a: 2, why: 'Node returns a <code>Timeout</code> object with methods like <code>unref()</code>; browsers return a numeric ID.' },
      ],
      keywords: ['globalThis', 'process', 'Buffer', 'web APIs', 'fetch', 'structuredClone', 'AbortController', 'Web Streams', 'CORS', 'permission model', 'host environment'],
      docs: [
        ['Global objects', 'https://nodejs.org/api/globals.html'],
        ['Differences between Node.js and the Browser', 'https://nodejs.org/en/learn/getting-started/differences-between-nodejs-and-the-browser'],
        ['Permissions', 'https://nodejs.org/api/permissions.html'],
        ['Buffer', 'https://nodejs.org/api/buffer.html'],
        ['MDN: globalThis', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/globalThis'],
      ],
      related: ['what-is-node', 'modules-cjs-esm', 'buffers', 'http-clients', 'security'],
    },

    // ───────────────────────────── js ─────────────────────────────

    {
      id: 'js-essentials',
      stage: 'js',
      level: 1,
      e: '🧱',
      title: 'Modern JavaScript refresher for Node',
      one: 'The everyday JavaScript you will read in every Node codebase: <code>const</code>/<code>let</code>, types and <code>===</code>, arrow functions, destructuring, spread, <code>?.</code> and <code>??</code>, template literals, array methods, <code>Map</code>/<code>Set</code> and JSON.',
      why: 'Node code is dense with modern syntax: <code>const { id, ...rest } = req.body</code>, <code>config.port ?? 3000</code>, <code>orders.filter(...).map(...)</code>. If any of it looks foreign, every later lesson is harder. Many real production bugs live here too: <code>||</code> swallowing a legitimate <code>0</code>, <code>==</code> coercion, JSON silently dropping fields, shallow copies sharing nested objects.',
      analogy: { e: '🧰', t: 'Modern JS syntax is a set of power tools. You could build everything with a hand saw (<code>var</code>, <code>for</code> loops, manual null checks), but destructuring, spread and array methods cut the same wood in a tenth of the effort — once you know which tool does what.' },
      sections: [
        {
          h: 'const, let (and why not var)',
          p: '<p>Use <b><code>const</code></b> by default, <b><code>let</code></b> when you must reassign, and avoid <code>var</code>. Both <code>const</code> and <code>let</code> are block-scoped (they live inside the nearest <code>{ }</code>). <code>const</code> stops <b>reassignment</b> of the variable — it does <b>not</b> freeze the object it points to.</p><p>JavaScript has seven primitive types — <code>string</code>, <code>number</code>, <code>bigint</code>, <code>boolean</code>, <code>undefined</code>, <code>symbol</code>, <code>null</code> — and everything else is an object (arrays, functions, dates, maps).</p>',
          code: `// const: the binding can't be reassigned — but the object can still change
const config = { port: 3000 };
config.port = 8080;          // fine
// config = {};              // TypeError: Assignment to constant variable.

let retries = 0;             // let: will be reassigned
retries += 1;

console.log(config.port, retries);
console.log(typeof null, typeof [], Array.isArray([]));
console.log(typeof 42n, typeof Symbol('id'), typeof undefined);`,
          out: `8080 1
object object true
bigint symbol undefined`,
          tip: '<code>typeof null === \'object\'</code> is a famous bug kept for compatibility. Check for null with <code>value === null</code>, and for arrays with <code>Array.isArray()</code>.',
        },
        {
          h: 'Types, coercion and ===',
          p: '<p><code>==</code> converts types before comparing, with rules few people remember. <b>Always use <code>===</code> and <code>!==</code></b> (one accepted exception: <code>x == null</code> matches both <code>null</code> and <code>undefined</code>). The <code>+</code> operator prefers strings, while <code>-</code>, <code>*</code>, <code>/</code> convert to numbers — a classic bug when reading numbers from query strings or env vars, which are <b>always strings</b>.</p>',
          code: `console.log('5' == 5, '5' === 5);
console.log(0 == '', null == undefined, null === undefined);
console.log('3' + 4, '3' * 4, '10' - '4');   // + prefers strings
console.log(Number('42px'), parseInt('42px', 10), Number(''));
console.log(NaN === NaN, Number.isNaN(NaN));
console.log(0.1 + 0.2 === 0.3, (0.1 + 0.2).toFixed(2));

// Falsy: false, 0, -0, 0n, '', null, undefined, NaN — everything else is truthy
console.log(Boolean('0'), Boolean([]), Boolean({}), Boolean(''));`,
          out: `true false
true true false
34 12 6
NaN 42 0
false true
false 0.30
true true true false`,
          tip: 'Money: never store prices as floating-point euros. Store integer cents (<code>1999</code>) or use a decimal library, and format only for display.',
        },
        {
          h: 'Functions and arrow functions',
          p: '<p>Functions are values: you can store them, pass them, return them. <b>Arrow functions</b> are shorter, have an implicit <code>return</code> for a single expression, and don’t have their own <code>this</code> (see the classes lesson). Default parameters replace manual <code>if (x === undefined)</code> checks.</p>',
          code: `function add(a, b = 0) { return a + b; }            // declaration (hoisted)
const double = (n) => n * 2;                        // arrow, implicit return
const toUser = (row) => ({ id: row.id, name: row.name }); // object literal needs ( )
const broken = (row) => { id: row.id };             // a block with a label — returns undefined!

console.log(add(2), double(21));
console.log(toUser({ id: 1, name: 'Ada', password_hash: 'x' }));
console.log(broken({ id: 1 }));

// Functions as arguments: a tiny retry helper
function withRetry(fn, attempts = 3) {
  for (let i = 1; i <= attempts; i++) {
    try { return fn(i); } catch (err) { if (i === attempts) throw err; }
  }
}
console.log(withRetry((attempt) => {
  if (attempt < 3) throw new Error('flaky');
  return \`ok on attempt \${attempt}\`;
}));`,
          out: `2 42
{ id: 1, name: 'Ada' }
undefined
ok on attempt 3`,
        },
        {
          h: 'Destructuring, spread and rest',
          p: '<p><b>Destructuring</b> pulls values out of objects and arrays into variables, with defaults and renaming. <b>Spread</b> (<code>...</code> on the right) copies or merges; <b>rest</b> (<code>...</code> on the left or in parameters) collects “everything else”. You’ll see these constantly with options objects, request bodies and config.</p>',
          code: `// Destructuring with defaults and renaming — common for options objects
function connect({ host = 'localhost', port = 5432, user: username } = {}) {
  return \`\${username ?? 'anonymous'}@\${host}:\${port}\`;
}
console.log(connect({ user: 'app', port: 6432 }));
console.log(connect());

// Array destructuring and rest
const [first, ...others] = ['eu-west-1', 'us-east-1', 'ap-south-1'];
console.log(first, others);

// Spread: copy and merge (later keys win). Shallow!
const defaults = { timeout: 5000, retries: 3 };
const opts = { ...defaults, retries: 5 };
console.log(opts);

// Rest: strip a field before sending a user to the client
const { passwordHash, ...publicUser } = { id: 7, email: 'ada@example.com', passwordHash: '$2b$...' };
console.log(publicUser);`,
          out: `app@localhost:6432
anonymous@localhost:5432
eu-west-1 [ 'us-east-1', 'ap-south-1' ]
{ timeout: 5000, retries: 5 }
{ id: 7, email: 'ada@example.com' }`,
          tip: 'Spread is a <b>shallow</b> copy: nested objects are shared. <code>const copy = { ...order }; copy.items.push(x)</code> also changes <code>order.items</code>. Use <code>structuredClone(order)</code> for a deep copy.',
        },
        {
          h: 'Optional chaining ?. and nullish coalescing ??',
          p: '<p><code>a?.b</code> returns <code>undefined</code> instead of throwing when <code>a</code> is <code>null</code> or <code>undefined</code>; <code>fn?.()</code> calls only if the function exists. <code>a ?? b</code> uses <code>b</code> only when <code>a</code> is <code>null</code>/<code>undefined</code> — unlike <code>||</code>, which also replaces <code>0</code>, <code>\'\'</code> and <code>false</code>.</p>',
          code: `const user = { name: 'Ada', address: null, settings: { theme: '', pageSize: 0 } };

// Optional chaining stops at null/undefined instead of throwing
console.log(user.address?.city);          // undefined, no TypeError
console.log(user.getAvatar?.());          // call only if it exists

// ?? only falls back on null/undefined; || falls back on ANY falsy value
console.log(user.settings.pageSize || 20);  // 20 — bug: 0 was a real choice
console.log(user.settings.pageSize ?? 20);  // 0
console.log(JSON.stringify(user.settings.theme ?? 'dark'));  // "" is kept

// Logical assignment: set only if missing
user.settings.locale ??= 'en-GB';
console.log(user.settings.locale);`,
          out: `undefined
undefined
20
0
""
en-GB`,
          tip: 'Use <code>?.</code> where a value is <b>legitimately</b> optional. Sprinkling it everywhere hides real bugs: a missing <code>req.user</code> on an authenticated route should crash loudly, not quietly return <code>undefined</code>.',
        },
        {
          h: 'Template literals',
          p: '<p>Backtick strings interpolate any expression with <code>${…}</code> and can span lines. A <b>tagged template</b> passes the pieces to a function first — that’s how libraries build safe SQL (<code>sql`…`</code>) or HTML. Never build SQL by interpolating user input into a plain template string.</p>',
          code: `const user = { name: 'Ada', cartItems: 3 };
console.log(\`Hi \${user.name}, you have \${user.cartItems} item\${user.cartItems === 1 ? '' : 's'}\`);

// Multi-line strings keep their newlines and indentation
const query = \`
  SELECT id, total
  FROM orders
  WHERE customer_id = $1\`;
console.log(query.trim().split('\\n').length, 'lines');

// A tagged template receives the literal parts and the values separately
function money(strings, ...values) {
  return strings.reduce((out, str, i) =>
    out + str + (i < values.length ? \`€\${values[i].toFixed(2)}\` : ''), '');
}
console.log(money\`Subtotal \${9.5}, VAT \${1.9}\`);`,
          out: `Hi Ada, you have 3 items
3 lines
Subtotal €9.50, VAT €1.90`,
        },
        {
          h: 'Array methods: map, filter, reduce, find, some',
          p: '<ul><li><code>map</code> — transform every item → new array of the same length</li><li><code>filter</code> — keep items that pass a test</li><li><code>reduce</code> — fold everything into one value (sum, object, map)</li><li><code>find</code> / <code>findIndex</code> — first match (or <code>undefined</code> / <code>-1</code>)</li><li><code>some</code> / <code>every</code> — does any / every item pass?</li><li><code>includes</code>, <code>at(-1)</code>, <code>flatMap</code>, and the non-mutating <code>toSorted</code>, <code>toReversed</code>, <code>with</code></li><li><code>Object.groupBy</code> (Node 21+) — group items by a key</li></ul>',
          code: `const orders = [
  { id: 1, customer: 'ada',   total: 120, status: 'paid' },
  { id: 2, customer: 'linus', total: 45,  status: 'pending' },
  { id: 3, customer: 'ada',   total: 300, status: 'paid' },
  { id: 4, customer: 'grace', total: 80,  status: 'refunded' },
];

const paid = orders.filter((o) => o.status === 'paid');
console.log(paid.map((o) => o.id));
console.log(paid.reduce((sum, o) => sum + o.total, 0));
console.log(orders.find((o) => o.total > 100)?.id);
console.log(orders.some((o) => o.status === 'refunded'), orders.every((o) => o.total > 0));
console.log(orders.toSorted((a, b) => b.total - a.total).map((o) => o.id)); // orders untouched
console.log(Object.groupBy(orders, (o) => o.customer).ada.length);`,
          out: `[ 1, 3 ]
420
1
true true
[ 3, 1, 4, 2 ]
2`,
          tip: '<code>.sort()</code> <b>mutates</b> the array and, without a compare function, sorts as strings: <code>[10, 9, 1].sort()</code> gives <code>[1, 10, 9]</code>. Use <code>toSorted((a, b) =&gt; a - b)</code>.',
        },
        {
          h: 'Objects, Map, Set and JSON',
          p: '<p>Plain objects are perfect for records with known fields. Use a <b><code>Map</code></b> for dynamic keys (user IDs, cache entries): any key type, a reliable <code>.size</code>, insertion order, and no clash with inherited names like <code>constructor</code>. Use a <b><code>Set</code></b> for unique values.</p><p><b>JSON</b> is how Node talks to the world. <code>JSON.stringify</code> silently drops <code>undefined</code> and functions, turns <code>Date</code> into an ISO string, and turns <code>Map</code>/<code>Set</code> into <code>{}</code>. <code>JSON.parse</code> never gives you a Date back.</p>',
          code: `const sessions = new Map();
sessions.set('u1', { lastSeen: Date.now() });
sessions.set(42, 'any key type works');
console.log(sessions.size, sessions.has('u1'), sessions.get(42));

const tags = new Set(['node', 'api', 'node']);
console.log(tags.size, [...tags]);
console.log([...new Set([3, 1, 3, 2, 1])]);         // de-duplicate an array

const payload = { id: 7, at: new Date(0), note: undefined, tags, save() {} };
const json = JSON.stringify(payload);
console.log(json);                                   // note, save gone; Set → {}
console.log(typeof JSON.parse(json).at);             // a string, not a Date
console.log(JSON.stringify({ ...payload, tags: [...tags] }, null, 2));`,
          out: `2 true any key type works
2 [ 'node', 'api' ]
[ 3, 1, 2 ]
{"id":7,"at":"1970-01-01T00:00:00.000Z","tags":{}}
string
{
  "id": 7,
  "at": "1970-01-01T00:00:00.000Z",
  "tags": [
    "node",
    "api"
  ]
}`,
          tip: '<code>JSON.parse</code> throws a <code>SyntaxError</code> on bad input. Every request body or file you parse can be malformed — wrap it in <code>try/catch</code> (or let your framework do it) and validate the shape.',
        },
      ],
      gotchas: [
        '<code>||</code> treats <code>0</code>, <code>\'\'</code> and <code>false</code> as missing. <code>limit || 20</code> turns a requested limit of 0 into 20. Use <code>??</code> for defaults.',
        'Everything from <code>process.env</code>, query strings and headers is a string. <code>\'3\' + 1</code> is <code>\'31\'</code>. Convert with <code>Number()</code> and check <code>Number.isNaN</code>.',
        '<code>const</code> doesn’t make objects immutable. Use <code>Object.freeze()</code> (shallow) if you need that.',
        'Spread and <code>Object.assign</code> are shallow copies; nested arrays/objects are shared between the copy and the original.',
        '<code>JSON.stringify</code> silently drops <code>undefined</code>, functions and symbols, and serialises <code>Map</code>/<code>Set</code> as <code>{}</code>. <code>BigInt</code> values make it <b>throw</b>.',
        'An arrow function returning an object literal needs parentheses: <code>() =&gt; ({ ok: true })</code>. Without them you get a block and <code>undefined</code>.',
        '<code>Array.prototype.sort()</code> mutates and sorts lexicographically by default.',
      ],
      tryit: [
        { task: 'Given <code>const q = { page: \'2\', limit: \'0\' }</code> from a query string, produce <code>{ page: 2, limit: 0 }</code>, defaulting <code>page</code> to 1 and <code>limit</code> to 20 only when they are missing.', sol: `const q = { page: '2', limit: '0' };
const page = Number(q.page ?? 1);
const limit = Number(q.limit ?? 20);
console.log({ page, limit });   // { page: 2, limit: 0 }` },
        { task: 'From an array of orders, compute total revenue per customer as an object like <code>{ ada: 420, linus: 45 }</code> using <code>reduce</code>.', sol: `const orders = [
  { customer: 'ada', total: 120 }, { customer: 'linus', total: 45 }, { customer: 'ada', total: 300 },
];
const revenue = orders.reduce((acc, o) => {
  acc[o.customer] = (acc[o.customer] ?? 0) + o.total;
  return acc;
}, {});
console.log(revenue);` },
        { task: 'Write <code>sanitizeUser(user)</code> that returns a copy without <code>passwordHash</code> and <code>mfaSecret</code>, and adds <code>displayName</code> defaulting to the email.', sol: `function sanitizeUser({ passwordHash, mfaSecret, ...rest }) {
  return { ...rest, displayName: rest.displayName ?? rest.email };
}
console.log(sanitizeUser({ id: 1, email: 'ada@example.com', passwordHash: 'x', mfaSecret: 'y' }));` },
        { task: 'Count unique visitors from a list of log entries <code>{ ip, path }</code> using a <code>Set</code>, and the hits per path using a <code>Map</code>.', sol: `const logs = [
  { ip: '1.1.1.1', path: '/' }, { ip: '2.2.2.2', path: '/' }, { ip: '1.1.1.1', path: '/pricing' },
];
const visitors = new Set(logs.map((l) => l.ip));
const hits = new Map();
for (const { path } of logs) hits.set(path, (hits.get(path) ?? 0) + 1);
console.log(visitors.size, Object.fromEntries(hits));   // 2 { '/': 2, '/pricing': 1 }` },
      ],
      quiz: [
        { q: 'What does <code>0 ?? 10</code> evaluate to?', opts: ['10', '0', 'undefined', 'null'], a: 1, why: '<code>??</code> only falls back when the left side is <code>null</code> or <code>undefined</code>. <code>0 || 10</code> would be 10.' },
        { q: 'What is <code>\'7\' + 3</code>?', opts: ['10', '\'73\'', 'NaN', 'TypeError'], a: 1, why: '<code>+</code> with a string operand does string concatenation. <code>\'7\' - 3</code> would be 4.' },
        { q: 'After <code>const a = { tags: [\'x\'] }; const b = { ...a }; b.tags.push(\'y\');</code>, what is <code>a.tags</code>?', opts: ['<code>[\'x\']</code>', '<code>[\'x\', \'y\']</code>', 'undefined', 'TypeError: a is const'], a: 1, why: 'Spread is shallow: <code>b.tags</code> and <code>a.tags</code> are the same array.' },
        { q: 'What does <code>JSON.stringify({ a: undefined, b: 1 })</code> produce?', opts: ['<code>{"a":undefined,"b":1}</code>', '<code>{"a":null,"b":1}</code>', '<code>{"b":1}</code>', 'It throws'], a: 2, why: 'Properties whose value is <code>undefined</code> (or a function) are omitted from JSON objects.' },
        { q: 'Which method returns the <b>first</b> element matching a condition?', opts: ['<code>filter</code>', '<code>find</code>', '<code>some</code>', '<code>map</code>'], a: 1, why: '<code>find</code> returns the first match or <code>undefined</code>. <code>filter</code> returns all matches, <code>some</code> returns a boolean.' },
        { q: 'Why use a <code>Map</code> instead of a plain object for a cache keyed by user ID?', opts: ['Maps are always faster to create', 'Any key type, a real <code>.size</code>, no collisions with inherited keys like <code>constructor</code>', 'Maps serialize to JSON automatically', 'Objects can’t have string keys'], a: 1, why: 'Maps are designed for dynamic keyed collections. Note they do <b>not</b> serialize to JSON — you get <code>{}</code>.' },
        { q: 'What does <code>(row) =&gt; { id: row.id }</code> return?', opts: ['<code>{ id: row.id }</code>', '<code>row.id</code>', '<code>undefined</code>', 'A SyntaxError'], a: 2, why: 'The braces are parsed as a function body with a label <code>id:</code>. Wrap object literals in parentheses: <code>(row) =&gt; ({ id: row.id })</code>.' },
      ],
      keywords: ['const / let', 'strict equality ===', 'type coercion', 'falsy', 'arrow function', 'destructuring', 'spread / rest', 'optional chaining ?.', 'nullish coalescing ??', 'template literal', 'Map / Set', 'JSON.stringify'],
      docs: [
        ['MDN: JavaScript Guide', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide'],
        ['MDN: Destructuring', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Destructuring'],
        ['MDN: Nullish coalescing operator', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing'],
        ['MDN: Array', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array'],
        ['MDN: JSON.stringify', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify'],
      ],
      related: ['closures-scope', 'this-classes', 'errors-js', 'iterators-generators'],
    },

    {
      id: 'closures-scope',
      stage: 'js',
      level: 2,
      e: '🔒',
      title: 'Scope, hoisting and closures',
      one: 'Every variable lives in a <b>scope</b> (block, function or module). A <b>closure</b> is a function that remembers the variables of the scope it was created in — even after that scope has finished running.',
      why: 'Closures are everywhere in Node: every callback, every middleware factory (<code>rateLimit({ max: 100 })</code>), every <code>once()</code>, memoize and in-memory cache. They are also behind two classic bugs: the <code>var</code>-in-a-loop surprise, and memory leaks where a long-lived callback quietly keeps a huge object alive.',
      analogy: { e: '🎒', t: 'A closure is a function carrying a backpack. When the function is created, it packs the variables around it. Wherever the function goes — into a timer, an event handler, another module — it can open the backpack and use (or change) them.' },
      sections: [
        {
          h: 'Three kinds of scope',
          p: '<ul><li><b>Block scope</b> — <code>let</code>, <code>const</code> and <code>class</code> live inside the nearest <code>{ }</code>: an <code>if</code>, a loop body, a plain block.</li><li><b>Function scope</b> — parameters and <code>var</code> belong to the whole function, ignoring blocks.</li><li><b>Module scope</b> — top-level variables in a Node file (CJS or ESM) are private to that file. Nothing leaks to other files unless you export it. (Truly global names live on <code>globalThis</code>.)</li></ul><p>Lookups go <b>outward</b>: if a name isn’t in the current scope, JS checks the enclosing one, then the next, up to module and global scope. This chain is fixed by where the code is <b>written</b> (lexical scope), not by where it’s called from.</p>',
          code: `const service = 'billing';            // module scope (this file only)

function handle(order) {
  const fee = 1.5;                    // function scope
  if (order.total > 100) {
    const discount = 10;              // block scope: only inside { }
    var legacy = 'leaks';             // var ignores blocks, belongs to the function
    console.log(service, fee, discount);
  }
  console.log(typeof discount, legacy);
}

handle({ total: 150 });`,
          out: `billing 1.5 10
undefined leaks`,
        },
        {
          h: 'Hoisting and the temporal dead zone',
          p: '<p>Before running a scope, JS registers all its declarations (“hoisting”).</p><ul><li><b>Function declarations</b> are hoisted with their body — you can call them before the line they appear on.</li><li><b><code>var</code></b> is hoisted and initialised to <code>undefined</code> — reading it early silently gives <code>undefined</code>.</li><li><b><code>let</code>/<code>const</code>/<code>class</code></b> are hoisted but <b>uninitialised</b> until their line runs. Touching them earlier throws a <code>ReferenceError</code>. That window is the <b>temporal dead zone</b> (TDZ) — and it’s a good thing: it turns silent bugs into loud ones.</li></ul>',
          code: `console.log(greet('Ada'));             // function declarations are fully hoisted
function greet(name) { return \`hi \${name}\`; }

console.log(typeof legacyVar, legacyVar); // var: hoisted, value undefined
var legacyVar = 'set later';

try {
  console.log(port);                   // let/const: hoisted but in the TDZ
} catch (err) {
  console.log(\`\${err.name}: \${err.message}\`);
}
let port = 3000;`,
          out: `hi Ada
undefined undefined
ReferenceError: Cannot access 'port' before initialization`,
        },
        {
          h: 'Closures: functions that remember',
          p: '<p>When a function is created, it keeps a reference to the variables in its surrounding scopes — not a copy. Each call to the outer function creates a <b>fresh</b> set of variables, so each returned closure has its own private state.</p>',
          code: `function createCounter(start = 0) {
  let count = start;                  // lives on after createCounter returns
  return {
    next: () => ++count,
    reset: () => { count = start; },
  };
}

const requests = createCounter();
const errors = createCounter(100);    // separate backpack, separate count

requests.next();
requests.next();
console.log(requests.next(), errors.next());
requests.reset();
console.log(requests.next());`,
          out: `3 101
1`,
          tip: 'Closures capture <b>variables</b>, not values. If the variable changes later, the closure sees the new value. That is exactly what you want for counters — and exactly what bites you in loops with <code>var</code>.',
        },
        {
          h: 'The classic loop bug: var + setTimeout',
          p: '<p>With <code>var</code>, there is <b>one</b> <code>i</code> for the whole function. By the time the timers fire, the loop has finished and <code>i</code> is 3 — all three callbacks share it. With <code>let</code>, each loop iteration gets a <b>new</b> binding, so each callback closes over its own value.</p>',
          code: `for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log('var i =', i), 0);
}

for (let j = 0; j < 3; j++) {
  setTimeout(() => console.log('let j =', j), 0);
}`,
          out: `var i = 3
var i = 3
var i = 3
let j = 0
let j = 1
let j = 2`,
          tip: 'The same bug appears with any delayed callback: DB queries, event handlers, <code>process.nextTick</code>. Using <code>let</code>/<code>const</code> everywhere makes it disappear.',
        },
        {
          h: 'Private state and factories',
          p: '<p>Closures give you truly private state with no class needed. This is the pattern behind middleware factories (<code>cors(options)</code>, <code>rateLimit(options)</code>): an outer function takes config and returns the actual handler, which closes over that config.</p>',
          code: `// A logger factory: each logger remembers its own service name and line count
function createLogger(service) {
  let lines = 0;
  return (level, msg) => {
    lines++;
    console.log(\`[\${service}] #\${lines} \${level.toUpperCase()} \${msg}\`);
  };
}
const log = createLogger('payments');
log('info', 'charge created');
log('warn', 'card expires soon');

// once(): run expensive setup a single time, then reuse the result
function once(fn) {
  let called = false, result;
  return (...args) => {
    if (!called) { called = true; result = fn(...args); }
    return result;
  };
}
const connect = once(() => { console.log('opening DB pool...'); return { pool: 'ready' }; });
connect();
console.log(connect());`,
          out: `[payments] #1 INFO charge created
[payments] #2 WARN card expires soon
opening DB pool...
{ pool: 'ready' }`,
        },
        {
          h: 'Memoization: caching in a closure',
          p: '<p>A memoized function keeps a cache in its closure and returns stored results for repeated inputs. Great for pure, expensive lookups (tax rules, parsed templates, compiled regexes).</p>',
          code: `function memoize(fn) {
  const cache = new Map();            // private to this memoized function
  return (key) => {
    if (cache.has(key)) return cache.get(key);
    const value = fn(key);
    cache.set(key, value);
    return value;
  };
}

let calls = 0;
const lookupTaxRate = (country) => { calls++; return { DE: 0.19, FR: 0.2 }[country] ?? 0; };
const taxRate = memoize(lookupTaxRate);

console.log(taxRate('DE'), taxRate('DE'), taxRate('FR'), 'real calls:', calls);`,
          out: `0.19 0.19 0.2 real calls: 2`,
          tip: 'For async work, cache the <b>promise</b>, not the result, so concurrent callers share one in-flight request — see the in-flight promises lesson.',
        },
        {
          h: 'Memory: what closures keep alive',
          p: '<p>A closure keeps its captured variables reachable for as long as <b>the closure itself</b> is reachable. In a long-running server that matters:</p><ul><li><b>Unbounded caches</b>: the <code>memoize</code> above never forgets. Keyed by user input (URLs, IDs), it grows until the process runs out of memory. Cap it (LRU), add a TTL, or use a <code>WeakMap</code> when keys are objects.</li><li><b>Forgotten listeners and timers</b>: <code>emitter.on(\'data\', handler)</code> or <code>setInterval(handler)</code> keeps <code>handler</code> — and everything it closed over — alive until removed or cleared.</li><li><b>Shared closure context</b>: in V8, closures created in the same scope share one context object. If <i>any</i> of them references a big variable, all of them keep it alive. Avoid creating long-lived callbacks in scopes that hold large buffers.</li></ul>',
          code: `function handleUpload(req) {
  const fileBuffer = Buffer.alloc(50 * 1024 * 1024);   // 50 MB, per request

  // ❌ This interval closes over fileBuffer and is never cleared:
  //    every request leaks 50 MB.
  // setInterval(() => console.log('still processing', fileBuffer.length), 1000);

  // ✅ Capture only what you need, and clean up.
  const size = fileBuffer.length;
  const timer = setInterval(() => console.log('still processing', size), 1000);
  return () => clearInterval(timer);                    // caller stops it when done
}`,
        },
      ],
      gotchas: [
        '<code>var</code> in a <code>for</code> loop is shared by every iteration. Callbacks created in the loop all see the final value.',
        'Reading a <code>let</code>/<code>const</code> before its declaration throws <code>ReferenceError: Cannot access \'x\' before initialization</code> (the TDZ) — even if a variable with the same name exists in an outer scope.',
        'Closures capture variables by reference. Changing a captured variable later changes what every closure sees.',
        'Top-level variables in a Node file are module-scoped, not global. Two files can both declare <code>const db</code> without conflict.',
        'An unbounded memo cache or a never-removed event listener is a slow memory leak. Bound caches and remove listeners.',
        'Each call of a factory creates new closures. Creating a closure per request is cheap; creating one per array item in a hot loop can add up.',
      ],
      tryit: [
        { task: 'Write <code>createIdGenerator(prefix)</code> that returns a function producing <code>INV-0001</code>, <code>INV-0002</code>… Two generators must count independently.', sol: `function createIdGenerator(prefix) {
  let n = 0;
  return () => \`\${prefix}-\${String(++n).padStart(4, '0')}\`;
}
const invoiceId = createIdGenerator('INV');
const orderId = createIdGenerator('ORD');
console.log(invoiceId(), invoiceId(), orderId());   // INV-0001 INV-0002 ORD-0001` },
        { task: 'Fix this so it logs 0, 1, 2 without changing <code>var</code> to <code>let</code>: <code>for (var i = 0; i &lt; 3; i++) setTimeout(() =&gt; console.log(i), 0);</code>', hint: 'Create a new scope per iteration with a function.', sol: `for (var i = 0; i < 3; i++) {
  ((n) => setTimeout(() => console.log(n), 0))(i);
}
// or: setTimeout(console.log, 0, i) — extra args are passed to the callback` },
        { task: 'Write a tiny rate limiter factory <code>createLimiter(max, windowMs)</code> whose returned function returns <code>true</code> if a call is allowed and <code>false</code> after <code>max</code> calls in the current window.', sol: `function createLimiter(max, windowMs) {
  let count = 0;
  let windowStart = Date.now();
  return () => {
    const now = Date.now();
    if (now - windowStart >= windowMs) { windowStart = now; count = 0; }
    return ++count <= max;
  };
}
const allow = createLimiter(2, 1000);
console.log(allow(), allow(), allow());   // true true false` },
        { task: 'Make <code>memoize</code> bounded: keep at most <code>limit</code> entries, evicting the oldest. (A Map remembers insertion order.)', sol: `function memoize(fn, limit = 100) {
  const cache = new Map();
  return (key) => {
    if (cache.has(key)) return cache.get(key);
    const value = fn(key);
    cache.set(key, value);
    if (cache.size > limit) cache.delete(cache.keys().next().value);  // oldest
    return value;
  };
}` },
      ],
      quiz: [
        { q: 'What does this print? <code>for (var i = 0; i &lt; 2; i++) setTimeout(() =&gt; console.log(i));</code>', opts: ['0 1', '1 2', '2 2', '0 0'], a: 2, why: 'There is a single function-scoped <code>i</code>. When the timers run, the loop has finished and <code>i</code> is 2.' },
        { q: 'What happens when you read a <code>let</code> variable before its declaration line?', opts: ['You get undefined', 'You get null', 'ReferenceError (temporal dead zone)', 'The outer variable is used'], a: 2, why: '<code>let</code>/<code>const</code> are hoisted but uninitialised until their declaration runs; access throws a ReferenceError.' },
        { q: 'A closure captures…', opts: ['A snapshot copy of each variable’s value', 'References to the variables themselves', 'Only global variables', 'Only function parameters'], a: 1, why: 'Closures keep live references to variables in enclosing scopes, so they see later changes.' },
        { q: 'Which declaration can be called before the line where it appears?', opts: ['<code>const f = () =&gt; {}</code>', '<code>let f = function () {}</code>', '<code>function f() {}</code>', '<code>class F {}</code>'], a: 2, why: 'Function declarations are hoisted with their body. Function expressions in <code>const</code>/<code>let</code> and classes are in the TDZ until defined.' },
        { q: 'Why might a memoized lookup keyed by request URL eventually crash a server?', opts: ['Maps have a 1000-entry limit', 'The cache in the closure grows without bound and is never collected', 'Closures are slow', 'Memoization breaks the event loop'], a: 1, why: 'As long as the memoized function is reachable, its cache is too. Unbounded keys mean unbounded memory.' },
        { q: 'Two Node files both declare <code>const config = {}</code> at the top level. What happens?', opts: ['SyntaxError: duplicate declaration', 'The second overwrites the first globally', 'Nothing — each file has its own module scope', 'They are merged'], a: 2, why: 'Each module has its own scope. Top-level declarations are private to the file unless exported.' },
      ],
      keywords: ['block scope', 'function scope', 'module scope', 'lexical scope', 'hoisting', 'temporal dead zone', 'closure', 'factory function', 'memoization', 'memory leak'],
      docs: [
        ['MDN: Closures', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures'],
        ['MDN: Hoisting', 'https://developer.mozilla.org/en-US/docs/Glossary/Hoisting'],
        ['MDN: let (temporal dead zone)', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/let'],
        ['MDN: Memory management', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Memory_management'],
      ],
      related: ['js-essentials', 'this-classes', 'callbacks', 'inflight-promises', 'v8-memory'],
    },

    {
      id: 'this-classes',
      stage: 'js',
      level: 2,
      e: '🏛️',
      title: 'The this keyword, prototypes and classes',
      one: '<code>this</code> is decided by <b>how a function is called</b>, not where it’s written (except in arrow functions). Classes are tidy syntax over prototypes, with private <code>#fields</code>, static members, getters/setters and <code>extends</code>/<code>super</code>.',
      why: 'The single most common class bug in Node is “lost <code>this</code>”: passing <code>service.handle</code> as a route handler or callback and getting <code>Cannot read properties of undefined</code>. Node’s own APIs (<code>EventEmitter</code>, streams, errors) are classes you extend, and frameworks like NestJS are built entirely on them. Understanding <code>this</code> and prototypes makes these errors obvious.',
      analogy: { e: '🎤', t: '<code>this</code> is like the word “me” in a script. Who “me” refers to depends on <b>who is reading the line</b> at that moment, not on who wrote it. An arrow function is a line that was recorded in advance — it always plays back in the voice of whoever was speaking when it was recorded.' },
      sections: [
        {
          h: 'The rules for this',
          p: '<p>For a normal function, <code>this</code> is set at <b>call time</b>:</p><ol><li><b><code>new Fn()</code></b> — <code>this</code> is the brand-new object.</li><li><b>Explicit</b> — <code>fn.call(obj)</code>, <code>fn.apply(obj)</code>, <code>fn.bind(obj)</code> set it to <code>obj</code>.</li><li><b>Method call</b> — <code>obj.fn()</code>: <code>this</code> is whatever is left of the dot.</li><li><b>Plain call</b> — <code>fn()</code>: <code>undefined</code> in strict mode (all ES modules and class bodies), <code>globalThis</code> in sloppy CommonJS.</li></ol><p><b>Arrow functions</b> have no <code>this</code> of their own: they use the <code>this</code> of the surrounding code, permanently.</p>',
          code: `// rules.mjs — ES modules are always strict
const cart = {
  owner: 'ada',
  describe() { return \`cart of \${this?.owner}\`; },
};

console.log(cart.describe());                 // method call: this = cart
const describe = cart.describe;
console.log(describe());                      // plain call: this = undefined
console.log(describe.call({ owner: 'linus' })); // explicit: this = the argument

function Cart(owner) { this.owner = owner; }
console.log(new Cart('grace').owner);         // new: this = fresh object`,
          lang: 'mjs',
          out: `cart of ada
cart of undefined
cart of linus
grace`,
        },
        {
          h: 'Lost this in callbacks',
          p: '<p>Passing <code>obj.method</code> somewhere passes the <b>function only</b> — the object is forgotten. When it’s later called as a plain function, <code>this</code> is <code>undefined</code>. This happens with route handlers, <code>setTimeout</code>, <code>array.map</code>, event listeners and promise <code>.then</code>.</p>',
          code: `class OrderService {
  constructor(orders) { this.orders = orders; }
  find(id) { return this.orders.get(id); }
  findArrow = (id) => this.orders.get(id);   // class field arrow: this is bound per instance
}

const service = new OrderService(new Map([[1, 'order #1'], [2, 'order #2']]));

try {
  [1, 2].map(service.find);                  // ❌ passes the bare function
} catch (err) {
  console.log(\`\${err.name}: \${err.message}\`);
}

console.log([1, 2].map(service.find.bind(service)));    // ✅ bind
console.log([1, 2].map((id) => service.find(id)));      // ✅ wrap in an arrow
console.log([1, 2].map(service.findArrow));             // ✅ arrow class field`,
          out: `TypeError: Cannot read properties of undefined (reading 'orders')
[ 'order #1', 'order #2' ]
[ 'order #1', 'order #2' ]
[ 'order #1', 'order #2' ]`,
          tip: 'Arrow class fields are convenient for handlers, but each instance gets its own copy of the function (not shared on the prototype). Fine for a few long-lived services; wasteful for millions of small objects.',
        },
        {
          h: 'call, apply and bind',
          p: '<ul><li><code>fn.call(thisArg, a, b)</code> — call now, arguments listed.</li><li><code>fn.apply(thisArg, [a, b])</code> — call now, arguments as an array.</li><li><code>fn.bind(thisArg, a)</code> — <b>don’t</b> call; return a new function with <code>this</code> (and optionally the first arguments) fixed. Binding again later has no effect.</li></ul>',
          code: `function formatPrice(currency, decimals) {
  return \`\${currency} \${this.amount.toFixed(decimals)}\`;
}
const item = { amount: 9.5 };

console.log(formatPrice.call(item, 'EUR', 2));
console.log(formatPrice.apply(item, ['USD', 1]));

const inEuros = formatPrice.bind(item, 'EUR');   // partially applied
console.log(inEuros(0));

const rebound = inEuros.bind({ amount: 1 });     // bind only works once
console.log(rebound(2));`,
          out: `EUR 9.50
USD 9.5
EUR 10
EUR 9.50`,
        },
        {
          h: 'Prototypes: how methods are shared',
          p: '<p>Every object has a hidden link to a <b>prototype</b> object. When you read a property that isn’t on the object itself, JS walks up this <b>prototype chain</b>. Methods defined in a class live <b>once</b> on <code>Class.prototype</code>, shared by every instance — not copied into each object.</p>',
          code: `const base = { greet() { return \`hi from \${this.name}\`; } };
const ada = Object.create(base);       // ada's prototype is base
ada.name = 'Ada';

console.log(ada.greet());                              // found on the prototype
console.log(Object.hasOwn(ada, 'greet'), 'greet' in ada);
console.log(Object.getPrototypeOf(ada) === base);

class User {
  constructor(name) { this.name = name; }
  greet() { return \`hi from \${this.name}\`; }
}
const linus = new User('Linus');
console.log(typeof User, Object.getPrototypeOf(linus) === User.prototype);
console.log(Object.keys(linus), linus.greet === new User('x').greet);`,
          out: `hi from Ada
false true
true
function true
[ 'name' ] true`,
        },
        {
          h: 'Classes: constructor, getters/setters, static',
          p: '<p>A <code>class</code> bundles a constructor and methods. <b>Getters/setters</b> look like properties but run code (validation, derived values). <b>Static</b> members belong to the class itself, not instances — handy for factory functions like <code>Money.fromCents()</code>.</p>',
          code: `class Money {
  static fromCents(cents, currency = 'EUR') { return new Money(cents / 100, currency); }

  constructor(amount, currency = 'EUR') {
    this.currency = currency;
    this.amount = amount;              // goes through the setter below
  }

  get amount() { return this._amount; }
  set amount(value) {
    if (!Number.isFinite(value) || value < 0) throw new RangeError(\`invalid amount: \${value}\`);
    this._amount = value;
  }

  get display() { return \`\${this.amount.toFixed(2)} \${this.currency}\`; }  // derived
}

const price = Money.fromCents(1999);
console.log(price.display);
price.amount = 25;
console.log(price.display);
try { price.amount = -1; } catch (err) { console.log(err.message); }`,
          out: `19.99 EUR
25.00 EUR
invalid amount: -1`,
        },
        {
          h: 'Private #fields and methods',
          p: '<p>Names starting with <code>#</code> are <b>truly private</b>: they can’t be read, written or even detected from outside the class body (unlike the <code>_amount</code> convention above, which is just a polite request). Accessing <code>obj.#x</code> outside the class is a <b>syntax error</b>. <code>#x in obj</code> is a safe brand check.</p>',
          code: `class BankAccount {
  #balance = 0;                      // private instance field
  static #opened = 0;                // private static field

  constructor(owner) { this.owner = owner; BankAccount.#opened++; }

  deposit(amount) { this.#validate(amount); this.#balance += amount; return this; }
  get balance() { return this.#balance; }
  #validate(amount) {                // private method
    if (amount <= 0) throw new RangeError('amount must be positive');
  }

  static get opened() { return BankAccount.#opened; }
  static isAccount(obj) { return #balance in obj; }   // brand check
}

const acc = new BankAccount('ada').deposit(50).deposit(25);
console.log(acc.balance, acc['#balance'], Object.keys(acc), JSON.stringify(acc));
console.log(BankAccount.isAccount(acc), BankAccount.isAccount({ balance: 75 }), BankAccount.opened);
try { acc.deposit(-5); } catch (err) { console.log(err.name, err.message); }`,
          out: `75 undefined [ 'owner' ] {"owner":"ada"}
true false 1
RangeError amount must be positive`,
        },
        {
          h: 'extends and super',
          p: '<p><code>class B extends A</code> sets up the prototype chain so B instances get A’s methods. In a subclass constructor you <b>must</b> call <code>super(...)</code> before touching <code>this</code>. <code>super.method()</code> calls the parent’s version — the usual way to add behaviour around it.</p>',
          code: `class Repository {
  constructor(table) { this.table = table; this.rows = new Map(); }
  get(id) { console.log(\`  db read \${this.table}#\${id}\`); return this.rows.get(id); }
  set(id, row) { this.rows.set(id, row); }
}

class CachedRepository extends Repository {
  #cache = new Map();
  constructor(table, ttlMs) {
    super(table);                     // must come before using this
    this.ttlMs = ttlMs;
  }
  get(id) {
    if (!this.#cache.has(id)) this.#cache.set(id, super.get(id));  // parent's get
    return this.#cache.get(id);
  }
}

const users = new CachedRepository('users', 60_000);
users.set(1, { name: 'Ada' });
console.log(users.get(1).name);
console.log(users.get(1).name);       // served from cache, no db read
console.log(users instanceof Repository, users.ttlMs);`,
          out: `  db read users#1
Ada
Ada
true 60000`,
        },
        {
          h: 'Composition over inheritance',
          p: '<p>Deep class hierarchies (<code>BaseService → CrudService → CachedCrudService → AuditedCachedCrudService</code>) become rigid fast: every change ripples down, and you can’t mix features freely. Most Node code prefers <b>composition</b>: small objects or functions passed in as dependencies. It’s also far easier to test — pass in fakes.</p><p>Inheritance still shines for genuine “is-a” relationships with a stable base: <code>class NotFoundError extends Error</code>, <code>class Uploader extends EventEmitter</code>, <code>class CsvParser extends Transform</code>.</p>',
          code: `// Dependencies are passed in, not inherited
function createOrderService({ repo, mailer, logger }) {
  return {
    async place(order) {
      await repo.save(order);
      await mailer.send(order.email, 'Thanks for your order!');
      logger.info(\`order \${order.id} placed\`);
    },
  };
}

// In a test, swap in tiny fakes
const sent = [];
const service = createOrderService({
  repo: { save: async () => {} },
  mailer: { send: async (to) => { sent.push(to); } },
  logger: { info: (msg) => console.log('[log]', msg) },
});

await service.place({ id: 42, email: 'ada@example.com' });
console.log(sent);`,
          lang: 'mjs',
          out: `[log] order 42 placed
[ 'ada@example.com' ]`,
        },
      ],
      gotchas: [
        'Passing <code>obj.method</code> as a callback loses <code>this</code>. Use <code>.bind(obj)</code>, an arrow wrapper, or an arrow class field.',
        'Arrow functions ignore <code>call</code>/<code>apply</code>/<code>bind</code> for <code>this</code> and can’t be used with <code>new</code>. Don’t use them as object methods that need <code>this</code>.',
        'In Node, a <code>setTimeout</code> callback written as a regular <code>function</code> gets the <code>Timeout</code> object as <code>this</code> — not your instance and not <code>undefined</code>.',
        'Forgetting <code>super()</code> in a subclass constructor throws <code>ReferenceError: Must call super constructor in derived class before accessing \'this\'</code>.',
        'Class bodies are always strict mode, and classes are <b>not</b> hoisted like functions — using a class before its declaration hits the TDZ.',
        '<code>#private</code> fields are not visible to <code>JSON.stringify</code>, <code>Object.keys</code>, spread or <code>structuredClone</code>. Add a <code>toJSON()</code> method if they must be serialised.',
        '<code>_name</code> is only a naming convention. Anyone can read and change it; use <code>#name</code> for real privacy.',
      ],
      tryit: [
        { task: 'This throws when the timer fires. Fix it two different ways.<br><code>class Poller { constructor() { this.ticks = 0; } start() { setInterval(function () { this.ticks++; }, 1000); } }</code>', sol: `class Poller {
  constructor() { this.ticks = 0; }
  start() {
    // fix 1: arrow function uses the method's this
    this.timer = setInterval(() => { this.ticks++; }, 1000);
    // fix 2: setInterval(this.tick.bind(this), 1000) with tick() { this.ticks++; }
  }
  stop() { clearInterval(this.timer); }
}` },
        { task: 'Write a <code>Temperature</code> class storing Celsius in a private field, with a <code>fahrenheit</code> getter/setter and a static <code>fromFahrenheit()</code>.', sol: `class Temperature {
  #celsius;
  constructor(celsius) { this.#celsius = celsius; }
  static fromFahrenheit(f) { return new Temperature((f - 32) * 5 / 9); }
  get celsius() { return this.#celsius; }
  get fahrenheit() { return this.#celsius * 9 / 5 + 32; }
  set fahrenheit(f) { this.#celsius = (f - 32) * 5 / 9; }
}
const t = Temperature.fromFahrenheit(212);
console.log(t.celsius, t.fahrenheit);   // 100 212` },
        { task: 'Extend Node’s <code>EventEmitter</code> to build an <code>OrderQueue</code> whose <code>add(order)</code> stores the order and emits an <code>\'added\'</code> event.', sol: `import { EventEmitter } from 'node:events';

class OrderQueue extends EventEmitter {
  #orders = [];
  add(order) {
    this.#orders.push(order);
    this.emit('added', order);
  }
  get size() { return this.#orders.length; }
}

const q = new OrderQueue();
q.on('added', (o) => console.log('queued', o.id, 'size', q.size));
q.add({ id: 1 });`, lang: 'mjs' },
        { task: 'Use <code>Object.getPrototypeOf</code> in a loop to print the prototype chain of an <code>Error</code> instance up to <code>null</code>.', sol: `let proto = Object.getPrototypeOf(new TypeError('x'));
while (proto) {
  console.log(proto.constructor.name);   // TypeError, Error, Object
  proto = Object.getPrototypeOf(proto);
}` },
      ],
      quiz: [
        { q: 'In an ES module, <code>const f = obj.method; f();</code> — what is <code>this</code> inside <code>method</code>?', opts: ['<code>obj</code>', '<code>globalThis</code>', '<code>undefined</code>', '<code>f</code>'], a: 2, why: 'A plain call in strict mode (ESM is always strict) sets <code>this</code> to undefined. The object is not remembered.' },
        { q: 'What is special about <code>this</code> in an arrow function?', opts: ['It is always the global object', 'It is taken from the surrounding scope and can’t be changed', 'It is the arrow function itself', 'It is set by <code>bind</code>'], a: 1, why: 'Arrow functions capture <code>this</code> lexically; <code>call</code>/<code>apply</code>/<code>bind</code> cannot change it.' },
        { q: 'Where do methods declared in a class body live?', opts: ['Copied onto each instance', 'On <code>Class.prototype</code>, shared by all instances', 'On the global object', 'In a private closure'], a: 1, why: 'Class methods are defined once on the prototype; instances find them through the prototype chain.' },
        { q: 'What does <code>fn.bind(obj)</code> return?', opts: ['The result of calling fn with this = obj', 'A new function whose this is permanently obj', 'obj with fn attached', 'undefined'], a: 1, why: '<code>bind</code> creates a new function with a fixed <code>this</code> (and optionally fixed leading arguments). It doesn’t call anything.' },
        { q: 'Accessing <code>account.#balance</code> from outside the class causes…', opts: ['undefined', 'A TypeError at runtime', 'A SyntaxError when the file is parsed', 'It works'], a: 2, why: 'Private names are checked by the parser. Referencing <code>#balance</code> outside the class body is an early SyntaxError.' },
        { q: 'In a subclass constructor, when must you call <code>super()</code>?', opts: ['Never — it’s optional', 'At the end', 'Before using <code>this</code>', 'Only if the parent has arguments'], a: 2, why: 'A derived class’s <code>this</code> doesn’t exist until <code>super()</code> runs; touching it earlier throws a ReferenceError.' },
      ],
      keywords: ['this', 'call-site', 'arrow function', 'bind / call / apply', 'prototype chain', 'class', 'getter / setter', 'static', 'private #field', 'extends / super', 'composition'],
      docs: [
        ['MDN: this', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/this'],
        ['MDN: Classes', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes'],
        ['MDN: Private properties', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Private_properties'],
        ['MDN: Inheritance and the prototype chain', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Inheritance_and_the_prototype_chain'],
      ],
      related: ['closures-scope', 'errors-js', 'events', 'streams'],
    },

    {
      id: 'errors-js',
      stage: 'js',
      level: 2,
      e: '🚨',
      title: 'Errors: throw, try/catch, custom errors and error codes',
      one: 'Throw real <code>Error</code> objects, catch them where you can actually handle them, add context with custom error classes and <code>cause</code>, and branch on <code>err.code</code> (like <code>ENOENT</code>) — never on the message text.',
      why: 'How a service handles errors decides whether an outage is a clear log line or a two-hour hunt. Thrown strings have no stack trace; swallowed errors hide real bugs; errors without context (“ENOENT” — of <i>which</i> file, during <i>which</i> request?) are useless at 3 a.m. Node’s convention of machine-readable <code>err.code</code> values plus <code>cause</code> chains gives you precise handling and readable logs.',
      analogy: { e: '📦', t: 'An error is a parcel sent back up the call stack. A good parcel has a clear label (<code>name</code>, <code>code</code>), a tracking history (<code>stack</code>), and — if it was repacked along the way — the original parcel inside (<code>cause</code>). Throwing a string is like sending a sticky note with no return address.' },
      sections: [
        {
          h: 'throw, try, catch, finally',
          p: '<p><code>throw</code> stops the current function and unwinds the call stack until a <code>try</code> block catches it. <code>finally</code> runs <b>whether or not</b> an error happened — even if the <code>try</code> or <code>catch</code> block <code>return</code>s — so it’s the place to release resources (close files, release DB clients, stop timers).</p>',
          code: `function readConfig(text) {
  try {
    console.log('parsing...');
    return JSON.parse(text);
  } catch (err) {
    console.log('caught:', err.name);
    return {};                                // fall back to defaults
  } finally {
    console.log('finally runs either way');
  }
}

console.log(readConfig('{"port":8080}'));
console.log(readConfig('{port:8080}'));`,
          out: `parsing...
finally runs either way
{ port: 8080 }
parsing...
caught: SyntaxError
finally runs either way
{}`,
          tip: 'If you don’t need the error object, you can omit it: <code>try { … } catch { … }</code>. But never write an empty <code>catch {}</code> that silently swallows everything.',
        },
        {
          h: 'Built-in error types',
          p: '<p>JavaScript has a small family of error classes, all inheriting from <code>Error</code>. Each instance has <code>name</code>, <code>message</code> and <code>stack</code>.</p><ul><li><b><code>TypeError</code></b> — wrong type: calling a non-function, reading a property of <code>null</code>/<code>undefined</code>. The most common one in practice.</li><li><b><code>ReferenceError</code></b> — using a variable that doesn’t exist (or is in the TDZ).</li><li><b><code>RangeError</code></b> — a value outside the allowed range.</li><li><b><code>SyntaxError</code></b> — invalid code, or invalid input to <code>JSON.parse</code>.</li><li><b><code>URIError</code></b>, <b><code>EvalError</code></b> — rare. <b><code>AggregateError</code></b> — several errors at once (e.g. from <code>Promise.any</code>).</li></ul>',
          code: `const attempts = [
  () => null.id,                          // TypeError
  () => undefinedVariable,                // ReferenceError
  () => new Array(-1),                    // RangeError
  () => JSON.parse('{bad json}'),         // SyntaxError
  () => decodeURIComponent('%'),          // URIError
];

for (const run of attempts) {
  try { run(); } catch (err) { console.log(\`\${err.name}: \${err.message}\`); }
}`,
          out: `TypeError: Cannot read properties of null (reading 'id')
ReferenceError: undefinedVariable is not defined
RangeError: Invalid array length
SyntaxError: Expected property name or '}' in JSON at position 1 (line 1 column 2)
URIError: URI malformed`,
        },
        {
          h: 'Never throw strings',
          p: '<p>JavaScript lets you <code>throw</code> anything — a string, a number, an object. Don’t. Only <code>Error</code> objects capture a <b>stack trace</b>, work with <code>instanceof</code>, and are understood by loggers, test runners and error trackers. A thrown string tells you <i>what</i> went wrong but not <i>where</i>.</p>',
          code: `function chargeBad(amount) {
  if (amount <= 0) throw 'invalid amount';                     // ❌
}
function charge(amount) {
  if (amount <= 0) throw new RangeError(\`invalid amount: \${amount}\`);  // ✅
}

try { chargeBad(0); } catch (err) {
  console.log(typeof err, err.stack, err instanceof Error);
}
try { charge(0); } catch (err) {
  console.log(err instanceof Error, err.stack.split('\\n')[0]);
  console.log(err.stack.split('\\n')[1].trim().startsWith('at charge'));
}`,
          out: `string undefined false
true RangeError: invalid amount: 0
true`,
          tip: 'Because anything can be thrown, code that catches errors from third-party libraries should be defensive: <code>const message = err instanceof Error ? err.message : String(err)</code>. Node 24 also has <code>Error.isError(value)</code>, which works across realms.',
        },
        {
          h: 'Custom error classes and cause',
          p: '<p>Subclass <code>Error</code> to give errors a type you can check with <code>instanceof</code> and extra fields your HTTP layer can use (<code>status</code>, <code>code</code>). When you catch a low-level error and throw a higher-level one, pass the original as <b><code>cause</code></b>: you keep the full story without leaking implementation details into the message.</p>',
          code: `import { readFile } from 'node:fs/promises';

class AppError extends Error {
  constructor(message, { code, status = 500, cause } = {}) {
    super(message, { cause });           // standard cause option
    this.name = this.constructor.name;   // "NotFoundError" instead of "Error"
    this.code = code;
    this.status = status;
  }
}
class NotFoundError extends AppError {
  constructor(resource, id) {
    super(\`\${resource} \${id} not found\`, { code: 'NOT_FOUND', status: 404 });
  }
}

async function loadInvoice(id) {
  try {
    return JSON.parse(await readFile(\`invoices/\${id}.json\`, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') throw new NotFoundError('invoice', id);
    throw new AppError(\`could not load invoice \${id}\`, { code: 'INVOICE_LOAD_FAILED', cause: err });
  }
}

try {
  await loadInvoice('INV-7');
} catch (err) {
  console.log(err.name, err.status, err.code, '-', err.message);
  console.log(err instanceof AppError, err instanceof NotFoundError);
}

const wrapped = new AppError('config is corrupt', { cause: new SyntaxError('Unexpected token') });
console.log(wrapped.message, '<-', wrapped.cause.name);`,
          lang: 'mjs',
          out: `NotFoundError 404 NOT_FOUND - invoice INV-7 not found
true true
config is corrupt <- SyntaxError`,
          tip: '<code>console.log(err)</code> and <code>util.inspect</code> print the whole <code>cause</code> chain with each stack (as <code>[cause]: …</code>). Good loggers like pino serialise it too.',
        },
        {
          h: 'error.code: how Node tells you what happened',
          p: '<p>Node’s system errors carry a stable, machine-readable <b><code>code</code></b>, plus <code>syscall</code> and often <code>path</code>, <code>address</code> or <code>port</code>. Always branch on <code>err.code</code>, never on <code>err.message</code> — messages can change between versions and platforms.</p><table class="cmp-table"><tr><th>Code</th><th>Meaning</th><th>Typical cause</th></tr><tr><td><code>ENOENT</code></td><td>No such file or directory</td><td>Wrong path, missing config, relative path from wrong cwd</td></tr><tr><td><code>EACCES</code> / <code>EPERM</code></td><td>Permission denied</td><td>Port &lt; 1024 without root, read-only directory</td></tr><tr><td><code>EEXIST</code></td><td>Already exists</td><td><code>mkdir</code> without <code>recursive: true</code></td></tr><tr><td><code>EADDRINUSE</code></td><td>Port already in use</td><td>Another instance still running</td></tr><tr><td><code>ECONNREFUSED</code></td><td>Nothing listening there</td><td>DB/API down or wrong host/port</td></tr><tr><td><code>ECONNRESET</code></td><td>Peer closed the connection</td><td>Upstream crashed, proxy timeout</td></tr><tr><td><code>ETIMEDOUT</code> / <code>ENOTFOUND</code></td><td>Timed out / DNS lookup failed</td><td>Network or hostname problems</td></tr><tr><td><code>EMFILE</code></td><td>Too many open files</td><td>Leaking file handles or sockets</td></tr><tr><td><code>ERR_*</code></td><td>Node’s own API errors</td><td><code>ERR_INVALID_ARG_TYPE</code>, <code>ERR_OUT_OF_RANGE</code>…</td></tr></table>',
          code: `import { readFile } from 'node:fs/promises';

async function loadSettings(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return {};      // missing file is fine: use defaults
    throw err;                                 // anything else is a real problem
  }
}

try {
  await readFile('/nope/settings.json');
} catch (err) {
  console.log(err.code, err.syscall, err.path);
  console.log(err.message);
}
console.log(await loadSettings('/nope/settings.json'));

try { Buffer.alloc(-1); } catch (err) { console.log(err.code, err.name); }`,
          lang: 'mjs',
          out: `ENOENT open /nope/settings.json
ENOENT: no such file or directory, open '/nope/settings.json'
{}
ERR_OUT_OF_RANGE RangeError`,
        },
        {
          h: 'Reading stack traces',
          p: '<p>A stack trace lists the call chain at the moment the error was <b>created</b>, innermost first: the error line, then <code>at function (file:line:column)</code> for each frame. Read from the top until you reach <b>your</b> code — that’s usually where to look.</p><ul><li><code>Error.stackTraceLimit</code> (default 10) controls how many frames are kept. Raise it while debugging deep call chains.</li><li><code>Error.captureStackTrace(this, Constructor)</code> hides helper frames from the trace in custom error factories.</li><li>With TypeScript or bundlers, run Node with <code>--enable-source-maps</code> so frames point at your original source.</li><li>Async code: V8 adds <code>at async fn</code> frames for <code>await</code>ed calls, so <code>async/await</code> traces are far more useful than callback ones.</li></ul>',
          code: `function parseLine(line) { return JSON.parse(line); }
function importOrders(lines) { return lines.map(parseLine); }

try {
  importOrders(['{"id":1}', 'oops']);
} catch (err) {
  // print the first frames without file paths, which differ per machine
  console.log(err.stack.split('\\n').slice(0, 5).map((l) => l.trim().split(' (')[0]).join('\\n'));
}`,
          out: `SyntaxError: Unexpected token 'o', "oops" is not valid JSON
at JSON.parse
at parseLine
at Array.map
at importOrders`,
        },
        {
          h: 'Operational vs programmer errors',
          p: '<p>A useful split from Node’s community:</p><table class="cmp-table"><tr><th></th><th>Operational errors</th><th>Programmer errors (bugs)</th></tr><tr><td>Examples</td><td>File not found, DB down, timeout, invalid user input, 404 from an API, disk full</td><td><code>undefined is not a function</code>, wrong argument type, reading a property of <code>null</code>, forgotten <code>await</code></td></tr><tr><td>Expected?</td><td>Yes — the world is unreliable</td><td>No — the code is wrong</td></tr><tr><td>Handle by</td><td>Retry, fall back, return 4xx/5xx with a clear message, log</td><td>Fix the code. Crash loudly, log the stack, let the process manager restart</td></tr></table><p>Catch operational errors close to where you can <b>do</b> something about them. Don’t try to “handle” programmer errors with a giant <code>try/catch</code>: after an unexpected exception the process may be in an unknown state. Log it, exit, and restart (see async errors and graceful shutdown).</p>',
          code: `// Express-style: map known operational errors to HTTP responses, let bugs bubble
function toHttp(err) {
  if (err instanceof NotFoundError) return { status: 404, body: { error: err.code } };
  if (err.code === 'ECONNREFUSED')   return { status: 503, body: { error: 'DEPENDENCY_DOWN' } };
  return { status: 500, body: { error: 'INTERNAL' } };   // log err.stack, alert, investigate
}`,
        },
      ],
      gotchas: [
        'Throwing a string, number or plain object loses the stack trace. Always <code>throw new Error(...)</code> or a subclass.',
        'Matching on <code>err.message</code> is brittle — messages change between Node versions (the JSON.parse messages changed in recent V8 releases). Use <code>err.code</code> or <code>instanceof</code>.',
        'An empty <code>catch {}</code> turns bugs into mysteries. At minimum log the error, or rethrow what you don’t understand.',
        '<code>try/catch</code> only catches errors thrown <b>synchronously</b> in the block or from <code>await</code>ed promises. An error thrown later inside a callback (e.g. in <code>setTimeout</code>) is not caught by an outer <code>try</code>.',
        'In a custom error class, set <code>this.name</code>, otherwise logs and stack traces show the generic <code>Error</code>.',
        'Wrapping an error without <code>cause</code> throws away the original stack. Use <code>new AppError(msg, { cause: err })</code>.',
        'A <code>return</code> inside <code>finally</code> overrides the <code>try</code>’s return value <b>and</b> swallows any thrown error. Don’t return from <code>finally</code>.',
      ],
      tryit: [
        { task: 'Write <code>parseJsonSafe(text, fallback)</code> that returns parsed JSON or the fallback on invalid input — but still throws if <code>text</code> is not a string.', sol: `function parseJsonSafe(text, fallback) {
  if (typeof text !== 'string') throw new TypeError(\`expected string, got \${typeof text}\`);
  try { return JSON.parse(text); } catch { return fallback; }
}
console.log(parseJsonSafe('{"a":1}', {}), parseJsonSafe('nope', {}));` },
        { task: 'Create a <code>ValidationError</code> class with a <code>fields</code> property (an object of field → message) and status 400. Throw it from <code>validateSignup({ email, password })</code>.', sol: `class ValidationError extends Error {
  constructor(fields) {
    super('validation failed');
    this.name = 'ValidationError';
    this.status = 400;
    this.fields = fields;
  }
}
function validateSignup({ email = '', password = '' }) {
  const fields = {};
  if (!email.includes('@')) fields.email = 'must be a valid email';
  if (password.length < 12) fields.password = 'must be at least 12 characters';
  if (Object.keys(fields).length) throw new ValidationError(fields);
}
try { validateSignup({ email: 'ada', password: 'short' }); } catch (err) { console.log(err.status, err.fields); }` },
        { task: 'Write <code>ensureDir(path)</code> using <code>fs/promises.mkdir</code> <b>without</b> <code>recursive</code>, ignoring only the “already exists” error.', sol: `import { mkdir } from 'node:fs/promises';

async function ensureDir(path) {
  try {
    await mkdir(path);
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
  }
}
await ensureDir('uploads');
await ensureDir('uploads');   // second call is fine`, lang: 'mjs' },
        { task: 'Wrap a failing DB call in a higher-level error with <code>cause</code>, then print the chain of error names by following <code>.cause</code>.', sol: `const dbErr = Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:5432'), { code: 'ECONNREFUSED' });
const err = new Error('could not load user 42', { cause: dbErr });

for (let e = err; e; e = e.cause) console.log(e.code ?? '-', e.message);` },
      ],
      quiz: [
        { q: 'Why should you throw <code>new Error(\'x\')</code> instead of <code>\'x\'</code>?', opts: ['Strings can’t be caught', 'Only Error objects carry a stack trace and work with <code>instanceof</code>', 'Strings are slower', 'Node converts strings anyway'], a: 1, why: 'A thrown string has no stack, no name, no code — tools and humans can’t tell where it came from.' },
        { q: 'A file read fails. What is the robust way to check that the file simply doesn’t exist?', opts: ['<code>err.message.includes(\'no such file\')</code>', '<code>err.code === \'ENOENT\'</code>', '<code>err instanceof FileNotFoundError</code>', '<code>err.status === 404</code>'], a: 1, why: 'Node system errors have a stable <code>code</code>. Messages can differ across versions and platforms.' },
        { q: 'When does a <code>finally</code> block run?', opts: ['Only if no error was thrown', 'Only if an error was caught', 'Always — after try/catch, even if they return', 'Only in async functions'], a: 2, why: '<code>finally</code> always runs after the try (and catch, if any), including when they return or rethrow.' },
        { q: 'What does the <code>cause</code> option do in <code>new Error(msg, { cause: err })</code>?', opts: ['Sets the stack trace', 'Attaches the original error so the chain is preserved', 'Retries the operation', 'Changes the error name'], a: 1, why: '<code>cause</code> links the lower-level error to the new one; inspectors and loggers print the whole chain.' },
        { q: 'Which is a <b>programmer</b> error rather than an operational one?', opts: ['ECONNREFUSED from the database', 'A user submitting an invalid email', '<code>TypeError: user.getName is not a function</code>', 'A 503 from a payment provider'], a: 2, why: 'A TypeError like this means the code is wrong. The others are expected failures of the outside world.' },
        { q: 'Does this catch the error? <code>try { setTimeout(() =&gt; { throw new Error(\'x\'); }, 0); } catch (e) { … }</code>', opts: ['Yes', 'No — the callback runs later, after the try block has finished', 'Only in ESM', 'Only with <code>finally</code>'], a: 1, why: 'By the time the timer callback throws, the try/catch has already exited. The error becomes an uncaught exception.' },
      ],
      keywords: ['throw', 'try / catch / finally', 'Error', 'TypeError', 'stack trace', 'custom error class', 'cause', 'err.code', 'ENOENT', 'ECONNREFUSED', 'operational error', 'programmer error'],
      docs: [
        ['Node.js Errors', 'https://nodejs.org/api/errors.html'],
        ['Node.js error codes', 'https://nodejs.org/api/errors.html#nodejs-error-codes'],
        ['Common system errors', 'https://nodejs.org/api/errors.html#common-system-errors'],
        ['MDN: Error', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error'],
        ['MDN: Error cause', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause'],
      ],
      related: ['async-errors', 'this-classes', 'logging', 'graceful-shutdown', 'debugging'],
    },

    {
      id: 'iterators-generators',
      stage: 'js',
      level: 2,
      e: '🔄',
      title: 'Iterators, generators and async iteration',
      one: 'Anything with a <code>[Symbol.iterator]</code> method can be looped with <code>for...of</code>. <b>Generators</b> (<code>function*</code>) make iterators easy and lazy; <b>async iterators</b> and <code>for await...of</code> are how Node reads streams, lines and paginated APIs.',
      why: 'Node’s streaming APIs are async iterables: <code>for await (const line of rl)</code>, <code>for await (const chunk of req)</code>, <code>for await (const [event] of on(emitter, \'x\'))</code>. Generators let you process a 10 GB log or an endless paginated API one item at a time with flat, constant memory instead of loading everything into an array.',
      analogy: { e: '🍣', t: 'An array is a full bento box: everything is made up front and handed over at once. An iterator is a sushi conveyor belt: you take one plate at a time, and the chef (a generator) only makes the next plate when you reach for it. An async iterator is the same belt when the kitchen is slow — you wait for each plate to arrive.' },
      sections: [
        {
          h: 'The iteration protocol',
          p: '<p>Two tiny rules power <code>for...of</code>, spread (<code>[...x]</code>), destructuring, <code>Array.from</code>, <code>new Map(x)</code> and <code>Promise.all(x)</code>:</p><ul><li>An <b>iterable</b> has a method at key <code>Symbol.iterator</code> that returns an iterator.</li><li>An <b>iterator</b> has a <code>next()</code> method returning <code>{ value, done }</code>. When <code>done</code> is <code>true</code>, the sequence is over.</li></ul>',
          code: `const regions = ['eu-west-1', 'us-east-1'];
const it = regions[Symbol.iterator]();   // ask the iterable for an iterator

console.log(it.next());
console.log(it.next());
console.log(it.next());                  // exhausted`,
          out: `{ value: 'eu-west-1', done: false }
{ value: 'us-east-1', done: false }
{ value: undefined, done: true }`,
        },
        {
          h: 'for...of and what is iterable',
          p: '<p>Arrays, strings (by Unicode character), <code>Map</code> (as <code>[key, value]</code> pairs), <code>Set</code>, typed arrays/<code>Buffer</code>, <code>arguments</code> and generator objects are iterable. <b>Plain objects are not</b> — use <code>Object.entries()</code>, <code>Object.keys()</code> or <code>Object.values()</code>. Don’t confuse <code>for...of</code> (values) with <code>for...in</code> (enumerable property <b>keys</b> as strings, including inherited ones).</p>',
          code: `for (const ch of 'hé✓') console.log(ch);

const plans = new Map([['basic', 9], ['pro', 29]]);
for (const [plan, price] of plans) console.log(plan, price);

const order = { id: 1, total: 9 };
try {
  for (const x of order) console.log(x);
} catch (err) {
  console.log(err.message);
}
for (const [key, value] of Object.entries(order)) console.log(key, value);

for (const i in ['x', 'y']) console.log(typeof i, i);   // for...in gives string keys`,
          out: `h
é
✓
basic 9
pro 29
order is not iterable
id 1
total 9
string 0
string 1`,
        },
        {
          h: 'Make your own iterable',
          p: '<p>Implement <code>[Symbol.iterator]()</code> and your object works with every language feature that consumes iterables. Here a date range produces days on demand — nothing is stored in an array.</p>',
          code: `class DateRange {
  constructor(start, days) { this.start = new Date(start); this.days = days; }

  [Symbol.iterator]() {
    let i = 0;
    const { start, days } = this;
    return {
      next() {
        if (i >= days) return { value: undefined, done: true };
        const day = new Date(start);
        day.setUTCDate(start.getUTCDate() + i++);
        return { value: day.toISOString().slice(0, 10), done: false };
      },
    };
  }
}

const billingPeriod = new DateRange('2026-10-30', 4);
console.log([...billingPeriod]);
const [first, second] = billingPeriod;      // destructuring uses the protocol too
console.log(first, second);`,
          out: `[ '2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02' ]
2026-10-30 2026-10-31`,
        },
        {
          h: 'Generators: function* and yield',
          p: '<p>Writing <code>next()</code> by hand is fiddly. A <b>generator function</b> (<code>function*</code>) returns an iterator automatically. Calling it runs <b>nothing</b>; each <code>next()</code> runs the body until the next <code>yield</code>, then <b>pauses</b> with all local variables intact. A <code>return</code> value ends the sequence (and is ignored by <code>for...of</code> and spread).</p>',
          code: `function* checkoutSteps() {
  console.log('  (start)');
  yield 'cart';
  console.log('  (resumed after cart)');
  yield 'shipping';
  yield 'payment';
  return 'done';
}

const steps = checkoutSteps();      // nothing runs yet
console.log('created');
console.log(steps.next());
console.log(steps.next());
console.log([...steps]);            // the rest; the return value is not included

// The DateRange iterator, rewritten as a generator method
class DateRange {
  constructor(start, days) { this.start = new Date(start); this.days = days; }
  *[Symbol.iterator]() {
    for (let i = 0; i < this.days; i++) {
      const d = new Date(this.start);
      d.setUTCDate(d.getUTCDate() + i);
      yield d.toISOString().slice(0, 10);
    }
  }
}
console.log([...new DateRange('2026-12-31', 2)]);`,
          out: `created
  (start)
{ value: 'cart', done: false }
  (resumed after cart)
{ value: 'shipping', done: false }
[ 'payment' ]
[ '2026-12-31', '2027-01-01' ]`,
        },
        {
          h: 'Lazy and infinite sequences',
          p: '<p>Because generators only compute on demand, a sequence can be <b>infinite</b> — you just stop pulling. Chains of generators process one item at a time end-to-end, so memory stays flat. Node 22+ also ships <b>iterator helpers</b>: <code>.map()</code>, <code>.filter()</code>, <code>.take()</code>, <code>.drop()</code>, <code>.flatMap()</code>, <code>.toArray()</code> directly on iterators — lazy, unlike the array versions.</p>',
          code: `function* invoiceNumbers(prefix) {
  let n = 1;
  while (true) yield \`\${prefix}-\${String(n++).padStart(4, '0')}\`;  // never ends — that's fine
}

function* take(iterable, count) {
  if (count <= 0) return;
  for (const item of iterable) {
    yield item;
    if (--count === 0) return;          // stop pulling: the infinite loop pauses forever
  }
}
console.log([...take(invoiceNumbers('INV'), 3)]);

// Iterator helpers (Node 22+): lazy pipelines without writing generators
function* naturals() { let n = 1; while (true) yield n++; }
const result = naturals()
  .filter((n) => n % 7 === 0)
  .map((n) => n * n)
  .take(3)
  .toArray();
console.log(result);`,
          out: `[ 'INV-0001', 'INV-0002', 'INV-0003' ]
[ 49, 196, 441 ]`,
          tip: 'Never spread (<code>[...gen]</code>) or <code>.toArray()</code> an infinite iterator without a <code>take()</code> first — it never finishes and eats all memory.',
        },
        {
          h: 'Async iterators and for await...of',
          p: '<p>An <b>async iterator</b>’s <code>next()</code> returns a <b>promise</b> of <code>{ value, done }</code>, and the object exposes it under <code>Symbol.asyncIterator</code>. An <b><code>async function*</code></b> can both <code>await</code> and <code>yield</code>, and <code>for await...of</code> consumes it. This is the cleanest way to walk a paginated API: the caller sees one flat stream of items and pages are fetched only as needed.</p>',
          code: `import { setTimeout as sleep } from 'node:timers/promises';

// Fake paginated API: GET /customers?page=N
const pages = {
  1: { items: ['ada', 'linus'], nextPage: 2 },
  2: { items: ['grace'], nextPage: null },
};
async function fetchPage(page) { await sleep(10); return pages[page]; }

async function* allCustomers() {
  let page = 1;
  while (page) {
    const { items, nextPage } = await fetchPage(page);
    console.log(\`  fetched page \${page}\`);
    yield* items;                       // yield each item of the page
    page = nextPage;
  }
}

for await (const customer of allCustomers()) {
  console.log(customer);
}
console.log(await Array.fromAsync(allCustomers()));  // collect all (Node 22+)`,
          lang: 'mjs',
          out: `  fetched page 1
ada
linus
  fetched page 2
grace
  fetched page 1
  fetched page 2
[ 'ada', 'linus', 'grace' ]`,
        },
        {
          h: 'Preview: streams and readline are async iterables',
          p: '<p>Readable streams (files, HTTP request bodies, child process output) and <code>readline</code> interfaces all implement <code>Symbol.asyncIterator</code>. That means you can process a huge file line by line with a simple loop — and the loop naturally applies <b>backpressure</b>: the stream only reads more when your loop body is ready for the next item.</p>',
          code: `import { writeFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';

await writeFile('access.log', 'GET /orders 200\\nPOST /orders 201\\nGET /admin 403\\nGET /x 404\\n');

// Count error responses in a (potentially huge) log file, one line at a time
const lines = createInterface({ input: createReadStream('access.log'), crlfDelay: Infinity });
let errors = 0;
for await (const line of lines) {
  if (Number(line.split(' ').at(-1)) >= 400) errors++;
}
console.log('error responses:', errors);

// Any readable stream works the same way
for await (const chunk of Readable.from(['chunk-1', 'chunk-2'])) console.log(chunk);`,
          lang: 'mjs',
          out: `error responses: 2
chunk-1
chunk-2`,
        },
        {
          h: 'Cleanup: break, return() and finally',
          p: '<p>When a <code>for...of</code> or <code>for await...of</code> loop exits early (<code>break</code>, <code>return</code>, or a thrown error), it calls the iterator’s <b><code>return()</code></b> method. For generators, that runs any pending <code>finally</code> block — the right place to close a file, release a DB cursor or abort a request. You can also implement <code>Symbol.asyncIterator</code> by hand for full control.</p>',
          code: `// A generator with cleanup
function* rowsFromCursor() {
  try {
    yield 'row 1';
    yield 'row 2';
    yield 'row 3';
  } finally {
    console.log('  cursor closed');     // runs on break, return or error
  }
}
for (const row of rowsFromCursor()) {
  console.log(row);
  if (row === 'row 2') break;
}

// A hand-written async iterable with a return() hook
const ticker = {
  [Symbol.asyncIterator]() {
    let n = 0;
    return {
      next: async () => ({ value: ++n, done: false }),
      return: async () => { console.log('  ticker stopped'); return { value: undefined, done: true }; },
    };
  },
};
for await (const tick of ticker) {
  console.log('tick', tick);
  if (tick === 2) break;                // calls return()
}`,
          lang: 'mjs',
          out: `row 1
row 2
  cursor closed
tick 1
tick 2
  ticker stopped`,
          tip: 'Iterators are usually <b>single-use</b>: once a generator object is exhausted (or closed by <code>break</code>), looping over it again yields nothing. Call the generator function again to get a fresh one.',
        },
      ],
      gotchas: [
        'Plain objects aren’t iterable: <code>for (const x of {a: 1})</code> throws <code>TypeError: … is not iterable</code>. Use <code>Object.entries()</code>.',
        '<code>for...in</code> iterates <b>keys as strings</b> (and inherited enumerable properties), not values. On arrays you almost always want <code>for...of</code>.',
        'Calling a generator function runs none of its body. Side effects only happen when something calls <code>next()</code>.',
        'Generator objects are single-use. Spreading one twice gives an empty array the second time.',
        'Spreading or <code>toArray()</code>-ing an infinite generator hangs forever. Limit it with <code>take()</code> first.',
        '<code>for await...of</code> over an array of promises awaits them one by one in order — it does not run them in parallel or in completion order. Use <code>Promise.all</code> for concurrency.',
        'Iterator helpers (<code>.map</code>, <code>.take</code> on iterators) need Node 22+. On older Node, write small generator helpers instead.',
      ],
      tryit: [
        { task: 'Write a generator <code>chunk(array, size)</code> that yields slices of <code>size</code> items — useful for batching DB inserts.', sol: `function* chunk(array, size) {
  for (let i = 0; i < array.length; i += size) yield array.slice(i, i + size);
}
console.log([...chunk([1, 2, 3, 4, 5], 2)]);   // [ [ 1, 2 ], [ 3, 4 ], [ 5 ] ]` },
        { task: 'Make a <code>Paginator</code> class that is iterable and yields page numbers from 1 to <code>Math.ceil(total / perPage)</code>.', sol: `class Paginator {
  constructor(total, perPage) { this.pages = Math.ceil(total / perPage); }
  *[Symbol.iterator]() {
    for (let p = 1; p <= this.pages; p++) yield p;
  }
}
console.log([...new Paginator(45, 20)]);   // [ 1, 2, 3 ]` },
        { task: 'Write an async generator <code>poll(fn, intervalMs, maxTries)</code> that calls <code>fn()</code> every interval and yields each result, stopping after <code>maxTries</code>. Consume it with <code>for await</code> and break once a job reports <code>done</code>.', sol: `import { setTimeout as sleep } from 'node:timers/promises';

async function* poll(fn, intervalMs, maxTries) {
  for (let i = 0; i < maxTries; i++) {
    yield await fn();
    await sleep(intervalMs);
  }
}

let progress = 0;
const checkJob = async () => ({ progress: (progress += 50), done: progress >= 100 });

for await (const status of poll(checkJob, 100, 10)) {
  console.log(status);
  if (status.done) break;
}`, lang: 'mjs' },
        { task: 'Read a CSV file line by line with <code>readline</code> and sum the second column, skipping the header row.', sol: `import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

let total = 0;
let header = true;
for await (const line of createInterface({ input: createReadStream('orders.csv'), crlfDelay: Infinity })) {
  if (header) { header = false; continue; }
  total += Number(line.split(',')[1]);
}
console.log('total', total);`, lang: 'mjs' },
      ],
      quiz: [
        { q: 'What makes an object usable with <code>for...of</code>?', opts: ['Having a <code>length</code> property', 'A method at <code>Symbol.iterator</code> returning an iterator', 'Being created with <code>new</code>', 'Extending Array'], a: 1, why: 'The iterable protocol: <code>obj[Symbol.iterator]()</code> must return an object with <code>next()</code> producing <code>{ value, done }</code>.' },
        { q: 'What happens when you call a generator function <code>gen()</code>?', opts: ['Its body runs to completion', 'Its body runs until the first yield', 'It returns a generator object; nothing in the body runs yet', 'It returns an array of yielded values'], a: 2, why: 'The body starts only on the first <code>next()</code> call, and then runs until the first <code>yield</code>.' },
        { q: 'What does <code>[...gen()]</code> include from <code>function* gen() { yield 1; yield 2; return 3; }</code>?', opts: ['<code>[1, 2, 3]</code>', '<code>[1, 2]</code>', '<code>[3]</code>', '<code>[]</code>'], a: 1, why: 'The return value sets <code>done: true</code> and is ignored by spread and for...of.' },
        { q: 'How do you consume an async generator?', opts: ['<code>for...in</code>', '<code>for await...of</code>', '<code>Promise.all(gen())</code>', '<code>gen().forEach()</code>'], a: 1, why: '<code>for await...of</code> awaits each <code>next()</code> promise in turn.' },
        { q: 'You <code>break</code> out of a <code>for...of</code> loop over a generator that has a <code>try/finally</code>. What happens?', opts: ['The finally block never runs', 'The generator’s <code>return()</code> is called and its finally block runs', 'An error is thrown', 'The loop restarts'], a: 1, why: 'Early exit calls the iterator’s <code>return()</code>, which resumes the generator as if it hit <code>return</code>, running <code>finally</code>.' },
        { q: 'Why are readable streams nice to use with <code>for await</code>?', opts: ['They load the whole file first, so it’s faster', 'They yield chunks/lines on demand, keeping memory flat and respecting backpressure', 'They run in parallel threads', 'They skip errors automatically'], a: 1, why: 'The stream reads more only when the loop asks for the next item, so even huge files use little memory.' },
      ],
      keywords: ['iterable', 'iterator', 'Symbol.iterator', 'for...of', 'generator', 'yield', 'lazy evaluation', 'iterator helpers', 'async iterator', 'Symbol.asyncIterator', 'for await...of', 'return()'],
      docs: [
        ['MDN: Iteration protocols', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Iteration_protocols'],
        ['MDN: function*', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/function*'],
        ['MDN: for await...of', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for-await...of'],
        ['MDN: Iterator helpers', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator'],
        ['Readline: async iteration example', 'https://nodejs.org/api/readline.html#example-read-file-stream-line-by-line'],
      ],
      related: ['streams', 'async-await', 'fs', 'js-essentials'],
    },

  ]);
})(window.SD);
