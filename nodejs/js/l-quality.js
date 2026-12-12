// Node.js lessons — 🧪 Testing, debugging & tooling (quality).
(function (SD) {
  'use strict';
  SD.ndAdd([

    // ───────────────────────────── testing ─────────────────────────────

    {
      id: 'testing',
      stage: 'quality',
      level: 1,
      e: '✅',
      title: 'The built-in test runner: node:test',
      one: 'Node ships a complete test runner — <code>node:test</code> plus <code>node:assert/strict</code> — with suites, hooks, mocks, fake timers, watch mode, reporters and coverage, so a small project needs zero test dependencies.',
      why: 'Tests are what let you change code on a Friday without fear. Until recently, every Node project needed Jest or Mocha before writing a single test. Now <code>node --test</code> is built in, fast to start, works with ES modules and TypeScript out of the box on current Node, and has no config to maintain or dependencies to keep patched.',
      analogy: { e: '🧯', t: 'Tests are smoke detectors. You install them once, they cost almost nothing to run, and they shout the moment something starts burning — long before a customer smells smoke.' },
      sections: [
        {
          h: 'Your first test file',
          p: '<p>A test is a function you register with <code>test()</code> (or <code>it()</code>, an alias). Group related tests with <code>describe()</code>. If the function throws — or returns a promise that rejects — the test fails. <code>node:assert/strict</code> gives you assertions that compare with <code>===</code> semantics and pretty diffs.</p>',
          code: `// src/cart.js
export function cartTotal(items, { discount = 0 } = {}) {
  if (!Array.isArray(items)) throw new TypeError('items must be an array');
  if (discount > 0.5) throw new RangeError('discount too large');   // no test for this yet!
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  return Math.round(subtotal * (1 - discount) * 100) / 100;
}

// test/cart.test.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cartTotal } from '../src/cart.js';

describe('cartTotal', () => {
  it('adds price × qty for every item', () => {
    const items = [{ price: 10, qty: 2 }, { price: 5.5, qty: 1 }];
    assert.equal(cartTotal(items), 25.5);
  });

  it('applies a discount', () => {
    assert.equal(cartTotal([{ price: 100, qty: 1 }], { discount: 0.2 }), 80);
  });

  it('returns 0 for an empty cart', () => {
    assert.equal(cartTotal([]), 0);
  });

  it('rejects bad input', () => {
    assert.throws(() => cartTotal('nope'), { name: 'TypeError', message: /must be an array/ });
  });
});

// shell: node --test`,
          lang: 'mjs',
          out: `▶ cartTotal
  ✔ adds price × qty for every item (0.383083ms)
  ✔ applies a discount (0.132292ms)
  ✔ returns 0 for an empty cart (0.078959ms)
  ✔ rejects bad input (0.393208ms)
✔ cartTotal (2.388125ms)
ℹ tests 4
ℹ suites 1
ℹ pass 4
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 52.251042`,
          tip: 'Put <code>"test": "node --test"</code> in <code>package.json</code> so <code>npm test</code> works everywhere. The process exits with code <b>1</b> if any test fails, which is what CI needs.',
        },
        {
          h: 'Assertions you’ll actually use',
          p: '<ul><li><code>assert.equal(a, b)</code> — strict equality (<code>===</code>, with <code>NaN</code> equal to itself) in strict mode.</li><li><code>assert.deepEqual(a, b)</code> — compares objects/arrays recursively, including types and prototypes in strict mode.</li><li><code>assert.ok(value)</code> — truthy.</li><li><code>assert.match(str, /re/)</code> — string matches a regex.</li><li><code>assert.throws(fn, expected)</code> / <code>await assert.rejects(promise, expected)</code> — expected can be an error class, a regex, or an object of properties to match.</li><li><code>assert.partialDeepStrictEqual(actual, expected)</code> — only checks the keys you list (newer Node versions).</li></ul><p>Always import from <code>node:assert/strict</code>. The legacy non-strict mode uses <code>==</code>, so <code>assert.equal(1, \'1\')</code> passes — a classic false green. When an assertion fails you get a readable diff:</p>',
          code: `import { test } from 'node:test';           // test/invoice.test.js
import assert from 'node:assert/strict';
test('builds the invoice', () => {
  const invoice = { id: 7, total: 25.5, currency: 'USD' };
  assert.deepEqual(invoice, { id: 7, total: 25.5, currency: 'EUR' });
});`,
          lang: 'mjs',
          out: `✖ failing tests:

test at test/invoice.test.js:3:1
✖ builds the invoice (1.234417ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  + actual - expected
  
    {
  +   currency: 'USD',
  -   currency: 'EUR',
      id: 7,
      total: 25.5
    }`,
          tip: 'Output of <code>node --test test/invoice.test.js</code>, trimmed: above this block the runner prints the usual summary counts, and below it the stack trace and the raw <code>actual</code>/<code>expected</code> values. The process exits with code 1.',
        },
        {
          h: 'Async tests, subtests, skip, todo and only',
          p: '<p>Make the test function <code>async</code> and <code>await</code> inside it — the runner waits for the promise. Forgetting <code>await</code> on an assertion like <code>assert.rejects</code> is the #1 way to write a test that can never fail.</p><ul><li><code>test.skip(\'…\')</code> / <code>{ skip: true }</code> — don’t run it, report it as skipped.</li><li><code>test.todo(\'…\')</code> — a reminder; it runs if it has a body, but failures don’t fail the suite.</li><li><code>test.only(\'…\')</code> — focus on the marked tests. Running the file directly (<code>node test/users.test.js</code>) respects it; under <code>node --test</code> you must add <code>--test-only</code>, otherwise everything runs (with a hint in the output).</li><li><code>t.test(\'…\')</code> — subtests inside a test; await them.</li><li><code>{ timeout: 5000 }</code> — fail a test that hangs instead of hanging CI.</li></ul>',
          code: `// test/users.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';

const repo = { async findUser(id) { throw new Error('real DB!'); } };
async function greeting(id) { const u = await repo.findUser(id); return \`Hi \${u.name}\`; }

test('mocks a method for one test', async (t) => {
  const spy = t.mock.method(repo, 'findUser', async (id) => ({ id, name: 'Ada' }));
  assert.equal(await greeting(1), 'Hi Ada');
  assert.equal(spy.mock.callCount(), 1);
});                                   // t.mock restores repo.findUser after the test

test('rejections must be awaited', async () => {
  await assert.rejects(repo.findUser(1), /real DB/);
});

test.todo('handles refunds');
test.skip('slow export', () => {});`,
          lang: 'mjs',
          out: `✔ mocks a method for one test (0.571584ms)
✔ rejections must be awaited (0.23ms)
✔ handles refunds (0.04875ms) # TODO
﹣ slow export (0.044584ms) # SKIP
ℹ tests 4
ℹ suites 0
ℹ pass 2
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 1
ℹ duration_ms 47.21625`,
        },
        {
          h: 'Hooks: before, after, beforeEach, afterEach',
          p: '<p>Hooks set up and tear down shared state: <code>before</code>/<code>after</code> run once per <code>describe</code> block; <code>beforeEach</code>/<code>afterEach</code> run around every test inside it. Hooks can be <code>async</code>. Typical uses: start a test server or DB connection in <code>before</code>, reset tables in <code>beforeEach</code>, close everything in <code>after</code> so the process can exit.</p>',
          code: `// test/hooks.test.js — lifecycle order
import { describe, it, before, after, beforeEach, afterEach } from 'node:test';

describe('orders API', () => {
  before(() => console.log('before: start test DB'));
  beforeEach(() => console.log('  beforeEach: seed rows'));
  afterEach(() => console.log('  afterEach: truncate tables'));
  after(() => console.log('after: stop test DB'));

  it('lists orders', () => console.log('    test: lists orders'));
  it('creates an order', () => console.log('    test: creates an order'));
});`,
          lang: 'mjs',
          out: `before: start test DB
  beforeEach: seed rows
    test: lists orders
  afterEach: truncate tables
  beforeEach: seed rows
    test: creates an order
  afterEach: truncate tables
after: stop test DB
▶ orders API
  ✔ lists orders (0.403209ms)
  ✔ creates an order (0.654792ms)
✔ orders API (2.205875ms)
ℹ tests 2
ℹ suites 1
ℹ pass 2
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 49.5485`,
          tip: 'If <code>node --test</code> “hangs” after all tests pass, something is still open — a DB pool, a server, an interval. Close it in an <code>after</code> hook.',
        },
        {
          h: 'Mocks and fake timers',
          p: '<ul><li><code>mock.fn(impl?)</code> — a fake function that records every call: <code>fn.mock.callCount()</code>, <code>fn.mock.calls[i].arguments</code>, <code>.result</code>.</li><li><code>t.mock.method(obj, \'name\', impl)</code> — replace a method for the duration of one test (restored automatically).</li><li><code>t.mock.timers.enable({ apis: [\'setTimeout\', \'Date\'] })</code> + <code>tick(ms)</code> — a fake clock, so a 30-minute debounce test runs in microseconds.</li><li><code>mock.module()</code> — replace a whole module’s exports. Still <b>experimental</b> and behind <code>--experimental-test-module-mocks</code>; its option names have changed between releases, so check the docs for your version. Passing dependencies in as parameters (as below) is often simpler.</li></ul>',
          code: `// src/notify.js
export async function sendWelcome(user, mailer) {
  if (!user.email) return false;
  await mailer.send({ to: user.email, template: 'welcome', name: user.name });
  return true;
}
export function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

// test/notify.test.js
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { sendWelcome, debounce } from '../src/notify.js';

test('sends a welcome email', async () => {
  const mailer = { send: mock.fn(async () => ({ id: 'msg_1' })) };   // fake async function
  const ok = await sendWelcome({ name: 'Ada', email: 'ada@example.com' }, mailer);

  assert.equal(ok, true);
  assert.equal(mailer.send.mock.callCount(), 1);
  assert.deepEqual(mailer.send.mock.calls[0].arguments, [
    { to: 'ada@example.com', template: 'welcome', name: 'Ada' },
  ]);
});

test('debounce fires once after the quiet period', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });   // fake clock, auto-reset after this test
  const save = t.mock.fn();
  const debounced = debounce(save, 300);

  debounced('a'); debounced('b'); debounced('c');
  t.mock.timers.tick(299);
  assert.equal(save.mock.callCount(), 0);           // not yet
  t.mock.timers.tick(1);
  assert.equal(save.mock.callCount(), 1);
  assert.deepEqual(save.mock.calls[0].arguments, ['c']);  // only the last call wins
});`,
          lang: 'mjs',
        },
        {
          h: 'Running tests: discovery, watch, filters, reporters',
          p: '<p><code>node --test</code> with no arguments searches the current directory (skipping <code>node_modules</code>) for files that look like tests: anything in a <code>test/</code> folder, and files named <code>*.test.*</code>, <code>*-test.*</code>, <code>*_test.*</code>, <code>test-*.*</code> or <code>test.*</code> with a <code>.js</code>/<code>.cjs</code>/<code>.mjs</code> extension — and <code>.ts</code>/<code>.mts</code>/<code>.cts</code> too on Node versions that run TypeScript natively. Each test file runs in its own child process by default, so files can’t leak state into each other.</p>',
          code: `node --test                                  # discover and run everything
node --test "src/**/*.test.js"               # explicit glob (quote it!)
node --test --watch                          # re-run on file changes
node --test --test-name-pattern="discount"   # only tests whose name matches
node --test --test-reporter=dot              # spec (default on a TTY), tap, dot, junit, lcov
node --test --test-reporter=junit --test-reporter-destination=report.xml   # for CI dashboards
node --test --test-concurrency=1             # run files one at a time (shared DB, etc.)`,
          lang: 'sh',
        },
        {
          h: 'Coverage',
          p: '<p>Add <code>--experimental-test-coverage</code> to get line, branch and function coverage of the files your tests load. The flag is still marked experimental in Node 24 but works well; you can also enforce minimums with <code>--test-coverage-lines=80</code> (and <code>-branches</code>, <code>-functions</code>) and limit files with <code>--test-coverage-include</code>/<code>--test-coverage-exclude</code>. Running it on the cart tests above:</p>',
          code: `node --test --experimental-test-coverage`,
          lang: 'sh',
          out: `ℹ start of coverage report
ℹ ----------------------------------------------------------
ℹ file      | line % | branch % | funcs % | uncovered lines
ℹ ----------------------------------------------------------
ℹ src       |        |          |         |
ℹ  cart.js  | 100.00 |    85.71 |  100.00 |
ℹ ----------------------------------------------------------
ℹ all files | 100.00 |    85.71 |  100.00 |
ℹ ----------------------------------------------------------
ℹ end of coverage report`,
          tip: 'Line coverage says 100%, yet the “discount too large” branch was never tested: the <code>if</code> and the <code>throw</code> sit on one line. <b>Branch</b> coverage caught it. Coverage shows what you didn’t test; it can’t prove what you did test is correct.',
        },
        {
          h: 'Snapshot tests',
          p: '<p><code>t.assert.snapshot(value)</code> serialises a value and compares it with a stored copy in a <code>&lt;test-file&gt;.snapshot</code> file next to the test. The first time (or when you mean to change the output) run with <code>--test-update-snapshots</code> to write it; afterwards any change fails the test. Snapshots were experimental at first and need no flag in Node 24.</p>',
          code: `// test/receipt.test.js
import { test } from 'node:test';
test('renders the receipt', (t) => {
  t.assert.snapshot({ id: 7, lines: ['2 × Mug', '1 × Tea'], total: 25.5 });
});

// node --test --test-update-snapshots   → writes test/receipt.test.js.snapshot
// node --test                           → compares against it from now on`,
          lang: 'mjs',
          tip: 'Snapshots are great for big, stable outputs (rendered HTML, CLI help, API response shapes) and terrible for anything with timestamps or random ids. Review snapshot diffs in code review like any other change.',
        },
      ],
      gotchas: [
        'Import <code>node:assert/strict</code>, not <code>node:assert</code>: the legacy mode compares with <code>==</code>, so <code>assert.equal(1, \'1\')</code> passes.',
        'A missing <code>await</code> before <code>assert.rejects(...)</code> or before an async call means the test finishes before the check runs — it can never fail.',
        'Open handles (servers, DB pools, intervals) keep the test process alive. Close them in <code>after</code> hooks.',
        'Quote globs: <code>node --test "**/*.test.js"</code>. Unquoted, your shell expands them first and may miss nested folders.',
        'Each file runs in its own process by default, but tests <b>inside</b> one file share module state. Reset it in <code>beforeEach</code>.',
        'Coverage numbers only cover files your tests import. A module no test loads doesn’t appear at all unless you use <code>--test-coverage-include</code>.',
      ],
      tryit: [
        { task: 'Write tests for a <code>slugify(title)</code> function: lowercase, spaces → dashes, strip punctuation, and throw a <code>TypeError</code> for non-strings.', sol: `import { test } from 'node:test';
import assert from 'node:assert/strict';

function slugify(title) {
  if (typeof title !== 'string') throw new TypeError('title must be a string');
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

test('slugify', async (t) => {
  await t.test('lowercases and dashes', () => assert.equal(slugify('Hello World'), 'hello-world'));
  await t.test('strips punctuation', () => assert.equal(slugify('Node.js, Simply!'), 'node-js-simply'));
  await t.test('rejects non-strings', () => assert.throws(() => slugify(42), TypeError));
});`, lang: 'mjs' },
        { task: 'Test an async <code>fetchUser(id, http)</code> that calls <code>http.get(\'/users/\' + id)</code>, using <code>mock.fn</code> for <code>http.get</code>. Assert the URL and the returned name.', sol: `import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

async function fetchUser(id, http) {
  const res = await http.get('/users/' + id);
  return res.name;
}

test('fetchUser calls the right URL', async () => {
  const http = { get: mock.fn(async () => ({ name: 'Ada' })) };
  assert.equal(await fetchUser(7, http), 'Ada');
  assert.deepEqual(http.get.mock.calls[0].arguments, ['/users/7']);
});`, lang: 'mjs' },
        { task: 'Use fake timers to test a <code>retryAfter(fn, ms)</code> helper that calls <code>fn</code> once after <code>ms</code>, without actually waiting.', sol: `import { test } from 'node:test';
import assert from 'node:assert/strict';

const retryAfter = (fn, ms) => setTimeout(fn, ms);

test('retries after 5 s', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const fn = t.mock.fn();
  retryAfter(fn, 5000);
  t.mock.timers.tick(4999);
  assert.equal(fn.mock.callCount(), 0);
  t.mock.timers.tick(1);
  assert.equal(fn.mock.callCount(), 1);
});`, lang: 'mjs' },
        { task: 'Add <code>test</code>, <code>test:watch</code> and <code>test:coverage</code> scripts to <code>package.json</code>, with a branch coverage minimum of 80%.', sol: `{
  "scripts": {
    "test": "node --test",
    "test:watch": "node --test --watch",
    "test:coverage": "node --test --experimental-test-coverage --test-coverage-branches=80"
  }
}`, lang: 'json' },
      ],
      quiz: [
        { q: 'Which import gives you assertions that compare with <code>===</code>?', opts: ['node:assert', 'node:test/assert', 'chai', 'node:assert/strict'], a: 3, why: 'assert/strict uses strict equality and strict deep equality. Legacy assert uses == for equal().' },
        { q: 'This test passes even though <code>save()</code> resolves fine: <code>test(\'x\', () => { assert.rejects(save()); })</code>. Why?', opts: ['The returned promise from assert.rejects is not awaited or returned, so the test ends before it settles', 'assert.rejects is synchronous', 'node:test ignores async functions', 'save() is mocked'], a: 0, why: 'assert.rejects returns a promise. Without await/return, the test function finishes immediately and the failure is lost or reported elsewhere.' },
        { q: 'With no arguments, which file would <code>node --test</code> NOT pick up?', opts: ['src/cart.test.js', 'src/helpers.js', 'test/api.js', 'lib/x_test.mjs'], a: 1, why: 'Files in test/ folders and names like *.test.*, *_test.*, *-test.*, test-*.* are discovered. A plain helpers.js outside test/ is not.' },
        { q: 'What does <code>t.mock.timers.tick(1000)</code> do?', opts: ['Sleeps for one second', 'Sets a 1 s test timeout', 'Measures how long the test took', 'Advances the fake clock by 1000 ms and runs timers that became due'], a: 3, why: 'With mock timers enabled, tick() moves fake time forward synchronously and fires any due callbacks.' },
        { q: 'Coverage shows 100% lines but 85% branches. What does that tell you?', opts: ['The report is broken', 'Tests are too slow', 'Some conditional paths (like one side of an if on a single line) never ran', 'All behaviour is tested'], a: 2, why: 'Branch coverage tracks each side of conditionals; a line can execute without every branch on it being taken.' },
        { q: 'How do you create or refresh snapshot files for <code>t.assert.snapshot</code>?', opts: ['Run with --test-update-snapshots', 'Delete the test', 'Run with --watch', 'Snapshots update automatically on every run'], a: 0, why: '--test-update-snapshots writes the current values; normal runs compare against them.' },
      ],
      keywords: ['node:test', 'node --test', 'describe / it', 'assert/strict', 'deepEqual', 'assert.rejects', 'hooks', 'mock.fn', 'mock timers', 'test reporter', 'coverage', 'snapshot'],
      docs: [
        ['Test runner (node:test)', 'https://nodejs.org/api/test.html'],
        ['Assert (node:assert)', 'https://nodejs.org/api/assert.html'],
        ['Running tests from the command line', 'https://nodejs.org/api/test.html#running-tests-from-the-command-line'],
        ['Collecting code coverage', 'https://nodejs.org/api/test.html#collecting-code-coverage'],
      ],
      related: ['testing-frameworks', 'debugging', 'typescript', 'async-errors'],
    },

    // ───────────────────────────── testing-frameworks ─────────────────────────────

    {
      id: 'testing-frameworks',
      stage: 'quality',
      level: 2,
      e: '🧪',
      title: 'Vitest, Jest and testing real APIs',
      one: 'Vitest and Jest add batteries (module mocking, rich matchers, UI, huge ecosystems) on top of the basics; combine them with HTTP-level tests (supertest, <code>app.inject</code>) and real databases (Testcontainers) for tests you can trust.',
      why: 'Unit tests with everything mocked can all pass while the app is broken — wrong SQL, a missing middleware, a JSON field renamed. Most real bugs live at the seams: HTTP, database, serialization. Knowing how to test through those seams, quickly and without flakiness, is what separates a test suite people trust from one they rerun until it’s green.',
      analogy: { e: '✈️', t: 'Unit tests check each instrument on the bench. Integration tests check the instruments wired into the cockpit. End-to-end tests are a test flight. You need lots of the first, a good number of the second, and a few of the last — not the other way round.' },
      sections: [
        {
          h: 'Which runner?',
          p: '<table class="cmp-table"><tr><th></th><th><code>node:test</code></th><th>Vitest</th><th>Jest</th></tr><tr><td>Install</td><td>Built in</td><td><code>npm i -D vitest</code></td><td><code>npm i -D jest</code> (+ Babel/ts-jest for TS)</td></tr><tr><td>ESM &amp; TypeScript</td><td>Native (TS via type stripping)</td><td>First-class, via Vite’s transformer</td><td>ESM support still marked experimental; TS needs a transformer</td></tr><tr><td>Module mocking</td><td>Experimental <code>mock.module</code></td><td><code>vi.mock()</code>, mature</td><td><code>jest.mock()</code>, mature for CJS</td></tr><tr><td>API</td><td><code>test</code>, <code>assert</code></td><td>Jest-compatible <code>expect</code>, <code>vi.*</code></td><td><code>expect</code>, <code>jest.*</code></td></tr><tr><td>Sweet spot</td><td>Libraries, small services, zero deps</td><td><b>New ESM/TS projects</b>, monorepos, front+back</td><td>Existing Jest codebases, React Native</td></tr></table><p>Vitest’s API is almost identical to Jest’s, so moving between them is mostly search-and-replace of <code>jest.</code> → <code>vi.</code>.</p>',
        },
        {
          h: 'Vitest: mocking a module',
          p: '<p><code>vi.mock(path, factory)</code> replaces a module for every importer in that test file. Vitest <b>hoists</b> <code>vi.mock</code> calls above your imports, so the code under test gets the fake even though the import line comes first. <code>vi.mocked()</code> is a typed helper for TS.</p>',
          code: `// src/rates.js — calls a real external API in production
export async function getRate(from, to) {
  const res = await fetch(\`https://api.example.com/rates?from=\${from}&to=\${to}\`);
  return (await res.json()).rate;
}

// src/checkout.js
import { getRate } from './rates.js';
export async function priceIn(currency, usd) {
  if (currency === 'USD') return usd;
  const rate = await getRate('USD', currency);
  return Math.round(usd * rate * 100) / 100;
}

// test/checkout.test.js — run with: npx vitest
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { priceIn } from '../src/checkout.js';
import { getRate } from '../src/rates.js';

vi.mock('../src/rates.js', () => ({ getRate: vi.fn() }));   // hoisted above the imports

describe('priceIn', () => {
  beforeEach(() => vi.mocked(getRate).mockReset());

  it('converts using the current rate', async () => {
    vi.mocked(getRate).mockResolvedValue(0.5);
    await expect(priceIn('EUR', 20)).resolves.toBe(10);
    expect(getRate).toHaveBeenCalledWith('USD', 'EUR');
  });

  it('skips the API for USD', async () => {
    expect(await priceIn('USD', 20)).toBe(20);
    expect(getRate).not.toHaveBeenCalled();
  });
});`,
          lang: 'mjs',
          tip: '<code>npx vitest</code> starts watch mode locally; <code>vitest run</code> runs once (use it in CI and in <code>"test"</code> scripts). In Jest, the same idea is <code>jest.mock()</code> for CommonJS; for native ESM Jest needs <code>jest.unstable_mockModule()</code> plus a dynamic <code>import()</code>.',
        },
        {
          h: 'Fake timers and fake dates',
          p: '<p>Code that depends on time (expiry, retries, debouncing, “created 5 minutes ago”) should never make tests actually wait. Both runners can replace <code>setTimeout</code>, <code>setInterval</code> and <code>Date</code>:</p>',
          code: `// test/session.test.js
import { it, expect, vi, afterEach } from 'vitest';

function createSession(ttlMs) {
  const expiresAt = Date.now() + ttlMs;
  return { isExpired: () => Date.now() >= expiresAt };
}

afterEach(() => vi.useRealTimers());          // never leak fake time into other tests

it('expires after 30 minutes', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-01T09:00:00Z'));
  const s = createSession(30 * 60_000);
  vi.advanceTimersByTime(29 * 60_000);
  expect(s.isExpired()).toBe(false);
  vi.advanceTimersByTime(60_000);
  expect(s.isExpired()).toBe(true);
});`,
          lang: 'mjs',
          tip: 'Jest equivalents: <code>jest.useFakeTimers()</code>, <code>jest.setSystemTime()</code>, <code>jest.advanceTimersByTime()</code>.',
        },
        {
          h: 'Testing HTTP APIs: supertest and app.inject',
          p: '<p>Test your API the way clients use it — real routing, middleware, validation and JSON — but without deploying anything. The trick is to <b>export the app without calling <code>listen()</code></b>, so tests can drive it directly.</p><ul><li><b>Express</b> (or any Node HTTP handler): <b>supertest</b> starts the app on an ephemeral port per request and gives you a fluent API.</li><li><b>Fastify</b>: <code>app.inject()</code> fakes an HTTP request in-process — no socket at all, very fast.</li></ul>',
          code: `// src/app.js — export the app WITHOUT calling listen()
import express from 'express';
export const app = express();
app.use(express.json());

const users = new Map();
app.post('/users', (req, res) => {
  const { email } = req.body ?? {};
  if (!email?.includes('@')) return res.status(400).json({ error: 'invalid email' });
  const user = { id: users.size + 1, email };
  users.set(user.id, user);
  res.status(201).json(user);
});

// test/app.test.js  (npm i -D supertest)
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';

describe('POST /users', () => {
  it('creates a user', async () => {
    const res = await request(app).post('/users').send({ email: 'ada@example.com' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ id: expect.any(Number), email: 'ada@example.com' });
  });

  it('rejects a bad email', async () => {
    await request(app).post('/users').send({ email: 'nope' }).expect(400, { error: 'invalid email' });
  });
});

// Fastify: no socket needed
//   const app = buildApp();                       // returns Fastify(), routes registered
//   const res = await app.inject({ method: 'GET', url: '/health' });
//   expect(res.statusCode).toBe(200); expect(res.json()).toEqual({ status: 'ok' });
//   await app.close();`,
          lang: 'mjs',
        },
        {
          h: 'The test pyramid',
          p: '<ul><li><b>Unit tests</b> (most): one function or class, dependencies faked. Milliseconds each. Great for business rules, parsing, calculations.</li><li><b>Integration tests</b> (a healthy middle): your code plus real collaborators — HTTP layer + a real database, a real Redis, the real file system. Hundreds of ms each. These catch wrong SQL, missing indexes on unique constraints, broken migrations, serialization bugs.</li><li><b>End-to-end tests</b> (few): the deployed system through its public interface (a browser with Playwright, or HTTP against staging). Slow and brittle, but they prove the whole thing works.</li></ul><p>For a typical Node API, a common sweet spot is “<b>mostly integration tests at the HTTP level against a real database</b>, plus unit tests for tricky logic”. Mocking the database in every test hides the bugs that actually reach production.</p>',
        },
        {
          h: 'Real databases in tests: Testcontainers or docker compose',
          p: '<p><b>Testcontainers</b> starts throwaway Docker containers from your test code and tears them down afterwards — each run gets a clean Postgres/Redis/Kafka of the exact version you run in production. Alternatively, a <code>docker compose</code> file started before the test run (locally and in CI) works well and is simpler to debug.</p>',
          code: `// test/global-setup.js — one Postgres for the whole test run
// npm i -D @testcontainers/postgresql   (needs Docker running)
import { PostgreSqlContainer } from '@testcontainers/postgresql';

let container;
export async function setup() {
  container = await new PostgreSqlContainer('postgres:17').start();
  process.env.DATABASE_URL = container.getConnectionUri();   // your app reads this
  // run migrations here, e.g. await migrate(process.env.DATABASE_URL)
}
export async function teardown() {
  await container?.stop();
}

// vitest.config.js
//   import { defineConfig } from 'vitest/config';
//   export default defineConfig({ test: { globalSetup: ['./test/global-setup.js'] } });`,
          lang: 'mjs',
          tip: '<p>Keep tests independent of each other’s data. Common patterns:</p><ul><li>wrap each test in a transaction and roll it back;</li><li>truncate tables in <code>beforeEach</code>;</li><li>give each test its own unique ids/emails (<code>crypto.randomUUID()</code>).</li></ul><p>Starting a container takes seconds, so start one per run (global setup), not one per test.</p>',
        },
        {
          h: 'Isolation and flaky tests',
          p: '<p>A <b>flaky</b> test passes and fails on the same code. Every flaky test teaches the team to ignore red builds. The usual causes and fixes:</p><table class="cmp-table"><tr><th>Cause</th><th>Fix</th></tr><tr><td>Shared state between tests (module-level arrays, DB rows)</td><td>Reset in <code>beforeEach</code>; unique data per test</td></tr><tr><td>Order dependence (test B relies on test A’s data)</td><td>Each test sets up what it needs; try running in random order</td></tr><tr><td>Real time: <code>sleep(100)</code> and hoping</td><td>Fake timers, or wait for the actual event/condition</td></tr><tr><td>Real network to third parties</td><td>Mock at the HTTP boundary (e.g. undici <code>MockAgent</code>, msw, nock)</td></tr><tr><td>Fixed ports (<code>listen(3000)</code>) clashing in parallel</td><td><code>listen(0)</code> for a random free port, or supertest / inject</td></tr><tr><td>Un-awaited promises leaking into the next test</td><td>Lint for floating promises; always <code>await</code></td></tr><tr><td>Timezone / locale differences between laptops and CI</td><td>Set <code>TZ=UTC</code> in the test script; fake <code>Date</code></td></tr></table>',
          tip: 'Quarantine, don’t ignore: if a test is flaky, fix it or delete it this week. A retry loop in CI just hides real race conditions that will eventually hit production.',
        },
      ],
      gotchas: [
        'Calling <code>app.listen()</code> at import time makes every test file start a server on the same port. Export the app; call <code>listen</code> only in your entry file.',
        'Vitest hoists <code>vi.mock()</code> to the top of the file — variables you define above it aren’t available inside the factory (use <code>vi.hoisted()</code> if you need them).',
        'Forgetting <code>vi.useRealTimers()</code> / <code>jest.useRealTimers()</code> leaks fake time into later tests, which then hang or fail strangely.',
        'Jest + native ESM still needs <code>node --experimental-vm-modules</code> and <code>jest.unstable_mockModule</code>. For ESM-first projects, Vitest or <code>node:test</code> is less friction.',
        'Mocking the database everywhere gives fast, green tests that miss wrong SQL and broken migrations. Test the data layer against a real database.',
        'Parallel test files sharing one database will collide unless each uses its own schema, database, or unique data.',
      ],
      tryit: [
        { task: 'Convert the <code>node:test</code> cart tests from the previous lesson to Vitest.', sol: `import { describe, it, expect } from 'vitest';
import { cartTotal } from '../src/cart.js';

describe('cartTotal', () => {
  it('adds price × qty', () => {
    expect(cartTotal([{ price: 10, qty: 2 }, { price: 5.5, qty: 1 }])).toBe(25.5);
  });
  it('rejects bad input', () => {
    expect(() => cartTotal('nope')).toThrow(TypeError);
  });
});`, lang: 'mjs' },
        { task: 'Write a supertest test for a <code>GET /health</code> route that must return <code>200</code> and <code>{ "status": "ok" }</code>, using <code>node:test</code> instead of Vitest.', sol: `import { test } from 'node:test';
import request from 'supertest';
import express from 'express';

const app = express();
app.get('/health', (req, res) => res.json({ status: 'ok' }));

test('GET /health', async () => {
  await request(app).get('/health').expect(200, { status: 'ok' });
});`, lang: 'mjs' },
        { task: 'Test a Fastify route with <code>app.inject()</code> and make sure the app is closed afterwards.', sol: `import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';

const app = Fastify();
app.get('/health', async () => ({ status: 'ok' }));
after(() => app.close());

test('GET /health', async () => {
  const res = await app.inject({ method: 'GET', url: '/health' });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json(), { status: 'ok' });
});`, lang: 'mjs' },
        { task: 'Write a <code>docker-compose.test.yml</code> with a Postgres 17 service on port 5433 and an <code>npm</code> script that starts it, runs tests, and stops it.', sol: `# docker-compose.test.yml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD: test
      POSTGRES_DB: app_test
    ports: ["5433:5432"]
    tmpfs: /var/lib/postgresql/data   # in-memory: fast, throwaway

# package.json script:
#   "test:int": "docker compose -f docker-compose.test.yml up -d --wait && DATABASE_URL=postgres://postgres:test@localhost:5433/app_test vitest run; docker compose -f docker-compose.test.yml down"`, lang: 'yaml' },
      ],
      quiz: [
        { q: 'You’re starting a new ESM + TypeScript Node service and want Jest-style APIs with module mocking. Most frictionless choice?', opts: ['Jest with Babel', 'Mocha + Sinon', 'Vitest', 'No tests until v1'], a: 2, why: 'Vitest handles ESM and TS natively, with a Jest-compatible API and mature vi.mock.' },
        { q: 'Why export an Express <code>app</code> without calling <code>listen()</code>?', opts: ['So tests can drive it with supertest (or a random port) without port clashes or a running server', 'listen() is deprecated', 'It makes the app faster', 'Express requires it'], a: 0, why: 'Tests import the app and supertest binds an ephemeral port per request; your entry file calls listen() in production.' },
        { q: 'What does Fastify’s <code>app.inject()</code> do?', opts: ['Injects dependencies', 'Adds a plugin', 'Starts a load test', 'Simulates an HTTP request in-process without opening a socket'], a: 3, why: 'inject (built on light-my-request) feeds a fake request through the full Fastify pipeline and returns the response.' },
        { q: 'Which test type most often catches a wrong SQL query?', opts: ['Unit test with a mocked repository', 'Integration test against a real database', 'Snapshot test', 'Lint rule'], a: 1, why: 'Only running the query against a real database proves it is valid and returns what you expect.' },
        { q: 'A test passes locally but fails in CI about 1 run in 10. Which is the <b>least</b> likely cause?', opts: ['Shared DB state between parallel test files', 'A fixed sleep() waiting for an async job', 'A pure function with deterministic input', 'Timezone differences'], a: 2, why: 'Deterministic pure functions don’t flake. Shared state, timing assumptions and environment differences are the classic causes.' },
        { q: 'What is the main benefit of Testcontainers?', opts: ['It mocks the database in memory', 'It speeds up unit tests', 'It replaces CI', 'It starts real, disposable service containers (e.g. Postgres) of the exact version you need, from test code'], a: 3, why: 'Testcontainers gives each run clean, real dependencies via Docker and cleans them up afterwards.' },
      ],
      keywords: ['Vitest', 'Jest', 'vi.mock', 'module mocking', 'fake timers', 'supertest', 'app.inject', 'test pyramid', 'integration test', 'Testcontainers', 'flaky test', 'test isolation'],
      docs: [
        ['Vitest guide', 'https://vitest.dev/guide/'],
        ['Vitest: mocking', 'https://vitest.dev/guide/mocking.html'],
        ['Jest: getting started', 'https://jestjs.io/docs/getting-started'],
        ['Jest: ECMAScript modules', 'https://jestjs.io/docs/ecmascript-modules'],
        ['Fastify: testing', 'https://fastify.dev/docs/latest/Guides/Testing/'],
        ['supertest', 'https://www.npmjs.com/package/supertest'],
        ['Testcontainers for Node.js', 'https://github.com/testcontainers/testcontainers-node'],
      ],
      related: ['testing', 'express', 'fastify', 'databases', 'rest-api'],
    },

    // ───────────────────────────── debugging ─────────────────────────────

    {
      id: 'debugging',
      stage: 'quality',
      level: 1,
      e: '🐞',
      title: 'Debugging Node.js',
      one: 'Go beyond <code>console.log</code>: use the right <code>console</code> helpers, pause code with <code>--inspect</code> in Chrome DevTools or VS Code, read async stack traces, turn on Node’s own debug logs, and find what keeps a process from exiting.',
      why: 'Debugging with print statements works until it doesn’t: a bug that only happens on the 500th request, a promise that never settles, a process that won’t exit in CI. A real debugger lets you stop time, inspect every variable and step through code — often turning an afternoon of guessing into five minutes.',
      analogy: { e: '🎬', t: '<code>console.log</code> is reading a film’s subtitles afterwards. A debugger is pausing the film, rewinding, and zooming in on any frame you like.' },
      sections: [
        {
          h: 'console beyond console.log',
          p: '<ul><li><code>console.table(rows, columns?)</code> — arrays of objects as a table.</li><li><code>console.dir(obj, { depth: null })</code> — print nested objects fully; <code>console.log</code> stops at depth 2 and shows <code>[Object]</code>.</li><li><code>console.time(label)</code> / <code>timeLog</code> / <code>timeEnd</code> — quick timing.</li><li><code>console.count(label)</code> — how many times did we get here?</li><li><code>console.assert(cond, msg)</code> — prints only when <code>cond</code> is falsy (doesn’t throw).</li><li><code>console.trace(msg)</code> — prints a stack trace: “who called this?”</li><li><code>console.error</code> / <code>console.warn</code> go to <b>stderr</b>; <code>log</code>/<code>info</code>/<code>table</code> go to stdout.</li></ul>',
          code: `// con.js — console beyond console.log
const orders = [
  { id: 101, customer: 'Ada', total: 25.5, status: 'paid' },
  { id: 102, customer: 'Linus', total: 9.99, status: 'pending' },
  { id: 103, customer: 'Grace', total: 120, status: 'paid' },
];
console.table(orders, ['customer', 'total']);   // pick columns

const config = { db: { primary: { host: 'db1', pool: { min: 2, max: 10 } } } };
console.log(config);                            // nested objects get cut off at depth 2
console.dir(config, { depth: null });           // show everything`,
          out: `┌─────────┬──────────┬───────┐
│ (index) │ customer │ total │
├─────────┼──────────┼───────┤
│ 0       │ 'Ada'    │ 25.5  │
│ 1       │ 'Linus'  │ 9.99  │
│ 2       │ 'Grace'  │ 120   │
└─────────┴──────────┴───────┘
{ db: { primary: { host: 'db1', pool: [Object] } } }
{
  db: { primary: { host: 'db1', pool: { min: 2, max: 10 } } }
}`,
          tip: '<code>console.log(\'%o\', obj)</code> and <code>util.inspect(obj, { depth: null, colors: true })</code> give you the same control. Remove debug logging before committing — or better, use a proper logger with levels.',
        },
        {
          h: 'The inspector: --inspect and --inspect-brk',
          p: '<p>Node has a built-in debugging server that speaks the Chrome DevTools Protocol.</p><ul><li><code>node --inspect app.js</code> — start normally and accept debugger connections on <code>127.0.0.1:9229</code>.</li><li><code>node --inspect-brk app.js</code> — also <b>pause on the first line</b>, so you can set breakpoints before anything runs (essential for short scripts and startup bugs).</li><li><code>node --inspect-wait app.js</code> — wait for a debugger to attach, then run without pausing (newer Node versions).</li><li>Then open <code>chrome://inspect</code> in Chrome (or Edge) and click <b>Open dedicated DevTools for Node</b>. You get Sources (breakpoints, stepping), Console (evaluate in the paused scope), Memory and Performance.</li><li>A <code>debugger;</code> statement in your code acts as a breakpoint — but only when a debugger is attached; otherwise it does nothing.</li></ul>',
          code: `node --inspect-brk src/server.js
# Debugger listening on ws://127.0.0.1:9229/1f3c…
# → open chrome://inspect, click "Open dedicated DevTools for Node"

# debug the test runner
node --inspect-brk --test test/cart.test.js

# attach to an already-running process (Linux/macOS): SIGUSR1 turns the inspector on
kill -USR1 <pid>`,
          lang: 'sh',
          tip: 'Never expose the inspector publicly (<code>--inspect=0.0.0.0</code>): anyone who connects can run arbitrary code in your process. To debug a remote server, keep the default <code>127.0.0.1</code> and use an SSH tunnel: <code>ssh -L 9229:localhost:9229 server</code>.',
        },
        {
          h: 'VS Code: launch.json, auto attach, debug terminal',
          p: '<p>VS Code’s built-in JavaScript debugger understands Node directly:</p><ul><li><b>JavaScript Debug Terminal</b> (Command Palette → “Debug: JavaScript Debug Terminal”) — any <code>node</code>, <code>npm run</code> or <code>npx</code> command you run in it is debugged automatically. The easiest option.</li><li><b>Auto Attach</b> (setting <code>debug.javascript.autoAttachFilter</code>, default “smart”) — attaches to processes started with <code>--inspect</code> from the integrated terminal.</li><li><b>launch.json</b> — saved, shareable configurations:</li></ul>',
          code: `// .vscode/launch.json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug server",
      "program": "\${workspaceFolder}/src/server.js",
      "runtimeArgs": ["--env-file=.env"],
      "skipFiles": ["<node_internals>/**"]
    },
    {
      "type": "node",
      "request": "launch",
      "name": "Debug current test file",
      "runtimeArgs": ["--test"],
      "program": "\${file}"
    },
    {
      "type": "node",
      "request": "attach",
      "name": "Attach to :9229",
      "port": 9229
    }
  ]
}`,
          lang: 'json',
          tip: '<code>skipFiles: ["&lt;node_internals&gt;/**"]</code> stops “Step Into” from wandering into Node’s own source. Add <code>"**/node_modules/**"</code> to skip dependencies too.',
        },
        {
          h: 'Breakpoints that don’t waste your time',
          p: '<ul><li><b>Conditional breakpoint</b> — right-click the gutter → “Add Conditional Breakpoint”, e.g. <code>order.id === 5821</code>. Pauses only for the one bad case among thousands of requests.</li><li><b>Hit count</b> — pause on the 500th time a line runs.</li><li><b>Logpoint</b> — prints a message (<code>user {user.id} total {total}</code>) without pausing and without editing code. Perfect for production-like runs where pausing would time out requests.</li><li><b>Pause on exceptions</b> — break where an error is thrown (caught or uncaught), before the stack unwinds.</li><li>While paused: inspect <b>Scope</b> variables, the <b>Call Stack</b> (including async frames), evaluate expressions in the console, and edit variables to test a theory.</li></ul>',
        },
        {
          h: 'Async stack traces',
          p: '<p>In callback-style code, stack traces used to stop at the event loop: you saw where the error was thrown, but not who started the operation. With <code>async</code>/<code>await</code>, V8 records the <b>await chain</b> and shows it as <code>at async …</code> frames — at no runtime cost.</p>',
          code: `// async-stack.mjs — V8 keeps the "await chain" in stack traces
async function loadUser(id) {
  await new Promise((r) => setTimeout(r, 10));     // pretend DB call
  throw new Error(\`user \${id} not found\`);
}
async function getProfile(id) { return await loadUser(id); }
async function handler() { await getProfile(42); }

handler().catch((err) => console.log(err.stack));`,
          lang: 'mjs',
          out: `Error: user 42 not found
    at loadUser (file:///app/async-stack.mjs:4:9)
    at async getProfile (file:///app/async-stack.mjs:6:40)
    at async handler (file:///app/async-stack.mjs:7:28)`,
          tip: 'The chain breaks when a promise is created without <code>await</code> (e.g. <code>.then()</code> chains or callbacks wrapped by hand). Another reason to prefer <code>await</code>. (Paths in the output above are shortened to <code>/app</code>.) Stack traces show 10 frames by default; raise it with <code>--stack-trace-limit=50</code> while debugging.',
        },
        {
          h: 'NODE_DEBUG and util.debuglog',
          p: '<p>Node’s own modules contain debug logging you can switch on with the <code>NODE_DEBUG</code> environment variable — e.g. <code>NODE_DEBUG=http,net</code> shows connection pooling, socket creation and keep-alive decisions; <code>NODE_DEBUG=fs</code>, <code>tls</code>, <code>module</code>, <code>timer</code> also exist. Many npm packages use the same idea with <code>DEBUG=express:*</code> (the <code>debug</code> package).</p><p><code>util.debuglog(section)</code> gives your own code the same switch: silent by default, printed to stderr (prefixed with the section and pid) when <code>NODE_DEBUG</code> includes it.</p>',
          code: `// dbg.cjs — your own NODE_DEBUG section
const util = require('node:util');
const debug = util.debuglog('billing');        // enabled by NODE_DEBUG=billing

function charge(orderId, cents) {
  debug('charging order %d: %d cents', orderId, cents);
  return { orderId, ok: true };
}
console.log(charge(101, 2550));

// $ node dbg.cjs                       → only the result
// $ NODE_DEBUG=billing node dbg.cjs    → debug line first`,
          out: `BILLING 91303: charging order 101: 2550 cents
{ orderId: 101, ok: true }`,
          tip: 'That output is the <code>NODE_DEBUG=billing</code> run; without it you only see the second line. The number after <code>BILLING</code> is the process id.',
        },
        {
          h: 'Why won’t my process exit?',
          p: '<p>A Node process stays alive while anything keeps the event loop busy: an open server or socket, a DB pool, a pending timer, an un-<code>unref</code>’d interval. In tests and CLI scripts, that looks like a hang. To find the culprit:</p><ul><li><code>process.getActiveResourcesInfo()</code> — the documented API. Returns the <b>types</b> of resources keeping the loop alive.</li><li><code>process._getActiveHandles()</code> — an old <b>undocumented internal</b>; it may change or vanish. Prefer the API above.</li><li><b>why-is-node-running</b> (npm) — prints each open handle <b>with the stack trace of where it was created</b>: <code>node --import why-is-node-running/include app.js</code>, then send <code>SIGUSR1</code> (or Ctrl-T on macOS).</li></ul>',
          code: `// hung.js — why won't my script exit?
const net = require('node:net');
const server = net.createServer().listen(0);       // forgotten server
const poll = setInterval(() => {}, 60_000);         // forgotten interval
setTimeout(() => {}, 1000);

console.log(process.getActiveResourcesInfo());
process.exit(0);                                    // (only so this demo ends)`,
          out: `[ 'TCPServerWrap', 'Timeout', 'Timeout' ]`,
          tip: 'Fix by closing what you open (<code>server.close()</code>, <code>pool.end()</code>, <code>clearInterval</code>), or call <code>.unref()</code> on timers that shouldn’t keep the process alive (metrics flushers, heartbeats).',
        },
      ],
      gotchas: [
        '<code>console.log</code> of a nested object stops at depth 2 and prints <code>[Object]</code> — the data is there, the printer just hid it. Use <code>console.dir(obj, { depth: null })</code>.',
        '<code>console.log</code> in the browser shows a live object; in Node it prints a snapshot of the object at that moment.',
        '<code>--inspect</code> on <code>0.0.0.0</code> is remote code execution for anyone on the network. Keep it on localhost.',
        'A <code>debugger;</code> statement does nothing without an attached debugger — but don’t ship it; with one attached, it pauses production code.',
        'For short scripts, <code>--inspect</code> can finish before you attach. Use <code>--inspect-brk</code>.',
        '<code>process._getActiveHandles()</code> is undocumented and may change. Use <code>process.getActiveResourcesInfo()</code> or why-is-node-running.',
      ],
      tryit: [
        { task: 'Print an array of 5 users as a table showing only <code>name</code> and <code>role</code>, then print a deeply nested settings object fully.', sol: `const users = [
  { name: 'Ada', role: 'admin', email: 'ada@example.com' },
  { name: 'Linus', role: 'dev', email: 'linus@example.com' },
];
console.table(users, ['name', 'role']);
console.dir({ a: { b: { c: { d: { e: 1 } } } } }, { depth: null });` },
        { task: 'Debug a script that computes the wrong order total: run it with <code>--inspect-brk</code>, attach Chrome DevTools, and set a conditional breakpoint for the one item with <code>qty === 0</code>.', sol: `// total.js
const items = [{ price: 10, qty: 2 }, { price: 5, qty: 0 }, { price: 3, qty: 1 }];
let total = 0;
for (const item of items) {
  total += item.price * (item.qty || 1);   // bug: qty 0 becomes 1
}
console.log(total);   // 28 instead of 23
// shell: node --inspect-brk total.js → chrome://inspect → breakpoint on the += line,
//        condition: item.qty === 0` },
        { task: 'Add a <code>util.debuglog(\'cache\')</code> logger to a tiny cache module and show hits/misses only when <code>NODE_DEBUG=cache</code> is set.', sol: `const debug = require('node:util').debuglog('cache');
const store = new Map();
function get(key, load) {
  if (store.has(key)) { debug('hit %s', key); return store.get(key); }
  debug('miss %s', key);
  const v = load(); store.set(key, v); return v;
}
get('user:1', () => ({ id: 1 }));
get('user:1', () => ({ id: 1 }));
// NODE_DEBUG=cache node cache.js → CACHE <pid>: miss user:1 / CACHE <pid>: hit user:1` },
        { task: 'Write a script that never exits because of an interval, then make it exit on its own without clearing the interval.', hint: 'Timers have a method that tells the loop not to wait for them.', sol: `const t = setInterval(() => console.log('heartbeat'), 1000);
t.unref();                         // the loop no longer waits for this timer
setTimeout(() => console.log('real work done'), 2500);
// prints heartbeat twice, "real work done", then exits` },
      ],
      quiz: [
        { q: 'Your script finishes in 50 ms, so the debugger never attaches in time. Which flag helps?', opts: ['--inspect-brk', '--inspect', '--trace-warnings', '--watch'], a: 0, why: '--inspect-brk pauses on the first line until a debugger attaches and resumes.' },
        { q: '<code>console.log(obj)</code> prints <code>{ a: { b: { c: [Object] } } }</code>. Why?', opts: ['c is empty', 'util.inspect’s default depth is 2, so deeper levels are summarised', 'c is a circular reference', 'console.log can’t print objects'], a: 1, why: 'Node’s inspector stops at depth 2 by default. Use console.dir(obj, { depth: null }).' },
        { q: 'You need to stop only when <code>userId === 9137</code> among 10,000 requests. Best tool?', opts: ['A debugger; statement', 'console.trace()', 'Restarting with --inspect-brk', 'A conditional breakpoint'], a: 3, why: 'A conditional breakpoint evaluates an expression and pauses only when it’s true.' },
        { q: 'What does <code>NODE_DEBUG=http,net node app.js</code> do?', opts: ['Starts the inspector', 'Makes HTTP requests verbose in the response', 'Enables Node’s internal debug logging for the http and net modules', 'Turns off HTTP keep-alive'], a: 2, why: 'NODE_DEBUG enables util.debuglog sections in Node core (and your own code), printed to stderr.' },
        { q: 'A test run hangs after all tests pass. Which API lists what is keeping the event loop alive?', opts: ['process.getActiveResourcesInfo()', 'process.memoryUsage()', 'process.hrtime()', 'os.loadavg()'], a: 0, why: 'getActiveResourcesInfo() returns the types of active resources (servers, sockets, timers) holding the loop open.' },
        { q: 'Why is <code>node --inspect=0.0.0.0:9229</code> dangerous on a server?', opts: ['It’s slower', 'It disables logging', 'Anyone who can reach the port can execute arbitrary code in your process', 'It only works on Windows'], a: 2, why: 'The inspector protocol allows evaluating any code. Bind to localhost and tunnel.' },
      ],
      keywords: ['console.table', 'console.dir', '--inspect', '--inspect-brk', 'chrome://inspect', 'launch.json', 'conditional breakpoint', 'logpoint', 'async stack trace', 'NODE_DEBUG', 'util.debuglog', 'getActiveResourcesInfo'],
      docs: [
        ['Debugging Node.js', 'https://nodejs.org/en/learn/getting-started/debugging'],
        ['Console', 'https://nodejs.org/api/console.html'],
        ['Inspector / CLI --inspect', 'https://nodejs.org/api/cli.html#--inspecthostport'],
        ['util.debuglog()', 'https://nodejs.org/api/util.html#utildebuglogsection-callback'],
        ['process.getActiveResourcesInfo()', 'https://nodejs.org/api/process.html#processgetactiveresourcesinfo'],
        ['why-is-node-running', 'https://github.com/mafintosh/why-is-node-running'],
      ],
      related: ['profiling', 'testing', 'logging', 'async-errors', 'event-loop'],
    },

    // ───────────────────────────── typescript ─────────────────────────────

    {
      id: 'typescript',
      stage: 'quality',
      level: 2,
      e: '🔷',
      title: 'TypeScript with Node',
      one: 'Modern Node runs <code>.ts</code> files directly by <b>stripping types</b> (no type-checking); use <code>tsc</code> to check types and, if you need it, build to JavaScript, and <code>tsx</code> when you want a dev runner that accepts any TS syntax.',
      ver: 'Node 22.18+ / 23.6+ for native .ts',
      why: 'TypeScript catches whole classes of bugs — a renamed field, a missing <code>await</code>, <code>undefined</code> where you expected a user — before they reach production, and makes refactoring a big codebase safe. Until recently it also meant a build step, source maps and slow tooling. Knowing what Node now does natively, and what it deliberately doesn’t, saves you from both outdated setups and confusing runtime errors.',
      analogy: { e: '📐', t: 'Types are the architect’s measurements on a blueprint. Node’s type stripping is the builder who erases the pencil marks and builds exactly what’s drawn — fast, but without checking the maths. <code>tsc</code> is the engineer who checks every measurement before construction starts.' },
      sections: [
        {
          h: 'Three tools, three jobs',
          p: '<table class="cmp-table"><tr><th>Tool</th><th>What it does</th><th>Type-checks?</th><th>Use it for</th></tr><tr><td><code>node file.ts</code></td><td>Strips type annotations and runs the result</td><td>No</td><td>Running scripts and services without a build</td></tr><tr><td><code>tsx</code> (npm)</td><td>Transforms any TS/TSX with esbuild, then runs</td><td>No</td><td>Dev with <code>tsx watch</code>, projects using enums/decorators/paths</td></tr><tr><td><code>tsc</code> (TypeScript compiler)</td><td>Checks types; optionally emits <code>.js</code> + <code>.d.ts</code></td><td><b>Yes</b></td><td>CI type-checking, building libraries and deployable output</td></tr></table><p>A healthy setup uses <b>two</b> of them: a fast runner (native Node or tsx) while you code, and <code>tsc --noEmit</code> in your editor/CI to actually catch type errors.</p>',
        },
        {
          h: 'Running .ts files natively',
          p: '<p>Type stripping arrived behind <code>--experimental-strip-types</code> in Node 22.6, became <b>enabled by default</b> in Node 23.6 and was backported unflagged to 22.18. On current Node 24 releases <code>node app.ts</code> just works (older releases print an <code>ExperimentalWarning</code>). Node replaces type annotations with whitespace, so line and column numbers in stack traces stay correct without source maps.</p>',
          code: `// price.ts
export interface LineItem {
  sku: string;
  price: number;   // in dollars
  qty: number;
}

export function total(items: LineItem[]): number {
  return items.reduce((sum, i) => sum + i.price * i.qty, 0);
}

// main.ts — run with: node main.ts
import { total, type LineItem } from './price.ts';   // note the .ts extension

const cart: LineItem[] = [
  { sku: 'mug', price: 12, qty: 2 },
  { sku: 'tea', price: 4.5, qty: 3 },
];
console.log(\`total: $\${total(cart).toFixed(2)}\`);

const oops: number = 'not a number' as any;  // types are NOT checked at runtime
console.log(typeof oops);`,
          lang: 'ts',
          out: `total: $37.50
string`,
          tip: 'Node does <b>not</b> read <code>tsconfig.json</code> when running <code>.ts</code> — no path aliases, no target downlevelling. Module type follows the same rules as JS: <code>"type": "module"</code> in package.json, or use <code>.mts</code>/<code>.cts</code>. Type stripping also refuses to run <code>.ts</code> files inside <code>node_modules</code>; packages must publish JavaScript.',
        },
        {
          h: 'Only erasable syntax',
          p: '<p>Stripping can only <b>delete</b> code, so it supports TypeScript features that have no runtime meaning: annotations, <code>interface</code>, <code>type</code>, generics, <code>as</code>, <code>satisfies</code>, <code>import type</code>. Features that <b>generate</b> JavaScript are rejected:</p><ul><li><code>enum</code> (use a <code>const</code> object + a union type instead),</li><li><code>namespace</code> with runtime code,</li><li>constructor <b>parameter properties</b> (<code>constructor(private db: Db)</code>),</li><li><code>import x = require()</code> / <code>export =</code>,</li><li>legacy decorators with metadata.</li></ul><p><code>--experimental-transform-types</code> makes Node transform these too, but it’s experimental. Enable <code>"erasableSyntaxOnly": true</code> in tsconfig and <code>tsc</code> flags them in your editor before Node does.</p>',
          code: `// enum.ts
enum Status { Paid, Pending }
console.log(Status.Paid);

// $ node enum.ts
// SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript enum is not supported in strip-only mode

// erasable alternative that works everywhere:
export const Status2 = { Paid: 'paid', Pending: 'pending' } as const;
export type Status2 = (typeof Status2)[keyof typeof Status2];   // 'paid' | 'pending'`,
          lang: 'ts',
        },
        {
          h: 'Import rules: .ts extensions and import type',
          p: '<ul><li><b>Write the real file extension</b>: <code>import { total } from \'./price.ts\'</code>. Node doesn’t guess extensions in ESM, so <code>\'./price\'</code> fails with <code>ERR_MODULE_NOT_FOUND</code>.</li><li><b>Mark type-only imports</b> with <code>type</code>: <code>import { type LineItem } from \'./price.ts\'</code> or <code>import type { LineItem } …</code>. Node can’t know that <code>LineItem</code> is only a type; without the keyword the import stays in the JS and fails with <i>“does not provide an export named \'LineItem\'”</i>. tsconfig’s <code>verbatimModuleSyntax</code> makes <code>tsc</code> enforce this for you.</li><li>For <code>tsc</code> to accept <code>.ts</code> in import paths, enable <code>allowImportingTsExtensions</code> (only allowed with <code>noEmit</code>) or <code>rewriteRelativeImportExtensions</code> (rewrites them to <code>.js</code> when building).</li></ul>',
        },
        {
          h: 'tsconfig essentials for Node',
          p: '<p>A good starting point for a Node 22+/24 service that runs <code>.ts</code> natively and uses <code>tsc</code> to type-check and build:</p>',
          code: `{
  "compilerOptions": {
    "target": "es2024",                      // modern syntax; Node 22+ supports it
    "module": "nodenext",                    // Node's real ESM/CJS resolution rules
    "rootDir": "src",
    "outDir": "dist",
    "strict": true,                          // null checks, no implicit any, ...
    "verbatimModuleSyntax": true,            // force "import type" for types
    "erasableSyntaxOnly": true,              // ban enums etc. that Node can't strip
    "rewriteRelativeImportExtensions": true, // ./price.ts → ./price.js in dist
    "sourceMap": true,
    "skipLibCheck": true,                    // don't type-check node_modules .d.ts files
    "types": ["node"]                        // npm i -D @types/node
  },
  "include": ["src"]
}`,
          lang: 'json',
          tip: '<p>Scripts to match:</p><p><code>"dev": "node --watch src/server.ts"</code>, <code>"typecheck": "tsc --noEmit"</code>, <code>"build": "tsc"</code>, <code>"start": "node dist/server.js"</code>.</p><p>Run <code>npm run typecheck</code> in CI — the runtime will happily run code with type errors. Use <code>@types/node</code> matching your Node major (e.g. <code>@types/node@24</code>).</p>',
        },
        {
          h: 'tsx for development',
          p: '<p><b>tsx</b> runs TypeScript (including TSX, enums, decorators and tsconfig <code>paths</code>) through esbuild with near-zero config. It’s the easy choice when your code uses non-erasable syntax or when you’re on an older Node. Like native stripping, it does <b>not</b> type-check.</p>',
          code: `npm i -D tsx typescript @types/node

npx tsx src/server.ts           # run once
npx tsx watch src/server.ts     # restart on changes
node --import tsx src/server.ts # use tsx as a loader with plain node flags

# alongside, in another terminal or in CI:
npx tsc --noEmit --watch`,
          lang: 'sh',
          tip: 'TypeScript 7 (the native, much faster rewrite of the compiler) is now the <code>latest</code> on npm. Some tools built on the old compiler API (for example typescript-eslint) may pin an older <code>typescript</code> version for a while — check their supported range if installs complain about peer dependencies.',
        },
        {
          h: 'Typing Express handlers (briefly)',
          p: '<p>Install the types (<code>npm i -D @types/express</code>; Express 5 types match <code>@types/express@5</code>). <code>Request</code> takes generics for route params, response body, request body and query; <code>Response</code> takes the response body type.</p>',
          code: `// src/routes/users.ts
import express, { type Request, type Response, type NextFunction } from 'express';

interface User { id: number; email: string }
interface CreateUserBody { email: string }

export const router = express.Router();

router.get('/users/:id', (req: Request<{ id: string }>, res: Response<User | { error: string }>) => {
  const id = Number(req.params.id);            // params are always strings
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'bad id' });
  res.json({ id, email: 'ada@example.com' });
});

router.post('/users', (req: Request<{}, User, CreateUserBody>, res: Response<User>) => {
  // req.body is typed — but NOT validated! Validate untrusted input at runtime (e.g. zod).
  res.status(201).json({ id: 1, email: req.body.email });
});

export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
  res.status(500).json({ error: 'internal error' });
}`,
          lang: 'ts',
          tip: 'Types describe what you <i>expect</i>; they don’t check what clients <i>send</i>. A <code>CreateUserBody</code> type does nothing if someone posts <code>{ "email": 42 }</code>. Pair types with a runtime validator (zod, valibot, TypeBox/Fastify schemas) at every boundary.',
        },
      ],
      gotchas: [
        '<code>node app.ts</code> never type-checks. Code with type errors runs fine until it crashes at runtime — run <code>tsc --noEmit</code> in CI.',
        'Imports must include the extension: <code>./price.ts</code>, not <code>./price</code>.',
        'Type-only imports need the <code>type</code> keyword, or Node fails with “does not provide an export named …”. Turn on <code>verbatimModuleSyntax</code>.',
        '<code>enum</code>, <code>namespace</code> and constructor parameter properties are rejected by type stripping. Use <code>erasableSyntaxOnly</code> to catch them early, or tsx / <code>--experimental-transform-types</code>.',
        'Node ignores <code>tsconfig.json</code> at runtime — <code>paths</code> aliases won’t resolve. Use package.json <code>"imports"</code> (<code>#lib/*</code>) instead, which both Node and TS understand.',
        '<code>.ts</code> files inside <code>node_modules</code> are not stripped. Libraries must publish compiled <code>.js</code> + <code>.d.ts</code>.',
        'Types aren’t validation: <code>req.body as CreateUserBody</code> is a promise you made to the compiler, not a check.',
      ],
      tryit: [
        { task: 'Create <code>greet.ts</code> with a typed function and run it with plain <code>node</code>. Then add a deliberate type error and show that Node still runs it but <code>tsc --noEmit</code> catches it.', sol: `// greet.ts
export function greet(name: string): string {
  return \`Hello, \${name}!\`;
}
console.log(greet('Ada'));
// console.log(greet(42));   // uncomment: node runs it, tsc reports TS2345

// shell:
//   node greet.ts
//   npx tsc --noEmit --strict greet.ts`, lang: 'ts' },
        { task: 'Replace this enum with an erasable alternative that runs under native type stripping: <code>enum Role { Admin = \'admin\', User = \'user\' }</code>.', sol: `export const Role = { Admin: 'admin', User: 'user' } as const;
export type Role = (typeof Role)[keyof typeof Role];   // 'admin' | 'user'

function canDelete(role: Role) { return role === Role.Admin; }
console.log(canDelete(Role.User));   // false`, lang: 'ts' },
        { task: 'Rewrite a class that uses a parameter property so it works with type stripping: <code>class Repo { constructor(private db: Db) {} }</code>.', sol: `interface Db { query(sql: string): Promise<unknown[]> }

class Repo {
  #db: Db;                      // or: private db: Db;
  constructor(db: Db) {
    this.#db = db;              // assign explicitly — erasable syntax only
  }
  all() { return this.#db.query('SELECT * FROM users'); }
}`, lang: 'ts' },
        { task: 'Write the <code>package.json</code> scripts for a TS service: dev with watch, type-check, build to <code>dist</code>, and start from the build.', sol: `{
  "type": "module",
  "scripts": {
    "dev": "node --watch src/server.ts",
    "typecheck": "tsc --noEmit",
    "build": "tsc",
    "start": "node dist/server.js"
  },
  "devDependencies": { "typescript": "^7.0.0", "@types/node": "^24.0.0" }
}`, lang: 'json' },
      ],
      quiz: [
        { q: 'What does Node do with type annotations when you run <code>node app.ts</code> on Node 24?', opts: ['Strips them (replaces with whitespace) and runs the JavaScript, without checking', 'Checks them and refuses to run on errors', 'Compiles with tsc in the background', 'Ignores the file'], a: 0, why: 'Native support is type stripping only; type-checking is tsc’s job.' },
        { q: 'Which syntax works under strip-only mode?', opts: ['enum Color { Red }', 'constructor(private db: Db) {}', 'namespace Utils { export const x = 1 }', 'interface User { id: number }'], a: 3, why: 'Interfaces have no runtime output and are simply erased. Enums, parameter properties and runtime namespaces generate JS and are rejected.' },
        { q: '<code>import { User } from \'./types.ts\'</code> fails at runtime with “does not provide an export named User”. Fix?', opts: ['Rename the file to .js', 'Use import type { User } (or { type User })', 'Add the export to package.json', 'Run with --watch'], a: 1, why: 'User is only a type; marking the import as type-only lets Node erase it entirely.' },
        { q: 'Which tsconfig option makes tsc report enums and parameter properties as errors?', opts: ['strict', 'skipLibCheck', 'erasableSyntaxOnly', 'noEmit'], a: 2, why: 'erasableSyntaxOnly flags TS syntax that can’t be removed by simple stripping.' },
        { q: 'You want path aliases like <code>@/lib/db</code> to work under native type stripping. Best option?', opts: ['tsconfig paths', 'NODE_PATH', 'Symlinks in node_modules', 'package.json "imports" with # specifiers (e.g. #lib/db)'], a: 3, why: 'Node doesn’t read tsconfig. Subpath imports in package.json are understood by both Node and TypeScript.' },
        { q: 'What is <code>tsx</code>’s role?', opts: ['A dev runner that transforms any TS syntax with esbuild (no type-checking)', 'A type checker', 'A replacement for npm', 'A linter'], a: 0, why: 'tsx runs TS quickly with full syntax support; you still need tsc for type errors.' },
      ],
      keywords: ['type stripping', 'erasable syntax', '--experimental-transform-types', 'tsc', 'tsx', 'tsconfig', 'module nodenext', 'verbatimModuleSyntax', 'erasableSyntaxOnly', 'rewriteRelativeImportExtensions', '@types/node', 'import type'],
      docs: [
        ['Node.js: Modules — TypeScript', 'https://nodejs.org/api/typescript.html'],
        ['Running TypeScript natively', 'https://nodejs.org/en/learn/typescript/run-natively'],
        ['TSConfig reference', 'https://www.typescriptlang.org/tsconfig/'],
        ['TypeScript: Choosing compiler options (modules)', 'https://www.typescriptlang.org/docs/handbook/modules/guides/choosing-compiler-options.html'],
        ['tsx', 'https://github.com/privatenumber/tsx'],
      ],
      related: ['modules-cjs-esm', 'linting-tooling', 'testing', 'express'],
    },

    // ───────────────────────────── linting-tooling ─────────────────────────────

    {
      id: 'linting-tooling',
      stage: 'quality',
      level: 1,
      e: '🧹',
      title: 'Linting, formatting and project structure',
      one: 'ESLint finds bugs, Prettier (or Biome) formats code, git hooks run them before every commit, and a clear folder structure plus conventional npm scripts make any Node project easy to pick up.',
      why: 'Code review time is precious. Arguing about semicolons or spotting an unused variable by eye wastes it. Automated linting catches real bugs (<code>==</code> instead of <code>===</code>, floating promises, unreachable code), a formatter ends style debates for good, and a predictable layout means a new teammate can find the route for <code>POST /orders</code> in seconds.',
      analogy: { e: '🧑‍🍳', t: 'A professional kitchen: every tool has a fixed place (project structure), every dish follows the same plating rules (formatter), and the head chef tastes everything before it leaves the pass (linter + pre-commit hook).' },
      sections: [
        {
          h: 'ESLint with flat config',
          p: '<p>ESLint uses <b>flat config</b>: one <code>eslint.config.js</code> that exports an array of config objects, applied in order (later ones override earlier ones). It’s been the default since ESLint 9, and the old <code>.eslintrc.*</code> format has been removed in ESLint 10. Plugins and shared configs are plain imports — no more string names to resolve.</p>',
          code: `// eslint.config.js — npm i -D eslint @eslint/js globals typescript-eslint eslint-config-prettier
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import { defineConfig } from 'eslint/config';

export default defineConfig([
  { ignores: ['dist/', 'coverage/'] },              // replaces .eslintignore
  js.configs.recommended,                           // core JS rules
  tseslint.configs.recommended,                     // TS-aware rules (only matter for .ts files)
  {
    files: ['**/*.{js,ts}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.node },                 // process, Buffer, __dirname …
    },
    rules: {
      'no-console': 'warn',                         // use the logger instead
      eqeqeq: ['error', 'always'],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  prettier,                                         // LAST: turns off rules that fight Prettier
]);`,
          lang: 'mjs',
          out: `/app/src/a.ts
  2:9   error    Expected '===' and instead saw '=='     eqeqeq
  2:15  warning  Unexpected console statement            no-console
  3:9   error    'y' is assigned a value but never used  @typescript-eslint/no-unused-vars

✖ 3 problems (2 errors, 1 warning)`,
          tip: 'That output is <code>npx eslint .</code> on a small file with a <code>==</code>, a <code>console.log</code> and an unused variable (path shortened). For deeper TS checks — like <b>no-floating-promises</b>, which catches a forgotten <code>await</code> — use <code>tseslint.configs.recommendedTypeChecked</code> with <code>parserOptions: { projectService: true }</code>; it’s slower because it runs the type checker.',
        },
        {
          h: 'Formatting: Prettier or Biome',
          p: '<p><b>Linters</b> find problems; <b>formatters</b> rewrite layout (indentation, quotes, line breaks) so it’s identical no matter who wrote the code. Don’t make ESLint do formatting.</p><ul><li><b>Prettier</b> — the long-standing standard. Opinionated, few options, supports JS/TS/JSON/Markdown/YAML/CSS. Add <code>eslint-config-prettier</code> last in your ESLint config so the two never disagree.</li><li><b>Biome</b> — a single fast tool (written in Rust) that formats <i>and</i> lints, with Prettier-compatible formatting. Fewer moving parts; its lint rules cover much of ESLint’s core set, but not every ESLint plugin.</li></ul>',
          code: `# Prettier
npm i -D prettier
echo '{ "singleQuote": true, "printWidth": 100 }' > .prettierrc
npx prettier --check .          # CI: fail if anything is unformatted
npx prettier --write .          # fix

# Biome (alternative: formatter + linter in one)
npm i -D @biomejs/biome
npx @biomejs/biome init         # writes biome.json
npx @biomejs/biome check --write .`,
          lang: 'sh',
          tip: 'Turn on “format on save” in your editor so you never think about it. Commit a <code>.prettierignore</code> (or Biome ignore config) for generated files.',
        },
        {
          h: 'Pre-commit hooks: husky + lint-staged',
          p: '<p><b>husky</b> installs git hooks from your repo; <b>lint-staged</b> runs commands only on the files staged for this commit (fast, even in a big repo). Together they stop broken or unformatted code from being committed. CI should still run the full checks — hooks can be skipped with <code>--no-verify</code>.</p>',
          code: `npm i -D husky lint-staged
npx husky init                 # creates .husky/pre-commit and adds "prepare": "husky"

# .husky/pre-commit
npx lint-staged

# package.json
{
  "lint-staged": {
    "*.{js,ts}": ["eslint --fix", "prettier --write"],
    "*.{json,md,yml}": ["prettier --write"]
  }
}`,
          lang: 'sh',
        },
        {
          h: 'EditorConfig',
          p: '<p><code>.editorconfig</code> is a tiny file most editors read natively (VS Code via an extension) to agree on basics before any formatter runs: indentation, line endings, final newline. It helps everyone, including people editing YAML or Markdown that your formatter doesn’t touch.</p>',
          code: `# .editorconfig
root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 2
insert_final_newline = true
trim_trailing_whitespace = true

[*.md]
trim_trailing_whitespace = false`,
          lang: 'text',
        },
        {
          h: 'Project structure for a Node service',
          p: '<p>There’s no official layout, but most production services converge on <b>layers</b>, each depending only on the one below:</p><ul><li><b>routes</b> — map URLs and methods to controllers; attach validation and auth middleware.</li><li><b>controllers</b> (handlers) — speak HTTP: read params/body, call a service, choose the status code and response shape. No SQL here.</li><li><b>services</b> — business rules (“an order can only be refunded within 30 days”). No <code>req</code>/<code>res</code> here, so they’re easy to unit-test and reuse from jobs or CLIs.</li><li><b>repositories</b> (data access) — all SQL/ORM calls for one aggregate. Swappable and testable against a real DB.</li></ul>',
          code: `my-service/
├── src/
│   ├── server.js            # entry: create app, listen, graceful shutdown
│   ├── app.js               # builds the app (exported for tests, no listen)
│   ├── config.js            # reads & validates env once
│   ├── routes/
│   │   └── orders.routes.js
│   ├── controllers/
│   │   └── orders.controller.js
│   ├── services/
│   │   └── orders.service.js
│   ├── repositories/
│   │   └── orders.repo.js
│   ├── middleware/          # auth, error handler, request id
│   └── lib/                 # logger, db pool, http clients
├── test/                    # or co-locate *.test.js next to the code
├── eslint.config.js
├── .editorconfig
├── .env.example             # documented config keys, no real secrets
└── package.json`,
          lang: 'text',
          tip: 'Small services can also be organised <b>by feature</b> (<code>src/orders/{routes,service,repo}.js</code>) instead of by layer. Pick one convention and stick to it; the layering rule (HTTP → business → data) matters more than the folder names.',
        },
        {
          h: 'npm scripts conventions',
          p: '<p>People expect these names to exist and to just work:</p><ul><li><code>npm start</code> → run the production build. <code>npm test</code> → the test suite (both have shortcuts without <code>run</code>).</li><li><code>dev</code>, <code>build</code>, <code>lint</code>, <code>format</code>, <code>typecheck</code> — run with <code>npm run &lt;name&gt;</code> (or <code>node --run &lt;name&gt;</code>, a faster runner built into Node 22+ for simple scripts).</li><li><code>pre&lt;name&gt;</code>/<code>post&lt;name&gt;</code> scripts run automatically around <code>&lt;name&gt;</code> with npm (e.g. <code>pretest</code>).</li><li>Binaries in <code>node_modules/.bin</code> are on the PATH inside scripts — write <code>eslint .</code>, not <code>npx eslint .</code>.</li></ul>',
          code: `{
  "scripts": {
    "dev": "node --watch --env-file=.env src/server.js",
    "start": "node src/server.js",
    "test": "node --test",
    "lint": "eslint .",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "check": "npm run lint && npm run format:check && npm test",
    "prepare": "husky"
  }
}`,
          lang: 'json',
        },
        {
          h: 'Monorepos with workspaces (briefly)',
          p: '<p>When several packages live in one repo (an API, a worker, a shared library), <b>workspaces</b> link them together with one install and one lockfile.</p><ul><li><b>npm</b>: <code>"workspaces": ["packages/*", "apps/*"]</code> in the root <code>package.json</code>. Run a script in one: <code>npm run test -w apps/api</code>; in all: <code>npm run test --workspaces --if-present</code>.</li><li><b>pnpm</b>: a <code>pnpm-workspace.yaml</code> with <code>packages: [\'packages/*\', \'apps/*\']</code>; strict, fast and disk-efficient. Reference siblings with <code>"@acme/shared": "workspace:*"</code>.</li><li>Tools like Turborepo or Nx add caching and task graphs on top once the repo grows.</li></ul>',
          code: `# root package.json
{
  "name": "acme",
  "private": true,
  "workspaces": ["packages/*", "apps/*"]
}

# add a dependency to one workspace
npm install zod -w apps/api

# use the shared package from the API (npm links it automatically)
#   apps/api/package.json → "dependencies": { "@acme/shared": "*" }`,
          lang: 'sh',
        },
      ],
      gotchas: [
        'Old tutorials use <code>.eslintrc.json</code>; ESLint 10 no longer reads it. Migrate to <code>eslint.config.js</code>.',
        'Put <code>eslint-config-prettier</code> <b>last</b> in the config array, or formatting rules from earlier configs will fight Prettier.',
        'Pre-commit hooks are a convenience, not a guarantee (<code>git commit --no-verify</code> skips them). Run lint, format check and tests in CI too.',
        '<code>globals.node</code> is needed for Node globals; without it ESLint reports <code>process is not defined</code>.',
        'Type-aware lint rules (<code>recommendedTypeChecked</code>) are much slower; scope them to <code>.ts</code> files and don’t run them in pre-commit on huge repos.',
        'Don’t put business logic in route handlers — it can only be tested through HTTP and can’t be reused by jobs or scripts.',
      ],
      tryit: [
        { task: 'Set up ESLint flat config for a plain-JS ESM Node project that errors on <code>==</code> and unused variables and knows Node globals.', sol: `// eslint.config.js
import js from '@eslint/js';
import globals from 'globals';

export default [
  js.configs.recommended,
  {
    languageOptions: { globals: globals.node },
    rules: { eqeqeq: 'error', 'no-unused-vars': 'error' },
  },
];`, lang: 'mjs' },
        { task: 'Add a pre-commit hook that runs ESLint with <code>--fix</code> and Prettier only on staged <code>.js</code> files.', sol: `npm i -D husky lint-staged
npx husky init
echo "npx lint-staged" > .husky/pre-commit
# package.json:
#   "lint-staged": { "*.js": ["eslint --fix", "prettier --write"] }`, lang: 'sh' },
        { task: 'Refactor this handler into controller + service + repository layers: <code>app.post(\'/orders\', async (req, res) => { const r = await db.query(\'INSERT …\'); res.status(201).json(r.rows[0]); })</code>.', sol: `// repositories/orders.repo.js
export const ordersRepo = {
  insert: async (db, { userId, total }) =>
    (await db.query('INSERT INTO orders (user_id, total) VALUES ($1, $2) RETURNING *', [userId, total])).rows[0],
};

// services/orders.service.js
export async function createOrder(db, input) {
  if (input.total <= 0) throw Object.assign(new Error('total must be positive'), { status: 400 });
  return ordersRepo.insert(db, input);
}

// controllers/orders.controller.js
export const create = (db) => async (req, res) => {
  const order = await createOrder(db, { userId: req.user.id, total: req.body.total });
  res.status(201).json(order);
};

// routes/orders.routes.js
router.post('/orders', requireAuth, create(db));`, lang: 'mjs' },
        { task: 'Create an npm workspace with <code>apps/api</code> and <code>packages/shared</code>, and run the tests of every workspace that has a <code>test</code> script.', sol: `mkdir -p apps/api packages/shared
npm init -y
npm pkg set workspaces='["apps/*","packages/*"]' --json
npm init -y -w apps/api
npm init -y -w packages/shared
npm run test --workspaces --if-present`, lang: 'sh' },
      ],
      quiz: [
        { q: 'What file does modern ESLint (v9+) use for configuration?', opts: ['.eslintrc.json', 'eslint.config.js (flat config)', 'package.json "eslint" only', '.eslintignore'], a: 1, why: 'Flat config in eslint.config.js is the default since ESLint 9; the legacy eslintrc format is gone in ESLint 10.' },
        { q: 'Why add <code>eslint-config-prettier</code> at the end of the config?', opts: ['It enables Prettier inside ESLint', 'It speeds up linting', 'It is required by Node', 'It turns off ESLint rules that conflict with Prettier’s formatting'], a: 3, why: 'It disables stylistic rules so ESLint and Prettier never disagree; being last ensures it overrides earlier configs.' },
        { q: 'What does lint-staged do?', opts: ['Lints the whole repo on every commit', 'Stages files automatically', 'Runs commands only on files staged for the current commit', 'Formats files in CI'], a: 2, why: 'It passes the list of staged files to your commands, keeping pre-commit hooks fast.' },
        { q: 'Where should the rule “refunds only within 30 days” live in a layered service?', opts: ['Service', 'Route definition', 'Controller', 'Repository'], a: 0, why: 'Business rules belong in services, independent of HTTP and of the database.' },
        { q: 'Inside an npm script, how should you call ESLint installed as a devDependency?', opts: ['npx eslint .', './node_modules/eslint/bin/eslint.js .', 'eslint .', 'global eslint'], a: 2, why: 'npm adds node_modules/.bin to PATH for scripts, so the bare command works.' },
        { q: 'Which statement about Biome is accurate?', opts: ['It’s a single fast tool that both formats (Prettier-compatible) and lints', 'It only formats CSS', 'It replaces Node’s test runner', 'It requires ESLint to run'], a: 0, why: 'Biome combines a formatter and linter in one binary; it doesn’t cover every ESLint plugin.' },
      ],
      keywords: ['ESLint', 'flat config', 'eslint.config.js', 'typescript-eslint', 'Prettier', 'Biome', 'eslint-config-prettier', 'husky', 'lint-staged', 'EditorConfig', 'layered architecture', 'npm workspaces'],
      docs: [
        ['ESLint: configuration files', 'https://eslint.org/docs/latest/use/configure/configuration-files'],
        ['ESLint: migrate to flat config', 'https://eslint.org/docs/latest/use/configure/migration-guide'],
        ['typescript-eslint', 'https://www.npmjs.com/package/typescript-eslint'],
        ['Prettier', 'https://www.npmjs.com/package/prettier'],
        ['Biome', 'https://github.com/biomejs/biome'],
        ['husky', 'https://github.com/typicode/husky'],
        ['npm workspaces', 'https://docs.npmjs.com/cli/using-npm/workspaces'],
      ],
      related: ['typescript', 'testing', 'npm-basics', 'config'],
    },

    // ───────────────────────────── logging ─────────────────────────────

    {
      id: 'logging',
      stage: 'quality',
      level: 2,
      e: '📜',
      title: 'Logging that helps at 3 a.m.',
      one: 'In production, log <b>structured JSON</b> to stdout with a fast logger like <b>pino</b>, use levels and child loggers, attach a <b>request id</b> to every line with <code>AsyncLocalStorage</code>, and never log secrets or personal data.',
      why: 'When an incident hits, logs are often the only record of what happened. Unstructured <code>console.log("user", id, "failed")</code> lines can’t be searched or filtered across 40 pods; without a request id you can’t tell which of 10,000 interleaved lines belong to the failing request; and one logged password or card number turns an outage into a security incident.',
      analogy: { e: '📦', t: 'Structured logs are parcels with barcodes: a machine can sort millions of them by sender, destination and date. <code>console.log</code> lines are handwritten notes — fine for one person, useless for a sorting centre. The request id is the tracking number that ties every scan of one parcel together.' },
      sections: [
        {
          h: 'Why not console.log in production?',
          p: '<ul><li><b>No structure</b>: log platforms (Datadog, Loki, CloudWatch, Elastic) can index JSON fields like <code>orderId</code> or <code>status</code>; free text needs fragile regexes.</li><li><b>No levels</b>: you can’t turn debug noise off in production or on for one service during an incident.</li><li><b>No context</b>: every call site must remember to add the request id, user id, service name.</li><li><b>Performance</b>: <code>console.log</code> formats with <code>util.inspect</code>; when stdout is a pipe it writes asynchronously and can buffer unboundedly under load. Purpose-built loggers serialise fast and handle backpressure deliberately.</li></ul>',
        },
        {
          h: 'Structured logs with pino',
          p: '<p><b>pino</b> is the most widely used fast JSON logger for Node (it’s Fastify’s built-in logger). Each call writes one JSON object per line: a numeric <code>level</code>, a <code>time</code>, your fields and a <code>msg</code>. Pass fields as the <b>first</b> argument and the message second.</p>',
          code: `// log.mjs — structured logging with pino   (npm i pino)
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',              // trace|debug|info|warn|error|fatal
  base: { service: 'orders-api' },                     // replaces the default pid/hostname fields
  timestamp: pino.stdTimeFunctions.isoTime,            // "time":"2026-…Z" instead of epoch ms
  redact: ['req.headers.authorization', '*.password'], // never leak secrets
});

logger.info('server starting');
logger.debug('cache warmed');                          // hidden: debug < info
logger.info({ orderId: 101, totalCents: 2550 }, 'order paid');

const log = logger.child({ module: 'billing' });       // adds fields to every line
log.warn({ user: { id: 7, password: 'hunter2' } }, 'card declined');`,
          lang: 'mjs',
          out: `{"level":30,"time":"2026-10-17T10:38:43.497Z","service":"orders-api","msg":"server starting"}
{"level":30,"time":"2026-10-17T10:38:43.497Z","service":"orders-api","orderId":101,"totalCents":2550,"msg":"order paid"}
{"level":40,"time":"2026-10-17T10:38:43.497Z","service":"orders-api","module":"billing","user":{"id":7,"password":"[Redacted]"},"msg":"card declined"}`,
          tip: 'Log errors as <code>logger.error(err, \'charge failed\')</code> or <code>logger.error({ err, orderId }, \'charge failed\')</code> — pino’s serializer turns the error into <code>{ type, message, stack }</code>. <code>JSON.stringify(err)</code> on its own gives <code>{}</code>.',
        },
        {
          h: 'Log levels: what goes where',
          p: '<table class="cmp-table"><tr><th>Level (pino number)</th><th>Use for</th><th>Example</th></tr><tr><td><code>fatal</code> (60)</td><td>The process is about to exit</td><td>Can’t connect to DB on startup</td></tr><tr><td><code>error</code> (50)</td><td>A request or job failed and needs attention</td><td>Payment provider returned 500</td></tr><tr><td><code>warn</code> (40)</td><td>Something odd, but handled</td><td>Retrying after timeout; deprecated API used</td></tr><tr><td><code>info</code> (30)</td><td>Normal, important business/lifecycle events</td><td>Server started; order paid; request completed</td></tr><tr><td><code>debug</code> (20)</td><td>Detail for diagnosing problems</td><td>Cache miss; SQL timing</td></tr><tr><td><code>trace</code> (10)</td><td>Extremely verbose internals</td><td>Every function entry</td></tr></table><p>Run production at <code>info</code>; make the level configurable via an env var so you can switch one service to <code>debug</code> during an incident. A <code>4xx</code> caused by the client is usually <code>info</code> or <code>warn</code>, not <code>error</code> — otherwise your error alerts fire every time someone mistypes a password.</p>',
        },
        {
          h: 'Pretty logs in development',
          p: '<p>JSON is for machines. Locally, pipe it through <b>pino-pretty</b> for coloured, readable output — keep production output as raw JSON.</p>',
          code: `npm i -D pino-pretty
node log.mjs | npx pino-pretty

# or in package.json:
#   "dev": "node --watch src/server.js | pino-pretty"`,
          lang: 'sh',
          out: `[14:38:43.598] INFO: server starting
    service: "orders-api"
[14:38:43.598] INFO: order paid
    service: "orders-api"
    orderId: 101
    totalCents: 2550
[14:38:43.598] WARN: card declined
    service: "orders-api"
    module: "billing"
    user: {
      "id": 7,
      "password": "[Redacted]"
    }`,
        },
        {
          h: 'Request ids with AsyncLocalStorage',
          p: '<p>You want every log line produced while handling a request to carry that request’s id — including lines from deep inside services and repositories that never see <code>req</code>. Passing the id through every function is painful. <code>AsyncLocalStorage</code> (from <code>node:async_hooks</code>) gives you a store that follows the <b>async context</b>: anything called inside <code>als.run(store, fn)</code>, including after <code>await</code>s and timers, sees the same store via <code>als.getStore()</code>.</p><p>Combine it with pino’s <code>mixin</code> option, which merges extra fields into every log line:</p>',
          code: `// als.mjs — every log line knows its request id, without passing it around
import { AsyncLocalStorage } from 'node:async_hooks';
import { setTimeout as sleep } from 'node:timers/promises';
import pino from 'pino';

const als = new AsyncLocalStorage();
const logger = pino({
  base: undefined, timestamp: false,             // only to keep this demo's output short
  mixin: () => ({ reqId: als.getStore()?.reqId }), // merged into EVERY log line
});

// deep inside your code: no req object, no id parameter
async function loadCart(userId) {
  logger.info({ userId }, 'loading cart');
  await sleep(userId === 1 ? 20 : 5);            // pretend DB call of varying speed
  logger.info({ userId }, 'cart loaded');
}

async function handleRequest(reqId, userId) {
  return als.run({ reqId }, async () => {       // everything inside sees this store
    logger.info('request start');
    await loadCart(userId);
    logger.info('request end');
  });
}

// two requests in flight at once — their logs interleave but never mix up ids
await Promise.all([handleRequest('req-A', 1), handleRequest('req-B', 2)]);`,
          lang: 'mjs',
          out: `{"level":30,"reqId":"req-A","msg":"request start"}
{"level":30,"reqId":"req-A","userId":1,"msg":"loading cart"}
{"level":30,"reqId":"req-B","msg":"request start"}
{"level":30,"reqId":"req-B","userId":2,"msg":"loading cart"}
{"level":30,"reqId":"req-B","userId":2,"msg":"cart loaded"}
{"level":30,"reqId":"req-B","msg":"request end"}
{"level":30,"reqId":"req-A","userId":1,"msg":"cart loaded"}
{"level":30,"reqId":"req-A","msg":"request end"}`,
          tip: 'Request B finished first, yet every line has the right id. In a log platform, filtering on <code>reqId:"req-A"</code> now shows that request’s whole story.',
        },
        {
          h: 'Wiring it into an HTTP server',
          p: '<p>In a real server, take the id from an incoming <code>x-request-id</code> header (load balancers and API gateways often set one, and other services pass it along) or generate one, echo it back in the response, and log one summary line per request. For Express and Fastify, <b>pino-http</b> and Fastify’s built-in logger do this for you (Fastify adds <code>reqId</code> to <code>request.log</code> automatically).</p>',
          code: `// server.mjs — request ids for a real HTTP server
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';
import pino from 'pino';

const als = new AsyncLocalStorage();
export const logger = pino({ mixin: () => als.getStore() ?? {} });

const server = http.createServer((req, res) => {
  // reuse the id from the load balancer / caller if present, else make one
  const reqId = req.headers['x-request-id'] ?? randomUUID();
  res.setHeader('x-request-id', reqId);              // echo it back for support tickets

  als.run({ reqId }, async () => {
    const start = performance.now();
    res.on('finish', () => logger.info({
      method: req.method, url: req.url, status: res.statusCode,
      ms: Math.round(performance.now() - start),
    }, 'request done'));

    await handle(req, res);
  });
});

async function handle(req, res) {
  logger.info('looking up orders');                  // reqId is attached automatically
  res.end(JSON.stringify({ orders: [] }));
}

server.listen(3000);`,
          lang: 'mjs',
          tip: 'Forward the same id on outgoing calls (<code>fetch(url, { headers: { \'x-request-id\': reqId } })</code>) so you can follow one user action across services. OpenTelemetry formalises this with trace ids — see the observability lesson.',
        },
        {
          h: 'What to log — and what never to log',
          p: '<p><b>Do log</b>: one line per request (method, route, status, duration, request id), important business events (order paid, user signed up — with ids, not contents), every error with its stack and context, startup config <i>without secrets</i>, retries and timeouts.</p><p><b>Never log</b>:</p><ul><li><b>secrets</b>: passwords, API keys, tokens, <code>Authorization</code> and <code>Cookie</code> headers, session ids, DB connection strings with passwords;</li><li><b>payment data</b>: card numbers, CVVs, bank details;</li><li><b>personal data (PII)</b> beyond what you need: full request bodies, emails, addresses, phone numbers, health data. Laws like GDPR apply to logs too, and logs are copied to many systems with weaker access control.</li></ul><p>Use pino’s <code>redact</code> paths as a safety net, but the real defence is <b>not passing whole objects</b> (<code>req</code>, <code>user</code>, <code>body</code>) to the logger. Log the fields you need.</p>',
        },
        {
          h: 'Logs go to stdout; the platform ships them',
          p: '<p>Follow the twelve-factor rule: your app writes its log stream to <b>stdout</b> (and stderr) and doesn’t manage files, rotation or shipping. Docker, Kubernetes, systemd/journald and every PaaS capture stdout and forward it to your log platform. Benefits: no full disks from forgotten log files, no rotation bugs, and the same code works everywhere.</p><ul><li>If you must send logs elsewhere from the process, pino <b>transports</b> run in a worker thread so formatting and network I/O don’t block your event loop.</li><li>Make sure fatal errors are flushed before exit — log, then exit, rather than calling <code>process.exit()</code> mid-write in custom code.</li></ul>',
          code: `# what your Dockerfile and deployment need: nothing special
CMD ["node", "src/server.js"]
# docker logs <container>        → JSON lines
# kubectl logs deploy/orders-api → JSON lines, shipped by the cluster's log agent`,
          lang: 'dockerfile',
        },
      ],
      gotchas: [
        'Arguments are reversed compared to <code>console.log</code>: pino takes <code>(fields, message)</code>. <code>logger.info(\'paid\', { orderId })</code> drops the object into printf-style args and loses it as a field.',
        '<code>JSON.stringify(error)</code> is <code>{}</code> — <code>message</code> and <code>stack</code> are non-enumerable. Pass the error object to the logger so its serializer handles it.',
        'Logging whole <code>req</code> or <code>user</code> objects is how passwords, tokens and PII end up in logs. Pick fields explicitly; use <code>redact</code> as a backstop.',
        'Client errors (4xx) logged at <code>error</code> level create alert fatigue. Reserve <code>error</code> for things someone should look at.',
        '<code>AsyncLocalStorage</code> context is lost if code escapes the async chain (e.g. some old callback-based libraries with their own queues). Test that your request id appears in DB-layer logs.',
        'Pretty-printing in production makes logs unparseable by your log platform. Keep JSON in production; pretty only in dev.',
      ],
      tryit: [
        { task: 'Create a pino logger with level from <code>LOG_LEVEL</code>, a <code>service</code> base field, and redaction of <code>password</code> and <code>token</code> fields at any depth one level down.', sol: `import pino from 'pino';
export const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  base: { service: 'users-api' },
  redact: ['*.password', '*.token', 'password', 'token'],
});
logger.info({ user: { id: 1, password: 'secret' } }, 'login');   // password: "[Redacted]"`, lang: 'mjs' },
        { task: 'Use a child logger per module and log an error with context so the stack ends up in the JSON.', sol: `import pino from 'pino';
const logger = pino();
const log = logger.child({ module: 'payments' });
try {
  throw new Error('gateway timeout');
} catch (err) {
  log.error({ err, orderId: 101 }, 'charge failed');   // err → { type, message, stack }
}`, lang: 'mjs' },
        { task: 'Without any library, build a tiny <code>log(msg)</code> helper that prints JSON with the current request id from <code>AsyncLocalStorage</code>, and prove two concurrent “requests” keep their ids.', sol: `import { AsyncLocalStorage } from 'node:async_hooks';
import { setTimeout as sleep } from 'node:timers/promises';

const als = new AsyncLocalStorage();
const log = (msg) => console.log(JSON.stringify({ reqId: als.getStore()?.reqId, msg }));

const handle = (reqId, ms) => als.run({ reqId }, async () => {
  log('start'); await sleep(ms); log('end');
});
await Promise.all([handle('A', 20), handle('B', 5)]);
// {"reqId":"A","msg":"start"} {"reqId":"B","msg":"start"} {"reqId":"B","msg":"end"} {"reqId":"A","msg":"end"}`, lang: 'mjs' },
        { task: 'Review this line and list everything wrong with it: <code>console.log(\'login failed\', req.body, req.headers)</code>.', sol: `// 1. console.log: unstructured text, no level, no request id
// 2. req.body contains the PASSWORD the user typed
// 3. req.headers contains Authorization / Cookie (session) values
// 4. Logs whole objects instead of chosen fields
// Better:
logger.warn({ reqId, email: maskEmail(req.body.email), reason: 'bad_password' }, 'login failed');` },
      ],
      quiz: [
        { q: 'Why prefer structured JSON logs over plain text in production?', opts: ['They are shorter', 'Text logs are not allowed on Linux', 'JSON logs don’t need disk space', 'Log platforms can index and query fields like orderId, status and reqId across all instances'], a: 3, why: 'Fields make logs searchable and aggregatable at scale; free text needs fragile parsing.' },
        { q: 'What does <code>logger.child({ module: \'billing\' })</code> give you?', opts: ['A new log file', 'A logger that adds module: "billing" to every line it writes', 'A logger in a worker thread', 'A logger with a higher level'], a: 1, why: 'Child loggers inherit configuration and add bound fields to each entry.' },
        { q: 'How does AsyncLocalStorage help with request ids?', opts: ['It stores ids in a database', 'It generates UUIDs', 'It keeps a per-request store that follows the async call chain, so any code can read the id without it being passed in', 'It adds headers automatically'], a: 2, why: 'als.run(store, fn) makes the store available via getStore() throughout fn’s async continuations.' },
        { q: 'Which is safe to log on a failed login?', opts: ['The submitted password', 'The Authorization header', 'The full request body', 'A request id and a reason code like "bad_password"'], a: 3, why: 'Secrets and raw bodies must never be logged. Ids and reason codes give debugging value without exposure.' },
        { q: 'Where should a containerised Node service write its logs?', opts: ['stdout/stderr, letting the platform collect and ship them', 'A rotating file in /var/log', 'Directly to a database', 'An in-memory array'], a: 0, why: 'Twelve-factor: treat logs as an event stream on stdout; the platform handles collection, retention and shipping.' },
        { q: 'A client sends an invalid email and gets HTTP 400. Which level fits best for that log line?', opts: ['fatal', 'info or warn', 'error', 'trace'], a: 1, why: 'Client mistakes are expected behaviour. Logging them as errors floods alerts.' },
      ],
      keywords: ['structured logging', 'JSON logs', 'pino', 'log levels', 'child logger', 'redaction', 'pino-pretty', 'request id', 'correlation id', 'AsyncLocalStorage', 'PII', 'stdout'],
      docs: [
        ['AsyncLocalStorage', 'https://nodejs.org/api/async_context.html#class-asynclocalstorage'],
        ['pino', 'https://github.com/pinojs/pino'],
        ['pino-pretty', 'https://www.npmjs.com/package/pino-pretty'],
        ['pino-http', 'https://www.npmjs.com/package/pino-http'],
        ['Fastify: logging', 'https://fastify.dev/docs/latest/Reference/Logging/'],
        ['OWASP Logging Cheat Sheet', 'https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html'],
      ],
      related: ['observability', 'debugging', 'security', 'config', 'http-server'],
    },

  ]);
})(window.SD);
