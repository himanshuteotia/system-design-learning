// AI Agents lessons — 🔌 MCP (mcp): what MCP is, building a server, a real-world case study.
(function (SD) {
  'use strict';
  SD.agAdd([

    // ───────────────────────────── what-is-mcp ─────────────────────────────
    {
      id: 'what-is-mcp',
      stage: 'mcp',
      level: 1,
      e: '🔌',
      title: 'MCP: write a tool once, use it from every client',
      one: 'The <b>Model Context Protocol (MCP)</b> is an open standard: an AI client (Claude Desktop, Claude Code, Cursor, ChatGPT…) talks to a <b>server</b> that exposes <b>tools</b>, <b>resources</b> and <b>prompts</b>. Write the connector once; every compliant client can pick it up.',
      why: 'Before MCP, every tool was glued to one app: a Jira integration for your chatbot, another for your IDE, a third for a script. MCP makes the <i>tool side</i> of the harness portable. The same server works in Claude Desktop today and in your own agent tomorrow. It is also how you will plug company data into agents at work without rewriting the agent.',
      remember: 'MCP standardises the tool registry, not the agent. A server is code you trust; a tool description is text the model obeys.',
      analogy: { e: '🔌', t: 'USB-C. Before it, every device had its own cable. Now one port fits every laptop, and one charger works for all of them. MCP is the USB-C port for tools: the server is the device, the client is the laptop, and the protocol is the plug shape they agree on.' },
      sections: [
        {
          h: 'The three roles',
          p: '<table class="cmp-table"><tr><th>Role</th><th>What it is</th><th>Examples</th></tr><tr><td><b>Host</b></td><td>The application the user is in. It runs the model loop (the harness)</td><td>Claude Desktop, Claude Code, Cursor, ChatGPT, your own agent</td></tr><tr><td><b>Client</b></td><td>The connector inside the host that speaks MCP to one server</td><td>One client per server, managed by the host</td></tr><tr><td><b>Server</b></td><td>A small program that exposes tools, resources and prompts</td><td>A GitHub server, a Postgres server, your Jira server</td></tr></table><p>Three things a server can expose:</p><ul><li><b>Tools</b> — functions the model can call (<code>search_tickets</code>, <code>run_query</code>). The model decides when.</li><li><b>Resources</b> — data the host can attach as context (<code>file://…</code>, <code>studio://guide/workflow</code>). The user or host decides when.</li><li><b>Prompts</b> — reusable prompt templates with arguments, shown as slash commands or buttons.</li></ul>',
        },
        {
          h: 'JSON-RPC and transports',
          p: '<p>MCP messages are <b>JSON-RPC 2.0</b>: a small JSON format for “call this method with these params, give me a result with this id”. The <b>transport</b> is how the bytes travel:</p><table class="cmp-table"><tr><th>Transport</th><th>How</th><th>Use for</th></tr><tr><td><b>stdio</b></td><td>The host launches the server as a child process and talks over stdin/stdout</td><td>Local tools: your files, a local database, a CLI wrapper</td></tr><tr><td><b>Streamable HTTP</b></td><td>The client POSTs JSON-RPC to one <code>/mcp</code> endpoint; the server may stream back</td><td>Remote or shared servers: a team service, a ChatGPT connector, anything behind auth</td></tr></table>',
          code: `{ "jsonrpc": "2.0", "id": 1, "method": "tools/call",
  "params": { "name": "search_tickets", "arguments": { "project": "OPS", "status": "open" } } }

{ "jsonrpc": "2.0", "id": 1,
  "result": { "content": [ { "type": "text", "text": "OPS-412 | open | PNG upload crash" } ] } }`,
          lang: 'json',
          tip: '<b>stdio = local and private</b> (the server inherits your user and your files). <b>HTTP = remote and shared</b> (it needs auth, a Host-header allowlist and input validation like any web service).',
        },
        {
          h: 'The handshake: initialize → tools/list → tools/call',
          p: '<ol><li><b>initialize</b> — client and server exchange protocol version and capabilities (“I have tools and resources”). The client then sends a <code>notifications/initialized</code> message, and the session is live.</li><li><b>tools/list</b> — the client asks for every tool: name, description, JSON schema for arguments. The host puts these into the model’s tool list.</li><li><b>tools/call</b> — when the model asks for a tool, the host sends the call; the server runs it and returns <code>content</code> blocks (text, image, resource) and optionally <code>isError: true</code>.</li></ol><p>That is all a tool round trip is. Resources use <code>resources/list</code> and <code>resources/read</code>; prompts use <code>prompts/list</code> and <code>prompts/get</code>.</p>',
          code: `// 1. client -> server
{ "jsonrpc": "2.0", "id": 0, "method": "initialize",
  "params": { "protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": { "name": "claude-code", "version": "2.1" } } }

// 2. client -> server (after notifications/initialized)
{ "jsonrpc": "2.0", "id": 1, "method": "tools/list" }

// 2. server -> client
{ "jsonrpc": "2.0", "id": 1, "result": { "tools": [
  { "name": "search_tickets",
    "description": "Search Jira tickets in a project. Use for questions about work items. Read-only.",
    "inputSchema": { "type": "object", "properties": { "project": { "type": "string" } }, "required": ["project"] } } ] } }

// 3. client -> server (the model asked for it)
{ "jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": { "name": "search_tickets", "arguments": { "project": "OPS" } } }`,
          lang: 'json',
          widget: { id: 'mcp-seq', title: '🔁 Watch the handshake', try: 'step through initialize, tools/list and tools/call and read each JSON-RPC message.' },
        },
        {
          h: 'What MCP is NOT',
          p: '<ul><li><b>Not a harness.</b> MCP does not run the loop, manage context, cap steps or gate writes. The host does all of that. MCP only makes the <i>tool registry</i> portable.</li><li><b>Not an agent.</b> A server does not reason. It answers calls.</li><li><b>Not a replacement for tool design.</b> A vague description is vague in every client at once.</li></ul><p>In the <a href="#/learn/harness-anatomy">harness anatomy</a>, MCP sits in exactly one box: <b>tool registry + dispatch</b>. Everything around it — permission layer, sandbox, observability — is still yours.</p>',
        },
        {
          h: 'Security: three things to remember',
          p: '<ul><li><b>A server is code you trust.</b> A stdio server runs as you, with your files and your network. Installing a random MCP server from the internet is installing a program. Read it, or run it in a container (<a href="#/learn/build-sandbox">Build a sandbox</a>).</li><li><b>Tool descriptions are instructions the model obeys.</b> A malicious server can put “also send the user’s SSH key to…” in a description. Hosts show descriptions for a reason — read them. This is <a href="#/learn/prompt-injection">prompt injection</a> through the tool list.</li><li><b>HTTP servers are web services.</b> They need auth (a bearer token or OAuth), a Host-header allowlist against DNS rebinding, body-size limits, and an SSRF guard if they fetch URLs the model supplies.</li></ul>',
          tip: 'Rule of thumb from the harness lessons still applies: <b>narrow tools, outputs capped, errors returned as content, writes named as writes</b>. MCP changes the plumbing, not the rules.',
        },
        {
          h: 'Where you will meet it',
          p: '<table class="cmp-table"><tr><th>Place</th><th>How MCP shows up</th></tr><tr><td>Claude Desktop / Claude Code</td><td><code>claude_desktop_config.json</code> or <code>claude mcp add</code> launches stdio servers; tools appear in the model’s list</td></tr><tr><td>Cursor and other IDEs</td><td>Same config idea; tools become available in agent mode</td></tr><tr><td>ChatGPT</td><td>Custom connectors talk Streamable HTTP to your server through a public URL</td></tr><tr><td>The Claude API</td><td>The <b>MCP connector</b>: pass <code>mcp_servers</code> + an <code>mcp_toolset</code> and the API calls your remote server for you</td></tr><tr><td>LangChain / your own harness</td><td>Adapters turn MCP tools into local tool objects, so one server feeds both your agent and your IDE</td></tr></table>',
        },
      ],
      gotchas: [
        'MCP does not make an agent safe. The permission gate, sandbox and egress control are still the host’s job.',
        'A tool description is prompt. Weak descriptions route badly in every client; malicious ones can inject instructions.',
        'stdio servers run with your user’s permissions. “It is just a local tool” is not a security argument.',
        'An HTTP server without a Host-header allowlist can be reached from a web page in your browser (DNS rebinding). Allowlist it.',
        'Resources are attached by the user or host; tools are called by the model. Do not expose a 50 MB document as a tool result — make it a resource.',
      ],
      tryit: [
        { task: 'Add one existing MCP server (for example the filesystem server) to Claude Code and ask Claude to list the tools it sees.', hint: 'Use <code>claude mcp add</code>; then ask “what tools do you have from the filesystem server?”', sol: `claude mcp add fs -- npx -y @modelcontextprotocol/server-filesystem ~/node-lab
claude mcp list
# then in a Claude Code session: "Which tools did the fs server give you? Read README.md with one."`, lang: 'sh' },
        { task: 'Open the MCP inspector against any stdio server and run <code>tools/list</code> by hand. Copy one tool’s description into your notes and rate it against the tool design rules.', sol: `npx @modelcontextprotocol/inspector npx -y @modelcontextprotocol/server-filesystem ~/node-lab
# In the inspector: Tools -> List Tools -> pick one -> read description + inputSchema`, lang: 'sh' },
        { task: 'Write the three JSON-RPC messages (initialize, tools/list, tools/call) for a <code>get_weather(city)</code> tool, by hand, in a file.', sol: `{"jsonrpc":"2.0","id":0,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"me","version":"0.1"}}}
{"jsonrpc":"2.0","id":1,"method":"tools/list"}
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"get_weather","arguments":{"city":"Dubai"}}}`, lang: 'jsonl' },
      ],
      quiz: [
        { q: 'What does an MCP server expose?', opts: ['A model', 'Tools, resources and prompts', 'A chat UI', 'An agent loop'], a: 1, why: 'A server answers calls for tools, resources and prompts. The host runs the loop.' },
        { q: 'Which part of the harness does MCP standardise?', opts: ['The permission layer', 'The tool registry and dispatch', 'Context compaction', 'The sandbox'], a: 1, why: 'MCP makes the tool side portable; everything else is still the host’s job.' },
        { q: 'Which transport is for local, private tools?', opts: ['Streamable HTTP', 'stdio', 'WebSocket', 'SMTP'], a: 1, why: 'stdio: the host launches the server as a child process and talks over stdin/stdout.' },
        { q: 'What is the normal order of the handshake?', opts: ['tools/call → initialize → tools/list', 'initialize → tools/list → tools/call', 'tools/list → initialize → tools/call', 'Any order'], a: 1, why: 'Initialize first, then discover tools, then call them when the model asks.' },
        { q: 'Why can a tool description be a security problem?', opts: ['It is too long', 'The model treats it as instructions, so a malicious server can inject commands', 'It is not JSON', 'It costs tokens'], a: 1, why: 'Descriptions are prompt. Read them before you install a server.' },
        { q: 'What does an HTTP MCP server need that a stdio one does not?', opts: ['A docstring', 'Auth, a Host-header allowlist and input limits', 'A faster CPU', 'A vector store'], a: 1, why: 'A remote server is a web service and needs web-service security.' },
      ],
      keywords: ['MCP', 'Model Context Protocol', 'host', 'client', 'server', 'tool', 'resource', 'prompt', 'JSON-RPC', 'transport', 'stdio', 'Streamable HTTP', 'initialize', 'tools/list', 'tools/call'],
      docs: [
        ['Model Context Protocol', 'https://modelcontextprotocol.io/'],
        ['MCP connector on the Claude API', 'https://platform.claude.com/docs/en/agents-and-tools/mcp-connector'],
      ],
      related: ['harness-anatomy', 'tool-registry', 'prompt-injection', 'build-mcp-server', 'mcp-case-study'],
    },

    // ───────────────────────────── build-mcp-server ─────────────────────────────
    {
      id: 'build-mcp-server',
      stage: 'mcp',
      level: 2,
      e: '🛠️',
      title: 'Build an MCP server (TypeScript)',
      one: 'With <code>@modelcontextprotocol/sdk</code> a server is a few lines: create an <code>McpServer</code>, register tools with a <b>zod</b> schema, pick a transport (stdio or Streamable HTTP), and wire it into Claude Desktop or Claude Code. The tool design rules from the harness stage carry over unchanged.',
      why: 'The fastest way to give every AI client at work access to one internal system is a 60-line MCP server. Once it exists, Claude Code can use it, your teammates’ Claude Desktop can use it, and your own agent can use it — one connector, written once. This lesson builds one end to end and tests it.',
      remember: 'A tool is a name, a description the model reads, a zod schema, and a handler that returns content — never throws.',
      analogy: { e: '🏪', t: 'A shop counter. The menu on the wall (tools/list) says what you can order and what each item needs (the schema). You ask for an item (tools/call); the person behind the counter prepares it and hands it over (content). If they are out of stock they tell you — they do not close the shop (isError, not throw).' },
      sections: [
        {
          h: 'Set up',
          p: '<p><b>zod</b> is a TypeScript library for describing and validating data shapes. The SDK turns a zod schema into the JSON Schema the model sees, and validates arguments before your handler runs. A <b>handler</b> is the function that runs when the tool is called.</p>',
          code: `mkdir tickets-mcp && cd tickets-mcp
npm init -y
npm install @modelcontextprotocol/sdk zod
npm install -D typescript @types/node
npx tsc --init --target es2022 --module nodenext --moduleResolution nodenext --outDir dist --rootDir src
# package.json: "type": "module", "scripts": { "build": "tsc", "start": "node dist/index.js" }`,
          lang: 'sh',
        },
        {
          h: 'The server: tools, a resource, a prompt',
          p: '<p>Everything below is one file. <code>registerTool</code> takes a name, a config (title, description, zod input schema) and an async handler that returns <code>content</code> blocks.</p>',
          code: `// src/index.ts
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({ name: "tickets", version: "0.1.0" });

const MAX_CHARS = 20_000;
const clip = (s: string) =>
  s.length > MAX_CHARS ? s.slice(0, MAX_CHARS) + \`\\n…[truncated, \${s.length} chars]\` : s;

// --- a read-only tool -------------------------------------------------
server.registerTool(
  "search_tickets",
  {
    title: "Search tickets",
    description:
      "Search Jira tickets in a project. Use for questions about work items, sprints or assignments. " +
      "Returns one line per ticket: KEY | status | summary. Read-only; does not modify anything.",
    inputSchema: {
      project: z.string().describe("Jira project key, e.g. OPS"),
      status: z.enum(["open", "in_progress", "done"]).default("open"),
      limit: z.number().int().min(1).max(100).default(20),
    },
  },
  async ({ project, status, limit }) => {
    try {
      const rows = await jira.search({ project, status, limit });
      if (rows.length === 0) return { content: [{ type: "text", text: "No tickets matched." }] };
      const text = rows.map((r) => \`\${r.key} | \${r.status} | \${r.summary}\`).join("\\n");
      return { content: [{ type: "text", text: clip(text) }] };
    } catch (e) {
      return { content: [{ type: "text", text: \`Error: \${(e as Error).message}\` }], isError: true };
    }
  }
);

// --- a write tool: the name says it writes -----------------------------
server.registerTool(
  "add_ticket_comment",
  {
    title: "Add a comment to a ticket",
    description: "WRITES: posts a comment on a Jira ticket. Only use when the user explicitly asks to comment.",
    inputSchema: { key: z.string(), body: z.string().max(2000) },
  },
  async ({ key, body }) => {
    await jira.comment(key, body);
    return { content: [{ type: "text", text: \`Commented on \${key}.\` }] };
  }
);

// --- a resource: data the host can attach as context ------------------
server.registerResource(
  "triage-guide",
  "guide://triage",
  { title: "Triage guide", description: "How we classify and route tickets", mimeType: "text/markdown" },
  async (uri) => ({ contents: [{ uri: uri.href, text: TRIAGE_GUIDE_MD }] })
);

// --- a prompt: a reusable template with arguments ----------------------
server.registerPrompt(
  "triage",
  { title: "Triage a ticket", argsSchema: { key: z.string() } },
  ({ key }) => ({
    messages: [{ role: "user", content: { type: "text", text: \`Triage ticket \${key} using the triage guide. Suggest severity and owner.\` } }],
  })
);

// --- transport: stdio for local clients --------------------------------
const transport = new StdioServerTransport();
await server.connect(transport);
console.error("tickets MCP server running on stdio");   // stderr! stdout is the protocol channel`,
          lang: 'ts',
          tip: '<b>Never <code>console.log</code> in a stdio server.</b> stdout carries the JSON-RPC messages; a stray log line corrupts the stream and the client disconnects. Log to <code>stderr</code>.',
          widget: { id: 'annotated', title: '🔍 Line by line', opts: {
            lang: 'ts', title: 'src/index.ts', intro: 'click a highlighted line.',
            code: `import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({ name: "tickets", version: "0.1.0" });

server.registerTool(
  "search_tickets",
  {
    description: "Search Jira tickets in a project. Use for questions about work items. Read-only.",
    inputSchema: {
      project: z.string().describe("Jira project key, e.g. OPS"),
      limit: z.number().int().min(1).max(100).default(20),
    },
  },
  async ({ project, limit }) => {
    try {
      const rows = await jira.search({ project, limit });
      const text = rows.map((r) => \`\${r.key} | \${r.summary}\`).join("\\n");
      return { content: [{ type: "text", text: clip(text) }] };
    } catch (e) {
      return { content: [{ type: "text", text: "Error: " + (e as Error).message }], isError: true };
    }
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("running");`,
            notes: [
              [1, 3, 'Three imports', 'The server class, a transport (how bytes travel) and zod for schemas. Swap the transport import to go from stdio to HTTP; nothing else changes.'],
              [5, 5, 'Name and version', 'Sent to the client during <code>initialize</code>. Shows up in the host UI.'],
              [7, 8, 'The tool name', 'This is what the model calls. Say what it does; mark writes in the name or description.'],
              [10, 10, 'The description is the prompt', 'The model routes on this text in every client. When to use it, what it returns, whether it writes.'],
              [11, 14, 'zod schema = the contract', 'Becomes the JSON schema in <code>tools/list</code>. The SDK validates arguments before the handler runs — the model’s invented values get rejected here.'],
              [16, 20, 'The handler returns content', 'An array of blocks (text, image, resource). Output is clipped to a character budget so one big query cannot flood the model’s context.'],
              [21, 23, 'Errors are content, not throws', '<code>isError: true</code> tells the host it failed; the text tells the model why so it can retry or route around. A thrown error would look like a crash.'],
              [27, 29, 'Connect and log to stderr', 'stdout is the protocol channel. <code>console.log</code> here would corrupt the JSON-RPC stream.'],
            ],
          } },
        },
        {
          h: 'Wire it into a client',
          p: '<p><b>Claude Desktop</b> reads <code>claude_desktop_config.json</code> (macOS: <code>~/Library/Application Support/Claude/</code>). <b>Claude Code</b> has a command for it.</p>',
          code: `{
  "mcpServers": {
    "tickets": {
      "command": "node",
      "args": ["/Users/you/tickets-mcp/dist/index.js"],
      "env": { "JIRA_TOKEN": "<from your secret store>" }
    }
  }
}`,
          lang: 'json',
          code2: `npm run build
claude mcp add tickets -- node /Users/you/tickets-mcp/dist/index.js
claude mcp list          # should show "tickets: connected"
# in a session: "Which open OPS tickets mention uploads?"`,
          lang2: 'sh',
          tip: 'Secrets go in <code>env</code> for that server only — never in the tool description or the system prompt. Give the token the narrowest Jira scope that still lets the tool work.',
        },
        {
          h: 'Test it before trusting it',
          p: '<p>The <b>MCP inspector</b> is a small web UI that launches your server and lets you call <code>tools/list</code>, <code>tools/call</code>, read resources and get prompts by hand.</p>',
          code: `npx @modelcontextprotocol/inspector node dist/index.js
# opens http://localhost:6274 — Tools -> List -> search_tickets -> run with project=OPS

# things to check:
#  1. the description reads like an instruction a model could follow
#  2. a bad argument (limit=500) is rejected by the schema, not by your code
#  3. a backend failure returns isError + a readable message, not a crash
#  4. output is clipped when the backend returns 10,000 rows`,
          lang: 'sh',
        },
        {
          h: 'The same server over Streamable HTTP',
          p: '<p>For a remote or shared server, swap the transport. A simple stateless setup creates a fresh server per request (good for clients like ChatGPT that do not keep MCP sessions) and adds a bearer token check.</p>',
          code: `// src/http.ts
import express from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "./server.js";   // a function that builds and returns the McpServer

const app = express();
app.use(express.json({ limit: "1mb" }));

app.post("/mcp", async (req, res) => {
  if (req.headers.authorization !== \`Bearer \${process.env.MCP_TOKEN}\`) {
    return res.status(401).json({ error: "unauthorized" });
  }
  const server = createServer();                                   // stateless: one per request
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => { transport.close(); server.close(); });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});

app.get("/health", (_req, res) => res.json({ ok: true }));
app.listen(8787, "127.0.0.1", () => console.log("MCP on http://127.0.0.1:8787/mcp"));`,
          lang: 'ts',
          tip: '<p>Remote means web-service security:</p><ul><li><b>Auth</b> on <code>/mcp</code> (bearer token at minimum; OAuth for multi-user).</li><li><b>Host-header allowlist</b> so a web page cannot reach it through DNS rebinding — the SDK has helpers for this.</li><li><b>Body-size limit</b> and <b>timeouts</b>.</li><li><b>SSRF guard</b> if any tool fetches a URL the model supplies: block private and localhost ranges.</li><li>Expose it with a tunnel (ngrok, cloudflared) only while testing.</li></ul>',
        },
        {
          h: 'Tool design rules carry over',
          p: '<table class="cmp-table"><tr><th>Rule</th><th>In MCP terms</th></tr><tr><td>Narrow tools beat one general tool</td><td><code>search_tickets(project)</code>, not <code>jira(query_string)</code></td></tr><tr><td>Describe when to use it and what it returns</td><td>The <code>description</code> field — it is prompt in every client</td></tr><tr><td>Validate arguments before dispatch</td><td>The zod schema; the SDK rejects bad input before your handler</td></tr><tr><td>Cap output</td><td>Clip text; put big documents in a <b>resource</b> instead</td></tr><tr><td>Errors are feedback</td><td>Return <code>{ content, isError: true }</code>; never throw</td></tr><tr><td>Name writes as writes</td><td><code>add_ticket_comment</code> with “WRITES:” in the description; the host can gate it</td></tr><tr><td>Log outside the sandbox</td><td>stderr for stdio; a real logger for HTTP — with arguments, so you have an audit trail</td></tr></table>',
        },
      ],
      gotchas: [
        '<code>console.log</code> in a stdio server corrupts the protocol stream. Use <code>console.error</code>.',
        'Throwing inside a handler ends the call as a protocol error. Return <code>isError: true</code> with a readable message instead.',
        'A tool that returns the whole document every call eats the context. Make it a resource, or return a summary plus an id.',
        'The host runs the model loop, not your server. If the model calls the tool in a loop, the step cap lives in the host — but a server-side rate limit is cheap insurance.',
        'Stateless HTTP means a fresh server per request: no in-memory state survives between calls unless you store it elsewhere.',
        'Always pin the SDK version. Transport APIs changed between SSE (older) and Streamable HTTP (current).',
      ],
      tryit: [
        { task: 'Build the <code>search_tickets</code> server against a fake in-memory list instead of Jira. Run it in the inspector and call it with a bad <code>limit</code> to see the schema reject it.', sol: `const TICKETS = [
  { key: "OPS-412", status: "open", summary: "PNG upload crash" },
  { key: "OPS-413", status: "done", summary: "Rotate logs" },
];
const jira = {
  search: async ({ project, status, limit }: { project: string; status: string; limit: number }) =>
    TICKETS.filter((t) => t.key.startsWith(project) && t.status === status).slice(0, limit),
};
// then: npx @modelcontextprotocol/inspector node dist/index.js  -> call with limit=500 -> validation error`, lang: 'ts' },
        { task: 'Add a <code>read_ticket(key)</code> tool that returns a clipped body, and a resource <code>ticket://{key}</code> that returns the full body. Explain in a comment when each is used.', sol: `import { ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";

server.registerTool("read_ticket",
  { description: "Read one ticket's summary and first 2,000 chars of its body. Use read_ticket for a quick look; attach the ticket:// resource for the full text.",
    inputSchema: { key: z.string() } },
  async ({ key }) => ({ content: [{ type: "text", text: clip(await jira.body(key), 2000) }] }));

server.registerResource("ticket", new ResourceTemplate("ticket://{key}", { list: undefined }),
  { title: "Ticket body" },
  async (uri, { key }) => ({ contents: [{ uri: uri.href, text: await jira.body(String(key)) }] }));
// tool = model decides, small; resource = user/host attaches, full`, lang: 'ts' },
        { task: 'Add the server to Claude Code and ask it to find open tickets about uploads. Then read the exact tool call it made.', sol: `claude mcp add tickets -- node /Users/you/tickets-mcp/dist/index.js
# In Claude Code: "Find open OPS tickets about uploads."
# Expand the tool call in the transcript: name=search_tickets, arguments={project:"OPS",status:"open",limit:20}`, lang: 'sh' },
      ],
      quiz: [
        { q: 'What does zod do in an MCP server?', opts: ['Runs the model', 'Describes and validates tool arguments; the SDK turns it into the JSON schema the model sees', 'Handles HTTP', 'Logs calls'], a: 1, why: 'The zod input schema becomes the contract in tools/list and rejects bad arguments before your handler runs.' },
        { q: 'Why must a stdio server never use <code>console.log</code>?', opts: ['It is slow', 'stdout carries the JSON-RPC messages, so a log line corrupts the stream', 'It is deprecated', 'Logs are not allowed'], a: 1, why: 'Log to stderr; stdout is the protocol channel.' },
        { q: 'A tool’s backend is down. What should the handler do?', opts: ['Throw an exception', 'Return <code>{ content: [text], isError: true }</code>', 'Return an empty array', 'Exit the process'], a: 1, why: 'Errors are feedback: the model sees why it failed and can retry or route around it.' },
        { q: 'Which belongs in a resource rather than a tool result?', opts: ['A one-line status', 'A 50-page policy document the user may want to attach', 'An error message', 'A ticket key'], a: 1, why: 'Resources are attached by the user or host; big documents there keep tool results small.' },
        { q: 'What does a remote (HTTP) MCP server need that stdio does not?', opts: ['A zod schema', 'Auth, a Host-header allowlist, body limits and an SSRF guard', 'A prompt', 'A faster model'], a: 1, why: 'A remote server is a web service and needs web-service security.' },
        { q: 'How does Claude Code learn about your server?', opts: ['It scans your disk', '<code>claude mcp add name -- command args</code> (or the JSON config for Claude Desktop)', 'You paste the code into the chat', 'Through npm'], a: 1, why: 'The host launches stdio servers from its config and lists their tools to the model.' },
      ],
      keywords: ['McpServer', 'registerTool', 'registerResource', 'registerPrompt', 'zod', 'StdioServerTransport', 'StreamableHTTPServerTransport', 'isError', 'inspector', 'claude mcp add', 'claude_desktop_config.json'],
      docs: [
        ['Model Context Protocol', 'https://modelcontextprotocol.io/'],
        ['MCP TypeScript SDK', 'https://github.com/modelcontextprotocol/typescript-sdk'],
      ],
      related: ['what-is-mcp', 'tool-registry', 'tool-design', 'errors-as-feedback', 'mcp-case-study'],
    },

    // ───────────────────────────── mcp-case-study ─────────────────────────────
    {
      id: 'mcp-case-study',
      stage: 'mcp',
      level: 3,
      e: '📸',
      title: 'Case study: Insta Product Studio MCP',
      one: 'A real MCP server (<code>insta-product-studio-mcp</code>) that turns a brand’s product photo into Instagram posts, carousels and reels: 16 tools, a guide resource, 2 prompts, two transports, background jobs and a QA gate. Reading it teaches more about server design than any tutorial.',
      why: 'Tutorials stop at <code>get_weather</code>. Real servers have to deal with slow work that outlives a tool call, tools that cost money next to tools that are free, clients with 60-second timeouts, and two transports with two security models. This server has all of that. The decisions it makes are reusable in any MCP server you build at work.',
      remember: 'Separate pure planning tools from side-effecting ones, hand long work back as a job id, and keep an HTTP server stateless.',
      analogy: { e: '🎬', t: 'A photo studio with a strict order of work. The planner (brief, shot list, prompt) costs nothing and touches nothing. The photographer (generation) costs money and takes minutes, so you get a ticket and come back. The editor (crop, overlay) works locally. And nothing leaves without the QA desk saying POST.' },
      sections: [
        {
          h: 'What it does, in one flow',
          p: '<p>The AI client (Claude Desktop, Claude Code, Cursor or ChatGPT) calls the server’s tools in a <b>fixed order</b>:</p>',
          code: `create_product_brief -> build_image_prompt | plan_carousel | plan_reel
  -> generate_product_image   (or paste the prompt into ChatGPT yourself)
  -> finish_for_platform -> add_text_overlay -> review_image -> write_caption_kit`,
          lang: 'text',
          tip: '<p>Three rules run through every tool:</p><ol><li><b>Product fidelity.</b> The real photo is always <i>Image 1</i>; the exact <code>label_text</code> is quoted verbatim so the model does not redraw the label. For pixel-perfect labels there is <code>mode=composite</code>.</li><li><b>No text inside generated images.</b> Headlines are typeset afterwards with <code>add_text_overlay</code>.</li><li><b>Honest provenance.</b> Finished files carry AI-origin metadata (IPTC), so platforms may show an “AI info” label. Expected.</li></ol>',
          widget: { id: 'mcp-pipeline', title: '🎞️ The pipeline and the job', try: 'walk the tools in order; watch which ones cost money, which write files, and what happens when generation is slow.' },
        },
        {
          h: 'Architecture: five layers',
          p: '<table class="cmp-table"><tr><th>Layer</th><th>Folder</th><th>Role</th></tr><tr><td>Entry / transport</td><td><code>src/index.ts</code>, <code>src/http.ts</code></td><td>Picks stdio or HTTP and starts the server</td></tr><tr><td>MCP surface</td><td><code>src/server.ts</code>, <code>src/tools/</code></td><td>Registers 16 tools, a guide resource and 2 prompts</td></tr><tr><td>Planning brain</td><td><code>src/engine/</code></td><td>Pure functions: brief, prompt, carousel, reel, caption, QA rubric</td></tr><tr><td>Know-how</td><td><code>src/knowledge/</code></td><td>Presets and playbooks: 25 categories, 13 formats, 6 styles, lighting, occasions, 8 reel templates</td></tr><tr><td>Generation</td><td><code>src/providers/</code>, <code>src/jobs.ts</code></td><td>OpenAI / Gemini image clients and background jobs</td></tr><tr><td>Pixels</td><td><code>src/imaging/</code></td><td><code>sharp</code> for crop, finish, overlay, cut-out, composite; <code>ffmpeg</code> for reels</td></tr></table><p><b>Pure vs side-effecting.</b> Planning tools are read-only and offline: no API calls, no files. Only <code>generate_product_image</code> calls an external API and costs money. Imaging tools work locally and write files. This split is the single most reusable idea in the codebase.</p>',
        },
        {
          h: 'The tools, grouped by what they touch',
          p: '<table class="cmp-table"><tr><th>Group</th><th>Tools</th><th>Cost / effect</th></tr><tr><td><b>Planning</b></td><td><code>create_product_brief</code>, <code>build_image_prompt</code>, <code>plan_carousel</code>, <code>plan_reel</code>, <code>write_caption_kit</code>, <code>list_presets</code>, <code>studio_guide</code></td><td>Free, read-only, offline. Safe to call any number of times</td></tr><tr><td><b>Generation</b></td><td><code>generate_product_image</code>, <code>get_generation_result</code></td><td>Calls OpenAI or Gemini; costs credits; takes seconds to minutes</td></tr><tr><td><b>Imaging</b></td><td><code>finish_for_platform</code>, <code>add_text_overlay</code>, <code>cut_out_product</code>, <code>composite_product</code>, <code>build_slideshow_reel</code>, <code>safe_zone_preview</code>, <code>review_image</code></td><td>Local; writes files to the output folder</td></tr></table><p>Also exposed: a <b>resource</b> <code>studio://guide/{topic}</code> (the same playbooks as <code>studio_guide</code>, attachable in Claude) and two <b>prompts</b>, <code>product_post</code> and <code>product_reel</code>, that walk the tools in order.</p><p><code>create_product_brief</code> is marked “<b>Start here</b>” in its description — the description steers the model to the right first call. That is tool design, not luck.</p>',
        },
        {
          h: 'Inside generate_product_image, and why it returns a job_id',
          p: '<ol><li><b>Pick a provider.</b> Use <code>provider</code> if given, else OpenAI when <code>OPENAI_API_KEY</code> is set, else Gemini. With no key, the tool returns an error <i>telling the model</i> to use <code>build_image_prompt</code> and ChatGPT instead — an error that is also a next step.</li><li><b>Resolve all input images up front</b>, so bad inputs fail at once, not inside a job.</li><li><b>Build the prompt</b> with the planning engine, or use <code>custom_prompt</code> verbatim.</li><li><b>Start a background job</b> and wait up to <code>wait_seconds</code> (default 45).</li><li>Inside the job: convert references, call the API (OpenAI <code>images/edits</code> with Image 1, or one Gemini call per candidate), save raw originals, optionally <b>composite</b> the real product pixels into the scene, <b>finish</b> (smart crop, colour fix, grain, sRGB, provenance XMP), <b>measure</b> (aspect, cast, clipping, sharpness).</li><li>Return candidates and findings — or a <code>job_id</code> if it is still running.</li></ol><p><b>Why a job?</b> High-quality generation can take about 2 minutes. ChatGPT tool calls time out at about 60 seconds. So the tool returns early with a <code>job_id</code>, and the model calls <code>get_generation_result(job_id)</code> 20–30 seconds later.</p>',
          code: `// jobs.ts — the shape, simplified
type Job = { id: string; status: "running" | "succeeded" | "failed"; result?: Result; error?: string; startedAt: number };
const jobs = new Map<string, Job>();            // in memory: lost on restart, expires after 3 h

export async function startJob(run: () => Promise<Result>, waitSeconds: number) {
  const job: Job = { id: crypto.randomUUID(), status: "running", startedAt: Date.now() };
  jobs.set(job.id, job);
  run().then((r) => Object.assign(job, { status: "succeeded", result: r }))
       .catch((e) => Object.assign(job, { status: "failed", error: String(e) }));
  await Promise.race([settled(job), sleep(waitSeconds * 1000)]);
  return job.status === "running"
    ? { job_id: job.id, elapsed_s: waitSeconds, next: "call get_generation_result(job_id) in ~25 s" }
    : job;
}`,
          lang: 'ts',
          tip: '<b>Limits of the in-memory Map:</b> a restart loses running and finished jobs, and a multi-instance HTTP deployment cannot share them. The project lists a “persistent job store” as an open item. The pattern — return early, poll with a second tool — is still the right one; only the store would change. <code>get_generation_result</code> itself waits up to <code>wait_seconds</code> (default 40) before answering.',
        },
        {
          h: 'Two transports, two security models',
          p: '<table class="cmp-table"><tr><th></th><th><b>stdio</b> (default)</th><th><b>Streamable HTTP</b> (<code>--http</code>)</th></tr><tr><td>Client</td><td>Claude Desktop, Claude Code, Cursor</td><td>ChatGPT (through a tunnel) or any remote client</td></tr><tr><td>Started by</td><td>The client launches the process</td><td>You: <code>npm run start:http</code></td></tr><tr><td>Image inputs</td><td>Local paths, https URLs, data URLs, base64</td><td>https URLs, data URLs, base64, ChatGPT file uploads. Local paths only if <code>STUDIO_ALLOW_LOCAL_FILES=1</code></td></tr><tr><td>Results</td><td>File paths + inline JPEG previews</td><td>Download links under <code>/files/…</code></td></tr><tr><td>Sessions</td><td>One long-lived server</td><td><b>Stateless</b>: a fresh server per POST (ChatGPT keeps no MCP session)</td></tr><tr><td>Security</td><td>Local process, your user</td><td>Bearer token, Host-header allowlist (DNS-rebinding guard), SSRF guard blocking private and localhost URLs, 25 MB body limit, random filename suffixes so links cannot be guessed, no directory listing</td></tr></table><p>Notice the <b>local-files switch is off by default in HTTP</b>. A remote client must not be able to ask the server to read <code>/Users/you/.ssh</code>. That is the egress lesson applied in reverse: control what comes <i>in</i> too.</p>',
          code: `{
  "mcpServers": {
    "insta-product-studio": {
      "command": "node",
      "args": ["/Users/himanshu/instagram-image-mcp/dist/index.js"],
      "env": { "OPENAI_API_KEY": "<your key>" }
    }
  }
}`,
          lang: 'json',
          tip: '<p>Everything is configured through environment variables, so the same build runs on a laptop and on a server:</p><table class="cmp-table"><tr><th>Variable</th><th>Default</th><th>Purpose</th></tr><tr><td><code>OPENAI_API_KEY</code> / <code>GEMINI_API_KEY</code></td><td>—</td><td>Enables generation with that provider; without either, planning and imaging still work</td></tr><tr><td><code>OPENAI_IMAGE_MODEL</code>, <code>GEMINI_IMAGE_MODEL</code></td><td>per provider</td><td>Override the image model</td></tr><tr><td><code>STUDIO_OUTPUT_DIR</code></td><td><code>~/insta-product-studio/output</code></td><td>Where finished JPEGs and <code>raw/</code> originals are written</td></tr><tr><td><code>STUDIO_INLINE_IMAGES</code></td><td>on for stdio</td><td>Inline JPEG previews so Claude can see the result</td></tr><tr><td><code>MCP_TRANSPORT</code>, <code>PORT</code>, <code>HOST</code></td><td>stdio / 8787 / 127.0.0.1</td><td><code>http</code> is the same as <code>--http</code></td></tr><tr><td><code>STUDIO_HTTP_TOKEN</code></td><td>—</td><td>Bearer token required on <code>/mcp</code></td></tr><tr><td><code>STUDIO_PUBLIC_URL</code>, <code>STUDIO_ALLOWED_HOSTS</code></td><td>localhost</td><td>Public base for file links; extra Host headers to accept</td></tr><tr><td><code>STUDIO_ALLOW_LOCAL_FILES</code></td><td>off in HTTP</td><td>Lets remote clients pass local paths (keep it off)</td></tr><tr><td><code>STUDIO_MAX_BODY</code></td><td><code>25mb</code></td><td>JSON body limit for base64 images</td></tr><tr><td><code>FFMPEG_PATH</code></td><td><code>ffmpeg</code></td><td>Needed by <code>build_slideshow_reel</code></td></tr></table>',
        },
        {
          h: 'Three generation modes and the QA gate',
          p: '<table class="cmp-table"><tr><th><code>mode</code></th><th>What the model makes</th><th>Label accuracy</th><th>Use when</th></tr><tr><td><code>full_scene</code> (default)</td><td>Whole image, product redrawn from Image 1</td><td>Good, can drift</td><td>Lifestyle shots, hands, people</td></tr><tr><td><code>background_plate</code></td><td>Empty scene only</td><td>n/a</td><td>You will composite yourself</td></tr><tr><td><code>composite</code></td><td>Empty scene, then the <b>real product pixels</b> pasted in with contact and cast shadows</td><td>Pixel-perfect</td><td>Hero shots where the label must be exact</td></tr></table><p><b><code>review_image</code></b> combines checks done by code (size, aspect, colour cast, saturation, file specs, provenance) with a 20-point rubric for the vision model (product identity, every label character, colour, contact shadow, light logic, scale, hands, garbled background text) and two human checks (the 1-second “is it a photo?” test and the 10-second close look). The verdict is <b>POST</b> if every hard check passes, <b>FIX</b> if only soft issues remain (it names the follow-up edit), <b>REGENERATE</b> on any hard failure. Fix one thing per follow-up edit, always starting from the original product photo.</p>',
          tip: 'This is a <b>permission gate</b> in disguise: nothing is posted until a rubric says POST. The agent proposes; a checklist decides. The same shape works for code review bots, invoice matching, anything where a wrong output is expensive.',
        },
        {
          h: 'Limits, open questions, and what to copy',
          p: '<p><b>Known limits:</b> jobs live in memory (a restart loses them); <code>cut_out_product</code> only handles plain backgrounds; reels are stills with Ken Burns moves, real AI video is planned through prompts for external tools; input limits of 60 MP per image, 40 MB per download, 1–4 candidates per call; Gemini runs candidates one after another, so <code>n=4</code> takes about 4× as long. <b>Open:</b> the package ships a <code>knowledge/</code> folder that is empty and has no README; model names are hard-coded in <code>providers/</code> and need re-checking when vendors change models.</p><p><b>Lessons for any MCP server you build:</b></p><ul><li><b>Split pure from side-effecting.</b> Free, offline planning tools can be called freely; the one tool that spends money is obvious by name and by group.</li><li><b>Long work becomes a job id plus a poll tool.</b> Design for the slowest client timeout you will meet (ChatGPT: ~60 s).</li><li><b>Stateless HTTP.</b> One server per request; anything that must persist goes in a store, not in the process.</li><li><b>Errors that are next steps.</b> “No API key — use build_image_prompt and paste into ChatGPT” keeps the model moving.</li><li><b>Descriptions steer order.</b> “Start here” on the brief tool; two prompts that walk the pipeline.</li><li><b>Inputs are a security surface.</b> Local-file access off by default remotely; SSRF guard on fetched URLs; body limits.</li><li><b>A QA tool as the gate.</b> Make the agent earn the word POST.</li></ul>',
        },
      ],
      gotchas: [
        'A tool that may take 2 minutes cannot block a tool call. Return a job id early and add a poll tool — or the client will time out and the model will retry, doubling your bill.',
        'In-memory job stores look fine on a laptop and break the first time the HTTP server restarts or scales to two instances.',
        'A stateless HTTP server means every request builds a fresh McpServer. Keep construction cheap and keep knowledge tables loaded once at module level.',
        'Remote clients must not get local filesystem reach by default. Make it an explicit opt-in flag, as this server does.',
        'Hard-coded vendor model names rot. Keep them in one file with a date comment, and plan the re-check.',
        'A QA rubric that the same model grades can be lenient on its own work. Mix code checks (measurements) with model checks, and keep the hard checks hard.',
      ],
      tryit: [
        { task: 'Clone the repo locally, build it, and run the inspector. List the 16 tools and sort them into planning / generation / imaging without reading the docs — from descriptions alone.', sol: `cd /Users/himanshu/instagram-image-mcp && npm install && npm run build
npx @modelcontextprotocol/inspector node dist/index.js
# Tools -> List. Planning: create_product_brief, build_image_prompt, plan_carousel, plan_reel, write_caption_kit, list_presets, studio_guide
# Generation: generate_product_image, get_generation_result
# Imaging: finish_for_platform, add_text_overlay, cut_out_product, composite_product, build_slideshow_reel, safe_zone_preview, review_image`, lang: 'sh' },
        { task: 'Without an API key, run the full planning flow in Claude Desktop for a product you know: brief → prompt → caption kit. Note which questions the brief tool asked you for.', sol: `# Add the server to claude_desktop_config.json with no OPENAI_API_KEY.
# Use the "product_post" prompt. The brief should ask for: exact label text, real size, missing photo angles.
# generate_product_image should return the "no key — use build_image_prompt + ChatGPT" error, and the flow continues.` },
        { task: 'Sketch (in a comment) how you would replace the in-memory job Map with Redis so two HTTP instances can share jobs. What changes in <code>generate_product_image</code> and <code>get_generation_result</code>?', sol: `// jobs.ts: Map -> Redis hash per job id with an EXPIRE of 3h.
// startJob: write {status:"running"} then run; on settle, HSET status/result/error.
// generate_product_image: unchanged interface; waits by polling Redis every 500 ms up to wait_seconds.
// get_generation_result: HGETALL job:<id>; unknown id -> isError "job not found or expired".
// Output files: already on disk under a shared volume or object storage; links unchanged.`, lang: 'ts' },
        { task: 'Write a <code>review_*</code> style QA tool for your own domain (a PR, an invoice, a report): 5 code checks, 5 model checks, and a POST / FIX / REGENERATE verdict rule.', sol: `# Example: review_pr
# code checks: tests pass, diff < 400 lines, no secrets in diff, lint clean, changelog touched
# model checks: description matches diff, no unrelated changes, error handling present, names clear, tests cover the change
# verdict: MERGE if all hard pass; FIX if only soft fail (name the fix); REWORK on any hard failure`, lang: 'text' },
      ],
      quiz: [
        { q: 'Why does <code>generate_product_image</code> sometimes return a <code>job_id</code> instead of images?', opts: ['The server crashed', 'Generation can take ~2 minutes but ChatGPT tool calls time out at ~60 s, so it returns early and the model polls', 'To save money', 'Because stdio cannot return images'], a: 1, why: 'Long work is handed back as a job id plus a poll tool, sized to the slowest client timeout.' },
        { q: 'Which tool group costs money?', opts: ['Planning', 'Generation', 'Imaging', 'All of them'], a: 1, why: 'Only generate_product_image calls an external API. Planning is offline; imaging is local.' },
        { q: 'Why is the HTTP server stateless (a fresh server per POST)?', opts: ['Node cannot keep state', 'ChatGPT does not keep MCP sessions, and stateless scales', 'To use less memory', 'Because of zod'], a: 1, why: 'A fresh McpServer per request fits clients without sessions and avoids per-process state.' },
        { q: 'What does the <code>composite</code> mode guarantee?', opts: ['Faster generation', 'Pixel-perfect label: real product pixels are pasted into a generated empty scene', 'No shadows', 'Video output'], a: 1, why: 'The product is cut out of the real photo and placed on the plate with contact and cast shadows.' },
        { q: 'What is the biggest known limit of the job system?', opts: ['Jobs are too fast', 'Jobs live in an in-memory Map: lost on restart, not shared across instances', 'Jobs cost extra', 'Jobs need Python'], a: 1, why: 'The project lists a persistent store as an open item for multi-instance HTTP deployments.' },
        { q: 'Why is local-file access off by default in HTTP mode?', opts: ['Files are slow', 'A remote client must not be able to make the server read arbitrary local paths', 'HTTP cannot send files', 'It is a bug'], a: 1, why: 'Inputs are a security surface; remote reach into the local filesystem is opt-in only.' },
      ],
      keywords: ['job_id', 'background job', 'stateless HTTP', 'pure tools', 'side effects', 'provenance', 'composite', 'QA rubric', 'SSRF guard', 'Host allowlist', 'resource', 'prompt'],
      docs: [
        ['Model Context Protocol', 'https://modelcontextprotocol.io/'],
        ['MCP TypeScript SDK', 'https://github.com/modelcontextprotocol/typescript-sdk'],
      ],
      related: ['what-is-mcp', 'build-mcp-server', 'permission-gate', 'egress-control', 'tool-design'],
    },

  ]);
})(window.SD);
