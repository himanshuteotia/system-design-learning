// Node.js study plan: how to learn, the practice lab, a 12-week path, projects, milestones, resources.
(function (SD) {
  'use strict';
  SD.ndPlan = {
    intro: 'You don’t learn Node.js by reading about it. You learn it by writing small programs, predicting what they’ll print, and being surprised. This page tells you what to do, in what order, and how to know you’re making progress. The async stage (event loop, promises, in-flight promises) is the part everyone skips and the part interviews and production bugs are made of — give it the most time. At ~1 hour a day you’ll go from zero to building production-ready services in about 12 weeks.',

    loop: [
      ['📖', 'Read the lesson', 'Read the plain-English explanation and the “why”. Aim to understand, not memorise.'],
      ['⌨️', 'Type the examples', 'Type (don’t paste) the code into a file and run it with node. Change something and run it again.'],
      ['🔮', 'Predict first', 'Before running async code, write down the order you expect. Being wrong is the lesson.'],
      ['🎮', 'Play', 'If there’s a playground, poke it until you can say what happens next.'],
      ['🧑‍💻', 'Do the exercises', 'Try them before opening the solution. Struggling is where learning happens.'],
      ['🔁', 'Quiz + review', 'Get every quiz answer right to auto-complete a lesson. Use Practice a few days later.'],
    ],

    lab: [
      'Install Node with a version manager so you can switch versions per project (lesson <a href="#/learn/install-node">Install Node</a>): <code>nvm install --lts</code> or <code>fnm install --lts</code>. Use the current <b>LTS</b> line for real work.',
      'Make a <code>~/node-lab</code> folder with one file per experiment (<code>01-event-loop.js</code>, <code>02-promises.mjs</code>…). Run with <code>node --watch file.js</code> so it re-runs on every save.',
      'Use VS Code (or any editor) and learn to start the debugger once — set a breakpoint, step into a callback (<a href="#/learn/debugging">Debugging</a>).',
      'Keep the official API docs open: <a href="https://nodejs.org/api/" target="_blank" rel="noopener">nodejs.org/api</a>. Every module page lists its stability level — prefer “Stable”.',
      'Install Docker (or a local Postgres + Redis) for the server stages — real services need a real database.',
      'Keep a “Node surprises” notes file. Every time output order or behaviour surprises you, write one line about why. Re-read it weekly.',
    ],

    weeks: [
      { when: 'Week 1', title: 'Get running', goal: 'Node is installed, you can run scripts, use npm, and you know CommonJS vs ES modules.',
        lessons: ['what-is-node', 'install-node', 'first-script', 'npm-basics', 'modules-cjs-esm', 'node-vs-browser'],
        build: 'A CLI <code>wordcount.js</code> that takes a file path from <code>process.argv</code> and prints line / word / char counts. Publish it as an npm script.' },
      { when: 'Week 2', title: 'The JavaScript Node assumes you know', goal: 'Closures, <code>this</code>, classes, errors and iterators don’t trip you up.',
        lessons: ['js-essentials', 'closures-scope', 'this-classes', 'errors-js', 'iterators-generators'],
        build: 'An in-memory <code>TaskStore</code> class with private fields, custom error classes and a generator that pages through tasks.' },
      { when: 'Week 3', title: 'Async foundations & the event loop', goal: 'You can explain, without notes, the event loop phases and why sync code blocks everything.',
        lessons: ['blocking-vs-nonblocking', 'callbacks', 'event-loop', 'microtasks'],
        build: 'Score 10 in a row on “Predict the output” at the Tricky level in the <a href="#/lab">Event loop lab</a>.' },
      { when: 'Week 4', title: 'Promises & async/await', goal: 'You write promise code with no waterfalls, no lost errors and no floating promises.',
        lessons: ['promises', 'promise-combinators', 'async-await', 'async-errors', 'timers'],
        build: 'A script that fetches 3 public APIs in parallel with a 2s timeout each, and prints a combined report even when one fails (<code>allSettled</code>).' },
      { when: 'Week 5', title: 'In-flight promises & concurrency', goal: 'You can dedupe in-flight work, cap concurrency and cancel what nobody needs any more.',
        lessons: ['inflight-promises', 'concurrency-control', 'cancellation'],
        build: 'A <code>getUser(id)</code> with single-flight + TTL cache, and a crawler that fetches 500 URLs with a pool of 10, retries with backoff, and stops on Ctrl+C via AbortController.' },
      { when: 'Week 6', title: 'Core modules I: files, events, buffers', goal: 'You’re comfortable with fs/promises, path, EventEmitter and binary data.',
        lessons: ['fs', 'path-url', 'events', 'buffers', 'process-env'],
        build: 'A log watcher: tail a file, emit <code>"error-line"</code> events, and print a summary on SIGINT.' },
      { when: 'Week 7', title: 'Core modules II: streams & processes', goal: 'You can process a 5GB file in constant memory and run other programs safely.',
        lessons: ['streams', 'child-process', 'crypto', 'util-misc'],
        build: 'A <code>csv2jsonl</code> transform stream with <code>pipeline()</code> + gzip, and a script that hashes every file in a folder with a streaming sha256.' },
      { when: 'Week 8', title: 'How Node works inside', goal: 'You know where the thread pool fits, what blocks the loop, and how to use more than one core.',
        lessons: ['architecture', 'libuv-threadpool', 'v8-memory', 'blocking-loop', 'worker-threads', 'cluster', 'profiling'],
        build: 'Take a CPU-heavy endpoint, measure event loop delay with <code>monitorEventLoopDelay</code>, move the work to a worker pool, and show the before/after.' },
      { when: 'Week 9', title: 'Building HTTP services', goal: 'You can build a validated, well-structured REST API on http, Express or Fastify.',
        lessons: ['http-server', 'express', 'fastify', 'rest-api'],
        build: 'A <b>Bookmarks API</b>: CRUD, zod validation, cursor pagination, problem+json errors. Write it on Fastify or Express.' },
      { when: 'Week 10', title: 'Auth, data & real-time', goal: 'Your API has real users, a real database and live updates.',
        lessons: ['auth', 'databases', 'websockets', 'http-clients'],
        build: 'Add Postgres (with transactions), login with hashed passwords + sessions, and a WebSocket/SSE feed of new bookmarks.' },
      { when: 'Week 11', title: 'Quality: tests, types, tooling', goal: 'Your service has tests, types, lint and structured logs.',
        lessons: ['testing', 'testing-frameworks', 'debugging', 'typescript', 'linting-tooling', 'logging'],
        build: 'Convert the Bookmarks API to TypeScript, add unit + integration tests (real DB in Docker), pino logs with request ids.' },
      { when: 'Week 12', title: 'Production', goal: 'You can ship it, keep it up, see inside it, and scale it.',
        lessons: ['config', 'security', 'graceful-shutdown', 'deploy', 'observability', 'scaling', 'perf-tuning', 'ecosystem'],
        build: 'Dockerise it (non-root, multi-stage), add graceful shutdown + health checks, Prometheus metrics, a BullMQ background job, and load-test it with autocannon.' },
    ],

    projects: [
      ['🧰 A real CLI tool', 'An npm-installable CLI (e.g. a project scaffolder or an image resizer) with argument parsing, progress output, exit codes and tests.', ['process.argv', 'parseArgs', 'fs/promises', 'streams', 'npm publish']],
      ['🕷️ Polite web crawler', 'Crawl a site with a concurrency pool, retries, robots.txt, de-duplicated in-flight requests and cancellation.', ['fetch', 'p-limit', 'AbortController', 'single-flight', 'backoff']],
      ['💬 Real-time chat', 'Rooms, presence, typing indicators and history; scale it to two instances with Redis pub/sub.', ['WebSockets', 'Redis', 'events', 'graceful shutdown']],
      ['📈 URL shortener at scale', 'REST API + Postgres + Redis cache, rate limiting, click analytics through a queue, metrics and load tests.', ['Fastify', 'Postgres', 'caching', 'BullMQ', 'observability']],
      ['🎞️ File processing pipeline', 'Upload big files, stream them through transforms (hash, compress, thumbnail) without loading them into memory, offload CPU work to workers.', ['streams', 'backpressure', 'worker_threads', 'zlib', 'crypto']],
      ['🧪 A tiny framework', 'Write your own mini-Express: router, middleware chain, error handler, JSON body parser. You’ll never be confused by middleware again.', ['http', 'middleware', 'closures', 'async errors']],
    ],

    milestones: [
      ['🌱 Beginner', [
        'Run scripts, use npm scripts, and explain <code>dependencies</code> vs <code>devDependencies</code>.',
        'Choose between CommonJS and ESM for a new project and explain the difference.',
        'Read and write files with <code>fs/promises</code> and handle <code>ENOENT</code>.',
        'Explain why <code>readFileSync</code> in a request handler is a bad idea.',
        'Write async code with <code>async/await</code> and <code>try/catch</code>.',
      ]],
      ['🌿 Intermediate', [
        'Predict the output order of code mixing <code>nextTick</code>, promises, <code>setTimeout</code> and <code>setImmediate</code>.',
        'Spot an accidental <code>await</code> waterfall and fix it with <code>Promise.all</code>.',
        'Cap concurrency, add timeouts with <code>AbortSignal.timeout()</code>, and dedupe in-flight requests.',
        'Use streams with <code>pipeline()</code> and explain backpressure.',
        'Build a tested, validated REST API with a database and auth.',
      ]],
      ['🌳 Advanced', [
        'Explain which operations use the libuv thread pool and when to resize it.',
        'Diagnose a blocked event loop, a memory leak and a slow endpoint with profiles and heap snapshots.',
        'Move CPU work to worker threads and scale across cores and machines.',
        'Ship a service with graceful shutdown, health checks, metrics, traces and structured logs.',
        'Review a codebase for unhandled rejections, floating promises and unbounded concurrency.',
      ]],
    ],

    tips: [
      '<b>Always predict before you run.</b> Most async misunderstandings only show up when your guess is wrong.',
      'When output order surprises you, open the <a href="#/lab">Event loop lab</a> and rebuild the same program there.',
      'Learn the <b>standard library first</b> (fs, events, streams, http). Frameworks are thin layers on top — they make more sense afterwards.',
      'Read the <b>source of a small package</b> you use (e.g. <code>p-limit</code>, <code>ms</code>, <code>debug</code>). It’s the fastest way to learn idiomatic Node.',
      'Turn on <code>"strict": true</code> in TypeScript and the <code>@typescript-eslint/no-floating-promises</code> rule — they catch the bugs this course warns about.',
      'Stay on an <b>LTS</b> release for real work, and read the release notes when you upgrade a major version.',
      'Explain each lesson out loud in three sentences. If you can’t, re-read the “Picture it” analogy and the gotchas.',
    ],

    resources: [
      ['📘 Official', [
        ['Node.js API docs', 'https://nodejs.org/api/', 'the reference — every module, every option'],
        ['Learn Node.js (official guides)', 'https://nodejs.org/en/learn', 'including the event loop and “Don’t block the event loop” guides'],
        ['Node.js releases & LTS schedule', 'https://nodejs.org/en/about/previous-releases', 'which version to use'],
        ['Node.js on GitHub', 'https://github.com/nodejs/node', 'source code, issues, changelogs'],
      ]],
      ['🔁 Async & internals', [
        ['libuv design overview', 'https://docs.libuv.org/en/v1.x/design.html', 'the loop phases from the C side'],
        ['MDN: Using promises', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises', 'the clearest promise guide'],
        ['V8 blog', 'https://v8.dev/blog', 'how the JavaScript engine works and gets faster'],
        ['This course’s Event loop lab', '#/lab', 'every playground on one page'],
      ]],
      ['🛠️ Frameworks & tools', [
        ['Express', 'https://expressjs.com/', 'the classic, huge ecosystem'],
        ['Fastify', 'https://fastify.dev/', 'fast, schema-first, great plugins'],
        ['Vitest', 'https://vitest.dev/', 'modern test runner'],
        ['TypeScript handbook', 'https://www.typescriptlang.org/docs/handbook/intro.html', 'types for your Node code'],
      ]],
      ['🛡️ Production', [
        ['OWASP Node.js cheat sheet', 'https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html', 'security checklist'],
        ['OpenTelemetry for JavaScript', 'https://opentelemetry.io/docs/languages/js/', 'traces and metrics'],
        ['Docker: Node.js guide', 'https://docs.docker.com/guides/nodejs/', 'containerising Node apps'],
        ['npm docs', 'https://docs.npmjs.com/', 'packages, scripts, publishing'],
      ]],
    ],
  };
})(window.SD);
