// Agent playgrounds, part 4: workflow patterns, the memory ladder, vendor harnesses, multi-agent cost, production job flow.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = (SD.agWidgets = SD.agWidgets || {});
  const C = SD.chart;
  const note = (cls, html) => h('div', { class: 'w-note ' + cls, html });

  // ------------------------------------------------------------------
  // Five workflow patterns: pick one, watch the shape, read when to use it.
  // ------------------------------------------------------------------
  W['workflow-patterns'] = (root) => {
    const P = {
      chain: { name: '⛓️ Prompt chaining', nodes: [['📥', 'Input'], ['🧠', 'LLM 1', 'draft outline'], ['🚧', 'Gate', 'code checks it'], ['🧠', 'LLM 2', 'write from outline'], ['🧠', 'LLM 3', 'translate'], ['📤', 'Output']], path: [0, 1, 2, 3, 4, 5],
        when: 'The task splits cleanly into fixed steps and each step is easier than the whole. A programmatic <b>gate</b> between steps catches a bad intermediate result early.', ex: 'Write marketing copy → check it against a word list → translate it.', fail: 'Latency adds up: five calls is five round trips. If a step is not really needed, drop it.' },
      route: { name: '🔀 Routing', nodes: [['📥', 'Input'], ['🏷️', 'Classifier', 'LLM or rules'], ['🧠', 'Billing prompt'], ['🧠', 'Tech prompt'], ['🧠', 'Refund prompt'], ['📤', 'Output']], path: [0, 1, 3, 5],
        when: 'Inputs fall into a few categories that need different handling, and separating them stops one prompt from degrading another.', ex: 'Support tickets: billing, technical, refund — each with its own prompt and tools; easy questions to Haiku, hard ones to Opus.', fail: 'A wrong classification goes down the wrong path silently. Log the class and eval the classifier on its own.' },
      par: { name: '⚡ Parallelization', nodes: [['📥', 'Input'], ['🧠', 'Worker A', 'section 1'], ['🧠', 'Worker B', 'section 2'], ['🧠', 'Worker C', 'vote 3'], ['🧮', 'Aggregate', 'code merges / votes'], ['📤', 'Output']], path: [0, 1, 2, 3, 4, 5], par: [1, 2, 3],
        when: '<b>Sectioning</b>: independent parts can run at once. <b>Voting</b>: run the same question several times and take the majority for more confidence.', ex: 'Review a PR for security, performance and style in parallel; or ask three times "is this content unsafe?" and flag if any says yes.', fail: 'Costs N× tokens. Only worth it when the parts are truly independent or the decision is high-stakes.' },
      orch: { name: '🧑‍🏫 Orchestrator–workers', nodes: [['📥', 'Task'], ['🧠', 'Orchestrator', 'breaks it down'], ['🧠', 'Worker', 'file A'], ['🧠', 'Worker', 'file B'], ['🧠', 'Orchestrator', 'synthesises'], ['📤', 'Output']], path: [0, 1, 2, 3, 4, 5], par: [2, 3],
        when: 'You cannot predict the sub-tasks in advance — the orchestrator decides them from the input. Unlike parallelization, the branches are not fixed.', ex: 'A coding task that touches an unknown number of files; a research question that needs an unknown set of sources.', fail: 'The orchestrator is already half an agent. Keep workers narrow, and give the orchestrator a step cap.' },
      eval: { name: '🔁 Evaluator–optimizer', nodes: [['📥', 'Input'], ['🧠', 'Generator', 'draft'], ['🧑‍⚖️', 'Evaluator', 'scores + feedback'], ['❓', 'Good enough?'], ['🧠', 'Generator', 'revise'], ['📤', 'Output']], path: [0, 1, 2, 3, 4, 2, 3, 5],
        when: 'You have clear criteria, and feedback from a second LLM call measurably improves the result — like a human editor’s round.', ex: 'Literary translation with a critic pass; a search that keeps refining the query until the evaluator says the answer is complete.', fail: 'Infinite polishing. Cap the rounds (2–3) and make the evaluator strict about "done".' },
    };
    let cur = 'chain';
    const pills = kit.pills(Object.entries(P).map(([k, v]) => [k, v.name]), cur, (v) => { cur = v; draw(); });
    const play = kit.btn('▶ Play', () => run(), 'primary');
    const diagram = h('div', { class: 'ag-loop' });
    const out = note('', '');
    root.append(h('div', { class: 'sim-controls' }, pills, play), diagram, out);
    let nodes = [];
    function draw() {
      const p = P[cur];
      diagram.innerHTML = '';
      nodes = p.nodes.map(([e, l, s]) => h('div', { class: 'ag-node' }, h('span', { class: 'e' }, e), l, s ? h('small', null, s) : null));
      diagram.append(...nodes);
      out.className = 'w-note';
      out.innerHTML = `<b>When:</b> ${p.when}<br><b>Example:</b> ${p.ex}<br><b>Watch out:</b> ${p.fail}<br><span class="muted small">Control flow here is decided by <b>your code</b> — that is what makes it a workflow, not an agent.</span>`;
    }
    async function run() {
      const p = P[cur], alive = SD.alive();
      for (let i = 0; i < p.path.length; i++) {
        if (!alive()) return;
        nodes.forEach((n) => n.classList.remove('on', 'good'));
        const k = p.path[i];
        if (p.par && p.par.includes(k)) p.par.forEach((j) => nodes[j].classList.add('on'));
        else nodes[k].classList.add(i === p.path.length - 1 ? 'good' : 'on');
        await SD.sleep(p.par && p.par.includes(k) ? 900 : 600);
        if (p.par && p.par.includes(k)) i += p.par.length - 1;
      }
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Memory ladder: what you need decides how much machinery you need.
  // ------------------------------------------------------------------
  W['memory-ladder'] = (root) => {
    let facts = 40, fuzzy = false, multi = false, model = false;
    const s = kit.slider('Facts to remember', 5, 5000, 5, facts, (v) => { facts = v; draw(); }, (v) => v.toLocaleString());
    const t1 = kit.toggle('Need fuzzy search ("something about the Q3 budget")', (v) => { fuzzy = v; draw(); }, fuzzy);
    const t2 = kit.toggle('Shared by several agents / processes', (v) => { multi = v; draw(); }, multi);
    const t3 = kit.toggle('Let the model manage its own memory (memory tool)', (v) => { model = v; draw(); }, model);
    const rungs = h('div', { class: 'ag-rungs' });
    const RUNGS = [
      ['📝 A markdown file', 'read at start, append with save_note(); grep with search_notes()', 'Ten lines of code. You can read and fix it by hand. Good up to a few hundred facts.'],
      ['🗃️ A SQLite / Postgres table', 'rows with a key, text, tags, updated_at; keyword search with LIKE or full-text search', 'Several agents can share it; you can expire and audit rows. Still no embeddings.'],
      ['🧠 The Anthropic memory tool', 'type "memory_20250818": the model reads/writes a /memories directory, you store the files', 'The model decides what is worth keeping. You still own the backend and must treat its contents as untrusted text.'],
      ['🧭 A vector store', 'embed each note, search by meaning (pgvector, Qdrant, Chroma)', 'Only when keyword search measurably fails. Adds an embedding model, an index, and a new way to be subtly wrong.'],
    ];
    RUNGS.forEach(([n, m], i) => rungs.append(h('button', { type: 'button', class: 'ag-rung', onclick: () => draw(i) }, h('span', { class: 'n' }, i + 1), h('b', null, n), h('small', null, m))));
    const out = note('', '');
    root.append(h('div', { class: 'sim-controls' }, s), h('div', { class: 'sim-controls' }, t1, t2, t3), h('div', { class: 'ag-cols' }, rungs, out));
    function draw(forced) {
      let rec = 0;
      if (facts > 300 || multi) rec = 1;
      if (model) rec = Math.max(rec, 2);
      if (fuzzy && facts > 200) rec = 3;
      const show = forced != null ? forced : rec;
      [...rungs.children].forEach((b, k) => b.classList.toggle('on', k === show));
      out.className = 'w-note ' + (show > rec ? 'warn' : 'good');
      out.innerHTML = `<b>${RUNGS[show][0]}</b> — ${RUNGS[show][2]}<br><br>` + (show > rec ? `⚠️ For ${facts.toLocaleString()} facts${fuzzy ? ' with fuzzy search' : ''} this is more machinery than you need. Recommended: <b>${RUNGS[rec][0]}</b>.` : `✅ Fits: ${facts.toLocaleString()} facts${fuzzy ? ', fuzzy search' : ''}${multi ? ', shared' : ''}${model ? ', model-managed' : ''}. Whatever the rung: store decisions, preferences and facts that change behaviour — never raw transcripts — and remember every memory is text the model will read as if it were true.`);
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Vendor harnesses: who supplies the harness, who supplies the deployment.
  // ------------------------------------------------------------------
  W['sdk-compare'] = (root) => {
    let host = true, builtin = false, managed = false, control = false;
    const t1 = kit.toggle('I want to host and deploy it myself', (v) => { host = v; draw(); }, host);
    const t2 = kit.toggle('I need built-in file / shell / search tools (a coding agent)', (v) => { builtin = v; draw(); }, builtin);
    const t3 = kit.toggle('I want a hosted sandbox, schedules and persisted agent configs', (v) => { managed = v; draw(); }, managed);
    const t4 = kit.toggle('I need to own every line of the loop (compliance, custom transport)', (v) => { control = v; draw(); }, control);
    const OPT = [
      ['manual', '🔁 Manual loop', 'the while stop_reason == "tool_use" loop', 'you', 'you', 'only your tools'],
      ['runner', '🏃 SDK tool runner', 'client.beta.messages.tool_runner + @beta_tool', 'SDK', 'you', 'only your tools'],
      ['agentsdk', '🧰 Claude Agent SDK', 'Claude Code as a library: query(prompt, options)', 'SDK (Claude Code)', 'you', 'built-in Read/Write/Edit/Bash/Grep/Web + MCP + subagents'],
      ['managed', '☁️ Managed Agents', 'agents.create once, sessions.create per run', 'Anthropic', 'Anthropic (per-session sandbox)', 'hosted bash/files/code + Skills + MCP + yours'],
    ];
    const grid = h('div', { class: 'ag-tool-pick' });
    const out = note('', '');
    root.append(h('div', { class: 'sim-controls' }, t1, t2), h('div', { class: 'sim-controls' }, t3, t4), grid, out);
    function draw() {
      let pick = control ? 'manual' : managed && !host ? 'managed' : builtin ? 'agentsdk' : 'runner';
      grid.innerHTML = '';
      OPT.forEach(([k, n, how, harness, deploy, tools]) => grid.append(h('div', { class: 'ag-tool' + (k === pick ? ' picked' : '') }, h('b', null, n), h('div', { class: 'small', style: { marginTop: '4px' } }, how), h('div', { class: 'small muted', style: { marginTop: '6px' } }, `Harness: ${harness} · Deployment: ${deploy}`), h('div', { class: 'small muted' }, `Tools: ${tools}`))));
      const why = { manual: 'You own the whole loop: no beta dependency, any transport, deterministic replay. Costs you the seven harness passes — which is also how you learn them.', runner: 'The SDK runs the request → execute → loop cycle for the tools you define, with per-turn hooks for approval, logging and retries. You still host it. The default for a custom-tool agent.', agentsdk: 'Claude Code packaged as a library: built-in tools, permissions, hooks, subagents, sessions. Right for a coding or filesystem agent on your own infra. Not the same thing as the tool runner.', managed: 'Anthropic runs the loop and hosts a per-session sandbox. Right when you want schedules, outcomes with a grader, session budgets and vault credentials without building the plumbing. Your tools can still run host-side.' }[pick];
      out.className = 'w-note good';
      out.innerHTML = `<b>Pick:</b> ${why}<br><span class="muted small">Whatever you pick, these stay yours: tool descriptions, evals, the permission policy, and (self-hosted) sandbox + egress.</span>` + (managed && host ? '<br><span class="small" style="color:var(--warn)">⚠️ Managed Agents means Anthropic hosts the session; untick "host it myself" or pick a self-hosted option.</span>' : '');
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Multi-agent cost: one agent vs a parent with N sub-agents.
  // ------------------------------------------------------------------
  W['multiagent-cost'] = (root) => {
    let branches = 4, perBranch = 12000, summary = 600, cheap = true, parallel = true;
    const PR = { opus: [4, 20], haiku: [0.1, 0.5] };
    const s1 = kit.slider('Independent research branches', 1, 10, 1, branches, (v) => { branches = v; draw(); });
    const s2 = kit.slider('Raw tokens each branch reads', 2000, 50000, 1000, perBranch, (v) => { perBranch = v; draw(); }, (v) => (v / 1000) + 'k');
    const s3 = kit.slider('Summary each sub-agent returns', 100, 3000, 100, summary, (v) => { summary = v; draw(); });
    const t1 = kit.toggle('Sub-agents on Haiku 5.5 (parent stays on Opus 5.5)', (v) => { cheap = v; draw(); }, cheap);
    const t2 = kit.toggle('Run branches in parallel', (v) => { parallel = v; draw(); }, parallel);
    const box = h('div');
    const out = note('', '');
    root.append(h('div', { class: 'sim-controls' }, s1, s2, s3), h('div', { class: 'sim-controls' }, t1, t2), box, out);
    function draw() {
      const stepsPer = 4, base = 2500;
      // single agent: reads everything into one context; each step re-sends it all
      let ctx = base, singleTok = 0;
      for (let b = 0; b < branches; b++) for (let s = 0; s < stepsPer; s++) { singleTok += ctx; ctx += perBranch / stepsPer; }
      const singleCtx = ctx, singleUsd = (singleTok * PR.opus[0]) / 1e6, singleSec = branches * stepsPer * 10;
      // sub-agents: each has its own small context; parent only sees summaries
      let subTok = 0; for (let s = 0; s < stepsPer; s++) subTok += base + (s * perBranch) / stepsPer;
      const subUsd = (branches * subTok * (cheap ? PR.haiku[0] : PR.opus[0])) / 1e6;
      const parentTok = 3 * (base + branches * summary);
      const multiUsd = subUsd + (parentTok * PR.opus[0]) / 1e6;
      const multiTok = branches * subTok + parentTok;
      const multiSec = (parallel ? 1 : branches) * stepsPer * 10 + 3 * 10;
      box.innerHTML = '';
      box.append(h('div', { class: 'chart-grid-2' },
        C.card('Input tokens re-sent (k)', C.bars({ h: 200, cats: ['one agent', 'parent + subs'], series: [{ values: [Math.round(singleTok / 1000), Math.round(multiTok / 1000)], colors: [C.colors.purple, C.colors.teal] }], valueLabels: true })),
        C.card('Cost (USD)', C.bars({ h: 200, cats: ['one agent', 'parent + subs'], series: [{ values: [+singleUsd.toFixed(2), +multiUsd.toFixed(2)], colors: [C.colors.purple, C.colors.teal] }], valueLabels: true, y: { fmt: (v) => '$' + v } })),
        C.card('Wall clock (s)', C.bars({ h: 200, cats: ['one agent', 'parent + subs'], series: [{ values: [singleSec, multiSec], colors: [C.colors.purple, C.colors.teal] }], valueLabels: true })),
        C.card('Context at the end (k tokens)', C.bars({ h: 200, cats: ['one agent', 'parent'], series: [{ values: [Math.round(singleCtx / 1000), Math.round((base + branches * summary) / 1000)], colors: [C.colors.purple, C.colors.teal] }], valueLabels: true }))));
      const cheaper = multiUsd < singleUsd;
      out.className = 'w-note ' + (branches === 1 ? 'warn' : cheaper ? 'good' : '');
      out.innerHTML = branches === 1 ? '⚠️ One branch: splitting buys nothing and adds a layer to debug. Sub-agents earn their place with <b>independent</b> branches or a context that would otherwise explode.'
        : `${cheaper ? '✅' : 'ℹ️'} The single agent drags ${Math.round(singleCtx / 1000)}k tokens of raw reading through every step; the parent only ever sees ${branches} summaries. ${cheap ? 'Cheap sub-agents for reading-heavy work is where the cost win comes from.' : 'On the same model the token total is similar — the win is a sane parent context, not money.'} Parallel branches save <b>wall-clock</b>, never tokens. Give each sub-agent its own stop conditions and a trace id that links back to the parent run.`;
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Production job flow: API → queue → worker → loop, with retries and a kill switch.
  // ------------------------------------------------------------------
  W['deploy-flow'] = (root) => {
    let idem = true, running = false, killed = false;
    const nodes = {};
    const mk = (k, e, l, s) => (nodes[k] = h('div', { class: 'ag-node' }, h('span', { class: 'e' }, e), l, h('small', null, s)));
    const flow = h('div', { class: 'ag-loop' }, mk('api', '🌐', 'API', 'POST /runs → 202 + run_id'), mk('q', '📬', 'Queue', 'queued'), mk('w', '👷', 'Worker', 'runs the loop'), mk('llm', '🧠', 'Model API', '429? backoff'), mk('tool', '📧', 'send_email', 'irreversible'), mk('done', '🏁', 'Done', 'webhook / poll'));
    const t1 = kit.toggle('Idempotency key on irreversible tools', (v) => { idem = v; }, idem);
    const b1 = kit.btn('▶ Submit a run', () => go('ok'), 'primary');
    const b2 = kit.btn('💥 Worker crashes mid-run', () => go('crash'));
    const b3 = kit.btn('🚦 Model API returns 429', () => go('429'));
    const b4 = kit.btn('🛑 Kill switch', () => { killed = true; });
    const log = kit.log();
    const state = h('div', { class: 'ag-meters' });
    root.append(h('div', { class: 'sim-controls' }, t1, b1, b2, b3, b4), flow, h('div', { class: 'ag-cols' }, log, state));
    const light = (k, cls = 'on') => { Object.values(nodes).forEach((n) => n.classList.remove('on', 'good', 'bad')); nodes[k].classList.add(cls); };
    const setState = (s) => { state.innerHTML = ''; ['queued', 'running', 'succeeded', 'failed', 'cancelled'].forEach((x) => state.append(h('div', { class: 'ag-meter' + (x === s ? (x === 'failed' ? ' hot' : ' warm') : '') }, x, h('b', null, x === s ? '●' : '○')))); };
    async function go(mode) {
      if (running) return; running = true; killed = false; log.clear();
      const alive = SD.alive();
      const step = async (k, t, cls) => { if (!alive()) return false; light(k, cls); log.add(t, cls === 'bad' ? 'bad' : cls === 'good' ? 'ok' : ''); await SD.sleep(700); return true; };
      await step('api', 'POST /runs {goal, idempotency_key: "run-7f3"} → <b>202 Accepted</b>, run_id=7f3. The HTTP request is over in 20 ms.'); setState('queued');
      await step('q', 'Job queued. Visibility timeout 10 min; at-least-once delivery.');
      setState('running'); await step('w', 'Worker picks it up, starts the loop (max_steps 20, max 10 min, max $2).');
      if (mode === '429') { await step('llm', 'Model API → <b>429 rate_limit</b>. SDK retries with backoff (2 retries by default; the worker caps concurrency per model).', 'bad'); await step('llm', 'Retry 2 → 200 OK. Nothing was lost: a retried <i>model call</i> is always safe.', 'good'); }
      else await step('llm', 'Model call → tool_use send_email(...)');
      if (killed) { await step('w', 'Kill switch flag seen at the top of the step → stop at a safe point, mark <b>cancelled</b>, nothing sent.', 'bad'); setState('cancelled'); running = false; return; }
      await step('tool', `send_email runs${idem ? ' with key run-7f3/step-4' : ''} → mail sent.`);
      if (mode === 'crash') {
        await step('w', 'Worker process dies before acknowledging the job (OOM, deploy, spot instance).', 'bad');
        setState('queued'); await step('q', 'Visibility timeout expires → the queue redelivers the <b>same job</b> to another worker.');
        setState('running'); await step('w', 'Second worker replays the run from the saved trace / checkpoint…');
        if (idem) await step('tool', 'send_email with key run-7f3/step-4 → provider says "already sent", returns the first result. <b>No duplicate email.</b>', 'good');
        else await step('tool', 'send_email runs again → the customer gets the email <b>twice</b>. At-least-once delivery + a non-idempotent tool = duplicates.', 'bad');
      }
      await step('done', 'Run succeeded. Webhook fired; dashboard: cost $0.41, 6 steps, stop_reason end_turn.', 'good'); setState('succeeded');
      running = false;
    }
    setState('—'); log.add('Submit a run, then try a crash or a 429. Toggle the idempotency key before the crash.');
  };

  SD.agLab.push(
    ['workflow-patterns', 'workflow-patterns', '🔗 Five workflow patterns', 'Chaining, routing, parallel, orchestrator–workers, evaluator–optimizer — animated.'],
    ['multiagent-cost', 'multi-agent', '🧑‍🤝‍🧑 One agent vs sub-agents', 'Tokens, cost and wall clock for a research task split N ways.'],
    ['deploy-flow', 'deploy-agent', '🚀 A run in production', 'Queue, worker, retries, a crash with and without idempotency, the kill switch.'],
  );
})(window.SD);
