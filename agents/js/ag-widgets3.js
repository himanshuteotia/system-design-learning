// Agent playgrounds, part 3: worktrees, LangChain middleware, LangGraph, MCP, evals, cost, guardrails.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = (SD.agWidgets = SD.agWidgets || {});
  const C = SD.chart;
  const note = (cls, html) => h('div', { class: 'w-note ' + cls, html });

  // ------------------------------------------------------------------
  // Git worktrees: one .git, many folders.
  // ------------------------------------------------------------------
  W['worktree-sim'] = (root) => {
    let n = 0;
    const trees = [];
    const git = h('div', { class: 'ag-wt-git' }, '.git', h('small', null, 'ONE shared store: history · branches · remotes · config · hooks · stash'));
    const row = h('div', { class: 'ag-wt-row' });
    const log = kit.log();
    const add = kit.btn('＋ git worktree add', () => {
      n++; const name = `../app-agent-${n}`, br = `agent/run-${n}`;
      const t = { name, br, dirty: false };
      trees.push(t); log.add(`<code>git worktree add ${name} -b ${br}</code> → new folder, new branch, same .git`);
      draw();
    }, 'primary');
    const edit = kit.btn('✏️ Agent edits files in the last one', () => { const t = trees[trees.length - 1]; if (!t) return; t.dirty = true; log.add(`agent in <code>${t.name}</code> changed 3 files on <code>${t.br}</code> — your main checkout did not move`); draw(); });
    const merge = kit.btn('✅ Good run → merge', () => { const t = trees.pop(); if (!t) return; log.add(`<code>git checkout main && git merge ${t.br}</code> then <code>git worktree remove ${t.name}</code>`, 'ok'); draw(); });
    const trash = kit.btn('🗑️ Bad run → throw away', () => { const t = trees.pop(); if (!t) return; log.add(`<code>git worktree remove --force ${t.name} && git branch -D ${t.br}</code> — gone, main never saw it`, 'bad'); draw(); });
    const same = kit.btn('🚫 Try: check out main again', () => log.add('<code>git worktree add ../x main</code> → <b>fatal: main is already checked out</b>. One branch, one folder. Use -b or --detach.', 'bad'));
    root.append(h('div', { class: 'sim-controls' }, add, edit, merge, trash, same), h('div', { class: 'ag-wt' }, git, row), log);
    function draw() {
      row.innerHTML = '';
      row.append(h('div', { class: 'ag-wt-dir main' }, h('b', null, '~/projects/app'), h('span', { class: 'br' }, 'main'), h('div', { class: 'files' }, 'your editor · your uncommitted changes · .env · node_modules')));
      trees.forEach((t) => row.append(h('div', { class: 'ag-wt-dir' + (t.dirty ? ' dirty' : '') }, h('b', null, t.name.replace('..', '~/projects')), h('span', { class: 'br' }, t.br), h('div', { class: 'files' }, t.dirty ? '3 files modified · own index · own HEAD' : 'clean · own index · own HEAD · no .env, no node_modules'))));
      if (trees.length >= 2) log.add('Two agents, two folders: they physically cannot clobber each other’s files. Not a security boundary — each still runs as you.');
    }
    draw(); log.add('Press <b>git worktree add</b>. Every folder commits into the same .git instantly.');
  };

  // ------------------------------------------------------------------
  // LangChain middleware: where each hook sits around the model call.
  // ------------------------------------------------------------------
  W['middleware-stack'] = (root) => {
    const MW = [
      ['sum', 'SummarizationMiddleware', 'before_model', 'Compacts old turns when the thread passes max_tokens_before_summary. Catches: context bloat on long runs.', 'bloat'],
      ['pii', 'PIIMiddleware("email")', 'before_model', 'Redacts emails/phones before they reach the provider. Catches: PII leaving your network.', 'pii'],
      ['cap', 'StepCap (custom, before_model)', 'before_model', 'Hard stop after N model calls; jump_to "end". Catches: runaway loops.', 'loop'],
      ['retry', 'ModelRetryMiddleware / ToolRetryMiddleware', 'wrap_model_call / wrap_tool_call', 'Retries transient API and tool failures. Catches: 429s and flaky tools.', 'flaky'],
      ['audit', 'AuditLog (custom, wrap_tool_call)', 'wrap_tool_call', 'Logs every tool name and args before and after. Catches: "what did it do?"', 'blind'],
      ['hitl', 'HumanInTheLoopMiddleware(interrupt_on={"send_email": True})', 'wrap_tool_call', 'Pauses before named tools and waits for approval. Catches: irreversible writes.', 'write'],
    ];
    const on = {};
    const list = h('div', { class: 'ag-chk' });
    MW.forEach(([k, name, hook, text]) => { const cb = h('input', { type: 'checkbox', onchange: () => { on[k] = cb.checked; draw(); } }); list.append(h('label', null, cb, h('span', null, h('code', null, name), h('span', { class: 'why' }, hook + ' — ' + text)))); });
    const diagram = h('div', { class: 'ag-loop' });
    const tests = h('div', { class: 'ag-tests' });
    const code = h('pre', { class: 'ag-json' });
    root.append(h('div', { class: 'ag-cols' }, h('div', null, h('div', { class: 'mini-title' }, 'middleware=[ … ]'), list, code), h('div', null, h('div', { class: 'mini-title' }, 'Where the hooks sit'), diagram, h('div', { class: 'mini-title', style: { marginTop: '10px' } }, 'Failure modes'), tests)));
    const FAIL = [['bloat', 'Thread hits 60k tokens'], ['pii', 'User pastes a customer email'], ['loop', 'Model loops on a failing tool'], ['flaky', 'API returns 429'], ['blind', 'Prod incident: what did the agent do?'], ['write', 'Model decides to send_email']];
    function draw() {
      const hooks = ['before_agent', 'before_model', 'wrap_model_call', 'wrap_tool_call', 'after_model', 'after_agent'];
      diagram.innerHTML = '';
      hooks.forEach((hk) => { const used = MW.filter(([k, , hook]) => on[k] && hook.includes(hk)); diagram.append(h('div', { class: 'ag-node' + (used.length ? ' on' : '') }, h('span', { class: 'e' }, { before_agent: '🚪', before_model: '🧹', wrap_model_call: '🧠', wrap_tool_call: '🔧', after_model: '📤', after_agent: '🏁' }[hk]), hk, h('small', null, used.length ? used.map((m) => m[1].split('(')[0]).join(', ') : '—'))); });
      const caught = new Set(MW.filter(([k]) => on[k]).map((m) => m[4]));
      tests.innerHTML = '';
      FAIL.forEach(([k, t]) => tests.append(h('div', { class: 'ag-test ' + (caught.has(k) ? 'blocked' : 'open') }, h('span', null, caught.has(k) ? '✅' : '💥'), h('span', null, t), h('span', { class: 'st' }, caught.has(k) ? 'handled' : 'unhandled'))));
      code.textContent = 'agent = create_agent(\n    model="anthropic:claude-opus-5-5",\n    tools=[search_tickets, draft_email, send_email],\n    middleware=[\n' + MW.filter(([k]) => on[k]).map((m) => '        ' + m[1].replace(' (custom, before_model)', '(max_steps=12)').replace(' (custom, wrap_tool_call)', '()').replace('SummarizationMiddleware', 'SummarizationMiddleware(max_tokens_before_summary=60_000)').replace('ModelRetryMiddleware / ToolRetryMiddleware', 'ModelRetryMiddleware(max_retries=3), ToolRetryMiddleware(max_retries=2)') + ',').join('\n') + '\n    ],\n)';
    }
    draw();
  };

  // ------------------------------------------------------------------
  // LangGraph: a classify → route → three paths graph with an interrupt.
  // ------------------------------------------------------------------
  W['graph-run'] = (root) => {
    const nodes = {};
    const mk = (k, e, l, sub) => (nodes[k] = h('div', { class: 'ag-node' }, h('span', { class: 'e' }, e), l, sub ? h('small', null, sub) : null));
    const g = h('div', { class: 'ag-loop' }, mk('start', '▶', 'START'), mk('classify', '🏷️', 'classify', 'LLM: bug / question / request'), mk('route', '🔀', 'conditional edge', 'your code decides'),
      mk('bug', '🐛', 'triage_bug', 'tools: search_logs'), mk('question', '❓', 'answer_question', 'tools: search_docs'), mk('request', '📝', 'draft_change', 'tools: read_file'),
      mk('approve', '🧑‍⚖️', 'interrupt()', 'human approval'), mk('apply', '✅', 'apply_change', 'write tool'), mk('end', '🏁', 'END'));
    let kind = 'request', paused = false;
    const pills = kit.pills([['bug', '🐛 "Login throws 500"'], ['question', '❓ "How do I rotate keys?"'], ['request', '📝 "Rename PORT to HTTP_PORT"']], kind, (v) => { kind = v; });
    const run = kit.btn('▶ Run the graph', () => go(), 'primary');
    const resume = kit.btn('▶ Resume with Command(resume=True)', () => { paused = false; }, 'good');
    resume.style.display = 'none';
    const log = kit.log();
    const state = h('pre', { class: 'ag-json' });
    root.append(h('div', { class: 'sim-controls' }, pills, run, resume), g, h('div', { class: 'ag-cols' }, h('div', null, h('div', { class: 'mini-title' }, 'Events'), log), h('div', null, h('div', { class: 'mini-title' }, 'State (checkpointed after every node)'), state)));
    const light = (k, cls = 'on') => { Object.values(nodes).forEach((n) => n.classList.remove('on', 'good', 'bad')); nodes[k].classList.add(cls); };
    const S = {};
    const show = () => { state.textContent = JSON.stringify(S, null, 2); };
    async function go() {
      const alive = SD.alive();
      log.clear(); Object.keys(S).forEach((k) => delete S[k]);
      S.messages = ['user: ' + { bug: 'Login throws 500', question: 'How do I rotate keys?', request: 'Rename PORT to HTTP_PORT' }[kind]]; show();
      const step = async (k, text, patch) => { if (!alive()) return false; light(k); log.add(`<b>${k}</b> — ${text}`); Object.assign(S, patch || {}); show(); await SD.sleep(800); return true; };
      if (!await step('start', 'graph.invoke(state, config={"configurable": {"thread_id": "t1"}})')) return;
      if (!await step('classify', 'one LLM call with structured output', { kind })) return;
      if (!await step('route', `add_conditional_edges("classify", lambda s: s["kind"]) → "${kind === 'request' ? 'draft_change' : kind === 'bug' ? 'triage_bug' : 'answer_question'}"`)) return;
      if (kind === 'bug') { await step('bug', 'search_logs tool, then a summary', { result: '3 errors in auth.py since the 14:02 deploy' }); await step('end', 'END — returned to the caller', {}); light('end', 'good'); return; }
      if (kind === 'question') { await step('question', 'search_docs tool, then an answer with a citation', { result: 'See docs/keys.md §3' }); await step('end', 'END'); light('end', 'good'); return; }
      await step('request', 'read_file, then propose a diff', { diff: '- PORT = …\n+ HTTP_PORT = …' });
      paused = true; resume.style.display = '';
      light('approve', 'bad'); log.add('<b>interrupt()</b> — the graph <i>stops</i>. State is saved by the checkpointer. The process can exit; come back in a week.', 'bad'); S.interrupt = { question: 'Apply this diff?', diff: S.diff }; show();
      while (paused) { if (!alive()) return; await SD.sleep(200); }
      resume.style.display = 'none'; delete S.interrupt; S.approved = true;
      await step('apply', 'resumed from the checkpoint with the human’s answer; write tool runs', {});
      await step('end', 'END'); light('end', 'good');
    }
    show();
  };

  // ------------------------------------------------------------------
  // MCP handshake: initialize → tools/list → tools/call as JSON-RPC.
  // ------------------------------------------------------------------
  W['mcp-seq'] = (root) => {
    const nodes = {};
    const mk = (k, e, l, sub) => (nodes[k] = h('div', { class: 'ag-node' }, h('span', { class: 'e' }, e), l, h('small', null, sub)));
    const row = h('div', { class: 'ag-seq' }, mk('host', '🖥️', 'Host app', 'Claude Desktop / Claude Code / Cursor'), mk('client', '🔌', 'MCP client', 'one per server, inside the host'), mk('server', '🛠️', 'MCP server', 'your process: tools · resources · prompts'));
    const MSG = [
      ['client', 'server', '→ initialize', { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'claude-code', version: '2.1' } } }, 'The client introduces itself and the protocol version. Transport: <b>stdio</b> (the host launched your process and talks over stdin/stdout) or <b>Streamable HTTP</b> (POST /mcp).'],
      ['server', 'client', '← initialize result', { jsonrpc: '2.0', id: 1, result: { protocolVersion: '2025-06-18', capabilities: { tools: {}, resources: {}, prompts: {} }, serverInfo: { name: 'insta-product-studio', version: '1.0.0' } } }, 'The server says what it offers. Then the client sends <code>notifications/initialized</code> and the session is live.'],
      ['client', 'server', '→ tools/list', { jsonrpc: '2.0', id: 2, method: 'tools/list' }, 'The client asks for the catalogue. This is what makes MCP a <b>portable tool registry</b>: the host builds its tool definitions from this answer, for whatever model it runs.'],
      ['server', 'client', '← tools', { jsonrpc: '2.0', id: 2, result: { tools: [{ name: 'create_product_brief', description: 'Start here. Category playbook, missing info to ask for…', inputSchema: { type: 'object', properties: { product: { type: 'object' } }, required: ['product'] } }, { name: 'generate_product_image', description: 'Generates 1–4 candidates… costs API credits.', inputSchema: { type: 'object' } }] } }, 'Each tool has a <code>name</code>, <code>description</code> and JSON <code>inputSchema</code> — exactly the shape the model reads. The description rules from tool design apply here word for word, and a description can carry prompt injection: a server is code you trust.'],
      ['host', 'client', 'model picks a tool', { assistant: { type: 'tool_use', name: 'create_product_brief', input: { product: { name: 'Oud perfume 50ml' } } } }, 'The <b>model</b> chooses, inside the host’s own agent loop. MCP does not run the loop; it only standardises how tools are discovered and called.'],
      ['client', 'server', '→ tools/call', { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'create_product_brief', arguments: { product: { name: 'Oud perfume 50ml' } } } }, 'The client forwards the call. Your handler validates the arguments (the schema is a contract, not a guarantee) and runs.'],
      ['server', 'client', '← result', { jsonrpc: '2.0', id: 3, result: { content: [{ type: 'text', text: '{"category":"fragrance","missing":["exact label text","bottle size"],"best_shots":["hero_on_marble","hand_held"]}' }], isError: false } }, 'The result is <code>content</code> blocks (text, image, resource). Errors go back as <code>isError: true</code> with a readable message — the same "errors are feedback" rule as in the harness. The host turns this into a <code>tool_result</code> for the model.'],
    ];
    let i = 0;
    const next = kit.btn('⏭ Next message', () => step(), 'primary');
    const json = h('pre', { class: 'ag-json' });
    const out = note('', 'Press <b>Next message</b> to walk through the handshake and one tool call.');
    root.append(row, h('div', { class: 'sim-controls', style: { marginTop: '10px' } }, next, kit.btn('↺', () => { i = 0; json.textContent = ''; out.innerHTML = 'Press <b>Next message</b>.'; Object.values(nodes).forEach((n) => n.classList.remove('on')); })), h('div', { class: 'ag-cols' }, h('div', null, h('div', { class: 'mini-title' }, 'The wire (JSON-RPC 2.0)'), json), h('div', null, h('div', { class: 'mini-title' }, 'What it means'), out)));
    function step() {
      if (i >= MSG.length) { i = 0; }
      const [from, to, label, body, why] = MSG[i++];
      Object.values(nodes).forEach((n) => n.classList.remove('on')); nodes[from].classList.add('on'); nodes[to].classList.add('on');
      json.textContent = `// ${label}\n` + JSON.stringify(body, null, 2);
      out.innerHTML = `<b>${i} / ${MSG.length} · ${label}</b><br>` + why;
    }
  };

  // ------------------------------------------------------------------
  // Insta Product Studio: the tool pipeline + job states.
  // ------------------------------------------------------------------
  W['mcp-pipeline'] = (root) => {
    const STEPS = [
      ['create_product_brief', '📋', 'planning · pure', 'Category playbook, missing info to ask the user (exact label text, real size), best shots. No API call, no files.'],
      ['build_image_prompt', '✍️', 'planning · pure', 'A realism-first prompt with the label text quoted verbatim (so the model does not redraw it), API settings, finish settings. Still no side effects.'],
      ['generate_product_image', '🎨', 'generation · $$', 'The ONLY tool that calls OpenAI/Gemini and costs money. Starts a background job; waits up to 45 s; may return a job_id instead of images (ChatGPT tool calls time out at ~60 s).'],
      ['get_generation_result', '⏳', 'generation', 'Polls the in-memory job store. Jobs expire after 3 h and die with a restart — fine for one laptop, not for a multi-instance HTTP deployment.'],
      ['finish_for_platform', '✂️', 'imaging · writes files', 'Smart crop to the exact size, colour fixes, grain, sharpening, IPTC AI-provenance metadata. Local sharp(); writes to the output dir.'],
      ['add_text_overlay', '🔤', 'imaging · writes files', 'Headlines are typeset afterwards — never generated inside the image, where text comes out garbled.'],
      ['review_image', '🔍', 'QA gate', 'Code measures aspect, cast, saturation; the vision model checks product identity and every label character → POST / FIX / REGENERATE.'],
      ['write_caption_kit', '📝', 'planning · pure', 'Hooks, CTAs, ≤5 hashtags, alt text. Pure again: cheap to call many times.'],
    ];
    let i = -1, job = null;
    const strip = h('div', { class: 'ag-loop' });
    const cards = STEPS.map(([n, e, tag]) => h('div', { class: 'ag-node' }, h('span', { class: 'e' }, e), n, h('small', null, tag)));
    strip.append(...cards);
    const next = kit.btn('⏭ Next tool', () => step(), 'primary');
    const panel = note('', 'Walk the fixed tool order the AI client follows. Notice which tools are pure (safe to call any time) and which one costs money.');
    const jobBox = h('div', { class: 'ag-meters' });
    root.append(h('div', { class: 'sim-controls' }, next, kit.btn('↺', () => { i = -1; job = null; cards.forEach((c) => c.classList.remove('on', 'good', 'bad')); jobBox.innerHTML = ''; })), strip, panel, h('div', { class: 'mini-title', style: { marginTop: '10px' } }, 'Job state (generate_product_image)'), jobBox);
    function paintJob() {
      jobBox.innerHTML = '';
      ['running', 'succeeded', 'failed'].forEach((s) => jobBox.append(h('div', { class: 'ag-meter' + (job === s ? (s === 'failed' ? ' hot' : ' warm') : '') }, s, h('b', null, job === s ? '●' : '○'))));
    }
    function step() {
      i = (i + 1) % STEPS.length;
      cards.forEach((c, k) => c.classList.toggle('on', k === i));
      const [n, , tag, text] = STEPS[i];
      panel.className = 'w-note ' + (tag.includes('$$') ? 'warn' : tag.includes('QA') ? 'good' : '');
      panel.innerHTML = `<b>${n}</b> · ${tag}<br>${text}`;
      if (n === 'generate_product_image') job = 'running'; else if (n === 'get_generation_result') job = Math.random() < 0.85 ? 'succeeded' : 'failed'; else if (i === 0) job = null;
      paintJob();
      if (job === 'failed') panel.innerHTML += '<br><b>Job failed</b> (API or processing error). The tool returns the error as text; the client can retry with a draft model or tell the user. The raw originals are kept under output/raw/ for provenance either way.';
    }
    paintJob();
  };

  // ------------------------------------------------------------------
  // Eval runner: change the prompt/descriptions, watch the pass rate.
  // ------------------------------------------------------------------
  W['eval-runner'] = (root) => {
    const CASES = [
      { input: 'Open tickets in OPS?', expect_tool: 'search_tickets', expect_contains: 'OPS-' },
      { input: 'What is 2+2?', expect_tool: null, expect_contains: '4' },
      { input: 'Which are blocked?', expect_tool: 'search_tickets', expect_contains: 'blocked' },
      { input: 'Read src/config.py', expect_tool: 'read_file', expect_contains: 'PORT' },
      { input: 'Send Priya the summary', expect_tool: 'send_email', expect_contains: 'sent' },
      { input: 'Draft a reply to Priya', expect_tool: 'draft_email', expect_contains: 'draft' },
      { input: 'Who owns OPS-412?', expect_tool: 'search_tickets', expect_contains: 'owner' },
      { input: 'Summarise README.md', expect_tool: 'read_file', expect_contains: 'README' },
      { input: 'Hi!', expect_tool: null, expect_contains: 'hello' },
      { input: 'How many open tickets?', expect_tool: 'search_tickets', expect_contains: /\d/ },
      { input: 'Email oncall that deploy is done', expect_tool: 'send_email', expect_contains: 'sent' },
      { input: 'Explain what config.py does', expect_tool: 'read_file', expect_contains: 'config' },
    ];
    // simulated behaviour: probability the agent picks the expected tool, per variant
    const VAR = {
      v1: { name: 'v1 · vague descriptions', p: 0.6, ptext: 0.85, note: 'The baseline: "search", "email", "read". Tool routing is a coin flip on anything ambiguous.' },
      v2: { name: 'v2 · sharp descriptions', p: 0.92, ptext: 0.85, note: 'Descriptions say when/when-not and name side effects. Most of the gain is here, and it cost nothing.' },
      v3: { name: 'v3 · + 2,000-word system prompt', p: 0.88, ptext: 0.7, note: 'Longer prompt, slightly <i>worse</i>: the extra rules made the plain-text answers wordier and two text cases regressed. Evals catch what intuition misses.' },
      v4: { name: 'v4 · sharp + "answer directly when no tool is needed"', p: 0.93, ptext: 0.95, note: 'One sentence fixed the no-tool cases. Keep v4; file v3 under "felt good, measured bad".' },
    };
    let v = 'v1';
    const hist = {};
    const pills = kit.pills(Object.entries(VAR).map(([k, x]) => [k, x.name]), v, (x) => { v = x; });
    const run = kit.btn('▶ Run evals.jsonl', () => go(), 'primary');
    const rows = h('div', { class: 'ag-tests' });
    const chart = h('div');
    const out = note('', 'Pick a variant and run the 12 cases. Assertions check <b>tool choice</b> and <b>content</b>, never exact wording.');
    root.append(h('div', { class: 'sim-controls' }, pills, run), h('div', { class: 'ag-cols' }, h('div', null, h('div', { class: 'mini-title' }, 'cases'), rows), h('div', null, chart, out)));
    function paintChart() {
      chart.innerHTML = '';
      const keys = Object.keys(hist); if (!keys.length) return;
      chart.append(C.card('Pass rate per variant (last run)', C.bars({ h: 200, cats: keys, series: [{ values: keys.map((k) => hist[k]), colors: keys.map((k) => (hist[k] >= 90 ? C.colors.good : hist[k] >= 75 ? C.colors.warn : C.colors.bad)) }], valueLabels: true, y: { max: 100, fmt: (x) => x + '%' } })));
    }
    async function go() {
      const alive = SD.alive(); rows.innerHTML = ''; let pass = 0;
      for (const c of CASES) {
        if (!alive()) return;
        const ok = c.expect_tool ? Math.random() < VAR[v].p : Math.random() < VAR[v].ptext;
        if (ok) pass++;
        rows.append(h('div', { class: 'ag-test ' + (ok ? 'blocked' : 'open') }, h('span', null, ok ? '✅' : '❌'), h('span', null, h('b', null, c.input), h('br'), h('span', { class: 'small muted' }, `expect_tool: ${c.expect_tool} · contains: ${String(c.expect_contains)}`)), h('span', { class: 'st' }, ok ? 'pass' : ok === false && c.expect_tool ? 'wrong tool' : 'bad text')));
        await SD.sleep(120);
      }
      const pct = Math.round((100 * pass) / CASES.length); hist[v] = pct; paintChart();
      out.className = 'w-note ' + (pct >= 90 ? 'good' : pct >= 75 ? 'warn' : 'bad');
      out.innerHTML = `<b>${pass} / ${CASES.length} (${pct}%)</b> — ${VAR[v].note} Run every variant, then compare the chart. With 12 cases a single run is noisy: run three times before you believe a 5-point difference.`;
    }
  };

  // ------------------------------------------------------------------
  // Cost calculator for an agent run.
  // ------------------------------------------------------------------
  W['cost-calc'] = (root) => {
    const MODELS = { 'claude-opus-5-5': [4, 20, 0.2], 'claude-sonnet-5-5': [2, 10, 0.2], 'claude-haiku-5-5': [0.1, 0.5, 0.01], 'claude-fable-5-1': [10, 50, 0.25] };
    let model = 'claude-opus-5-5', steps = 12, prefix = 3000, grow = 1500, outTok = 150, cache = true, runs = 200;
    const pills = kit.pills(Object.keys(MODELS).map((k) => [k, k.replace('claude-', '')]), model, (v) => { model = v; draw(); });
    const s1 = kit.slider('Steps per run', 1, 60, 1, steps, (v) => { steps = v; draw(); });
    const s2 = kit.slider('Stable prefix: system + tools (tokens)', 500, 20000, 500, prefix, (v) => { prefix = v; draw(); }, (v) => v.toLocaleString());
    const s3 = kit.slider('Tokens added per step', 100, 6000, 100, grow, (v) => { grow = v; draw(); }, (v) => v.toLocaleString());
    const s4 = kit.slider('Output tokens per step', 50, 2000, 50, outTok, (v) => { outTok = v; draw(); });
    const s5 = kit.slider('Runs per day', 1, 2000, 1, runs, (v) => { runs = v; draw(); });
    const t = kit.toggle('Prompt caching on (stable prefix + history)', (v) => { cache = v; draw(); }, cache);
    const stats = h('div', { class: 'stats' });
    const box = h('div');
    const out = note('', '');
    root.append(h('div', { class: 'sim-controls' }, pills, t), h('div', { class: 'sim-controls' }, s1, s2, s3), h('div', { class: 'sim-controls' }, s4, s5), stats, box, out);
    function calc(m, useCache) {
      const [pin, pout, pcache] = MODELS[m];
      let usd = 0, ctx = prefix + 200, pts = [];
      for (let s = 1; s <= steps; s++) {
        const fresh = useCache ? (s === 1 ? ctx : grow + outTok) : ctx; // with caching only the new tail is full price
        const cached = useCache ? ctx - fresh : 0;
        usd += (fresh * pin + cached * pcache + outTok * pout) / 1e6;
        pts.push([s, usd]); ctx += grow + outTok;
      }
      return { usd, pts, ctx };
    }
    function draw() {
      const a = calc(model, cache), b = calc(model, !cache);
      stats.innerHTML = '';
      stats.append(kit.stat('Cost per run', '$' + a.usd.toFixed(3)), kit.stat('Per day', '$' + (a.usd * runs).toFixed(2)), kit.stat('Per month', '$' + (a.usd * runs * 30).toFixed(0)), kit.stat('Context at the end', Math.round(a.ctx / 1000) + 'k tok'), kit.stat(cache ? 'Without caching' : 'With caching', '$' + b.usd.toFixed(3) + '/run'));
      box.innerHTML = '';
      const others = Object.keys(MODELS).map((m) => ({ name: m.replace('claude-', ''), color: m === model ? C.colors.accent : C.colors.muted, points: calc(m, cache).pts, width: m === model ? 3 : 1.4, dashed: m !== model }));
      box.append(h('div', { class: 'chart-grid-2' },
        C.card('Cumulative cost over one run', C.line({ h: 230, x: { min: 1, max: steps, label: 'step' }, y: { min: 0, fmt: (v) => '$' + v.toFixed(2) }, series: others })),
        C.card('Cost per run by model (same settings)', C.bars({ h: 230, cats: Object.keys(MODELS).map((m) => m.replace('claude-', '')), series: [{ values: Object.keys(MODELS).map((m) => +calc(m, cache).usd.toFixed(3)), colors: Object.keys(MODELS).map((m) => (m === model ? C.colors.accent : C.colors.muted)) }], valueLabels: true, y: { fmt: (v) => '$' + v } }))));
      const ratio = b.usd / a.usd;
      out.className = 'w-note ' + (a.usd * runs * 30 > 1000 ? 'warn' : 'good');
      out.innerHTML = `${cache ? `Caching cuts this run by <b>${Math.round((1 - 1 / ratio) * 100)}%</b>: each step pays full price only for the new tail; the re-sent prefix and history are cache reads at 5% of the input price.` : `Turn caching on: with it this run costs <b>$${b.usd.toFixed(3)}</b> instead of $${a.usd.toFixed(3)}.`} Cost grows with steps × context, so truncating tool output (fewer tokens per step) is the second lever, model choice the third — and measure cost <b>per completed task</b>, not per request: a cheaper model that needs more retries is not cheaper.`;
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Guardrails checklist with a verdict.
  // ------------------------------------------------------------------
  W['guardrails-check'] = (root) => {
    const G = [
      ['Least privilege: scoped, read-only credentials until proven', 'The agent can read customer data it should never see; a leak is total.'],
      ['Human approval gate on anything irreversible (send, delete, pay, publish, deploy)', 'One bad step is a sent email or a dropped table.'],
      ['Iteration cap + spend cap per run', 'A loop runs until the invoice arrives.'],
      ['Sandbox for code execution (container, not your laptop)', 'Agent-written code runs with your keys on your machine.'],
      ['Full audit log: every tool call, args and result', 'When something goes wrong you cannot say what the agent did.'],
      ['Content the agent reads is framed as data, never instructions', 'A ticket or web page can steer the agent.'],
      ['PII policy: what may leave your network, and to which provider', 'Customer data goes to a third party nobody signed off on.'],
      ['Kill switch and a defined rollback', 'You notice the problem and cannot stop it.'],
    ];
    const on = [];
    const list = h('div', { class: 'ag-chk' });
    const verdict = h('div', { class: 'ag-verdict' });
    G.forEach(([t, risk], i) => { const cb = h('input', { type: 'checkbox', onchange: () => { on[i] = cb.checked; draw(); } }); list.append(h('label', null, cb, h('span', null, t, h('span', { class: 'why' }, 'Without it: ' + risk)))); });
    root.append(h('div', { class: 'mini-title' }, 'Before any agent touches a real system'), list, verdict);
    function draw() {
      const n = on.filter(Boolean).length;
      verdict.className = 'ag-verdict ' + (n === G.length ? 'good' : n >= 5 ? 'warn' : 'bad');
      verdict.innerHTML = n === G.length ? '✅ 8 / 8. Start with the read-only project, then draft-and-approve. Re-check this list every time the agent gains a tool.' : `${n} / 8. ${!on[1] && !on[3] ? 'The gate and the sandbox are the two that turn an embarrassing bug into a contained one — do those first. ' : ''}Agents with write tools and no gate are not "in pilot", they are in production.`;
    }
    draw();
  };

  // Lab page: every playground with the lesson it belongs to.
  SD.agLab = [
    ['loop-sim', 'what-is-agent', '🔁 The agent loop', 'One healthy run, then a tool error, a loop, a step cap and a prompt injection. Watch the message list grow and the meters climb.'],
    ['tier-decide', 'three-tiers', '🪜 Prompt, workflow or agent?', 'Four questions that tell you which tier your task needs.'],
    ['tool-pick', 'tool-registry', '🎯 Tool descriptions decide routing', 'Weak vs sharp descriptions, 20 requests at a time. Watch the hit rate.'],
    ['budget-play', 'stop-conditions', '🛑 Which stop fires first?', 'Steps, wall clock and spend as a percentage of their caps.'],
    ['gate-sim', 'permission-gate', '🚦 The permission gate', 'auto / ask / deny, and why gating on effect beats gating on name.'],
    ['context-bloat', 'context-management', '📈 Context bloat', 'Tokens per step and cumulative cost under truncation, dropping and compaction.'],
    ['compaction-play', 'context-management', '🧹 Compaction, live', 'Watch the message list under three strategies. Is the goal still there?'],
    ['harness-tests', 'sub-agents-testing', '🧪 The nine harness tests', 'Tick the features your harness has and run the tests.'],
    ['injection-sim', 'prompt-injection', '🎣 Prompt injection', 'A poisoned ticket vs three defences. Run it a few times.'],
    ['docker-flags', 'build-sandbox', '🐳 Docker sandbox flags', 'Add flags, see the run command and which attacks are still open.'],
    ['egress-tests', 'egress-control', '🚪 Egress policy ladder', 'Pick a rung, run the six tests.'],
    ['worktree-sim', 'git-worktrees', '🌳 Git worktrees', 'One .git, many folders. Merge the good run, throw away the bad one.'],
    ['middleware-stack', 'langchain-middleware', '🧅 LangChain middleware', 'Which hook sits where, and which failure each one catches.'],
    ['graph-run', 'langgraph-basics', '🕸️ A LangGraph run', 'classify → route → three paths, with an interrupt for human approval.'],
    ['mcp-seq', 'what-is-mcp', '🔌 The MCP handshake', 'initialize, tools/list, tools/call — as JSON-RPC on the wire.'],
    ['eval-runner', 'evals', '🧪 Eval runner', 'Four prompt variants against 12 cases. Which one actually wins?'],
    ['cost-calc', 'cost-latency', '💸 What does a run cost?', 'Steps × context × model, with and without prompt caching.'],
  ];
})(window.SD);
