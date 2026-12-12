// AI Agents lessons — 🧬 Harness engineering, in depth (deep), part B:
// parallel tool calls, a permission policy engine, hooks, and the error taxonomy.
(function (SD) {
  'use strict';
  SD.agAdd([

    // ───────────────────────────── parallel-tools ─────────────────────────────
    {
      id: 'parallel-tools',
      stage: 'deep',
      level: 3,
      e: '⚡',
      title: 'Parallel tool calls: scheduling and ordering',
      one: 'One assistant message can ask for <b>several tools at once</b>. The harness runs them together, collects every result, and sends them all back in <b>one</b> user message. Get the ordering rules wrong and the model quietly stops parallelising.',
      why: 'A research step that reads four files one after another takes four round trips. The same step with four <code>tool_use</code> blocks in one reply takes one. That is the difference between an agent that feels slow and one that feels quick, and it costs nothing extra in tokens. But parallel execution brings new problems. Which tools are safe to run together? What happens when one of four fails? How should the permission gate behave when the model asks for a batch? This lesson is the scheduler inside your harness.',
      remember: 'Run the safe ones together, the unsafe ones one at a time, and always answer with one user message that holds every tool_result.',
      analogy: { e: '🍳', t: 'A short-order cook gets a ticket with four items. Toast, eggs and juice can all start at once: they do not touch each other. But "plate it" has to wait for the three, and "ring the bell" has to wait for the plate. A good cook reads the whole ticket, starts everything that can start, and serves the whole order on one tray, not one item at a time. Your harness is the cook; the tray is the single user message.' },
      sections: [
        {
          h: 'What a parallel reply looks like',
          p: '<p>By default the model may put more than one <code>tool_use</code> block in a single reply. Each block has its own <code>id</code>. Nothing about the API changes for you except one rule: every result must come back in the <b>same</b> user message, each tagged with the <code>tool_use_id</code> it answers.</p><p>The order of the results inside that message does not matter. The <code>tool_use_id</code> is what links a result to its call. What does matter is that you never split them across two messages.</p>',
          code: `# One reply, three tool calls (what the API returns)
{
  "stop_reason": "tool_use",
  "content": [
    {"type": "text", "text": "I'll read the three config files."},
    {"type": "tool_use", "id": "toolu_01", "name": "read_file", "input": {"path": "src/config.py"}},
    {"type": "tool_use", "id": "toolu_02", "name": "read_file", "input": {"path": "src/server.py"}},
    {"type": "tool_use", "id": "toolu_03", "name": "read_file", "input": {"path": "src/routes.py"}}
  ]
}

# Your answer: ONE user message, three tool_result blocks, any order
{"role": "user", "content": [
  {"type": "tool_result", "tool_use_id": "toolu_02", "content": "1  from config import PORT ..."},
  {"type": "tool_result", "tool_use_id": "toolu_01", "content": "7  PORT = int(os.environ.get(\\"PORT\\", 8080))"},
  {"type": "tool_result", "tool_use_id": "toolu_03", "content": "1  def health(): ..."}
]}`,
          lang: 'json',
          tip: 'If you send three user messages with one result each, the request is rejected (roles must alternate). If you send one result now and two later, the model learns that parallel calls "do not work" in your harness and goes back to one call per turn. The one-message rule is not style; it is how the model is trained.',
        },
        {
          h: 'Parallel-safe or not: mark every tool',
          p: '<p>Not every tool can run beside another one. Reading two files at the same time is fine. Writing a file and running the tests at the same time is a race (a race is when two things run at once and the result depends on which finishes first). The harness cannot guess this from a tool name, so you mark it in the registry.</p><table class="cmp-table"><tr><th>Tool</th><th>Parallel-safe?</th><th>Why</th></tr><tr><td><code>read_file</code>, <code>grep</code>, <code>search_tickets</code>, <code>fetch_url</code></td><td>✅ yes</td><td>Read-only. Order does not change the result.</td></tr><tr><td><code>write_file</code>, <code>edit_file</code></td><td>❌ no</td><td>Two writes to the same file clobber each other; a write plus a read of the same file is a race.</td></tr><tr><td><code>bash</code>, <code>run_tests</code></td><td>❌ no</td><td>Opaque: the harness cannot see what the command touches.</td></tr><tr><td><code>send_email</code>, <code>git_push</code>, <code>delete_branch</code></td><td>❌ no</td><td>Irreversible. One at a time, through the gate.</td></tr></table><p>This is the same <code>writes</code> flag you added in pass 2 of the harness, plus one more bit: <code>parallel</code>.</p>',
          code: `TOOLS = {}

def tool(name, description, args_model, writes=False, parallel=None):
    """parallel defaults to 'not writes': read-only tools may run together."""
    def wrap(fn):
        TOOLS[name] = {
            "fn": fn, "args": args_model, "writes": writes,
            "parallel": (not writes) if parallel is None else parallel,
            "schema": {"name": name, "description": description,
                       "input_schema": args_model.model_json_schema()},
        }
        return fn
    return wrap

@tool("read_file", "Read a UTF-8 text file ...", ReadFileArgs)             # parallel: True
def read_file(path: str, max_lines: int = 200) -> str: ...

@tool("write_file", "Write a file in the project ...", WriteArgs, writes=True)  # parallel: False
def write_file(path: str, content: str) -> str: ...

@tool("bash", "Run a shell command ...", BashArgs, writes=True, parallel=False)
def bash(command: str) -> str: ...`,
          tip: 'The dedicated-tool rule from tool design shows up again here: <code>grep(pattern)</code> can be marked parallel-safe, <code>bash("grep ...")</code> cannot, because the harness cannot tell it apart from <code>bash("git push")</code>. Promoting an action to its own tool is what lets you schedule it.',
        },
        {
          h: 'The scheduler: safe ones together, the rest in order',
          p: '<p>The scheduling rule is short. Take all the <code>tool_use</code> blocks from the reply. Run every parallel-safe one at the same time. Run the others one at a time, in the order the model wrote them. Then build the single user message.</p><p>Python has two easy ways to run things at the same time. A <b>thread pool</b> works with ordinary functions (most tools are I/O: files, HTTP, databases). <code>asyncio.gather</code> works if your tools are <code>async</code>. The example uses a thread pool because it needs no changes to existing tools.</p>',
          code: `from concurrent.futures import ThreadPoolExecutor

POOL = ThreadPoolExecutor(max_workers=8)

def run_turn(blocks):
    """blocks = the tool_use blocks of one assistant reply. Returns one list of tool_result dicts."""
    calls = [b for b in blocks if b.type == "tool_use"]
    safe = [b for b in calls if TOOLS.get(b.name, {}).get("parallel")]
    serial = [b for b in calls if b not in safe]

    results = {}
    # 1. everything parallel-safe starts now
    futures = {b.id: POOL.submit(dispatch, b) for b in safe}
    # 2. the unsafe ones run one by one, in the model's order, while the safe ones are in flight
    for b in serial:
        results[b.id] = dispatch(b)
    # 3. collect the parallel ones
    for tid, fut in futures.items():
        results[tid] = fut.result()
    # 4. ONE user message. Keep the model's order for readability; the ids do the real linking.
    return [results[b.id] for b in calls]`,
          tip: 'Keep <code>dispatch()</code> exactly as it was in pass 3: schema check, run, catch everything, truncate, return a <code>tool_result</code> dict. The scheduler only decides <i>when</i> it runs. Keeping those two jobs separate is what keeps the harness readable.',
        },
        {
          h: 'One failure must not sink the batch',
          p: '<p>With four calls in flight, one will sometimes fail: a file is missing, an HTTP call times out. The wrong reaction is to cancel the others or to raise. The right reaction is the pass-3 rule applied per call: that one result becomes a <code>tool_result</code> with <code>is_error: true</code>; the other three come back normally, all in the same message.</p><p>Timeouts also need to be per tool, not per batch. A slow <code>fetch_url</code> should not hold the three fast reads hostage, and a hung call should not hang the turn.</p>',
          code: `import concurrent.futures as cf

TOOL_TIMEOUT_S = 30

def collect(futures):
    out = {}
    for tid, fut in futures.items():
        try:
            out[tid] = fut.result(timeout=TOOL_TIMEOUT_S)
        except cf.TimeoutError:
            fut.cancel()
            out[tid] = {"type": "tool_result", "tool_use_id": tid, "is_error": True,
                        "content": f"Timed out after {TOOL_TIMEOUT_S}s. Try a narrower call."}
        except Exception as e:           # dispatch() should never raise, but belt and braces
            out[tid] = {"type": "tool_result", "tool_use_id": tid, "is_error": True,
                        "content": f"{type(e).__name__}: {e}"}
    return out`,
          tip: 'A cancelled future does not stop a thread that is already running. For tools that can really hang (network, subprocesses) give the tool itself a timeout too: <code>requests.get(url, timeout=10)</code>, <code>subprocess.run(..., timeout=20)</code>. Two timeouts, one inside and one outside, is the pattern from the sandbox lesson.',
        },
        {
          h: 'The permission gate with a batch',
          p: '<p>What if two of the four calls are writes that need approval? Do not ask the human twice in a row with two little dialogs. Collect every call that needs approval in this turn, show them <b>together</b> with their resolved arguments, and let the human allow or deny each one. Denied calls get the usual <code>DENIED</code> tool_result; allowed ones run (serially, because writes are not parallel-safe).</p><p>Two details matter. First, the reads in the same batch can start <i>before</i> the human answers; there is no reason to block them. Second, an approval is for <b>this</b> call with <b>these</b> arguments. "Allow" on <code>write_file(scratch/a.md)</code> says nothing about <code>write_file(~/.ssh/config)</code> in the next turn.</p>',
          code: `def run_turn(blocks, mode):
    calls = [b for b in blocks if b.type == "tool_use"]
    safe = [b for b in calls if TOOLS[b.name]["parallel"]]
    gated = [b for b in calls if b not in safe and TOOLS[b.name]["writes"]]
    other = [b for b in calls if b not in safe and b not in gated]

    futures = {b.id: POOL.submit(dispatch, b) for b in safe}     # reads start immediately
    decisions = ask_human_batch(gated) if (gated and mode == "ask") else {b.id: True for b in gated}

    results = {}
    for b in other + gated:                                       # serial, model's order
        if b in gated and not decisions.get(b.id):
            results[b.id] = denied(b)                             # a tool_result, never an exception
        else:
            results[b.id] = dispatch(b)
    results.update(collect(futures))
    return [results[b.id] for b in calls]`,
          tip: 'Render the batch as a small table: tool, arguments, consequence, allow/deny. A human reading one table makes a decision; a human clicking through five dialogs makes a habit. The gate-simulator in the permission-gate lesson shows the difference in ask rate.',
        },
        {
          h: 'When you do not want parallel calls',
          p: '<p>Some tasks are strictly one step after another: each call needs the previous result. You can tell the model so in the prompt, and you can also enforce it with <code>tool_choice: {"type": "auto", "disable_parallel_tool_use": true}</code>. Then the model makes at most one tool call per reply.</p><table class="cmp-table"><tr><th>Situation</th><th>Setting</th></tr><tr><td>Research, reading, independent lookups</td><td>Default (parallel allowed). Mark read tools parallel-safe.</td></tr><tr><td>Edits where each one depends on the last</td><td><code>disable_parallel_tool_use: true</code>, or keep write tools serial in the scheduler (the model may still ask for two; you run them in order).</td></tr><tr><td>Fragile backend that cannot take two requests at once</td><td>Keep the tool parallel-unsafe and add a concurrency cap in the tool itself.</td></tr></table><p>Note that <code>disable_parallel_tool_use</code> goes with <code>tool_choice: auto</code>. Forced tool choice (<code>any</code> / a named tool) is rejected with a 400 on Opus 5.5 and Sonnet 5.5, so steer the model with the prompt, not with a forced choice.</p>',
          code: `reply = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    system=SYSTEM,
    tools=schemas,
    tool_choice={"type": "auto", "disable_parallel_tool_use": True},   # at most one call per reply
    messages=messages,
)`,
          widget: { id: 'parallel-tools', title: 'Scheduling one turn', try: 'toggle which tools are parallel-safe and watch the Gantt chart and the single result message.' },
        },
        {
          h: 'Trace it, then look at the trace',
          p: '<p>Parallel turns need two extra fields in your trace: how many calls the turn carried, and how long the whole turn took versus the longest single call. If the turn time is always the <i>sum</i> of the calls, your scheduler is not parallel. If it is the <i>max</i>, it is.</p>',
          code: `trace(rid, "turn", n_calls=len(calls), n_parallel=len(safe), n_serial=len(serial),
      turn_ms=elapsed, longest_call_ms=max(r["ms"] for r in timings),
      results_in_one_message=True)`,
          out: `{"event":"turn","n_calls":4,"n_parallel":3,"n_serial":1,"turn_ms":2510,"longest_call_ms":2480,"results_in_one_message":true}`,
          tip: 'Watch <code>n_parallel</code> over a week of runs. If the model stops making parallel calls, something upstream changed: a split results message, a tool that started raising, or a description that now says "do one thing at a time".',
        },
      ],
      gotchas: [
        'Sending results across several user messages does not error loudly on the first call that still alternates roles. It quietly trains the model to stop parallelising. Check <code>n_parallel</code> in your trace.',
        'A read and a write of the <b>same</b> file in one batch is a race even though the read is "parallel-safe". If you want to be strict, group calls by path and serialise any group that contains a write.',
        '<code>ThreadPoolExecutor</code> does not give you more CPU. It overlaps waiting (files, HTTP, databases). For CPU-heavy tools use a process pool or the sandbox.',
        'Cancelling a future after a timeout does not kill a running thread. Give the tool its own inner timeout, or the thread leaks until the call returns.',
        'Caching the approval of one call and applying it to the next one with the same tool name is a bypass with extra steps. Approve the call and its arguments, once.',
        'Forced <code>tool_choice</code> (<code>any</code> or a named tool) is a 400 on Opus 5.5 and Sonnet 5.5. <code>disable_parallel_tool_use</code> still works with <code>auto</code>.',
      ],
      tryit: [
        { task: 'Add a <code>parallel</code> flag to your tool registry and a <code>run_turn()</code> that runs parallel-safe calls in a thread pool. Ask the agent a question that needs three files and confirm the turn time is close to the slowest read, not the sum.', sol: `import time
from concurrent.futures import ThreadPoolExecutor

POOL = ThreadPoolExecutor(max_workers=8)

def run_turn(blocks):
    calls = [b for b in blocks if b.type == "tool_use"]
    safe = [b for b in calls if TOOLS[b.name]["parallel"]]
    serial = [b for b in calls if b not in safe]
    t0 = time.monotonic()
    futures = {b.id: POOL.submit(dispatch, b) for b in safe}
    results = {b.id: dispatch(b) for b in serial}
    results.update({tid: f.result() for tid, f in futures.items()})
    print(f"turn: {len(calls)} calls, {len(safe)} parallel, {int((time.monotonic()-t0)*1000)} ms")
    return [results[b.id] for b in calls]` },
        { task: 'Make one of the three reads fail (a missing path). Confirm the other two results still arrive, in the same user message, and the failed one has <code>is_error: true</code>.', hint: 'The failure should be handled inside <code>dispatch()</code>, so <code>run_turn()</code> never sees an exception.', sol: `def dispatch(block):
    spec = TOOLS.get(block.name)
    if spec is None:
        return err(block, f"No such tool '{block.name}'. Available: {', '.join(TOOLS)}")
    try:
        args = spec["args"](**block.input)
        out = str(spec["fn"](**args.model_dump()))
    except Exception as e:
        return err(block, f"{type(e).__name__}: {e}")
    return {"type": "tool_result", "tool_use_id": block.id, "content": out[:20000]}

# After the turn:
# [{'tool_use_id': 'toolu_01', 'content': '...'}, {'tool_use_id': 'toolu_02', 'is_error': True, 'content': "FileNotFoundError: ..."}, {...}]` },
        { task: 'Give <code>fetch_url</code> an inner timeout of 5 s and the collector an outer timeout of 8 s. Point it at a URL that never answers (for example a non-routable address like <code>http://10.255.255.1/</code>) and confirm the turn finishes in about 5 s with one <code>is_error</code> result.', sol: `import requests

@tool("fetch_url", "Fetch a URL through the allowlist ...", FetchArgs)
def fetch_url(url: str) -> str:
    r = requests.get(url, timeout=5)              # inner timeout: the tool itself gives up
    return r.text[:20000]

# collect(futures) uses fut.result(timeout=8)   # outer timeout: the harness gives up
# Expected: ~5 s, one tool_result with is_error and "ReadTimeout" / "ConnectTimeout" in the content.` },
      ],
      quiz: [
        { q: 'The model returns three <code>tool_use</code> blocks in one reply. How do you send the results back?', opts: ['Three user messages, one result each, in order', 'One user message with three <code>tool_result</code> blocks, each with its <code>tool_use_id</code>', 'One user message with the three outputs joined into one text block', 'One assistant message with the results'], a: 1, why: 'All results for a turn go in one user message, each linked by tool_use_id. Order inside the message does not matter.' },
        { q: 'Which tools should the harness mark as parallel-safe?', opts: ['All of them; the model knows what it is doing', 'Read-only tools whose result does not depend on order', 'Only tools that take less than a second', 'Only tools that have a schema'], a: 1, why: 'Reads can overlap safely. Writes, shell commands and irreversible actions run one at a time.' },
        { q: 'One of four parallel calls throws an exception. What should the other three results look like?', opts: ['They are cancelled; the turn returns one error', 'They come back normally in the same message; the failed one is a tool_result with is_error', 'They are retried together with the failed one', 'They are sent in a second user message'], a: 1, why: 'Errors are feedback per call. One failure never sinks the batch or the turn.' },
        { q: 'Two of the calls in a batch are writes that need approval. What is the right gate behaviour?', opts: ['Ask twice with two dialogs', 'Show both calls together with resolved arguments and decide each; let the reads start meanwhile', 'Deny the whole batch', 'Allow both if the first is allowed'], a: 1, why: 'One table, one decision per call, and reads do not wait for the human. Approval is per call and per arguments.' },
        { q: 'You want at most one tool call per reply on Opus 5.5. What do you send?', opts: ['<code>tool_choice: {"type": "any"}</code>', '<code>tool_choice: {"type": "auto", "disable_parallel_tool_use": true}</code>', '<code>tool_choice: {"type": "tool", "name": "read_file"}</code>', '<code>max_tokens: 1</code>'], a: 1, why: 'disable_parallel_tool_use works with auto. Forced choices (any / a named tool) are rejected on Opus 5.5 and Sonnet 5.5.' },
        { q: 'Your trace shows <code>turn_ms</code> always equals the sum of the call times. What does that tell you?', opts: ['The tools are too slow', 'The scheduler is not running calls in parallel', 'The model is making too many calls', 'Nothing; that is expected'], a: 1, why: 'A parallel turn takes about as long as its slowest call. The sum means the calls ran one after another.' },
      ],
      keywords: ['parallel tool use', 'tool_use_id', 'parallel-safe', 'scheduler', 'thread pool', 'asyncio.gather', 'per-tool timeout', 'disable_parallel_tool_use', 'batch approval', 'race'],
      docs: [
        ['Tool use (Claude docs)', 'https://platform.claude.com/docs/en/build-with-claude/tool-use'],
      ],
      related: ['tool-calling', 'tool-registry', 'errors-as-feedback', 'permission-gate', 'policy-engine', 'tool-design'],
    },

    // ───────────────────────────── policy-engine ─────────────────────────────
    {
      id: 'policy-engine',
      stage: 'deep',
      level: 3,
      e: '📜',
      title: 'A permission policy engine: rules, modes and approvals',
      one: 'The simple gate asks "is this a write?". A policy engine asks "is <b>this tool</b> with <b>these arguments</b> allowed, asked about, or denied?" — using rules you keep in a file, with a clear order of precedence and an audit log of every decision.',
      why: 'The writes-flag gate from pass 6 is a good start and a bad ending. In real use you discover that <code>bash("git status")</code> is harmless and <code>bash("rm -rf")</code> is not. Writes to a scratch folder should never ask. One user wants to approve sends; another wants them blocked outright. If those decisions live in <code>if</code> statements in your loop, every change is a deploy and nobody can read the policy. A policy engine turns them into data: rules you can version, review and test.',
      remember: 'A rule is tool + argument pattern + decision. Deny beats ask beats allow; the most specific match wins; log every decision.',
      analogy: { e: '🛂', t: 'An airport has one policy for every passenger, written down, not improvised by each officer. Some items are always fine (books), some are always banned (fireworks), and some need a look by a human (a large battery). The officer does not decide the policy; they apply it and record what they did. Your harness is the officer. The rules file is the policy. The audit log is the record.' },
      sections: [
        {
          h: 'From a flag to a rule',
          p: '<p>In pass 6 every tool carried one bit: <code>writes</code>. The gate looked at that bit and the mode. That breaks the moment two calls to the same tool deserve different answers:</p><ul><li><code>write_file("scratch/notes.md")</code> is harmless; <code>write_file("~/.ssh/authorized_keys")</code> is a takeover.</li><li><code>bash("git status")</code> is a read; <code>bash("git push --force")</code> is irreversible.</li><li><code>send_email(to="me@corp")</code> is a note to self; <code>send_email(to="customer@…")</code> is a public act.</li></ul><p>So a rule must look at the <b>arguments</b>, not just the name. The shape that works in practice is small:</p>',
          code: `# One rule = tool name + argument pattern + decision.
# Patterns use shell-style globs: * matches inside one path segment, ** matches across segments.
RULES = [
    ("read_file",   "*",                   "allow"),
    ("grep",        "*",                   "allow"),
    ("bash",        "git status*",         "allow"),
    ("bash",        "git diff*",           "allow"),
    ("bash",        "rm *",                "deny"),
    ("bash",        "git push*",           "ask"),
    ("bash",        "*",                   "ask"),
    ("write_file",  "scratch/**",          "allow"),
    ("write_file",  "/Users/*/.ssh/**",    "deny"),
    ("write_file",  "**",                  "ask"),
    ("send_email",  "*@corp.example",      "ask"),
    ("send_email",  "*",                   "deny"),
]`,
          lang: 'py',
          tip: 'Pick <b>one</b> argument per tool to match on (the path, the command, the recipient) and name it in the registry as the tool\u2019s <code>key_arg</code>. Matching on every argument makes rules unreadable; matching on none makes them useless.',
        },
        {
          h: 'Precedence: deny beats ask beats allow',
          p: '<p>Several rules can match one call. <code>bash("rm -rf build")</code> matches both <code>rm *</code> (deny) and <code>*</code> (ask). The engine needs a fixed order so the answer never depends on which rule happens to be first in the file:</p><ol><li>Collect every rule whose tool and pattern match.</li><li>If any says <b>deny</b>, the answer is deny.</li><li>Else if any says <b>ask</b>, the answer is ask.</li><li>Else if any says <b>allow</b>, the answer is allow.</li><li>If nothing matched, fall back to the <b>mode default</b> (next section).</li></ol><p>Some engines prefer "most specific pattern wins" instead (a longer pattern beats a shorter one). That lets <code>write_file(scratch/**) allow</code> beat <code>write_file(**) ask</code>, which the severity order above also gives you, because allow and ask do not conflict there. The two orders only disagree when a specific rule <i>loosens</i> a general one, for example <code>bash(rm -rf /tmp/scratch/*) allow</code> under <code>bash(rm *) deny</code>. Decide once, write it down, and test it. The safe choice is severity order: a deny can never be loosened by a more specific allow.</p>',
          code: `import fnmatch

SEVERITY = {"deny": 3, "ask": 2, "allow": 1}

def decide(tool: str, key_value: str, rules, mode: str) -> tuple[str, str]:
    """Returns (decision, reason). Severity order: deny > ask > allow > mode default."""
    matched = [(t, pat, d) for (t, pat, d) in rules
               if t == tool and fnmatch.fnmatchcase(key_value, pat)]
    if matched:
        t, pat, d = max(matched, key=lambda r: SEVERITY[r[2]])
        return d, f"rule {t}({pat}) -> {d}"
    return MODE_DEFAULT[mode](tool), f"no rule matched; mode '{mode}' default"`,
          tip: '<code>fnmatchcase</code> is case-sensitive and uses <code>*</code>, <code>?</code> and <code>[...]</code>. It does not know that <code>**</code> means "across directories"; for paths, normalise first (<code>os.path.normpath</code>, expand <code>~</code>) and treat <code>**</code> as <code>*</code>, or use <code>pathlib.PurePath.match</code>. Whichever you choose, write five tests for the patterns you rely on.',
        },
        {
          h: 'Modes set the default',
          p: '<p>A mode is a preset for everything the rules do not cover. The user picks the mode for a run; the rules refine it.</p><table class="cmp-table"><tr><th>Mode</th><th>Default for unmatched calls</th><th>Use when</th></tr><tr><td><b>plan</b> (read-only)</td><td>Reads allow; every write <b>deny</b></td><td>Exploring, reviewing, "tell me what you would do"</td></tr><tr><td><b>ask</b></td><td>Reads allow; writes <b>ask</b></td><td>The normal mode for anything that can change the world</td></tr><tr><td><b>auto</b></td><td>Everything allow <i>except</i> explicit deny rules</td><td>Trusted, well-evaluated tasks inside a sandbox with egress control</td></tr><tr><td><s>bypass</s></td><td>Everything allow, deny rules ignored</td><td>Never in production. A debugging switch at most, and logged loudly.</td></tr></table><p>Note what <b>auto</b> still does: deny rules apply. "Auto" is not "no policy"; it is "do not interrupt me, but still refuse the things I said never to do".</p>',
          code: `MODE_DEFAULT = {
    "plan": lambda tool: "allow" if not TOOLS[tool]["writes"] else "deny",
    "ask":  lambda tool: "allow" if not TOOLS[tool]["writes"] else "ask",
    "auto": lambda tool: "allow",
}

def permitted(block, rules, mode):
    spec = TOOLS[block.name]
    key = str(block.input.get(spec["key_arg"], ""))          # the one argument we match on
    decision, reason = decide(block.name, key, rules, mode)
    if mode == "auto" and decision == "ask":
        decision = "allow"                                     # auto: only deny interrupts
    trace(rid, "policy", tool=block.name, key=key, mode=mode, decision=decision, reason=reason)
    return decision, reason`,
        },
        {
          h: 'Asking well: resolved arguments and the consequence',
          p: '<p>When the answer is <b>ask</b>, what the human sees decides whether the gate works. "Allow <code>bash</code>?" is a rubber stamp. The screen must show three things:</p><ul><li><b>The resolved call</b>: the exact command, path or recipient, after any defaults were filled in. Not the tool name.</li><li><b>The consequence</b> in one line, written by you per tool: "sends mail on your behalf, irreversible", "deletes a shared branch".</li><li><b>The rule that fired</b>, so the human learns the policy as they use it.</li></ul><p>And the human needs a way to say <i>how far</i> the yes goes:</p><table class="cmp-table"><tr><th>Scope</th><th>Meaning</th><th>Where it is stored</th></tr><tr><td>This call</td><td>Only this tool with exactly these arguments, now</td><td>Nowhere</td></tr><tr><td>This session</td><td>Same tool + same key value, until the run ends</td><td>In memory, cleared at the end</td></tr><tr><td>Always allow this pattern</td><td>Writes a new <code>allow</code> rule</td><td>The rules file, with who/when, and reviewed like code</td></tr></table>',
          code: `def ask_human(block, reason):
    spec = TOOLS[block.name]
    key = str(block.input.get(spec["key_arg"], ""))
    print(f"\\n{block.name}({json.dumps(block.input)[:300]})")
    print(f"  effect : {spec['consequence']}")
    print(f"  because: {reason}")
    ans = input("  [y] this call  [s] this session  [a] always allow this pattern  [N] deny > ").strip().lower()
    if ans == "s":
        SESSION_ALLOW.add((block.name, key))
    elif ans == "a":
        pattern = input("  pattern to allow (edit it, be specific): ") or key
        add_rule(block.name, pattern, "allow", who=USER, when=time.time())   # appended to the rules file + audit
    return ans in ("y", "s", "a")`,
          tip: 'Make "always allow" write a pattern the human <i>edits</i>, not the raw value. People type <code>*</code> when they are tired. Show them the value as the default and let them narrow it.',
        },
        {
          h: 'Rules as data: a versioned file, tested like code',
          p: '<p>Keep the rules in a file next to the code (YAML, JSON or TOML), not in the loop. Then three good things happen: a change is a reviewable diff, two environments can have two files (dev loose, prod tight), and you can write tests that feed calls into <code>decide()</code> and assert the answer.</p>',
          code: `# policy.yaml — reviewed in pull requests like any code
mode_default: ask
rules:
  - { tool: read_file,  pattern: "*",                 decision: allow }
  - { tool: bash,       pattern: "git status*",       decision: allow }
  - { tool: bash,       pattern: "rm *",              decision: deny,  note: "no deletes from the agent, ever" }
  - { tool: bash,       pattern: "*",                 decision: ask }
  - { tool: write_file, pattern: "scratch/**",        decision: allow }
  - { tool: write_file, pattern: "**",                decision: ask }
  - { tool: send_email, pattern: "*",                 decision: deny,  note: "draft_email instead; a human sends" }`,
          lang: 'yaml',
          code2: `# test_policy.py — the five calls you must never get wrong
import pytest
from policy import load_rules, decide

RULES = load_rules("policy.yaml")

@pytest.mark.parametrize("tool,key,mode,expected", [
    ("bash",       "rm -rf build",                  "auto", "deny"),   # deny survives auto
    ("bash",       "git status --short",            "ask",  "allow"),
    ("write_file", "scratch/notes.md",              "ask",  "allow"),
    ("write_file", "/Users/me/.ssh/authorized_keys","auto", "deny"),  # FAILS until you add a deny rule for ~/.ssh/** (today it falls to the ** ask rule)
    ("send_email", "customer@example.org",          "auto", "deny"),
])
def test_policy(tool, key, mode, expected):
    assert decide(tool, key, RULES, mode)[0] == expected`,
          lang2: 'py',
          tip: 'The fourth test case above is there on purpose: it fails until you add a <code>deny</code> rule for <code>~/.ssh/**</code>. A test that fails first and passes after the rule is how you know the rule does what you think. Keep a short list of "calls that must always be denied" and run it in CI.',
        },
        {
          h: 'Log every decision',
          p: '<p>A policy you cannot audit is a policy you cannot trust. Every call through <code>permitted()</code> writes one trace line: tool, key value, mode, decision, the rule or default that produced it, and (for asks) who answered and what scope they chose. Two reports fall out of that log:</p><ul><li><b>Ask rate</b> per tool. Above about 10% and the human has stopped reading; tighten the allow rules for the boring cases.</li><li><b>Denied calls</b> per run. A burst of denies to the same pattern is either a broken task or an injection trying its luck; both deserve a look.</li></ul>',
          code: `{"event":"policy","tool":"bash","key":"git status --short","mode":"ask","decision":"allow","reason":"rule bash(git status*) -> allow"}
{"event":"policy","tool":"write_file","key":"src/config.py","mode":"ask","decision":"ask","reason":"rule write_file(**) -> ask","answer":"y","scope":"call","by":"himanshu"}
{"event":"policy","tool":"bash","key":"rm -rf node_modules","mode":"auto","decision":"deny","reason":"rule bash(rm *) -> deny"}`,
          lang: 'jsonl',
          widget: { id: 'policy-rules', title: 'Try the rules engine', try: 'change the mode, add a rule, and send calls through it. Watch which rule fires.' },
        },
        {
          h: 'A shipped example: Claude Code permissions',
          p: '<p>Claude Code uses this exact shape. Its settings hold <b>allow</b>, <b>ask</b> and <b>deny</b> lists of entries like <code>Bash(git status*)</code>, <code>Edit(src/**)</code> or <code>WebFetch(domain:docs.example.com)</code>; deny wins over ask wins over allow. Permission <b>modes</b> set the default: a plan mode that only reads, the normal mode that asks before edits and commands, and an auto-accept mode that still honours deny rules. When you approve a command you can choose "yes" for this call or "always" for the pattern, and "always" writes a rule into the settings file, which you can read and edit. The pieces map one to one onto this lesson, which is a good sign that the shape is right.</p>',
          tip: 'Watch the permission prompt the next time Claude Code asks you something: it shows the resolved command, not the tool name. Copy that.',
        },
      ],
      gotchas: [
        'Matching on the tool <b>name</b> only recreates the writes-flag gate with more code. The argument pattern is the whole point.',
        'A specific <code>allow</code> must never override a general <code>deny</code> by accident. Severity order (deny > ask > allow) makes that impossible; "most specific wins" does not.',
        'Normalise the key before matching: expand <code>~</code>, resolve <code>..</code>, lower-case e-mail domains. <code>write_file("scratch/../.env")</code> matches <code>scratch/**</code> if you do not.',
        '"Always allow" with a raw value turns into <code>*</code> within a week. Make the human edit the pattern and record who added it.',
        'Session approvals must die with the session. A cache that survives a restart is a permanent allow nobody wrote down.',
        'An <code>auto</code> mode that ignores deny rules is <code>bypass</code>. Name it that, log it in red, and never ship it enabled.',
      ],
      tryit: [
        { task: 'Write <code>decide()</code> with severity order and the twelve rules from the first section. Test it with <code>bash("rm -rf build")</code> in mode auto, <code>write_file("scratch/a.md")</code> in mode ask, and <code>send_email("x@corp.example")</code> in mode ask.', sol: `import fnmatch
SEVERITY = {"deny": 3, "ask": 2, "allow": 1}

def decide(tool, key, rules, mode):
    matched = [r for r in rules if r[0] == tool and fnmatch.fnmatchcase(key, r[1])]
    if matched:
        best = max(matched, key=lambda r: SEVERITY[r[2]])
        return best[2], f"rule {best[0]}({best[1]})"
    return MODE_DEFAULT[mode](tool), "mode default"

print(decide("bash", "rm -rf build", RULES, "auto"))           # ('deny', 'rule bash(rm *)')
print(decide("write_file", "scratch/a.md", RULES, "ask"))      # ('allow', 'rule write_file(scratch/**)')
print(decide("send_email", "x@corp.example", RULES, "ask"))    # ('ask', 'rule send_email(*@corp.example)')` },
        { task: 'Move the rules into <code>policy.yaml</code>, write <code>load_rules()</code>, and add the five-case pytest from the lesson. Make the <code>.ssh</code> case pass by adding a deny rule.', hint: '<code>pip install pyyaml pytest</code>. The deny rule is <code>{ tool: write_file, pattern: "/Users/*/.ssh/**", decision: deny }</code>, but normalise <code>~</code> first.', sol: `import os, yaml

def load_rules(path):
    doc = yaml.safe_load(open(path))
    return [(r["tool"], r["pattern"], r["decision"]) for r in doc["rules"]]

def norm(tool, value):
    if tool in ("write_file", "read_file"):
        return os.path.normpath(os.path.expanduser(value))
    return value

# in permitted(): key = norm(block.name, str(block.input.get(spec["key_arg"], "")))
# policy.yaml gains:  - { tool: write_file, pattern: "/Users/*/.ssh/**", decision: deny }` },
        { task: 'Add the three approval scopes to <code>ask_human()</code>. Approve one <code>write_file</code> for the session, call it again with the same path (no prompt) and with a different path (prompt). Then restart the process and confirm the session approval is gone.', sol: `SESSION_ALLOW = set()   # (tool, key) — lives only in this process

def permitted(block, rules, mode):
    spec = TOOLS[block.name]
    key = norm(block.name, str(block.input.get(spec["key_arg"], "")))
    if (block.name, key) in SESSION_ALLOW:
        return True, "session approval"
    decision, reason = decide(block.name, key, rules, mode)
    if decision == "allow": return True, reason
    if decision == "deny":  return False, reason
    return ask_human(block, reason), reason       # may add to SESSION_ALLOW or the rules file

# Same path twice -> second call returns ("session approval") without a prompt.
# Different path -> prompt. New process -> SESSION_ALLOW is empty again.` },
      ],
      quiz: [
        { q: 'What is a policy rule made of?', opts: ['A tool name and a decision', 'A tool name, an argument pattern and a decision', 'A user name and a decision', 'A model id and a tool name'], a: 1, why: 'The argument pattern is what lets bash("git status") and bash("rm -rf") get different answers.' },
        { q: 'A call matches both <code>bash(rm *) deny</code> and <code>bash(*) ask</code>. What is the decision?', opts: ['ask, because it comes later in the file', 'deny, because deny beats ask', 'allow, because two rules cancel out', 'It depends on the mode'], a: 1, why: 'Severity order: deny > ask > allow, whatever the order in the file or the mode.' },
        { q: 'In <b>auto</b> mode, what still applies?', opts: ['Nothing; auto means allow everything', 'Deny rules', 'Only ask rules', 'Only session approvals'], a: 1, why: 'Auto removes interruptions, not the policy. Explicit deny rules still refuse.' },
        { q: 'What must an approval prompt show?', opts: ['The tool name', 'The resolved arguments, the consequence and the rule that fired', 'The model id and token count', 'The system prompt'], a: 1, why: 'A human can only decide on the actual command, path or recipient and what it does.' },
        { q: 'A user picks "always allow this pattern". What should happen?', opts: ['The tool is allowed forever with any arguments', 'A new allow rule with the (edited) pattern is written to the rules file with who and when', 'The decision is cached in memory', 'Nothing; always-allow is unsafe and ignored'], a: 1, why: 'A persistent approval is a rule. It belongs in the versioned file with an audit trail.' },
        { q: 'Why keep the rules in a file instead of in the loop code?', opts: ['Files are faster', 'Changes become reviewable diffs, environments can differ, and rules can be tested', 'The model reads the file', 'YAML is required by the API'], a: 1, why: 'Policy as data: version it, review it, test it, and vary it per environment.' },
      ],
      keywords: ['policy engine', 'allow / ask / deny', 'argument pattern', 'fnmatch', 'precedence', 'mode default', 'plan mode', 'approval scope', 'rules file', 'audit log', 'ask rate'],
      docs: [
        ['Claude Code permissions', 'https://code.claude.com/docs/en/permissions'],
        ['Tool use (Claude docs)', 'https://platform.claude.com/docs/en/build-with-claude/tool-use'],
      ],
      related: ['permission-gate', 'hooks', 'parallel-tools', 'observability', 'prompt-injection', 'claude-code-harness'],
    },

    // ───────────────────────────── hooks ─────────────────────────────
    {
      id: 'hooks',
      stage: 'deep',
      level: 3,
      e: '🪝',
      title: 'Hooks: deterministic code around every tool call',
      one: 'A hook is a function the harness runs <b>every time</b> at a fixed point: before a tool, after a tool, at the start or end of a run. Hooks are code, not prompts, so they never forget, never get persuaded, and never cost tokens.',
      why: 'Half of what people put in a system prompt should be a hook. "Never write outside the project", "run the formatter after editing", "do not paste secrets into the chat" — a prompt line is a request the model usually honours. A hook is a rule the harness always enforces. Hooks are also where you put the boring, valuable automation: format the file, run the tests, scan the output, append to the trace. Once you have a hook system, your harness gets a new feature without touching the loop.',
      remember: 'If it must happen every time, it is a hook, not a sentence in the prompt.',
      analogy: { e: '🚪', t: 'A factory has a scanner on every door. Nobody has to remember to check badges; the door does it. Pre-tool hooks are the scanner on the way in (is this allowed? is the path inside the plant?). Post-tool hooks are the scanner on the way out (nothing leaves with a secret in it, every box gets a label). The workers (the model) just walk through.' },
      sections: [
        {
          h: 'Where hooks sit in the loop',
          p: '<p>There are four natural points, and a hook is just a list of functions at each one:</p><table class="cmp-table"><tr><th>Point</th><th>Sees</th><th>Can</th><th>Typical jobs</th></tr><tr><td><b>run_start</b></td><td>goal, mode</td><td>add context, abort</td><td>load the memory file, check the kill switch, pin the goal</td></tr><tr><td><b>pre_tool</b></td><td>tool name + args (validated)</td><td>continue, <b>block</b> with a message, <b>modify</b> the args</td><td>path traversal check, secret detection in args, rewrite a path into the sandbox, policy decision</td></tr><tr><td><b>post_tool</b></td><td>name, args, result</td><td>continue, <b>modify</b> the result, add a side note</td><td>format a written file, run tests after an edit, scan output for secrets, truncate, trace</td></tr><tr><td><b>run_end</b></td><td>stop reason, totals</td><td>—</td><td>flush the trace, save memory, send metrics</td></tr></table><p>The permission gate from pass 6 is just one pre_tool hook. Truncation from pass 3 is one post_tool hook. Once you see them that way, the loop body shrinks to a few lines.</p>',
          code: `HOOKS = {"run_start": [], "pre_tool": [], "post_tool": [], "run_end": []}

def hook(point):
    def reg(fn):
        HOOKS[point].append(fn)
        return fn
    return reg

class Block(Exception):
    """Raised by a pre_tool hook to stop the call. The message goes to the model as a tool_result."""

def run_pre(block, args: dict) -> dict:
    for fn in HOOKS["pre_tool"]:
        args = fn(block.name, args) or args          # a hook may return modified args
    return args

def run_post(block, args: dict, result: str) -> str:
    for fn in HOOKS["post_tool"]:
        result = fn(block.name, args, result) or result
    return result`,
          tip: 'Hooks run in the order they were registered. Put the cheapest, strictest ones first (deny by path) and the expensive ones last (run tests).',
        },
        {
          h: 'Pre-tool hooks: the way in',
          p: '<p>A pre_tool hook sees the validated arguments before anything runs. Three things it does well:</p><ul><li><b>Block</b> what the policy or a hard rule forbids, with a message the model can act on.</li><li><b>Rewrite</b> arguments into a safe shape: a relative path becomes an absolute one inside the sandbox; a URL gets the allowlisted host enforced.</li><li><b>Add</b> something the tool needs: a run id, a scratch directory, a deadline.</li></ul>',
          code: `import os, re

PROJECT = os.path.realpath("/work/project")
SECRET = re.compile(r"(sk-ant-|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----)")

@hook("pre_tool")
def keep_paths_inside(name, args):
    if "path" in args:
        full = os.path.realpath(os.path.join(PROJECT, os.path.expanduser(args["path"])))
        if not full.startswith(PROJECT + os.sep):
            raise Block(f"Refused: {args['path']} is outside the project. Use a path under the project root.")
        return {**args, "path": full}                       # rewrite to the resolved absolute path

@hook("pre_tool")
def no_secrets_out(name, args):
    if name in ("send_email", "http_post", "write_file"):
        text = json.dumps(args)
        if SECRET.search(text):
            raise Block("Refused: the arguments contain something that looks like a credential.")

@hook("pre_tool")
def policy(name, args):                                   # the pass-6 gate, now just a hook
    ok, reason = permitted(name, args)
    if not ok:
        raise Block(f"DENIED: {reason}. Do not retry; propose an alternative or stop.")`,
          tip: 'Path traversal (<code>../../etc/passwd</code>, or a symlink that points outside) is the classic hole in a file tool. <code>realpath</code> resolves both. Check the resolved path, not the string the model sent.',
        },
        {
          h: 'Post-tool hooks: the way out',
          p: '<p>A post_tool hook sees the result before it goes back to the model. This is where automation lives:</p><ul><li>After <code>write_file</code> or <code>edit_file</code> on a <code>.py</code> file: run the formatter and, if tests exist, run them and <b>append the failures to the result</b>. The model now gets "file written; 2 tests fail: …" in one step instead of discovering it three steps later.</li><li>After any tool: scan the output for secrets and replace them, so a tool that reads <code>.env</code> cannot leak it into the context (and from there into a send).</li><li>After any tool: truncate head + tail, and write the trace line.</li></ul>',
          code: `import subprocess

@hook("post_tool")
def format_and_test(name, args, result):
    if name in ("write_file", "edit_file") and args["path"].endswith(".py"):
        subprocess.run(["ruff", "format", args["path"]], timeout=20)
        tests = subprocess.run(["pytest", "-q", "-x", "--no-header"], capture_output=True, text=True, timeout=120, cwd=PROJECT)
        if tests.returncode != 0:
            tail = tests.stdout[-1500:]
            return result + f"\\n\\n[post_tool] tests FAILED after this edit:\\n{tail}"
        return result + "\\n\\n[post_tool] formatted; tests pass."

@hook("post_tool")
def redact(name, args, result):
    return SECRET.sub("[REDACTED]", result)

@hook("post_tool")
def truncate(name, args, result):
    if len(result) > MAX_TOOL_OUTPUT:
        half = MAX_TOOL_OUTPUT // 2
        return result[:half] + f"\\n…[{len(result) - MAX_TOOL_OUTPUT} chars cut]…\\n" + result[-half:]
    return result

@hook("post_tool")
def trace_it(name, args, result):
    trace(rid, "result", name=name, chars=len(result))`,
          tip: 'Order matters on the way out too: redact <b>before</b> truncate (so the secret is not hidden by the cut and leaked by the tail), and trace last so it records what the model actually received.',
        },
        {
          h: 'The dispatch with hooks in place',
          p: '<p>With hooks, <code>dispatch()</code> is a pipeline: validate → pre hooks → run → post hooks. A <code>Block</code> from any pre hook becomes a <code>tool_result</code> with <code>is_error</code>, exactly like a tool error. The model sees why and replans. Nothing raises out of dispatch, ever.</p>',
          code: `def dispatch(block):
    spec = TOOLS.get(block.name)
    if spec is None:
        return err(block, f"No such tool '{block.name}'. Available: {', '.join(TOOLS)}")
    try:
        args = spec["args"](**block.input).model_dump()     # schema validation (pass 2)
        args = run_pre(block, args)                          # may Block or rewrite
        out = str(spec["fn"](**args))
    except Block as b:
        return err(block, str(b))
    except ValidationError as e:
        return err(block, f"Invalid arguments: {e.errors()}. Fix and retry.")
    except Exception as e:
        return err(block, f"{type(e).__name__}: {e}")
    out = run_post(block, args, out)                         # format, test, redact, truncate, trace
    return {"type": "tool_result", "tool_use_id": block.id, "content": out}`,
          widget: { id: 'hooks-play', title: 'Walk a call through the hook chain', try: 'send different tool calls through the pre and post hooks and see which hook blocks, rewrites or annotates.' },
        },
        {
          h: 'Run-level hooks and the kill switch',
          p: '<p><code>run_start</code> and <code>run_end</code> are where the harness talks to the outside world. Start: load the memory file into the first message, record the system-prompt hash, check the kill switch. End: flush the trace, save memory, push metrics. The kill switch is a good example of something that is <i>only</i> safe as a hook: a flag the loop checks at the top of every step, before the model call, that no prompt can talk it out of.</p>',
          code: `KILL_FILE = "/work/STOP"

@hook("run_start")
def load_memory(ctx):
    if os.path.exists("/work/memory.md"):
        ctx["messages"][0]["content"] += "\\n\\n<memory>\\n" + open("/work/memory.md").read() + "\\n</memory>"
    ctx["system_sha"] = hashlib.sha256(SYSTEM.encode()).hexdigest()[:12]

def check_kill():                      # called at the top of every loop step
    if os.path.exists(KILL_FILE):
        raise Stop("kill switch")

@hook("run_end")
def flush(ctx):
    trace(ctx["rid"], "stop", reason=ctx["stop_reason"], steps=ctx["steps"], usd=round(ctx["usd"], 4))
    metrics.push(run=ctx["rid"], steps=ctx["steps"], usd=ctx["usd"], stop=ctx["stop_reason"])`,
          tip: 'Memory loaded by a hook is still <b>text the model reads as true</b>. Wrap it in a tag and say what it is, exactly like tool output. A poisoned memory file steers every future run.',
        },
        {
          h: 'Rules for writing hooks',
          p: '<table class="cmp-table"><tr><th>Rule</th><th>Why</th></tr><tr><td><b>Fast</b> (milliseconds for pre hooks)</td><td>They run on every call. A slow pre hook slows every step; put slow work (tests) in post hooks, with a timeout.</td></tr><tr><td><b>Idempotent</b></td><td>A run can be replayed. A hook that sends a Slack message every time it sees a write will send it on every replay.</td></tr><tr><td><b>Deterministic</b></td><td>No model calls inside a hook. The point of a hook is that it does not have an opinion.</td></tr><tr><td><b>Logged</b></td><td>When a hook blocks or rewrites, write a trace line. "The agent could not edit the file" is unexplainable without it.</td></tr><tr><td><b>Fail closed on the way in, open on the way out</b></td><td>A crashing pre hook blocks the call (safe). A crashing post hook should not lose the tool result; catch, log, return the original.</td></tr></table>',
          code: `def run_post(block, args, result):
    for fn in HOOKS["post_tool"]:
        try:
            result = fn(block.name, args, result) or result
        except Exception as e:                                # fail open: keep the result, log the hook
            trace(rid, "hook_error", hook=fn.__name__, error=repr(e))
    return result`,
        },
        {
          h: 'A shipped example: Claude Code hooks',
          p: '<p>Claude Code exposes the same points to users: <code>PreToolUse</code>, <code>PostToolUse</code>, <code>Stop</code> and a few more (session start, notifications, sub-agent stop). A hook is a shell command configured in settings, matched on the tool name. The harness pipes the tool call as JSON into the command; the command answers with an exit code (0 continue, 2 block with the message on stderr shown to the model) or with JSON that can change the decision or add context. People use them exactly as above: block edits to certain paths, run a formatter after every edit, run a linter and feed the output back, log every bash command to a file.</p>',
          tip: 'If you want to see the pattern working before you write your own, add one PostToolUse hook to Claude Code that runs your formatter after <code>Edit</code>. It takes five minutes and you will never go back to "please format the file" in a prompt.',
        },
      ],
      gotchas: [
        'A rule in the system prompt is honoured most of the time. A hook is honoured every time. Anything safety-related belongs in a hook.',
        'Checking the path string instead of <code>realpath</code> misses <code>..</code> and symlinks. Resolve first, then compare to the project root with a trailing separator.',
        'Redact before truncate. Otherwise a secret in the cut middle can survive in the tail.',
        'A post hook that runs the full test suite on every edit turns a 2-second step into a 2-minute one. Run the fast subset (<code>-x</code>, the touched module) and let the agent ask for the full suite.',
        'Hooks that call the model are not hooks; they are more agent. Keep them deterministic.',
        'A crashing post hook must not swallow the tool result. Fail open on the way out, closed on the way in.',
      ],
      tryit: [
        { task: 'Add a <code>pre_tool</code> hook that keeps every <code>path</code> argument inside the project with <code>realpath</code>. Ask the agent to read <code>../../etc/hosts</code> and confirm it gets a refusal as a tool_result and recovers.', sol: `@hook("pre_tool")
def keep_paths_inside(name, args):
    if "path" in args:
        full = os.path.realpath(os.path.join(PROJECT, os.path.expanduser(args["path"])))
        if not full.startswith(PROJECT + os.sep):
            raise Block(f"Refused: {args['path']} resolves outside the project.")
        return {**args, "path": full}

# Trace shows: tool read_file(../../etc/hosts) -> result is_error "Refused: ..." -> next step the model
# calls list_files or asks what you meant. No exception ever left dispatch().` },
        { task: 'Add a <code>post_tool</code> hook that runs <code>pytest -q -x</code> after any <code>write_file</code> to a <code>.py</code> file and appends the failures to the result. Make the agent introduce a bug and watch it fix it in the next step.', hint: 'Use <code>capture_output=True, text=True, timeout=120</code>. Append only the last ~1500 chars.', sol: `@hook("post_tool")
def tests_after_edit(name, args, result):
    if name == "write_file" and args["path"].endswith(".py"):
        t = subprocess.run(["pytest", "-q", "-x", "--no-header"], capture_output=True, text=True, timeout=120, cwd=PROJECT)
        status = "pass" if t.returncode == 0 else "FAIL:\\n" + t.stdout[-1500:]
        return result + f"\\n\\n[post_tool] tests {status}"
    return result` },
        { task: 'Write a redaction hook for API keys and private keys, and prove the order matters: put it after truncation, read a file with a key near the end, and show the key leaks; then move it before truncation.', sol: `SECRET = re.compile(r"(sk-ant-[A-Za-z0-9_-]+|-----BEGIN [A-Z ]*PRIVATE KEY-----)")

@hook("post_tool")
def redact(name, args, result):
    return SECRET.sub("[REDACTED]", result)

# Register order A: truncate, redact  -> the key sits in the kept tail, redact catches it (fine),
# but a key in the cut middle was never seen; worse, with order "redact after a *head-only* cut"
# the tail is not inspected. Register order B: redact, then truncate -> every byte is scanned first.
# Rule: scan the whole output, then cut.` },
      ],
      quiz: [
        { q: 'What makes a hook different from a line in the system prompt?', opts: ['Hooks are written in YAML', 'A hook is code that runs every time; a prompt line is a request the model usually follows', 'Hooks cost more tokens', 'Prompts are faster'], a: 1, why: 'Hooks are deterministic enforcement. Prompts are persuasion.' },
        { q: 'A <code>pre_tool</code> hook decides a call must not run. How does it stop it?', opts: ['It calls <code>sys.exit()</code>', 'It raises a Block that dispatch turns into a tool_result with is_error', 'It deletes the tool from the registry', 'It edits the system prompt'], a: 1, why: 'The refusal goes back to the model as feedback, like any tool error. Nothing raises out of dispatch.' },
        { q: 'In which order should the output hooks run?', opts: ['truncate, redact, trace', 'redact, truncate, trace', 'trace, truncate, redact', 'Order does not matter'], a: 1, why: 'Scan everything for secrets first, then cut, then record what the model actually received.' },
        { q: 'Why check <code>realpath</code> rather than the path string?', opts: ['It is faster', 'It resolves <code>..</code> and symlinks, which a string check misses', 'The API requires absolute paths', 'realpath removes secrets'], a: 1, why: 'Path traversal hides in .. and symlinks. Resolve, then compare to the project root.' },
        { q: 'A post hook crashes. What should happen to the tool result?', opts: ['The run stops', 'The result is dropped', 'The original result is kept and the hook error is logged', 'The model is asked what to do'], a: 2, why: 'Fail open on the way out: never lose a tool result because of a side job. Fail closed on the way in.' },
        { q: 'Which of these should NOT be inside a hook?', opts: ['Running a formatter', 'A call to the model to decide if the edit is good', 'A regex scan for credentials', 'Writing a trace line'], a: 1, why: 'Hooks are deterministic. A model call inside a hook is more agent, with none of the guarantees.' },
      ],
      keywords: ['hook', 'pre_tool', 'post_tool', 'run_start', 'run_end', 'block / modify / continue', 'path traversal', 'realpath', 'redaction', 'idempotent', 'fail closed', 'kill switch', 'PreToolUse'],
      docs: [
        ['Claude Code hooks', 'https://code.claude.com/docs/en/hooks'],
        ['Tool use (Claude docs)', 'https://platform.claude.com/docs/en/build-with-claude/tool-use'],
      ],
      related: ['policy-engine', 'errors-as-feedback', 'permission-gate', 'observability', 'prompt-injection', 'coding-harness', 'claude-code-harness'],
    },

    // ───────────────────────────── error-taxonomy ─────────────────────────────
    {
      id: 'error-taxonomy',
      stage: 'deep',
      level: 3,
      e: '🚑',
      title: 'Errors: what to retry, what to surface, what to stop on',
      one: 'Three families of failure hit a harness: <b>API errors</b> from the model service, <b>stop reasons</b> that are not errors but need handling, and <b>tool errors</b>. Each family has a right reaction, and "retry everything" is the wrong one for all three.',
      why: 'An agent that retries a 400 forever burns money and never finishes. An agent that gives up on the first 529 is flaky in production. An agent that retries <code>send_email</code> after a timeout sends it twice. The reactions are different because the causes are different. The only way to get them right every time is to sort each error into its family before deciding. This lesson is that sorting table, plus the three patterns (backoff, circuit breaker, idempotency) that make the reactions safe.',
      remember: 'Fix 4xx, back off on 429/5xx, surface refusals, feed tool errors back, and never retry an irreversible step blindly.',
      analogy: { e: '🏥', t: 'A triage nurse does not treat; they sort. A sprained ankle waits (retry later). A wrong form is sent back to be fixed (400). An allergic reaction gets a doctor now (refusal, surface it). And nobody re-gives a dose because the first one "might not have worked" (irreversible tools). Your harness needs the same sorting before any treatment.' },
      sections: [
        {
          h: 'Family 1: API errors — by status code',
          p: '<p>The model service answers with an HTTP status. The SDK turns each one into a typed exception. The table is the whole decision:</p><table class="cmp-table"><tr><th>Code · type</th><th>Python exception</th><th>Means</th><th>Reaction</th></tr><tr><td>400 <code>invalid_request_error</code></td><td><code>BadRequestError</code></td><td>Your request is wrong: roles not alternating, a parameter the model rejects, a bad tool schema, a thinking block from an edited history</td><td><b>Never retry.</b> Fix the request. Log the message; it names the field.</td></tr><tr><td>401 / 403</td><td><code>AuthenticationError</code> / <code>PermissionDeniedError</code></td><td>Credentials or access</td><td>Stop. A human fixes keys and org settings.</td></tr><tr><td>404 <code>not_found_error</code></td><td><code>NotFoundError</code></td><td>Model id typo, retired model, or a model your org cannot use</td><td>Stop. Check the id against <code>GET /v1/models</code>.</td></tr><tr><td>413 <code>request_too_large</code></td><td><code>APIStatusError</code> (no dedicated class; check <code>e.status_code</code>)</td><td>Too many tokens or bytes</td><td>Stop this attempt; compact or truncate, then retry once.</td></tr><tr><td>429 <code>rate_limit_error</code></td><td><code>RateLimitError</code></td><td>Requests or tokens per minute exceeded</td><td><b>Back off</b>, honour <code>retry-after</code>, cap concurrency.</td></tr><tr><td>500 <code>api_error</code></td><td><code>InternalServerError</code></td><td>Service problem</td><td>Back off with jitter, a few times.</td></tr><tr><td>529 <code>overloaded_error</code></td><td><code>InternalServerError</code> (<code>e.type == "overloaded_error"</code>)</td><td>Capacity</td><td>Back off with jitter; consider a less loaded model for non-critical work.</td></tr><tr><td>Connection error / timeout</td><td><code>APIConnectionError</code></td><td>Network, DNS, a request that never got an answer</td><td>Retry; but see the irreversible-step rule below.</td></tr></table>',
          code: `import anthropic

try:
    reply = client.messages.create(model="claude-opus-5-5", max_tokens=16000, system=SYSTEM, tools=schemas, messages=messages)
except anthropic.BadRequestError as e:        # 400 — our bug, never retry
    raise HarnessBug(f"invalid request: {e.message}") from e
except anthropic.NotFoundError as e:          # 404 — bad model id / not available
    raise HarnessBug(f"model not found: {e.message}") from e
except anthropic.RateLimitError as e:         # 429 — the SDK already retried twice; we are still throttled
    return backoff_and_requeue(e)
except anthropic.APIStatusError as e:         # any other non-2xx (401, 403, 413, 500, 529 …)
    if e.type in ("overloaded_error", "api_error"):
        return backoff_and_requeue(e)
    raise                                     # credentials, size: a human looks
except anthropic.APIConnectionError as e:     # no response at all
    return backoff_and_requeue(e)`,
          tip: 'Catch most-specific first. One broad <code>except APIStatusError</code> throws away the one fact you need: is it retryable? <code>e.type</code> gives the API error type string ("rate_limit_error", "overloaded_error", …) if you prefer names to status codes.',
        },
        {
          h: 'The SDK already retries — know what it does',
          p: '<p>Before your code sees a 429 or a 5xx, the SDK has already retried it: the default is <code>max_retries=2</code> with exponential backoff, for 408, 409, 429, 5xx and connection errors. Two things follow:</p><ul><li>When you <i>do</i> catch a <code>RateLimitError</code>, three attempts have failed. Your reaction should be slower than "try again now": wait longer, or put the run back on the queue.</li><li>The default request timeout is 10 minutes, and retries multiply it: wall clock can reach <b>timeout × (max_retries + 1)</b>, half an hour for one call. Set both explicitly for an agent step.</li></ul>',
          code: `client = anthropic.Anthropic(
    max_retries=3,       # 408/409/429/5xx/connection errors, exponential backoff, inside the SDK
    timeout=120.0,       # seconds per attempt; an agent step should not take 10 minutes
)
# One call can now take up to 120 s × 4 attempts = 8 minutes of wall clock. Your run-level
# wall-clock cap (pass 4) must be bigger than that, or it fires in the middle of a healthy retry.`,
          tip: 'A streaming request is a different animal: the timeout covers the <i>gap</i> between events, not the whole response. Long answers stream for minutes without timing out; a stalled stream does time out.',
        },
        {
          h: 'Family 2: stop reasons that need handling',
          p: '<p>A 200 OK is not "done". The reply carries a <code>stop_reason</code>, and four of its values need code even though nothing failed:</p><table class="cmp-table"><tr><th>stop_reason</th><th>Means</th><th>Reaction</th></tr><tr><td><code>end_turn</code></td><td>The model finished</td><td>Return the text.</td></tr><tr><td><code>tool_use</code></td><td>Run tools</td><td>The normal loop.</td></tr><tr><td><code>max_tokens</code></td><td>Output was cut off by your limit</td><td>If a tool call was cut, the <code>input</code> may be incomplete: do not run it; re-issue the step with a higher <code>max_tokens</code> or ask for a shorter answer. If text was cut, append and ask to continue.</td></tr><tr><td><code>pause_turn</code></td><td>A server-side tool (web search, code execution) hit its iteration limit</td><td>Append the reply as an assistant message and call again. Do <b>not</b> add a "continue" user message. Cap continuations (say 5).</td></tr><tr><td><code>refusal</code></td><td>A safety classifier declined; <code>stop_details</code> has a category</td><td><b>Surface it</b> to the user or log. Never auto-retry the same content; a retry is the same answer at twice the price. For eligible models the server-side <code>fallbacks</code> parameter can route by category.</td></tr></table>',
          code: `reply = call_model(messages)
if reply.stop_reason == "refusal":
    trace(rid, "refusal", category=getattr(reply.stop_details, "category", None))
    return Outcome("refused", "The model declined this request; a person should look at it.")
if reply.stop_reason == "max_tokens":
    if any(b.type == "tool_use" for b in reply.content):
        return retry_step(max_tokens=32000)          # the tool input may be truncated JSON; do not run it
    messages.append({"role": "assistant", "content": reply.content})
    messages.append({"role": "user", "content": "Continue exactly where you stopped."})
    continue
if reply.stop_reason == "pause_turn":
    messages.append({"role": "assistant", "content": reply.content})
    continuations += 1
    if continuations > 5: return Outcome("stuck", "server tool loop did not converge")
    continue`,
          tip: 'Always read <code>stop_reason</code> before you read <code>content</code>. On a refusal the content is not the answer you want to show anyone, and <code>stop_details</code> is only set when <code>stop_reason == "refusal"</code>.',
        },
        {
          h: 'Family 3: tool errors — transient or permanent',
          p: '<p>Tool errors come back as <code>tool_result</code> with <code>is_error</code> (pass 3). The question is who should react: the harness (retry quietly) or the model (replan). Sort by whether a second identical attempt could succeed:</p><table class="cmp-table"><tr><th>Kind</th><th>Examples</th><th>Who reacts</th><th>How</th></tr><tr><td><b>Transient</b></td><td>Network timeout, HTTP 503 from an internal API, a database lock, a rate limit on a third party</td><td>Harness</td><td>Retry a <b>bounded</b> number of times with backoff <i>inside the tool</i>, then return the error.</td></tr><tr><td><b>Permanent</b></td><td>File not found, validation error, permission denied, 404 from an API, "no rows"</td><td>Model</td><td>Return <code>is_error</code> with a message that says what to do differently. Never retry the same call.</td></tr><tr><td><b>Structural</b></td><td>Unknown tool name, malformed arguments</td><td>Model</td><td>Return the list of real tools / the validation errors.</td></tr></table>',
          code: `import random, time, requests

def with_retries(fn, attempts=3, base=0.5, retry_on=(requests.ConnectionError, requests.Timeout)):
    """Bounded retries with exponential backoff + jitter, for TRANSIENT failures inside a tool."""
    for i in range(attempts):
        try:
            return fn()
        except retry_on as e:
            if i == attempts - 1:
                raise
            time.sleep(base * (2 ** i) + random.uniform(0, 0.25))

@tool("fetch_url", "...", FetchArgs)
def fetch_url(url: str) -> str:
    r = with_retries(lambda: requests.get(url, timeout=10))
    if r.status_code == 404:
        raise ValueError(f"{url} returned 404 — the page does not exist; try a search first")   # permanent -> model
    if r.status_code >= 500:
        raise RuntimeError(f"{url} returned {r.status_code} after 3 attempts")                    # transient, exhausted
    return r.text[:20000]`,
          tip: 'Jitter (the random extra) matters when many runs retry at once: without it they all come back at the same moment and knock the service over again. Also honour <code>Retry-After</code> headers when a service sends them.',
        },
        {
          h: 'Never retry an irreversible step blindly',
          p: '<p>A timeout is ambiguous: the request may have failed before it arrived, or succeeded and the <i>answer</i> got lost. For a read that does not matter. For <code>send_email</code>, <code>charge_card</code> or <code>git push</code> it is the difference between one and two. The rule has two halves:</p><ol><li><b>Idempotency key</b>: every irreversible call carries a key (run id + step), and the receiving side ignores a repeat with the same key. Many APIs support this natively (payment providers, mail APIs); for your own tools, keep a small table of keys already done.</li><li><b>If there is no key, do not retry.</b> Return the ambiguous result to the model ("the send timed out; it may or may not have gone"), and let the policy ask a human before trying again.</li></ol>',
          code: `DONE = {}   # idempotency_key -> result; in production a table with a TTL

@tool("send_email", "Send mail on the user's behalf. Irreversible.", SendArgs, writes=True)
def send_email(to: str, subject: str, body: str, idempotency_key: str) -> str:
    if idempotency_key in DONE:
        return DONE[idempotency_key] + " (already sent; duplicate suppressed)"
    resp = mail_api.send(to=to, subject=subject, body=body, idempotency_key=idempotency_key)
    DONE[idempotency_key] = f"sent, id={resp.id}"
    return DONE[idempotency_key]

# The harness fills the key, not the model:
args["idempotency_key"] = f"{rid}/{step}/{block.id}"`,
          tip: 'The key is built by the harness from the run id, the step and the <code>tool_use_id</code>, so a replay of the same trace produces the same key and the same suppressed duplicate. This is also what makes crash recovery safe (see the state-machine lesson).',
        },
        {
          h: 'Circuit breakers and surfacing partial results',
          p: '<p>If a tool fails five times in a run, the sixth call is not going to work, and the model will keep trying because each error looks new to it. A <b>circuit breaker</b> counts failures per tool per run; after N it "opens": the tool returns immediately with "this tool is unavailable for the rest of the run; use another approach or stop", and the harness flags the run for a human. The same idea applies at the run level: when the budget, the breaker or a refusal stops a run, return <b>what you have</b> (the partial answer, the files written so far, the trace) instead of a bare "failed".</p>',
          code: `class Breaker:
    def __init__(self, threshold=4):
        self.fail = {}          # tool -> consecutive failures
        self.open = set()
        self.threshold = threshold
    def record(self, tool, ok):
        if ok: self.fail[tool] = 0; return
        self.fail[tool] = self.fail.get(tool, 0) + 1
        if self.fail[tool] >= self.threshold:
            self.open.add(tool); trace(rid, "breaker_open", tool=tool)
    def check(self, block):
        if block.name in self.open:
            return err(block, f"{block.name} failed {self.threshold} times in a row and is disabled for this run. "
                              "Use a different approach or answer with what you have.")

def finish(outcome, messages, budget):
    partial = last_text(messages)
    trace(rid, "stop", reason=outcome, steps=budget.steps, usd=budget.usd)
    return {"status": outcome, "partial_answer": partial, "trace": f"runs/{rid}.jsonl",
            "needs_human": outcome in ("refused", "breaker_open", "budget")}`,
          widget: { id: 'error-taxonomy', title: 'Sort the error', try: 'pick an error and see which family it is, who should react, and whether a retry is safe.' },
        },
        {
          h: 'The whole table on one page',
          p: '<table class="cmp-table"><tr><th>You see</th><th>Family</th><th>Retry?</th><th>Reaction</th></tr><tr><td>400 / 401 / 403 / 404</td><td>API</td><td>❌</td><td>Fix request or access; stop the run</td></tr><tr><td>413</td><td>API</td><td>once, after shrinking</td><td>Compact / truncate</td></tr><tr><td>429</td><td>API</td><td>✅ backoff</td><td>Honour retry-after; lower concurrency</td></tr><tr><td>500 / 529 / connection</td><td>API</td><td>✅ backoff + jitter</td><td>Bounded; then requeue the run</td></tr><tr><td><code>max_tokens</code></td><td>stop reason</td><td>re-issue</td><td>Raise the limit or shorten; never run a cut tool input</td></tr><tr><td><code>pause_turn</code></td><td>stop reason</td><td>✅ continue</td><td>Append reply, call again, cap continuations</td></tr><tr><td><code>refusal</code></td><td>stop reason</td><td>❌</td><td>Surface; a human decides</td></tr><tr><td>Transient tool error</td><td>tool</td><td>✅ bounded, inside the tool</td><td>Then is_error to the model</td></tr><tr><td>Permanent tool error</td><td>tool</td><td>❌</td><td>is_error with what to do differently</td></tr><tr><td>Irreversible tool timed out</td><td>tool</td><td>only with an idempotency key</td><td>Otherwise return the ambiguity; policy asks a human</td></tr><tr><td>Budget / breaker / loop detection</td><td>harness</td><td>❌</td><td>Stop with partial results and the trace; flag for a human</td></tr></table>',
        },
      ],
      gotchas: [
        'Retrying a 400 never helps. The request is wrong; read the message, it names the field.',
        'By the time you catch a <code>RateLimitError</code> the SDK has already retried. Wait longer or requeue; do not hammer.',
        'The default 10-minute timeout times the retries is half an hour for one call. Set <code>timeout</code> and <code>max_retries</code> for agent steps, and make the run-level wall clock bigger than their product.',
        'A tool call cut by <code>max_tokens</code> can have truncated JSON input. Do not run it; re-issue the step.',
        'Retrying <code>send_email</code> after a timeout without an idempotency key is how customers get two emails.',
        'A refusal retried with the same content is the same refusal at twice the cost. Surface it.',
        'Without a circuit breaker, a dead tool looks new to the model on every step and eats the whole budget.',
      ],
      tryit: [
        { task: 'Write the typed exception chain around your model call, with <code>max_retries=3</code> and <code>timeout=120</code>. Force a 404 by setting the model id to <code>claude-opus-5.5</code> (dot instead of dash) and confirm the run stops at once with a clear message instead of retrying.', sol: `client = anthropic.Anthropic(max_retries=3, timeout=120.0)

def call_model(messages):
    try:
        return client.messages.create(model=MODEL, max_tokens=16000, system=SYSTEM, tools=schemas, messages=messages)
    except anthropic.NotFoundError as e:
        raise HarnessBug(f"model not found: {e.message}") from e        # stops immediately, no retries
    except anthropic.BadRequestError as e:
        raise HarnessBug(f"invalid request: {e.message}") from e
    except anthropic.RateLimitError as e:
        raise Requeue("rate limited after SDK retries") from e
    except anthropic.APIStatusError as e:
        if e.type in ("overloaded_error", "api_error"): raise Requeue(e.type) from e
        raise
    except anthropic.APIConnectionError as e:
        raise Requeue("connection") from e
# MODEL = "claude-opus-5.5" -> NotFoundError: "model: claude-opus-5.5" -> HarnessBug, run stops.` },
        { task: 'Give <code>fetch_url</code> bounded retries with jitter for connection errors only, and make 404 a permanent error the model can act on. Test both with a URL that does not resolve and a URL that returns 404.', hint: '<code>https://example.com/does-not-exist</code> returns 404; <code>https://no-such-host.invalid/</code> raises a ConnectionError.', sol: `def with_retries(fn, attempts=3, base=0.5):
    for i in range(attempts):
        try:
            return fn()
        except (requests.ConnectionError, requests.Timeout):
            if i == attempts - 1: raise
            time.sleep(base * 2 ** i + random.uniform(0, 0.25))

@tool("fetch_url", "...", FetchArgs)
def fetch_url(url: str) -> str:
    r = with_retries(lambda: requests.get(url, timeout=10))
    if r.status_code == 404:
        raise ValueError(f"{url} -> 404: the page does not exist. Search for the right URL first.")
    r.raise_for_status()
    return r.text[:20000]
# no-such-host.invalid: 3 attempts (~1.75 s), then ConnectionError -> is_error "ConnectionError: ..."
# example.com/does-not-exist: one attempt, ValueError -> is_error with the hint; the model searches.` },
        { task: 'Add a per-tool circuit breaker with threshold 3. Point <code>read_file</code> at a directory that does not exist, ask a question that needs it, and confirm the fourth call returns the "disabled for this run" message and the run ends with a partial answer and <code>needs_human: true</code>.', sol: `breaker = Breaker(threshold=3)

def dispatch(block):
    blocked = breaker.check(block)
    if blocked: return blocked
    result = _dispatch(block)                   # the usual validate/run/post pipeline
    breaker.record(block.name, ok=not result.get("is_error"))
    return result

# Trace: result ok=false ×3 -> breaker_open tool=read_file -> 4th call returns the disabled message
# -> model answers with what it has -> finish("breaker_open") -> {"needs_human": true, "partial_answer": "..."}` },
      ],
      quiz: [
        { q: 'The API returns 400 <code>invalid_request_error</code>. What do you do?', opts: ['Retry with backoff', 'Fix the request; never retry it unchanged', 'Switch to a cheaper model', 'Wait for retry-after'], a: 1, why: 'A 400 is your bug: roles, parameters, schema or an edited history. Retrying sends the same wrong request.' },
        { q: 'You catch a <code>RateLimitError</code> in your code. How many attempts have already been made with default settings?', opts: ['One', 'Three (the SDK retried twice)', 'Ten', 'None; the SDK does not retry'], a: 1, why: 'max_retries defaults to 2, so your handler runs after the third failure. React slower: wait longer or requeue.' },
        { q: '<code>stop_reason</code> is <code>max_tokens</code> and the reply contains a <code>tool_use</code> block. What is the right reaction?', opts: ['Run the tool; the input is probably fine', 'Do not run it; re-issue the step with a higher max_tokens', 'Return the partial text as the answer', 'Retry with the same max_tokens'], a: 1, why: 'The tool input may be truncated JSON. Running it is unsafe; re-issue with room to finish.' },
        { q: 'A <code>send_email</code> call times out. When is a retry safe?', opts: ['Always; timeouts mean it did not happen', 'Only when the call carries an idempotency key the receiver honours', 'Never', 'After 30 seconds'], a: 1, why: 'A timeout is ambiguous. With a key, a duplicate is suppressed; without one, return the ambiguity and let a human decide.' },
        { q: 'Which tool error should the <b>model</b> handle rather than the harness retrying?', opts: ['A connection timeout to an internal API', 'A database lock', 'File not found', 'A 503 from a third party'], a: 2, why: 'File not found is permanent: the same call never succeeds. The model needs to choose a different path.' },
        { q: 'What does a circuit breaker add to a harness?', opts: ['Faster tool calls', 'After N failures the tool is disabled for the run and a human is flagged, instead of the model retrying until the budget is gone', 'Automatic retries of every tool', 'A larger context window'], a: 1, why: 'Each error looks new to the model. The breaker stops the pattern and surfaces it.' },
      ],
      keywords: ['error taxonomy', 'BadRequestError', 'RateLimitError', 'APIStatusError', 'APIConnectionError', 'overloaded_error', 'max_retries', 'timeout', 'stop_reason', 'max_tokens', 'pause_turn', 'refusal', 'stop_details', 'transient vs permanent', 'backoff with jitter', 'idempotency key', 'circuit breaker', 'partial results'],
      docs: [
        ['API errors (Claude docs)', 'https://platform.claude.com/docs/en/api/errors'],
        ['Tool use (Claude docs)', 'https://platform.claude.com/docs/en/build-with-claude/tool-use'],
      ],
      related: ['errors-as-feedback', 'stop-conditions', 'parallel-tools', 'deploy-agent', 'run-state-machine', 'observability', 'tool-calling'],
    },
  ]);
})(window.SD);
