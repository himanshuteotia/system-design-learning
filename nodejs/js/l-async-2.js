// Node.js lessons — 🔁 Async & the event loop (async), part 2: async/await, in-flight promises,
// concurrency control, cancellation, async errors, timers.
(function (SD) {
  'use strict';
  SD.ndAdd([

    {
      id: 'async-await',
      stage: 'async',
      level: 2,
      e: '⏳',
      title: 'async/await, deeply',
      one: 'An <code>async</code> function <b>always returns a promise</b>, and <code>await</code> pauses <b>only that function</b> — handing the thread back to the event loop — until the awaited promise settles, then resumes it in a microtask.',
      why: '<p>Almost all modern Node code is written with async/await. It reads like synchronous code, which is exactly why its bugs are sneaky: an accidental <b>waterfall</b> that triples an endpoint’s latency, a <code>forEach</code> that “finishes” before any work is done, a <code>try/catch</code> that silently misses an error because of a missing <code>await</code>, or a <code>return</code> that skips the <code>catch</code> block. Every one of these comes from not knowing precisely what <code>await</code> does. Once you know, they are easy to spot in code review.</p>',
      analogy: { e: '🍽️', t: 'A good waiter takes your order to the kitchen (starts the async work) and does not stand at the kitchen door waiting — they serve other tables. When the bell rings (the promise settles) they come back to <i>your</i> table and carry on exactly where they left off. An accidental waterfall is a waiter who orders your starter, waits for it, and only then orders your main course and drinks.' },
      sections: [
        {
          h: 'An async function always returns a promise',
          p: '<p>Put <code>async</code> in front of a function and three things change:</p><ul><li>Calling it <b>always</b> gives you a promise — even if you <code>return 42</code>.</li><li>A <code>return value</code> <b>fulfils</b> that promise with <code>value</code>. Returning another promise makes it <b>adopt</b> that promise’s result.</li><li>A <code>throw</code> (or any error) <b>rejects</b> that promise. It never throws out of the call itself.</li></ul><p>Note the order below: the <code>.then</code>/<code>.catch</code> callbacks run <b>after</b> <code>end of script</code>, because promise callbacks are always queued as microtasks, even when the promise is already settled.</p>',
          code: `// An async function ALWAYS returns a promise.
async function getUser(id) {
  return { id, name: 'Ada' };          // becomes the fulfilled value
}
async function getInvoice(id) {
  throw new Error(\`invoice \${id} not found\`); // becomes the rejection reason
}

const p = getUser(1);
console.log(p instanceof Promise, p);

p.then((user) => console.log('resolved with', user));
getInvoice(99).catch((err) => console.log('rejected with', err.message));
console.log('end of script');`,
          out: `true Promise { { id: 1, name: 'Ada' } }
end of script
resolved with { id: 1, name: 'Ada' }
rejected with invoice 99 not found`,
          tip: 'Because a thrown error becomes a rejection, an <code>async</code> function never throws synchronously at the call site. Callers must handle the returned promise with <code>await</code> + <code>try/catch</code> or <code>.catch()</code>.',
        },
        {
          h: 'await = “pause this function, resume in a microtask”',
          p: '<p>An async function runs <b>synchronously</b> until its first <code>await</code>. At that point:</p><ol><li>The function is <b>suspended</b>: its local variables and position are saved.</li><li>Control returns to the <b>caller</b>, which receives the (still pending) promise and keeps running.</li><li>When the awaited promise settles, the rest of the function is queued as a <b>microtask</b> and continues after the current synchronous code finishes.</li></ol><p><code>await</code> does <b>not</b> block the thread or the process. Other requests, timers and I/O callbacks keep running while this one function is parked. That is the whole point.</p>',
          code: `async function handleRequest() {
  console.log('2. handler starts — runs synchronously');
  const user = await loadUser();          // pause here, give the thread back
  console.log('5. resumed (as a microtask) with', user);
}
async function loadUser() {
  console.log('3. loadUser runs synchronously too');
  return 'ada';
}

console.log('1. before the call');
handleRequest();
console.log('4. after the call — handleRequest is paused');`,
          out: `1. before the call
2. handler starts — runs synchronously
3. loadUser runs synchronously too
4. after the call — handleRequest is paused
5. resumed (as a microtask) with ada`,
          tip: 'Think of each <code>await</code> as a place where <b>other code may run</b> before the next line. Any shared state you read before an <code>await</code> may have changed after it.',
        },
        {
          h: 'What await does with non-promises',
          p: '<p><code>await x</code> behaves like <code>await Promise.resolve(x)</code>:</p><ul><li>A <b>plain value</b> (<code>42</code>, <code>null</code>, an object) is returned as-is — but only after one microtask turn, so the function still pauses briefly.</li><li>A <b>thenable</b> (any object with a <code>then(resolve, reject)</code> method) is <b>adopted</b> like a real promise. This is why you can <code>await</code> query builders such as Knex or Mongoose queries.</li><li>A <b>rejected</b> promise makes <code>await</code> <b>throw</b> the rejection reason at that line.</li></ul>',
          code: `// await works on anything. Non-promises are wrapped with Promise.resolve().
const thenable = {               // any object with a then() method
  then(resolve) { resolve('from a thenable'); },
};

async function main() {
  console.log(await 42);          // plain value: still waits one microtask
  console.log(await thenable);    // thenables are adopted like promises
  console.log(await null);
}

main();
console.log('sync code finishes first');`,
          out: `sync code finishes first
42
from a thenable
null`,
          tip: 'A classic typo: <code>await sendEmail</code> (no parentheses) awaits the <i>function object</i>, which is not a thenable — so it returns immediately and never sends anything. No error, no warning.',
        },
        {
          h: 'Sequential vs parallel: the accidental waterfall',
          p: '<p>Each <code>await</code> waits for one thing before the <b>next line even starts</b>. If three calls don’t depend on each other, awaiting them one by one adds their times together. Start them all first, then wait once with <code>Promise.all</code>.</p><p>Remember that <code>Promise.all</code> does not “run” anything in parallel: the work started the moment you <b>called</b> <code>getUser()</code> and friends. <code>Promise.all</code> just waits for all of them (and rejects as soon as one rejects).</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

// Fake I/O: each call takes ~300 ms (think: three independent HTTP/DB calls).
const getUser   = (id) => sleep(300, { id, name: 'Ada' });
const getOrders = (id) => sleep(300, [{ id: 'o1' }, { id: 'o2' }]);
const getPrefs  = (id) => sleep(300, { theme: 'dark' });

const ms = (t0) => Math.round((performance.now() - t0) / 100) * 100;

async function waterfall(id) {          // ❌ each await blocks the next START
  const user   = await getUser(id);
  const orders = await getOrders(id);
  const prefs  = await getPrefs(id);
  return { user, orders, prefs };
}

async function parallel(id) {           // ✅ start all three, then wait once
  const [user, orders, prefs] = await Promise.all([
    getUser(id), getOrders(id), getPrefs(id),
  ]);
  return { user, orders, prefs };
}

async function main() {
  let t0 = performance.now();
  await waterfall(1);
  console.log(\`waterfall: ~\${ms(t0)} ms\`);

  t0 = performance.now();
  await parallel(1);
  console.log(\`parallel:  ~\${ms(t0)} ms\`);
}
main();`,
          out: `waterfall: ~900 ms
parallel:  ~300 ms`,
          tip: 'Only parallelise <b>independent</b> work. If <code>getOrders</code> needs <code>user.id</code>, it must wait for <code>getUser</code>. A good middle ground: start the independent calls first, await the dependent chain, then await the rest. Use <code>Promise.allSettled</code> when you want every result even if some fail.',
        },
        {
          h: 'try / catch / finally with await',
          p: '<p>Inside an async function, <code>await</code> turns a rejection into an ordinary <code>throw</code> at that line, so normal <code>try/catch</code> works. <code>finally</code> runs whether the block returned, threw, or was caught — the right place to release a database client, unlock a resource, or clear a timer.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

async function chargeCard(amount) {
  await sleep(50);
  if (amount > 100) throw new Error('card declined');
  return { ok: true, amount };
}

async function checkout(amount) {
  console.log(\`checkout \${amount}: lock cart\`);
  try {
    const receipt = await chargeCard(amount);   // rejection -> throw here
    console.log('  charged', receipt.amount);
    return 'paid';
  } catch (err) {
    console.log('  caught:', err.message);
    return 'failed';
  } finally {
    console.log('  unlock cart (always runs)');  // runs on success AND failure
  }
}

async function main() {
  console.log('result:', await checkout(40));
  console.log('result:', await checkout(500));
}
main();`,
          out: `checkout 40: lock cart
  charged 40
  unlock cart (always runs)
result: paid
checkout 500: lock cart
  caught: card declined
  unlock cart (always runs)
result: failed`,
          tip: 'The classic database pattern: <code>const client = await pool.connect(); try { … } finally { client.release(); }</code>. Forgetting the <code>finally</code> leaks a pool connection on every error, and after ten errors the pool is empty and every request hangs.',
        },
        {
          h: '<code>return await</code> inside try (why it matters)',
          p: '<p><code>return somePromise</code> inside <code>try</code> hands the promise back and <b>leaves the try block immediately</b>. When that promise rejects later, the <code>catch</code> is no longer active, so the rejection goes straight to the caller. <code>return await somePromise</code> waits <i>inside</i> the try, so the <code>catch</code> and <code>finally</code> see the outcome.</p><ul><li><b>Inside try/catch/finally</b>: always use <code>return await</code>.</li><li><b>Elsewhere</b>: both forms give the same result, but <code>return await</code> keeps the function in async stack traces, which helps debugging. The cost is negligible.</li></ul><p>Notice the output order: <code>withAwait</code> settles first. Returning a promise from an async function costs a couple of extra microtask ticks while the outer promise adopts it.</p>',
          code: `async function fetchPrice() {
  throw new Error('pricing service timeout');
}

async function withoutAwait() {
  try {
    return fetchPrice();          // returns the promise; try block is ALREADY over
  } catch {
    return 'cached price';        // never reached
  }
}

async function withAwait() {
  try {
    return await fetchPrice();    // waits inside the try, so catch sees it
  } catch {
    return 'cached price';
  }
}

withoutAwait().then(console.log, (e) => console.log('withoutAwait rejected:', e.message));
withAwait().then((v) => console.log('withAwait resolved:', v));`,
          out: `withAwait resolved: cached price
withoutAwait rejected: pricing service timeout`,
          tip: 'typescript-eslint’s <code>return-await</code> rule (default option <code>in-try-catch</code>) enforces exactly this.',
        },
        {
          h: 'Loops: for…of, Promise.all, and the forEach trap',
          p: '<p><code>Array.prototype.forEach</code> calls your callback and <b>ignores what it returns</b>. With an async callback, it gets a promise back, throws it away, and finishes immediately. Your code then carries on as if the work were done. Any rejection inside becomes an unhandled rejection.</p><ul><li><b><code>for…of</code> + <code>await</code></b>: one at a time, in order. Use it when order matters or when you must not overload a backend.</li><li><b><code>Promise.all(items.map(async …))</code></b>: all at once. Fast, but unbounded — see “Controlling concurrency” for big arrays.</li><li><b><code>for await…of</code></b>: for <b>async iterables</b> (streams, paginated APIs, <code>readline</code>), not for arrays of promises.</li></ul>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');
const saveOrder = async (id) => { await sleep(100); console.log('  saved', id); };

async function main() {
  console.log('forEach:');
  [1, 2, 3].forEach(async (id) => {     // ❌ forEach ignores the returned promises
    await saveOrder(id);
  });
  console.log('  "all saved!"  <- a lie, nothing is saved yet');
  await sleep(150);                       // (only so the demo output stays tidy)

  console.log('for...of (one at a time):');
  for (const id of [4, 5, 6]) {
    await saveOrder(id);                  // ✅ really waits each time
  }
  console.log('  all saved');

  console.log('Promise.all + map (all at once):');
  await Promise.all([7, 8, 9].map((id) => saveOrder(id)));
  console.log('  all saved');
}
main();`,
          out: `forEach:
  "all saved!"  <- a lie, nothing is saved yet
  saved 1
  saved 2
  saved 3
for...of (one at a time):
  saved 4
  saved 5
  saved 6
  all saved
Promise.all + map (all at once):
  saved 7
  saved 8
  saved 9
  all saved`,
          tip: '<code>filter</code>, <code>some</code>, <code>every</code> and <code>find</code> with an async callback are also broken: a promise is always <b>truthy</b>, so <code>users.filter(async (u) => await isActive(u))</code> keeps everyone.',
        },
        {
          h: 'Async iteration: for await…of and async generators',
          p: '<p>An <b>async generator</b> (<code>async function*</code>) can <code>await</code> and <code>yield</code>. Consumers read it with <code>for await…of</code>, which awaits each value before running the loop body. This is the neatest way to wrap a paginated API, a cursor, or a stream: the consumer pulls items <b>on demand</b>, so you never fetch pages you don’t need.</p><p>When the loop exits early (<code>break</code>, <code>return</code>, or an error), JavaScript calls the generator’s <code>return()</code>, which runs any <code>finally</code> block inside it — perfect for closing a cursor or connection.</p><p>Many Node APIs are already async iterables: readable streams, <code>readline</code> interfaces, <code>events.on(emitter, name)</code>, and <code>setInterval</code> from <code>node:timers/promises</code>.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

// An async generator: pages through a (fake) paginated REST API.
async function* fetchAllCustomers() {
  let page = 1;
  while (true) {
    await sleep(50);                                   // pretend HTTP call
    const items = page <= 3 ? [\`c\${page}a\`, \`c\${page}b\`] : [];
    console.log(\`  (fetched page \${page}: \${items.length} items)\`);
    if (items.length === 0) return;                    // ends the iteration
    yield* items;                                      // hand items out one by one
    page++;
  }
}

async function main() {
  for await (const customer of fetchAllCustomers()) {
    console.log('processing', customer);
    if (customer === 'c2b') break;                     // stop early: generator is closed
  }
  console.log('done');
}
main();`,
          out: `  (fetched page 1: 2 items)
processing c1a
processing c1b
  (fetched page 2: 2 items)
processing c2a
processing c2b
done`,
          tip: 'Read a large file line by line without loading it into memory: <code>for await (const line of readline.createInterface({ input: fs.createReadStream(path) })) { … }</code>.',
        },
        {
          h: 'Top-level await in ES modules',
          p: '<p>In an <b>ES module</b> you can use <code>await</code> outside any function. A module that does so finishes evaluating only when its awaits finish, and every module that imports it waits too. That makes it great for one-time startup work: loading config, connecting to a database, or reading a file. Here <code>config.json</code> sits next to the script.</p><ul><li>It works in <code>.mjs</code> files, in <code>.js</code> files under <code>"type": "module"</code>, and in typeless <code>.js</code> files that current Node detects as ES modules.</li><li>It does <b>not</b> work in CommonJS. There, wrap startup in <code>async function main() { … }</code> and call <code>main().catch(…)</code>.</li><li><code>require()</code> of an ES module graph that contains top-level await throws <code>ERR_REQUIRE_ASYNC_MODULE</code>, because <code>require</code> is synchronous. Use <code>import()</code> instead.</li></ul>',
          code: `// app.mjs — ES module: await is allowed at the top level.
import { readFile } from 'node:fs/promises';

const config = JSON.parse(await readFile(new URL('./config.json', import.meta.url), 'utf8'));
console.log('config loaded:', config.port);

// Any module that imports this one waits until the await above finishes.
export default config;`,
          lang: 'mjs',
          out: `config loaded: 8080`,
          tip: 'If a top-level await never settles, Node can’t finish loading the module: it prints “Detected unsettled top-level await” and exits with code <b>13</b>. See the in-flight promises lesson.',
        },
      ],
      gotchas: [
        '<code>[1, 2, 3].forEach(async (id) => { await save(id); })</code> does <b>not</b> wait. Use <code>for…of</code> or <code>await Promise.all(ids.map(save))</code>.',
        'A missing <code>await</code> gives you a Promise object, which is always truthy: <code>if (isAdmin(user))</code> is true for everyone when <code>isAdmin</code> is async.',
        '<code>return promise</code> inside <code>try</code> skips the <code>catch</code> and runs <code>finally</code> too early. Write <code>return await promise</code> there.',
        '<code>for await (const x of [p1, p2, p3])</code> over already-started promises: if <code>p3</code> rejects while you are still awaiting <code>p1</code>, nothing is listening to <code>p3</code> yet — Node reports an unhandled rejection and crashes. Use <code>Promise.all</code> for arrays of promises.',
        'Constructors can’t be <code>async</code>. Use a static factory: <code>static async create() { const db = new Db(); await db.connect(); return db; }</code>.',
        '<code>await</code> in a normal (non-async) function is a <code>SyntaxError</code>, except at the top level of an ES module.',
        'Code after an <code>await</code> may see changed shared state: another request may have run in between. Read-then-write across an <code>await</code> is a race condition.',
      ],
      tryit: [
        {
          task: 'This handler takes ~900 ms. <code>getOrders</code> needs the user’s id, but <code>getRecommendations</code> needs nothing. Make it as fast as possible without changing the helpers.<br><code>const user = await getUser(id); const orders = await getOrders(user.id); const recs = await getRecommendations();</code>',
          hint: 'Start the independent call first, keep the dependent chain sequential, and await the independent one last.',
          sol: `async function handler(id) {
  const recsPromise = getRecommendations();     // starts now, in parallel
  const user = await getUser(id);                // dependent chain stays sequential
  const orders = await getOrders(user.id);
  const recs = await recsPromise;                // already done (or nearly)
  return { user, orders, recs };                 // ~600 ms instead of ~900 ms
}`,
        },
        {
          task: 'Rewrite <code>emails.forEach(async (e) => await sendEmail(e)); console.log(\'sent\');</code> twice: once so emails are sent one at a time, once so they are sent all at once — and in both cases “sent” prints only after every email has gone.',
          sol: `// one at a time, in order
for (const e of emails) {
  await sendEmail(e);
}
console.log('sent');

// all at once
await Promise.all(emails.map((e) => sendEmail(e)));
console.log('sent');`,
        },
        {
          task: 'Write <code>withClient(pool, fn)</code>: it gets a client with <code>await pool.connect()</code>, calls <code>fn(client)</code>, returns its result, and <b>always</b> calls <code>client.release()</code> — even if <code>fn</code> throws.',
          hint: '<code>try { return await … } finally { … }</code>',
          sol: `async function withClient(pool, fn) {
  const client = await pool.connect();
  try {
    return await fn(client);     // await, so finally runs AFTER fn settles
  } finally {
    client.release();
  }
}

// usage
const rows = await withClient(pool, (c) => c.query('SELECT now()'));`,
        },
        {
          task: 'Write an async generator <code>allPages(url)</code> that fetches <code>url</code>, yields each item of <code>body.items</code>, then follows <code>body.next</code> until it is <code>null</code>.',
          sol: `async function* allPages(url) {
  while (url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const body = await res.json();
    yield* body.items;
    url = body.next;               // null ends the loop
  }
}

for await (const item of allPages('https://api.example.com/items')) {
  console.log(item.id);
}`,
        },
      ],
      quiz: [
        { q: 'What does calling <code>async function f() { return 1; }</code> as <code>f()</code> give you?', opts: ['The number 1', 'A promise fulfilled with 1', 'undefined until the next tick', 'A generator object'], a: 1, why: 'An async function always returns a promise. The returned value becomes the fulfilment value.' },
        { q: 'In what order do these log?<br><code>async function f() { console.log(\'B\'); await null; console.log(\'D\'); }<br>console.log(\'A\'); f(); console.log(\'C\');</code>', opts: ['A B C D', 'A C B D', 'A B D C', 'B A C D'], a: 0, why: 'The body runs synchronously up to the first <code>await</code> (B). Then the caller continues (C). The rest of <code>f</code> resumes in a microtask after the current script (D).' },
        { q: 'Inside <code>try { return fetchPrice(); } catch { return \'fallback\'; }</code>, <code>fetchPrice()</code> returns a promise that rejects. What does the async function produce?', opts: ['\'fallback\'', 'A promise that rejects with fetchPrice’s error', 'undefined', 'It throws synchronously'], a: 1, why: 'Without <code>await</code>, the try block ends as soon as the promise is returned, so the catch never sees the later rejection. Use <code>return await</code>.' },
        { q: 'Three independent calls each take ~200 ms and are awaited one after another. Roughly how long does it take?', opts: ['~200 ms', '~400 ms', '~600 ms', 'It depends on the CPU count'], a: 2, why: 'Each <code>await</code> waits before the next call even starts, so the times add up. <code>Promise.all</code> would take ~200 ms.' },
        { q: 'What does <code>await 42</code> do?', opts: ['Throws a TypeError: 42 is not a promise', 'Returns 42 immediately without pausing', 'Returns 42 after pausing for one microtask turn', 'Waits 42 ms'], a: 2, why: '<code>await x</code> works like <code>await Promise.resolve(x)</code>: non-promises are wrapped, and the function still yields for a microtask.' },
        { q: 'A CommonJS file does <code>require(\'./setup.mjs\')</code>, and <code>setup.mjs</code> uses top-level await. What happens?', opts: ['It works; require waits for the await', 'It throws ERR_REQUIRE_ASYNC_MODULE', 'The await is silently skipped', 'Node switches the whole app to ESM'], a: 1, why: '<code>require</code> is synchronous and can’t wait for an async module graph, so Node throws <code>ERR_REQUIRE_ASYNC_MODULE</code>. Use <code>await import(…)</code> instead.' },
      ],
      keywords: ['async function', 'await', 'microtask', 'thenable', 'accidental waterfall', 'Promise.all', 'return await', 'for await…of', 'async generator', 'top-level await', 'ERR_REQUIRE_ASYNC_MODULE'],
      docs: [
        ['MDN — async function', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function'],
        ['MDN — await', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await'],
        ['MDN — for await…of', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for-await...of'],
        ['Node.js — ECMAScript modules', 'https://nodejs.org/api/esm.html'],
        ['V8 blog — Faster async functions and promises', 'https://v8.dev/blog/fast-async'],
      ],
      related: ['promises', 'promise-combinators', 'microtasks', 'inflight-promises', 'async-errors'],
    },

    {
      id: 'inflight-promises',
      stage: 'async',
      level: 2,
      e: '🛫',
      title: 'In-flight promises: work that’s already happening',
      one: 'A promise is a receipt for work that has <b>already started</b>. While it is pending, that work is “in flight”: you can share it, de-duplicate it, track it or walk away from it — but you can’t un-start it, and it won’t keep Node alive on its own.',
      why: '<p>A surprising number of production incidents come from fuzzy thinking about in-flight promises. A hot cache key expires and 2,000 concurrent requests all hit the database at once (a <b>cache stampede</b>). One page load triggers the same upstream call 40 times. A “timeout” returns a 504 while the slow query keeps running and holding a connection. A promise started early rejects while you are awaiting something else, and the process crashes with an unhandled rejection. A deploy kills the process mid-request because nothing tracked what was still running. A script exits silently — or with exit code 13 — while you are “awaiting” something. This lesson gives you one clear mental model that explains all of them.</p>',
      analogy: { e: '✈️', t: 'Creating a promise is a plane taking off: from that moment it is in flight, and it will land (fulfil) or divert (reject) whether or not anyone is waiting at arrivals. Many people can wait for the same flight — you don’t charter a new plane for every relative (that’s de-duplication). Leaving the arrivals hall doesn’t bring the plane down (that’s abandonment). And the airport closes when there are no more planes on the radar, no matter what the departure board says (that’s how Node decides to exit).' },
      sections: [
        {
          h: 'What “in flight” means',
          p: '<p>A promise is in one of three states, and it changes state <b>at most once</b>:</p><table class="cmp-table"><tr><th>State</th><th>Meaning</th><th>What <code>await</code> does</th></tr><tr><td><b>pending</b></td><td>The work has been started and has not finished. This is “in flight”.</td><td>Suspends the function until it settles.</td></tr><tr><td><b>fulfilled</b></td><td>Finished with a value.</td><td>Resumes (in a microtask) with the value.</td></tr><tr><td><b>rejected</b></td><td>Finished with an error.</td><td>Resumes by throwing the error.</td></tr></table><p>The important part: a promise is <b>not the work</b>. It is a placeholder for the work’s result. The work itself is a socket write, a timer, a database query, a thread-pool job — something already handed to libuv, the OS or a server. The promise just records the outcome when it arrives, and lets any number of callers read it.</p><ul><li>An in-flight promise prints as <code>Promise { &lt;pending&gt; }</code>.</li><li>A settled promise is a cheap, immutable value. Awaiting it again (or from 100 places) gives the same result, without redoing the work.</li><li>There is no way to ask a promise “how far along are you?” or “please stop”. Progress and cancellation need separate tools (events, <code>AbortSignal</code>).</li></ul>',
        },
        {
          h: 'Promises are eager: start now, await later',
          p: '<p>The work begins the moment you <b>call</b> the function that returns the promise. The executor you pass to <code>new Promise(executor)</code> runs synchronously, right away. <code>await</code> doesn’t start anything — it only waits for a result that is already on its way.</p><p>That means you can <b>start now and await later</b>: kick off a slow call, do other useful work while it is in flight, and collect the result when you actually need it. Here the query and the “other work” overlap, so the total is ~200 ms, not 350. This early-start trick is one of the cheapest latency wins in a request handler.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');
const ms = (t0) => Math.round((performance.now() - t0) / 50) * 50;

function fetchUser(id) {
  console.log(\`→ query for user \${id} STARTED\`);
  return sleep(200).then(() => {
    console.log(\`← query for user \${id} finished\`);
    return { id, name: 'Ada' };
  });
}

async function handler() {
  const t0 = performance.now();
  const userPromise = fetchUser(7);           // the work starts RIGHT HERE
  console.log('created:', userPromise);       // nobody has awaited it yet
  await sleep(150);                           // do other work meanwhile
  console.log('150 ms of other work done; query still in flight');
  const user = await userPromise;             // await only WAITS for the result
  console.log(\`got \${user.name} after ~\${ms(t0)} ms (not 350)\`);
  console.log('settled:', userPromise);
}
handler();`,
          out: `→ query for user 7 STARTED
created: Promise { <pending> }
150 ms of other work done; query still in flight
← query for user 7 finished
got Ada after ~200 ms (not 350)
settled: Promise { { id: 7, name: 'Ada' } }`,
          tip: 'The catch with early starts: between starting <code>userPromise</code> and awaiting it, nobody is listening for its rejection. If the “other work” throws, the function exits and a later rejection of <code>userPromise</code> is <b>unhandled</b> (see below). When you need both results anyway, <code>await Promise.all([…])</code> expresses the same overlap safely. And if you want something <b>lazy</b> — work that starts only when asked — pass a function around instead of a promise: <code>() => fetchUser(7)</code>. Concurrency limiters and retry helpers take functions for exactly this reason.',
        },
        {
          h: 'De-duplication (single-flight): cache the promise, not the value',
          p: '<p>Suppose 100 requests for user 42 arrive at the same moment. A normal cache stores the <b>value</b> after the query finishes — but all 100 requests check the cache <i>before</i> the first query has finished, so all 100 miss and run the query.</p><p>Fix: store the <b>in-flight promise</b> in a map as soon as the first caller starts the work. Every later caller gets the same promise and simply awaits it. One database call, 100 happy callers. Delete the entry when it settles (<code>.finally</code>) so the next burst gets fresh data.</p><p>This is called <b>single-flight</b> or <b>request coalescing</b>. Libraries such as DataLoader do it per request, along with batching.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

let dbCalls = 0;
async function queryUserFromDb(id) {     // the expensive thing (~100 ms)
  dbCalls++;
  await sleep(100);
  return { id, name: 'Ada' };
}

// ❌ Caching the VALUE: the cache is empty until the first call finishes,
//    so 100 callers arriving at the same moment all miss.
const valueCache = new Map();
async function getUserValueCache(id) {
  if (valueCache.has(id)) return valueCache.get(id);
  const user = await queryUserFromDb(id);
  valueCache.set(id, user);
  return user;
}

// ✅ Caching the PROMISE (single-flight): the first caller creates the
//    in-flight promise, everyone else gets that same promise.
const inflight = new Map();
function getUser(id) {
  let p = inflight.get(id);
  if (!p) {
    p = queryUserFromDb(id).finally(() => inflight.delete(id)); // forget once settled
    inflight.set(id, p);
  }
  return p;
}

async function main() {
  const burst = (fn) => Promise.all(Array.from({ length: 100 }, () => fn(42)));

  dbCalls = 0;
  await burst(getUserValueCache);
  console.log('value cache  -> DB calls:', dbCalls);

  dbCalls = 0;
  const users = await burst(getUser);
  console.log('promise cache -> DB calls:', dbCalls);
  console.log('all 100 got the same object:', users.every((u) => u === users[0]));
  console.log('in-flight map is empty again:', inflight.size === 0);
}
main();`,
          out: `value cache  -> DB calls: 100
promise cache -> DB calls: 1
all 100 got the same object: true
in-flight map is empty again: true`,
          tip: 'Everybody shares the <b>same result object</b>. If one caller mutates it (<code>user.name = …</code>), the others see the change. Treat shared results as read-only, or clone them.',
        },
        {
          h: 'Evict on rejection, memoize with a TTL',
          p: '<p>Keeping successful results for a while (memoization with a <b>TTL</b>, time to live) builds on the same idea. Three rules make it safe:</p><ol><li><b>Never keep a rejected promise.</b> If you do, every caller gets the same old error until the TTL expires — one blip in an upstream becomes minutes of errors.</li><li><b>Start the TTL when the promise settles</b>, not when it starts. Otherwise a slow call might already be “expired” when it lands.</li><li><b>Only delete your own entry.</b> By the time a rejection arrives, a newer call may have replaced it. Check <code>cache.get(key) === entry</code> first.</li></ol>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

// Memoize an async function: share in-flight calls, keep successes for ttlMs,
// and NEVER keep a rejected promise (or every caller gets the old error forever).
function memoizeAsync(fn, { ttlMs }) {
  const cache = new Map(); // key -> { promise, expires }
  return function (key) {
    const hit = cache.get(key);
    if (hit && hit.expires > Date.now()) return hit.promise;

    const promise = fn(key);
    const entry = { promise, expires: Infinity };    // in flight: never "expired"
    cache.set(key, entry);
    promise.then(
      () => { entry.expires = Date.now() + ttlMs; },  // fresh for ttlMs from now
      () => { if (cache.get(key) === entry) cache.delete(key); }, // evict failures
    );
    return promise;
  };
}

let attempt = 0;
async function fetchExchangeRate(currency) {
  attempt++;
  console.log(\`  HTTP call #\${attempt} for \${currency}\`);
  await sleep(50);
  if (attempt === 1) throw new Error('503 from rates API');  // first call fails
  return 3.67;
}

const getRate = memoizeAsync(fetchExchangeRate, { ttlMs: 200 });

async function main() {
  try { await getRate('AED'); } catch (e) { console.log('call 1 failed:', e.message); }
  console.log('call 2:', await getRate('AED'));   // failure was evicted -> new HTTP call
  console.log('call 3:', await getRate('AED'));   // served from cache, no HTTP
  await sleep(250);                               // let the TTL expire
  console.log('call 4:', await getRate('AED'));   // expired -> refreshed
}
main();`,
          out: `  HTTP call #1 for AED
call 1 failed: 503 from rates API
  HTTP call #2 for AED
call 2: 3.67
call 3: 3.67
  HTTP call #3 for AED
call 4: 3.67`,
          tip: 'Real caches also need a <b>size limit</b> (an LRU, for example <code>lru-cache</code> on npm), or a cache keyed by user input becomes a memory leak.',
        },
        {
          h: 'The thundering herd (cache stampede)',
          p: '<p>A <b>cache stampede</b> happens when a popular cache entry expires and many requests miss at the same instant. They all run the same expensive query. The database slows down, requests take longer, more requests pile up, more of them miss — a feedback loop that can take a healthy system down in seconds.</p><p>Defences, from cheapest to strongest:</p><ul><li><b>Single-flight</b> (previous sections): one refresh per key per process.</li><li><b>Stale-while-revalidate</b>: when an entry goes stale, keep serving the old value while <b>one</b> background refresh runs. Callers never wait, the database sees one query.</li><li><b>TTL jitter</b>: expire keys after, say, 300 ± 30 s, so thousands of keys don’t expire at the same second.</li><li><b>Across processes</b>: single-flight is per process. With 20 replicas you can still get 20 queries. Use a short distributed lock (for example Redis <code>SET key value NX PX 5000</code>), or a background job that refreshes hot keys before they expire.</li></ul>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

let dbCalls = 0;
async function loadFeatureFlags() {          // hot key read by every request
  dbCalls++;
  await sleep(100);
  return { newCheckout: dbCalls > 1 };
}

// Stale-while-revalidate + single-flight: when the entry goes stale,
// ONE refresh runs in the background and everybody else gets the old value.
function staleWhileRevalidate(fn, ttlMs) {
  let value, fetchedAt = 0, refreshing = null;
  return function get() {
    const fresh = Date.now() - fetchedAt < ttlMs;
    if (value !== undefined && fresh) return Promise.resolve(value);
    if (!refreshing) {
      refreshing = fn()
        .then((v) => { value = v; fetchedAt = Date.now(); return v; })
        .finally(() => { refreshing = null; });
    }
    if (value === undefined) return refreshing;  // very first load: must wait
    refreshing.catch(() => {});                   // background refresh; keep old value on error
    return Promise.resolve(value);                // serve stale instantly
  };
}

const getFlags = staleWhileRevalidate(loadFeatureFlags, 200);
const burst = () => Promise.all(Array.from({ length: 1000 }, getFlags));

async function main() {
  let r = await burst();
  console.log('cold start  :', r[0], 'DB calls so far:', dbCalls);
  await sleep(250);                               // entry is now stale
  r = await burst();
  console.log('stale burst :', r[0], 'DB calls so far:', dbCalls);
  await sleep(150);                               // background refresh landed
  r = await burst();
  console.log('after reload:', r[0], 'DB calls so far:', dbCalls);
}
main();`,
          out: `cold start  : { newCheckout: false } DB calls so far: 1
stale burst : { newCheckout: false } DB calls so far: 2
after reload: { newCheckout: true } DB calls so far: 2`,
          tip: 'Note the <code>refreshing.catch(() => {})</code>: the background refresh has no caller awaiting it, so without a handler a failed refresh would be an unhandled rejection.',
        },
        {
          h: 'When the caller stops caring, the work keeps going',
          p: '<p>What happens to an in-flight operation when nobody is waiting for it any more — the client disconnected, a <code>Promise.race</code> timeout won, or the handler returned early? <b>Nothing.</b> The query, HTTP call or file write carries on to completion. Its result (or error) is simply delivered to no one.</p><p>That has real costs: a database connection stays busy, CPU and memory are used, and side effects (emails sent, rows updated) still happen <b>after</b> you told the user it failed. Under load, abandoned work piles up and makes the next timeout even more likely.</p><p>The only way to actually stop work is to <b>cancel it cooperatively</b>: pass an <code>AbortSignal</code> to code that knows how to stop (see the cancellation lesson).</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

async function generateReport() {
  console.log('report: started');
  await sleep(300);
  console.log('report: still working… (nobody is listening any more)');
  await sleep(300);
  console.log('report: finished — result thrown away');
  return 'report.pdf';
}

async function handler() {
  const timeout = sleep(200).then(() => { throw new Error('timed out'); });
  try {
    await Promise.race([generateReport(), timeout]);
  } catch (err) {
    console.log('handler gave up:', err.message, '-> responded 504');
  }
}
handler();`,
          out: `report: started
handler gave up: timed out -> responded 504
report: still working… (nobody is listening any more)
report: finished — result thrown away`,
          tip: 'Be careful combining single-flight with cancellation: if the shared work receives the <b>first</b> caller’s signal, one impatient caller cancels it for everyone else who is waiting.',
        },
        {
          h: 'Unhandled rejections from abandoned in-flight promises',
          p: '<p>When you start several promises and then await them <b>one at a time</b>, the ones you haven’t reached yet have no handler. If one of them rejects while you are still waiting on an earlier one, Node sees a rejection with no handler and — by default since Node 15 — <b>crashes the process</b>. The <code>try/catch</code> that would have caught it later is too late.</p><p>Here the avatar call fails at 10 ms while we are still awaiting the profile (100 ms). (The demo installs an <code>unhandledRejection</code> listener only so it can print the event instead of crashing.)</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');
process.on('unhandledRejection', (err) => {      // just to make the demo print nicely
  console.log('💥 unhandledRejection:', err.message);
});

const fetchProfile = async () => { await sleep(100); throw new Error('profile 500'); };
const fetchAvatar  = async () => { await sleep(10);  throw new Error('avatar 404'); };

async function loadPage() {
  const profileP = fetchProfile();   // both in flight
  const avatarP  = fetchAvatar();
  try {
    const profile = await profileP;  // we are stuck HERE when avatarP rejects at 10 ms…
    const avatar  = await avatarP;   // …and nobody has attached a handler to it yet
    return { profile, avatar };
  } catch (err) {
    console.log('caught:', err.message);
  }
}
loadPage();`,
          out: `💥 unhandledRejection: avatar 404
caught: profile 500`,
          tip: 'The fix is to hand <b>all</b> in-flight promises to a combinator at once: <code>const [profile, avatar] = await Promise.all([profileP, avatarP]);</code>. <code>Promise.all</code> attaches a handler to every input immediately, so no rejection is ever unhandled.',
        },
        {
          h: 'Tracking in-flight work for graceful shutdown',
          p: '<p>When a container platform stops your app it sends <code>SIGTERM</code>, waits for a grace period (30 s by default in Kubernetes), then sends <code>SIGKILL</code>. If you exit immediately on <code>SIGTERM</code>, every in-flight job is lost halfway.</p><p>A simple, robust pattern: keep a <code>Set</code> of in-flight promises. On <code>SIGTERM</code>, stop accepting new work, wait for the set to drain with <code>Promise.allSettled</code>, cap the wait with a deadline, then exit. For an HTTP server, <code>server.close()</code> does the “stop accepting” part for connections; background jobs and queue consumers need their own tracking like this.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

const inFlight = new Set();
let shuttingDown = false;

// Wrap every unit of work so we know what is still in flight.
function track(promise) {
  inFlight.add(promise);
  promise.finally(() => inFlight.delete(promise)).catch(() => {});
  return promise;
}

async function handleJob(id, ms) {
  console.log(\`job \${id}: started\`);
  await sleep(ms);
  console.log(\`job \${id}: done\`);
}

function acceptJob(id, ms) {
  if (shuttingDown) return console.log(\`job \${id}: rejected (shutting down)\`);
  track(handleJob(id, ms));
}

process.once('SIGTERM', async () => {
  shuttingDown = true;                       // 1. stop taking new work
  console.log(\`SIGTERM: waiting for \${inFlight.size} in-flight jobs\`);
  const deadline = sleep(5_000).then(() => 'timeout');
  const result = await Promise.race([      // 2. drain, but not forever
    Promise.allSettled(inFlight).then(() => 'drained'),
    deadline,
  ]);
  console.log('shutdown:', result);
  process.exit(0);                           // 3. exit (also ends the deadline timer)
});

acceptJob(1, 300);
acceptJob(2, 600);
setTimeout(() => process.kill(process.pid, 'SIGTERM'), 100); // simulate \`kill <pid>\`
setTimeout(() => acceptJob(3, 100), 200);                    // arrives during shutdown`,
          out: `job 1: started
job 2: started
SIGTERM: waiting for 2 in-flight jobs
job 3: rejected (shutting down)
job 1: done
job 2: done
shutdown: drained`,
          tip: 'Use <code>allSettled</code>, not <code>all</code>: one failing job must not stop you from waiting for the others.',
        },
        {
          h: 'Pending promises don’t keep Node alive',
          p: '<p>Node keeps running while the event loop has <b>active handles or requests</b>: a ref’d timer, a listening server, an open socket, a child process, a file operation in progress. A promise is just a JavaScript object. If nothing that could ever resolve it is still alive, Node has nothing left to wait for and exits — even though your promise is “pending”.</p><ul><li><b>CommonJS</b>: a file containing only <code>new Promise(() => {}).then(…)</code> prints its last line and exits with code <b>0</b>. The <code>.then</code> callback silently never runs.</li><li><b>ES modules</b>: if a <b>top-level await</b> is still pending when the loop runs dry, Node can’t finish evaluating the module. It prints a warning and exits with code <b>13</b> (“unsettled top-level await”).</li><li>Add a real handle — for example <code>await new Promise((r) => setTimeout(r, 500))</code> — and the process waits for it and exits 0 normally.</li></ul>',
          code: `// alive2.mjs (ES module)
console.log('waiting for a promise that never settles…');
await new Promise(() => {});
console.log('never printed');

// run it:  node alive2.mjs; echo "exit code: $?"`,
          lang: 'mjs',
          out: `waiting for a promise that never settles…
Warning: Detected unsettled top-level await at file:///app/alive2.mjs:3
await new Promise(() => {});
^

exit code: 13`,
          tip: 'A sudden exit 13 in production usually means a startup <code>await</code> was waiting for an event that never comes — for example a <code>new Promise</code> whose <code>resolve</code> is only called from a listener that was never registered, or a library that forgot to call back. Unref’d timers (<code>timer.unref()</code>) do not keep the loop alive either.',
        },
      ],
      widget: 'inflight',
      gotchas: [
        'Caching a <b>rejected</b> promise turns one transient failure into errors for every caller until the entry expires. Always evict on rejection.',
        'Caching the <b>value</b> instead of the promise does nothing for concurrent callers: they all miss before the first call finishes.',
        'Single-flight is <b>per process</b>. With N replicas, a hot key can still trigger N simultaneous refreshes.',
        'A <code>Promise.race</code> timeout makes the <b>caller</b> stop waiting; the in-flight work runs to completion anyway, side effects included.',
        'The <code>new Promise(executor)</code> executor runs <b>synchronously, immediately</b> — the work is not deferred until someone awaits.',
        'Starting promises early and awaiting them one by one can crash the process: a later promise that rejects first has no handler yet.',
        'A pending promise doesn’t keep the process alive. In ESM, an unsettled top-level await ends the process with exit code 13 and a warning; in CommonJS it just exits 0.',
      ],
      tryit: [
        {
          task: 'Write a generic <code>singleFlight(fn)</code> that returns a function <code>(key) =&gt; Promise</code>. Concurrent calls with the same key must share one call to <code>fn(key)</code>; once it settles, the next call starts a fresh one.',
          sol: `function singleFlight(fn) {
  const inflight = new Map();
  return (key) => {
    if (inflight.has(key)) return inflight.get(key);
    const p = Promise.resolve()
      .then(() => fn(key))                 // also turns a sync throw into a rejection
      .finally(() => inflight.delete(key));
    inflight.set(key, p);
    return p;
  };
}

const getProduct = singleFlight((id) => db.query('SELECT * FROM products WHERE id = $1', [id]));`,
        },
        {
          task: 'Prove that abandoned work keeps running: race a 1-second <code>sleep</code> that logs “finished” against a 100 ms timeout. Then change it so the slow work actually stops, using <code>AbortSignal.timeout(100)</code>.',
          hint: '<code>setTimeout</code> from <code>node:timers/promises</code> accepts <code>{ signal }</code> as its third argument.',
          sol: `import { setTimeout as sleep } from 'node:timers/promises';

const slow = () => sleep(1000).then(() => console.log('finished anyway'));
const timeout = sleep(100).then(() => { throw new Error('timeout'); });
await Promise.race([slow(), timeout]).catch((e) => console.log(e.message));
// prints "timeout" now; "finished anyway" still prints ~900 ms later

await sleep(1000, null, { signal: AbortSignal.timeout(100) })
  .then(() => console.log('never printed'))
  .catch((e) => console.log('stopped:', e.name));   // stopped: AbortError`,
          lang: 'mjs',
        },
        {
          task: 'Create <code>exit13.mjs</code> that awaits a promise resolved only by an <code>\'ready\'</code> event that is never emitted. Run it and check the exit code. Then make it work by emitting the event from a timer.',
          sol: `// exit13.mjs
import { EventEmitter, once } from 'node:events';
const bus = new EventEmitter();

// setTimeout(() => bus.emit('ready'), 100);   // uncomment: a timer handle keeps Node alive
await once(bus, 'ready');
console.log('ready!');

// $ node exit13.mjs; echo $?
// Warning: Detected unsettled top-level await ...
// 13`,
          lang: 'mjs',
        },
        {
          task: 'Add graceful shutdown to a queue worker: each message handler returns a promise. On <code>SIGTERM</code>, stop pulling new messages, wait up to 10 s for in-flight handlers, then exit with code 0 (or 1 if the deadline hit).',
          sol: `const inFlight = new Set();
let stopping = false;

async function pollLoop() {
  while (!stopping) {
    const msg = await queue.receive();          // your queue client
    if (!msg) continue;
    const p = handle(msg).catch((err) => console.error('job failed', err));
    inFlight.add(p);
    p.finally(() => inFlight.delete(p));
  }
}

process.once('SIGTERM', async () => {
  stopping = true;
  const drained = Promise.allSettled(inFlight).then(() => 0);
  const deadline = new Promise((r) => setTimeout(r, 10_000, 1).unref());
  process.exit(await Promise.race([drained, deadline]));
});

pollLoop();`,
        },
      ],
      quiz: [
        { q: 'In <code>const p = db.query(sql); await sleep(1000); const rows = await p;</code>, when does the query start?', opts: ['When <code>await p</code> runs', 'When <code>db.query(sql)</code> is called', 'After the sleep finishes', 'On the next event loop turn after <code>await p</code>'], a: 1, why: 'Promises are eager: the work starts when the function is called. <code>await</code> only waits for the result, so here the query overlaps the sleep.' },
        { q: '100 concurrent requests call a function that caches the <b>value</b> after the DB query returns. The cache starts empty. How many DB queries run?', opts: ['1', '2', '100', '0'], a: 2, why: 'All 100 check the cache before the first query finishes, so all miss. Caching the in-flight <b>promise</b> instead gives exactly 1 query.' },
        { q: 'Why does a single-flight map delete its entry in <code>.finally()</code>?', opts: ['To free the database connection', 'So later calls fetch fresh data and a failure isn’t reused forever', 'Because promises can only be awaited once', 'To prevent an unhandled rejection'], a: 1, why: 'Once settled, keeping the promise would cache the result indefinitely — including errors. Deleting it means the next burst starts a fresh call.' },
        { q: 'A <code>Promise.race([slowQuery(), timeout(200)])</code> rejects after 200 ms. What happens to the slow query?', opts: ['It is cancelled automatically', 'It is paused until someone awaits it', 'It keeps running to completion; its result is ignored', 'Node throws an error because it’s orphaned'], a: 2, why: 'Promises can’t be cancelled. The race only decides what the caller receives. The query keeps running unless you cancel it with an AbortSignal it understands.' },
        { q: 'An ES module ends with <code>await new Promise(() =&gt; {})</code> and nothing else is running. What happens?', opts: ['The process hangs forever', 'It exits with code 0 silently', 'It prints “Detected unsettled top-level await” and exits with code 13', 'It throws ERR_UNHANDLED_REJECTION'], a: 2, why: 'With no handles left, the loop runs dry while a top-level await is pending, so Node can’t finish evaluating the module and exits with code 13.' },
        { q: 'Your app runs 20 replicas, each with in-process single-flight. A hot key expires everywhere at once. How many DB refreshes can you get?', opts: ['1', 'Up to 20', 'Up to 2,000', '0, because single-flight prevents it'], a: 1, why: 'Single-flight de-duplicates per process. Each replica runs its own refresh. To get down to one you need a distributed lock or a background refresher.' },
        { q: 'You start <code>a = slowFail()</code> (rejects at 100 ms) and <code>b = fastFail()</code> (rejects at 10 ms), then <code>try { await a; await b; } catch {}</code>. What happens by default?', opts: ['The catch handles both', 'The catch handles <code>a</code>; <code>b</code> causes an unhandled rejection crash', 'Nothing — rejections are ignored', 'The catch handles <code>b</code> first'], a: 1, why: '<code>b</code> rejects while the function is still awaiting <code>a</code>, so it has no handler. Node 15+ treats that as fatal. <code>await Promise.all([a, b])</code> avoids it.' },
      ],
      keywords: ['pending', 'settled', 'eager evaluation', 'in-flight', 'single-flight', 'request coalescing', 'memoization', 'TTL', 'cache stampede', 'stale-while-revalidate', 'graceful shutdown', 'exit code 13'],
      docs: [
        ['MDN — Promise', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise'],
        ['Node.js — process exit codes', 'https://nodejs.org/api/process.html#exit-codes'],
        ['Node.js — signal events', 'https://nodejs.org/api/process.html#signal-events'],
        ['Node.js — The event loop, timers and process.nextTick()', 'https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick'],
        ['DataLoader (GitHub)', 'https://github.com/graphql/dataloader'],
      ],
      related: ['promises', 'async-await', 'cancellation', 'concurrency-control', 'graceful-shutdown'],
    },

    {
      id: 'concurrency-control',
      stage: 'async',
      level: 2,
      e: '🚦',
      title: 'Controlling concurrency: pools, limits and retries',
      one: '<code>Promise.all(items.map(fn))</code> starts <b>everything at once</b>. For real workloads, cap how many operations are in flight with a <b>pool</b> or <b>limiter</b>, pace requests with a <b>rate limiter</b>, and retry transient failures with <b>exponential backoff and jitter</b>.',
      why: '<p>Node makes starting 10,000 operations effortless: each one costs microseconds on the single JavaScript thread. The cost lands on the <b>other side</b> — the database, the partner API, the file system. Unbounded concurrency is how a “quick backfill script” empties the connection pool for the whole app, triggers <code>EMFILE: too many open files</code>, gets an API key throttled with <code>429 Too Many Requests</code>, or looks like a DDoS to a vendor. Bounded concurrency is usually <b>just as fast</b> and far kinder to everything around you.</p>',
      analogy: { e: '🛒', t: 'A supermarket with 3 checkouts and 10,000 shoppers. Letting everyone rush the tills at once is chaos (unbounded). Letting in 3 shoppers and waiting until all 3 have paid before letting in the next 3 wastes tills while the slowest shopper fumbles for change (batching). Having each free till call “next, please!” keeps all 3 busy (a pool). A rule that only 5 shoppers may <i>enter</i> per minute is a different thing again (rate limiting).' },
      sections: [
        {
          h: 'Unbounded Promise.all: why it melts things',
          p: '<p><code>skus.map(callInventoryApi)</code> calls the function 10,000 times <b>immediately</b>; <code>Promise.all</code> just waits for the results. All 10,000 requests are in flight at the same moment:</p><ul><li><b>Databases</b>: a pool (node-postgres defaults to <code>max: 10</code>) queues 9,990 queries in memory; they hit connection timeouts. Without a pool you blow through the server’s <code>max_connections</code>.</li><li><b>Files</b>: each open file uses a descriptor. Past the OS limit (<code>ulimit -n</code>) you get <code>EMFILE</code>.</li><li><b>HTTP APIs</b>: you get <code>429</code>s, connection resets, or banned. Each request also gets slower because they all share the same bandwidth and server.</li><li><b>Memory</b>: 10,000 pending requests, buffers and responses held at once.</li></ul>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

let active = 0, peak = 0;
async function callInventoryApi(sku) {        // pretend HTTP call, ~50 ms
  active++; peak = Math.max(peak, active);
  await sleep(50);
  active--;
  return { sku, stock: 3 };
}

async function main() {
  const skus = Array.from({ length: 10_000 }, (_, i) => \`SKU-\${i}\`);
  await Promise.all(skus.map(callInventoryApi));   // ❌ all 10,000 start NOW
  console.log('peak concurrent requests:', peak);
}
main();`,
          out: `peak concurrent requests: 10000`,
          tip: 'A good default limit is <b>small</b>: no more than your DB pool size for queries, 5–20 for a third-party API, a few dozen for files. Measure, then tune.',
        },
        {
          h: 'A promise pool in a dozen lines',
          p: '<p>The simplest correct limiter is a <b>worker pool</b>: start <code>limit</code> async “workers”, and have each one repeatedly take the next item from a shared cursor until none are left. At most <code>limit</code> items are ever in flight, and a worker picks up new work the moment it finishes.</p><ul><li><code>const i = next++</code> is safe: JavaScript runs one piece of code at a time, and the claim happens synchronously between awaits.</li><li>Results are stored by index, so they come back <b>in input order</b> even though they finish in any order.</li><li>Error behaviour matches <code>Promise.all</code>: the first rejection rejects the pool. But the other workers are not stopped: they finish their current item and keep pulling new ones until the list is exhausted. To stop early, check a flag or an <code>AbortSignal</code> inside the <code>while</code> loop.</li></ul>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

// Run fn over items with at most \`limit\` in flight. Results keep input order.
async function mapPool(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;                                   // shared cursor
  async function worker() {
    while (next < items.length) {
      const i = next++;                           // claim an index (sync, so no race)
      results[i] = await fn(items[i], i);
    }
  }
  const workers = Array.from({ length: Math.min(limit, items.length) }, worker);
  await Promise.all(workers);                     // first rejection rejects the pool
  return results;
}

let active = 0, peak = 0;
async function resizeImage(name) {
  active++; peak = Math.max(peak, active);
  await sleep(100);
  active--;
  return \`\${name} → thumb\`;
}

async function main() {
  const files = Array.from({ length: 10 }, (_, i) => \`img\${i}.jpg\`);
  const thumbs = await mapPool(files, 3, resizeImage);
  console.log(thumbs.slice(0, 3), '…');
  console.log('peak in flight:', peak);
}
main();`,
          out: `[ 'img0.jpg → thumb', 'img1.jpg → thumb', 'img2.jpg → thumb' ] …
peak in flight: 3`,
          tip: 'Want every result even if some fail? Make <code>fn</code> return <code>{ ok: true, value }</code> or <code>{ ok: false, error }</code> instead of throwing, like <code>Promise.allSettled</code>.',
        },
        {
          h: 'A p-limit–style limiter',
          p: '<p>A pool processes a <b>list</b>. When calls come from many places — every incoming HTTP request, say — you want a <b>limiter</b> instead: a function you wrap around each call, shared across the app, that queues calls above the limit.</p><p>Note that <code>limit()</code> takes a <b>function</b>, not a promise. A promise means the work has already started; passing <code>() =&gt; sendEmail(u)</code> lets the limiter decide <i>when</i> to start it.</p>',
          code: `// A tiny p-limit: wrap any async call so at most \`max\` run at once.
function createLimiter(max) {
  let active = 0;
  const queue = [];                    // waiting tasks: { fn, resolve, reject }

  function runNext() {
    if (active >= max || queue.length === 0) return;
    active++;
    const { fn, resolve, reject } = queue.shift();
    Promise.resolve()
      .then(fn)                        // also catches sync throws inside fn
      .then(resolve, reject)
      .finally(() => { active--; runNext(); });
  }

  return function limit(fn) {
    return new Promise((resolve, reject) => {
      queue.push({ fn, resolve, reject });
      runNext();
    });
  };
}

// Usage: share ONE limiter for everything that talks to the same backend.
const { setTimeout: sleep } = require('node:timers/promises');
const limit = createLimiter(2);
let active = 0;
const sendEmail = async (to) => {
  active++; console.log(\`send \${to} (in flight: \${active})\`);
  await sleep(100); active--;
  return \`\${to}: sent\`;
};

const users = ['ana', 'ben', 'cy', 'dee', 'eve'];
Promise.all(users.map((u) => limit(() => sendEmail(u))))
  .then((r) => console.log(r));`,
          out: `send ana (in flight: 1)
send ben (in flight: 2)
send cy (in flight: 2)
send dee (in flight: 2)
send eve (in flight: 2)
[ 'ana: sent', 'ben: sent', 'cy: sent', 'dee: sent', 'eve: sent' ]`,
          tip: 'In real code reach for <code>p-limit</code> (a limiter) or <code>p-map</code> (a pool with a <code>concurrency</code> option) from npm; both are ESM-only in recent versions. Node streams also have a built-in: <code>Readable.from(items).map(fn, { concurrency: 5 })</code>, still marked experimental in the docs.',
        },
        {
          h: 'Timing: sequential vs all vs batches vs pool',
          p: '<p>Nine API calls, mostly fast (100 ms) with three slow ones (500 ms). The four strategies side by side:</p><ul><li><b>Sequential</b>: the sum of all durations. Safe, slow.</li><li><b>Unbounded</b>: as fast as the slowest call — but 9 in flight (or 10,000 in real life).</li><li><b>Batches of 3</b>: each batch waits for its slowest member, so fast tasks finish and their slots sit idle.</li><li><b>Pool of 3</b>: the same peak concurrency as batches, but a third faster here, because a free slot immediately takes the next task.</li></ul>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

// 9 API calls; most take 100 ms, a few slow ones take 500 ms.
const durations = [500, 100, 100, 100, 500, 100, 100, 100, 500];
let active = 0, peak = 0;
const task = async (ms) => {
  active++; peak = Math.max(peak, active);
  await sleep(ms);
  active--;
};

async function mapPool(items, limit, fn) {          // from the previous section
  let next = 0;
  const worker = async () => { while (next < items.length) await fn(items[next++]); };
  await Promise.all(Array.from({ length: limit }, worker));
}

const strategies = {
  'sequential (for…of)': async () => { for (const d of durations) await task(d); },
  'Promise.all (unbounded)': () => Promise.all(durations.map(task)),
  'batches of 3': async () => {
    for (let i = 0; i < durations.length; i += 3) {
      await Promise.all(durations.slice(i, i + 3).map(task)); // waits for the slowest
    }
  },
  'pool of 3': () => mapPool(durations, 3, task),
};

async function main() {
  for (const [name, run] of Object.entries(strategies)) {
    peak = 0;
    const t0 = performance.now();
    await run();
    const ms = Math.round((performance.now() - t0) / 100) * 100;
    console.log(\`\${name.padEnd(24)} ~\${String(ms).padStart(4)} ms   peak in flight: \${peak}\`);
  }
}
main();`,
          out: `sequential (for…of)      ~2100 ms   peak in flight: 1
Promise.all (unbounded)  ~ 500 ms   peak in flight: 9
batches of 3             ~1500 ms   peak in flight: 3
pool of 3                ~1000 ms   peak in flight: 3`,
        },
        {
          h: 'Batching vs pools (and when batching is right)',
          p: '<p>“Chunk the array into groups of N and <code>Promise.all</code> each chunk” is a very common way to limit concurrency, and it works — but as the timing shows, one slow item stalls its whole chunk. <b>Prefer a pool</b> for “do this to each item”.</p><p>Batching is the right tool when the <b>backend</b> accepts many items in <b>one request</b>: a multi-row <code>INSERT</code>, <code>WHERE id = ANY($1)</code>, a bulk API endpoint, or a queue’s send-batch call. Then you send fewer, bigger requests — that’s a different (and often bigger) win.</p>',
          code: `const chunk = (arr, size) =>
  Array.from({ length: Math.ceil(arr.length / size) }, (_, i) => arr.slice(i * size, i * size + size));

// 50,000 emails -> 100 INSERT statements of 500 rows each, one after another.
for (const rows of chunk(emails, 500)) {
  await db.query(
    'INSERT INTO subscribers (email) SELECT unnest($1::text[]) ON CONFLICT DO NOTHING',
    [rows],
  );
}`,
          tip: 'You can combine them: chunk into batches of 500, then run the batches through a pool of 2–4.',
        },
        {
          h: 'When order matters: plain for…of',
          p: '<p>Sometimes “one at a time” is the requirement, not a performance mistake:</p><ul><li><b>Dependent steps</b>: each step needs the previous result (cursor-based pagination, a migration chain).</li><li><b>Ordering guarantees</b>: events that must be applied in order, appending to a file or log.</li><li><b>Same-row writes</b>: concurrent updates to one record race each other or deadlock.</li><li><b>Fragile backends</b>: a legacy API that falls over with two requests at once.</li></ul><p>A pool keeps the <b>results</b> in input order, but the <b>execution</b> and completion order is not guaranteed. If the side effects must happen in order, use <code>for…of</code>.</p>',
          code: `// Run database migrations strictly in order; stop at the first failure.
for (const file of migrationFiles.sort()) {
  console.log('applying', file);
  await db.query(await readFile(path.join(dir, file), 'utf8'));
  await db.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
}`,
        },
        {
          h: 'Rate limiting is not concurrency limiting',
          p: '<p>Two different limits, often confused:</p><table class="cmp-table"><tr><th></th><th>Concurrency limit</th><th>Rate limit</th></tr><tr><td>Caps</td><td>how many are <b>in flight at once</b></td><td>how many <b>start per time window</b></td></tr><tr><td>Protects</td><td>connections, memory, CPU</td><td>API quotas (“100 requests per minute”)</td></tr><tr><td>Tool</td><td>pool / limiter</td><td>token bucket, fixed spacing, sliding window</td></tr></table><p>Fast requests under a concurrency limit of 5 can still be 500 requests per second; a rate limit of 5/s can still pile up many slow requests at once. Against a third-party API you often need <b>both</b>. Below is the simplest rate limiter: it spaces start times evenly.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

// Rate limiter: at most \`perSecond\` STARTS per second, by spacing start times.
function createRateLimiter(perSecond) {
  const gap = 1000 / perSecond;
  let nextSlot = 0;
  return async function waitForSlot() {
    const now = performance.now();
    const slot = Math.max(now, nextSlot);   // reserve the next free slot
    nextSlot = slot + gap;
    await sleep(slot - now);
  };
}

const waitForSlot = createRateLimiter(5);   // e.g. a partner API allows 5 req/s
const t0 = performance.now();

async function callPartnerApi(id) {
  await waitForSlot();
  const t = Math.round((performance.now() - t0) / 100) * 100;
  console.log(\`request \${id} started at ~\${t} ms\`);
}

Promise.all([1, 2, 3, 4, 5, 6].map(callPartnerApi));`,
          out: `request 1 started at ~0 ms
request 2 started at ~200 ms
request 3 started at ~400 ms
request 4 started at ~600 ms
request 5 started at ~800 ms
request 6 started at ~1000 ms`,
          tip: 'When an API answers <code>429</code>, read the <code>Retry-After</code> header and wait that long. A rate limit shared by several processes must live somewhere shared (for example Redis), or each process gets the full quota.',
        },
        {
          h: 'Retries with exponential backoff and jitter',
          p: '<p>Networks fail transiently: a deploy restarts a server, a load balancer drops a connection, a service sheds load with 503. Retrying is right — if you do it carefully:</p><ul><li><b>Only retry what can succeed later</b>: <code>429</code>, <code>5xx</code>, <code>ECONNRESET</code>, <code>ETIMEDOUT</code>. Never retry a <code>400</code> or <code>404</code>: the answer won’t change.</li><li><b>Only retry idempotent operations</b> (GET, PUT, DELETE) — or send an idempotency key. Retrying “charge card” after a timeout can charge twice.</li><li><b>Back off exponentially</b> (100, 200, 400, 800 ms …) with a cap, and limit attempts.</li><li><b>Add jitter</b>: pick a random delay up to the cap. Without it, every client that failed together retries together, and the recovering server is hit by synchronized waves.</li></ul>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

async function retry(fn, { retries = 4, baseMs = 100, maxMs = 2_000 } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      const retryable = err.status === 429 || err.status >= 500 || err.code === 'ECONNRESET';
      if (!retryable || attempt > retries) throw err;
      const cap = Math.min(maxMs, baseMs * 2 ** (attempt - 1)); // 100, 200, 400, 800…
      const delay = Math.random() * cap;                         // "full jitter"
      console.log(\`attempt \${attempt} failed (\${err.status}); retrying in ≤\${cap} ms\`);
      await sleep(delay);
    }
  }
}

const httpError = (status) => Object.assign(new Error(\`HTTP \${status}\`), { status });

async function main() {
  // A flaky endpoint: two 503s, then success.
  const result = await retry(async (n) => {
    if (n <= 2) throw httpError(503);
    return { ok: true, attempt: n };
  });
  console.log('result:', result);

  // A 400 is the caller's bug: retrying will never help, so fail fast.
  try {
    await retry(async () => { throw httpError(400); });
  } catch (err) {
    console.log('gave up immediately:', err.message);
  }
}
main();`,
          out: `attempt 1 failed (503); retrying in ≤100 ms
attempt 2 failed (503); retrying in ≤200 ms
result: { ok: true, attempt: 3 }
gave up immediately: HTTP 400`,
          tip: 'Retry at <b>one</b> layer. If the HTTP client, your service and the job queue each retry 3 times, one failure can become 27 calls.',
        },
        {
          h: 'Putting it together',
          p: '<p>A realistic backfill combines everything: a pool caps in-flight work, each call gets its own timeout, transient failures are retried with backoff, and errors are collected rather than aborting the whole run.</p>',
          code: `const results = await mapPool(skus, 5, async (sku) => {
  try {
    const stock = await retry(async () => {
      const res = await fetch(\`https://inventory.internal/stock/\${sku}\`, {
        signal: AbortSignal.timeout(2_000),          // per-attempt timeout
      });
      if (!res.ok) throw Object.assign(new Error(\`HTTP \${res.status}\`), { status: res.status });
      return res.json();
    });
    return { sku, ok: true, stock };
  } catch (error) {
    return { sku, ok: false, error: error.message };  // one bad SKU doesn't stop the run
  }
});
console.log('failed:', results.filter((r) => !r.ok).length);`,
          tip: 'Note that <code>retry</code> must also treat a <code>TimeoutError</code> as retryable if you want timeouts retried — decide that explicitly.',
        },
      ],
      widget: 'concurrency',
      gotchas: [
        '<code>limit(fetch(url))</code> is a bug: the request has already started before the limiter sees it. Pass a function: <code>limit(() =&gt; fetch(url))</code>.',
        'A limiter per call site doesn’t protect a shared resource. Create <b>one</b> limiter per backend and share it.',
        'Batching waits for the slowest item in each batch; a pool keeps every slot busy. Same peak concurrency, better throughput.',
        'When a pool (or <code>Promise.all</code>) rejects on the first error, the other in-flight tasks keep running. Stop them with a flag or an <code>AbortSignal</code> if that matters.',
        'Retrying non-idempotent operations (payments, emails, inserts without a unique key) can duplicate side effects. Use idempotency keys.',
        'Retries without jitter synchronize clients and hammer a recovering service in waves.',
        'Concurrency higher than your DB pool size doesn’t make queries faster — the extra ones just wait in the pool’s queue.',
      ],
      tryit: [
        {
          task: 'Use <code>mapPool</code> to check 20 URLs with at most 4 requests in flight. Collect <code>{ url, status }</code> for successes and <code>{ url, error }</code> for failures instead of failing fast.',
          sol: `const report = await mapPool(urls, 4, async (url) => {
  try {
    const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(5_000) });
    return { url, status: res.status };
  } catch (err) {
    return { url, error: err.name + ': ' + err.message };
  }
});
console.table(report);`,
        },
        {
          task: 'Extend <code>retry()</code> with a <code>signal</code> option so that aborting stops both the current wait and any further attempts.',
          hint: 'Pass the signal to <code>sleep(delay, undefined, { signal })</code> and call <code>signal?.throwIfAborted()</code> before each attempt.',
          sol: `async function retry(fn, { retries = 4, baseMs = 100, maxMs = 2_000, signal } = {}) {
  for (let attempt = 1; ; attempt++) {
    signal?.throwIfAborted();
    try {
      return await fn(attempt, signal);
    } catch (err) {
      const retryable = err.status === 429 || err.status >= 500;
      if (!retryable || attempt > retries) throw err;
      const cap = Math.min(maxMs, baseMs * 2 ** (attempt - 1));
      await sleep(Math.random() * cap, undefined, { signal });   // rejects on abort
    }
  }
}`,
        },
        {
          task: 'Write a token-bucket rate limiter: a bucket holds up to 10 tokens and refills at 5 tokens per second. <code>await take()</code> resolves when a token is available. Bursts of up to 10 should start immediately.',
          sol: `function tokenBucket({ capacity = 10, refillPerSec = 5 } = {}) {
  let tokens = capacity;
  let last = performance.now();
  return async function take() {
    for (;;) {
      const now = performance.now();
      tokens = Math.min(capacity, tokens + ((now - last) / 1000) * refillPerSec);
      last = now;
      if (tokens >= 1) { tokens -= 1; return; }
      await sleep(((1 - tokens) / refillPerSec) * 1000);   // wait for the next token
    }
  };
}`,
        },
        {
          task: 'Add <code>activeCount</code> and <code>pendingCount</code> getters to <code>createLimiter</code>, and log them every second while a big job runs.',
          sol: `function createLimiter(max) {
  let active = 0;
  const queue = [];
  const runNext = () => {
    if (active >= max || queue.length === 0) return;
    active++;
    const { fn, resolve, reject } = queue.shift();
    Promise.resolve().then(fn).then(resolve, reject).finally(() => { active--; runNext(); });
  };
  const limit = (fn) => new Promise((resolve, reject) => { queue.push({ fn, resolve, reject }); runNext(); });
  Object.defineProperties(limit, {
    activeCount: { get: () => active },
    pendingCount: { get: () => queue.length },
  });
  return limit;
}

const limit = createLimiter(5);
const stats = setInterval(() => console.log(limit.activeCount, 'active,', limit.pendingCount, 'queued'), 1000);
await Promise.all(jobs.map((j) => limit(() => runJob(j))));
clearInterval(stats);`,
        },
      ],
      quiz: [
        { q: 'What is wrong with <code>await Promise.all(urls.map((u) =&gt; limit(fetch(u))))</code>?', opts: ['Nothing', 'fetch is called before the limiter sees it, so every request starts at once', 'Promise.all can’t take limited promises', 'limit() must be awaited separately'], a: 1, why: '<code>fetch(u)</code> runs immediately and returns an in-flight promise. The limiter must receive a function, <code>() =&gt; fetch(u)</code>, so it controls when the request starts.' },
        { q: 'Same 9 tasks, limit 3. Which usually finishes first?', opts: ['Batches of 3 with Promise.all per batch', 'A pool of 3 workers', 'They always take exactly the same time', 'Sequential'], a: 1, why: 'In a pool, a finished worker takes the next task immediately. A batch waits for its slowest task, leaving slots idle.' },
        { q: 'A partner API allows 10 requests per second. Which control matches that rule?', opts: ['A concurrency limit of 10', 'A rate limiter allowing 10 starts per second', 'Promise.all in batches of 10', 'A retry with backoff'], a: 1, why: 'The rule is about how many requests <b>start per second</b>. A concurrency limit of 10 can still exceed 10/s when responses are fast.' },
        { q: 'Which failure should you <b>not</b> retry?', opts: ['503 Service Unavailable', '429 Too Many Requests', 'ECONNRESET', '400 Bad Request'], a: 3, why: 'A 400 means the request itself is wrong; retrying sends the same bad request. The others are typically transient.' },
        { q: 'Why add random jitter to backoff delays?', opts: ['To make tests nondeterministic', 'So clients that failed together don’t all retry at the same instant', 'Because timers are inaccurate anyway', 'To bypass rate limits'], a: 1, why: 'Without jitter, every client retries on the same schedule, creating synchronized load spikes against a server that is trying to recover.' },
        { q: 'A pool of 3 is processing 100 items when item 4 throws. With the <code>mapPool</code> from this lesson, what happens?', opts: ['All workers stop immediately', 'The pool’s promise rejects, but the other in-flight tasks keep running', 'The error is swallowed', 'Item 4 is retried automatically'], a: 1, why: 'Like <code>Promise.all</code>, it rejects on the first failure, but rejecting a promise doesn’t stop other running work. The remaining workers keep pulling items until they finish.' },
      ],
      keywords: ['concurrency limit', 'promise pool', 'p-limit', 'p-map', 'batching', 'rate limiting', 'token bucket', 'exponential backoff', 'jitter', 'idempotency', 'EMFILE', '429 / Retry-After'],
      docs: [
        ['MDN — Promise.all()', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all'],
        ['p-limit (npm)', 'https://www.npmjs.com/package/p-limit'],
        ['p-map (npm)', 'https://www.npmjs.com/package/p-map'],
        ['Node.js — readable.map()', 'https://nodejs.org/api/stream.html#readablemapfn-options'],
        ['MDN — 429 Too Many Requests', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/429'],
        ['MDN — Retry-After', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Retry-After'],
      ],
      related: ['promise-combinators', 'inflight-promises', 'cancellation', 'databases', 'http-clients'],
    },

    {
      id: 'cancellation',
      stage: 'async',
      level: 2,
      e: '🛑',
      title: 'Cancellation & timeouts with AbortController',
      one: 'A promise can’t be cancelled — but the <b>work behind it</b> can. Node’s standard tool is <code>AbortController</code> / <code>AbortSignal</code>, which <code>fetch</code>, <code>fs</code>, timers, events, streams and child processes all accept.',
      why: '<p>Without real cancellation, timeouts are a polite fiction: you answer <code>504</code>, but the slow query keeps running and holding a pool connection; the user closes the tab, but you keep building a 30-second report; shutdown waits on work nobody needs. Under load, abandoned work piles up until it causes the very outage the timeout was meant to prevent. <code>AbortSignal</code> is the one cancellation mechanism the whole platform agrees on, so learning it once pays off everywhere — <code>fetch</code>, file reads, timers, child processes, your own functions.</p>',
      analogy: { e: '🍕', t: 'Tearing up a pizza receipt doesn’t stop the oven. To cancel, you phone the shop. An <code>AbortController</code> is your phone, the <code>AbortSignal</code> is the shop’s line — and it only works if the shop actually picks up and turns the oven off (the API must accept and honour the signal).' },
      sections: [
        {
          h: 'Promises can’t be cancelled — work can',
          p: '<p>A promise is a <b>read-only view</b> of a future result. It has no <code>cancel()</code> method, and nothing you do to the promise reaches the code producing it. Cancellation must be <b>cooperative</b>: the code doing the work accepts a signal, watches it, and stops itself.</p><p>The roles are split on purpose:</p><ul><li>The <b>caller</b> creates an <code>AbortController</code> and keeps it. Only the controller can abort.</li><li>The <b>callee</b> receives <code>controller.signal</code> (an <code>AbortSignal</code>). It can observe the signal but cannot trigger it.</li><li>The convention is an options object: <code>doWork(input, { signal })</code>.</li></ul><p><code>AbortController</code> and <code>AbortSignal</code> are globals in Node (the same API as in browsers), so there is nothing to import.</p>',
        },
        {
          h: 'AbortController and AbortSignal basics',
          p: '<p>The whole API is small:</p><ul><li><code>controller.abort(reason?)</code> — abort, once. Later calls do nothing. Without a reason you get a <code>DOMException</code> named <code>AbortError</code>.</li><li><code>signal.aborted</code> — <code>true</code> after abort.</li><li><code>signal.reason</code> — whatever was passed to <code>abort()</code>.</li><li><code>signal.addEventListener(\'abort\', fn, { once: true })</code> — be told when it happens. Listeners run <b>synchronously</b> inside the <code>abort()</code> call.</li><li><code>signal.throwIfAborted()</code> — throws <code>signal.reason</code> if already aborted.</li></ul>',
          code: `const controller = new AbortController();
const { signal } = controller;              // hand the SIGNAL to the work; keep the controller

signal.addEventListener('abort', () => {
  console.log('abort event fired; reason:', signal.reason.message);
}, { once: true });

console.log('aborted?', signal.aborted);
controller.abort(new Error('user clicked Cancel'));
console.log('aborted?', signal.aborted);
controller.abort(new Error('second abort'));   // no-op: a signal aborts only once
console.log('reason is still:', signal.reason.message);

const plain = new AbortController();
plain.abort();                                 // no reason given
console.log(plain.signal.reason.name, '-', plain.signal.reason.message);

try {
  plain.signal.throwIfAborted();               // throws signal.reason
} catch (err) {
  console.log('throwIfAborted threw', err.name);
}`,
          out: `aborted? false
abort event fired; reason: user clicked Cancel
aborted? true
reason is still: user clicked Cancel
AbortError - This operation was aborted
throwIfAborted threw AbortError`,
          tip: 'Controllers are single-use. Create a new <code>AbortController</code> for every operation (or every request); don’t try to “reset” one.',
        },
        {
          h: 'AbortSignal.timeout(ms) and AbortSignal.any([…])',
          p: '<p>Two static helpers cover most real needs:</p><ul><li><code>AbortSignal.timeout(ms)</code> returns a signal that aborts by itself after <code>ms</code>, with a <code>DOMException</code> named <b><code>TimeoutError</code></b> as the reason. Its internal timer does not keep the process alive.</li><li><code>AbortSignal.any([a, b, …])</code> returns a signal that aborts as soon as <b>any</b> input aborts, with that input’s reason. Use it to combine “the user cancelled” with “we ran out of time”.</li><li><code>AbortSignal.abort(reason)</code> returns an already-aborted signal — handy in tests.</li></ul><p>This demo starts a deliberately slow local server and calls it with the built-in <code>fetch</code>.</p>',
          code: `const http = require('node:http');

// A deliberately slow upstream: answers after 2 seconds.
const server = http.createServer((req, res) => {
  const t = setTimeout(() => res.end('finally!'), 2_000);
  req.on('close', () => clearTimeout(t));       // client went away: stop the work
});

server.listen(0, async () => {
  const url = \`http://localhost:\${server.address().port}/report\`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(300) });
    console.log(await res.text());
  } catch (err) {
    console.log(err.name, '-', err.message);    // TimeoutError, not AbortError
  }

  const userCancel = new AbortController();
  setTimeout(() => userCancel.abort(), 100);    // e.g. the browser tab closed
  try {
    // Abort on WHICHEVER comes first: the user cancelling or a 300 ms timeout.
    const signal = AbortSignal.any([userCancel.signal, AbortSignal.timeout(300)]);
    await fetch(url, { signal });
  } catch (err) {
    console.log(err.name, '-', err.message);
  }
  server.close();
});`,
          out: `TimeoutError - The operation was aborted due to timeout
AbortError - This operation was aborted`,
          tip: 'Set a timeout on <b>every</b> outbound HTTP call. <code>fetch</code> has no overall request timeout by default, so a hung upstream can hold your request (and its memory) for minutes.',
        },
        {
          h: 'Passing a signal to Node’s APIs',
          p: '<p>Most of Node’s async APIs accept <code>{ signal }</code>. A few you will use constantly:</p><ul><li><code>fetch(url, { signal })</code>, <code>http.request(url, { signal })</code></li><li><code>fs/promises</code>: <code>readFile</code>, <code>writeFile</code> (and <code>fs.watch</code>)</li><li><code>node:timers/promises</code>: <code>setTimeout</code>, <code>setImmediate</code>, <code>setInterval</code></li><li><code>events.once(emitter, name, { signal })</code> and <code>events.on(…)</code></li><li><code>child_process</code>: <code>spawn</code>, <code>exec</code>, <code>execFile</code>, <code>fork</code> — aborting kills the child (with <code>killSignal</code>, default <code>SIGTERM</code>)</li><li><code>stream.pipeline(…, { signal })</code> and <code>readline</code></li></ul><p>One abort can cancel many operations at once. Notice the shape of the errors: Node’s own APIs reject with an <b><code>AbortError</code></b> (<code>code: \'ABORT_ERR\'</code>) and put your reason in <code>err.cause</code>.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');
const { once, EventEmitter } = require('node:events');
const { readFile } = require('node:fs/promises');
const { execFile } = require('node:child_process');

const show = (label) => (err) =>
  console.log(\`\${label.padEnd(10)} \${err.name} code=\${err.code} cause=\${err.cause?.message}\`);

async function main() {
  const ac = new AbortController();
  const { signal } = ac;

  const jobs = [
    sleep(10_000, 'done', { signal }).catch(show('sleep')),           // timers/promises
    once(new EventEmitter(), 'ready', { signal }).catch(show('once')), // events.once
    readFile(__filename, { signal }).catch(show('readFile')),         // fs/promises
    new Promise((resolve) => {                                        // child_process
      execFile('sleep', ['10'], { signal }, (err) => resolve(show('execFile')(err)));
    }),
  ];

  ac.abort(new Error('client disconnected'));   // one abort cancels all four
  await Promise.all(jobs);
}
main();`,
          out: `execFile   AbortError code=ABORT_ERR cause=client disconnected
once       AbortError code=ABORT_ERR cause=client disconnected
sleep      AbortError code=ABORT_ERR cause=client disconnected
readFile   AbortError code=ABORT_ERR cause=client disconnected`,
          tip: 'Passing a signal only helps if the library honours it. Check the docs of your database driver or SDK: some take a signal, some have their own cancel or timeout options, some ignore cancellation entirely.',
        },
        {
          h: 'Writing your own abortable function',
          p: '<p>To make your own code cancellable, follow the same recipe Node’s APIs use:</p><ol><li><b>Check first</b>: if the signal is already aborted, fail immediately (<code>signal?.throwIfAborted()</code>).</li><li><b>Listen</b> for <code>\'abort\'</code> with <code>{ once: true }</code>. On abort, <b>stop the underlying work</b> (clear the timer, destroy the socket, kill the process), then reject with <code>signal.reason</code>.</li><li><b>Clean up</b> on every exit path: remove the listener and release resources, whether the work succeeded, failed or was aborted.</li></ol><p>For long loops of your own, call <code>signal.throwIfAborted()</code> at each step so the work stops between iterations.</p>',
          code: `// Make a callback/timer-based operation abortable.
function waitForJob(jobId, { signal, intervalMs = 100 } = {}) {
  signal?.throwIfAborted();                     // 1. already aborted? fail fast (sync throw)

  return new Promise((resolve, reject) => {
    let checks = 0;
    const timer = setInterval(() => {           // pretend: GET /jobs/:id every 100 ms
      checks++;
      console.log(\`  checking job \${jobId} (#\${checks})\`);
      if (checks === 5) { cleanup(); resolve('completed'); }
    }, intervalMs);

    function onAbort() {                        // 2. abort: stop the WORK, then reject
      cleanup();
      reject(signal.reason);                    //    reject with the signal's reason
    }
    function cleanup() {                        // 3. always remove listener + timer
      clearInterval(timer);
      signal?.removeEventListener('abort', onAbort);
    }
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function main() {
  console.log('result:', await waitForJob('j1'));

  try {
    await waitForJob('j2', { signal: AbortSignal.timeout(250) });
  } catch (err) {
    console.log('j2 stopped:', err.name);
  }

  const ac = new AbortController();
  ac.abort(new Error('shutting down'));
  try {
    await waitForJob('j3', { signal: ac.signal });
  } catch (err) {
    console.log('j3 never started:', err.message);
  }
}
main();`,
          out: `  checking job j1 (#1)
  checking job j1 (#2)
  checking job j1 (#3)
  checking job j1 (#4)
  checking job j1 (#5)
result: completed
  checking job j2 (#1)
  checking job j2 (#2)
j2 stopped: TimeoutError
j3 never started: shutting down`,
          tip: 'Make the signal optional (<code>signal?.</code>) so callers who don’t care about cancellation don’t have to create one.',
        },
        {
          h: 'AbortError vs TimeoutError: telling them apart',
          p: '<p>Callers usually want to treat three outcomes differently: a <b>timeout</b> (maybe a 504 and a warning), a <b>deliberate cancel</b> (stop quietly, not an error), and a <b>real failure</b> (log it, 500). Match on <code>err.name</code>, never on the message text — and remember the two error shapes you will meet:</p><ul><li><code>fetch</code>, <code>throwIfAborted()</code> and code that rejects with <code>signal.reason</code>: the error <b>is</b> the reason (<code>TimeoutError</code>, <code>AbortError</code>, or your custom error).</li><li>Node core APIs: an <code>AbortError</code> with <code>code: \'ABORT_ERR\'</code>, and the reason in <code>err.cause</code>.</li></ul>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

// Node core APIs wrap the reason: AbortError { code: 'ABORT_ERR', cause: reason }.
// fetch() and your own code usually reject with signal.reason directly.
function classify(err) {
  const reason = err.code === 'ABORT_ERR' && err.cause ? err.cause : err;
  if (reason.name === 'TimeoutError') return 'timeout   -> 504, log as warning';
  if (reason.name === 'AbortError')   return 'cancelled -> stop quietly, not an error';
  return 'failure   -> 500, log as error';
}

async function main() {
  const cases = {
    'sleep + AbortSignal.timeout': () => sleep(1_000, null, { signal: AbortSignal.timeout(10) }),
    'sleep + controller.abort()':  () => { const ac = new AbortController(); ac.abort(); return sleep(1_000, null, { signal: ac.signal }); },
    'signal.throwIfAborted()':     async () => AbortSignal.abort().throwIfAborted(),
    'a real bug':                  async () => { throw new TypeError('x is undefined'); },
  };
  for (const [label, run] of Object.entries(cases)) {
    try { await run(); } catch (err) { console.log(\`\${label.padEnd(28)} \${classify(err)}\`); }
  }
}
main();`,
          out: `sleep + AbortSignal.timeout  timeout   -> 504, log as warning
sleep + controller.abort()   cancelled -> stop quietly, not an error
signal.throwIfAborted()      cancelled -> stop quietly, not an error
a real bug                   failure   -> 500, log as error`,
        },
        {
          h: 'Clean up your abort listeners',
          p: '<p>A listener added to a signal stays attached until the signal aborts or you remove it — <code>{ once: true }</code> only removes it <i>after</i> it fires. With a short-lived signal (one per request) that is harmless. With a <b>long-lived</b> signal — a process-wide “shutdown” signal shared by every operation — each forgotten listener keeps its closure (and whatever it references) alive forever. That is a memory leak, and it is silent: Node doesn’t warn about many listeners on an <code>AbortSignal</code> by default.</p>',
          code: `const { getEventListeners } = require('node:events');
const { setTimeout: sleep } = require('node:timers/promises');

const shutdown = new AbortController();      // lives as long as the process

async function leakyQuery(signal) {          // ❌ adds a listener, never removes it
  signal.addEventListener('abort', () => console.log('cancel query'));
  await sleep(1);
}
async function tidyQuery(signal) {           // ✅ removes it when the work settles
  const onAbort = () => console.log('cancel query');
  signal.addEventListener('abort', onAbort, { once: true });
  try { await sleep(1); }
  finally { signal.removeEventListener('abort', onAbort); }
}

async function main() {
  for (let i = 0; i < 1000; i++) await leakyQuery(shutdown.signal);
  console.log('leaky: listeners still attached =', getEventListeners(shutdown.signal, 'abort').length);

  const fresh = new AbortController();
  for (let i = 0; i < 1000; i++) await tidyQuery(fresh.signal);
  console.log('tidy:  listeners still attached =', getEventListeners(fresh.signal, 'abort').length);
}
main();`,
          out: `leaky: listeners still attached = 1000
tidy:  listeners still attached = 0`,
          tip: 'Node also offers <code>events.addAbortListener(signal, listener)</code>, which returns a disposable whose <code>[Symbol.dispose]()</code> removes the listener — tidy when used with <code>try/finally</code>. For a per-operation signal derived from a long-lived one, <code>AbortSignal.any([shutdownSignal, AbortSignal.timeout(ms)])</code> is a good fit.',
        },
        {
          h: 'Promise.race timeouts leak the in-flight work',
          p: '<p>The classic pre-<code>AbortSignal</code> timeout is <code>Promise.race([work, timeout])</code>. It makes the <b>caller</b> stop waiting, but the work itself is untouched and runs to completion, still using connections and still causing side effects. (If you also forget to clear the timer, it keeps the process alive and fires later.)</p><p>Pass a signal to the work instead, and the work actually stops.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

// Simulated DB query: 3 steps of 150 ms. Honors a signal if you give it one.
async function runReportQuery({ signal } = {}) {
  for (let step = 1; step <= 3; step++) {
    await sleep(150, undefined, { signal });
    console.log(\`  query step \${step}/3 done\`);
  }
  return 'rows';
}

// ❌ The race pattern: the CALLER stops waiting, the WORK does not stop.
function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(\`timed out after \${ms} ms\`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function main() {
  console.log('Promise.race timeout:');
  try { await withTimeout(runReportQuery(), 200); }
  catch (err) { console.log('  caller:', err.message); }
  await sleep(400);                          // watch the abandoned work keep going

  console.log('AbortSignal.timeout:');
  try { await runReportQuery({ signal: AbortSignal.timeout(200) }); }
  catch (err) { console.log(\`  caller: \${err.name} (cause: \${err.cause.name}) — the work itself stopped\`); }
  await sleep(400);                          // nothing else prints
}
main();`,
          out: `Promise.race timeout:
  query step 1/3 done
  caller: timed out after 200 ms
  query step 2/3 done
  query step 3/3 done
AbortSignal.timeout:
  query step 1/3 done
  caller: AbortError (cause: TimeoutError) — the work itself stopped`,
          tip: 'If you must call an API that can’t be cancelled, <code>Promise.race</code> is still useful to protect the <i>caller’s</i> latency — just know the work keeps going, and limit how many such calls can be in flight.',
        },
        {
          h: 'Cancelling server work when the client disconnects',
          p: '<p>In an HTTP server, the most valuable signal is “the client is gone”. In <code>node:http</code> (and Express, which uses the same objects), the response emits <code>\'close\'</code> both when it finishes normally and when the connection drops; <code>res.writableFinished</code> tells you which. Combine that with a time budget using <code>AbortSignal.any</code>, and pass the signal down to everything the handler does.</p>',
          code: `const http = require('node:http');
const { setTimeout: sleep } = require('node:timers/promises');

async function buildReport({ signal }) {        // 5 steps × 100 ms, honours the signal
  for (let step = 1; step <= 5; step++) {
    await sleep(100, undefined, { signal });
    console.log(\`  server: report step \${step}/5\`);
  }
  return 'report ready';
}

const server = http.createServer(async (req, res) => {
  const clientGone = new AbortController();
  res.on('close', () => {                        // fires on finish OR disconnect
    if (!res.writableFinished) clientGone.abort(new Error('client disconnected'));
  });
  // Stop on whichever comes first: client disconnects, or our own 2 s budget.
  const signal = AbortSignal.any([clientGone.signal, AbortSignal.timeout(2_000)]);
  try {
    res.end(await buildReport({ signal }));
  } catch (err) {
    if (signal.aborted) return console.log('  server: stopped work —', signal.reason.message);
    res.statusCode = 500;
    res.end('internal error');
  }
});

server.listen(0, async () => {
  const url = \`http://localhost:\${server.address().port}/report\`;
  try {
    await fetch(url, { signal: AbortSignal.timeout(250) });   // impatient client
  } catch (err) {
    console.log('client: gave up with', err.name);
  }
  setTimeout(() => server.close(), 300);                      // let the server log first
});`,
          out: `  server: report step 1/5
  server: report step 2/5
client: gave up with TimeoutError
  server: stopped work — client disconnected`,
          tip: 'Create the controller <b>per request</b> and pass its signal down through your service functions — to <code>fetch</code>, file reads, child processes and your own loops.',
        },
      ],
      gotchas: [
        '<code>controller.abort()</code> does nothing to work that never received the signal. Passing it down is your job.',
        'Node core APIs reject with <code>AbortError</code> (<code>code: \'ABORT_ERR\'</code>) and keep your reason in <code>err.cause</code>; <code>fetch</code> rejects with the reason itself. A timeout therefore shows up as <code>TimeoutError</code> from fetch but as <code>AbortError</code> (cause <code>TimeoutError</code>) from <code>timers/promises</code>.',
        'A signal aborts only once and can’t be reset. Make a new controller per operation.',
        'Abort listeners run synchronously inside <code>controller.abort()</code>. A listener that throws doesn’t stop the other listeners, but its error is reported as uncaught.',
        'Listeners on a long-lived signal leak silently if you don’t remove them when the work finishes.',
        '<code>Promise.race</code> with a timer is not cancellation: the work continues, and an uncleared timer keeps the process alive.',
        'Don’t pass one caller’s signal into work shared by many callers (single-flight caches): one cancellation would fail everyone.',
      ],
      tryit: [
        {
          task: 'Write <code>fetchJson(url, { timeoutMs = 5000, signal } = {})</code> that aborts on either the caller’s signal or the timeout, throws on non-2xx responses, and returns the parsed JSON.',
          sol: `async function fetchJson(url, { timeoutMs = 5_000, signal } = {}) {
  const signals = [AbortSignal.timeout(timeoutMs)];
  if (signal) signals.push(signal);
  const res = await fetch(url, { signal: AbortSignal.any(signals) });
  if (!res.ok) throw new Error(\`GET \${url} failed: \${res.status}\`);
  return res.json();
}

try {
  const user = await fetchJson('https://api.example.com/users/1', { timeoutMs: 2_000 });
} catch (err) {
  if (err.name === 'TimeoutError') console.log('too slow');
  else throw err;
}`,
        },
        {
          task: 'Write <code>waitForEvent(emitter, name, ms)</code> that resolves with the event’s arguments or rejects if it doesn’t arrive within <code>ms</code>.',
          hint: '<code>events.once</code> accepts <code>{ signal }</code>.',
          sol: `const { once } = require('node:events');

function waitForEvent(emitter, name, ms) {
  return once(emitter, name, { signal: AbortSignal.timeout(ms) });
}

// usage: wait up to 3 s for a DB client to emit 'connect'
await waitForEvent(client, 'connect', 3_000);`,
        },
        {
          task: 'Spawn <code>sleep 10</code> with <code>child_process.spawn</code> and a signal, abort after 500 ms, and log the error and the signal the child was killed with.',
          sol: `const { spawn } = require('node:child_process');

const ac = new AbortController();
const child = spawn('sleep', ['10'], { signal: ac.signal });

child.on('error', (err) => console.log('error:', err.name));      // error: AbortError
child.on('exit', (code, sig) => console.log('exit:', code, sig)); // exit: null SIGTERM

setTimeout(() => ac.abort(), 500);`,
        },
        {
          task: 'Turn this race-based helper into a signal-based one so the slow work really stops: <code>withTimeout(runQuery(sql), 1000)</code>. Assume <code>runQuery(sql, { signal })</code> supports a signal.',
          sol: `async function queryWithTimeout(sql, ms, { signal } = {}) {
  const timeout = AbortSignal.timeout(ms);
  return runQuery(sql, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
}`,
        },
      ],
      quiz: [
        { q: 'You call <code>controller.abort()</code>, but the slow function was never given <code>controller.signal</code>. What happens to it?', opts: ['It stops at its next await', 'It rejects with AbortError', 'Nothing — it keeps running', 'Node kills the async context'], a: 2, why: 'Cancellation is cooperative. Work that doesn’t receive and watch the signal can’t know about the abort.' },
        { q: 'What is <code>err.name</code> when <code>fetch(url, { signal: AbortSignal.timeout(100) })</code> times out?', opts: ['AbortError', 'TimeoutError', 'FetchError', 'ETIMEDOUT'], a: 1, why: '<code>fetch</code> rejects with the signal’s reason, and <code>AbortSignal.timeout</code> uses a <code>DOMException</code> named <code>TimeoutError</code>.' },
        { q: '<code>setTimeout</code> from <code>node:timers/promises</code> is aborted with <code>ac.abort(new Error(\'shutdown\'))</code>. What does it reject with?', opts: ['The Error(\'shutdown\') itself', 'An AbortError whose cause is Error(\'shutdown\')', 'A TimeoutError', 'It resolves with undefined'], a: 1, why: 'Node core APIs wrap the reason in an <code>AbortError</code> with <code>code: \'ABORT_ERR\'</code> and put the reason in <code>err.cause</code>.' },
        { q: 'When does <code>AbortSignal.any([userSignal, AbortSignal.timeout(2000)])</code> abort?', opts: ['Only when both have aborted', 'When either one aborts', 'After 2 s, ignoring userSignal', 'Never — any() only works with fetch'], a: 1, why: '<code>any()</code> aborts as soon as any input aborts, with that input’s reason.' },
        { q: 'Why is <code>Promise.race([work(), timeout(1000)])</code> not real cancellation?', opts: ['race() waits for all promises', 'The work keeps running; only the caller stops waiting', 'It cancels both promises', 'race() can’t reject'], a: 1, why: 'Rejecting the race doesn’t touch the work’s promise or the code behind it.' },
        { q: 'In your own abortable function, when should you remove the <code>\'abort\'</code> listener?', opts: ['Never; once: true handles it', 'Only after an abort', 'Whenever the work finishes, on every path', 'Only in tests'], a: 2, why: '<code>{ once: true }</code> removes it only after it fires. If the work finishes first, the listener stays on the signal — a leak if the signal is long-lived.' },
      ],
      keywords: ['AbortController', 'AbortSignal', 'signal.reason', 'AbortError', 'TimeoutError', 'ABORT_ERR', 'AbortSignal.timeout', 'AbortSignal.any', 'throwIfAborted', 'cooperative cancellation'],
      docs: [
        ['Node.js — AbortController (globals)', 'https://nodejs.org/api/globals.html#class-abortcontroller'],
        ['MDN — AbortController', 'https://developer.mozilla.org/en-US/docs/Web/API/AbortController'],
        ['MDN — AbortSignal.timeout()', 'https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static'],
        ['MDN — AbortSignal.any()', 'https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/any_static'],
        ['Node.js — Timers Promises API', 'https://nodejs.org/api/timers.html#timers-promises-api'],
      ],
      related: ['inflight-promises', 'concurrency-control', 'timers', 'http-clients', 'child-process'],
    },

    {
      id: 'async-errors',
      stage: 'async',
      level: 2,
      e: '🧯',
      title: 'Async error handling that doesn’t crash (or hide) things',
      one: 'In async code, errors travel three different ways — <b>thrown</b>, as a promise <b>rejection</b>, or through a <b>callback/event</b>. Handle each on its own path, let unexpected errors crash loudly, and handle expected ones in one central place.',
      why: '<p>Error handling is where async code goes wrong most often, and the failure modes are nasty in both directions. <b>Too little</b>: one forgotten <code>await</code> or <code>.catch()</code> and Node (since v15) <b>crashes the whole process</b> on the unhandled rejection, dropping every in-flight request. <b>Too much</b>: a blanket <code>process.on(\'uncaughtException\', log)</code> keeps a corrupted process limping along, serving wrong data. Errors without context (“connection terminated”) are useless at 3 a.m. This lesson is about getting each error to the one place that can handle it, with enough context to debug it.</p>',
      analogy: { e: '📬', t: 'Errors are letters that must reach someone. A <b>throw</b> is handed to whoever is standing right next to you (the try/catch around the current call). A <b>rejection</b> is posted to whoever subscribed to that promise. A <b>callback error</b> or <b>‘error’ event</b> goes to a separate mailbox. A letter with no recipient (an unhandled rejection) is returned to the post office — and in Node, the post office shuts down the building.' },
      sections: [
        {
          h: 'Throws vs rejections',
          p: '<ul><li>A <b>throw</b> in synchronous code unwinds the current call stack. Only a <code>try/catch</code> <b>around that call</b> can catch it.</li><li>Inside an <code>async</code> function, a throw becomes a <b>rejection</b> of the returned promise. The call itself never throws; the error comes out later through <code>await</code> or <code>.catch()</code>.</li><li>A normal (non-async) function that returns a promise can do <b>both</b>: validate arguments and throw synchronously, or return a promise that rejects later. Callers need to handle both — or you make the function <code>async</code> so it only ever rejects.</li></ul>',
          code: `const { readFile } = require('node:fs/promises');

function parseSync(text) { return JSON.parse(text); }          // throws
async function parseAsync(text) { return JSON.parse(text); }   // rejects

try { parseSync('{bad json'); }
catch (err) { console.log('1. sync throw  -> caught by try/catch:', err.name); }

const p = parseAsync('{bad json');                              // no throw here!
console.log('2. async fn    -> returned', p instanceof Promise ? 'a promise' : p);
p.catch((err) => console.log('4. rejection   -> caught by .catch():', err.name));

// Trap: a NON-async function that returns a promise can still throw synchronously.
function loadConfig(path) {
  if (typeof path !== 'string') throw new TypeError('path must be a string');
  return readFile(path, 'utf8');
}
try {
  loadConfig(undefined).catch(() => console.log('never runs'));
} catch (err) {
  console.log('3. sync throw from a promise-returning fn:', err.message);
}`,
          out: `1. sync throw  -> caught by try/catch: SyntaxError
2. async fn    -> returned a promise
3. sync throw from a promise-returning fn: path must be a string
4. rejection   -> caught by .catch(): SyntaxError`,
          tip: 'Prefer marking promise-returning functions <code>async</code>: they then have exactly one error channel, and a stray <code>TypeError</code> can’t escape synchronously.',
        },
        {
          h: 'try/catch only catches what you await',
          p: '<p>A <code>try/catch</code> catches a rejection <b>only if the promise is awaited inside the try block</b>. Without <code>await</code>, the call returns a pending promise, the try block finishes successfully, and the rejection happens later with no one listening. Your function reports success; the error becomes an unhandled rejection.</p><p>Also notice <b>when</b> the unhandled rejection is reported: Node checks only after the microtask queue has drained, so the report can appear later than you expect.</p>',
          code: `process.on('unhandledRejection', (err) => console.log('💥 unhandledRejection:', err.message));

async function writeAuditLog(event) {
  throw new Error('audit DB is down');
}

async function deleteAccount(userId) {
  try {
    writeAuditLog({ userId, action: 'delete' });   // ❌ forgot await
    console.log('deleteAccount: reported success');
  } catch (err) {
    console.log('never runs — the rejection happens after try/catch is gone');
  }
}

async function deleteAccountFixed(userId) {
  try {
    await writeAuditLog({ userId, action: 'delete' });  // ✅
    console.log('never runs');
  } catch (err) {
    console.log('fixed: caught', err.message);
  }
}

deleteAccount(1).then(() => deleteAccountFixed(1));`,
          out: `deleteAccount: reported success
fixed: caught audit DB is down
💥 unhandledRejection: audit DB is down`,
          tip: 'Turn on the <code>@typescript-eslint/no-floating-promises</code> lint rule (it needs type information). It flags every promise that is neither awaited, returned, nor given a <code>.catch()</code> — the single most effective guard against this bug.',
        },
        {
          h: 'Unhandled rejections crash the process',
          p: '<p>Since Node 15, the default <code>--unhandled-rejections=throw</code> mode treats an unhandled rejection like an uncaught exception: it is raised as an <code>uncaughtException</code>, and if nothing handles that, Node prints the error and <b>exits with code 1</b>. Everything else in flight is lost. The other modes:</p><table class="cmp-table"><tr><th>Mode</th><th>Behaviour</th></tr><tr><td><code>throw</code> (default)</td><td>Emit <code>unhandledRejection</code>; if no listener, raise it as an uncaught exception.</td></tr><tr><td><code>strict</code></td><td>Raise as an uncaught exception immediately, even if there is an <code>unhandledRejection</code> listener.</td></tr><tr><td><code>warn</code></td><td>Always print a warning, keep running.</td></tr><tr><td><code>warn-with-error-code</code></td><td>Warn and set the exit code to 1, keep running.</td></tr><tr><td><code>none</code></td><td>Silence (don’t use this).</td></tr></table><p>Crashing is the right default: a rejection nobody handles is a bug, and the process may be in an unknown state.</p>',
          code: `async function chargeCard(orderId) {
  throw new Error(\`payment gateway refused order \${orderId}\`);
}

chargeCard(42);                       // rejected, and nobody handles it
setTimeout(() => console.log('this never runs: the process already crashed'), 100);

// $ node crash.js; echo "exit code: $?"`,
          out: `/app/crash.js:2
  throw new Error(\`payment gateway refused order \${orderId}\`);
        ^

Error: payment gateway refused order 42
    at chargeCard (/app/crash.js:2:9)
    at Object.<anonymous> (/app/crash.js:5:1)

Node.js v24.18.0
exit code: 1`,
          tip: 'Run your app under a supervisor (systemd, Docker/Kubernetes restart policy, a PM2-style manager) so a crash means a quick restart rather than downtime — and alert on restarts, because each one is a bug to fix.',
        },
        {
          h: 'Last-resort handlers: log, then exit',
          p: '<p><code>process.on(\'uncaughtException\', (err, origin) =&gt; …)</code> runs when an error reaches the top of the stack. In the default mode it also receives unhandled rejections, with <code>origin === \'unhandledRejection\'</code>. Use it for <b>one</b> thing: log the error with as much context as you can, flush logs, and exit.</p><p>Why not just keep running? After an unexpected throw, a request may have half-updated in-memory state, held a lock, or leaked a pool connection. The demo shows the danger: after the first fatal error the process was still alive long enough for a second one. The Node docs are explicit that resuming normal operation after <code>uncaughtException</code> is not safe.</p>',
          code: `// Last-resort safety net: log loudly, then exit. Don't try to "keep going".
process.on('uncaughtException', (err, origin) => {
  // origin is 'uncaughtException' or 'unhandledRejection'
  console.error(\`FATAL (\${origin}): \${err.message}\`);  // real apps: logger.fatal({ err })
  process.exitCode = 1;                                // let logs flush…
  setTimeout(() => process.exit(1), 1_000).unref();    // …but never hang around
});

async function syncInventory() {
  throw new Error('inventory API returned 500');
}
syncInventory();                       // nobody awaits or catches this

setTimeout(() => {
  JSON.parse('{oops');                 // a plain throw inside a callback
}, 10);`,
          out: `FATAL (unhandledRejection): inventory API returned 500
FATAL (uncaughtException): Expected property name or '}' in JSON at position 1 (line 1 column 2)
exit code: 1`,
          tip: 'Prefer <code>process.exitCode = 1</code> plus a short, unref’d fallback timer over an immediate <code>process.exit(1)</code>: logs written asynchronously (for example to a pipe) get a moment to flush. <code>process.on(\'uncaughtExceptionMonitor\')</code> lets monitoring tools observe errors without changing the crash behaviour.',
        },
        {
          h: 'Callbacks: errors on a different stack',
          p: '<p>Callback-based APIs report errors in two ways, and neither reaches a surrounding <code>try/catch</code>:</p><ul><li><b>Error-first callbacks</b>: Node’s classic APIs call <code>callback(err, result)</code>. The error is a <b>value</b> you must check — if you forget <code>if (err)</code>, it is silently ignored.</li><li><b>Throwing inside a callback</b>: the callback runs later, on a fresh stack started by the event loop. The <code>try/catch</code> that wrapped the scheduling call is long gone, so the throw becomes an <code>uncaughtException</code>.</li></ul><p>Promises are friendlier: a throw inside <code>.then()</code> becomes a rejection you can catch further down the chain. That’s one reason to wrap callback APIs with <code>util.promisify</code> or use the <code>fs/promises</code>-style versions.</p>',
          code: `const fs = require('node:fs');
process.on('uncaughtException', (err) => console.log('💥 uncaughtException:', err.message));

// try/catch only covers code that runs NOW. A callback runs LATER, on its own stack.
try {
  setTimeout(() => {
    throw new Error('thrown inside a timer callback');
  }, 0);
} catch (err) {
  console.log('never runs');
}

// Error-first callbacks: errors are passed as the first argument, not thrown.
fs.readFile('/no/such/config.json', 'utf8', (err, data) => {
  if (err) return console.log('callback got err.code =', err.code);  // always check!
  console.log(data);
});

// Promises turn throws inside .then() into rejections — they are catchable.
Promise.resolve('{oops')
  .then((text) => JSON.parse(text))
  .catch((err) => console.log('.catch() got', err.name));`,
          out: `.catch() got SyntaxError
💥 uncaughtException: thrown inside a timer callback
callback got err.code = ENOENT`,
        },
        {
          h: 'EventEmitters: the special ‘error’ event',
          p: '<p>EventEmitters (streams, sockets, servers, many clients) report failures by emitting <code>\'error\'</code>. The rule: <b>if an emitter emits <code>\'error\'</code> and has no <code>\'error\'</code> listener, <code>emit()</code> throws</b> — which, coming from an I/O callback, crashes the process. Every stream, socket and client you create should have an <code>\'error\'</code> handler, or be used through an API that attaches one for you.</p><ul><li><code>events.once(emitter, \'connected\')</code> rejects if <code>\'error\'</code> fires first — great for awaiting a single event.</li><li><code>stream.pipeline()</code> (or <code>pipeline</code> from <code>node:stream/promises</code>) wires up error handling and cleanup for every stream in a chain.</li><li>An <code>async</code> listener that rejects is <b>not</b> caught by the emitter unless you create it with <code>{ captureRejections: true }</code>.</li></ul>',
          code: `const { EventEmitter, once } = require('node:events');

class PaymentSocket extends EventEmitter {}

// 1. 'error' with NO listener: emit() THROWS (and would crash the process).
const a = new PaymentSocket();
try {
  a.emit('error', new Error('ECONNRESET from gateway'));
} catch (err) {
  console.log('emit threw:', err.message);
}

// 2. With a listener it's just an event.
const b = new PaymentSocket();
b.on('error', (err) => console.log('handled error event:', err.message));
b.emit('error', new Error('TLS handshake failed'));

// 3. events.once() rejects if 'error' fires before the event you wanted.
async function main() {
  const c = new PaymentSocket();
  setTimeout(() => c.emit('error', new Error('gateway closed connection')), 10);
  try {
    await once(c, 'connected');
  } catch (err) {
    console.log('once() rejected:', err.message);
  }
}
main();`,
          out: `emit threw: ECONNRESET from gateway
handled error event: TLS handshake failed
once() rejected: gateway closed connection`,
        },
        {
          h: 'Async stack traces',
          p: '<p>V8 builds “zero-cost” <b>async stack traces</b>: when a chain of <code>async</code> functions awaits each other, the stack shows every caller with an <code>async</code> prefix, even though the original call stacks are long gone. This only works through <code>await</code>. Plain <code>.then()</code> chains and promises returned without <code>await</code> lose the trail, leaving you with an anonymous arrow function and little else.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');
const frames = (err) => err.stack.split('\\n').slice(1)
  .filter((l) => !l.includes('node:internal'))
  .map((l) => l.trim().replace(/ \\(.*\\)$/, '').replace(__dirname + '/', '')); // tidy paths

async function queryDb()      { await sleep(10); throw new Error('relation "orders" does not exist'); }
async function getOrders()    { return await queryDb(); }
async function orderHandler() { return await getOrders(); }

// Same thing written with .then() chains and no await:
function queryDbThen()    { return sleep(10).then(() => { throw new Error('boom'); }); }
function getOrdersThen()  { return queryDbThen().then((rows) => rows); }
function orderHandlerThen() { return getOrdersThen().then((rows) => rows); }

async function main() {
  try { await orderHandler(); } catch (err) { console.log('await chain:', frames(err)); }
  try { await orderHandlerThen(); } catch (err) { console.log('then chain: ', frames(err)); }
}
main();`,
          out: `await chain: [
  'at queryDb',
  'at async getOrders',
  'at async orderHandler',
  'at async main'
]
then chain:  [ 'at orders.js:11:65', 'at async main' ]`,
          tip: 'Another reason to write <code>return await</code> and to prefer async/await over long <code>.then()</code> chains: when something fails in production, the stack trace tells you how you got there.',
        },
        {
          h: 'Wrapping errors with cause',
          p: '<p>Low-level errors lack context: “connection terminated unexpectedly” doesn’t say <i>which</i> order failed. Rethrowing a brand-new error loses the original. The standard fix is <code>new Error(message, { cause })</code> (ES2022): add context at each layer and keep the original error attached. <code>console.log</code> and <code>util.inspect</code> print the whole cause chain (as <code>[cause]: …</code>), so nothing is lost.</p><p>Custom error classes add a <code>name</code> and fields (like an HTTP <code>status</code>) so code higher up can make decisions without parsing messages.</p>',
          code: `class NotFoundError extends Error {
  constructor(message, options) {
    super(message, options);          // options = { cause }
    this.name = 'NotFoundError';
    this.status = 404;
  }
}

async function queryDb(sql) {
  const err = new Error('connection terminated unexpectedly');
  err.code = 'ECONNRESET';
  throw err;
}

async function getOrder(id) {
  try {
    return await queryDb(\`SELECT * FROM orders WHERE id = \${id}\`);
  } catch (err) {
    // Add context, keep the original: never throw away the low-level error.
    throw new Error(\`failed to load order \${id}\`, { cause: err });
  }
}

async function main() {
  try {
    await getOrder(42);
  } catch (err) {
    console.log(err.message);
    console.log('  caused by:', err.cause.code, '-', err.cause.message);
  }
  const nf = new NotFoundError('order 7 not found');
  console.log(nf.name, nf.status, nf instanceof Error);
}
main();`,
          out: `failed to load order 42
  caused by: ECONNRESET - connection terminated unexpectedly
NotFoundError 404 true`,
          tip: 'Throw <b>Error objects</b>, never strings: <code>throw \'not found\'</code> has no stack trace, no <code>name</code>, and can’t carry a <code>cause</code>.',
        },
        {
          h: 'A central strategy (and fire-and-forget, safely)',
          p: '<p>Split errors into two kinds:</p><ul><li><b>Operational errors</b> — expected things that go wrong: not found, validation failed, upstream timed out, payment declined. Handle them: return a 4xx, retry, use a fallback.</li><li><b>Programmer errors</b> — bugs: <code>TypeError</code>, <code>undefined is not a function</code>. Don’t try to recover locally; let them reach a boundary, return a generic 500, log them loudly, and fix the code.</li></ul><p>Handle errors at <b>boundaries</b>: the HTTP request handler (or Express/Fastify error middleware), the job-queue consumer, the CLI’s <code>main()</code>. Lower-level code just throws (with context). For background work you deliberately don’t await — <b>fire-and-forget</b> — always attach a handler: <code>void task().catch(log)</code>. The <code>void</code> tells readers (and linters) that not awaiting is intentional.</p>',
          code: `const http = require('node:http');
const { setTimeout: sleep } = require('node:timers/promises');

class HttpError extends Error {
  constructor(status, message, options) { super(message, options); this.status = status; }
}

async function sendWelcomeEmail(email) {
  await sleep(50);
  throw new Error('SMTP 421 try again later');
}

// Route handlers just throw. They don't each invent their own error handling.
const routes = {
  'GET /orders/9': async () => ({ id: 9, total: 120 }),
  'GET /orders/7': async () => { throw new HttpError(404, 'order 7 not found'); },
  'GET /orders/8': async () => { const order = undefined; return order.total; },  // a bug
  'POST /signup': async () => {
    // Fire-and-forget: don't make the user wait for the email, but ALWAYS attach .catch().
    void sendWelcomeEmail('ada@example.com')
      .catch((err) => console.log(\`  [warn] welcome email failed: \${err.message}\`));
    return { id: 1 };
  },
};

// ONE place decides: expected errors -> their status; anything else -> 500 + log.
const server = http.createServer(async (req, res) => {
  const send = (status, body) =>
    res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
  try {
    const route = routes[\`\${req.method} \${req.url}\`];
    if (!route) throw new HttpError(404, 'no such route');
    send(200, await route(req));
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    if (status >= 500) console.log(\`  [error] \${req.url}: \${err.message}\`); // log bugs, not 404s
    send(status, { error: status >= 500 ? 'internal error' : err.message }); // don't leak internals
  }
});

server.listen(0, async () => {
  const base = \`http://localhost:\${server.address().port}\`;
  for (const [method, path] of [['GET', '/orders/9'], ['GET', '/orders/7'], ['GET', '/orders/8'], ['POST', '/signup']]) {
    const res = await fetch(base + path, { method });
    console.log(method, path, res.status, await res.text());
  }
  setTimeout(() => server.close(), 100);
});`,
          out: `GET /orders/9 200 {"id":9,"total":120}
GET /orders/7 404 {"error":"order 7 not found"}
  [error] /orders/8: Cannot read properties of undefined (reading 'total')
GET /orders/8 500 {"error":"internal error"}
POST /signup 200 {"id":1}
  [warn] welcome email failed: SMTP 421 try again later`,
          tip: 'Express 5 forwards rejected promises from async route handlers to your error middleware automatically; Fastify supports async handlers natively. In Express 4 you had to call <code>next(err)</code> yourself.',
        },
      ],
      gotchas: [
        'A <code>try/catch</code> without <code>await</code> inside catches nothing from the promise — it only catches synchronous throws.',
        'Adding <code>process.on(\'unhandledRejection\', log)</code> <b>disables the crash</b> in the default mode. If all it does is log, your app now keeps running after bugs.',
        '<code>p.then(onOk, onErr)</code> does <b>not</b> catch errors thrown inside <code>onOk</code>; <code>p.then(onOk).catch(onErr)</code> does.',
        '<code>new Promise(async (resolve, reject) =&gt; { … })</code> is an anti-pattern: a throw inside the async executor is an unhandled rejection, and the outer promise never settles.',
        'An EventEmitter that emits <code>\'error\'</code> with no listener throws from <code>emit()</code> — usually crashing the process. Always attach <code>\'error\'</code> handlers to streams and sockets.',
        'After <code>Promise.all</code> rejects, later rejections from the other inputs are handled (silently ignored) — you only ever see the first error. Use <code>allSettled</code> to see them all.',
        '<code>throw \'oops\'</code> (a string) gives no stack trace. Always throw <code>Error</code> objects.',
      ],
      tryit: [
        {
          task: 'Read <code>config.json</code> with <code>fs/promises</code>. If it doesn’t exist, fall back to defaults; if it exists but is invalid JSON, throw an error that says which file was broken and keeps the original error as <code>cause</code>.',
          sol: `const { readFile } = require('node:fs/promises');

async function loadConfig(path = 'config.json') {
  let text;
  try {
    text = await readFile(path, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return { port: 3000 };   // expected: use defaults
    throw err;                                          // anything else: not ours to handle
  }
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(\`invalid JSON in \${path}\`, { cause: err });
  }
}`,
        },
        {
          task: 'Copy a file with streams so that an error from <b>either</b> stream (missing source, unwritable destination) is caught by a single <code>try/catch</code>.',
          hint: 'Use <code>pipeline</code> from <code>node:stream/promises</code>.',
          sol: `const { pipeline } = require('node:stream/promises');
const fs = require('node:fs');

async function copy(src, dest) {
  try {
    await pipeline(fs.createReadStream(src), fs.createWriteStream(dest));
  } catch (err) {
    console.error('copy failed:', err.code);   // e.g. ENOENT, EACCES
  }
}`,
        },
        {
          task: 'Write a <code>fireAndForget(label, fn)</code> helper that runs an async function without awaiting it and logs any failure with the label — even if <code>fn</code> throws synchronously.',
          sol: `function fireAndForget(label, fn) {
  void Promise.resolve()
    .then(fn)                                     // sync throws become rejections too
    .catch((err) => console.error(\`[background:\${label}]\`, err));
}

fireAndForget('welcome-email', () => sendWelcomeEmail(user));`,
        },
        {
          task: 'Install a last-resort handler that logs <code>origin</code> and the stack, sets exit code 1, and force-exits after 2 s if something keeps the process alive. Trigger it with an unhandled rejection.',
          sol: `process.on('uncaughtException', (err, origin) => {
  console.error(\`FATAL [\${origin}]\`, err.stack);
  process.exitCode = 1;
  setTimeout(() => process.exit(1), 2_000).unref();
});

Promise.reject(new Error('nobody handles me'));`,
        },
      ],
      quiz: [
        { q: 'What does this catch? <code>try { saveAudit(); } catch (e) { … }</code> where <code>saveAudit</code> is async and rejects.', opts: ['The rejection', 'Nothing — the rejection happens after the try block is done', 'Only TypeErrors', 'It catches it on the next tick'], a: 1, why: 'Without <code>await</code>, the call returns a pending promise and the try block completes. The later rejection is unhandled.' },
        { q: 'With default settings in Node 24, what happens on an unhandled rejection with no listeners?', opts: ['A warning is printed and the process continues', 'Nothing', 'It is raised as an uncaught exception; the process prints the error and exits with code 1', 'The promise is retried'], a: 2, why: 'Since Node 15 the default mode is <code>throw</code>: unhandled rejections become uncaught exceptions and crash the process.' },
        { q: 'What should an <code>uncaughtException</code> handler do?', opts: ['Log and continue serving requests', 'Log, flush, and exit', 'Retry the failed operation', 'Restart the event loop'], a: 1, why: 'After an unexpected error the process state is unknown. Log with context, let logs flush, and exit; a supervisor restarts the process.' },
        { q: 'An EventEmitter emits <code>\'error\'</code> and has no <code>\'error\'</code> listener. What happens?', opts: ['The event is ignored', 'A warning is printed', '<code>emit()</code> throws the error', 'It is queued until a listener is added'], a: 2, why: '<code>\'error\'</code> is special: with no listener, <code>emit(\'error\', err)</code> throws <code>err</code>.' },
        { q: 'Which gives you the most useful async stack trace?', opts: ['A chain of <code>.then()</code> callbacks', 'Async functions that <code>await</code> each other', 'Returning promises without await', 'Wrapping everything in setTimeout'], a: 1, why: 'V8’s zero-cost async stack traces follow <code>await</code> chains and show each caller as <code>at async fn</code>.' },
        { q: 'What does <code>void sendEmail(user).catch(log)</code> achieve?', opts: ['It awaits the email', 'It cancels the email', 'It runs in the background and makes sure a failure is logged instead of crashing the process', 'Nothing; void discards the catch'], a: 2, why: 'The <code>.catch</code> attaches a handler so the rejection is never unhandled. <code>void</code> marks the floating promise as intentional for readers and linters.' },
      ],
      keywords: ['rejection', 'unhandledRejection', 'uncaughtException', '--unhandled-rejections', 'error-first callback', '\'error\' event', 'captureRejections', 'async stack trace', 'Error cause', 'operational vs programmer error', 'fire-and-forget'],
      docs: [
        ['Node.js — Errors', 'https://nodejs.org/api/errors.html'],
        ['Node.js — process: \'unhandledRejection\'', 'https://nodejs.org/api/process.html#event-unhandledrejection'],
        ['Node.js — process: \'uncaughtException\'', 'https://nodejs.org/api/process.html#event-uncaughtexception'],
        ['Node.js — --unhandled-rejections', 'https://nodejs.org/api/cli.html#--unhandled-rejectionsmode'],
        ['Node.js — Error events', 'https://nodejs.org/api/events.html#error-events'],
        ['MDN — Error: cause', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause'],
      ],
      related: ['errors-js', 'promises', 'async-await', 'events', 'logging'],
    },

    {
      id: 'timers',
      stage: 'async',
      level: 2,
      e: '⏰',
      title: 'Timers in depth',
      one: 'Node’s timers return <b>objects</b> you can unref, refresh and clear; their delay is a <b>minimum</b>, not a promise of exact timing; and <code>node:timers/promises</code> gives you awaitable, abortable versions.',
      why: '<p>Timers drive retries, polling, timeouts, debouncing, heartbeats and caches — and they hide some sharp edges. A “renew in 30 days” timer fires <b>immediately</b> because the delay overflowed. A <code>setInterval</code> job starts overlapping itself when the work gets slow. A metrics timer keeps a CLI from ever exiting. A timeout fires 300 ms late because something blocked the loop. Knowing exactly how Node’s timers behave turns all of these into non-events.</p>',
      analogy: { e: '🍳', t: 'A kitchen timer says “check the oven in 10 minutes” — not “the cake will be perfect at exactly 10:00”. If you are busy plating another dish when it rings, the cake waits until you are free. That is a Node timer: the delay is the earliest moment your callback may run, and the event loop gets to it as soon as it is free.' },
      sections: [
        {
          h: 'Timers return objects in Node',
          p: '<p>In browsers <code>setTimeout</code> returns a number. In Node it returns a <b><code>Timeout</code></b> object (and <code>setImmediate</code> returns an <b><code>Immediate</code></b>). The objects carry useful methods: <code>ref()</code>, <code>unref()</code>, <code>hasRef()</code> and <code>refresh()</code>.</p><p>A <code>Timeout</code> also converts to a number (its id) through <code>Symbol.toPrimitive</code>, and <code>clearTimeout</code> accepts that number — useful if you need to store a timer reference as a plain key.</p>',
          code: `const t = setTimeout(() => {}, 1_000);
const i = setImmediate(() => {});

console.log(typeof t, t.constructor.name);   // an object, not a number (unlike browsers)
console.log(typeof i, i.constructor.name);
console.log('hasRef:', t.hasRef());
console.log('as a number:', typeof +t);      // Timeout has Symbol.toPrimitive -> numeric id

const id = +t;                               // e.g. to store it somewhere as a key
clearTimeout(id);                            // clearTimeout accepts the number too
clearImmediate(i);
console.log('cleared; the process can exit now');`,
          out: `object Timeout
object Immediate
hasRef: true
as a number: number
cleared; the process can exit now`,
          tip: 'In TypeScript, type a timer variable as <code>ReturnType&lt;typeof setTimeout&gt;</code> (or <code>NodeJS.Timeout</code>) rather than <code>number</code>.',
        },
        {
          h: 'Minimum delay and clamping',
          p: '<p>Node normalises the delay before scheduling:</p><ul><li><code>0</code> (or omitted) becomes <b>1 ms</b>. There is no true “zero” timer; use <code>setImmediate</code> or <code>queueMicrotask</code> if you just want “soon”.</li><li>Anything <b>larger than 2,147,483,647 ms</b> (2³¹−1, about 24.8 days) doesn’t fit in a 32-bit signed integer. Node prints a <code>TimeoutOverflowWarning</code> and uses <b>1 ms</b> — the timer fires almost immediately.</li><li>Negative numbers and <code>NaN</code> also become 1 ms; current Node versions warn about those too.</li></ul>',
          code: `// All four end up with a 1 ms delay, so they fire in the order they were created.
setTimeout(() => console.log('2 ** 31 ms   -> fired almost immediately!'), 2 ** 31); // overflow
setTimeout(() => console.log('-50 ms       -> fired'), -50);
setTimeout(() => console.log("'soon' (NaN) -> fired"), 'soon');
setTimeout(() => console.log('0 ms         -> fired'), 0);`,
          out: `(node:12345) TimeoutOverflowWarning: 2147483648 does not fit into a 32-bit signed integer.
Timeout duration was set to 1.
(Use \`node --trace-warnings ...\` to show where the warning was created)
(node:12345) TimeoutNegativeWarning: -50 is a negative number.
Timeout duration was set to 1.
(node:12345) TimeoutNaNWarning: NaN is not a number.
Timeout duration was set to 1.
2 ** 31 ms   -> fired almost immediately!
-50 ms       -> fired
'soon' (NaN) -> fired
0 ms         -> fired`,
          tip: 'For delays measured in days, don’t use a timer at all: store the due time (in a database or job queue) and check it periodically. A process restart would lose an in-memory timer anyway.',
        },
        {
          h: 'Timers are “at least”, not “exactly”',
          p: '<p>A timer’s delay is the <b>earliest</b> time its callback can run. JavaScript runs on one thread, so if that thread is busy — a big <code>JSON.parse</code>, a synchronous loop, a CPU-heavy library call — expired timers simply wait until it is free. Even on an idle loop, callbacks are typically a millisecond or so late.</p><p>Under load, timers measure the <b>health of your event loop</b>: if a 100 ms timer routinely fires at 300 ms, every request in the process is suffering the same delay.</p>',
          code: `const start = performance.now();

setTimeout(() => {
  const late = Math.round((performance.now() - start) / 10) * 10;
  console.log(\`asked for 100 ms, fired after ~\${late} ms\`);
}, 100);

// Something hogs the main thread for 300 ms (a big JSON.parse, a sync crypto call…)
const until = performance.now() + 300;
while (performance.now() < until) {}
console.log('busy work done');`,
          out: `busy work done
asked for 100 ms, fired after ~300 ms`,
          tip: 'Measure elapsed time with <code>performance.now()</code> (monotonic) rather than <code>Date.now()</code>, which jumps when the system clock is adjusted. <code>perf_hooks.monitorEventLoopDelay()</code> tracks loop delay in production.',
        },
        {
          h: 'setInterval: drift, skipped ticks and overlapping work',
          p: '<p>Node reschedules an interval relative to when its callback ran, so small per-tick delays don’t snowball, and missed ticks are <b>not</b> replayed: block the loop for 350 ms with a 100 ms interval and you get ticks at about 350, 450 and 550 ms — not a burst of three catching up.</p><p>The real trap is <b>async</b> work. <code>setInterval</code> doesn’t know or care that your callback returned a promise. If the job takes longer than the interval, a new run starts while the previous one is still in flight, and runs pile up — double-processing, connection exhaustion, and a backlog that grows forever. A <b>recursive <code>setTimeout</code></b> schedules the next run only after the current one finishes, so runs can never overlap.</p>',
          code: `const { setTimeout: sleep } = require('node:timers/promises');

let running = 0, peak = 0, runs = 0;
async function syncOrders() {          // takes 250 ms — longer than the interval!
  running++; peak = Math.max(peak, running); runs++;
  await sleep(250);
  running--;
}

// ❌ setInterval doesn't wait for async work: runs pile up and overlap.
const timer = setInterval(syncOrders, 100);
setTimeout(() => {
  clearInterval(timer);
  console.log(\`setInterval: \${runs} runs started, up to \${peak} at the same time\`);
  running = 0; peak = 0; runs = 0;
  startLoop();
}, 1_050);

// ✅ Recursive setTimeout: schedule the NEXT run only after this one finishes.
function startLoop() {
  let stopped = false;
  async function loop() {
    if (stopped) return;
    await syncOrders();
    setTimeout(loop, 100);               // 100 ms gap AFTER each run
  }
  loop();
  setTimeout(() => {
    stopped = true;
    console.log(\`recursive setTimeout: \${runs} runs, never more than \${peak} at once\`);
  }, 1_000);
}`,
          out: `setInterval: 10 runs started, up to 3 at the same time
recursive setTimeout: 3 runs, never more than 1 at once`,
          tip: 'Recursive <code>setTimeout</code> gives a fixed <b>gap</b> between runs, not a fixed rate. That is almost always what you want for polling and background jobs.',
        },
        {
          h: 'unref(), ref(), hasRef() and refresh()',
          p: '<ul><li><b><code>unref()</code></b>: “don’t keep the process alive just for me”. If only unref’d timers remain, Node exits without firing them. Ideal for background housekeeping (metrics flushes, cache sweeps) inside libraries and CLIs.</li><li><b><code>ref()</code></b> undoes it; <b><code>hasRef()</code></b> tells you the current state. Timers are ref’d by default.</li><li><b><code>refresh()</code></b> restarts the countdown with the same delay and callback, reusing the same object. Perfect for <b>idle timeouts</b>: refresh on every message; if the messages stop, the timer finally fires. It also re-arms a timer whose callback already ran.</li></ul>',
          code: `// 1. unref(): "don't keep the process alive just for me".
const metrics = setInterval(() => console.log('flush metrics'), 60_000);
metrics.unref();                      // a CLI using this module can still exit
console.log('metrics hasRef:', metrics.hasRef());

// 2. refresh(): restart the countdown with the same delay & callback — an idle timeout.
const start = performance.now();
const idle = setTimeout(() => {
  console.log(\`idle timeout fired at ~\${Math.round((performance.now() - start) / 100) * 100} ms\`);
}, 300);

let messages = 0;
const feed = setInterval(() => {      // a client sends a message every 200 ms…
  messages++;
  idle.refresh();                     // …each message pushes the deadline back 300 ms
  if (messages === 3) clearInterval(feed);
}, 200);`,
          out: `metrics hasRef: false
idle timeout fired at ~900 ms
exit code: 0`,
          tip: '<code>refresh()</code> is cheaper than clearing and creating a new timer on every event — handy when a socket receives thousands of messages per second.',
        },
        {
          h: 'node:timers/promises',
          p: '<p>The promise-based timers are the modern way to wait in async code:</p><ul><li><code>setTimeout(ms, value?, options?)</code> resolves with <code>value</code> after <code>ms</code>.</li><li><code>setImmediate(value?, options?)</code> resolves in the next check phase.</li><li><code>setInterval(ms, value?, options?)</code> returns an <b>async iterator</b> that yields once per tick. Because <code>for await</code> runs the loop body before pulling the next value, iterations never overlap; <code>break</code> clears the interval.</li><li>All take <code>{ signal }</code> to abort (rejecting with an <code>AbortError</code>) and <code>{ ref: false }</code> to behave like an unref’d timer.</li></ul>',
          code: `import { setTimeout as sleep, setImmediate, setInterval } from 'node:timers/promises';

const value = await sleep(100, 'resolved value');      // resolves with the 2nd argument
console.log('sleep ->', value);

console.log('setImmediate ->', await setImmediate('next check phase'));

// setInterval as an async iterator: one iteration per tick, no overlap,
// because the loop body is awaited before the next value is pulled.
let n = 0;
for await (const startedAt of setInterval(100, Date.now())) {
  n++;
  console.log(\`poll #\${n} (+\${Math.round((Date.now() - startedAt) / 100) * 100} ms)\`);
  if (n === 3) break;                                   // break clears the interval
}

// Every timers/promises function takes { signal } (and { ref }).
const ac = new AbortController();
setTimeout(() => ac.abort(), 50);
try {
  await sleep(10_000, null, { signal: ac.signal });
} catch (err) {
  console.log('aborted sleep:', err.name, err.code);
}`,
          lang: 'mjs',
          out: `sleep -> resolved value
setImmediate -> next check phase
poll #1 (+100 ms)
poll #2 (+200 ms)
poll #3 (+300 ms)
aborted sleep: AbortError ABORT_ERR`,
          tip: 'Import with a rename to avoid shadowing the globals: <code>import { setTimeout as sleep } from \'node:timers/promises\'</code>.',
        },
        {
          h: 'Clearing timers (and debouncing)',
          p: '<p><code>clearTimeout</code>, <code>clearInterval</code> and <code>clearImmediate</code> cancel a timer that hasn’t fired yet. They are safe to call with <code>undefined</code>, <code>null</code>, or a timer that already fired — they just do nothing — which makes patterns like <b>debounce</b> very short.</p><p>The more important habit: <b>clear every timer you no longer need</b>. A forgotten timeout still fires later (running code against stale state) and keeps the process alive until it does — a common reason a script “hangs” for 30 seconds before exiting.</p>',
          code: `// Debounce: rebuild the search index once, 200 ms after the LAST change.
function debounce(fn, ms) {
  let timer;                                   // undefined at first
  return (...args) => {
    clearTimeout(timer);                       // clearing undefined/finished timers is a safe no-op
    timer = setTimeout(() => fn(...args), ms);
  };
}

const rebuildIndex = debounce((reason) => console.log('rebuilding index after:', reason), 200);

rebuildIndex('product 1 edited');
setTimeout(() => rebuildIndex('product 2 edited'), 50);
setTimeout(() => rebuildIndex('product 3 edited'), 100);   // only this one survives

// A timeout you no longer need (the reply arrived first) must be cleared,
// or it fires anyway and keeps the process alive until it does.
const giveUp = setTimeout(() => console.log('never printed'), 5_000);
setTimeout(() => { clearTimeout(giveUp); console.log('reply arrived, timeout cleared'); }, 20);`,
          out: `reply arrived, timeout cleared
rebuilding index after: product 3 edited`,
          tip: 'A <code>Timeout</code> also implements <code>Symbol.dispose</code>, so it can be cleaned up with explicit resource management, but plain <code>clearTimeout</code> in a <code>finally</code> is the most portable habit.',
        },
        {
          h: 'Timers and the event loop phases',
          p: '<p>Expired timers run in the <b>timers</b> phase at the start of each loop iteration; <code>setImmediate</code> callbacks run in the <b>check</b> phase, right after the <b>poll</b> phase where I/O callbacks run. After <b>each</b> callback, Node drains the <code>process.nextTick</code> queue and then the promise microtask queue before running the next callback.</p><p>That gives one guaranteed ordering: <b>inside an I/O callback</b>, <code>setImmediate</code> always runs before <code>setTimeout(fn, 0)</code>, because the check phase comes before the loop wraps around to timers. From the <b>main module</b>, the order of those two is <b>not deterministic</b>: it depends on whether 1 ms has already passed when the loop starts (in one test, 28 out of 30 runs printed “immediate” first).</p>',
          code: `const fs = require('node:fs');

fs.readFile(__filename, () => {            // we are now in the POLL phase (I/O callback)
  setTimeout(() => console.log('3. setTimeout 0  (timers phase, NEXT loop turn)'), 0);
  setImmediate(() => console.log('2. setImmediate  (check phase, right after poll)'));
  process.nextTick(() => console.log('1a. nextTick    (before the loop moves on)'));
  Promise.resolve().then(() => console.log('1b. promise     (microtask, after nextTick)'));
});`,
          out: `1a. nextTick    (before the loop moves on)
1b. promise     (microtask, after nextTick)
2. setImmediate  (check phase, right after poll)
3. setTimeout 0  (timers phase, NEXT loop turn)`,
          tip: 'Need “run this after the current I/O, before any timers”? Use <code>setImmediate</code>. Need “run this before anything else async”? Use <code>queueMicrotask</code> (or <code>process.nextTick</code>, sparingly).',
        },
      ],
      gotchas: [
        'In Node, <code>setTimeout</code> returns a <code>Timeout</code> object, not a number. Code that does arithmetic on it or serialises it as an id breaks.',
        '<code>setTimeout(fn, 0)</code> is really 1 ms, and its order relative to <code>setImmediate</code> from the main module is not guaranteed.',
        'Delays above 2,147,483,647 ms (~24.8 days) overflow to 1 ms and fire almost immediately, with only a warning.',
        '<code>setInterval</code> with an async callback doesn’t wait for the previous run: slow jobs overlap. Use recursive <code>setTimeout</code> or <code>for await</code> over <code>timers/promises</code> <code>setInterval</code>.',
        'An unref’d timer doesn’t fire if the process has nothing else to do — it simply exits.',
        'With a regular <code>function</code> callback, <code>this</code> inside a timer callback is the <code>Timeout</code> object, not the object you scheduled from. Use an arrow function.',
        'A busy event loop delays every timer. Timers fired late are a symptom of blocking code, not a timer bug.',
      ],
      tryit: [
        {
          task: 'Write <code>setLongTimeout(fn, ms)</code> that supports delays longer than 2³¹−1 ms by chaining shorter timers, and returns an object with a <code>clear()</code> method.',
          sol: `const MAX = 2 ** 31 - 1;

function setLongTimeout(fn, ms) {
  let timer;
  const handle = { clear: () => clearTimeout(timer) };
  (function schedule(remaining) {
    if (remaining > MAX) {
      timer = setTimeout(() => schedule(remaining - MAX), MAX);
    } else {
      timer = setTimeout(fn, remaining);
    }
  })(ms);
  return handle;
}

const t = setLongTimeout(() => console.log('30 days later'), 30 * 24 * 3600 * 1000);`,
        },
        {
          task: 'Write <code>startHeartbeat(sendPing, gapMs)</code> using recursive <code>setTimeout</code>. It must never overlap pings (which are async), keep going even if one ping rejects, and return a <code>stop()</code> function.',
          sol: `function startHeartbeat(sendPing, gapMs) {
  let timer;
  let stopped = false;
  async function beat() {
    try {
      await sendPing();
    } catch (err) {
      console.warn('ping failed:', err.message);
    }
    if (!stopped) timer = setTimeout(beat, gapMs);
  }
  timer = setTimeout(beat, gapMs);
  return () => { stopped = true; clearTimeout(timer); };
}

const stop = startHeartbeat(() => fetch('http://localhost:3000/health'), 5_000);`,
        },
        {
          task: 'Poll a job-status endpoint every 500 ms using <code>setInterval</code> from <code>node:timers/promises</code> until the job is done, giving up after 10 seconds.',
          hint: 'Pass <code>{ signal: AbortSignal.timeout(10_000) }</code> to <code>setInterval</code>.',
          sol: `import { setInterval } from 'node:timers/promises';

async function waitForJob(id) {
  for await (const _ of setInterval(500, null, { signal: AbortSignal.timeout(10_000) })) {
    const res = await fetch(\`http://localhost:3000/jobs/\${id}\`);
    const job = await res.json();
    if (job.status === 'done') return job;
  }
}
// rejects with an AbortError (cause: TimeoutError) after 10 s`,
          lang: 'mjs',
        },
        {
          task: 'Close a TCP connection if the client sends nothing for 30 seconds, using one timer and <code>refresh()</code>.',
          sol: `const net = require('node:net');

net.createServer((socket) => {
  const idle = setTimeout(() => {
    console.log('idle for 30 s, closing');
    socket.destroy();
  }, 30_000);

  socket.on('data', () => idle.refresh());      // activity pushes the deadline back
  socket.on('close', () => clearTimeout(idle));
}).listen(4000);`,
        },
      ],
      quiz: [
        { q: 'What does <code>setTimeout(fn, 0)</code> return in Node?', opts: ['The number 0', 'A numeric timer id', 'A Timeout object', 'undefined'], a: 2, why: 'Node’s timers return <code>Timeout</code> objects with methods like <code>unref()</code> and <code>refresh()</code>. (They do convert to a numeric id with <code>+t</code>.)' },
        { q: 'What happens with <code>setTimeout(renewToken, 30 * 24 * 60 * 60 * 1000)</code> (30 days)?', opts: ['It fires in 30 days', 'It throws a RangeError', 'It prints a TimeoutOverflowWarning and fires after ~1 ms', 'It is silently ignored'], a: 2, why: 'The delay exceeds 2³¹−1 ms, so Node warns and sets it to 1 ms.' },
        { q: 'A 100 ms timer fires after 400 ms. The most likely cause?', opts: ['A bug in libuv', 'Synchronous work blocked the event loop', 'The timer was unref’d', 'Too many timers exist'], a: 1, why: 'Timers are minimum delays. If the thread is busy, expired timers wait until it is free.' },
        { q: 'A job run by <code>setInterval(job, 1000)</code> sometimes takes 3 s. What happens?', opts: ['setInterval waits for the job', 'New runs start while old ones are in flight, so runs overlap', 'The interval is cancelled', 'Node throws'], a: 1, why: '<code>setInterval</code> ignores the promise your callback returns. Use recursive <code>setTimeout</code> to make runs sequential.' },
        { q: 'What does <code>timer.unref()</code> do?', opts: ['Cancels the timer', 'Lets the process exit even if this timer is still pending', 'Makes the timer fire immediately', 'Removes it from the timers phase'], a: 1, why: 'An unref’d timer still fires if the process is alive anyway, but it no longer keeps the process alive by itself.' },
        { q: 'Inside an <code>fs.readFile</code> callback you call <code>setTimeout(a, 0)</code> and <code>setImmediate(b)</code>. Which runs first?', opts: ['a, always', 'b, always', 'It is random', 'Both at the same time'], a: 1, why: 'I/O callbacks run in the poll phase; the check phase (setImmediate) comes next, before the loop wraps around to the timers phase.' },
      ],
      keywords: ['Timeout object', 'Immediate', 'TimeoutOverflowWarning', 'minimum delay', 'event loop delay', 'recursive setTimeout', 'unref / ref', 'refresh()', 'node:timers/promises', 'debounce', 'timers phase', 'check phase'],
      docs: [
        ['Node.js — Timers', 'https://nodejs.org/api/timers.html'],
        ['Node.js — Timers Promises API', 'https://nodejs.org/api/timers.html#timers-promises-api'],
        ['Node.js — The event loop, timers and process.nextTick()', 'https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick'],
        ['MDN — setTimeout()', 'https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout'],
        ['libuv — Timer handle', 'https://docs.libuv.org/en/v1.x/timer.html'],
      ],
      related: ['event-loop', 'microtasks', 'cancellation', 'blocking-loop'],
    },

  ]);
})(window.SD);
