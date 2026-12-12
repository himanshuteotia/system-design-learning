// Node.js lessons — 🌐 Servers & APIs (web).
(function (SD) {
  'use strict';
  SD.ndAdd([

    {
      id: 'http-server',
      stage: 'web',
      level: 1,
      e: '🌍',
      title: 'The http module from scratch',
      one: '<code>node:http</code> gives you a raw HTTP server: one callback per request, with <code>req</code> (a readable stream) and <code>res</code> (a writable one). Every Node framework is built on it.',
      why: 'Express, Fastify, Koa and Nest all sit on top of <code>http.createServer</code>. When a request hangs, a body is too big, a load balancer returns random 502s or a deploy drops connections, the cause is almost always at this layer: a missing <code>res.end()</code>, an unbounded body read, or a keep-alive timeout shorter than the proxy’s. Knowing the raw module makes you much faster at debugging every framework.',
      analogy: { e: '📮', t: 'A raw HTTP server is a post office counter with no forms. Every letter (<code>req</code>) arrives as a stream of pages you have to read yourself, and you write the reply (<code>res</code>) by hand: status, headers, then the body. A framework is the clerk who sorts the letters into the right trays and fills in the standard forms for you.' },
      sections: [
        {
          h: 'Your first server: req and res',
          p: '<p><code>http.createServer(listener)</code> calls <code>listener(req, res)</code> once per request.</p><ul><li><b><code>req</code></b> is an <code>http.IncomingMessage</code>: method, URL, HTTP version, headers, and the body as a <b>Readable stream</b>. Header names are always <b>lower-case</b>.</li><li><b><code>res</code></b> is an <code>http.ServerResponse</code>. It works like a <b>Writable stream</b> (<code>write()</code>, <code>end()</code>, backpressure, works with <code>pipeline</code>): you set the status and headers first, then write the body, then <b>must</b> call <code>end()</code>.</li></ul><p><code>req.url</code> is only the path and query (<code>/hello?lang=en</code>), not a full URL. Parse it with <code>new URL(req.url, \'http://localhost\')</code>.</p>',
          code: `// basics.mjs — what is inside req and res?
import http from 'node:http';
import { Readable } from 'node:stream';

const server = http.createServer((req, res) => {
  console.log(req.method, req.url, req.httpVersion);
  console.log('user-agent:', req.headers['user-agent']);   // header names are lower-cased
  console.log('req is a Readable:', req instanceof Readable);

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.write('Hello, ');                                     // res is a Writable stream
  res.end('world\\n');                                        // end() = last chunk + finish
});

server.listen(0, async () => {
  const { port } = server.address();
  const r = await fetch(\`http://localhost:\${port}/hello?lang=en\`, { headers: { 'User-Agent': 'demo/1.0' } });
  console.log(r.status, r.headers.get('content-type'), JSON.stringify(await r.text()));
  server.close();
});`,
          lang: 'mjs',
          out: `GET /hello?lang=en 1.1
user-agent: demo/1.0
req is a Readable: true
200 text/plain; charset=utf-8 "Hello, world\\n"`,
          tip: '<code>listen(0)</code> asks the OS for any free port; <code>server.address().port</code> tells you which one. Great for tests and demos.',
        },
        {
          h: 'A tiny JSON API, routing by hand',
          p: '<p>There is no router in <code>node:http</code>. You look at <code>req.method</code> and the path yourself. This file shows the three jobs every API does: <b>route</b>, <b>read a JSON body safely</b>, and <b>send JSON</b>.</p><ul><li><b>Sending JSON</b>: <code>JSON.stringify</code>, set <code>Content-Type</code>, and set <code>Content-Length</code> with <code>Buffer.byteLength</code> (bytes, not characters — “é” is 2 bytes).</li><li><b>Reading a body</b>: <code>for await (const chunk of req)</code> collects the stream. Check the <code>Content-Type</code> first, count bytes as they arrive and <b>stop at a limit</b>, then parse inside <code>try/catch</code>.</li><li><b>Status codes</b>: 201 + <code>Location</code> for created, 400 for bad input, 404, 413 (too large), 415 (wrong media type), 500 for bugs.</li></ul>',
          code: `// server.mjs — a tiny JSON API with nothing but node:http
import http from 'node:http';

const MAX_BODY = 1_000_000; // 1 MB
const todos = [{ id: 1, title: 'Buy milk', done: false }];

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

async function readJson(req) {
  const type = req.headers['content-type'] ?? '';
  if (!type.startsWith('application/json')) {
    throw Object.assign(new Error('Expected application/json'), { status: 415 });
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {          // req is a Readable stream
    size += chunk.length;
    if (size > MAX_BODY) {
      throw Object.assign(new Error('Body too large'), { status: 413 });
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('Invalid JSON'), { status: 400 });
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (req.method === 'GET' && url.pathname === '/todos') {
      return sendJson(res, 200, todos);
    }
    const match = url.pathname.match(/^\\/todos\\/(\\d+)$/);
    if (req.method === 'GET' && match) {
      const todo = todos.find((t) => t.id === Number(match[1]));
      return todo ? sendJson(res, 200, todo) : sendJson(res, 404, { error: 'Not found' });
    }
    if (req.method === 'POST' && url.pathname === '/todos') {
      const input = await readJson(req);
      if (typeof input.title !== 'string' || input.title.trim() === '') {
        return sendJson(res, 400, { error: 'title is required' });
      }
      const todo = { id: todos.length + 1, title: input.title.trim(), done: false };
      todos.push(todo);
      res.setHeader('Location', \`/todos/\${todo.id}\`);
      return sendJson(res, 201, todo);
    }
    sendJson(res, 404, { error: \`No route for \${req.method} \${url.pathname}\` });
  } catch (err) {
    const status = err.status ?? 500;
    if (status === 500) console.error(err);
    if (status === 413) res.setHeader('Connection', 'close');
    sendJson(res, status, { error: status === 500 ? 'Internal error' : err.message });
  }
});

const PORT = Number(process.env.PORT ?? 3000);
server.listen(PORT, () => console.log(\`Listening on http://localhost:\${PORT}\`));`,
          lang: 'mjs',
          tip: 'Without a size limit, one client can send a 2 GB body and your process will happily buffer it in memory until it crashes. Frameworks set a default limit (Express: 100 kb, Fastify: 1 MiB) — raw <code>http</code> has none.',
        },
        {
          h: 'Trying it with curl',
          p: '<p>Run <code>node server.mjs</code> and hit it from another terminal. <code>-i</code> shows the status line and headers. (Each response is shown on its own line.)</p><p>Look at the headers Node added for you: <code>Date</code>, <code>Connection: keep-alive</code> and <code>Keep-Alive: timeout=5</code>.</p>',
          code: `curl -s localhost:3000/todos
curl -s -i -X POST localhost:3000/todos \\
  -H 'Content-Type: application/json' -d '{"title":"Write docs"}'
curl -s localhost:3000/todos/9
curl -s -X POST localhost:3000/todos -H 'Content-Type: application/json' -d '{oops'
curl -s -X POST localhost:3000/todos -d 'title=hi'          # form body, not JSON
head -c 2000000 /dev/zero | curl -s -X POST localhost:3000/todos \\
  -H 'Content-Type: application/json' --data-binary @-     # 2 MB body
curl -s -X DELETE localhost:3000/todos`,
          lang: 'sh',
          out: `[{"id":1,"title":"Buy milk","done":false}]
HTTP/1.1 201 Created
Location: /todos/2
Content-Type: application/json; charset=utf-8
Content-Length: 42
Date: Sat, 17 Oct 2026 10:35:03 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":2,"title":"Write docs","done":false}
{"error":"Not found"}
{"error":"Invalid JSON"}
{"error":"Expected application/json"}
{"error":"Body too large"}
{"error":"No route for DELETE /todos"}`,
        },
        {
          h: 'res is a stream: send big things without buffering',
          p: '<p>Because <code>res</code> is writable, you can stream a file, a database cursor or a proxied response straight into it. Use <code>stream/promises</code> <code>pipeline()</code>: it handles <b>backpressure</b> (pauses reading when the client is slow) and <b>cleans up</b> both sides if the client disconnects halfway.</p><p>If you don’t know the size up front, leave out <code>Content-Length</code>: Node switches to <code>Transfer-Encoding: chunked</code> automatically.</p>',
          code: `// res is writable-stream-like, so you can pipe straight into it
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';

http.createServer(async (req, res) => {
  if (req.url !== '/export.csv') return res.writeHead(404).end();
  const file = './data/orders.csv';
  const { size } = await stat(file);
  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Length': size,
    'Content-Disposition': 'attachment; filename="orders.csv"',
  });
  try {
    await pipeline(createReadStream(file), res);   // handles backpressure + cleanup
  } catch (err) {
    console.error('export aborted:', err.code);    // e.g. client disconnected mid-download
  }
}).listen(3000);`,
          lang: 'mjs',
          tip: '<code>res</code> is not technically a <code>stream.Writable</code> instance (<code>res instanceof Writable</code> is <code>false</code>; it extends the older <code>OutgoingMessage</code>), but it implements the same interface, so <code>pipeline</code> and <code>.pipe()</code> work.',
        },
        {
          h: 'Keep-alive and connections',
          p: '<p>HTTP/1.1 keeps the TCP connection open after a response so the next request can reuse it (no new handshake, no new TLS). Node’s server does this by default and closes a connection after it has been idle for <code>keepAliveTimeout</code> (5 s). That is the <code>Keep-Alive: timeout=5</code> header you saw.</p><ul><li><b>Behind a load balancer</b> (AWS ALB, nginx, Cloud Run…), the LB also keeps connections to Node open. If Node closes an idle connection at the same moment the LB sends a new request on it, the LB returns a <b>502</b>. Fix: make Node’s <code>keepAliveTimeout</code> <b>longer</b> than the LB’s idle timeout (ALB default: 60 s).</li><li><code>server.close()</code> stops accepting new connections and waits for open ones. Since Node 19 it also closes <b>idle</b> keep-alive connections; <code>server.closeAllConnections()</code> force-closes active ones too (see the graceful-shutdown lesson).</li><li><b>HTTP/2</b> lives in a separate module, <code>node:http2</code>. Most apps let the proxy speak HTTP/2 to browsers and HTTP/1.1 to Node.</li></ul>',
        },
        {
          h: 'Server timeouts you should set on purpose',
          p: '<ul><li><code>requestTimeout</code> (default <b>300 s</b>): the whole request — headers and body — must arrive within this time, or Node replies 408 and closes the connection. Protects against slow-upload attacks.</li><li><code>headersTimeout</code> (default <b>60 s</b>): time allowed to receive the complete headers (defends against Slowloris). Must be ≤ <code>requestTimeout</code>.</li><li><code>keepAliveTimeout</code> (default <b>5 s</b>): how long an idle keep-alive socket stays open.</li><li><code>timeout</code> (default <b>0</b> = off): socket inactivity timeout.</li><li><code>maxHeaderSize</code> (default <b>16 KiB</b>): bigger header blocks get <code>431 Request Header Fields Too Large</code>.</li></ul><p>None of these limits how long <b>your handler</b> may take to respond. If your code awaits a hung database forever, the client waits forever. Put timeouts on your outgoing calls too.</p>',
          code: `// timeouts.mjs — the server-side timeouts you should know
import http from 'node:http';

const defaults = http.createServer();
const { requestTimeout, headersTimeout, keepAliveTimeout, timeout } = defaults;
console.log({ requestTimeout, headersTimeout, keepAliveTimeout, timeout });

const server = http.createServer({
  requestTimeout: 30_000,    // whole request (headers + body) must arrive within 30 s
  headersTimeout: 10_000,    // headers within 10 s (must be <= requestTimeout)
  keepAliveTimeout: 65_000,  // idle keep-alive socket: longer than the LB's 60 s idle timeout
  maxHeaderSize: 16 * 1024,  // bytes; bigger header blocks get 431
}, (req, res) => res.end('ok'));
console.log(server.requestTimeout, server.headersTimeout, server.keepAliveTimeout);

try {
  http.createServer({ requestTimeout: 5_000, headersTimeout: 10_000 });
} catch (err) {
  console.log(err.code);
}`,
          lang: 'mjs',
          out: `{
  requestTimeout: 300000,
  headersTimeout: 60000,
  keepAliveTimeout: 5000,
  timeout: 0
}
30000 10000 65000
ERR_OUT_OF_RANGE`,
        },
        {
          h: 'Errors: one bad request must not kill the process',
          p: '<p>If your request listener <b>throws</b>, or returns a promise that <b>rejects</b>, nothing catches it: since Node 15 an unhandled rejection crashes the whole process, taking every other user’s request down with it. Wrap the handler once and turn errors into a 500.</p><p>Requests so broken they can’t be parsed (bad request line, huge headers) never reach your handler at all; they fire <code>clientError</code>. Node already answers those with a 400; add a listener only if you want to log or customise it.</p>',
          code: `// errors.mjs — keep one bad request from killing the whole process
import http from 'node:http';

function handler(fn) {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (err) {
      console.error(\`\${req.method} \${req.url} failed:\`, err.message);
      if (res.headersSent) return res.destroy();      // too late for a clean error page
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end('{"error":"Internal error"}');
    }
  };
}

const server = http.createServer(handler(async (req, res) => {
  const report = await buildReport(req);              // may throw / reject
  res.end(JSON.stringify(report));
}));

// malformed HTTP (bad request line, headers too large, ...) never reaches the handler
server.on('clientError', (err, socket) => {
  if (err.code === 'ECONNRESET' || !socket.writable) return socket.destroy();
  socket.end('HTTP/1.1 400 Bad Request\\r\\nConnection: close\\r\\n\\r\\n');
});

async function buildReport(req) { throw new Error('db down'); }
server.listen(3000);`,
          lang: 'mjs',
          tip: 'Check <code>res.headersSent</code> before writing an error response. If you already streamed half a file, the status line is gone; the only honest thing to do is destroy the socket so the client sees a broken download, not a “successful” truncated one.',
        },
        {
          h: 'What a framework adds on top',
          p: '<table class="cmp-table"><tr><th>You write by hand with node:http</th><th>A framework gives you</th></tr><tr><td><code>if (method === …)</code> and regexes on the path</td><td>A router with params: <code>/todos/:id</code> → <code>req.params.id</code></td></tr><tr><td>Collect chunks, size limit, <code>JSON.parse</code></td><td>Body parsers with limits and content-type checks</td></tr><tr><td><code>JSON.stringify</code> + headers</td><td><code>res.json()</code> / return a value</td></tr><tr><td>try/catch in every handler</td><td>Central error handling, async errors caught</td></tr><tr><td>Copy-paste auth/logging into each route</td><td>Middleware / hooks / plugins</td></tr><tr><td>Hand-written checks</td><td>Schema validation (Fastify) and typed requests</td></tr><tr><td>Start a real port in tests</td><td>Test helpers (<code>app.inject</code>, supertest)</td></tr></table><p>Use raw <code>http</code> for tiny internal tools, health endpoints, proxies and learning. Use a framework for anything with more than a handful of routes.</p>',
        },
      ],
      gotchas: [
        'Forgetting <code>res.end()</code> on one code path (often an early <code>if</code>) leaves that request hanging until the client or a proxy gives up.',
        '<code>Content-Length</code> must be the <b>byte</b> length. Using <code>body.length</code> on a string with emoji or accented letters makes the client cut the body short or wait for bytes that never come.',
        'Calling <code>res.setHeader()</code> or <code>res.writeHead()</code> after the first <code>res.write()</code> throws <code>ERR_HTTP_HEADERS_SENT</code>. Headers go first.',
        '<code>req.url</code> is a path, not a URL: <code>new URL(req.url)</code> throws. Pass a base: <code>new URL(req.url, \'http://localhost\')</code>.',
        'An <code>async</code> request listener that rejects is an <b>unhandled rejection</b>: the process exits. Always wrap handlers in try/catch.',
        'Node’s default <code>keepAliveTimeout</code> (5 s) is shorter than most load balancers’ idle timeout, which causes rare, hard-to-reproduce 502s under real traffic.',
      ],
      tryit: [
        { task: 'Add <code>DELETE /todos/:id</code> to the server: respond <b>204</b> with no body if it existed, 404 otherwise.', hint: 'A 204 response must not have a body: <code>res.writeHead(204).end()</code>.', sol: `const del = url.pathname.match(/^\\/todos\\/(\\d+)$/);
if (req.method === 'DELETE' && del) {
  const i = todos.findIndex((t) => t.id === Number(del[1]));
  if (i === -1) return sendJson(res, 404, { error: 'Not found' });
  todos.splice(i, 1);
  return res.writeHead(204).end();
}`, lang: 'mjs' },
        { task: 'Return <b>405 Method Not Allowed</b> with an <code>Allow</code> header when someone calls <code>PUT /todos</code>.', sol: `if (url.pathname === '/todos' && !['GET', 'POST'].includes(req.method)) {
  res.setHeader('Allow', 'GET, POST');
  return sendJson(res, 405, { error: \`\${req.method} not allowed\` });
}`, lang: 'mjs' },
        { task: 'Add a <code>GET /health</code> route that returns <code>{ status: "ok", uptime: &lt;seconds&gt; }</code> and is checked <b>before</b> any other route.', sol: `if (req.method === 'GET' && url.pathname === '/health') {
  return sendJson(res, 200, { status: 'ok', uptime: Math.round(process.uptime()) });
}`, lang: 'mjs' },
        { task: 'Prove the size limit works: send a 2 MB body with curl and confirm you get 413, and that the server’s memory doesn’t jump.', hint: 'Pipe <code>head -c 2000000 /dev/zero</code> into <code>curl --data-binary @-</code>, and watch <code>process.memoryUsage().rss</code>.', sol: `head -c 2000000 /dev/zero | curl -s -X POST localhost:3000/todos \\
  -H 'Content-Type: application/json' --data-binary @-
# {"error":"Body too large"}`, lang: 'sh' },
      ],
      quiz: [
        { q: 'What kind of object is <code>req</code> in <code>http.createServer((req, res) =&gt; …)</code>?', opts: ['A plain object with a <code>body</code> string', 'A Readable stream (<code>http.IncomingMessage</code>)', 'A Promise that resolves to the body', 'A Buffer'], a: 1, why: '<code>req</code> is an <code>IncomingMessage</code>, which is a Readable stream. The body is not parsed for you; you read it chunk by chunk.' },
        { q: 'Why count bytes while reading a request body?', opts: ['To set Content-Length on the response', 'So you can reject huge bodies (413) before they exhaust memory', 'Because JSON.parse needs the length', 'To enable keep-alive'], a: 1, why: 'Raw <code>http</code> has no body limit. Counting while streaming lets you stop as soon as a client sends more than you allow.' },
        { q: 'Your API sits behind a load balancer with a 60 s idle timeout and you see occasional 502s. What should you change?', opts: ['Lower <code>requestTimeout</code> to 5 s', 'Set Node’s <code>keepAliveTimeout</code> above 60 s', 'Disable keep-alive on the load balancer', 'Set <code>maxHeaderSize</code> higher'], a: 1, why: 'Node closes idle sockets after 5 s by default. If it closes one just as the LB reuses it, the LB returns 502. Node’s idle timeout should be longer than the LB’s.' },
        { q: 'What happens if an <code>async</code> request handler throws and nothing catches it (Node 15+)?', opts: ['Node sends a 500 automatically', 'The request is retried', 'An unhandled rejection crashes the process', 'Nothing; the error is ignored'], a: 2, why: 'Raw <code>http</code> doesn’t look at the promise your handler returns. The rejection is unhandled and, by default, terminates the process.' },
        { q: 'Which default protects against clients that send headers extremely slowly (Slowloris)?', opts: ['<code>keepAliveTimeout</code>', '<code>headersTimeout</code>', '<code>server.timeout</code>', '<code>maxHeadersCount</code>'], a: 1, why: '<code>headersTimeout</code> (60 s by default) limits how long Node waits for the complete request headers.' },
        { q: 'You call <code>res.setHeader(\'X-Id\', id)</code> after <code>res.write(\'partial\')</code>. What happens?', opts: ['The header is added to the end', 'It throws <code>ERR_HTTP_HEADERS_SENT</code>', 'It’s silently ignored', 'The body is re-sent with the header'], a: 1, why: 'The first <code>write()</code> sends the status line and headers. After that, headers can’t change.' },
      ],
      keywords: ['http.createServer', 'IncomingMessage', 'ServerResponse', 'status code', 'Content-Type', 'Content-Length', 'body size limit', 'keep-alive', 'keepAliveTimeout', 'requestTimeout', 'headersTimeout', 'chunked encoding'],
      docs: [
        ['Node.js HTTP module', 'https://nodejs.org/api/http.html'],
        ['http.createServer options', 'https://nodejs.org/api/http.html#httpcreateserveroptions-requestlistener'],
        ['MDN: HTTP response status codes', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status'],
        ['MDN: An overview of HTTP', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview'],
      ],
      related: ['express', 'streams', 'rest-api', 'graceful-shutdown', 'http-clients'],
    },

    {
      id: 'express',
      stage: 'web',
      level: 1,
      e: '🚂',
      title: 'Express: routes and the middleware pipeline',
      one: 'Express turns <code>node:http</code> into a chain of small functions — <b>middleware</b> — that each get <code>(req, res, next)</code> and either answer or pass the request on.',
      why: 'Express is still the most-used Node web framework, and its <code>(req, res, next)</code> model shows up everywhere — in tutorials, in Nest, in thousands of plugins. Most Express bugs are <b>pipeline</b> bugs: middleware in the wrong order, a missing <code>next()</code> that hangs requests, an error handler with three parameters that never runs, or an async error that (in Express 4) crashed the process. Understanding the pipeline fixes all of them.',
      analogy: { e: '🏭', t: 'Express is a factory conveyor belt. Each station (middleware) looks at the item, maybe adds a label or rejects it, then pushes it along with <code>next()</code>. The last station packs and ships it (<code>res.json</code>). A station that neither ships nor pushes the item on stops the whole belt for that item — the request hangs.' },
      sections: [
        {
          h: 'Hello Express',
          p: '<p>Install it and you get: a router with path parameters (<code>req.params.id</code>), helpers like <code>res.status()</code>, <code>res.json()</code>, <code>res.location()</code>, and <code>express.json()</code> to parse bodies (100 kb limit by default). Compare this file with the raw <code>http</code> version from the previous lesson: same API, a third of the code.</p>',
          code: `npm init -y
npm pkg set type=module
npm install express          # Express 5 is the "latest" tag on npm
node --watch app.mjs         # restart on file changes`,
          lang: 'sh',
        },
        {
          h: 'The same todo API in Express',
          p: '<p><code>app.get(path, handler)</code>, <code>app.post</code>, <code>app.put</code>, <code>app.patch</code>, <code>app.delete</code> register routes. <code>app.use(fn)</code> registers middleware for every path (or for a prefix: <code>app.use(\'/api\', fn)</code>).</p>',
          code: `// app.mjs — the same todo API as before, now with Express
import express from 'express';

const app = express();
app.use(express.json({ limit: '100kb' }));       // parses JSON bodies into req.body

const todos = [{ id: 1, title: 'Buy milk', done: false }];

app.get('/todos', (req, res) => {
  res.json(todos);                                 // sets Content-Type + status 200
});

app.get('/todos/:id', (req, res) => {
  const todo = todos.find((t) => t.id === Number(req.params.id));
  if (!todo) return res.status(404).json({ error: 'Not found' });
  res.json(todo);
});

app.post('/todos', (req, res) => {
  const title = req.body?.title?.trim();
  if (!title) return res.status(400).json({ error: 'title is required' });
  const todo = { id: todos.length + 1, title, done: false };
  todos.push(todo);
  res.status(201).location(\`/todos/\${todo.id}\`).json(todo);
});

app.listen(3000, () => console.log('API on http://localhost:3000'));`,
          lang: 'mjs',
          tip: 'Use <code>return res.status(404).json(…)</code> in early exits. Without the <code>return</code>, the function keeps going and tries to send a second response: <code>ERR_HTTP_HEADERS_SENT</code>.',
        },
        {
          h: 'How middleware works (build a mini Express)',
          p: '<p>Express keeps a <b>stack</b> of functions. For each request it calls the first one with a <code>next</code> function; calling <code>next()</code> runs the next layer, <code>next(err)</code> skips straight to the <b>error handlers</b>. A middleware must do one of three things: <b>send a response</b>, <b>call <code>next()</code></b>, or <b>call <code>next(err)</code></b>.</p><p>Express tells error handlers apart by the number of declared parameters: <b>four</b> (<code>err, req, res, next</code>). This 20-line imitation does the same:</p>',
          code: `// mini-express.mjs — the middleware idea in ~20 lines (no Express needed)
function createApp() {
  const stack = [];
  return {
    use(fn) { stack.push(fn); },
    handle(req, res) {
      let i = 0;
      const next = (err) => {
        const layer = stack[i++];
        if (!layer) return;                              // fell off the end (Express would 404)
        const isErrorHandler = layer.length === 4;       // Express checks the arity too!
        try {
          if (err && isErrorHandler) layer(err, req, res, next);
          else if (!err && !isErrorHandler) layer(req, res, next);
          else next(err);                                // skip layers of the wrong kind
        } catch (e) { next(e); }
      };
      next();
    },
  };
}

const app = createApp();
app.use((req, res, next) => { console.log('1 logger', req.url); next(); });
app.use((req, res, next) => {
  if (!req.headers.authorization) return next(new Error('no token')); // jump to error handler
  console.log('2 auth ok'); next();
});
app.use((req, res, next) => { console.log('3 route handler'); res.body = 'orders'; });
app.use((err, req, res, next) => { console.log('4 error handler:', err.message); res.body = \`401 \${err.message}\`; });

const r1 = {}; app.handle({ url: '/orders', headers: { authorization: 'Bearer x' } }, r1);
console.log('->', r1.body);
const r2 = {}; app.handle({ url: '/orders', headers: {} }, r2);
console.log('->', r2.body);`,
          lang: 'mjs',
          out: `1 logger /orders
2 auth ok
3 route handler
-> orders
1 logger /orders
4 error handler: no token
-> 401 no token`,
        },
        {
          h: 'Order matters',
          p: '<p>Middleware runs in the order you register it, top to bottom. A typical layout:</p><ol><li>Request id / logging, security headers, CORS.</li><li>Static files (no need to parse JSON or check auth for <code>logo.png</code>).</li><li>Body parsers — <b>before</b> any route that reads <code>req.body</code>.</li><li>Auth, mounted on the paths that need it.</li><li>Routers.</li><li>The 404 handler — a normal middleware <b>after</b> all routes, so it only runs if nothing matched.</li><li>The error handler — <b>last</b>.</li></ol>',
          code: `import express from 'express';
import { requireUser } from './auth.mjs';
import { ordersRouter } from './routes/orders.mjs';

const app = express();

// 1. things every request needs, cheapest first
app.use(requestId);                               // tag the request before anything logs
app.use(express.static('public'));                // public files: no auth, no JSON parsing
app.use(express.json());                          // must come BEFORE routes that read req.body

// 2. auth only for the API (mounted on a path prefix)
app.use('/api', requireUser);

// 3. routes
app.use('/api/orders', ordersRouter);

// 4. nothing matched -> 404 (normal middleware, placed AFTER all routes)
app.use((req, res) => res.status(404).json({ error: \`No route for \${req.method} \${req.path}\` }));

// 5. error handler: FOUR arguments, registered LAST
app.use((err, req, res, next) => { /* see next section */ });

function requestId(req, res, next) {
  req.id = req.get('x-request-id') ?? crypto.randomUUID();
  res.set('x-request-id', req.id);
  next();                                         // forget this and the request hangs forever
}`,
          lang: 'mjs',
        },
        {
          h: 'Error handling (and async errors in Express 5)',
          p: '<p>Throw (or <code>next(err)</code>) anywhere, and Express jumps to the next error-handling middleware. Put one central handler at the end that maps errors to status codes and hides internals from clients.</p><p><b>Express 5</b> (stable since September 2024, and the default on npm since 5.1) catches a <b>rejected promise</b> returned from a handler or middleware and forwards it to <code>next(err)</code>. In <b>Express 4</b>, an error thrown after an <code>await</code> was an unhandled rejection: the request hung or the process crashed, which is why so many codebases have an <code>asyncHandler</code> wrapper.</p>',
          code: `import express from 'express';
import { db } from './db.mjs';

const app = express();

// Express 5: a rejected promise from an async handler is passed to next(err) for you
app.get('/api/orders/:id', async (req, res) => {
  const order = await db.orders.findById(req.params.id);   // if this throws -> error handler
  if (!order) throw new NotFoundError('order', req.params.id);
  res.json(order);
});

// Express 4 needed this wrapper (or the express-async-errors package):
// const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

class NotFoundError extends Error {
  constructor(what, id) { super(\`\${what} \${id} not found\`); this.status = 404; }
}

// error-handling middleware: exactly 4 parameters, even if you don't use \`next\`
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);          // let Express close the connection
  const status = err.status ?? err.statusCode ?? 500;
  if (status >= 500) console.error({ err, path: req.path }, 'unhandled error');
  res.status(status).json({
    error: status >= 500 ? 'Internal Server Error' : err.message,   // never leak stack traces
  });
});`,
          lang: 'mjs',
          tip: 'Errors thrown inside callbacks (e.g. a <code>setTimeout</code> or an old-style <code>fs.readFile(cb)</code>) are not part of the promise, so Express can’t see them. Promisify, or call <code>next(err)</code> yourself.',
        },
        {
          h: 'Express 5 changes you will notice',
          p: '<p>Express 5 upgraded its path matcher (<code>path-to-regexp</code>) and removed old APIs. The big ones when migrating from 4 (check the official migration guide for the full list):</p>',
          code: `// Express 4                       ->  Express 5 (path-to-regexp v8 syntax)
app.get('/files/*', h);            //  app.get('/files/*filepath', h)   req.params.filepath is an array
app.get('*', h);                   //  app.get('/*splat', h)  — or '/{*splat}' to also match '/'
app.get('/:file.:ext?', h);        //  app.get('/:file{.:ext}', h)       optional parts use braces
app.get('/user/:id(\\\\d+)', h);     //  no inline regex: validate req.params.id yourself (or use zod)

// other changes you will notice
req.body;          // undefined (not {}) when no parser handled the body (e.g. other Content-Type)
req.query = {};    // req.query is a getter now — store parsed values elsewhere (e.g. res.locals)
express.urlencoded();  // extended: false by default
app.del(...);      // removed: use app.delete(...)
res.status(1000);  // throws: status must be an integer 100–999`,
          lang: 'js',
          tip: 'There’s an official codemod (<code>npx @expressjs/codemod upgrade</code>) for many of the mechanical renames. Path syntax changes still need a human look.',
        },
        {
          h: 'Structuring routers',
          p: '<p>Split by resource: one <code>Router()</code> per area (<code>orders</code>, <code>users</code>, <code>auth</code>), mounted with a prefix. Inside the router, paths are <b>relative</b> to the mount point, and <code>req.baseUrl</code> holds the prefix.</p><p>Keep handlers thin: they read input, call a <b>service</b> function, and shape the response (see the REST API lesson). Export a <code>createApp()</code> that builds the app without listening, so tests can import it with supertest.</p>',
          code: `// routes/orders.mjs — one router per resource
import { Router } from 'express';
import * as orders from '../services/orders.mjs';

export const ordersRouter = Router();

ordersRouter.get('/', async (req, res) => {
  res.json(await orders.list({ userId: req.user.id }));
});

ordersRouter.get('/:id', async (req, res) => {
  res.json(await orders.get(req.user.id, req.params.id));
});

ordersRouter.post('/', async (req, res) => {
  const order = await orders.create(req.user.id, req.body);
  res.status(201).location(\`\${req.baseUrl}/\${order.id}\`).json(order);
});

// app.mjs — builds the app but does NOT listen (so tests can import it)
//   export function createApp() { const app = express(); ...; app.use('/api/orders', ordersRouter); return app; }
// server.mjs — the only file that calls listen()
//   import { createApp } from './app.mjs';
//   createApp().listen(process.env.PORT ?? 3000);`,
          lang: 'mjs',
        },
        {
          h: 'Common middleware: helmet, cors, compression, rate limits, static files',
          p: '<ul><li><b>helmet</b> — sets security headers (Content-Security-Policy, Strict-Transport-Security, X-Content-Type-Options…).</li><li><b>cors</b> — answers browser preflight requests and sets <code>Access-Control-Allow-*</code>. CORS only relaxes the browser’s same-origin rule; it is <b>not</b> authentication.</li><li><b>compression</b> — gzip/deflate. Skip it if nginx/your CDN already compresses.</li><li><b>express-rate-limit</b> — per-IP request limits. Needs a shared store (Redis) when you run several instances.</li><li><b>express.static</b> — serves files from a folder with ETags and caching headers.</li><li><code>app.set(\'trust proxy\', 1)</code> — behind a proxy, makes <code>req.ip</code>, <code>req.protocol</code> and secure cookies use <code>X-Forwarded-*</code>. Set it to the real number of proxies; <code>true</code> trusts anything a client sends.</li></ul>',
          code: `// npm install helmet cors compression express-rate-limit
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import { rateLimit } from 'express-rate-limit';

const app = express();
app.set('trust proxy', 1);            // behind ONE proxy/LB: req.ip = real client IP, not the LB
app.disable('x-powered-by');          // helmet also removes it

app.use(helmet());                    // security headers: CSP, HSTS, X-Content-Type-Options, ...
app.use(cors({
  origin: ['https://app.example.com'],  // an allowlist, not '*', when cookies are involved
  credentials: true,
}));
app.use(compression());               // gzip/deflate responses (often done by the proxy instead)
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,           // 15 minutes
  limit: 300,                         // per IP per window
  standardHeaders: 'draft-7',         // RateLimit headers; legacy X-RateLimit-* off below
  legacyHeaders: false,
}));
app.use(express.json({ limit: '100kb' }));
app.use(express.static('public', { maxAge: '1h' }));   // serves ./public/* as files`,
          lang: 'mjs',
        },
      ],
      gotchas: [
        'An error handler with <b>three</b> parameters is just normal middleware and is skipped for errors. It must declare all four: <code>(err, req, res, next)</code>, even if <code>next</code> is unused (lint rules may complain; disable them for that line).',
        '<code>app.use(express.json())</code> registered <b>after</b> your routes means <code>req.body</code> is <code>undefined</code> in those routes: the parser hasn’t run yet when they execute.',
        'A middleware that neither responds nor calls <code>next()</code> hangs the request until a timeout. Common in auth middleware with an <code>if</code> that forgets an <code>else</code>.',
        'The 404 handler must be registered <b>after</b> all routes; put it first and every request is a 404.',
        'Express 5 rejects Express 4 wildcards: <code>app.get(\'*\')</code> throws at startup. Use <code>\'/*splat\'</code> (or <code>\'/{*splat}\'</code> to include <code>/</code>).',
        '<code>app.set(\'trust proxy\', true)</code> lets any client fake its IP with an <code>X-Forwarded-For</code> header, which defeats IP rate limits. Use the real hop count.',
        'Express doesn’t set a request time limit or validate input for you. Add validation (zod, etc.) and timeouts on outgoing calls yourself.',
      ],
      tryit: [
        { task: 'Write a <code>timing</code> middleware that logs <code>METHOD path status ms</code> for every request <b>after</b> the response finishes.', hint: 'Listen for <code>res.on(\'finish\')</code> and use <code>performance.now()</code>.', sol: `app.use((req, res, next) => {
  const start = performance.now();
  res.on('finish', () => {
    const ms = (performance.now() - start).toFixed(1);
    console.log(\`\${req.method} \${req.originalUrl} \${res.statusCode} \${ms}ms\`);
  });
  next();
});`, lang: 'mjs' },
        { task: 'Add a JSON 404 handler and an error handler that returns <code>{ error, requestId }</code>, logging the stack only for 5xx errors.', sol: `app.use((req, res) => res.status(404).json({ error: 'Not found', requestId: req.id }));

app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Internal Server Error' : err.message, requestId: req.id });
});`, lang: 'mjs' },
        { task: 'Create a <code>usersRouter</code> with <code>GET /</code> and <code>GET /:id</code>, mount it at <code>/api/users</code>, and make <code>GET /api/users/abc</code> return 400 because the id isn’t numeric.', sol: `import { Router } from 'express';
export const usersRouter = Router();

usersRouter.get('/', async (req, res) => res.json(await users.list()));
usersRouter.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'id must be an integer' });
  const user = await users.get(id);
  if (!user) return res.status(404).json({ error: 'Not found' });
  res.json(user);
});

// app.mjs
app.use('/api/users', usersRouter);`, lang: 'mjs' },
        { task: 'Write an Express 4-compatible <code>asyncHandler</code> wrapper and explain why Express 5 doesn’t need it.', sol: `const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

app.get('/orders', asyncHandler(async (req, res) => {
  res.json(await orders.list());
}));
// Express 5 does this itself: if a handler returns a rejected promise, it calls next(err).`, lang: 'mjs' },
      ],
      quiz: [
        { q: 'How does Express recognise an error-handling middleware?', opts: ['It is registered with <code>app.error()</code>', 'Its name ends with <code>Error</code>', 'It declares exactly four parameters', 'It is the last <code>app.use()</code>'], a: 2, why: 'Express checks the function’s arity. <code>(err, req, res, next)</code> is an error handler; three parameters is normal middleware.' },
        { q: 'A request hangs forever and never gets a response. Which bug is most likely?', opts: ['A middleware that neither responds nor calls <code>next()</code>', 'Using <code>res.json</code> instead of <code>res.send</code>', 'A missing <code>Content-Type</code> header', 'Too many routers'], a: 0, why: 'If no layer sends a response or passes control on, the request just sits there until a timeout.' },
        { q: 'In Express 5, what happens when an <code>async</code> route handler throws after an <code>await</code>?', opts: ['The process crashes', 'The request hangs', 'The rejection is passed to the error-handling middleware', 'Express retries the handler'], a: 2, why: 'Express 5 handles rejected promises from handlers and middleware by calling <code>next(err)</code>. Express 4 did not.' },
        { q: 'Where should the 404 “not found” middleware go?', opts: ['First, before all routes', 'After all routes, before the error handler', 'After the error handler', 'Inside each router'], a: 1, why: 'It must run only when no route matched, so it goes after the routes; the error handler stays last.' },
        { q: 'In Express 5, how do you write a catch-all route that used to be <code>app.get(\'*\', …)</code>?', opts: ['<code>app.get(\'*\', …)</code> still works', '<code>app.get(\'/*splat\', …)</code>', '<code>app.get(\'/(.*)\', …)</code>', '<code>app.all(…)</code> with no path'], a: 1, why: 'Wildcards must be named in Express 5’s path syntax: <code>/*splat</code>, or <code>/{*splat}</code> to also match the root.' },
        { q: 'What does <code>app.set(\'trust proxy\', 1)</code> change?', opts: ['It enables HTTPS', 'Express uses the first <code>X-Forwarded-*</code> hop for <code>req.ip</code> and <code>req.protocol</code>', 'It disables CORS', 'It makes cookies httpOnly'], a: 1, why: 'Behind one proxy, Express trusts that proxy’s forwarded headers, so <code>req.ip</code> is the client, not the load balancer.' },
      ],
      keywords: ['middleware', 'next()', 'router', 'req.params', 'express.json', 'error-handling middleware', '404 handler', 'Express 5', 'path-to-regexp', 'helmet', 'cors', 'trust proxy'],
      docs: [
        ['Express: Using middleware', 'https://expressjs.com/en/guide/using-middleware.html'],
        ['Express: Error handling', 'https://expressjs.com/en/guide/error-handling.html'],
        ['Express: Migrating to Express 5', 'https://expressjs.com/en/guide/migrating-5.html'],
        ['Express: Security best practices', 'https://expressjs.com/en/advanced/best-practice-security.html'],
        ['Express: Routing', 'https://expressjs.com/en/guide/routing.html'],
      ],
      related: ['http-server', 'fastify', 'rest-api', 'auth', 'security'],
    },

    {
      id: 'fastify',
      stage: 'web',
      level: 2,
      e: '⚡',
      title: 'Fastify, and choosing a framework',
      one: 'Fastify is a fast, schema-first framework: JSON Schema validates input and serializes output, plugins keep features isolated, hooks run at named lifecycle steps, and logging and test injection are built in.',
      why: 'Fastify answers the questions Express leaves to you: how do I validate input, avoid leaking fields like <code>passwordHash</code>, structure a big app, log properly and test without opening ports? It is also noticeably faster at JSON-heavy work. Even if you stay on Express, knowing how Fastify (and Koa, Hono, Nest) approach the problem helps you pick the right tool for the next service.',
      analogy: { e: '🛂', t: 'Fastify is an airport with strict checkpoints. Every route declares what passengers may carry (a schema); security checks it before boarding (validation), and on arrival only the listed items leave the plane (serialization). Each terminal (plugin) has its own rules and staff, so a change in Terminal B doesn’t affect Terminal A.' },
      sections: [
        {
          h: 'Hello Fastify',
          p: '<p>Handlers can be <code>async</code> and simply <b>return</b> the response body; Fastify serializes it as JSON. Use <code>reply.code()</code>, <code>reply.header()</code> and <code>reply.send()</code> when you need more control. Errors thrown in async handlers become 500 responses (or the error’s <code>statusCode</code>) automatically.</p>',
          code: `// npm install fastify        (Fastify 5 needs Node 20+)
import Fastify from 'fastify';

const app = Fastify({ logger: true });           // pino logger built in

app.get('/health', async () => ({ status: 'ok' })); // return a value = send it as JSON

app.get('/todos/:id', async (req, reply) => {
  const todo = await findTodo(Number(req.params.id));
  if (!todo) return reply.code(404).send({ error: 'Not found' });
  return todo;
});

try {
  await app.listen({ port: 3000, host: '0.0.0.0' }); // default host is localhost: use 0.0.0.0 in Docker
} catch (err) {
  app.log.error(err);
  process.exit(1);
}`,
          lang: 'mjs',
          tip: '<code>app.listen()</code> binds to <code>localhost</code> by default. Inside a container that means nothing outside can reach it — pass <code>host: \'0.0.0.0\'</code> (or <code>\'::\'</code>).',
        },
        {
          h: 'Schemas: validation in, serialization out',
          p: '<p>Each route can declare JSON Schemas for <code>body</code>, <code>querystring</code>, <code>params</code>, <code>headers</code> and <code>response</code>. Fastify compiles them once at startup:</p><ul><li><b>Validation</b> (Ajv): bad input is rejected with a 400 before your handler runs. Fastify’s Ajv setup also <b>coerces</b> types (query <code>?limit=10</code> becomes the number 10), fills <b>defaults</b>, and removes extra properties where <code>additionalProperties: false</code>.</li><li><b>Serialization</b> (<code>fast-json-stringify</code>): a response schema makes JSON output faster, and <b>only the listed properties are sent</b>. A database row with <code>passwordHash</code> can’t leak by accident.</li></ul><p>Fastify 5 requires full JSON Schemas (with <code>type: \'object\'</code> and <code>properties</code>) for these. For TypeScript, a type provider such as TypeBox or Zod gives you types from the same schema.</p>',
          code: `const createUser = {
  body: {
    type: 'object',
    required: ['email', 'name'],
    additionalProperties: false,
    properties: {
      email: { type: 'string', format: 'email', maxLength: 254 },
      name: { type: 'string', minLength: 1, maxLength: 100 },
      plan: { type: 'string', enum: ['free', 'pro'], default: 'free' },
    },
  },
  response: {
    201: {
      type: 'object',
      properties: {                     // ONLY these fields are serialized
        id: { type: 'string' },
        email: { type: 'string' },
        name: { type: 'string' },
        plan: { type: 'string' },
      },
    },
  },
};

app.post('/users', { schema: createUser }, async (req, reply) => {
  // req.body is already validated; \`plan\` defaulted to 'free' if missing
  const user = await db.users.insert(req.body);   // row also has passwordHash, createdAt...
  reply.code(201);
  return user;                                    // ...but only id/email/name/plan are sent
});

// POST /users  {"name":"Asha"}   ->  400
// {"statusCode":400,"code":"FST_ERR_VALIDATION","error":"Bad Request",
//  "message":"body must have required property 'email'"}`,
          lang: 'mjs',
        },
        {
          h: 'Plugins and encapsulation',
          p: '<p>Everything in Fastify is a <b>plugin</b>: a function <code>(app, opts)</code> registered with <code>app.register()</code>. Each plugin gets a <b>child</b> instance. Decorators (<code>app.decorate</code>), hooks and routes added inside it are visible to that plugin and its children — <b>not</b> to its parent or siblings. This is <b>encapsulation</b>: your admin routes’ auth hook can’t accidentally apply to public routes.</p><p>For shared things (a DB pool, an auth helper) you want the opposite, so wrap the plugin in <code>fastify-plugin</code> (<code>fp</code>), which skips the encapsulation boundary.</p>',
          code: `import Fastify from 'fastify';
import fp from 'fastify-plugin';
import pg from 'pg';

// a shared plugin: wrapped in fastify-plugin so \`app.db\` is visible to the PARENT scope
const dbPlugin = fp(async (app, opts) => {
  const pool = new pg.Pool({ connectionString: opts.url });
  app.decorate('db', pool);
  app.addHook('onClose', async () => { await pool.end(); }); // runs on app.close()
});

// a feature plugin: encapsulated, its hooks and decorators stay inside
async function adminRoutes(app) {
  app.addHook('onRequest', async (req, reply) => {   // runs only for routes in THIS plugin
    if (req.headers['x-admin-token'] !== process.env.ADMIN_TOKEN) {
      return reply.code(403).send({ error: 'Forbidden' });
    }
  });
  app.get('/stats', async () => {
    const { rows } = await app.db.query('SELECT count(*)::int AS users FROM users');
    return rows[0];
  });
}

const app = Fastify({ logger: true });
await app.register(dbPlugin, { url: process.env.DATABASE_URL });
await app.register(adminRoutes, { prefix: '/admin' });       // GET /admin/stats
await app.register(import('./routes/public.mjs'), { prefix: '/api' }); // no admin hook here`,
          lang: 'mjs',
          tip: 'Registration order matters, and it is asynchronous: <code>await app.register(…)</code> (or <code>app.after()</code>) before you use a decorator the plugin adds. Official plugins live under <code>@fastify/*</code>: cors, helmet, rate-limit, static, cookie, jwt, swagger, multipart…',
        },
        {
          h: 'Hooks: the request lifecycle',
          p: '<p>Instead of one long middleware chain, Fastify has named steps. For each request:</p><ol><li><code>onRequest</code> — routing done, body <b>not</b> parsed yet (cheap auth checks, rate limits)</li><li><code>preParsing</code> → body parsing</li><li><code>preValidation</code> → schema validation</li><li><code>preHandler</code> — body parsed and validated (authorization that needs the body)</li><li>your <b>handler</b></li><li><code>preSerialization</code> → serialization → <code>onSend</code> (change the payload or headers)</li><li><code>onResponse</code> — after the response is sent (metrics)</li></ol><p>Plus <code>onError</code>, <code>onTimeout</code> and <code>onRequestAbort</code>, and application hooks like <code>onReady</code> and <code>onClose</code>. A hook that sends a reply stops the chain.</p>',
          code: `// add a request-scoped property, then fill it in a hook
app.decorateRequest('user', null);

app.addHook('onRequest', async (req, reply) => {      // earliest: before the body is parsed
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  if (!token) return reply.code(401).send({ error: 'Unauthorized' });
  req.user = await verifyToken(token);
});

app.addHook('preHandler', async (req) => {            // body is parsed AND validated here
  req.log.info({ userId: req.user.id }, 'calling handler');
});

app.addHook('onSend', async (req, reply, payload) => { // payload is already a string
  reply.header('x-response-time', reply.elapsedTime.toFixed(1));
  return payload;
});

app.addHook('onResponse', async (req, reply) => {      // after the response is sent: metrics
  metrics.observe(req.routeOptions.url, reply.statusCode, reply.elapsedTime);
});

app.setErrorHandler((err, req, reply) => {             // one place for errors in this scope
  if (err.validation) return reply.code(422).send({ error: err.message });
  req.log.error(err);
  reply.code(err.statusCode ?? 500).send({ error: 'Internal Server Error' });
});`,
          lang: 'mjs',
        },
        {
          h: 'Logging with pino, built in',
          p: '<p><code>logger: true</code> gives you <b>pino</b>, a very fast JSON logger. Every request gets an id, and <code>req.log</code> is a child logger that adds it to each line, so you can grep all lines for one request. Fastify logs “incoming request” and “request completed” (with response time) for you.</p><p>Use <code>redact</code> for secrets, and pretty-print only in development; production logs stay JSON for your log platform.</p>',
          code: `const app = Fastify({
  logger: {
    level: process.env.LOG_LEVEL ?? 'info',
    redact: ['req.headers.authorization', 'req.headers.cookie'],   // never log secrets
    // pretty, human-readable logs in dev only (npm i -D pino-pretty):
    transport: process.env.NODE_ENV === 'development' ? { target: 'pino-pretty' } : undefined,
  },
  genReqId: (req) => req.headers['x-request-id'] ?? crypto.randomUUID(),
});

app.get('/orders/:id', async (req) => {
  req.log.info({ orderId: req.params.id }, 'loading order');   // includes reqId automatically
  return loadOrder(req.params.id);
});

// one JSON line per log, e.g.
// {"level":30,"time":1792231200000,"pid":4121,"hostname":"api-1","reqId":"9f1c…",
//  "orderId":"42","msg":"loading order"}`,
          lang: 'mjs',
        },
        {
          h: 'Testing with app.inject()',
          p: '<p><code>app.inject()</code> pushes a fake request through the <b>full</b> pipeline — hooks, validation, serialization — without opening a port. Tests are fast and don’t fight over ports. Export a <code>build()</code> function that creates the app, and only call <code>listen()</code> in your entry file.</p>',
          code: `// app.mjs exports build(); test/app.test.mjs:
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from '../app.mjs';

test('POST /users validates the body', async (t) => {
  const app = await build({ logger: false });
  t.after(() => app.close());

  const res = await app.inject({                   // no real port, no network
    method: 'POST',
    url: '/users',
    payload: { name: 'Asha' },                     // missing email
  });

  assert.equal(res.statusCode, 400);
  assert.match(res.json().message, /email/);
});`,
          lang: 'mjs',
          tip: 'For Express, <b>supertest</b> plays the same role: <code>await request(app).post(\'/users\').send({…}).expect(400)</code>.',
        },
        {
          h: 'Choosing a framework',
          p: '<table class="cmp-table"><tr><th>Framework</th><th>Style</th><th>Good fit</th><th>Watch out for</th></tr><tr><td><b>Express</b></td><td>Minimal, middleware chain</td><td>Most teams know it; huge ecosystem; simple services; Express 5 fixed async errors</td><td>No validation or structure built in; you assemble everything</td></tr><tr><td><b>Fastify</b></td><td>Plugins, hooks, JSON Schema</td><td>JSON APIs that care about throughput, validation and clean structure; built-in logging and testing</td><td>Encapsulation and schemas take a little learning; some Express middleware needs adapting</td></tr><tr><td><b>Koa</b></td><td>Tiny core, <code>async (ctx, next)</code> “onion”</td><td>Teams that like Express’s minimalism with a cleaner async model</td><td>Even less built in (no router in core); smaller ecosystem</td></tr><tr><td><b>Hono</b></td><td>Web-standard <code>Request</code>/<code>Response</code>, very small</td><td>Code that must run on Node <b>and</b> edge/serverless runtimes (Cloudflare Workers, Deno, Bun); typed RPC clients</td><td>Node runs it through an adapter (<code>@hono/node-server</code>); younger Node-specific ecosystem</td></tr><tr><td><b>NestJS</b></td><td>Opinionated, TypeScript, decorators, dependency injection, modules</td><td>Large teams and big codebases that want one enforced structure (Angular-like); GraphQL, microservices, queues built in</td><td>A lot of abstraction and boilerplate; runs on Express or Fastify underneath</td></tr></table><p>A sane default today: <b>Fastify</b> for a new JSON API, <b>Express</b> if your team or existing code is already there, <b>Hono</b> for multi-runtime/edge, <b>NestJS</b> if you want a framework that decides architecture for you.</p>',
        },
      ],
      gotchas: [
        'Mixing styles in one handler — <code>async</code> <b>and</b> calling <code>reply.send()</code> without returning <code>reply</code> — can send twice or log “Reply already sent”. In async handlers, either <code>return value</code> or <code>return reply.send(value)</code>.',
        'A decorator added inside a normal plugin is invisible to the parent. If <code>app.db</code> is <code>undefined</code> in your routes, you forgot <code>fastify-plugin</code> or registered things in the wrong order.',
        'A response schema <b>drops</b> every property it doesn’t list. Great for security, surprising when a new field “disappears” — update the schema with the code.',
        'Fastify 5 removed the shorthand schemas of v4: <code>{ querystring: { name: { type: \'string\' } } }</code> must now be a full <code>{ type: \'object\', properties: { … } }</code> schema.',
        'The default <code>bodyLimit</code> is 1 MiB. Uploads need <code>@fastify/multipart</code> and streaming, not a bigger limit.',
        'Express middleware doesn’t run in Fastify directly; use the <code>@fastify/*</code> equivalent or <code>@fastify/express</code> as a migration bridge.',
      ],
      tryit: [
        { task: 'Add <code>GET /products</code> with a querystring schema: <code>limit</code> integer 1–100 defaulting to 20, and <code>sort</code> one of <code>"price"</code>, <code>"-price"</code>.', sol: `app.get('/products', {
  schema: {
    querystring: {
      type: 'object',
      additionalProperties: false,
      properties: {
        limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
        sort: { type: 'string', enum: ['price', '-price'] },
      },
    },
  },
}, async (req) => products.list(req.query)); // req.query.limit is a number here`, lang: 'mjs' },
        { task: 'Write a <code>fastify-plugin</code> that decorates the app with <code>app.config</code> (read from <code>process.env</code>) so every route can use it.', sol: `import fp from 'fastify-plugin';

export default fp(async (app) => {
  app.decorate('config', Object.freeze({
    port: Number(process.env.PORT ?? 3000),
    dbUrl: process.env.DATABASE_URL,
  }));
});
// await app.register(configPlugin); then app.config.port anywhere`, lang: 'mjs' },
        { task: 'Use <code>app.inject</code> in a <code>node:test</code> test to check that <code>GET /health</code> returns 200 and <code>{ status: "ok" }</code>.', sol: `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from '../app.mjs';

test('health', async (t) => {
  const app = await build();
  t.after(() => app.close());
  const res = await app.inject({ method: 'GET', url: '/health' });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json(), { status: 'ok' });
});`, lang: 'mjs' },
        { task: 'Add an <code>onRequest</code> hook that only applies to routes registered under the <code>/admin</code> prefix, and prove a public route isn’t affected.', hint: 'Register the hook <b>inside</b> the plugin you register with <code>{ prefix: \'/admin\' }</code>, without <code>fastify-plugin</code>.', sol: `await app.register(async (admin) => {
  admin.addHook('onRequest', async (req, reply) => {
    if (req.headers['x-admin'] !== 'yes') return reply.code(403).send({ error: 'Forbidden' });
  });
  admin.get('/stats', async () => ({ users: 42 }));
}, { prefix: '/admin' });

app.get('/public', async () => ({ hello: 'world' }));   // no 403 here`, lang: 'mjs' },
      ],
      quiz: [
        { q: 'What does a Fastify <b>response</b> schema do?', opts: ['Validates the request body', 'Serializes output faster and only sends the listed properties', 'Generates database tables', 'Compresses the response'], a: 1, why: 'Response schemas feed <code>fast-json-stringify</code>, which is faster than <code>JSON.stringify</code> and leaves out any property not in the schema.' },
        { q: 'You add <code>app.decorate(\'db\', pool)</code> inside a plugin, but <code>app.db</code> is undefined in routes registered on the root. Why?', opts: ['Decorators only work with TypeScript', 'Encapsulation: the decorator lives in the child context; wrap the plugin in <code>fastify-plugin</code>', 'You must call <code>app.db()</code>', 'Pools can’t be decorated'], a: 1, why: 'Each <code>register</code> creates an encapsulated child. <code>fastify-plugin</code> removes that boundary so the decorator is added to the parent.' },
        { q: 'Which hook runs <b>after</b> the body has been parsed and validated, right before the handler?', opts: ['<code>onRequest</code>', '<code>preParsing</code>', '<code>preHandler</code>', '<code>onSend</code>'], a: 2, why: '<code>preHandler</code> is the last step before your handler; validation has already happened.' },
        { q: 'What is the main benefit of <code>app.inject()</code> in tests?', opts: ['It mocks the database', 'It runs a request through the full app without opening a network port', 'It generates test data', 'It measures performance'], a: 1, why: '<code>inject</code> simulates an HTTP request in-process, exercising hooks, validation and serialization.' },
        { q: 'Your code must run on Node and Cloudflare Workers. Which framework is designed for that?', opts: ['Express', 'Koa', 'Hono', 'NestJS'], a: 2, why: 'Hono is built on the web-standard Request/Response API and runs on many runtimes, with an adapter for Node.' },
        { q: 'Inside a Docker container, <code>await app.listen({ port: 3000 })</code> works locally but the container’s port mapping gets “connection refused”. Why?', opts: ['Fastify needs root', 'The default host is localhost, so it only listens inside the container', 'Port 3000 is reserved', 'Docker blocks Node'], a: 1, why: 'Fastify listens on <code>localhost</code> by default. Use <code>host: \'0.0.0.0\'</code> to accept connections from outside the container.' },
      ],
      keywords: ['Fastify', 'plugin', 'encapsulation', 'fastify-plugin', 'decorate', 'JSON Schema', 'Ajv', 'fast-json-stringify', 'hooks', 'pino', 'app.inject', 'Hono'],
      docs: [
        ['Fastify: Validation and Serialization', 'https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/'],
        ['Fastify: Encapsulation', 'https://fastify.dev/docs/latest/Reference/Encapsulation/'],
        ['Fastify: Lifecycle', 'https://fastify.dev/docs/latest/Reference/Lifecycle/'],
        ['Fastify: Hooks', 'https://fastify.dev/docs/latest/Reference/Hooks/'],
        ['Fastify: Testing', 'https://fastify.dev/docs/latest/Guides/Testing/'],
      ],
      related: ['express', 'rest-api', 'logging', 'testing', 'typescript'],
    },

    {
      id: 'rest-api',
      stage: 'web',
      level: 2,
      e: '🧭',
      title: 'Designing a REST API that people enjoy using',
      one: 'Good REST APIs use nouns for resources, HTTP methods for actions, honest status codes, validated input, stable pagination, one error format, and a clear split between HTTP code and business logic.',
      why: 'An API is a contract you can’t easily take back: once mobile apps and partners depend on it, every inconsistency (a 200 with an error inside, offset pagination that skips rows, a POST that charges a card twice on retry) becomes permanent support work. Getting a handful of conventions right up front saves you from breaking changes and 3 a.m. incidents later.',
      analogy: { e: '🏨', t: 'A REST API is a well-run hotel. Rooms have numbers (resource URLs), and the front desk understands a few standard requests: “show me”, “book”, “change”, “cancel” (GET, POST, PATCH, DELETE). Every answer uses the same forms (status codes, error format), and if you phone twice to book the same room, a good desk recognises your booking reference (idempotency key) and doesn’t book it twice.' },
      sections: [
        {
          h: 'Resources and HTTP methods',
          p: '<p>Name <b>things</b> (plural nouns), not actions; the HTTP method is the verb. Keep URLs lowercase, use ids in the path, and filters in the query string.</p><table class="cmp-table"><tr><th>Method</th><th>Meaning</th><th>Safe?</th><th>Idempotent?</th></tr><tr><td>GET</td><td>Read</td><td>Yes</td><td>Yes</td></tr><tr><td>POST</td><td>Create / run an action</td><td>No</td><td><b>No</b> (make it so with an idempotency key)</td></tr><tr><td>PUT</td><td>Replace the whole resource</td><td>No</td><td>Yes</td></tr><tr><td>PATCH</td><td>Change some fields</td><td>No</td><td>Not guaranteed</td></tr><tr><td>DELETE</td><td>Remove</td><td>No</td><td>Yes</td></tr></table><p><b>Safe</b> = doesn’t change anything. <b>Idempotent</b> = doing it twice has the same effect as once — which is what makes automatic retries safe.</p>',
          code: `GET    /orders                 list (filter, sort, paginate with query params)
POST   /orders                 create            -> 201 Created + Location: /orders/ord_81
GET    /orders/ord_81          read one          -> 200, or 404
PATCH  /orders/ord_81          partial update    -> 200 with the new state
PUT    /orders/ord_81          full replace      -> 200 (or 201 if PUT can create)
DELETE /orders/ord_81          delete            -> 204 No Content
GET    /orders/ord_81/items    sub-collection
POST   /orders/ord_81/cancel   an action that isn't CRUD: a verb sub-resource is fine

✗ GET  /getOrders   ✗ POST /orders/delete/81   ✗ GET /orders/81/delete`,
          lang: 'text',
        },
        {
          h: 'Status codes cheat table',
          p: '<table class="cmp-table"><tr><th>Code</th><th>Use it when</th></tr><tr><td><b>200</b> OK</td><td>Successful GET, or PATCH/PUT that returns the resource</td></tr><tr><td><b>201</b> Created</td><td>POST created something; add a <code>Location</code> header</td></tr><tr><td><b>202</b> Accepted</td><td>Work was queued (export, video encode); return a job URL</td></tr><tr><td><b>204</b> No Content</td><td>Success with no body (typical DELETE)</td></tr><tr><td><b>304</b> Not Modified</td><td>Conditional GET (<code>If-None-Match</code>) and the ETag still matches</td></tr><tr><td><b>400</b> Bad Request</td><td>Malformed request: invalid JSON, wrong types</td></tr><tr><td><b>401</b> Unauthorized</td><td>Not logged in / bad or missing credentials</td></tr><tr><td><b>403</b> Forbidden</td><td>Logged in, but not allowed</td></tr><tr><td><b>404</b> Not Found</td><td>No such resource (or you may not know it exists)</td></tr><tr><td><b>409</b> Conflict</td><td>Clashes with current state: duplicate email, version conflict, out of stock</td></tr><tr><td><b>412</b> Precondition Failed</td><td><code>If-Match</code> ETag didn’t match (someone else changed it)</td></tr><tr><td><b>415</b> Unsupported Media Type</td><td>Body isn’t JSON when you require JSON</td></tr><tr><td><b>422</b> Unprocessable Content</td><td>Well-formed but fails validation rules (many APIs use 400 for this — pick one)</td></tr><tr><td><b>429</b> Too Many Requests</td><td>Rate limited; add <code>Retry-After</code></td></tr><tr><td><b>500</b> Internal Server Error</td><td>A bug. Never use it on purpose</td></tr><tr><td><b>502 / 503 / 504</b></td><td>Upstream failed / temporarily unavailable / upstream timed out</td></tr></table><p>Never return <code>200</code> with <code>{"error": …}</code> inside: clients, caches, retries and monitoring all rely on the status code.</p>',
        },
        {
          h: 'Validate at the edge with zod',
          p: '<p>Treat every request as untrusted. <b>Parse, don’t validate</b>: at the very edge of your app, turn unknown input into a known, typed value — or reject it. Everything behind that point can trust its input. Zod (or Valibot, TypeBox, Joi…) describes the shape once and gives you both the runtime check and (in TypeScript) the type.</p><ul><li>Query strings and path params are always strings: use <code>z.coerce.number()</code>.</li><li>Put upper bounds on everything: string lengths, array sizes, numbers.</li><li>Reject unknown keys (<code>.strict()</code>) so typos like <code>{"quantity": 2}</code> instead of <code>qty</code> fail loudly.</li></ul>',
          code: `// npm install zod      (examples use Zod 4; most of it also works in Zod 3)
import { z } from 'zod';

const CreateOrder = z.object({
  customerId: z.string().min(1),
  items: z.array(z.object({
    sku: z.string().min(1).max(64),
    qty: z.number().int().positive().max(1000),
  })).min(1).max(100),
  note: z.string().max(500).optional(),
}).strict();                                         // unknown keys -> error, not silently kept

const ListOrders = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),   // query strings are strings!
  cursor: z.string().optional(),
  status: z.enum(['pending', 'paid', 'shipped']).optional(),
});

// tiny Express middleware: validate, then hand the handler clean, typed data
const validate = (schemas) => (req, res, next) => {
  const parsed = {};
  for (const [part, schema] of Object.entries(schemas)) {    // part: 'body' | 'query' | 'params'
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      return res.status(422).type('application/problem+json').json({
        type: 'https://api.example.com/problems/validation',
        title: 'Your request is not valid',
        status: 422,
        errors: result.error.issues.map((i) => ({ path: [part, ...i.path].join('.'), message: i.message })),
      });
    }
    parsed[part] = result.data;
  }
  res.locals.input = parsed;                       // Express 5: req.query can't be reassigned
  next();
};

app.post('/orders', validate({ body: CreateOrder }), async (req, res) => {
  const order = await orderService.create(res.locals.input.body);
  res.status(201).location(\`/orders/\${order.id}\`).json(order);
});
app.get('/orders', validate({ query: ListOrders }), async (req, res) => {
  res.json(await orderService.list(res.locals.input.query));
});`,
          lang: 'mjs',
          tip: 'In TypeScript, <code>type CreateOrder = z.infer&lt;typeof CreateOrder&gt;</code> gives you the type for free, so your service function signature can never drift from the validation rules.',
        },
        {
          h: 'One error format: problem+json (RFC 9457)',
          p: '<p>Pick one error shape and use it everywhere. <b>RFC 9457 “Problem Details for HTTP APIs”</b> (which replaced RFC 7807) is the standard: content type <code>application/problem+json</code> and these fields:</p><ul><li><code>type</code> — a URI identifying the problem kind (docs link); <code>about:blank</code> if none</li><li><code>title</code> — short, human-readable summary of that kind</li><li><code>status</code> — the HTTP status code</li><li><code>detail</code> — explanation of <b>this</b> occurrence</li><li><code>instance</code> — URI of this occurrence</li><li>any extra fields you need (<code>errors</code>, <code>sku</code>, …)</li></ul>',
          code: `HTTP/1.1 409 Conflict
Content-Type: application/problem+json

{
  "type": "https://api.example.com/problems/insufficient-stock",
  "title": "Not enough stock",
  "status": 409,
  "detail": "Only 2 units of SKU MUG-RED are left; you asked for 5.",
  "instance": "/orders/ord_81",
  "sku": "MUG-RED",
  "available": 2
}`,
          lang: 'text',
        },
        {
          h: 'Producing problem+json from one handler',
          p: '<p>Throw a typed error from anywhere; one error middleware turns it into the response. Unknown errors become a generic 500 with no internals (stack traces and SQL messages help attackers, not users) and are logged in full on the server.</p>',
          code: `// one error class + one error handler = every error has the same shape
export class ProblemError extends Error {
  constructor(status, title, { type = 'about:blank', detail, ...extra } = {}) {
    super(detail ?? title);
    Object.assign(this, { status, title, type, detail, extra });
  }
}

// usage inside a service:
//   throw new ProblemError(409, 'Not enough stock', {
//     type: 'https://api.example.com/problems/insufficient-stock',
//     detail: \`Only \${left} units of SKU \${sku} are left\`, sku, available: left });

export function problemHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const isProblem = err instanceof ProblemError;
  if (!isProblem) console.error(err);            // unexpected: log it with the stack
  const status = isProblem ? err.status : 500;
  res.status(status).type('application/problem+json').json({
    type: isProblem ? err.type : 'about:blank',
    title: isProblem ? err.title : 'Internal Server Error',
    status,
    detail: isProblem ? err.detail : undefined,   // never send stack traces or SQL errors
    instance: req.originalUrl,
    ...(isProblem ? err.extra : {}),
  });
}`,
          lang: 'mjs',
        },
        {
          h: 'Pagination: offset vs cursor',
          p: '<p><b>Offset</b> (<code>?page=3&amp;limit=20</code> → <code>OFFSET 40</code>) is simple and lets users jump to page 37, but the database still reads and throws away all skipped rows (slow on deep pages), and if rows are inserted while someone pages, items <b>shift</b>: they see duplicates or miss rows.</p><p><b>Cursor / keyset</b> (<code>?cursor=…</code>) remembers the last row seen and asks for rows <b>after</b> it: <code>WHERE (created_at, id) &lt; ($1, $2) ORDER BY created_at DESC, id DESC LIMIT 21</code>. It is fast at any depth (uses an index) and stable under inserts. You can’t jump to an arbitrary page — fine for feeds, infinite scroll and sync APIs.</p><p>Always sort by a <b>unique</b> tie-breaker (<code>id</code>) and make the cursor <b>opaque</b> (base64url) so clients don’t build it themselves.</p>',
          code: `// cursor.mjs — keyset (cursor) pagination over rows sorted by (createdAt DESC, id DESC)
const orders = Array.from({ length: 7 }, (_, i) => ({
  id: 100 + i,
  createdAt: \`2026-10-0\${Math.floor(i / 2) + 1}T09:00:00Z\`,  // some share a timestamp
}));

const encode = (row) => Buffer.from(JSON.stringify([row.createdAt, row.id])).toString('base64url');
const decode = (cursor) => JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));

// stands in for: SELECT ... WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT $3
function listOrders({ limit = 3, cursor } = {}) {
  const sorted = [...orders].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
  let rows = sorted;
  if (cursor) {
    const [ts, id] = decode(cursor);
    rows = sorted.filter((r) => r.createdAt < ts || (r.createdAt === ts && r.id < id));
  }
  const page = rows.slice(0, limit + 1);        // fetch one extra to know if there is more
  const hasMore = page.length > limit;
  const data = page.slice(0, limit);
  return { data: data.map((r) => r.id), nextCursor: hasMore ? encode(data.at(-1)) : null };
}

let page = listOrders();
console.log(page);
while (page.nextCursor) {
  page = listOrders({ cursor: page.nextCursor });
  console.log(page.data, page.nextCursor ? '(more)' : '(end)');
}`,
          lang: 'mjs',
          out: `{
  data: [ 106, 105, 104 ],
  nextCursor: 'WyIyMDI2LTEwLTAzVDA5OjAwOjAwWiIsMTA0XQ'
}
[ 103, 102, 101 ] (more)
[ 100 ] (end)`,
          tip: 'Fetch <code>limit + 1</code> rows: if you get the extra one, there is a next page. No separate <code>COUNT(*)</code> needed (counts are expensive on big tables; offer them only if clients truly need totals).',
        },
        {
          h: 'Filtering and sorting without SQL injection',
          p: '<p>Common conventions: <code>?status=paid</code> for equality, <code>?minTotal=50</code> for ranges, <code>?sort=-createdAt,total</code> (minus = descending), <code>?fields=id,total</code> for sparse fieldsets. <b>Values</b> go in as query parameters; <b>column names and directions</b> can’t be parameters, so map them through an <b>allowlist</b>. Never paste user input into SQL.</p>',
          code: `// GET /orders?status=paid&minTotal=50&sort=-createdAt,total
const SORTABLE = new Map([['createdAt', 'created_at'], ['total', 'total_cents']]);   // API name -> column

function parseSort(sort = '-createdAt') {
  return sort.split(',').map((key) => {
    const desc = key.startsWith('-');
    const column = SORTABLE.get(desc ? key.slice(1) : key);
    if (!column) throw new ProblemError(400, \`Cannot sort by "\${key}"\`);
    return \`\${column} \${desc ? 'DESC' : 'ASC'}\`;     // safe: column comes from OUR allowlist
  }).join(', ');
}

function buildListQuery({ status, minTotal, sort }) {
  const where = [];
  const values = [];
  if (status) { values.push(status); where.push(\`status = $\${values.length}\`); }
  if (minTotal != null) { values.push(minTotal * 100); where.push(\`total_cents >= $\${values.length}\`); }
  const text = \`SELECT * FROM orders \${where.length ? 'WHERE ' + where.join(' AND ') : ''}
                ORDER BY \${parseSort(sort)}, id DESC LIMIT 50\`;
  return { text, values };                        // values are always parameters, never pasted in
}`,
          lang: 'mjs',
        },
        {
          h: 'Idempotency keys: make POST safe to retry',
          p: '<p>Networks fail <b>after</b> the server did the work: the payment went through, but the response was lost. The client can’t know, so it retries — and without protection, the customer pays twice. The fix popularised by Stripe (and being standardised as the <code>Idempotency-Key</code> header in an IETF draft):</p><ol><li>The client generates a unique key (UUID) per <b>logical operation</b> and sends it with the POST — and with every retry of it.</li><li>The server stores key → (request fingerprint, response). A repeat with the same key returns the <b>stored</b> response instead of doing the work again.</li><li>Same key with a <b>different</b> body is a client bug: reject it (422).</li><li>Handle the race: two retries arriving at once must not both run. Store the in-flight marker atomically (a DB unique constraint, or Redis <code>SET key value NX</code>).</li><li>Expire keys after a while (e.g. 24 h).</li></ol>',
          code: `// idem.mjs — Idempotency-Key handling for POST /payments (in-memory; use Redis/DB in production)
import { createHash, randomUUID } from 'node:crypto';

const store = new Map();          // key -> { fingerprint, response (a Promise) }
let charges = 0;

async function createPayment(body) {           // the real side effect
  charges++;
  return { status: 201, body: { id: \`pay_\${charges}\`, amount: body.amount } };
}

async function handlePost(headers, body) {
  const key = headers['idempotency-key'];
  if (!key) return { status: 400, body: { title: 'Idempotency-Key header is required' } };

  const fingerprint = createHash('sha256').update(JSON.stringify(body)).digest('hex');
  const seen = store.get(key);
  if (seen) {
    if (seen.fingerprint !== fingerprint) {
      return { status: 422, body: { title: 'Idempotency-Key reused with a different body' } };
    }
    return seen.response;                      // replay (also covers "still in flight")
  }
  const response = createPayment(body);        // store the PROMISE before awaiting
  store.set(key, { fingerprint, response });
  return response;
}

const key = randomUUID();
const body = { amount: 4999, currency: 'AED' };
// client times out and retries — twice at the same moment, once later
const [a, b] = await Promise.all([
  handlePost({ 'idempotency-key': key }, body),
  handlePost({ 'idempotency-key': key }, body),
]);
const c = await handlePost({ 'idempotency-key': key }, body);
const d = await handlePost({ 'idempotency-key': key }, { amount: 1, currency: 'AED' });
console.log(a.body, b.body, c.body);
console.log(d.status, d.body.title);
console.log('cards charged:', charges);`,
          lang: 'mjs',
          out: `{ id: 'pay_1', amount: 4999 } { id: 'pay_1', amount: 4999 } { id: 'pay_1', amount: 4999 }
422 Idempotency-Key reused with a different body
cards charged: 1`,
        },
        {
          h: 'Versioning, OpenAPI docs and layering',
          p: '<p><b>Versioning.</b> Avoid breaking changes; when you must make one, version.</p><table class="cmp-table"><tr><th>Style</th><th>Example</th><th>Notes</th></tr><tr><td>URL path</td><td><code>/v1/orders</code></td><td>Simple, visible, cache-friendly — the most common</td></tr><tr><td>Header / media type</td><td><code>Accept: application/vnd.shop.v2+json</code></td><td>Clean URLs, harder to try in a browser</td></tr><tr><td>Date-based</td><td><code>Api-Version: 2026-10-01</code></td><td>Each client pinned to a date; you maintain adapters per change</td></tr></table><p><b>Not breaking:</b> adding an optional field or an endpoint (if clients ignore unknown fields). <b>Breaking:</b> renaming/removing a field, changing a type, making a field required, changing status codes or the pagination style.</p><p><b>OpenAPI</b> (3.1 uses standard JSON Schema) describes every endpoint, parameter and response in one YAML/JSON document. From it you get interactive docs, mock servers, contract tests and generated typed clients. Generate it from the schemas you already validate with (Fastify’s <code>@fastify/swagger</code>, zod-to-openapi, Nest’s <code>@nestjs/swagger</code>) so it never goes stale.</p><p><b>Layering.</b> Keep HTTP at the edges: <b>route</b> (path + middleware) → <b>controller</b> (HTTP ↔ plain data) → <b>service</b> (business rules, transactions; no <code>req</code>/<code>res</code>) → <b>repository</b> (SQL). Services become easy to unit-test and reusable from a queue worker or CLI.</p>',
          code: `// routes/orders.mjs       HTTP only: paths, middleware, status codes
router.post('/', auth, validate({ body: CreateOrder }), ordersController.create);

// controllers/orders.mjs  translate HTTP <-> plain data; no SQL, no business rules
export const create = async (req, res) => {
  const order = await orderService.placeOrder(req.user.id, res.locals.input.body);
  res.status(201).location(\`/orders/\${order.id}\`).json(toOrderDto(order));
};

// services/orders.mjs     business rules; knows nothing about req/res (easy to unit test)
export async function placeOrder(userId, input) {
  return db.transaction(async (tx) => {
    const stock = await inventoryRepo.reserve(tx, input.items);   // may throw ProblemError(409)
    const order = await orderRepo.insert(tx, { userId, items: input.items, total: stock.total });
    await outboxRepo.add(tx, 'order.placed', { orderId: order.id });
    return order;
  });
}

// repositories/orders.mjs data access only: SQL lives here
export const insert = (tx, o) =>
  tx.query('INSERT INTO orders (user_id, total_cents) VALUES ($1, $2) RETURNING *', [o.userId, o.total])
    .then((r) => r.rows[0]);`,
          lang: 'mjs',
          tip: 'Don’t return raw database rows from controllers. A small <code>toOrderDto()</code> mapper decides exactly which fields leave the building and lets you rename columns without breaking clients.',
        },
      ],
      gotchas: [
        'Returning <code>200 OK</code> with an error in the body breaks caches, retries, monitoring and every client’s error handling. Use real status codes.',
        '401 means “who are you?” (not authenticated); 403 means “I know who you are, and no”. Returning 404 instead of 403 for other users’ objects is fine — it avoids confirming they exist.',
        'Offset pagination over a table that changes shows duplicates and skips rows, and <code>OFFSET 100000</code> still reads 100,000 rows. Use a cursor for feeds and large tables.',
        'Sorting by a non-unique column (like <code>created_at</code>) without a tie-breaker makes pages overlap or miss rows. Always add <code>id</code>.',
        'Plain POST is not idempotent. Any client with automatic retries (mobile SDKs, job queues, proxies) can create duplicates unless you use idempotency keys or a natural unique constraint.',
        'In Express 5, <code>req.query</code> is a getter: assigning the parsed result back to it doesn’t work. Keep validated input in <code>res.locals</code> or your own property.',
      ],
      tryit: [
        { task: 'Design the URLs and status codes for a “reviews” feature: list a product’s reviews, add one, edit your own, delete your own, and report someone else’s.', sol: `GET    /products/:productId/reviews        200 (cursor-paginated)
POST   /products/:productId/reviews        201 + Location: /reviews/:id   (409 if you already reviewed it)
PATCH  /reviews/:id                         200   (403/404 if not yours)
DELETE /reviews/:id                         204
POST   /reviews/:id/reports                 201   (an action modelled as a sub-resource)`, lang: 'text' },
        { task: 'Write a zod schema for <code>GET /orders</code> query params: <code>limit</code> (1–100, default 20), <code>status</code> (enum), <code>from</code>/<code>to</code> ISO dates, and reject <code>from</code> after <code>to</code>.', hint: 'Use <code>z.coerce.date()</code> and <code>.refine()</code> on the object.', sol: `const ListOrders = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['pending', 'paid', 'shipped']).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
}).refine((q) => !q.from || !q.to || q.from <= q.to, {
  message: '"from" must be before "to"',
  path: ['from'],
});`, lang: 'mjs' },
        { task: 'Turn the cursor demo into SQL: write the keyset query for “next 20 orders after this cursor”, newest first, and the index that makes it fast.', sol: `-- index matching the sort order
CREATE INDEX orders_created_id_idx ON orders (created_at DESC, id DESC);

-- $1 = cursor created_at, $2 = cursor id, $3 = limit + 1
SELECT id, created_at, total_cents
FROM orders
WHERE (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC
LIMIT $3;`, lang: 'text' },
        { task: 'Make the idempotency demo production-shaped: what would you store in Postgres instead of a Map, and how do you stop two concurrent requests with the same key from both running?', sol: `CREATE TABLE idempotency_keys (
  key          text PRIMARY KEY,           -- unique: the second INSERT fails
  fingerprint  text NOT NULL,
  status       text NOT NULL DEFAULT 'in_progress',
  response     jsonb,
  created_at   timestamptz NOT NULL DEFAULT now()
);
-- 1. INSERT ... ON CONFLICT (key) DO NOTHING RETURNING key
--    -> row returned: you own it, do the work, then UPDATE status='done', response=...
--    -> no row: someone else has it; SELECT it: done -> replay, in_progress -> 409 "retry later"
-- 2. a job deletes rows older than 24 h`, lang: 'text' },
      ],
      quiz: [
        { q: 'Which method is <b>not</b> idempotent by definition?', opts: ['GET', 'PUT', 'DELETE', 'POST'], a: 3, why: 'POST usually creates something new each time. PUT and DELETE have the same effect when repeated; GET doesn’t change anything.' },
        { q: 'A logged-in user tries to refund an order but lacks permission. Best status?', opts: ['400', '401', '403', '500'], a: 2, why: '403 Forbidden: the server knows who they are, and they aren’t allowed. 401 is for missing or invalid credentials.' },
        { q: 'Why is cursor (keyset) pagination better than offset for an infinite-scroll feed?', opts: ['It supports jumping to any page', 'It stays fast at any depth and doesn’t skip or repeat rows when new rows are inserted', 'It needs no index', 'It returns a total count'], a: 1, why: 'Keyset pagination seeks directly to “rows after the last one seen” using an index, so it doesn’t scan skipped rows and isn’t affected by inserts.' },
        { q: 'A client retries <code>POST /payments</code> with the same <code>Idempotency-Key</code> after a timeout. The first attempt succeeded. What should the server do?', opts: ['Charge again', 'Return 409 Conflict', 'Return the stored response from the first attempt', 'Return 404'], a: 2, why: 'The point of the key is that a retry replays the original result without repeating the side effect.' },
        { q: 'Which content type does RFC 9457 define for error responses?', opts: ['<code>application/error+json</code>', '<code>application/problem+json</code>', '<code>text/error</code>', '<code>application/json; error=true</code>'], a: 1, why: 'Problem Details uses <code>application/problem+json</code> with <code>type</code>, <code>title</code>, <code>status</code>, <code>detail</code> and <code>instance</code>.' },
        { q: 'Where should business rules like “can’t ship an unpaid order” live?', opts: ['In the route definition', 'In the controller, next to <code>res.status</code>', 'In the service layer', 'In the repository’s SQL'], a: 2, why: 'Services hold business logic independent of HTTP, so the same rule applies whether the call comes from an API, a queue worker or a CLI.' },
        { q: 'Why map <code>?sort=</code> values through an allowlist instead of using them directly?', opts: ['Allowlists are faster', 'Column names can’t be bound as SQL parameters, so raw input there is SQL injection', 'Postgres requires it', 'To support descending order'], a: 1, why: 'Only values can be parameters. Identifiers must come from your own code, chosen from a fixed list.' },
      ],
      keywords: ['resource', 'idempotent', 'safe method', 'status code', 'zod', 'parse don’t validate', 'problem+json', 'RFC 9457', 'cursor pagination', 'keyset', 'Idempotency-Key', 'OpenAPI'],
      docs: [
        ['MDN: HTTP request methods', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Methods'],
        ['MDN: HTTP response status codes', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status'],
        ['Zod (GitHub)', 'https://github.com/colinhacks/zod'],
        ['OWASP REST Security Cheat Sheet', 'https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html'],
        ['OpenAPI Specification (GitHub)', 'https://github.com/OAI/OpenAPI-Specification'],
      ],
      related: ['express', 'fastify', 'databases', 'http-clients', 'auth'],
    },

    {
      id: 'auth',
      stage: 'web',
      level: 2,
      e: '🔐',
      title: 'Authentication and authorization',
      one: 'Authentication proves <b>who</b> someone is (passwords hashed with a slow algorithm, sessions or tokens); authorization decides <b>what</b> they may do (roles, permissions, ownership checks).',
      why: 'Auth bugs are the most expensive bugs you can ship: leaked password hashes cracked in hours because they were SHA-256, tokens stolen from <code>localStorage</code> by one XSS, JWTs that can’t be revoked after a laptop is stolen, or an API that lets user 7 read user 8’s orders by changing an id. Most of these come from a few wrong defaults that are easy to get right.',
      analogy: { e: '🎫', t: 'Authentication is the hotel front desk checking your passport and giving you a key card. Authorization is the card reader on each door: your card opens your room and the gym, not the manager’s office. A session is a card the desk can deactivate any time; a JWT is a signed paper pass with an expiry date — anyone can read it, nobody can forge it, and you can’t take it back before it expires.' },
      sections: [
        {
          h: 'Authentication vs authorization',
          p: '<ul><li><b>Authentication (authn)</b>: who are you? Password, passkey, magic link, “Sign in with Google”, API key. Failure → <b>401</b>.</li><li><b>Authorization (authz)</b>: are you allowed to do <b>this</b> to <b>this object</b>? Failure → <b>403</b> (or 404 to hide that it exists).</li></ul><p>After login, the server must recognise the user on every request. Two main ways: a <b>session</b> (random id in a cookie, data on the server) or a <b>token</b> (signed data the client sends back, often a JWT). If you can, use an identity provider or a well-maintained library instead of building login flows yourself — but you still need to understand these pieces to configure them safely.</p>',
        },
        {
          h: 'Hashing passwords properly',
          p: '<p>Never store passwords, never encrypt them, and never hash them with a <b>fast</b> hash like SHA-256 or MD5: a GPU tries billions of those per second, so a leaked table is cracked in hours. Use a <b>slow, salted, memory-hard</b> password hash:</p><ul><li><b>Argon2id</b> — the current first choice (npm <code>argon2</code>).</li><li><b>scrypt</b> — built into <code>node:crypto</code>, no dependency.</li><li><b>bcrypt</b> — fine and widely used; cost ≥ 10, but it only uses the first <b>72 bytes</b> of the password.</li></ul><p>Each hash gets a random <b>salt</b> (so equal passwords get different hashes) and the parameters are stored with it, so you can raise the cost later and re-hash on next login. Compare with <code>timingSafeEqual</code> (or the library’s <code>verify</code>), not <code>===</code>.</p>',
          code: `// hash.mjs — password hashing with built-in scrypt (no npm install needed)
import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
// OWASP-style cost: N=2^17, r=8, p=1  (needs ~128 MiB, so raise maxmem)
const PARAMS = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
const KEYLEN = 32;

export async function hashPassword(password) {
  const salt = randomBytes(16);                       // unique per user
  const key = await scryptAsync(password.normalize('NFKC'), salt, KEYLEN, PARAMS);
  // store everything needed to verify later, in one string
  return \`scrypt$\${PARAMS.N}$\${PARAMS.r}$\${PARAMS.p}$\${salt.toString('base64')}$\${key.toString('base64')}\`;
}

export async function verifyPassword(password, stored) {
  const [algo, N, r, p, saltB64, keyB64] = stored.split('$');
  if (algo !== 'scrypt') return false;
  const expected = Buffer.from(keyB64, 'base64');
  const actual = await scryptAsync(password.normalize('NFKC'), Buffer.from(saltB64, 'base64'),
    expected.length, { N: +N, r: +r, p: +p, maxmem: PARAMS.maxmem });
  return timingSafeEqual(actual, expected);           // constant-time compare
}

const stored = await hashPassword('correct horse battery staple');
console.log(stored.split('$').slice(0, 4).join('$'), '…', stored.length, 'chars');
console.log(await verifyPassword('correct horse battery staple', stored));
console.log(await verifyPassword('Correct horse battery staple', stored));`,
          lang: 'mjs',
          out: `scrypt$131072$8$1 … 87 chars
true
false`,
          tip: 'With the npm package it is two lines: <code>await argon2.hash(pw)</code> and <code>await argon2.verify(hash, pw)</code>. Newer Node 24 releases also ship an experimental <code>crypto.argon2()</code>; check its stability status in the docs before relying on it. These hashes are deliberately slow (here ≈ 0.1–0.3 s) — they run on the libuv threadpool, so they don’t block the event loop, but they <b>do</b> make login a DoS target: rate-limit it.',
        },
        {
          h: 'Sessions and cookies',
          p: '<p>A <b>session</b> stores user data on the server (Redis, Postgres) under a long random id; the browser just holds the id in a cookie. Logging out or banning a user is instant: delete the session. Cookie flags do most of the security work:</p><ul><li><code>HttpOnly</code> — JavaScript can’t read it, so an XSS bug can’t steal it.</li><li><code>Secure</code> — only sent over HTTPS.</li><li><code>SameSite=Lax</code> — not sent on cross-site POSTs, which blocks most CSRF; <code>Strict</code> is stricter, <code>None</code> (needs <code>Secure</code>) is for genuine cross-site use.</li><li><code>__Host-</code> name prefix — the browser enforces Secure, <code>Path=/</code> and no <code>Domain</code>, so subdomains can’t overwrite it.</li></ul><p>Regenerate the session id on login (stops <b>session fixation</b>) and store sessions in a shared store, not process memory, so they survive restarts and work across instances.</p>',
          code: `// npm install express-session connect-redis redis
import session from 'express-session';
import { RedisStore } from 'connect-redis';         // named export in connect-redis v8+
import { createClient } from 'redis';

const redis = createClient({ url: process.env.REDIS_URL });
await redis.connect();

app.set('trust proxy', 1);                       // so \`secure\` cookies work behind TLS-terminating LB
app.use(session({
  store: new RedisStore({ client: redis, prefix: 'sess:' }),
  name: '__Host-sid',                            // __Host- prefix: Secure, Path=/, no Domain
  secret: process.env.SESSION_SECRET,            // signs the cookie; rotate with an array
  resave: false,
  saveUninitialized: false,                      // no session (or cookie) until you store something
  cookie: {
    httpOnly: true,                              // JavaScript can't read it -> XSS can't steal it
    secure: true,                                // HTTPS only
    sameSite: 'lax',                             // not sent on cross-site POSTs -> blocks most CSRF
    maxAge: 1000 * 60 * 60 * 8,                  // 8 hours
  },
}));

app.post('/login', loginLimitPerIp, loginLimitPerAccount, async (req, res, next) => {
  const user = await users.findByEmail(req.body.email);
  const ok = await verifyPassword(req.body.password, user?.passwordHash ?? DUMMY_HASH); // same timing
  if (!user || !ok) return res.status(401).json({ error: 'Invalid email or password' });

  req.session.regenerate((err) => {              // new session id on login: stops session fixation
    if (err) return next(err);
    req.session.userId = user.id;
    res.json({ id: user.id, name: user.name });
  });
});

app.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {                 // server-side: the session is gone immediately
    if (err) return next(err);
    res.clearCookie('__Host-sid').sendStatus(204);
  });
});`,
          lang: 'mjs',
          tip: 'Return the <b>same</b> error (“Invalid email or password”) and do the same amount of hashing work whether the email exists or not; otherwise attackers can enumerate your users.',
        },
        {
          h: 'What a JWT actually is',
          p: '<p>A <b>JWT</b> is three base64url parts: <code>header.payload.signature</code>. The signature (HMAC or RSA/ECDSA) proves the server issued it and nobody changed it. It is <b>not encrypted</b>: anyone holding the token can read the payload, so never put secrets or personal data you wouldn’t show the user in it. This toy version shows the mechanics; in real code use a maintained library such as <b>jose</b>.</p>',
          code: `// jwt-anatomy.mjs — what a JWT really is (learning only: use the jose library in real code)
import { createHmac, timingSafeEqual } from 'node:crypto';

const b64url = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const secret = 'dev-only-secret-change-me';

function sign(payload) {
  const head = b64url({ alg: 'HS256', typ: 'JWT' });
  const body = b64url(payload);
  const sig = createHmac('sha256', secret).update(\`\${head}.\${body}\`).digest('base64url');
  return \`\${head}.\${body}.\${sig}\`;
}

function verify(token) {
  const [head, body, sig] = token.split('.');
  const expected = createHmac('sha256', secret).update(\`\${head}.\${body}\`).digest();
  const given = Buffer.from(sig ?? '', 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) throw new Error('bad signature');
  const claims = JSON.parse(Buffer.from(body, 'base64url'));
  if (claims.exp * 1000 < Date.now()) throw new Error('expired');
  return claims;
}

const token = sign({ sub: 'user_42', role: 'admin', exp: 4102444800 }); // exp: year 2100
const [, payloadPart] = token.split('.');
console.log('anyone can read it:', Buffer.from(payloadPart, 'base64url').toString());
console.log('verified:', verify(token).sub);

// tamper: swap the user id without knowing the secret
const forged = token.replace(payloadPart, b64url({ sub: 'user_7', role: 'admin', exp: 4102444800 }));
try { verify(forged); } catch (err) { console.log('forged token:', err.message); }`,
          lang: 'mjs',
          out: `anyone can read it: {"sub":"user_42","role":"admin","exp":4102444800}
verified: user_42
forged token: bad signature`,
        },
        {
          h: 'Access + refresh tokens, storage and revocation',
          p: '<p>A JWT is valid until it expires: the server checks the signature, not a database, so you <b>can’t revoke it</b> early. The standard compromise:</p><ul><li><b>Access token</b>: short-lived (5–15 min) JWT, sent as <code>Authorization: Bearer …</code>. Keep it in memory in browser apps, not <code>localStorage</code> (any XSS can read <code>localStorage</code>).</li><li><b>Refresh token</b>: long-lived random value, stored <b>hashed</b> in your DB, sent as an <code>HttpOnly</code>, <code>Secure</code> cookie scoped to the refresh endpoint. <b>Rotate</b> it on every use; if an old one is reused, assume theft and revoke the whole family.</li><li>Need instant revocation (“log out everywhere”)? Check a per-user <code>tokenVersion</code> or a denylist of <code>jti</code>s — which brings back a lookup per request, i.e. a session.</li></ul><table class="cmp-table"><tr><th></th><th>Server sessions + cookie</th><th>JWT access + refresh</th></tr><tr><td>State</td><td>On the server (Redis/DB)</td><td>In the token; refresh tokens in DB</td></tr><tr><td>Revocation</td><td>Instant</td><td>Only at expiry (unless you add a lookup)</td></tr><tr><td>Best for</td><td>Browser apps on your own domain</td><td>Mobile apps, service-to-service, many APIs verifying the same identity</td></tr><tr><td>Main risk</td><td>CSRF (use SameSite + checks)</td><td>Token theft (XSS, logs), algorithm confusion</td></tr></table>',
          code: `// npm install jose
import { SignJWT, jwtVerify } from 'jose';

const key = new TextEncoder().encode(process.env.JWT_SECRET);   // >= 32 random bytes
const ISSUER = 'https://api.example.com';
const AUDIENCE = 'shop-web';

export async function issueAccessToken(user) {
  return new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(user.id))
    .setIssuer(ISSUER).setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime('10m')                      // short-lived: limits damage if stolen
    .sign(key);
}

export async function requireUser(req, res, next) {
  const token = req.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return res.status(401).json({ error: 'Missing token' });
  try {
    const { payload } = await jwtVerify(token, key, {
      issuer: ISSUER, audience: AUDIENCE, algorithms: ['HS256'],  // pin the algorithm
    });
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Refresh token: a long random string (not necessarily a JWT), stored HASHED in the DB with
// user id + expiry, sent as an httpOnly cookie limited to the refresh endpoint, ROTATED on each use:
//   res.cookie('rt', refreshToken, { httpOnly: true, secure: true, sameSite: 'strict',
//                                    path: '/auth/refresh', maxAge: 30 * 24 * 3600 * 1000 });`,
          lang: 'mjs',
          tip: 'For a classic web app on one domain, sessions with HttpOnly cookies are simpler and safer than JWTs. Reach for JWTs when something other than your own server needs to verify the identity.',
        },
        {
          h: 'OAuth 2.0 and OpenID Connect, at a high level',
          p: '<ul><li><b>OAuth 2.0</b> is about <b>delegated access</b>: “let this app read my Google Calendar” without giving it your password. The app gets an access token for an API.</li><li><b>OpenID Connect (OIDC)</b> is a layer on top for <b>login</b>: you also get an <b>ID token</b> (a JWT) that says who the user is. “Sign in with Google/Microsoft/Apple” is OIDC.</li></ul><p>For web and mobile apps the flow to use is <b>Authorization Code with PKCE</b>:</p><ol><li>Your app redirects the user to the provider with a <code>state</code> and a PKCE <code>code_challenge</code>.</li><li>The user logs in there (passwords and MFA never touch your server).</li><li>The provider redirects back with a one-time <code>code</code>.</li><li>Your <b>server</b> exchanges the code (plus the PKCE verifier) for tokens and verifies the ID token’s signature, issuer, audience, expiry and nonce.</li><li>You create <b>your own</b> session for the user.</li></ol><p>Don’t hand-roll this. Use a certified library (e.g. <code>openid-client</code>, Passport strategies) or a managed provider (Auth0, Okta, Cognito, Keycloak, Clerk, …). The implicit flow and the password grant are deprecated.</p>',
        },
        {
          h: 'Authorization: roles, permissions and ownership',
          p: '<p><b>RBAC</b> (role-based access control) maps roles to permissions in one place; routes ask for a <b>permission</b>, not a role, so adding a role doesn’t mean editing every route. But role checks alone miss the #1 API vulnerability in the OWASP API Top 10: <b>broken object-level authorization</b> — user 7 changes <code>/orders/81</code> to <code>/orders/82</code> and sees someone else’s order. Every lookup by id must also check <b>ownership</b> (or scope the query: <code>WHERE id = $1 AND user_id = $2</code>).</p>',
          code: `// roles -> permissions lives in ONE place
const PERMISSIONS = {
  customer: ['order:read:own', 'order:create'],
  support:  ['order:read:any', 'order:refund'],
  admin:    ['order:read:any', 'order:refund', 'user:manage'],
};

export const requirePermission = (perm) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Log in first' });          // who are you?
  if (!PERMISSIONS[req.user.role]?.includes(perm)) {
    return res.status(403).json({ error: 'Forbidden' });                            // not allowed
  }
  next();
};

app.post('/orders/:id/refund', requireUser, requirePermission('order:refund'), refundOrder);

// Role checks are not enough: also check OWNERSHIP (OWASP API #1: broken object-level authorization)
app.get('/orders/:id', requireUser, async (req, res) => {
  const order = await orders.findById(req.params.id);
  const canSeeAny = PERMISSIONS[req.user.role].includes('order:read:any');
  if (!order || (!canSeeAny && order.userId !== req.user.id)) {
    return res.status(404).json({ error: 'Not found' });   // 404, not 403: don't confirm it exists
  }
  res.json(order);
});`,
          lang: 'mjs',
        },
        {
          h: 'CSRF and rate-limiting login',
          p: '<p><b>CSRF</b>: a malicious site makes the victim’s browser send a request to your site, and the browser attaches your cookies. It only affects <b>cookie</b>-based auth (a Bearer header isn’t sent automatically). Defences, in layers:</p><ul><li><code>SameSite=Lax</code> (or <code>Strict</code>) cookies.</li><li>Never change state on GET.</li><li>For state-changing requests, check <code>Origin</code> / <code>Sec-Fetch-Site</code>, and/or use a CSRF token (synchronizer token or signed double-submit cookie). The old <code>csurf</code> package is deprecated — pick a maintained one or do the simple checks yourself.</li></ul><p><b>Brute force and credential stuffing</b>: limit attempts per IP <b>and</b> per account, add increasing delays or a CAPTCHA after failures, support MFA, and alert on spikes.</p>',
          code: `import { rateLimit } from 'express-rate-limit';

// 1. Brute force: limit login attempts per IP AND per account
export const loginLimitPerIp = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,                                       // default key: req.ip (set 'trust proxy'!)
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});
export const loginLimitPerAccount = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,                                        // 5 tries per account per 15 minutes
  keyGenerator: (req) => String(req.body?.email ?? '').trim().toLowerCase(),
  message: { error: 'Too many login attempts, try again later' },
});
// app.post('/login', loginLimitPerIp, express.json(), loginLimitPerAccount, loginHandler);
// Use a shared store (e.g. Redis) when you run more than one instance.
// Per-account limits stop slow attacks spread across many IPs (credential stuffing).

// 2. CSRF defence-in-depth for cookie-authenticated, state-changing requests
const ALLOWED_ORIGINS = new Set(['https://app.example.com']);
export function checkOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();   // safe methods: no changes
  const origin = req.get('origin');
  const site = req.get('sec-fetch-site');          // sent by modern browsers
  if (site === 'same-origin' || (origin && ALLOWED_ORIGINS.has(origin))) return next();
  res.status(403).json({ error: 'Cross-site request blocked' });
}`,
          lang: 'mjs',
        },
      ],
      gotchas: [
        '<code>sha256(password)</code> — even with a salt — is not password hashing. Fast hashes are exactly what attackers want. Use Argon2id, scrypt or bcrypt.',
        'Storing tokens in <code>localStorage</code> means any XSS (including a compromised npm package in your frontend) can steal them. Prefer HttpOnly cookies or memory.',
        'JWTs are signed, not encrypted: <code>atob</code> reveals the payload. And they can’t be revoked before <code>exp</code> without a server-side lookup.',
        'Always pin accepted algorithms when verifying (<code>algorithms: [\'HS256\']</code>) and check <code>iss</code>/<code>aud</code>; “alg: none” and RS256/HS256 confusion attacks exploited libraries that trusted the token’s header.',
        'Checking the role but not the <b>owner</b> lets any customer read any other customer’s data by changing an id in the URL (IDOR/BOLA).',
        'Rate-limiting login only per IP misses attacks spread over thousands of IPs; per-account limits only can lock real users out. Combine both and use backoff, not permanent lockout.',
        'Forgetting <code>trust proxy</code> behind a load balancer makes <code>Secure</code> session cookies silently not get set (Express thinks the request is HTTP) and makes every user share the LB’s IP for rate limiting.',
      ],
      tryit: [
        { task: 'Add a <code>needsRehash(stored)</code> helper to the scrypt example that returns <code>true</code> when the stored <code>N</code> is lower than today’s <code>PARAMS.N</code>, and re-hash on successful login.', sol: `export function needsRehash(stored) {
  const [, N] = stored.split('$');
  return Number(N) < PARAMS.N;
}

// in the login handler, after verifyPassword() returned true:
if (needsRehash(user.passwordHash)) {
  await users.update(user.id, { passwordHash: await hashPassword(password) });
}`, lang: 'mjs' },
        { task: 'Write <code>requireRole(...roles)</code> middleware that returns 401 when there is no <code>req.user</code> and 403 when the role isn’t in the list.', sol: `export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Log in first' });
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Forbidden' });
  next();
};

app.delete('/users/:id', requireUser, requireRole('admin'), deleteUser);`, lang: 'mjs' },
        { task: 'Fix this IDOR bug: <code>GET /invoices/:id</code> runs <code>SELECT * FROM invoices WHERE id = $1</code>.', sol: `app.get('/invoices/:id', requireUser, async (req, res) => {
  const { rows } = await pool.query(
    'SELECT * FROM invoices WHERE id = $1 AND customer_id = $2',
    [req.params.id, req.user.id],
  );
  if (!rows[0]) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
});`, lang: 'mjs' },
        { task: 'Use <code>jose</code> to verify a token and return 401 with <code>WWW-Authenticate: Bearer error="invalid_token"</code> when it is expired.', hint: 'jose throws an error with <code>code === \'ERR_JWT_EXPIRED\'</code>.', sol: `try {
  const { payload } = await jwtVerify(token, key, { issuer: ISSUER, audience: AUDIENCE, algorithms: ['HS256'] });
  req.user = { id: payload.sub, role: payload.role };
  next();
} catch (err) {
  if (err.code === 'ERR_JWT_EXPIRED') {
    res.set('WWW-Authenticate', 'Bearer error="invalid_token", error_description="expired"');
  }
  res.status(401).json({ error: 'Invalid or expired token' });
}`, lang: 'mjs' },
      ],
      quiz: [
        { q: 'Why is <code>sha256(salt + password)</code> a bad way to store passwords?', opts: ['SHA-256 is broken and has collisions', 'It is far too fast: attackers can try billions of guesses per second', 'Salts don’t work with SHA-256', 'It produces hashes that are too long'], a: 1, why: 'Password hashes must be deliberately slow (and ideally memory-hard). SHA-256 is designed to be fast, which makes offline cracking cheap.' },
        { q: 'What does the <code>HttpOnly</code> cookie flag prevent?', opts: ['Sending the cookie over HTTP', 'JavaScript in the page from reading the cookie', 'Cross-site requests', 'The cookie from expiring'], a: 1, why: 'HttpOnly hides the cookie from <code>document.cookie</code>, so an XSS bug can’t read and exfiltrate it. <code>Secure</code> is the flag about HTTPS.' },
        { q: 'A user’s laptop is stolen. With stateless 1-hour JWT access tokens and no lookup, when does the thief lose access?', opts: ['Immediately when the user changes password', 'When the access token expires (up to 1 hour)', 'Never', 'When the server restarts'], a: 1, why: 'Stateless JWTs are valid until <code>exp</code>. That’s why access tokens are kept short and refresh tokens are stored server-side so they can be revoked.' },
        { q: 'Which flow should a web or mobile app use for “Sign in with Google”?', opts: ['Implicit flow', 'Resource owner password grant', 'Authorization Code with PKCE (OpenID Connect)', 'Client credentials'], a: 2, why: 'Authorization Code + PKCE is the recommended flow; implicit and password grants are deprecated. OIDC adds the ID token that identifies the user.' },
        { q: 'User 7 requests <code>/orders/82</code>, which belongs to user 8, and the API returns it. What is this vulnerability called?', opts: ['CSRF', 'XSS', 'Broken object-level authorization (IDOR)', 'Session fixation'], a: 2, why: 'The API authenticated the user but didn’t check that the object belongs to them — OWASP API Security’s #1 risk.' },
        { q: 'Which requests are exposed to CSRF?', opts: ['Any request with a JSON body', 'Requests authenticated by cookies the browser attaches automatically', 'Requests with a Bearer token header', 'Only GET requests'], a: 1, why: 'CSRF works because browsers attach cookies to cross-site requests. A token in an Authorization header must be added by your own JavaScript, so a foreign site can’t make the browser send it.' },
        { q: 'Why call <code>req.session.regenerate()</code> after a successful login?', opts: ['To make the cookie smaller', 'To prevent session fixation by issuing a new session id', 'To log the user out of other devices', 'It’s required by Redis'], a: 1, why: 'If an attacker planted a known session id before login, regenerating it means the authenticated session gets a fresh id the attacker doesn’t know.' },
      ],
      keywords: ['authentication', 'authorization', 'Argon2id', 'salt', 'session', 'HttpOnly', 'SameSite', 'JWT', 'refresh token', 'OIDC + PKCE', 'RBAC', 'CSRF'],
      docs: [
        ['OWASP Password Storage Cheat Sheet', 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html'],
        ['OWASP Session Management Cheat Sheet', 'https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html'],
        ['OWASP CSRF Prevention Cheat Sheet', 'https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html'],
        ['MDN: Using HTTP cookies', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies'],
        ['Node.js crypto.scrypt', 'https://nodejs.org/api/crypto.html#cryptoscryptpassword-salt-keylen-options-callback'],
        ['jose (GitHub)', 'https://github.com/panva/jose'],
      ],
      related: ['crypto', 'security', 'express', 'rest-api', 'databases'],
    },

    {
      id: 'databases',
      stage: 'web',
      level: 2,
      e: '🗄️',
      title: 'Talking to databases from Node',
      one: 'Use one connection <b>pool</b> per process, always pass values as <b>parameters</b>, run transactions on <b>one checked-out client</b>, version your schema with <b>migrations</b>, and watch for N+1 queries.',
      why: 'The database is where most Node apps spend their time and where most outages start: a pool exhausted because a transaction forgot <code>release()</code>, “too many connections” after scaling to 20 pods, SQL injection from one string template, a page that runs 301 queries instead of 2, or a migration that locked a table at peak traffic. The patterns here prevent all of them.',
      analogy: { e: '🚕', t: 'A connection pool is a taxi rank with ten cabs. Each request takes a cab, does its trip (query) and returns it, so nobody waits for a new cab to be built (connection handshake). A transaction is booking one cab for a multi-stop journey: every stop must use the same cab, and you must bring it back at the end — or the rank slowly empties.' },
      sections: [
        {
          h: 'node-postgres: a Pool and parameterized queries',
          p: '<p>Opening a Postgres connection costs a TCP + TLS handshake, authentication and a new server process — many milliseconds. A <b>pool</b> keeps a few connections open and lends them out. Create <b>one</b> pool when the process starts and import it everywhere. <code>pool.query()</code> checks a client out, runs the query and returns it for you.</p><p>Postgres placeholders are <code>$1</code>, <code>$2</code>…; the values go in a separate array. (MySQL drivers use <code>?</code>.)</p>',
          code: `// npm install pg      db.mjs — ONE pool per process, created at startup, shared everywhere
import pg from 'pg';

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,   // postgres://app:secret@localhost:5432/shop
  max: 10,                                      // max open connections (the default is 10)
  idleTimeoutMillis: 30_000,                    // close connections idle for 30 s
  connectionTimeoutMillis: 5_000,               // wait at most 5 s for a free connection
  statement_timeout: 10_000,                    // Postgres cancels queries running > 10 s
});

// an idle client can error (DB restart, network blip); without a listener this crashes the process
pool.on('error', (err) => console.error('idle pg client error', err));

export async function getUser(id) {
  const { rows } = await pool.query(
    'SELECT id, email, created_at FROM users WHERE id = $1',   // $1, $2 ... are placeholders
    [id],
  );
  return rows[0] ?? null;
}

// on shutdown: await pool.end();`,
          lang: 'mjs',
          tip: 'node-postgres returns <code>bigint</code> (<code>int8</code>, e.g. <code>COUNT(*)</code>) and <code>numeric</code> columns as <b>strings</b>, because they can exceed JavaScript’s safe number range. Cast in SQL (<code>count(*)::int</code>) or parse deliberately — especially for money.',
        },
        {
          h: 'SQL injection: why parameters matter',
          p: '<p>If you build SQL by pasting strings, user input becomes <b>part of the program</b>. With parameters, the SQL text and the values travel separately; the database never parses a value as SQL, whatever it contains. This applies to every driver and every query builder’s “raw” escape hatch.</p>',
          code: `// sqli.mjs — why string-building SQL is dangerous
const email = "x' OR '1'='1";                       // attacker-controlled input

// ❌ string concatenation: the input becomes part of the SQL program
const unsafe = \`SELECT id, email FROM users WHERE email = '\${email}'\`;
console.log(unsafe);

// ✅ parameterized: SQL text and values travel separately (pg sends them in different protocol fields)
const safe = { text: 'SELECT id, email FROM users WHERE email = $1', values: [email] };
console.log(safe);`,
          lang: 'mjs',
          out: `SELECT id, email FROM users WHERE email = 'x' OR '1'='1'
{
  text: 'SELECT id, email FROM users WHERE email = $1',
  values: [ "x' OR '1'='1" ]
}`,
          tip: 'Parameters work for <b>values</b> only. Table names, column names and <code>ASC</code>/<code>DESC</code> can’t be parameters — pick them from an allowlist in your code (see the REST API lesson).',
        },
        {
          h: 'Transactions: one client, BEGIN/COMMIT/ROLLBACK, release in finally',
          p: '<p>A transaction lives on <b>one connection</b>. <code>pool.query(\'BEGIN\')</code> followed by more <code>pool.query()</code> calls may run each statement on a <b>different</b> connection — your “transaction” does nothing, and a connection is left inside an open transaction. Check out a client with <code>pool.connect()</code>, and always release it in <code>finally</code>.</p>',
          code: `import { pool } from './db.mjs';

export async function transfer(fromId, toId, amountCents) {
  const client = await pool.connect();          // check out ONE connection
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      'UPDATE accounts SET balance = balance - $1 WHERE id = $2 AND balance >= $1 RETURNING balance',
      [amountCents, fromId],
    );
    if (rows.length === 0) throw new Error('Insufficient funds');
    await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [amountCents, toId]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();                           // ALWAYS give it back, or the pool slowly runs dry
  }
}

// ❌ the classic bug: each pool.query() may run on a DIFFERENT connection
// await pool.query('BEGIN'); await pool.query('UPDATE ...'); await pool.query('COMMIT');`,
          lang: 'mjs',
          tip: 'Keep transactions short: no HTTP calls or user waits inside them. An open transaction holds locks and a pool connection. If you see <code>idle in transaction</code> in <code>pg_stat_activity</code>, some code path forgot to commit or release.',
        },
        {
          h: 'Sizing the pool',
          p: '<p>More connections is <b>not</b> faster: the database has a fixed number of CPU cores and disks, and thousands of connections just fight over them (and each Postgres connection is a process using memory).</p><ul><li><b>Do the math:</b> <code>instances × pool max</code> must stay below the database’s <code>max_connections</code> (Postgres default 100) minus room for admins, migrations and cron jobs. 20 pods × <code>max: 10</code> = 200 → errors.</li><li>Start small (5–20 per process). A single Node process is single-threaded; it rarely needs more.</li><li>Many instances or serverless functions? Put a pooler like <b>PgBouncer</b> (or your cloud’s proxy) in front of Postgres.</li><li>Set <code>connectionTimeoutMillis</code> so requests fail fast instead of queueing forever when the pool is exhausted, and monitor <code>pool.totalCount</code>, <code>pool.idleCount</code> and <code>pool.waitingCount</code>.</li></ul>',
        },
        {
          h: 'ORMs and query builders',
          p: '<table class="cmp-table"><tr><th>Tool</th><th>What it is</th><th>Strengths</th><th>Trade-offs</th></tr><tr><td><b>Prisma</b></td><td>ORM with its own schema file and generated client</td><td>Excellent types and DX, migrations, relations made easy</td><td>Its own query layer and abstractions; complex SQL needs raw queries; heavier footprint</td></tr><tr><td><b>Drizzle</b></td><td>TypeScript schema + SQL-shaped query API</td><td>Thin, fast, types inferred from TS, feels like SQL, drizzle-kit migrations</td><td>You still need to think in SQL; younger ecosystem</td></tr><tr><td><b>Kysely</b></td><td>Type-safe query builder (not an ORM)</td><td>Very precise types, any SQL shape, no magic</td><td>No models/relations; types come from codegen or hand-written interfaces</td></tr><tr><td><b>Knex</b></td><td>Veteran JS query builder + migrations</td><td>Mature, many dialects, simple</td><td>Weak TypeScript types</td></tr><tr><td><b>Raw <code>pg</code></b></td><td>SQL strings + parameters</td><td>Full control, nothing to learn but SQL</td><td>No types for results unless you add them; easy to repeat yourself</td></tr></table><p>Others you’ll meet: TypeORM, Sequelize, MikroORM (classic ORMs), and <code>postgres</code> (Postgres.js, tagged-template SQL). Whatever you choose, learn to read the SQL it generates.</p>',
          code: `// The same query four ways: "paid orders for a user, newest first, with the user's email"

// Prisma — schema.prisma + generated client, very high-level
await prisma.order.findMany({
  where: { userId, status: 'paid' }, orderBy: { createdAt: 'desc' }, take: 20,
  include: { user: { select: { email: true } } },
});

// Drizzle — schema in TypeScript, SQL-shaped API
await db.select({ id: orders.id, total: orders.total, email: users.email })
  .from(orders).innerJoin(users, eq(users.id, orders.userId))
  .where(and(eq(orders.userId, userId), eq(orders.status, 'paid')))
  .orderBy(desc(orders.createdAt)).limit(20);

// Kysely — type-safe query builder, no "models"
await db.selectFrom('orders').innerJoin('users', 'users.id', 'orders.user_id')
  .select(['orders.id', 'orders.total', 'users.email'])
  .where('orders.user_id', '=', userId).where('orders.status', '=', 'paid')
  .orderBy('orders.created_at', 'desc').limit(20).execute();

// Knex — the veteran JS query builder (+ migrations), weaker typing
await knex('orders').join('users', 'users.id', 'orders.user_id')
  .select('orders.id', 'orders.total', 'users.email')
  .where({ 'orders.user_id': userId, 'orders.status': 'paid' })
  .orderBy('orders.created_at', 'desc').limit(20);`,
          lang: 'mjs',
        },
        {
          h: 'Migrations: version-controlled schema changes',
          p: '<p>A <b>migration</b> is a numbered file that changes the schema (create a table, add a column, an index). Migrations are committed with the code, applied in order, and recorded in a table so each runs once per database. Rules that keep them boring:</p><ul><li>Never edit a migration that already ran somewhere; add a new one.</li><li>Run them as a <b>separate deploy step</b> (or a one-off job), not in every app instance at boot.</li><li>Zero-downtime changes use <b>expand → migrate → contract</b>: add the new column (nullable), deploy code that writes both, backfill, switch reads, and only later drop the old column.</li><li>Be careful with locks on big tables: create indexes <code>CONCURRENTLY</code>, add constraints <code>NOT VALID</code> then validate.</li></ul>',
          code: `# node-pg-migrate (plain SQL/JS migrations for pg)
npx node-pg-migrate create add-order-status    # new file in ./migrations
npx node-pg-migrate up                         # apply pending (reads DATABASE_URL)

# Prisma
npx prisma migrate dev --name add_order_status # dev: diff schema.prisma, write + apply SQL
npx prisma migrate deploy                      # CI/prod: apply committed migrations only

# Drizzle
npx drizzle-kit generate                       # write SQL from your TS schema changes
npx drizzle-kit migrate                        # apply it`,
          lang: 'sh',
        },
        {
          h: 'The N+1 query problem',
          p: '<p>Load a list (1 query), then load something for <b>each</b> item in a loop (N queries). With 5 posts it is 6 round trips; with 200 posts on a cloud database at 2 ms each, it is 400 ms of pure waiting. ORMs make this easy to do by accident (lazy-loaded relations, GraphQL resolvers). Fix it with a <b>JOIN</b>, one batched <code>WHERE id = ANY($1)</code> query, the ORM’s eager-loading (<code>include</code>/<code>with</code>), or a DataLoader in GraphQL.</p>',
          code: `// nplus1.mjs — count round trips with a fake db.query()
let queries = 0;
const authors = [{ id: 1, name: 'Asha' }, { id: 2, name: 'Omar' }, { id: 3, name: 'Lena' }];
const posts = [
  { id: 10, authorId: 1 }, { id: 11, authorId: 2 }, { id: 12, authorId: 1 },
  { id: 13, authorId: 3 }, { id: 14, authorId: 2 },
];
const db = {
  async query(sql, params = []) {
    queries++;                                       // every call = one network round trip
    if (sql.startsWith('SELECT * FROM posts')) return posts;
    if (sql.includes('id = $1')) return authors.filter((a) => a.id === params[0]);
    if (sql.includes('id = ANY($1)')) return authors.filter((a) => params[0].includes(a.id));
  },
};

// ❌ N+1: one query for the list, then one per row
queries = 0;
for (const post of await db.query('SELECT * FROM posts LIMIT 5')) {
  [post.author] = await db.query('SELECT * FROM authors WHERE id = $1', [post.authorId]);
}
console.log('N+1 version:', queries, 'queries');

// ✅ batched: one query for the list, one for all authors (or a JOIN = 1 query)
queries = 0;
const list = await db.query('SELECT * FROM posts LIMIT 5');
const ids = [...new Set(list.map((p) => p.authorId))];
const byId = new Map((await db.query('SELECT * FROM authors WHERE id = ANY($1)', [ids])).map((a) => [a.id, a]));
for (const post of list) post.author = byId.get(post.authorId);
console.log('batched version:', queries, 'queries;', list.map((p) => \`\${p.id}:\${p.author.name}\`).join(' '));`,
          lang: 'mjs',
          out: `N+1 version: 6 queries
batched version: 2 queries; 10:Asha 11:Omar 12:Asha 13:Lena 14:Omar`,
          tip: 'Log the number of queries per request in development. A page that suddenly does 50 queries shows up immediately.',
        },
        {
          h: 'Redis and MongoDB, briefly',
          p: '<p><b>Redis</b> is an in-memory data store used for caching, sessions, rate-limit counters, queues (BullMQ) and pub/sub. Both popular clients, <code>ioredis</code> and <code>node-redis</code>, keep <b>one</b> long-lived connection and pipeline commands over it, so you don’t need a pool for normal use. Always set a TTL on cache keys, and decide how you invalidate them.</p><p><b>MongoDB</b>’s official driver also pools internally: create one <code>MongoClient</code> per process. Validate input types before using them in a query — a JSON body can contain operators like <code>{"$ne": null}</code> (NoSQL injection).</p>',
          code: `// npm install ioredis      (node-redis, \`redis\` on npm, is the other popular client)
import Redis from 'ioredis';
const redis = new Redis(process.env.REDIS_URL);    // redis://localhost:6379

// cache-aside: try the cache, fall back to the DB, store the result with a TTL
export async function getProduct(id) {
  const key = \`product:\${id}\`;
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);
  const product = await productsRepo.findById(id);   // the slow / expensive call
  if (product) await redis.set(key, JSON.stringify(product), 'EX', 300);  // 5 min TTL
  return product;
}
// on update: await redis.del(\`product:\${id}\`)  — invalidate, don't try to patch the cache

// npm install mongodb
import { MongoClient } from 'mongodb';
const mongo = new MongoClient(process.env.MONGO_URL);  // pools connections internally
const events = mongo.db('shop').collection('events');

await events.insertOne({ type: 'checkout', userId: 42, at: new Date() });
const recent = await events.find({ userId: 42 }).sort({ at: -1 }).limit(20).toArray();
// NoSQL injection: if req.body.userId is {"$ne": null} it matches EVERY user. Validate types first!`,
          lang: 'mjs',
        },
      ],
      gotchas: [
        'Creating a new <code>Pool</code> (or <code>Client</code>) per request leaks connections and is slow. Create it once at startup and share it.',
        '<code>pool.query(\'BEGIN\')</code> … <code>pool.query(\'COMMIT\')</code> is not a transaction — each call may use a different connection. Use <code>pool.connect()</code> and one client.',
        'A missing <code>client.release()</code> on an error path leaks a connection; after <code>max</code> leaks, every request waits forever (or until <code>connectionTimeoutMillis</code>). Release in <code>finally</code>.',
        'Without <code>pool.on(\'error\')</code>, an idle client error (DB restart, failover) is an unhandled <code>error</code> event that crashes the process.',
        '<code>COUNT(*)</code> and <code>bigint</code> come back as strings from <code>pg</code>: <code>"5" + 1 === "51"</code>.',
        'Scaling from 3 to 30 instances multiplies DB connections by 10. Check <code>instances × max</code> against <code>max_connections</code> before you scale.',
        'Interpolating values into SQL with template literals (<code>`… WHERE id = ${id}`</code>) is SQL injection, even if “the id is always a number” today.',
      ],
      tryit: [
        { task: 'Write <code>withTransaction(fn)</code> that checks out a client, runs <code>fn(client)</code> inside BEGIN/COMMIT, rolls back on error and always releases.', sol: `export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});  // connection may be broken
    throw err;
  } finally {
    client.release();
  }
}

// usage
await withTransaction(async (tx) => {
  await tx.query('UPDATE stock SET qty = qty - $1 WHERE sku = $2', [2, 'MUG-RED']);
  await tx.query('INSERT INTO order_items (order_id, sku, qty) VALUES ($1, $2, $3)', [81, 'MUG-RED', 2]);
});`, lang: 'mjs' },
        { task: 'Rewrite this unsafe search with parameters: <code>pool.query(`SELECT * FROM products WHERE name ILIKE \'%${q}%\'`)</code>.', hint: 'Put the <code>%</code> wildcards in the value, not the SQL.', sol: `const { rows } = await pool.query(
  'SELECT id, name, price_cents FROM products WHERE name ILIKE $1 LIMIT 50',
  [\`%\${q}%\`],
);
// (also escape % and _ in q if users shouldn't be able to use wildcards)`, lang: 'mjs' },
        { task: 'Your app runs 12 pods with <code>max: 20</code> and Postgres has <code>max_connections = 100</code>. What happens, and what are two fixes?', sol: `12 × 20 = 240 possible connections > 100.
Under load, new connections fail with "sorry, too many clients already".

Fixes:
1. Lower the pool: e.g. max: 6 per pod -> 72, leaving room for admin/migrations.
2. Put PgBouncer (transaction pooling) or a managed DB proxy in front,
   so many app connections share a small number of server connections.
(Also consider fewer, bigger pods, or raising max_connections with care.)`, lang: 'text' },
        { task: 'Turn the N+1 loop into a single SQL query with a JOIN.', sol: `const { rows } = await pool.query(\`
  SELECT p.id, p.title, a.name AS author_name
  FROM posts p
  JOIN authors a ON a.id = p.author_id
  ORDER BY p.id
  LIMIT 5\`);`, lang: 'mjs' },
      ],
      quiz: [
        { q: 'Why does an app use a connection pool instead of connecting per query?', opts: ['Pools encrypt queries', 'Opening connections is slow and limited; a pool reuses a few open ones', 'Postgres requires pools', 'Pools cache query results'], a: 1, why: 'A new connection needs TCP/TLS setup, authentication and a server process. Reusing connections removes that cost and caps how many you open.' },
        { q: 'What is wrong with <code>await pool.query(\'BEGIN\'); await pool.query(\'UPDATE …\'); await pool.query(\'COMMIT\')</code>?', opts: ['Nothing', 'Each call can run on a different connection, so it isn’t one transaction', 'BEGIN must be lowercase', 'pool.query can’t run UPDATE'], a: 1, why: 'Transactions are per connection. Use <code>const client = await pool.connect()</code> and run every statement on that client.' },
        { q: 'Which query is safe from SQL injection?', opts: ['<code>`SELECT * FROM users WHERE email = \'${email}\'`</code>', '<code>\'SELECT * FROM users WHERE email = \' + email</code>', '<code>pool.query(\'SELECT * FROM users WHERE email = $1\', [email])</code>', '<code>`SELECT * FROM users WHERE email = ${JSON.stringify(email)}`</code>'], a: 2, why: 'Only the parameterized form sends the value separately from the SQL text. Escaping tricks like JSON.stringify are not SQL escaping.' },
        { q: '20 instances each have a pool with <code>max: 10</code>. Postgres allows 100 connections. What happens under load?', opts: ['Each instance gets 5 connections automatically', 'Connection attempts beyond the limit fail', 'Postgres queues them forever', 'Nothing; pools share connections across instances'], a: 1, why: 'Pools don’t coordinate across processes. 200 &gt; 100, so Postgres refuses connections once the limit is hit. Shrink pools or use PgBouncer.' },
        { q: 'A page lists 100 orders and then loads each order’s customer in a loop. How many queries is that, and what is it called?', opts: ['2, a JOIN', '100, batching', '101, the N+1 problem', '1, eager loading'], a: 2, why: 'One query for the list plus one per row: N+1. Fix it with a JOIN or one <code>WHERE id = ANY($1)</code> query.' },
        { q: 'What does node-postgres return for <code>SELECT count(*) FROM orders</code>?', opts: ['A number', 'A BigInt', 'A string like <code>"42"</code>', 'An array'], a: 2, why: '<code>count(*)</code> is <code>bigint</code> (int8), which pg returns as a string to avoid precision loss. Cast with <code>::int</code> if it fits.' },
      ],
      keywords: ['connection pool', 'pg', 'parameterized query', 'SQL injection', 'transaction', 'client.release', 'max_connections', 'PgBouncer', 'ORM', 'query builder', 'migration', 'N+1'],
      docs: [
        ['node-postgres (GitHub)', 'https://github.com/brianc/node-postgres'],
        ['OWASP SQL Injection Prevention Cheat Sheet', 'https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html'],
        ['ioredis (GitHub)', 'https://github.com/redis/ioredis'],
        ['node-redis (GitHub)', 'https://github.com/redis/node-redis'],
        ['MongoDB Node.js driver (GitHub)', 'https://github.com/mongodb/node-mongodb-native'],
      ],
      related: ['rest-api', 'auth', 'async-errors', 'graceful-shutdown', 'scaling'],
    },

    {
      id: 'websockets',
      stage: 'web',
      level: 2,
      e: '📡',
      title: 'Real-time: SSE, WebSockets and Socket.IO',
      one: 'To push updates to clients, pick the simplest tool that fits: polling, Server-Sent Events for one-way streams, or WebSockets for two-way messages — and plan for heartbeats and multiple instances from day one.',
      why: 'Live order tracking, chat, notifications, dashboards and collaborative editing all need the server to talk first. Node is great at holding thousands of idle connections, but real-time features break in specific ways: dead connections that pile up silently, messages that only reach users on the same server, proxies that cut idle sockets after 60 s, and reconnect storms after every deploy. Choosing SSE vs WebSockets well also saves a lot of complexity.',
      analogy: { e: '📻', t: 'Polling is phoning the restaurant every minute to ask “is my food ready?”. Long polling is phoning and staying on hold until they have news. SSE is a radio station: the server broadcasts, you listen. WebSockets are a phone call that stays open, where both sides can talk whenever they like.' },
      sections: [
        {
          h: 'Four ways to push updates',
          p: '<table class="cmp-table"><tr><th></th><th>Short polling</th><th>Long polling</th><th>Server-Sent Events</th><th>WebSockets</th></tr><tr><td>Direction</td><td>Client asks</td><td>Client asks, server answers when there’s news</td><td>Server → client</td><td>Both ways</td></tr><tr><td>Transport</td><td>Normal HTTP</td><td>Normal HTTP, held open</td><td>One long HTTP response (<code>text/event-stream</code>)</td><td>HTTP upgrade to the WS protocol</td></tr><tr><td>Latency</td><td>Up to the poll interval</td><td>Low</td><td>Low</td><td>Lowest</td></tr><tr><td>Reconnect</td><td>N/A</td><td>Manual</td><td><b>Built in</b> (with <code>Last-Event-ID</code>)</td><td>Manual (or Socket.IO)</td></tr><tr><td>Data</td><td>Anything</td><td>Anything</td><td>UTF-8 text</td><td>Text and binary</td></tr><tr><td>Proxies/CDNs</td><td>Trivial</td><td>Easy</td><td>Easy (disable buffering)</td><td>Need upgrade support + long idle timeouts</td></tr><tr><td>Use for</td><td>Rare updates, simplest option</td><td>Legacy fallback</td><td>Notifications, live feeds, progress, LLM token streams</td><td>Chat, games, collaborative editing, high-rate two-way traffic</td></tr></table><p>If the client only needs to <b>receive</b>, start with SSE: it is plain HTTP, works with your existing auth cookies, and reconnects by itself. Client → server messages can still be normal POST requests.</p>',
        },
        {
          h: 'Server-Sent Events with plain node:http',
          p: '<p>SSE is just a response that never ends. Set <code>Content-Type: text/event-stream</code>, then write events as text blocks separated by a <b>blank line</b>. Each block has <code>data:</code> lines and optional <code>event:</code> (a name), <code>id:</code> (the browser sends it back as <code>Last-Event-ID</code> when it reconnects) and <code>retry:</code> (reconnect delay in ms). Clean up when the connection closes.</p><p>Here the client is Node’s own <code>fetch</code>, reading the stream chunk by chunk:</p>',
          code: `// sse.mjs — Server-Sent Events with plain node:http, plus a fetch() client
import http from 'node:http';

const server = http.createServer((req, res) => {
  if (req.url !== '/events') { res.writeHead(404).end(); return; }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  });
  res.write('retry: 3000\\n\\n');               // client reconnect delay (ms)

  let id = Number(req.headers['last-event-id'] ?? 0);
  const timer = setInterval(() => {
    id++;
    const payload = JSON.stringify({ orderId: 42, status: id < 3 ? 'cooking' : 'ready' });
    res.write(\`id: \${id}\\nevent: order\\ndata: \${payload}\\n\\n\`);
    if (id === 3) { clearInterval(timer); res.end(); } // demo: stop after 3
  }, 100);

  res.on('close', () => clearInterval(timer)); // client went away
});

server.listen(0, async () => {
  const { port } = server.address();
  const res = await fetch(\`http://localhost:\${port}/events\`);
  console.log(res.status, res.headers.get('content-type'));
  const decoder = new TextDecoder();
  for await (const chunk of res.body) {
    process.stdout.write(decoder.decode(chunk, { stream: true }));
  }
  server.close();
});`,
          lang: 'mjs',
          out: `200 text/event-stream
retry: 3000

id: 1
event: order
data: {"orderId":42,"status":"cooking"}

id: 2
event: order
data: {"orderId":42,"status":"cooking"}

id: 3
event: order
data: {"orderId":42,"status":"ready"}`,
          tip: 'In the browser, <code>new EventSource(\'/events\')</code> parses this format and reconnects automatically. Node doesn’t have <code>EventSource</code> as a global by default (there is an experimental flag), so in Node you read the stream with <code>fetch</code> as above or use a small library. Behind nginx, disable response buffering for this route (e.g. send an <code>X-Accel-Buffering: no</code> header), or events arrive in bursts.',
        },
        {
          h: 'A WebSocket server with the ws package',
          p: '<p>Node has no built-in WebSocket <b>server</b>; <code>ws</code> is the standard, fast, minimal library (Socket.IO and many others build on it). A WebSocket starts as an HTTP request with <code>Upgrade: websocket</code>; if the server agrees, the same TCP connection switches protocol and both sides can send <b>messages</b> (text or binary frames) at any time.</p><p>Authenticate during the <b>upgrade</b> (cookie or token), before accepting the socket — browsers can’t set custom headers on a WebSocket, so a session cookie or a short-lived token in the URL are the usual options. Limit message size, and validate every message like any other input.</p>',
          code: `// npm install ws      chat.mjs — a broadcast chat on the same port as your HTTP API
import http from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';

const server = http.createServer((req, res) => res.end('HTTP still works here'));
const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });

// authenticate during the HTTP upgrade, BEFORE accepting the WebSocket
server.on('upgrade', async (req, socket, head) => {
  socket.on('error', (err) => console.error('upgrade socket error', err.message));
  if (new URL(req.url, 'http://x').pathname !== '/ws') return socket.destroy();
  const user = await authenticate(req).catch(() => null);   // e.g. session cookie
  if (!user) {
    socket.write('HTTP/1.1 401 Unauthorized\\r\\n\\r\\n');
    return socket.destroy();
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    ws.user = user.name;
    wss.emit('connection', ws, req);
  });
});

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'welcome', online: wss.clients.size }));

  ws.on('message', (data, isBinary) => {
    if (isBinary) return;                               // this app only speaks JSON text
    let msg;
    try { msg = JSON.parse(data.toString()); } catch { return ws.close(1003, 'JSON only'); }
    const out = JSON.stringify({ type: 'chat', from: ws.user, text: String(msg.text).slice(0, 500) });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(out);
    }
  });

  ws.on('close', (code, reason) => console.log('closed', code, reason.toString()));
  ws.on('error', (err) => console.error('ws error', err.message));
});

server.listen(3000);`,
          lang: 'mjs',
        },
        {
          h: 'Heartbeats: detecting dead connections',
          p: '<p>When a phone goes into a tunnel or a laptop sleeps, TCP often doesn’t notice for a <b>long</b> time. The server keeps the socket, its memory and its room memberships, and keeps sending into the void. Proxies and load balancers also close connections that look idle (often after 60 s).</p><p>The WebSocket protocol has <b>ping</b> and <b>pong</b> control frames for this. Send a ping on an interval; a live peer answers with a pong automatically (browsers do this for you). No pong by the next round → <code>terminate()</code>.</p>',
          code: `// detect dead peers: ping every 30 s, drop anyone who didn't pong since the last round
wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });        // browsers answer pings automatically
});

const interval = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }    // no pong in 30 s: cut it, free memory
    ws.isAlive = false;
    ws.ping();
  }
}, 30_000);

wss.on('close', () => clearInterval(interval));`,
          lang: 'mjs',
          tip: 'Browsers can’t send pings from JavaScript. If the <b>client</b> needs to detect a dead server quickly, add an application-level heartbeat message (e.g. <code>{"type":"ping"}</code> every 25 s) and reconnect when replies stop.',
        },
        {
          h: 'The built-in WebSocket client (Node 22+)',
          p: '<p>Since Node 22, <code>WebSocket</code> is a global with the same API as in browsers (implemented by undici). Use it to connect to exchanges, streaming APIs or your own services without a dependency. It is a <b>client only</b> — you still need <code>ws</code> (or similar) to accept connections.</p>',
          code: `// Node 22+: WebSocket is a global (same API as the browser) — no package needed for a CLIENT
const ws = new WebSocket('wss://stream.example.com/prices');

ws.addEventListener('open', () => {
  ws.send(JSON.stringify({ type: 'subscribe', symbols: ['BTC-USD', 'ETH-USD'] }));
});
ws.addEventListener('message', (event) => {
  const tick = JSON.parse(event.data);                 // text frames arrive as strings
  console.log(tick.symbol, tick.price);
});
ws.addEventListener('close', (event) => {
  console.log('closed', event.code, event.reason);     // reconnect with backoff here
});
ws.addEventListener('error', () => console.error('socket error'));`,
          lang: 'mjs',
          tip: 'Reconnect with <b>exponential backoff and jitter</b> (1 s, 2 s, 4 s… plus randomness, capped). If 10,000 clients all reconnect at exactly 1 s after a deploy, they knock the new server over.',
        },
        {
          h: 'Socket.IO: rooms, acknowledgements and reconnection',
          p: '<p><b>Socket.IO</b> is a higher-level library with its own protocol on top of WebSockets (with HTTP long-polling as a fallback). It adds:</p><ul><li><b>Automatic reconnection</b> with backoff, and buffering of events while disconnected.</li><li><b>Rooms</b>: <code>socket.join(\'order:81\')</code>, then <code>io.to(\'order:81\').emit(…)</code>.</li><li><b>Acknowledgements</b>: request/response over the socket (<code>emitWithAck</code>).</li><li><b>Namespaces</b>, middleware for auth, and adapters for multiple servers.</li></ul><p>The trade-off: a Socket.IO server only talks to Socket.IO clients (a plain <code>WebSocket</code> can’t connect), and you depend on its protocol. Choose it when you want those features; choose <code>ws</code> or SSE when you want standards and fewer moving parts.</p>',
          code: `// npm install socket.io            server
import http from 'node:http';
import { Server } from 'socket.io';

const httpServer = http.createServer();
const io = new Server(httpServer, { cors: { origin: 'https://app.example.com' } });

io.use(async (socket, next) => {                       // auth once, at connect time
  try { socket.data.user = await verifyToken(socket.handshake.auth.token); next(); }
  catch { next(new Error('unauthorized')); }
});

io.on('connection', (socket) => {
  socket.on('track-order', async (orderId, ack) => {   // ack = client callback (acknowledgement)
    if (!(await canSeeOrder(socket.data.user, orderId))) return ack({ ok: false });
    socket.join(\`order:\${orderId}\`);                   // a room is just a named group of sockets
    ack({ ok: true });
  });
});

// anywhere in your app (e.g. after the kitchen updates an order):
export const notifyOrder = (orderId, status) => io.to(\`order:\${orderId}\`).emit('order-status', { orderId, status });

httpServer.listen(3000);

// npm install socket.io-client     browser / Node client — reconnects automatically with backoff
// const socket = io('https://api.example.com', { auth: { token } });
// const res = await socket.emitWithAck('track-order', 'ord_81');
// socket.on('order-status', (e) => render(e));`,
          lang: 'mjs',
        },
        {
          h: 'Scaling real-time across instances',
          p: '<p>A connection lives on <b>one</b> process. With 4 instances behind a load balancer, a message published on instance A only reaches clients connected to A. The usual fix is a <b>pub/sub backbone</b>: every instance publishes events to Redis (or NATS, Kafka, Postgres <code>LISTEN/NOTIFY</code>) and every instance relays them to its local clients. Socket.IO packages this as an <b>adapter</b>.</p><ul><li><b>Sticky sessions</b>: Socket.IO’s long-polling fallback sends several HTTP requests that must hit the same instance, so enable sticky sessions on the LB (or force <code>transports: [\'websocket\']</code>). Plain WebSockets and SSE are single long connections and don’t need stickiness.</li><li><b>Load balancer</b>: allow upgrades, raise idle timeouts above your heartbeat interval.</li><li><b>Deploys</b>: draining an instance disconnects all its clients; jittered reconnects spread the load.</li><li><b>Limits</b>: each connection is a file descriptor plus memory for buffers; raise <code>ulimit -n</code> and measure memory per connection.</li></ul>',
          code: `// npm install @socket.io/redis-adapter redis
import { createClient } from 'redis';
import { createAdapter } from '@socket.io/redis-adapter';

const pubClient = createClient({ url: process.env.REDIS_URL });
const subClient = pubClient.duplicate();
await Promise.all([pubClient.connect(), subClient.connect()]);

io.adapter(createAdapter(pubClient, subClient));
// now io.to('order:81').emit(...) on instance A also reaches sockets connected to B and C

// plain \`ws\`: do it yourself — publish on Redis, every instance relays to its local clients
//   await pub.publish('chat', payload);
//   await sub.subscribe('chat', (payload) => { for (const c of wss.clients) c.send(payload); });`,
          lang: 'mjs',
        },
      ],
      gotchas: [
        'SSE events must end with a <b>blank line</b> (<code>\\n\\n</code>). Forget it and the browser buffers forever, waiting for the event to finish.',
        'Over HTTP/1.1 browsers allow only about 6 connections per origin, and each open <code>EventSource</code> uses one. Several tabs with SSE can starve normal requests; HTTP/2 removes this limit.',
        'Not cleaning up on <code>close</code> (intervals, room memberships, subscriptions) leaks memory with every disconnect.',
        'A WebSocket server without heartbeats keeps “zombie” connections from clients that vanished without a close frame.',
        'Broadcasting from one instance only reaches that instance’s clients. You need Redis pub/sub (or similar) as soon as you run two processes — including <code>node:cluster</code>.',
        'Socket.IO clients and servers speak their own protocol: a browser <code>new WebSocket(url)</code> can’t talk to a Socket.IO server, and a Socket.IO client can’t talk to a plain <code>ws</code> server.',
        'Browsers can’t add an <code>Authorization</code> header to a WebSocket. Use cookies (and check <code>Origin</code> to stop cross-site WebSocket hijacking) or a short-lived token.',
      ],
      tryit: [
        { task: 'Extend the SSE server so a reconnecting client resumes after the last event it saw, using the <code>Last-Event-ID</code> header.', hint: 'Keep recent events in an array with increasing ids and send the ones with a higher id first.', sol: `const history = [];   // [{ id, data }]  (keep the last ~100)
function publish(data) {
  const ev = { id: (history.at(-1)?.id ?? 0) + 1, data };
  history.push(ev); if (history.length > 100) history.shift();
  for (const res of clients) res.write(\`id: \${ev.id}\\ndata: \${JSON.stringify(data)}\\n\\n\`);
}

// in the /events handler, after writeHead:
const lastId = Number(req.headers['last-event-id'] ?? 0);
for (const ev of history) {
  if (ev.id > lastId) res.write(\`id: \${ev.id}\\ndata: \${JSON.stringify(ev.data)}\\n\\n\`);
}
clients.add(res);
res.on('close', () => clients.delete(res));`, lang: 'mjs' },
        { task: 'Send an SSE comment line every 15 s so proxies don’t close the idle stream.', hint: 'Lines starting with <code>:</code> are comments; clients ignore them.', sol: `const keepAlive = setInterval(() => res.write(': ping\\n\\n'), 15_000);
res.on('close', () => clearInterval(keepAlive));`, lang: 'mjs' },
        { task: 'Write a reconnecting client around Node’s global <code>WebSocket</code> with exponential backoff (max 30 s) and jitter.', sol: `function connect(url, onMessage, attempt = 0) {
  const ws = new WebSocket(url);
  ws.addEventListener('open', () => { attempt = 0; });
  ws.addEventListener('message', (e) => onMessage(JSON.parse(e.data)));
  ws.addEventListener('close', () => {
    const delay = Math.min(30_000, 1000 * 2 ** attempt) * (0.5 + Math.random() / 2);
    setTimeout(() => connect(url, onMessage, attempt + 1), delay);
  });
}
connect('wss://stream.example.com/prices', (tick) => console.log(tick));`, lang: 'mjs' },
        { task: 'With Socket.IO, emit an order update only to the customer who owns the order and to the “support” room.', sol: `io.on('connection', (socket) => {
  socket.join(\`user:\${socket.data.user.id}\`);
  if (socket.data.user.role === 'support') socket.join('support');
});

function orderUpdated(order) {
  io.to(\`user:\${order.userId}\`).to('support').emit('order-status', {
    orderId: order.id, status: order.status,
  });
}`, lang: 'mjs' },
      ],
      quiz: [
        { q: 'A dashboard only needs to <b>receive</b> live updates from the server. What is the simplest good choice?', opts: ['WebSockets with Socket.IO', 'Server-Sent Events', 'Short polling every 100 ms', 'A raw TCP socket'], a: 1, why: 'SSE is one-way server → client over plain HTTP, with automatic reconnection built into browsers.' },
        { q: 'What ends one SSE event?', opts: ['A <code>;</code>', 'A blank line', 'The <code>end:</code> field', 'Closing the connection'], a: 1, why: 'Each event is a block of <code>field: value</code> lines terminated by an empty line.' },
        { q: 'Why does a WebSocket server send pings?', opts: ['To keep the CPU busy', 'To detect peers that disappeared without closing, and keep idle connections alive through proxies', 'To encrypt traffic', 'Because the protocol requires one per message'], a: 1, why: 'A pong proves the peer is still there; no pong means the connection is dead and should be terminated.' },
        { q: 'What does Node 22+ provide built in?', opts: ['A WebSocket server', 'A global WebSocket client', 'Socket.IO', 'Both client and server'], a: 1, why: 'Node 22 exposes a browser-compatible <code>WebSocket</code> client as a global. Servers still need a library such as <code>ws</code>.' },
        { q: 'You run 3 instances of a chat server. Users on different instances don’t see each other’s messages. Fix?', opts: ['Increase the pool size', 'Use sticky sessions only', 'Relay messages between instances via a pub/sub system such as Redis', 'Switch to SSE'], a: 2, why: 'Each instance only knows its own connections. A shared pub/sub channel lets every instance forward messages to its local clients.' },
        { q: 'Why does Socket.IO often need sticky sessions with multiple servers?', opts: ['WebSockets require them', 'Its HTTP long-polling transport makes several requests that must reach the same server', 'Redis needs them', 'To encrypt rooms'], a: 1, why: 'The polling transport’s requests belong to one session held in one process. A single WebSocket connection doesn’t have this problem.' },
      ],
      keywords: ['long polling', 'Server-Sent Events', 'text/event-stream', 'Last-Event-ID', 'WebSocket', 'ws', 'upgrade', 'ping/pong', 'Socket.IO', 'rooms', 'Redis adapter', 'sticky sessions'],
      docs: [
        ['MDN: Using server-sent events', 'https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events'],
        ['MDN: WebSocket API', 'https://developer.mozilla.org/en-US/docs/Web/API/WebSocket'],
        ['Node.js globals: WebSocket', 'https://nodejs.org/api/globals.html#websocket'],
        ['ws (GitHub)', 'https://github.com/websockets/ws'],
        ['Socket.IO (GitHub)', 'https://github.com/socketio/socket.io'],
      ],
      related: ['http-server', 'streams', 'scaling', 'cluster', 'events'],
    },

    {
      id: 'http-clients',
      stage: 'web',
      level: 2,
      e: '📞',
      title: 'Calling other services: fetch, timeouts, retries',
      one: 'Node ships <code>fetch</code> (powered by undici). Using it safely means checking <code>res.ok</code>, always setting a timeout, consuming every body, reusing connections, and retrying only what is safe — with backoff, <code>Retry-After</code> and a circuit breaker.',
      why: 'Most production incidents in service-based systems start with a slow or failing <b>dependency</b>. A call with no timeout ties up your request forever; a retry loop without backoff turns a partner’s hiccup into a self-inflicted DDoS; a retried POST charges a card twice; an unread response body quietly leaks connections. Robust HTTP clients are what keep one bad dependency from taking your whole service down.',
      analogy: { e: '☎️', t: 'Calling another service is like phoning a supplier. Decide in advance how long you’ll stay on hold (timeout). If the line is busy, call back later, a little later each time, and not all at the same minute as everyone else (backoff with jitter). If they said “call back in 10 minutes”, do that (Retry-After). If they’ve been unreachable all morning, stop calling for a while and tell your customers there’s a delay (circuit breaker).' },
      sections: [
        {
          h: 'fetch is built in — but it doesn’t throw on 404 or 500',
          p: '<p><code>fetch</code> has been available as a global since Node 18 and is stable in all supported versions. It is the same API as in browsers, implemented by <b>undici</b>, Node’s HTTP client.</p><p>The key surprise: <code>fetch</code> only <b>rejects</b> on network failures (DNS error, connection refused, timeout/abort). A <b>404 or 500 resolves normally</b>. Always check <code>res.ok</code> (status 200–299) or <code>res.status</code>, and wrap the pattern once in a helper.</p>',
          code: `// ok.mjs — fetch only rejects on network failure, NOT on 4xx/5xx
import http from 'node:http';

const api = http.createServer((req, res) => {
  if (req.url === '/users/1') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end('{"id":1,"name":"Asha"}');
  }
  res.writeHead(404, { 'Content-Type': 'application/problem+json' });
  res.end('{"title":"User not found","status":404}');
}).listen(0);
const base = \`http://localhost:\${api.address().port}\`;

class HttpError extends Error {
  constructor(res, body) {
    super(\`HTTP \${res.status} from \${new URL(res.url).pathname}\`);
    this.status = res.status;
    this.body = body;
  }
}

async function getJson(path) {
  const res = await fetch(base + path, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(5000),
  });
  const body = await res.json().catch(() => null);  // error bodies may not be JSON
  if (!res.ok) throw new HttpError(res, body);
  return body;
}

console.log(await getJson('/users/1'));
try {
  await getJson('/users/999');
} catch (err) {
  console.log(err.message, err.body);
}
api.close();`,
          lang: 'mjs',
          out: `{ id: 1, name: 'Asha' }
HTTP 404 from /users/999 { title: 'User not found', status: 404 }`,
        },
        {
          h: 'Always set a timeout',
          p: '<p>Undici has generous default timeouts (minutes). Your users won’t wait that long, and every hanging call holds memory and a connection. Use <code>AbortSignal.timeout(ms)</code>: the request is aborted after that time and <code>fetch</code> rejects with a <code>TimeoutError</code> (a manual <code>controller.abort()</code> gives an <code>AbortError</code> instead).</p><p>The signal covers reading the body too, so a slow <code>res.json()</code> is also cut off.</p>',
          code: `// timeout.mjs — never call another service without a deadline
import http from 'node:http';

// a deliberately slow upstream: answers after 2 seconds
const slow = http.createServer((req, res) => {
  setTimeout(() => res.end('{"ok":true}'), 2000);
}).listen(0);
const url = \`http://localhost:\${slow.address().port}/report\`;

try {
  const res = await fetch(url, { signal: AbortSignal.timeout(500) });
  console.log(await res.json());
} catch (err) {
  console.log(err.name, '-', err.message);
} finally {
  slow.closeAllConnections();
  slow.close();
}`,
          lang: 'mjs',
          out: `TimeoutError - The operation was aborted due to timeout`,
        },
        {
          h: 'Combining deadlines and cancellation',
          p: '<p><code>AbortSignal.any([...])</code> aborts when <b>any</b> of the signals does. Use it to combine your own per-call timeout with a signal from the caller — for example, the incoming request was cancelled because the user closed the tab, so there is no point finishing the upstream calls.</p><p>Budget your timeouts: if your endpoint must answer in 3 s and calls two services in sequence, each call can’t have a 5 s timeout.</p>',
          code: `// combine "the caller gave up" with "our own deadline"
export async function getInventory(sku, { signal } = {}) {
  const res = await fetch(\`https://inventory.internal/skus/\${encodeURIComponent(sku)}\`, {
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(2000)]) : AbortSignal.timeout(2000),
  });
  if (!res.ok) throw new Error(\`inventory: HTTP \${res.status}\`);
  return res.json();
}

// in an Express/Fastify handler: stop upstream work when the client disconnects
//   const ac = new AbortController();
//   res.on('close', () => { if (!res.writableFinished) ac.abort(); });
//   const stock = await getInventory(req.params.sku, { signal: ac.signal });`,
          lang: 'mjs',
        },
        {
          h: 'Streaming responses',
          p: '<p><code>res.body</code> is a web <code>ReadableStream</code>. For large downloads, don’t <code>await res.text()</code> (it buffers everything in memory): convert it with <code>Readable.fromWeb()</code> and <code>pipeline()</code> it to a file or another stream. You can also <code>for await</code> over <code>res.body</code> directly, as in the SSE example of the real-time lesson.</p><p>If you decide you don’t need a body, release it with <code>await res.body?.cancel()</code>. An unconsumed body keeps its connection busy until garbage collection gets around to it.</p>',
          code: `// download a big file without holding it in memory
import { createWriteStream } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import readline from 'node:readline';

const res = await fetch('https://files.example.com/exports/orders-2026-10.csv', {
  signal: AbortSignal.timeout(60_000),
});
if (!res.ok) throw new Error(\`Download failed: HTTP \${res.status}\`);
await pipeline(Readable.fromWeb(res.body), createWriteStream('./orders.csv'));  // backpressure-aware

// process a stream of newline-delimited JSON (NDJSON) as it arrives
const feed = await fetch('https://api.example.com/events.ndjson');
for await (const line of readline.createInterface({ input: Readable.fromWeb(feed.body) })) {
  if (line) handleEvent(JSON.parse(line));
}`,
          lang: 'mjs',
        },
        {
          h: 'Keep-alive, dispatchers and connection pooling',
          p: '<p>Each new HTTPS connection costs a TCP handshake plus a TLS handshake — often more than the request itself. Global <code>fetch</code> already reuses connections (keep-alive) through a shared pool per origin. For heavy traffic to one host you can tune that pool with an undici <b>Agent</b> (a “dispatcher”): connection limits, keep-alive time, connect/headers/body timeouts.</p><p>The <code>dispatcher</code> option on <code>fetch</code> is a Node-specific extension. Pair the npm <code>undici</code> package’s <code>Agent</code> with the same package’s <code>fetch</code> when you can, to avoid version mismatches with the copy bundled in Node.</p>',
          code: `// npm install undici   — the same engine as global fetch, with full control
import { Agent, setGlobalDispatcher, fetch as undiciFetch } from 'undici';

const agent = new Agent({
  connections: 50,              // max sockets PER ORIGIN (default: unlimited)
  keepAliveTimeout: 10_000,     // keep idle sockets 10 s for reuse
  connect: { timeout: 5_000 },  // TCP + TLS handshake deadline
  headersTimeout: 10_000,       // time to first response headers
  bodyTimeout: 30_000,          // max gap between body chunks
});

setGlobalDispatcher(agent);     // affects the global fetch() too
// or per call (use undici's own fetch to avoid version mismatches with the bundled copy):
const res = await undiciFetch('https://api.partner.com/v1/quotes', { dispatcher: agent });

// classic http.request: Node 19+ keeps sockets alive in http.globalAgent by default; tune with
//   new http.Agent({ keepAlive: true, maxSockets: 50 })`,
          lang: 'mjs',
          tip: 'Check <code>process.versions.undici</code> to see which undici version your Node bundles.',
        },
        {
          h: 'Retries with backoff, jitter and Retry-After',
          p: '<p>Retry only what is <b>transient</b> and <b>safe</b>:</p><ul><li><b>Transient:</b> network errors, timeouts, 408, 429, 502, 503, 504 (and sometimes 500). Never retry 400/401/403/404/422 — they will fail again.</li><li><b>Safe:</b> idempotent methods (GET, PUT, DELETE) or a POST that carries an <b>Idempotency-Key</b> (see the REST API lesson). Retrying a plain POST can duplicate orders.</li><li><b>Backoff:</b> wait longer each attempt (exponential), with random <b>jitter</b> so thousands of clients don’t retry in lockstep. Cap attempts (2–3) and total time.</li><li><b>429 / 503 with <code>Retry-After</code></b>: the server told you when to come back — seconds (<code>120</code>) or an HTTP date. Honour it.</li></ul>',
          code: `// retry.mjs — retries with exponential backoff, jitter and Retry-After
import http from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';

// fake upstream: 503, then 429 (Retry-After: 1), then 200
let calls = 0;
const upstream = http.createServer((req, res) => {
  calls++;
  if (calls === 1) return res.writeHead(503).end();
  if (calls === 2) return res.writeHead(429, { 'Retry-After': '1' }).end();
  res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"rate":3.67}');
}).listen(0);

const RETRYABLE = new Set([408, 429, 500, 502, 503, 504]);

function retryAfterMs(res) {
  const h = res.headers.get('retry-after');
  if (!h) return null;
  const secs = Number(h);
  if (Number.isFinite(secs)) return secs * 1000;          // "120"
  const date = Date.parse(h);                              // "Wed, 21 Oct 2026 07:28:00 GMT"
  return Number.isNaN(date) ? null : Math.max(0, date - Date.now());
}

async function fetchWithRetry(url, { retries = 3, baseMs = 200, ...init } = {}) {
  for (let attempt = 0; ; attempt++) {
    let res, err;
    try {
      res = await fetch(url, { ...init, signal: AbortSignal.timeout(2000) });
      if (res.ok || !RETRYABLE.has(res.status)) return res;   // success or a 4xx we must not retry
    } catch (e) {
      err = e;                                               // network error or timeout
    }
    if (attempt >= retries) {
      if (err) throw err;
      return res;
    }
    // full jitter: random between 0 and base * 2^attempt, but honour Retry-After
    const hinted = res ? retryAfterMs(res) : null;
    const wait = hinted ?? Math.random() * baseMs * 2 ** attempt;
    console.log(\`attempt \${attempt + 1}: \${res ? res.status : err.name} ->\`,
      hinted != null ? \`Retry-After says \${hinted}ms\` : 'jittered backoff');
    await res?.body?.cancel();                               // free the connection
    await sleep(wait);
  }
}

const { port } = upstream.address();
const res = await fetchWithRetry(\`http://localhost:\${port}/fx/AED-USD\`);
console.log(res.status, await res.json(), \`after \${calls} calls\`);
upstream.close();`,
          lang: 'mjs',
          out: `attempt 1: 503 -> jittered backoff
attempt 2: 429 -> Retry-After says 1000ms
200 { rate: 3.67 } after 3 calls`,
          tip: 'Retries multiply load. If service A retries 3× and calls B, which retries 3× and calls C, one user request can hit C nine times. Retry at <b>one</b> layer, usually the one closest to the user.',
        },
        {
          h: 'Circuit breakers: stop hammering a dead dependency',
          p: '<p>When a dependency is down, retries and timeouts still cost you: every request waits for the timeout before failing. A <b>circuit breaker</b> counts failures and, past a threshold, <b>opens</b>: calls fail immediately (or use a fallback) without touching the network. After a cool-down it goes <b>half-open</b> and lets one trial call through; success closes it again, failure re-opens it.</p><p>This minimal version shows the state machine. In production use a library such as <code>opossum</code>, which adds timeouts, rolling failure-rate windows, fallbacks and metrics events.</p>',
          code: `// breaker.mjs — a minimal circuit breaker (use opossum or similar in production)
import { setTimeout as sleep } from 'node:timers/promises';

class CircuitBreaker {
  #state = 'CLOSED'; #failures = 0; #openedAt = 0;
  constructor(fn, { failureThreshold = 3, resetMs = 1000 } = {}) {
    Object.assign(this, { fn, failureThreshold, resetMs });
  }
  get state() { return this.#state; }
  async fire(...args) {
    if (this.#state === 'OPEN') {
      if (Date.now() - this.#openedAt < this.resetMs) throw new Error('circuit open: failing fast');
      this.#state = 'HALF_OPEN';                     // let ONE trial request through
    }
    try {
      const result = await this.fn(...args);
      this.#state = 'CLOSED'; this.#failures = 0;    // healthy again
      return result;
    } catch (err) {
      this.#failures++;
      if (this.#state === 'HALF_OPEN' || this.#failures >= this.failureThreshold) {
        this.#state = 'OPEN'; this.#openedAt = Date.now();
      }
      throw err;
    }
  }
}

// fake payments service: down for the first 3 calls, then recovers
let calls = 0;
async function chargeCard(orderId) {
  calls++;
  if (calls <= 3) throw new Error('ECONNREFUSED');
  return \`charged \${orderId}\`;
}

const breaker = new CircuitBreaker(chargeCard, { failureThreshold: 3, resetMs: 200 });
for (let i = 1; i <= 6; i++) {
  if (i === 5) await sleep(250);                     // wait past resetMs
  try {
    console.log(i, await breaker.fire(\`ord_\${i}\`), breaker.state);
  } catch (err) {
    console.log(i, err.message, breaker.state);
  }
}
console.log('real calls made:', calls);`,
          lang: 'mjs',
          out: `1 ECONNREFUSED CLOSED
2 ECONNREFUSED CLOSED
3 ECONNREFUSED OPEN
4 circuit open: failing fast OPEN
5 charged ord_5 CLOSED
6 charged ord_6 CLOSED
real calls made: 5`,
        },
        {
          h: 'fetch vs undici.request vs axios',
          p: '<table class="cmp-table"><tr><th></th><th>Global <code>fetch</code></th><th><code>undici.request</code></th><th><code>axios</code></th></tr><tr><td>Install</td><td>Nothing</td><td><code>npm i undici</code></td><td><code>npm i axios</code></td></tr><tr><td>API</td><td>Web standard; same code in browsers, Deno, Bun</td><td>Lower-level: <code>{ statusCode, headers, body }</code></td><td>Instance config, interceptors, JSON by default</td></tr><tr><td>Non-2xx</td><td>Resolves; check <code>res.ok</code></td><td>Resolves; check <code>statusCode</code></td><td><b>Throws</b> <code>AxiosError</code> (configurable)</td></tr><tr><td>Timeouts</td><td><code>AbortSignal.timeout()</code></td><td><code>headersTimeout</code>, <code>bodyTimeout</code></td><td><code>timeout</code> option</td></tr><tr><td>Speed</td><td>Good</td><td>Fastest (least overhead)</td><td>Fine for most apps</td></tr><tr><td>Choose when</td><td>The default for new code</td><td>Hot paths, proxies, high-volume internal calls</td><td>Existing codebases, or you want interceptors/progress events</td></tr></table>',
          code: `// npm install undici   — lowest overhead, very explicit
import { request } from 'undici';

const { statusCode, headers, body } = await request('https://api.partner.com/v1/rates', {
  method: 'GET',
  headers: { accept: 'application/json' },
  headersTimeout: 5_000,
  bodyTimeout: 5_000,
});
if (statusCode !== 200) {
  await body.dump();            // ALWAYS consume or dump the body, or the socket isn't reused
  throw new Error(\`rates: HTTP \${statusCode}\`);
}
const rates = await body.json();

// npm install axios   — familiar API: throws on non-2xx, JSON by default, interceptors
// import axios from 'axios';
// const api = axios.create({ baseURL: 'https://api.partner.com/v1', timeout: 5_000 });
// const { data } = await api.get('/rates');   // non-2xx -> AxiosError with err.response.status`,
          lang: 'mjs',
        },
      ],
      gotchas: [
        '<code>fetch</code> resolves on 404 and 500. Code that only has a <code>try/catch</code> treats an error page as success.',
        'No timeout means a hung upstream hangs your request — and eventually your whole server, as calls pile up. Every outgoing call needs a deadline.',
        'Not reading or cancelling a response body keeps the connection checked out. With undici’s <code>request</code>, always <code>await body.dump()</code> or read it.',
        'Retrying non-idempotent requests (plain POST) can duplicate side effects. Retry only idempotent calls, or send an idempotency key.',
        'Retries without jitter synchronise clients into waves that hit the recovering service at the same instant (the “thundering herd”).',
        'A <code>TimeoutError</code> means you stopped waiting, not that the server stopped working: the upstream may still complete the action. Another reason for idempotency keys.',
        'Logging full request/response objects can leak <code>Authorization</code> headers and tokens. Redact them.',
      ],
      tryit: [
        { task: 'Write <code>postJson(url, data)</code> that sends JSON with a 5 s timeout and throws an error containing the status and body text when <code>!res.ok</code>.', sol: `export async function postJson(url, data, { timeoutMs = 5000, headers = {} } = {}) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(\`POST \${url} -> HTTP \${res.status}: \${text.slice(0, 200)}\`);
  }
  return res.status === 204 ? null : res.json();
}`, lang: 'mjs' },
        { task: 'Change <code>fetchWithRetry</code> so it never retries non-idempotent methods unless an <code>Idempotency-Key</code> header is present.', sol: `const IDEMPOTENT = new Set(['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE']);

function canRetry(init = {}) {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  return IDEMPOTENT.has(method) || headers.has('idempotency-key');
}

// at the top of fetchWithRetry:
// if (!canRetry(init)) retries = 0;`, lang: 'mjs' },
        { task: 'Limit retries by <b>total time</b> as well as attempts: give up if the next wait would end after a 10 s deadline.', sol: `const deadline = Date.now() + 10_000;
// ...inside the loop, after computing \`wait\`:
if (Date.now() + wait > deadline) {
  if (err) throw err;
  return res;            // out of time budget: return the last response
}`, lang: 'mjs' },
        { task: 'Wrap a call to a payments API in an <code>opossum</code> circuit breaker with a 3 s timeout, a 50% error threshold and a fallback that queues the payment.', sol: `import CircuitBreaker from 'opossum';

const breaker = new CircuitBreaker(chargeCard, {
  timeout: 3000,                 // count calls slower than 3 s as failures
  errorThresholdPercentage: 50,  // open when half the recent calls fail
  resetTimeout: 30_000,          // try again (half-open) after 30 s
});
breaker.fallback((orderId) => paymentQueue.add({ orderId }));
breaker.on('open', () => logger.warn('payments circuit OPEN'));

const result = await breaker.fire(orderId);`, lang: 'mjs' },
      ],
      quiz: [
        { q: '<code>await fetch(url)</code> gets a 503 response. What happens?', opts: ['fetch rejects with an HttpError', 'fetch resolves; <code>res.ok</code> is false and <code>res.status</code> is 503', 'fetch retries automatically', 'The process crashes'], a: 1, why: 'fetch only rejects on network-level failures and aborts. HTTP error statuses resolve normally.' },
        { q: 'What does <code>AbortSignal.timeout(500)</code> make fetch reject with after 500 ms?', opts: ['An <code>AbortError</code>', 'A <code>TimeoutError</code>', 'A <code>RangeError</code>', 'It resolves with status 408'], a: 1, why: 'Timeout signals abort with a <code>TimeoutError</code> DOMException; a manual <code>abort()</code> uses <code>AbortError</code>.' },
        { q: 'Which response is a good candidate for an automatic retry?', opts: ['400 Bad Request', '404 Not Found', '503 Service Unavailable with <code>Retry-After: 2</code>', '422 Unprocessable Content'], a: 2, why: '503 is a temporary condition and the server even says when to retry. 4xx validation and not-found errors will fail again.' },
        { q: 'Why add random jitter to exponential backoff?', opts: ['To make retries faster', 'So many clients don’t retry at exactly the same moments and overload the recovering service', 'Because HTTP requires it', 'To avoid DNS caching'], a: 1, why: 'Without jitter, clients that failed together retry together, creating waves of load.' },
        { q: 'What does an <b>open</b> circuit breaker do?', opts: ['Sends every call to the dependency twice', 'Fails calls immediately (or uses a fallback) without calling the dependency', 'Opens more connections', 'Disables timeouts'], a: 1, why: 'Open means “the dependency is unhealthy, don’t even try” until the reset timeout lets a trial call through.' },
        { q: 'Why should you consume or cancel response bodies you don’t need?', opts: ['To avoid memory leaks in V8 only', 'An unread body keeps its connection busy, so it can’t be reused by the pool', 'Because fetch throws otherwise', 'To update the cache'], a: 1, why: 'The connection can only return to the keep-alive pool once the body has been fully read or discarded.' },
      ],
      keywords: ['fetch', 'undici', 'res.ok', 'AbortSignal.timeout', 'AbortSignal.any', 'TimeoutError', 'dispatcher', 'connection pooling', 'exponential backoff', 'jitter', 'Retry-After', 'circuit breaker'],
      docs: [
        ['Node.js globals: fetch', 'https://nodejs.org/api/globals.html#fetch'],
        ['undici (GitHub)', 'https://github.com/nodejs/undici'],
        ['MDN: AbortSignal.timeout()', 'https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static'],
        ['MDN: Retry-After header', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Retry-After'],
        ['opossum circuit breaker (GitHub)', 'https://github.com/nodeshift/opossum'],
      ],
      related: ['rest-api', 'cancellation', 'streams', 'concurrency-control', 'observability'],
    },

  ]);
})(window.SD);
