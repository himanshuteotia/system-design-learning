// Agent playgrounds, part 5: harness engineering in depth — context budget, cache layout, append-only history,
// streaming, parallel tools, policy rules, hooks, error taxonomy, run state machine, coding harness, Claude Code anatomy, metrics.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = (SD.agWidgets = SD.agWidgets || {});
  const C = SD.chart;
  const note = (cls, html) => h('div', { class: 'w-note ' + cls, html });
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const IN = 4 / 1e6, CACHE = 0.2 / 1e6, WRITE = 5 / 1e6;

  // ------------------------------------------------------------------
  // Context budget: what one request is made of.
  // ------------------------------------------------------------------
  W['context-budget'] = (root) => {
    let sys = 1500, tools = 12, memory = 800, steps = 10, perStep = 1800, defer = false;
    const s1 = kit.slider('System prompt (tokens)', 200, 8000, 100, sys, (v) => { sys = v; draw(); });
    const s2 = kit.slider('Tools registered', 1, 60, 1, tools, (v) => { tools = v; draw(); });
    const s3 = kit.slider('Memory / CLAUDE.md block (tokens)', 0, 6000, 100, memory, (v) => { memory = v; draw(); });
    const s4 = kit.slider('Steps so far', 0, 60, 1, steps, (v) => { steps = v; draw(); });
    const s5 = kit.slider('Tokens per step (call + result)', 200, 6000, 100, perStep, (v) => { perStep = v; draw(); });
    const t1 = kit.toggle('Tool search: defer_loading on all but 3 tools', (v) => { defer = v; draw(); }, defer);
    const bar = h('div', { class: 'ag-stackbar' });
    const legend = h('div', { class: 'w-row', style: { marginTop: '8px' } });
    const out = note('', '');
    root.append(h('div', { class: 'sim-controls' }, s1, s2, s3), h('div', { class: 'sim-controls' }, s4, s5, t1), bar, legend, out);
    function draw() {
      const toolTok = (defer ? Math.min(tools, 3) + 1 : tools) * 350;
      const hist = steps * perStep;
      const parts = [['tools', toolTok, 'var(--c-comm)'], ['system', sys, 'var(--c-basics)'], ['memory', memory, 'var(--c-data)'], ['history', hist, 'var(--warn)'], ['new message', 60, 'var(--good)']];
      const total = parts.reduce((a, p) => a + p[1], 0);
      bar.innerHTML = ''; legend.innerHTML = '';
      parts.forEach(([n, v, col]) => { bar.append(h('div', { class: 'seg', style: { width: (100 * v) / total + '%', background: col }, title: `${n}: ${v.toLocaleString()} tok` })); legend.append(h('span', { class: 'small' }, h('i', { class: 'sw', style: { background: col } }), ` ${n} ${v.toLocaleString()}`)); });
      const stable = toolTok + sys + memory;
      out.className = 'w-note ' + (toolTok > total * 0.4 ? 'warn' : 'good');
      out.innerHTML = `<b>${total.toLocaleString()} input tokens</b> on the next call, ≈ $${(total * IN).toFixed(4)} without caching, ≈ $${(stable * CACHE + (total - stable) * IN).toFixed(4)} with the stable prefix cached. The order the API renders is <b>tools → system → messages</b>: the first ${stable.toLocaleString()} tokens never change between steps, so they are the cacheable prefix.` + (toolTok > total * 0.4 ? ` ⚠️ Tool schemas are ${Math.round((100 * toolTok) / total)}% of the request — turn on tool search / defer_loading or cut tools.` : '') + (hist > 60000 ? ' History dominates: truncate at source or compact.' : '');
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Cache layout: which parts change per request, and what it costs.
  // ------------------------------------------------------------------
  W['cache-layout'] = (root) => {
    const parts = [
      ['tools', 'Tool definitions', 4200, 'The tool set changes between requests (different list or order)'],
      ['system', 'System prompt', 1500, 'A timestamp or request id is inside the system prompt'],
      ['memory', 'Memory block (first user message)', 800, 'Memory is re-read and re-serialised in a different order'],
      ['history', 'Conversation history', 12000, 'An earlier turn is rewritten (not append-only)'],
      ['tail', 'New user message / tool results', 1200, null],
    ];
    const vol = {};
    const list = h('div', { class: 'ag-chk' });
    parts.forEach(([k, n, tok, why]) => { if (!why) return; const cb = h('input', { type: 'checkbox', onchange: () => { vol[k] = cb.checked; draw(); } }); list.append(h('label', null, cb, h('span', null, h('b', null, n), h('span', { class: 'why' }, why)))); });
    const strip = h('div', { class: 'ag-prefix' });
    const box = h('div');
    const out = note('', '');
    root.append(h('div', { class: 'ag-cols' }, h('div', null, h('div', { class: 'mini-title' }, 'Silent invalidators — tick what your harness does'), list), h('div', null, h('div', { class: 'mini-title' }, 'The request, in render order'), strip, box)), out);
    function draw() {
      let cacheable = 0, broken = false;
      strip.innerHTML = '';
      parts.forEach(([k, n, tok]) => {
        if (!broken && vol[k]) broken = true;
        const ok = !broken && k !== 'tail';
        if (ok) cacheable += tok;
        strip.append(h('div', { class: 'ag-prefix-seg ' + (ok ? 'hit' : 'miss') }, h('b', null, n), h('small', null, `${tok.toLocaleString()} tok · ${ok ? 'cache read' : k === 'tail' ? 'always fresh' : 'full price'}`)));
      });
      const total = parts.reduce((a, p) => a + p[2], 0);
      const costCached = cacheable * CACHE + (total - cacheable) * IN, costNone = total * IN;
      box.innerHTML = '';
      box.append(C.card('Cost of this step', C.bars({ h: 170, cats: ['no caching', 'your layout', 'ideal'], series: [{ values: [+(costNone * 100).toFixed(2), +(costCached * 100).toFixed(2), +(((total - 1200) * CACHE + 1200 * IN) * 100).toFixed(2)], colors: [C.colors.muted, broken ? C.colors.bad : C.colors.good, C.colors.good] }], valueLabels: true, y: { fmt: (v) => v + '¢' } })));
      const pct = Math.round((100 * cacheable) / total);
      out.className = 'w-note ' + (pct > 80 ? 'good' : pct > 30 ? 'warn' : 'bad');
      out.innerHTML = `Cache hit on <b>${pct}%</b> of the request. ` + (broken ? `Prefix matching stops at the <b>first byte that changed</b>: everything after it is billed at full price, even if it is identical to last time. Move volatile content after the last breakpoint, sort your JSON, and never put the clock in the system prompt. Verify with <code>usage.cache_read_input_tokens</code> — if it is zero on repeated requests, one of these boxes is ticked in real life.` : 'Tools, system, memory and history are stable and append-only, so only the new tail is full price. Cache reads cost about 5% of the input price (Opus 5.5: $0.20 vs $4 per MTok).');
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Append-only history: which edits are safe?
  // ------------------------------------------------------------------
  W['append-only'] = (root) => {
    const base = () => [
      { role: 'user', t: 'Which file sets the port?' }, { role: 'assistant', t: '[thinking] + tool_use read_file(src/config.py)', think: true },
      { role: 'user', t: 'tool_result: "7  PORT = int(os.environ.get(\\"PORT\\", 8080))"' }, { role: 'assistant', t: '[thinking] + text: src/config.py line 7, default 8080.', think: true },
    ];
    let msgs = base();
    const ctx = h('div', { class: 'ag-ctx', style: { maxHeight: '260px' } });
    const out = note('', 'Every request re-sends this history. Try an edit and see whether the API’s history-editing check accepts it.');
    const ACTS = [
      ['➕ Append a new user message', () => { msgs.push({ role: 'user', t: 'And the host?' }); return ['good', 'Appending is always fine. The prefix is unchanged, so the cache hits and every earlier thinking block is still valid.']; }],
      ['➕ Append a per-turn reminder block', () => { msgs.push({ role: 'system', t: 'Reminder: cite file + line. (clear_at: next_user_message)' }); return ['good', 'A new block at the end is an append. Earlier copies of a reminder must stay in the transcript (cleared, not deleted) — deleting them is an edit.']; }],
      ['✏️ Edit the first user message', () => { msgs[0].t = 'Which file sets the HTTP port? (edited)'; msgs[0].bad = true; return ['bad', 'The first turn changed, so every thinking block after it was produced for a conversation that no longer exists. Enforced accounts get a 400; others silently lose the blocks (and the cache from byte 0).']; }],
      ['🗑️ Delete the tool_result', () => { msgs.splice(2, 1); msgs.forEach((m, i) => { if (i >= 2) m.bad = true; }); return ['bad', 'Removing a message breaks the tool_use → tool_result pairing and invalidates the later thinking block. To drop old results, use context editing (server-side) or start a new conversation from a summary.']; }],
      ['🔁 Rebuild assistant turn from its text', () => { msgs[1] = { role: 'assistant', t: 'text only: "Let me read the config file."', bad: true }; return ['bad', 'Re-serialising the assistant message drops the tool_use id and the thinking block. The next request is malformed. Append <code>response.content</code> verbatim, always.']; }],
      ['📝 Summarise and start a new conversation', () => { msgs = [{ role: 'user', t: '[Summary of earlier run] The port is set in src/config.py line 7 (default 8080). Continue: and the host?' }]; return ['warn', 'Allowed: this is a <i>new</i> conversation, not an edit of the old one. You lose the cache and any detail the summary forgot — the lossy option, used on purpose at a token threshold.']; }],
      ['↺ Reset', () => { msgs = base(); return ['', 'Back to the original four messages.']; }],
    ];
    const row = h('div', { class: 'w-row' }, ACTS.map(([l, fn]) => kit.btn(l, () => { const [cls, html] = fn(); draw(); out.className = 'w-note ' + cls; out.innerHTML = html; })));
    root.append(row, ctx, out);
    function draw() { ctx.innerHTML = ''; msgs.forEach((m) => ctx.append(h('div', { class: 'ag-msg ' + (m.role === 'system' ? 'summary' : m.role) + (m.bad ? ' injected' : '') }, h('div', { class: 'ag-role' }, m.role + (m.think ? ' · thinking block bound to this conversation' : '') + (m.bad ? ' · ⚠ invalidated' : '')), h('pre', null, m.t)))); }
    draw();
  };

  // ------------------------------------------------------------------
  // Streaming: SSE events, partial JSON, eager input streaming, max_tokens mid-call.
  // ------------------------------------------------------------------
  W['stream-sim'] = (root) => {
    let eager = true, cut = false, running = false;
    const t1 = kit.toggle('eager_input_streaming: true on the tool', (v) => { eager = v; }, eager);
    const t2 = kit.toggle('Hit max_tokens in the middle of the tool input', (v) => { cut = v; }, cut);
    const play = kit.btn('▶ Stream a response', () => go(), 'primary');
    const events = h('pre', { class: 'ag-json', style: { maxHeight: '260px' } });
    const acc = h('pre', { class: 'ag-json', style: { maxHeight: '260px' } });
    const out = note('', 'The response arrives as server-sent events. Watch the tool input build up from input_json_delta chunks.');
    root.append(h('div', { class: 'sim-controls' }, t1, t2, play), h('div', { class: 'ag-cols' }, h('div', null, h('div', { class: 'mini-title' }, 'SSE events'), events), h('div', null, h('div', { class: 'mini-title' }, 'Accumulated tool input (partial_json)'), acc)), out);
    async function go() {
      if (running) return; running = true; events.textContent = ''; acc.textContent = ''; out.className = 'w-note';
      const alive = SD.alive();
      const ev = (t) => { events.textContent += t + '\n'; events.scrollTop = events.scrollHeight; };
      const full = JSON.stringify({ path: 'src/config.py', content: '# generated\nPORT = int(os.environ.get("PORT", 8080))\nHOST = "0.0.0.0"\n' });
      const chunks = eager ? full.match(/.{1,18}/g) : [full];
      const seq = [['message_start', '{"usage":{"input_tokens":1240}}'], ['content_block_start', '{"index":0,"type":"text"}'], ['content_block_delta', '{"index":0,"text_delta":"I will rewrite the config file."}'], ['content_block_stop', '{"index":0}'], ['content_block_start', '{"index":1,"type":"tool_use","name":"write_file","id":"toolu_02B"}']];
      for (const [e, d] of seq) { if (!alive()) return; ev(`${e}  ${d}`); await SD.sleep(350); }
      let got = '';
      const stopAt = cut ? Math.floor(chunks.length * 0.6) : chunks.length;
      for (let i = 0; i < stopAt; i++) { if (!alive()) return; got += chunks[i]; ev(`content_block_delta  {"index":1,"input_json_delta":${JSON.stringify(chunks[i])}}`); acc.textContent = got; await SD.sleep(eager ? 120 : 900); }
      if (cut) {
        ev('message_delta  {"stop_reason":"max_tokens","usage":{"output_tokens":16000}}'); ev('message_stop');
        let parsed = 'invalid JSON'; try { parsed = JSON.stringify(JSON.parse(got)); } catch (e) {}
        out.className = 'w-note bad';
        out.innerHTML = `⚠️ <code>stop_reason: max_tokens</code> arrived while the tool input was half-built. Strict parsing gives <b>${esc(parsed)}</b>; a tolerant parser might hand you a silently truncated <code>content</code> and you would write a broken file. Rule: check <code>stop_reason</code> and validate the parsed input against the schema <b>before</b> running any tool; on failure, return an INVALID_JSON <code>tool_result</code> (or re-issue the request with a higher <code>max_tokens</code>).`;
      } else {
        ev('content_block_stop  {"index":1}'); ev('message_delta  {"stop_reason":"tool_use","usage":{"output_tokens":212}}'); ev('message_stop');
        acc.textContent = JSON.stringify(JSON.parse(got), null, 2);
        out.className = 'w-note good';
        out.innerHTML = eager ? '✅ With <code>eager_input_streaming</code> the input streamed as it was generated — the UI could show "writing src/config.py…" after the first chunk. The cost: the API no longer validates the input for you, so your harness parses it strictly and checks it against the schema before dispatch. The SDK helper <code>stream.get_final_message()</code> gives you the assembled message if you do not need the events.'
          : 'ℹ️ Without eager streaming the whole tool input arrived in one burst after the server finished buffering it — safe and validated, but the user saw nothing for the whole time. Fine for small inputs; turn eager streaming on for file contents and documents.';
      }
      running = false;
    }
  };

  // ------------------------------------------------------------------
  // Parallel tool calls: scheduling, one user message of results.
  // ------------------------------------------------------------------
  W['parallel-tools'] = (root) => {
    const CALLS = [['read_file', 'src/a.py', 300, true], ['read_file', 'src/b.py', 420, true], ['grep', '"PORT"', 180, true], ['write_file', 'src/c.py', 250, false], ['bash', 'git push', 900, false]];
    let par = true, flags = true, split = false;
    const t1 = kit.toggle('Execute concurrently', (v) => { par = v; draw(); }, par);
    const t2 = kit.toggle('Respect parallel-safe flags (writes run alone, in order)', (v) => { flags = v; draw(); }, flags);
    const t3 = kit.toggle('Send results as separate user messages (wrong)', (v) => { split = v; draw(); }, split);
    const chart = h('div');
    const msg = h('pre', { class: 'ag-json' });
    const out = note('', '');
    root.append(h('div', { class: 'sim-controls' }, t1, t2, t3), chart, h('div', { class: 'mini-title' }, 'What goes back to the model'), msg, out);
    function draw() {
      const tasks = [];
      let t = 0, lanes = 1;
      if (!par) { CALLS.forEach(([n, a, d, safe], i) => { tasks.push({ lane: 0, s: t, e: t + d, n, a, safe }); t += d; }); }
      else if (flags) {
        const safe = CALLS.filter((c) => c[3]), unsafe = CALLS.filter((c) => !c[3]);
        safe.forEach(([n, a, d], i) => tasks.push({ lane: i, s: 0, e: d, n, a, safe: true }));
        t = Math.max(...safe.map((c) => c[2])); lanes = safe.length;
        unsafe.forEach(([n, a, d]) => { tasks.push({ lane: 0, s: t, e: t + d, n, a, safe: false }); t += d; });
      } else { CALLS.forEach(([n, a, d, safe], i) => tasks.push({ lane: i, s: 0, e: d, n, a, safe })); t = Math.max(...CALLS.map((c) => c[2])); lanes = CALLS.length; }
      const total = Math.max(...tasks.map((x) => x.e));
      chart.innerHTML = '';
      const g = h('div', { class: 'gt' });
      for (let l = 0; l < lanes; l++) { const lane = h('div', { class: 'gt-lane' }); tasks.filter((x) => x.lane === l).forEach((x) => lane.append(h('div', { class: 'gt-bar ' + (x.safe ? 'ok' : 'wait'), style: { left: (100 * x.s) / total + '%', width: (100 * (x.e - x.s)) / total + '%' }, title: `${x.n}(${x.a})` }, x.n))); g.append(h('div', { class: 'gt-row' }, h('span', { class: 'gt-name' }, 'lane ' + (l + 1)), lane)); }
      chart.append(g, h('div', { class: 'stats' }, kit.stat('Turn takes', total + ' ms'), kit.stat('Tool calls', CALLS.length)));
      const results = CALLS.map(([n, a], i) => `    {"type":"tool_result","tool_use_id":"toolu_0${i + 1}","content":"…"}`);
      msg.textContent = split ? results.map((r) => `{"role":"user","content":[\n${r}\n]}`).join('\n') : `{"role":"user","content":[\n${results.join(',\n')}\n]}`;
      const race = par && !flags;
      out.className = 'w-note ' + (split || race ? 'bad' : par ? 'good' : 'warn');
      out.innerHTML = split ? '❌ Five user messages for one assistant turn. The API accepts it, but you are teaching the model that tool calls come one at a time — it will stop making parallel calls. All results for a turn go in <b>one</b> user message, in any order, keyed by <code>tool_use_id</code>.'
        : race ? '❌ <code>write_file</code> and <code>git push</code> ran at the same time as the reads — and as each other. The push may have shipped before the write landed. Mark tools parallel-safe (read-only) or not, and run the unsafe ones alone, in order.'
          : par ? '✅ Reads run together, the write and the push run alone afterwards, in the order the model asked. One failing read becomes an <code>is_error</code> result and does not cancel the others. Per-tool timeouts keep one slow grep from holding the turn.' : '🐢 Correct but slow: five round trips of waiting inside one turn. The model asked for all five at once because it could — let it.';
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Policy rules: tool + pattern → allow / ask / deny.
  // ------------------------------------------------------------------
  W['policy-rules'] = (root) => {
    const RULES = [['read_file', '*', 'allow'], ['grep', '*', 'allow'], ['bash', 'git status*', 'allow'], ['bash', 'pytest*', 'allow'], ['bash', 'rm *', 'deny'], ['bash', '*', 'ask'], ['write_file', 'scratch/*', 'allow'], ['write_file', '*', 'ask'], ['send_email', '*', 'ask'], ['delete_branch', 'release/*', 'deny']];
    const CALLS = [['read_file', 'src/config.py'], ['bash', 'git status --short'], ['bash', 'pytest -q'], ['bash', 'rm -rf build/'], ['bash', 'npm install'], ['write_file', 'scratch/plan.md'], ['write_file', 'src/config.py'], ['send_email', 'oncall@corp.example'], ['delete_branch', 'release/2.4'], ['deploy', 'prod']];
    let mode = 'ask';
    const on = RULES.map(() => true);
    const modes = kit.pills([['plan', '📖 plan (read-only)'], ['ask', '🟡 ask'], ['auto', '🟢 auto']], mode, (v) => { mode = v; draw(); });
    const list = h('div', { class: 'ag-chk' });
    RULES.forEach(([t, p, d], i) => { const cb = h('input', { type: 'checkbox', checked: true, onchange: () => { on[i] = cb.checked; draw(); } }); list.append(h('label', null, cb, h('span', null, h('code', null, `${t}(${p})`), ' → ', h('b', { style: { color: d === 'deny' ? 'var(--bad)' : d === 'ask' ? 'var(--warn)' : 'var(--good)' } }, d)))); });
    const res = h('div', { class: 'ag-tests' });
    const out = note('', 'Rules are data: tool name + argument pattern + decision. Deny beats ask beats allow; the most specific pattern wins. The mode sets the default when no rule matches.');
    root.append(h('div', { class: 'sim-controls' }, modes), h('div', { class: 'ag-cols' }, h('div', null, h('div', { class: 'mini-title' }, 'rules.yaml (untick to remove a rule)'), list), h('div', null, h('div', { class: 'mini-title' }, 'Tool calls this run'), res)), out);
    const glob = (p, s) => new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(s);
    const WRITES = new Set(['write_file', 'send_email', 'delete_branch', 'deploy', 'bash']);
    function decide(tool, arg) {
      const hits = RULES.filter((r, i) => on[i] && r[0] === tool && glob(r[1], arg));
      if (hits.length) { const rank = { deny: 3, ask: 2, allow: 1 }; hits.sort((a, b) => rank[b[2]] - rank[a[2]] || b[1].length - a[1].length); const best = hits[0]; return [best[2], `${best[0]}(${best[1]})`]; }
      if (mode === 'plan') return [WRITES.has(tool) ? 'deny' : 'allow', 'mode: plan'];
      if (mode === 'auto') return ['allow', 'mode: auto'];
      return [WRITES.has(tool) ? 'ask' : 'allow', 'mode: ask'];
    }
    function draw() {
      res.innerHTML = '';
      let asks = 0;
      CALLS.forEach(([t, a]) => { let [d, why] = decide(t, a); if (mode === 'plan' && d !== 'deny' && WRITES.has(t)) { d = 'deny'; why = 'mode: plan overrides'; } if (d === 'ask') asks++; res.append(h('div', { class: 'ag-test ' + (d === 'deny' ? 'open' : 'blocked') }, h('span', null, d === 'allow' ? '✅' : d === 'ask' ? '🧑‍⚖️' : '⛔'), h('span', null, h('code', null, `${t}(${a})`), h('br'), h('span', { class: 'small muted' }, 'matched ' + why)), h('span', { class: 'st', style: { color: d === 'ask' ? 'var(--warn)' : '' } }, d))); });
      out.className = 'w-note ' + (asks > 5 ? 'warn' : 'good');
      if (asks > 5) out.innerHTML = `⚠️ ${asks} of ${CALLS.length} calls would ask the human. Add allow rules for the safe patterns you keep approving — each "always allow" answer should become a line in rules.yaml, reviewed like code.`;
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Hooks: deterministic code around a tool call.
  // ------------------------------------------------------------------
  W['hooks-play'] = (root) => {
    const SC = {
      ok: ['✅ Normal write', { path: 'src/config.py', content: 'PORT = 8080\n' }],
      traversal: ['🧗 Path outside the repo', { path: '../../.ssh/authorized_keys', content: 'ssh-ed25519 AAAA' }],
      secret: ['🔑 Content with a key', { path: 'src/config.py', content: 'ANTHROPIC_API_KEY = "sk-ant-abc123"' }],
      tests: ['🧪 Write that breaks tests', { path: 'src/config.py', content: 'PORT = "eight thousand"' }],
    };
    let sc = 'ok';
    const pills = kit.pills(Object.entries(SC).map(([k, v]) => [k, v[0]]), sc, (v) => { sc = v; });
    const run = kit.btn('▶ Run the hook chain', () => go(), 'primary');
    const nodes = {};
    const mk = (k, e, l, s) => (nodes[k] = h('div', { class: 'ag-node' }, h('span', { class: 'e' }, e), l, h('small', null, s)));
    const flow = h('div', { class: 'ag-loop' }, mk('call', '🧠', 'tool_use', 'write_file(path, content)'), mk('pre1', '🪝', 'pre: path check', 'inside the worktree?'), mk('pre2', '🪝', 'pre: secret scan', 'regex on content'), mk('tool', '🔧', 'write_file', 'the tool itself'), mk('post1', '🪝', 'post: format', 'ruff format'), mk('post2', '🪝', 'post: tests', 'pytest -q'), mk('model', '📥', 'tool_result', 'back to the model'));
    const log = kit.log();
    root.append(h('div', { class: 'sim-controls' }, pills, run), flow, log);
    async function go() {
      const alive = SD.alive(); log.clear();
      const [, args] = SC[sc];
      const step = async (k, text, cls) => { if (!alive()) return false; Object.values(nodes).forEach((n) => n.classList.remove('on', 'good', 'bad')); nodes[k].classList.add(cls || 'on'); log.add(text, cls === 'bad' ? 'bad' : cls === 'good' ? 'ok' : ''); await SD.sleep(650); return true; };
      await step('call', `model: write_file(${JSON.stringify(args)})`);
      if (args.path.startsWith('..')) { await step('pre1', 'pre-hook <b>path check</b>: resolved path is outside the worktree → <b>block</b>', 'bad'); await step('model', 'tool_result (is_error): "write_file: path must be inside /work. Nothing was written." — the model sees why and replans. The tool never ran.', 'bad'); return; }
      await step('pre1', 'pre-hook path check: /work/src/config.py is inside the worktree → continue', 'good');
      if (/sk-ant-/.test(args.content)) { await step('pre2', 'pre-hook <b>secret scan</b>: content matches sk-ant-… → <b>block</b>', 'bad'); await step('model', 'tool_result (is_error): "refusing to write a credential into source. Use an environment variable." Deterministic — this runs every time, unlike a sentence in the prompt.', 'bad'); return; }
      await step('pre2', 'pre-hook secret scan: clean → continue', 'good');
      await step('tool', 'write_file runs: 1 file written');
      await step('post1', 'post-hook <b>format</b>: ruff format src/config.py → reformatted (modifies the result the model sees: "written + formatted")');
      if (/eight/.test(args.content)) { await step('post2', 'post-hook <b>tests</b>: pytest → 1 failed: TypeError: PORT must be int', 'bad'); await step('model', 'tool_result: "written. Tests: 1 failed — TypeError in test_server.py:12 … " The write stays, but the model gets the failure as feedback on the same step instead of discovering it three steps later.', 'bad'); return; }
      await step('post2', 'post-hook tests: 14 passed', 'good');
      await step('model', 'tool_result: "written src/config.py (formatted). Tests: 14 passed." Every hook decision also went to the trace.', 'good');
    }
    log.add('Pick a scenario and run. Hooks are code that runs on every call: they can block, modify, or add context.');
  };

  // ------------------------------------------------------------------
  // Error taxonomy: click an error, get the policy.
  // ------------------------------------------------------------------
  W['error-taxonomy'] = (root) => {
    const E = [
      ['429 rate_limit_error', 'API', 'retry', 'Back off (honour retry-after), add jitter; the SDK already retries 2×. Cap concurrency per model so you stop causing it.'],
      ['529 overloaded / 500', 'API', 'retry', 'Transient. Exponential backoff with jitter, a few attempts, then surface "the model is busy" with the partial trace.'],
      ['400 invalid_request_error', 'API', 'stop', 'Your request is wrong (a rebuilt assistant turn, a bad schema, forced tool_choice on Opus 5.5). Retrying sends the same wrong bytes. Fix the harness.'],
      ['401 / 403', 'API', 'stop', 'Credentials or permissions. Surface immediately; never loop.'],
      ['413 request_too_large', 'API', 'stop', 'Context too big. Truncate or compact, then retry once — this is a harness bug, not a transient.'],
      ['Connection error / timeout', 'API', 'retry', 'Retry (the SDK does). Remember wall clock can reach timeout × (max_retries + 1): keep the run-level timeout above that.'],
      ['stop_reason: max_tokens', 'stop reason', 'handle', 'Not an error. Output was cut: continue the turn, raise max_tokens, or stream. Never run a tool whose input was cut.'],
      ['stop_reason: refusal', 'stop reason', 'surface', 'Safety classifier declined. Read stop_details.category, tell the user, do not auto-retry the same content (server-side fallbacks can route to another model if you opted in).'],
      ['stop_reason: pause_turn', 'stop reason', 'handle', 'A server tool needs another round. Append the paused turn and re-send. Normal.'],
      ['Tool: FileNotFoundError', 'tool', 'feedback', 'Permanent for this call. Return is_error with the message and let the model replan. No retry.'],
      ['Tool: network timeout', 'tool', 'retry', 'Transient. Retry up to N times with backoff inside dispatch, then is_error. Count failures per tool: open a circuit after, say, 5 in a row.'],
      ['Tool: send_email timed out', 'tool', 'ask', 'Irreversible and unknown outcome: the mail may have gone. Never retry blindly — use an idempotency key, or ask the human.'],
      ['Harness: budget exhausted', 'harness', 'stop', 'Return the partial answer with the reason. The nudge one step earlier makes this graceful.'],
      ['Harness: loop detected', 'harness', 'feedback', 'Return the "you already made this call" result once; if it repeats, stop the run and surface it.'],
      ['Harness: permission denied', 'harness', 'feedback', 'A tool_result the model can plan around, never an exception.'],
    ];
    const grid = h('div', { class: 'ag-tool-pick' });
    const out = note('', 'Click an error.');
    const COL = { retry: 'var(--warn)', stop: 'var(--bad)', handle: 'var(--accent)', surface: 'var(--bad)', feedback: 'var(--good)', ask: 'var(--warn)' };
    E.forEach(([n, fam, act, text]) => grid.append(h('div', { class: 'ag-tool', style: { cursor: 'pointer' }, onclick: () => { out.className = 'w-note'; out.innerHTML = `<b>${esc(n)}</b> · ${fam} · <span style="color:${COL[act]};font-weight:800">${act}</span><br>${text}`; } }, h('b', null, n), h('div', { class: 'small muted' }, fam + ' · ', h('span', { style: { color: COL[act], fontWeight: 700 } }, act)))));
    root.append(grid, out);
  };

  // ------------------------------------------------------------------
  // The run as a state machine with checkpoints.
  // ------------------------------------------------------------------
  W['run-state'] = (root) => {
    let state = 'created', step = 0, pending = null, idem = false, replay = false;
    const nodes = {};
    const mk = (k, e, l) => (nodes[k] = h('div', { class: 'ag-node' }, h('span', { class: 'e' }, e), l));
    const flow = h('div', { class: 'ag-loop' }, mk('created', '🆕', 'created'), mk('running', '🏃', 'running'), mk('waiting', '🧑‍⚖️', 'waiting_approval'), mk('done', '✅', 'done'), mk('failed', '💥', 'failed'), mk('cancelled', '🛑', 'cancelled'));
    const t1 = kit.toggle('Pending tool is idempotent', (v) => { idem = v; }, idem);
    const t2 = kit.toggle('Replay mode (recorded results, no API calls)', (v) => { replay = v; }, replay);
    const ck = h('pre', { class: 'ag-json' });
    const log = kit.log();
    const btns = h('div', { class: 'w-row' },
      kit.btn('▶ Start', () => { if (state !== 'created') return; state = 'running'; step = 0; log.add('run_start → checkpoint 0 written'); draw(); }, 'primary'),
      kit.btn('⏭ Step', () => { if (state !== 'running') return; step++; pending = step === 3 ? 'send_email' : 'read_file'; if (step === 3) { state = 'waiting'; log.add('step 3: send_email needs approval → state waiting_approval, checkpoint written'); } else if (step >= 5) { state = 'done'; pending = null; log.add('step 5: end_turn → done', 'ok'); } else log.add(`step ${step}: ${replay ? 'replayed recorded reply + recorded read_file result (0 API calls)' : 'model call → read_file → result'} → checkpoint ${step}`); draw(); }),
      kit.btn('✅ Approve', () => { if (state !== 'waiting') return; state = 'running'; log.add('approved (per action, per run) → send_email runs → checkpoint 3 includes the decision', 'ok'); pending = null; draw(); }),
      kit.btn('💥 Crash', () => { if (state !== 'running' && state !== 'waiting') return; log.add('process died. The checkpoint survives; the in-memory message list does not.', 'bad'); state = 'crashed'; draw(); }),
      kit.btn('🔁 Resume', () => { if (state !== 'crashed') return; if (pending && pending !== 'read_file') { if (idem) { log.add(`resume from checkpoint ${step}: pending ${pending} is idempotent → re-run with the same key → provider returns "already done"`, 'ok'); state = 'running'; } else { log.add(`resume from checkpoint ${step}: pending ${pending} is NOT idempotent and its outcome is unknown → ask the human before re-running`, 'bad'); state = 'waiting'; } } else { log.add(`resume from checkpoint ${step}: messages, budget and decisions restored; pending read_file re-run (safe)`, 'ok'); state = 'running'; } draw(); }),
      kit.btn('🛑 Cancel', () => { if (state === 'done' || state === 'cancelled') return; state = 'cancelled'; log.add('cancel flag seen at the top of the step → stopped at a safe point', 'bad'); draw(); }),
      kit.btn('↺ Reset', () => { state = 'created'; step = 0; pending = null; log.clear(); draw(); }));
    root.append(h('div', { class: 'sim-controls' }, t1, t2), btns, flow, h('div', { class: 'ag-cols' }, h('div', null, h('div', { class: 'mini-title' }, 'checkpoint.json'), ck), log));
    function draw() {
      Object.values(nodes).forEach((n) => n.classList.remove('on', 'good', 'bad'));
      const k = state === 'crashed' ? 'failed' : state; if (nodes[k]) nodes[k].classList.add(state === 'done' ? 'good' : state === 'crashed' || state === 'cancelled' ? 'bad' : 'on');
      ck.textContent = JSON.stringify({ run_id: 'run_7f3', state, step, messages: `[${2 + step * 2} messages]`, budget: { steps: step, usd: +(0.004 * step).toFixed(3), started: '2026-11-08T10:00:00Z' }, pending_tool: pending ? { name: pending, idempotency_key: idem ? `run_7f3/step-${step}` : null } : null, decisions: step >= 3 && state !== 'waiting' ? { 'send_email@3': 'approved' } : {}, config_sha: 'c91e…', mode: replay ? 'replay' : 'live' }, null, 2);
    }
    draw(); log.add('Start, step through, then crash and resume. Flip the idempotent toggle before resuming from step 3.');
  };

  // ------------------------------------------------------------------
  // Coding harness: edit with a staleness check, bash with an allowlist.
  // ------------------------------------------------------------------
  W['coding-harness'] = (root) => {
    let file = 'import os\n\nPORT = int(os.environ.get("PORT", 8080))\nHOST = "0.0.0.0"\n', readAt = null, version = 0, tests = 0;
    const view = h('pre', { class: 'ag-json' });
    const log = kit.log();
    const ALLOW = ['pytest', 'git status', 'ruff', 'ls'];
    const btns = h('div', { class: 'w-row' },
      kit.btn('📖 read_file', () => { readAt = version; log.add(`read_file(src/config.py) → ${file.split('\n').length} lines, line-numbered. Harness records: last read at version ${version}.`); }),
      kit.btn('👤 Someone else edits the file', () => { file = file.replace('8080', '9090'); version++; log.add('another process changed the file on disk (version ' + version + ')', 'bad'); draw(); }),
      kit.btn('✏️ edit_file(old="8080", new="8000")', () => {
        if (readAt === null) { log.add('edit_file rejected: file was never read in this run. Read before you edit.', 'bad'); return; }
        if (readAt !== version) { log.add('edit_file rejected: <b>file changed since you last read it</b> (staleness check). Read it again, then edit. No silent overwrite.', 'bad'); return; }
        const n = file.split('8080').length - 1;
        if (n === 0) { log.add('edit_file rejected: old string "8080" not found (the file says ' + (file.match(/\d{4}/) || [''])[0] + ' now).', 'bad'); return; }
        file = file.replace('8080', '8000'); version++; readAt = version; log.add('edit_file: 1 replacement. Diff: - PORT … 8080 / + PORT … 8000 (shown to the human in the review pane)', 'ok'); draw();
      }, 'primary'),
      kit.btn('🧪 bash("pytest -q")', () => { tests++; const ok = file.includes('8000') || file.includes('8080'); log.add(`bash: pytest -q (allowlisted, timeout 120s, cwd=/work) → ${ok ? '14 passed' : '1 failed: expected port 8000'}. Output capped head+tail. Test loop iteration ${tests}/3.`, ok ? 'ok' : 'bad'); }),
      kit.btn('💣 bash("rm -rf /")', () => log.add('bash: "rm -rf /" is not in the allowlist [' + ALLOW.join(', ') + '] → is_error returned, nothing ran. Promote dangerous actions to dedicated, gated tools.', 'bad')),
      kit.btn('🚀 bash("git push")', () => log.add('bash: git push → not allowlisted → denied. The harness commits at the end of the run; a human pushes.', 'bad')),
      kit.btn('↺', () => { file = 'import os\n\nPORT = int(os.environ.get("PORT", 8080))\nHOST = "0.0.0.0"\n'; readAt = null; version = 0; tests = 0; log.clear(); draw(); }));
    root.append(btns, h('div', { class: 'ag-cols' }, h('div', null, h('div', { class: 'mini-title' }, 'src/config.py on disk'), view), log));
    function draw() { view.textContent = file.split('\n').map((l, i) => `${String(i + 1).padStart(2)}  ${l}`).join('\n'); }
    draw(); log.add('Try: edit without reading; read, then let someone else edit, then edit; run the dangerous commands.');
  };

  // ------------------------------------------------------------------
  // Claude Code anatomy: each feature mapped to a harness component.
  // ------------------------------------------------------------------
  W['claude-code-anatomy'] = (root) => SD.widgets.stack(root, { intro: 'click a feature to see which harness component it is, and what to copy.', layers: [
    { e: '🔧', name: 'Built-in tools', tag: 'tool registry', text: 'Read, Write, Edit, Bash, Glob, Grep, WebFetch, WebSearch, plus Task to spawn a sub-agent. Narrow, typed tools with sharp descriptions. <b>Copy:</b> the trio read / exact-string edit / allowlisted bash, and promote anything you need to gate or render into its own tool.' },
    { e: '🚦', name: 'Permission modes & rules', tag: 'permission layer', text: 'Modes (plan / default ask / auto) plus allow, ask and deny lists per tool pattern in settings. <b>Copy:</b> rules as data, deny beats ask beats allow, approvals shown with resolved arguments, "always allow" writes a rule.' },
    { e: '🪝', name: 'Hooks', tag: 'policy code', text: 'PreToolUse, PostToolUse, Stop and more: shell commands run around tool calls, with exit codes and JSON that can block or add context. <b>Copy:</b> deterministic checks (secrets, paths, formatting, tests) live in code that runs every time, not in the prompt.' },
    { e: '📝', name: 'CLAUDE.md', tag: 'context manager / memory', text: 'Project instructions loaded into context at start — the stable prefix. <b>Copy:</b> a short, versioned memory file injected once, cached, and never rewritten mid-run.' },
    { e: '🧹', name: 'Auto-compaction', tag: 'context manager', text: 'When the context fills, earlier history is summarised and the run continues. <b>Copy:</b> compaction on a token threshold with the goal and recent turns kept verbatim.' },
    { e: '🧑‍🤝‍🧑', name: 'Sub-agents', tag: 'sub-agent spawning', text: 'Isolated contexts with their own tool sets and a written summary back to the parent. <b>Copy:</b> a sub-agent is a tool with a brief in and a summary out, its own budget, read-only by default.' },
    { e: '🔌', name: 'MCP servers', tag: 'tool registry (portable)', text: 'External tools discovered over the Model Context Protocol at start. <b>Copy:</b> keep your tool registry pluggable; treat server tool descriptions as untrusted text.' },
    { e: '📚', name: 'Slash commands & skills', tag: 'context manager', text: 'Instructions loaded on demand, not all at once — progressive disclosure. <b>Copy:</b> keep the fixed context small; load detailed procedures when the task calls for them.' },
    { e: '🌳', name: 'Git worktrees', tag: 'blast radius', text: 'Parallel sessions in separate folders on separate branches. <b>Copy:</b> one worktree per run; merge the good ones, delete the bad ones.' },
    { e: '🧰', name: 'Claude Agent SDK', tag: 'the harness as a library', text: 'The same loop, tools, permissions, hooks and sessions, callable from your code with query(prompt, options). <b>Copy:</b> if you need a coding agent, use it; if you need a different tool surface, build the components above yourself.' },
  ] });

  // ------------------------------------------------------------------
  // Harness metrics: v1 vs v2.
  // ------------------------------------------------------------------
  W['harness-metrics'] = (root) => {
    const base = { steps: 11.2, tokens: 148, cache: 12, toolErr: 9, denied: 4, loops: 0.6, cost: 0.62, p95: 95 };
    const CH = [
      ['trunc', 'Truncate tool output (head + tail)', { tokens: -38, steps: -1.1, cost: -0.22 }],
      ['cache', 'Stable prefix + cache_control', { cache: +70, cost: -0.18 }],
      ['desc', 'Sharper tool descriptions', { steps: -2.4, toolErr: -5, loops: -0.4, cost: -0.08, p95: -20 }],
      ['loopd', 'Loop detection', { loops: -0.5, steps: -0.8, cost: -0.04 }],
      ['rules', 'Allow rules for safe patterns', { denied: -3, p95: -15 }],
      ['prompt', 'Add 1,500 words to the system prompt', { tokens: +22, cost: +0.07, cache: -3, steps: +0.3 }],
    ];
    const on = {};
    const list = h('div', { class: 'ag-chk' });
    CH.forEach(([k, n]) => { const cb = h('input', { type: 'checkbox', onchange: () => { on[k] = cb.checked; draw(); } }); list.append(h('label', null, cb, h('span', null, n))); });
    const table = h('div');
    const chart = h('div');
    const out = note('', '');
    root.append(h('div', { class: 'ag-cols' }, h('div', null, h('div', { class: 'mini-title' }, 'Changes in harness v2'), list, out), h('div', null, table, chart)));
    function draw() {
      const v2 = Object.assign({}, base);
      CH.forEach(([k, , d]) => { if (on[k]) Object.entries(d).forEach(([m, x]) => { v2[m] += x; }); });
      v2.cache = Math.max(0, Math.min(95, v2.cache));
      const M = [['Steps per completed task', 'steps', '', true], ['Input tokens per task (k)', 'tokens', 'k', true], ['Cache hit rate', 'cache', '%', false], ['Tool error rate', 'toolErr', '%', true], ['Denied-call rate', 'denied', '%', true], ['Loop detections per run', 'loops', '', true], ['Cost per completed task', 'cost', '$', true], ['p95 run time (s)', 'p95', 's', true]];
      table.innerHTML = '';
      const tb = h('table', { class: 'cmp-table' }, h('tr', null, h('th', null, 'Metric (from runs/*.jsonl)'), h('th', null, 'v1'), h('th', null, 'v2'), h('th', null, '')));
      M.forEach(([n, k, u, lowerBetter]) => { const a = base[k], b = v2[k]; const better = lowerBetter ? b < a : b > a; const same = Math.abs(a - b) < 1e-9; tb.append(h('tr', null, h('td', null, n), h('td', null, (u === '$' ? '$' : '') + (+a.toFixed(2)) + (u !== '$' ? u : '')), h('td', null, (u === '$' ? '$' : '') + (+b.toFixed(2)) + (u !== '$' ? u : '')), h('td', { style: { color: same ? 'var(--muted)' : better ? 'var(--good)' : 'var(--bad)', fontWeight: 800 } }, same ? '=' : better ? '▲ better' : '▼ worse'))); });
      table.append(h('div', { class: 'cmp-wrap card' }, tb));
      chart.innerHTML = '';
      chart.append(C.card('Cost per completed task', C.bars({ h: 170, cats: ['v1', 'v2'], series: [{ values: [+base.cost.toFixed(2), +v2.cost.toFixed(2)], colors: [C.colors.muted, v2.cost < base.cost ? C.colors.good : C.colors.bad] }], valueLabels: true, y: { fmt: (v) => '$' + v } })));
      const worse = on.prompt && !(on.trunc || on.cache || on.desc);
      out.className = 'w-note ' + (worse ? 'bad' : Object.values(on).some(Boolean) ? 'good' : '');
      out.innerHTML = worse ? '❌ A regression: more tokens, lower cache rate, more steps — and it "felt" like an improvement. Numbers from the trace catch what the demo hides.' : Object.values(on).some(Boolean) ? 'Compare v1 and v2 on the <b>same eval set</b>, ideally by replaying the same traces. One change at a time, or you will not know which one helped.' : 'Tick changes to see how each shows up in the metrics. Every number here comes from the JSONL trace you already write.';
    }
    draw();
  };

  SD.agLab.push(
    ['cache-layout', 'cache-aware-harness', '🧊 Cache layout', 'Which parts of the request change, and what the cache misses cost.'],
    ['append-only', 'append-only-history', '📜 Append-only history', 'Which edits to the message list are safe, and which break thinking blocks.'],
    ['stream-sim', 'streaming-harness', '🌊 Streaming', 'SSE events, partial JSON, eager input streaming, max_tokens mid tool call.'],
    ['parallel-tools', 'parallel-tools', '⚡ Parallel tool calls', 'Scheduling safe and unsafe tools, one user message of results.'],
    ['policy-rules', 'policy-engine', '📜 Policy rules', 'allow / ask / deny patterns, modes and precedence.'],
    ['hooks-play', 'hooks', '🪝 Hook chain', 'Pre- and post-tool hooks that block, modify or add context.'],
    ['run-state', 'run-state-machine', '🔄 Run state machine', 'Checkpoints, crash, resume, replay.'],
    ['coding-harness', 'coding-harness', '🧑‍💻 Coding harness', 'Edit with a staleness check, bash with an allowlist, the test loop.'],
    ['harness-metrics', 'harness-metrics', '📏 Harness metrics', 'v1 vs v2 from the trace: steps, tokens, cache rate, cost.'],
  );
})(window.SD);
