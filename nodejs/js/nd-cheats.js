// Node.js cheat sheet: { group, e, items: [[titleHtml, code, lang?]] }  (lang defaults to 'js')
(function (SD) {
  'use strict';
  SD.ndCheats = [
    { group: 'CLI & npm', e: '🖥️', items: [
      ['Run, watch, evaluate', `node app.js                      # run a file
node --watch app.js              # restart when imported files change
node --watch-path=src app.js     # watch a specific folder
node -e "console.log(process.versions.v8)"   # evaluate a snippet
node -p "require('node:os').cpus().length"   # evaluate and print
node                             # REPL (.help, .editor, .exit)`, 'sh'],
      ['Env files, scripts, TypeScript', `node --env-file=.env app.js              # load KEY=value pairs into process.env
node --env-file-if-exists=.env app.js    # same, but no error if the file is missing
node --run build                         # run a package.json script without npm (fast)
node app.ts                              # type stripping: erasable TS syntax only, no type-check
node --check app.js                      # syntax-check without running`, 'sh'],
      ['npm: install & remove', `npm init -y                     # create package.json
npm install express             # add a dependency (alias: npm i)
npm install -D typescript       # dev dependency
npm install express@5           # a specific major
npm uninstall express           # remove
npm ci                          # clean, exact install from package-lock.json (use in CI/Docker)
npm ci --omit=dev               # production install, no devDependencies`, 'sh'],
      ['npm: inspect & update', `npm outdated                    # what has newer versions
npm update                      # update within your semver ranges
npm ls express                  # where is it in the tree?
npm explain lodash              # why is this installed? (alias: npm why)
npm audit                       # known vulnerabilities
npm audit fix                   # apply compatible fixes
npm view express versions --json  # published versions`, 'sh'],
      ['npx & publishing', `npx eslint .                    # run a package binary (local first, else download)
npx --yes create-vite@latest my-app
npm version patch               # bump 1.2.3 -> 1.2.4, commit and tag
npm pack --dry-run              # see exactly which files would be published
npm publish --access public`, 'sh'],
      ['Version managers', `nvm install 24        # install the Active LTS line
nvm use 24
echo "24" > .nvmrc    # pin the project; then just: nvm use
fnm use --install-if-missing   # fnm reads .nvmrc / .node-version too
node -v && npm -v`, 'sh'],
      ['A good package.json', `{
  "name": "orders-api",
  "version": "1.0.0",
  "type": "module",
  "engines": { "node": ">=22" },
  "main": "./src/index.js",
  "exports": { ".": "./src/index.js" },
  "scripts": {
    "dev": "node --watch --env-file=.env src/server.js",
    "start": "node src/server.js",
    "test": "node --test",
    "lint": "eslint ."
  },
  "dependencies": { "fastify": "^5.0.0" },
  "devDependencies": { "eslint": "^9.0.0" }
}`, 'json'],
    ] },
    { group: 'Modules (CJS / ESM)', e: '📦', items: [
      ['ESM imports', `import fs from 'node:fs/promises';                 // default import
import { readFile, writeFile } from 'node:fs/promises'; // named imports
import * as path from 'node:path';                    // namespace import
import config from './config.json' with { type: 'json' }; // JSON module
import { helper } from './utils.js';                  // relative paths NEED the extension

const { default: chalk } = await import('chalk');     // dynamic import (lazy / conditional)`, 'mjs'],
      ['ESM exports', `export const TAX_RATE = 0.2;
export function priceWithTax(p) { return p * (1 + TAX_RATE); }
export default class Cart { items = []; }
export { priceWithTax as gross };            // rename on export
export * from './discounts.js';              // re-export everything named`, 'mjs'],
      ['CommonJS', `const fs = require('node:fs');
const { join } = require('node:path');
const db = require('./db');                  // .js / .json / folder index resolved for you

module.exports = { getUser, saveUser };      // export an object
// exports.getUser = getUser;                // ok too — but never reassign \`exports = ...\`

if (require.main === module) main();         // "am I the entry file?"
console.log(__dirname, __filename);
console.log(require.resolve('express'));     // absolute path a require would load`],
      ['__dirname &amp; friends in ESM', `import { fileURLToPath } from 'node:url';
import path from 'node:path';

console.log(import.meta.dirname);   // folder of this file (Node 20.11+)
console.log(import.meta.filename);  // full path of this file
console.log(import.meta.url);       // file:///.../app.mjs

// Older-style equivalent:
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Resolve a file next to this module:
const schemaPath = new URL('./schema.sql', import.meta.url);`, 'mjs'],
      ['Interop: mixing CJS and ESM', `// ESM importing CommonJS: module.exports becomes the default export
import pkg from 'some-cjs-lib';
const { parse } = pkg;

// require() in ESM, when you really need it
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const legacy = require('./legacy.cjs');

// CommonJS loading ESM: always possible with dynamic import()...
//   const { thing } = await import('./thing.mjs');
// ...and require(esm) works for ESM without top-level await (Node 22.12+).`, 'mjs'],
      ['Which system is a file?', `.mjs                      -> always ESM
.cjs                      -> always CommonJS
.js + "type": "module"    -> ESM
.js + no "type" field     -> CommonJS (Node may detect ESM syntax and warn)`, 'text'],
      ['Conditional exports (library)', `{
  "name": "my-lib",
  "type": "module",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js",
      "require": "./dist/index.cjs"
    },
    "./utils": "./dist/utils.js",
    "./package.json": "./package.json"
  }
}`, 'json'],
    ] },
    { group: 'Event loop order', e: '🔁', items: [
      ['The canonical order (CommonJS file)', `console.log('1 sync');
setTimeout(() => console.log('timeout'), 0);          // timers phase
setImmediate(() => console.log('immediate'));         // check phase
Promise.resolve().then(() => console.log('4 promise'));         // microtask
queueMicrotask(() => console.log('5 queueMicrotask'));          // microtask
process.nextTick(() => console.log('3 nextTick'));              // nextTick queue
console.log('2 sync');

// Prints: 1 sync, 2 sync, 3 nextTick, 4 promise, 5 queueMicrotask,
// then timeout and immediate in EITHER order (from the main module it
// depends on how fast the process started).
// Rule: sync -> nextTick queue -> microtasks -> next loop phase.
// In an ES module (.mjs) promises print BEFORE nextTick, because the
// module body itself runs inside a microtask.`],
      ['Inside an I/O callback: immediate always wins', `const fs = require('node:fs');

fs.readFile(__filename, () => {
  setTimeout(() => console.log('timeout'), 0);
  setImmediate(() => console.log('immediate'));
  process.nextTick(() => console.log('nextTick'));
});
// nextTick, immediate, timeout  — always.
// After the poll phase comes check (immediates), then the loop wraps to timers.`],
      ['Queues drain between every callback', `Promise.resolve().then(() => {
  console.log('promise 1');
  process.nextTick(() => console.log('nextTick inside promise'));
  Promise.resolve().then(() => console.log('promise 2'));
});
process.nextTick(() => {
  console.log('nextTick 1');
  Promise.resolve().then(() => console.log('promise inside nextTick'));
});
setTimeout(() => {
  console.log('timeout A');
  Promise.resolve().then(() => console.log('promise after A'));
}, 0);
setTimeout(() => console.log('timeout B'), 0);

// nextTick 1, promise 1, promise inside nextTick, promise 2,
// nextTick inside promise, timeout A, promise after A, timeout B`],
      ['The phases', `   ┌─> timers            setTimeout / setInterval callbacks that are due
   │   pending callbacks   some deferred system (e.g. TCP error) callbacks
   │   idle, prepare       internal
   │   poll                wait for I/O, run I/O callbacks
   │   check               setImmediate callbacks
   └── close callbacks     'close' events (socket.on('close'))
 Between EVERY callback: drain process.nextTick queue, then the promise microtask queue.`, 'text'],
      ['Yield to the loop in long CPU work', `import { setImmediate as yieldToLoop } from 'node:timers/promises';

async function hashAll(rows) {
  for (let i = 0; i < rows.length; i++) {
    rows[i].hash = expensiveHash(rows[i]);
    if (i % 1000 === 0) await yieldToLoop(); // let I/O and timers run
  }
}
// await Promise.resolve() does NOT yield to I/O — microtasks run before the loop moves on.`, 'mjs'],
      ['Starvation trap', `// Recursive nextTick (or an endless promise chain) never lets the loop advance:
function spin() { process.nextTick(spin); }
// spin();                      // timers, I/O and HTTP requests would never run again

// Use setImmediate for "do this soon, but after pending I/O":
function step() { doSomeWork(); setImmediate(step); }`],
    ] },
    { group: 'Promises & async/await', e: '🤝', items: [
      ['The four combinators', `const [user, orders] = await Promise.all([getUser(id), getOrders(id)]);
// all: every promise fulfils, or rejects with the FIRST error (others keep running)

const results = await Promise.allSettled(urls.map((u) => fetch(u)));
const ok = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
// allSettled: never rejects; you get { status, value | reason } for each

const fastest = await Promise.race([fetchFromCache(key), sleep(50).then(() => null)]);
// race: settles like the first promise to SETTLE (fulfil or reject)

const mirror = await Promise.any([fetch(mirrorA), fetch(mirrorB)]);
// any: first to FULFIL; rejects with AggregateError only if all reject`, 'mjs'],
      ['Sequential vs parallel', `// Sequential: each waits for the previous (slow, but ordered / gentle)
for (const id of ids) {
  await sendEmail(id);
}

// Parallel: start all, then wait (fast, but unbounded)
await Promise.all(ids.map((id) => sendEmail(id)));

// Trap: forEach ignores the promises your callback returns
ids.forEach(async (id) => { await sendEmail(id); }); // nothing waits for these!`, 'mjs'],
      ['Concurrency pool (limit N at a time)', `async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;               // safe: JS is single-threaded between awaits
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

const pages = await mapLimit(urls, 5, (u) => fetch(u).then((r) => r.text()));`, 'mjs'],
      ['Retry with exponential backoff + jitter', `import { setTimeout as sleep } from 'node:timers/promises';

async function retry(fn, { retries = 4, baseMs = 200, maxMs = 5000 } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      if (attempt >= retries || err.retryable === false) throw err;
      const backoff = Math.min(maxMs, baseMs * 2 ** attempt);
      await sleep(Math.random() * backoff);        // "full jitter"
    }
  }
}

const data = await retry(() => fetchJson('https://api.example.com/rates'));`, 'mjs'],
      ['Timeout any promise', `function withTimeout(promise, ms, label = 'operation') {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(\`\${label} timed out after \${ms} ms\`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
// Note: the original work keeps running. Prefer an AbortSignal when the API supports one:
const res = await fetch(url, { signal: AbortSignal.timeout(3000) });`, 'mjs'],
      ['Single-flight (dedupe in-flight calls)', `const inFlight = new Map();

function getProduct(id) {
  if (inFlight.has(id)) return inFlight.get(id);   // share the SAME promise
  const p = db.loadProduct(id).finally(() => inFlight.delete(id));
  inFlight.set(id, p);
  return p;
}
// 100 concurrent requests for product 42 -> 1 database query.`],
      ['Promise.withResolvers &amp; promisify', `// Build a promise you resolve from outside (Node 22+)
const { promise, resolve, reject } = Promise.withResolvers();
socket.once('ready', resolve);
socket.once('error', reject);
await promise;

// Turn a callback API into a promise API
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
const execFileP = promisify(execFile);
const { stdout } = await execFileP('git', ['rev-parse', 'HEAD']);`, 'mjs'],
      ['Error handling', `async function loadProfile(id) {
  try {
    return await readFile(\`profiles/\${id}.json\`, 'utf8'); // "return await" keeps it inside try
  } catch (err) {
    if (err.code === 'ENOENT') return null;                 // expected: no profile yet
    throw new Error('loading profile failed', { cause: err }); // keep the original
  }
}

// Fire-and-forget? Still attach a catch, or it becomes an unhandled rejection
sendAnalytics(event).catch((err) => log.warn({ err }, 'analytics failed'));`, 'mjs'],
    ] },
    { group: 'Timers', e: '⏱️', items: [
      ['Callback timers', `const t = setTimeout(() => console.log('reminder'), 5_000);
clearTimeout(t);                          // cancel

const iv = setInterval(() => pollQueue(), 1_000);
clearInterval(iv);

const im = setImmediate(() => console.log('after I/O'));
clearImmediate(im);`],
      ['unref, ref, refresh', `// unref: this timer alone will not keep the process alive
const heartbeat = setInterval(sendHeartbeat, 30_000);
heartbeat.unref();

// refresh: restart the countdown on the same timer (cheap idle-timeout)
const idle = setTimeout(closeConnection, 60_000);
socket.on('data', () => idle.refresh());

heartbeat.hasRef();   // false`],
      ['Promise timers', `import { setTimeout as sleep, setImmediate, setInterval } from 'node:timers/promises';

await sleep(1000);                         // pause 1 s
const v = await sleep(100, 'value');       // resolves with 'value'
await setImmediate();                      // yield to the event loop

for await (const _ of setInterval(5000)) { // tick every 5 s
  await reportMetrics();
}`, 'mjs'],
      ['Cancellable sleep', `import { setTimeout as sleep } from 'node:timers/promises';

const ac = new AbortController();
setTimeout(() => ac.abort(), 200);

try {
  await sleep(10_000, undefined, { signal: ac.signal });
} catch (err) {
  console.log(err.name);                   // 'AbortError'
}`, 'mjs'],
      ['AbortSignal helpers', `const s1 = AbortSignal.timeout(5000);              // aborts itself after 5 s
const s2 = AbortSignal.any([req.signal, s1]);        // aborts when EITHER aborts
const s3 = AbortSignal.abort();                      // already aborted

s2.addEventListener('abort', () => console.log('stop:', s2.reason));
s2.throwIfAborted();                                 // throws if already aborted`],
      ['Debounce &amp; throttle', `function debounce(fn, ms) {               // run after calls STOP for ms
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

function throttle(fn, ms) {               // run at most once per ms
  let last = 0;
  return (...args) => {
    const now = Date.now();
    if (now - last >= ms) { last = now; fn(...args); }
  };
}

const saveDraft = debounce((text) => db.saveDraft(text), 500);`],
    ] },
    { group: 'fs & path', e: '📁', items: [
      ['Read & write files', `import { readFile, writeFile, appendFile } from 'node:fs/promises';

const text = await readFile('notes.txt', 'utf8');          // string
const bytes = await readFile('logo.png');                   // Buffer
await writeFile('out.txt', 'hello\\n');                      // create / overwrite
await writeFile('out.txt', 'more\\n', { flag: 'a' });        // append via flag
await appendFile('app.log', \`\${new Date().toISOString()} started\\n\`);

const config = JSON.parse(await readFile('config.json', 'utf8'));
await writeFile('config.json', JSON.stringify(config, null, 2));`, 'mjs'],
      ['Folders', `import { mkdir, readdir, rm, rename, cp } from 'node:fs/promises';

await mkdir('data/uploads/2026', { recursive: true });     // like mkdir -p
const names = await readdir('data');                        // ['uploads', ...]
const entries = await readdir('data', { withFileTypes: true });
const files = entries.filter((d) => d.isFile()).map((d) => d.name);
const all = await readdir('src', { recursive: true });      // every nested path
await rename('a.txt', 'archive/a.txt');                      // move (same filesystem)
await cp('templates', 'build/templates', { recursive: true });
await rm('tmp', { recursive: true, force: true });          // like rm -rf`, 'mjs'],
      ['Exists? stat? (no race)', `import { stat, access, constants } from 'node:fs/promises';

try {
  const s = await stat('report.pdf');
  console.log(s.size, s.isFile(), s.mtime);
} catch (err) {
  if (err.code !== 'ENOENT') throw err;    // only "missing" is expected
  console.log('no report yet');
}

// Better than "check then open": just open/read and handle ENOENT.
await access('bin/tool', constants.X_OK);   // throws if not executable`, 'mjs'],
      ['Atomic write (no half-written files)', `import { writeFile, rename } from 'node:fs/promises';

async function writeJsonAtomic(file, data) {
  const tmp = \`\${file}.\${process.pid}.tmp\`;
  await writeFile(tmp, JSON.stringify(data));
  await rename(tmp, file);                 // rename is atomic on the same filesystem
}`, 'mjs'],
      ['Big files: stream, don’t slurp', `import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

const rl = createInterface({ input: createReadStream('access.log'), crlfDelay: Infinity });
let errors = 0;
for await (const line of rl) {
  if (line.includes(' 500 ')) errors++;
}
console.log({ errors });                   // constant memory, any file size`, 'mjs'],
      ['Watch & glob', `import { watch, glob } from 'node:fs/promises';

for await (const file of glob('src/**/*.test.js')) console.log(file); // Node 22+

const ac = new AbortController();
for await (const event of watch('config', { signal: ac.signal })) {
  console.log(event.eventType, event.filename);   // 'change' | 'rename'
}`, 'mjs'],
      ['path cheat', `import path from 'node:path';

path.join('uploads', '2026', '../avatar.png'); // 'uploads/avatar.png'
path.resolve('data', 'db.sqlite');             // absolute, from process.cwd()
path.basename('/srv/app/report.pdf');          // 'report.pdf'
path.basename('/srv/app/report.pdf', '.pdf');  // 'report'
path.extname('archive.tar.gz');                // '.gz'
path.dirname('/srv/app/report.pdf');           // '/srv/app'
path.parse('/srv/app/report.pdf');             // { root, dir, base, ext, name }
path.relative('/srv/app', '/srv/app/src/x.js');// 'src/x.js'
path.sep;                                      // '/' on POSIX, '\\\\' on Windows`, 'mjs'],
      ['Safe user paths (no ../ escapes)', `import path from 'node:path';

const ROOT = path.resolve('public');

function safeJoin(userPath) {
  const full = path.resolve(ROOT, '.' + path.sep + userPath);
  if (full !== ROOT && !full.startsWith(ROOT + path.sep)) throw new Error('path traversal');
  return full;
}

safeJoin('img/logo.png');      // ok
// safeJoin('../../etc/passwd'); // throws`, 'mjs'],
    ] },
    { group: 'Events', e: '📣', items: [
      ['EventEmitter basics', `import { EventEmitter } from 'node:events';

const orders = new EventEmitter();
orders.on('created', (order) => console.log('email receipt for', order.id));
orders.once('created', () => console.log('first order ever!'));   // runs once
orders.emit('created', { id: 101 });      // listeners run SYNCHRONOUSLY, in order
orders.emit('created', { id: 102 });

const onPaid = (o) => console.log('paid', o.id);
orders.on('paid', onPaid);
orders.off('paid', onPaid);               // remove (needs the same function)
orders.listenerCount('created');          // 1`, 'mjs'],
      ['Your own emitter class', `import { EventEmitter } from 'node:events';

class Job extends EventEmitter {
  async run() {
    this.emit('start');
    for (let pct = 25; pct <= 100; pct += 25) {
      await doChunk();
      this.emit('progress', pct);
    }
    this.emit('done');
  }
}

const job = new Job();
job.on('progress', (p) => console.log(\`\${p}%\`));
await job.run();`, 'mjs'],
      ['Always handle "error"', `const emitter = new EventEmitter();

// With no 'error' listener, emit('error') THROWS and can crash the process.
emitter.on('error', (err) => log.error({ err }, 'worker failed'));
emitter.emit('error', new Error('disk full'));

// async listeners: let rejections become 'error' events
const e2 = new EventEmitter({ captureRejections: true });`],
      ['Await events', `import { once, on } from 'node:events';

const [conn] = await once(server, 'connection');   // wait for ONE event (rejects on 'error')

const ac = new AbortController();
for await (const [msg] of on(bus, 'message', { signal: ac.signal })) {
  console.log(msg);                                 // async-iterate a stream of events
}`, 'mjs'],
      ['Leak warning', `// "MaxListenersExceededWarning: 11 listeners added" usually means
// you add a listener per request and never remove it. Fix the leak first.
emitter.setMaxListeners(20);            // raise only if many listeners are intended
import { setMaxListeners } from 'node:events';
setMaxListeners(50, abortSignal);       // also works for EventTarget / AbortSignal`],
      ['EventTarget (web-style)', `const target = new EventTarget();
target.addEventListener('ping', (e) => console.log('got', e.type), { once: true });
target.dispatchEvent(new Event('ping'));

const ac = new AbortController();
ac.signal.addEventListener('abort', () => console.log('aborted:', ac.signal.reason));
ac.abort(new Error('user cancelled'));`],
    ] },
    { group: 'Streams', e: '🌊', items: [
      ['pipeline: the safe way to connect streams', `import { pipeline } from 'node:stream/promises';
import { createReadStream, createWriteStream } from 'node:fs';
import { createGzip } from 'node:zlib';

await pipeline(
  createReadStream('access.log'),
  createGzip(),
  createWriteStream('access.log.gz'),
); // handles backpressure, errors and cleanup on every stream
// Avoid a.pipe(b).pipe(c): errors aren't forwarded and streams can leak.`, 'mjs'],
      ['A Transform stream', `import { Transform } from 'node:stream';

const redactEmails = new Transform({
  transform(chunk, encoding, callback) {
    const out = chunk.toString().replace(/[\\w.+-]+@[\\w-]+\\.[\\w.]+/g, '[email]');
    callback(null, out);              // push the transformed chunk
  },
});
// await pipeline(createReadStream('in.log'), redactEmails, createWriteStream('out.log'));
// (Note: a match split across two chunks is missed — split by lines for real use.)`, 'mjs'],
      ['Generators as pipeline steps', `import { pipeline } from 'node:stream/promises';
import { createReadStream, createWriteStream } from 'node:fs';

await pipeline(
  createReadStream('users.csv', 'utf8'),
  async function* (source) {             // any async generator can be a step
    for await (const chunk of source) yield chunk.toUpperCase();
  },
  createWriteStream('users-upper.csv'),
);`, 'mjs'],
      ['Readable from anything', `import { Readable } from 'node:stream';

const r1 = Readable.from(['a\\n', 'b\\n', 'c\\n']);      // from an array / iterable
async function* rows() { for (let i = 0; i < 3; i++) yield \`row \${i}\\n\`; }
const r2 = Readable.from(rows());                    // from an async generator

for await (const chunk of r2) process.stdout.write(chunk); // consume`, 'mjs'],
      ['Manual backpressure', `import { once } from 'node:events';

async function writeMany(ws, lines) {
  for (const line of lines) {
    if (!ws.write(line + '\\n')) {     // false = buffer is above highWaterMark
      await once(ws, 'drain');        // wait until it empties
    }
  }
  ws.end();
  await once(ws, 'finish');
}`, 'mjs'],
      ['Web streams ↔ Node streams', `import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createWriteStream } from 'node:fs';

const res = await fetch('https://nodejs.org/dist/index.json');
await pipeline(Readable.fromWeb(res.body), createWriteStream('index.json')); // download to disk

import { createReadStream } from 'node:fs';
const webStream = Readable.toWeb(createReadStream('big.csv'));   // Node -> web ReadableStream`, 'mjs'],
      ['Collect a stream into a value', `import { text, json, buffer } from 'node:stream/consumers';

const body = await json(req);            // parse a request body (no size limit — add one!)
const str = await text(process.stdin);   // read all of stdin
const buf = await buffer(createReadStream('photo.jpg'));`, 'mjs'],
    ] },
    { group: 'process & env', e: '⚙️', items: [
      ['Command-line arguments', `import { parseArgs } from 'node:util';

// node import.js data.csv --dry-run --limit 100
const { values, positionals } = parseArgs({
  options: {
    'dry-run': { type: 'boolean', default: false },
    limit: { type: 'string', short: 'l', default: '1000' },
  },
  allowPositionals: true,
});
console.log(positionals[0], values['dry-run'], Number(values.limit));
// raw: process.argv -> ['/path/to/node', '/path/to/import.js', 'data.csv', ...]`, 'mjs'],
      ['Environment variables', `// Values are ALWAYS strings (or undefined)
const PORT = Number(process.env.PORT ?? 3000);
const DEBUG = process.env.DEBUG === 'true';
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) throw new Error('DATABASE_URL is required');

// Load a .env file from code (or use: node --env-file=.env app.js)
process.loadEnvFile('.env');`],
      ['Exit codes', `process.exitCode = 1;   // preferred: exit with 1 once pending work finishes
process.exit(1);        // immediate: pending writes / callbacks may be lost

process.on('exit', (code) => {   // sync-only cleanup; no awaits here
  console.log('exiting with', code);
});`],
      ['Signals & crash handlers', `process.on('SIGINT', () => shutdown('SIGINT'));     // Ctrl+C
process.on('SIGTERM', () => shutdown('SIGTERM'));   // docker stop / Kubernetes

process.on('unhandledRejection', (reason) => {
  log.fatal({ reason }, 'unhandled rejection');
  process.exit(1);          // Node already crashes on these by default
});
process.on('uncaughtException', (err) => {
  log.fatal({ err }, 'uncaught exception');
  process.exit(1);          // state is unknown: log and exit, don't keep serving
});`],
      ['Runtime info', `process.version;            // 'v24.x.y'
process.versions;           // { node, v8, uv, openssl, ... }
process.platform;           // 'linux' | 'darwin' | 'win32'
process.arch;               // 'x64' | 'arm64'
process.pid; process.cwd(); process.uptime();
process.memoryUsage();      // { rss, heapTotal, heapUsed, external, arrayBuffers }
process.cpuUsage();         // { user, system } in microseconds
import os from 'node:os';
os.availableParallelism();  // how many threads to use for workers
os.totalmem(); os.freemem(); os.hostname();`, 'mjs'],
      ['Timing code', `const t0 = performance.now();            // ms, sub-millisecond precision
await runReport();
console.log(\`took \${(performance.now() - t0).toFixed(1)} ms\`);

const start = process.hrtime.bigint();    // nanoseconds as BigInt
doWork();
console.log(Number(process.hrtime.bigint() - start) / 1e6, 'ms');

console.time('query'); await db.query(sql); console.timeEnd('query');`, 'mjs'],
      ['stdin / stdout', `// echo '{"a":1}' | node pretty.mjs
import { json } from 'node:stream/consumers';
const data = await json(process.stdin);
process.stdout.write(JSON.stringify(data, null, 2) + '\\n');
process.stderr.write('done\\n');          // logs/progress go to stderr

if (process.stdout.isTTY) console.log('interactive terminal');`, 'mjs'],
    ] },
    { group: 'HTTP server & client', e: '🌐', items: [
      ['Minimal JSON API (node:http)', `import http from 'node:http';

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, \`http://\${req.headers.host}\`);
  if (req.method === 'GET' && url.pathname === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ ok: true }));
  }
  if (req.method === 'GET' && url.pathname === '/search') {
    const q = url.searchParams.get('q') ?? '';
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ q, results: [] }));
  }
  res.writeHead(404, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ error: 'not found' }));
});

server.listen(3000, () => console.log('listening on http://localhost:3000'));`, 'mjs'],
      ['Read a JSON body (with a size limit)', `async function readJson(req, limit = 1_000_000) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('body too large'), { status: 413 });
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}`],
      ['Server timeouts & limits', `server.requestTimeout = 30_000;     // whole request must arrive within 30 s
server.headersTimeout = 10_000;     // headers within 10 s (slowloris defence)
server.keepAliveTimeout = 65_000;   // keep idle sockets longer than your load balancer's
server.maxHeadersCount = 100;
server.listen(0, () => console.log('random free port:', server.address().port));`],
      ['fetch: GET JSON safely', `const res = await fetch('https://api.github.com/repos/nodejs/node', {
  headers: { accept: 'application/json' },
  signal: AbortSignal.timeout(5000),          // fetch has NO default timeout
});
if (!res.ok) throw new Error(\`GitHub \${res.status} \${res.statusText}\`); // 4xx/5xx don't throw
const repo = await res.json();
console.log(repo.stargazers_count);`, 'mjs'],
      ['fetch: POST JSON, form, headers', `const res = await fetch('https://api.example.com/orders', {
  method: 'POST',
  headers: { 'content-type': 'application/json', authorization: \`Bearer \${token}\` },
  body: JSON.stringify({ sku: 'BOOK-1', qty: 2 }),
});

const form = new FormData();
form.append('file', new Blob([pdfBytes], { type: 'application/pdf' }), 'invoice.pdf');
await fetch('https://api.example.com/upload', { method: 'POST', body: form });

console.log(res.headers.get('content-type'));`, 'mjs'],
      ['Stream a response', `import http from 'node:http';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';

http.createServer(async (req, res) => {
  res.writeHead(200, { 'content-type': 'text/csv' });
  try {
    await pipeline(createReadStream('export.csv'), res);  // backpressure-aware
  } catch (err) {
    res.destroy(err);                                     // client went away, or read failed
  }
}).listen(3000);`, 'mjs'],
      ['curl to poke your server', `curl -i localhost:3000/health
curl -s localhost:3000/search?q=node | jq
curl -X POST localhost:3000/orders -H 'content-type: application/json' -d '{"sku":"BOOK-1"}'
curl -w '%{time_total}s\\n' -o /dev/null -s localhost:3000/`, 'sh'],
    ] },
    { group: 'Testing (node:test)', e: '🧪', items: [
      ['A test file', `// price.test.js
import { test, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { priceWithTax } from './price.js';

test('adds 20% tax', () => {
  assert.equal(priceWithTax(100), 120);
});

describe('cart', () => {
  it('starts empty', () => {
    assert.deepEqual(new Cart().items, []);
  });
  it.todo('applies coupons');
});`, 'mjs'],
      ['Async tests, errors, hooks', `import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

let db;
before(async () => { db = await connectTestDb(); });
after(() => db.close());
beforeEach(() => db.truncate('orders'));

test('rejects unknown user', async () => {
  await assert.rejects(getUser(999), { code: 'NOT_FOUND' });
});

test('throws on bad input', () => {
  assert.throws(() => parsePrice('abc'), /invalid price/);
});`, 'mjs'],
      ['Mocks & fake timers', `import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

test('calls the mailer once', () => {
  const send = mock.fn(async () => ({ id: 'msg_1' }));
  notifyUser({ send }, 'a@b.c');
  assert.equal(send.mock.callCount(), 1);
  assert.deepEqual(send.mock.calls[0].arguments, ['a@b.c']);
});

test('debounce waits 500 ms', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const fn = t.mock.fn();
  const d = debounce(fn, 500);
  d(); d();
  t.mock.timers.tick(499); assert.equal(fn.mock.callCount(), 0);
  t.mock.timers.tick(1);   assert.equal(fn.mock.callCount(), 1);
});

// mock.method(object, 'name', impl) replaces a method; restored after the test with t.mock`, 'mjs'],
      ['Test an HTTP server', `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from './server.js';

test('GET /health', async (t) => {
  const server = createServer().listen(0);   // port 0 = any free port
  await once(server, 'listening');
  t.after(() => server.close());
  const { port } = server.address();
  const res = await fetch(\`http://localhost:\${port}/health\`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});`, 'mjs'],
      ['Running tests', `node --test                                   # finds **/*.test.js, *_test.js, test/**/*.js ...
node --test --watch                           # re-run on change
node --test --test-name-pattern="cart"        # only matching names
node --test --test-reporter=spec              # readable output (default in a TTY)
node --test --experimental-test-coverage      # coverage report
node --test --test-concurrency=1              # files one at a time
node --test test/orders.test.js               # a single file`, 'sh'],
      ['Skip, only, plan', `test('slow integration', { skip: !process.env.CI }, async () => { /* ... */ });
test('not on Windows', { skip: process.platform === 'win32' && 'posix only' }, () => {});
test('focus me', { only: true }, () => {});   // run with: node --test --test-only
test('flaky one', { timeout: 5000 }, async () => { /* ... */ });`],
    ] },
    { group: 'Debugging & profiling', e: '🔍', items: [
      ['Debugger', `node --inspect app.js          # open chrome://inspect, click "inspect"
node --inspect-brk app.js      # pause on the first line
node --inspect=0.0.0.0:9229 app.js   # only on a trusted network!
node --test --inspect-brk      # debug tests
node inspect app.js            # built-in terminal debugger
# in code:  debugger;          (a breakpoint when a debugger is attached)`, 'sh'],
      ['CPU & heap profiles', `node --cpu-prof app.js                 # writes CPU.*.cpuprofile on exit (open in DevTools)
node --heap-prof app.js                # sampling heap profile on exit
node --heapsnapshot-signal=SIGUSR2 app.js  # then: kill -USR2 <pid> -> .heapsnapshot
node --heapsnapshot-near-heap-limit=2 app.js  # snapshot before an OOM crash
node --prof app.js && node --prof-process isolate-*.log > profile.txt`, 'sh'],
      ['Warnings, traces, diagnostics', `node --trace-warnings app.js          # stack trace for every warning
node --trace-deprecation app.js
node --trace-uncaught app.js          # where an uncaught throw came from
node --stack-trace-limit=50 app.js    # longer stack traces
NODE_DEBUG=http,net node app.js       # core module debug logs
node --report-on-fatalerror app.js    # JSON diagnostic report on crash`, 'sh'],
      ['Memory flags', `node --max-old-space-size=2048 app.js    # V8 heap limit in MB
NODE_OPTIONS="--max-old-space-size=2048" npm start
node --expose-gc -e "gc(); console.log(process.memoryUsage().heapUsed)"`, 'sh'],
      ['Measure event loop lag', `import { monitorEventLoopDelay } from 'node:perf_hooks';

const h = monitorEventLoopDelay({ resolution: 20 });
h.enable();
setInterval(() => {
  console.log({
    p50ms: h.percentile(50) / 1e6,         // values are in nanoseconds
    p99ms: h.percentile(99) / 1e6,
    maxms: h.max / 1e6,
  });
  h.reset();
}, 10_000).unref();`, 'mjs'],
      ['Console tricks', `console.table([{ sku: 'A', qty: 2 }, { sku: 'B', qty: 5 }]);
console.dir(deepObject, { depth: null });    // print every level
console.error(new Error('boom'));             // stack to stderr
console.count('retry');                       // retry: 1, retry: 2 ...
console.trace('who called me?');

import { inspect, debuglog } from 'node:util';
const log = debuglog('orders');               // prints only if NODE_DEBUG=orders
log('loaded %d orders', 42);
inspect(obj, { depth: 4, colors: true });`, 'mjs'],
      ['Where does a slow request spend time?', `import { performance, PerformanceObserver } from 'node:perf_hooks';

new PerformanceObserver((list) => {
  for (const e of list.getEntries()) console.log(e.name, e.duration.toFixed(1), 'ms');
}).observe({ entryTypes: ['measure'] });

performance.mark('db-start');
await db.query('SELECT 1');
performance.measure('db query', 'db-start');`, 'mjs'],
    ] },
    { group: 'Production', e: '🚀', items: [
      ['Graceful shutdown', `import http from 'node:http';

const server = http.createServer(app);
server.listen(process.env.PORT ?? 3000);

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(\`\${signal} received, draining...\`);
  const force = setTimeout(() => process.exit(1), 10_000).unref(); // hard deadline
  server.close();                    // stop accepting; wait for in-flight requests
  server.closeIdleConnections();     // drop idle keep-alive sockets now
  try {
    await new Promise((resolve) => server.on('close', resolve));
    await db.end();                  // then close pools, flush logs, etc.
    clearTimeout(force);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));`, 'mjs'],
      ['Dockerfile (multi-stage, non-root)', `# syntax=docker/dockerfile:1
FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
USER node
EXPOSE 3000
# Run node directly (not "npm start") so SIGTERM reaches your process
CMD ["node", "src/server.js"]`, 'dockerfile'],
      ['.dockerignore', `node_modules
npm-debug.log
.git
.env
coverage
test
Dockerfile
.dockerignore`, 'text'],
      ['Health & readiness endpoints', `let ready = false;
await db.connect();
ready = true;

app.get('/healthz', (req, res) => res.send('ok'));                 // liveness: process is up
app.get('/readyz', async (req, res) => {                           // readiness: can serve traffic
  if (!ready || shuttingDown) return res.status(503).send('not ready');
  try { await db.query('SELECT 1'); res.send('ready'); }
  catch { res.status(503).send('db down'); }
});`, 'mjs'],
      ['Production checklist (env & flags)', `NODE_ENV=production               # libraries (Express etc.) switch to faster paths
node --enable-source-maps dist/server.js   # readable stack traces for compiled code
node --max-old-space-size=1536 server.js   # ~75% of the container memory limit
UV_THREADPOOL_SIZE=8 node server.js        # more threads for fs/dns.lookup/crypto/zlib
npm ci --omit=dev && npm audit --omit=dev`, 'sh'],
      ['Use all CPU cores (cluster)', `import cluster from 'node:cluster';
import { availableParallelism } from 'node:os';

if (cluster.isPrimary) {
  for (let i = 0; i < availableParallelism(); i++) cluster.fork();
  cluster.on('exit', (worker, code) => {
    console.log(\`worker \${worker.process.pid} died (\${code}), restarting\`);
    cluster.fork();
  });
} else {
  (await import('./server.js')).start();   // every worker shares port 3000
}
// In containers, often simpler: 1 process per container, scale replicas instead.`, 'mjs'],
    ] },
  ];
})(window.SD);
