// AI Agents lessons — 🧬 Harness engineering, in depth (deep), part C:
// the run as a state machine, a coding-agent harness, the Claude Code case study, harness metrics.
(function (SD) {
  'use strict';
  SD.agAdd([

    // ───────────────────────────── run-state-machine ─────────────────────────────
    {
      id: 'run-state-machine',
      stage: 'deep',
      level: 3,
      e: '🔄',
      title: 'The run as a state machine: checkpoints, resume, replay',
      one: 'A run is not “a function that returns a string”. It is a <b>state machine</b> that can pause for a human, crash halfway, be cancelled, or be replayed for free from its trace. Treat it like one and the hard cases become boring.',
      why: 'The first version of every harness is one Python function. It works until the process dies at step 14 of 20 (a deploy, an out-of-memory kill, a laptop lid). Now you do not know whether the email at step 13 was sent. You cannot resume, because the messages were only in memory. You cannot reproduce the bug, because the model is not deterministic (the same input can give a different answer). Checkpoints, explicit states and replay fix all three. They also let a run wait a week for a human to click “approve”, then carry on as if nothing happened.',
      remember: 'Checkpoint after every step, re-run a pending tool only if it is idempotent, and replay from the trace so a bug costs zero tokens to reproduce.',
      analogy: { e: '🎮', t: 'A video game with save points. If the power goes out, you load the last save and continue — you do not start from the beginning. If you want to show a friend how you beat the boss, you play back the recording: the same inputs, the same result, no boss fight needed. The save point is the checkpoint; the recording is the trace; the playback is replay.' },
      sections: [
        {
          h: 'The states a run can be in',
          p: '<p>Write the states down before you write the loop. A <b>state</b> is a named situation the run can be in; a <b>transition</b> is an allowed move between two states. Everything else in this lesson hangs off this table.</p><table class="cmp-table"><tr><th>State</th><th>Meaning</th><th>Moves to</th></tr><tr><td><code>created</code></td><td>Goal and config saved, nothing called yet</td><td><code>running</code></td></tr><tr><td><code>running</code></td><td>The loop is making model and tool calls</td><td><code>waiting_approval</code>, <code>done</code>, <code>failed</code>, <code>cancelled</code>, <code>budget_exhausted</code></td></tr><tr><td><code>waiting_approval</code></td><td>A gated tool call is waiting for a human; the process may exit</td><td><code>running</code> (approved or denied), <code>cancelled</code></td></tr><tr><td><code>done</code></td><td>The model stopped asking for tools (<code>end_turn</code>)</td><td>— (terminal)</td></tr><tr><td><code>failed</code></td><td>A harness or API error that retries could not fix</td><td>— (terminal, keeps the trace)</td></tr><tr><td><code>cancelled</code></td><td>A human or the kill switch stopped it at a safe point</td><td>— (terminal)</td></tr><tr><td><code>budget_exhausted</code></td><td>Step, time or spend cap fired</td><td>— (terminal, partial answer saved)</td></tr></table><p>Two rules make this useful. First, <b>terminal states are final</b>: nothing moves out of <code>done</code>. Second, the state lives <b>outside the process</b> (a database row or a file), so a dashboard, a webhook and a second worker all see the same thing.</p>',
          code: `from enum import Enum

class RunState(str, Enum):
    CREATED = "created"
    RUNNING = "running"
    WAITING_APPROVAL = "waiting_approval"
    DONE = "done"
    FAILED = "failed"
    CANCELLED = "cancelled"
    BUDGET_EXHAUSTED = "budget_exhausted"

TERMINAL = {RunState.DONE, RunState.FAILED, RunState.CANCELLED, RunState.BUDGET_EXHAUSTED}

ALLOWED = {
    RunState.CREATED: {RunState.RUNNING},
    RunState.RUNNING: {RunState.WAITING_APPROVAL, RunState.DONE, RunState.FAILED,
                       RunState.CANCELLED, RunState.BUDGET_EXHAUSTED},
    RunState.WAITING_APPROVAL: {RunState.RUNNING, RunState.CANCELLED},
}

def transition(run, new_state):
    if new_state not in ALLOWED.get(run.state, set()):
        raise ValueError(f"illegal move {run.state} -> {new_state}")
    run.state = new_state
    save_checkpoint(run)          # the state change is itself checkpointed`,
          tip: 'An <b>illegal transition</b> is a bug you want to crash on loudly in development. “A done run started running again” is how duplicate emails happen.',
        },
        {
          h: 'What a checkpoint holds',
          p: '<p>A <b>checkpoint</b> is a snapshot of everything you need to continue the run from this exact point on a different machine. Not just the messages.</p><table class="cmp-table"><tr><th>Field</th><th>Why it is in the checkpoint</th></tr><tr><td><code>messages</code></td><td>The whole conversation, including assistant content blocks <b>unchanged</b> (tool_use ids and thinking blocks must survive). Store them as plain dicts with <code>block.model_dump()</code> so JSON can save them</td></tr><tr><td><code>state</code></td><td>Which state the run is in (table above)</td></tr><tr><td><code>budget</code></td><td>Steps used, seconds used, dollars spent — the caps continue, they do not reset</td></tr><tr><td><code>pending_tool_calls</code></td><td>Tool calls the model asked for whose results are not yet in <code>messages</code> — the dangerous ones after a crash</td></tr><tr><td><code>decisions</code></td><td>Permission answers already given in this run (“allowed send_email to priya@…”)</td></tr><tr><td><code>config_hash</code></td><td>Hash of the system prompt, tool schemas, model id and harness version — a resume with a different config is a different run</td></tr><tr><td><code>step</code>, <code>updated_at</code></td><td>For ordering and for noticing stuck runs</td></tr></table><p>Write it <b>after every step</b> (one model call plus its tool results) and also <b>before and after each tool</b> that has side effects. The “before” write is what records that a tool is pending.</p>',
          code: `import json, hashlib, time, pathlib
from dataclasses import dataclass, field, asdict

@dataclass
class Run:
    run_id: str
    goal: str
    state: str = "created"
    step: int = 0
    messages: list = field(default_factory=list)
    pending_tool_calls: list = field(default_factory=list)   # [{"id", "name", "input"}]
    decisions: dict = field(default_factory=dict)             # {"send_email:priya@x": "allow"}
    budget: dict = field(default_factory=lambda: {"steps": 0, "seconds": 0.0, "usd": 0.0})
    config_hash: str = ""
    updated_at: float = 0.0

def config_hash(system: str, schemas: list, model: str, harness_version: str) -> str:
    blob = json.dumps({"s": system, "t": schemas, "m": model, "v": harness_version}, sort_keys=True)
    return hashlib.sha256(blob.encode()).hexdigest()[:12]

CKPT = pathlib.Path("runs")

def save_checkpoint(run: Run) -> None:
    run.updated_at = time.time()
    path = CKPT / f"{run.run_id}.ckpt.json"
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(asdict(run)))                 # content blocks are already dicts (see run_loop)
    tmp.replace(path)                                       # atomic: never a half-written file

def load_checkpoint(run_id: str) -> Run:
    data = json.loads((CKPT / f"{run_id}.ckpt.json").read_text())
    return Run(**data)`,
          tip: 'Write to a temp file and <b>rename</b>. A crash in the middle of writing the checkpoint must not leave you with half a JSON file — that is a run you can neither resume nor replay.',
        },
        {
          h: 'Resume after a crash: the pending-tool rule',
          p: '<p>On resume you load the checkpoint and look at <code>pending_tool_calls</code>. Three cases:</p><ol><li><b>Empty</b> — the crash happened between steps. Just continue the loop.</li><li><b>Pending and the tool is idempotent</b> (safe to run twice: <code>read_file</code>, <code>search_tickets</code>, any read) — run it again and carry on.</li><li><b>Pending and the tool has side effects</b> (<code>send_email</code>, <code>delete_branch</code>, a payment) — you do <b>not know</b> whether it ran before the crash. Do not guess. Move to <code>waiting_approval</code> and show the human the call and the question: “did this happen?”. If the tool supports an <b>idempotency key</b>, you can re-run it safely instead; the provider returns the first result.</li></ol><p>This is why every tool in the registry carries an <code>idempotent: True/False</code> flag next to <code>writes</code>. The flag is read exactly here.</p>',
          code: `def resume(run_id: str) -> Run:
    run = load_checkpoint(run_id)
    if run.state in TERMINAL:
        return run                                   # nothing to do
    if run.config_hash != config_hash(SYSTEM, SCHEMAS, MODEL, HARNESS_VERSION):
        raise RuntimeError("config changed since this run started; start a new run instead")

    for call in list(run.pending_tool_calls):
        spec = TOOLS[call["name"]]
        if spec["idempotent"] or call.get("idempotency_key"):
            result = dispatch(call)                  # safe to repeat
            run.messages.append({"role": "user", "content": [result]})
            run.pending_tool_calls.remove(call)
        else:
            transition(run, RunState.WAITING_APPROVAL)
            ask_human(f"Run {run.run_id} crashed while calling {call['name']}({call['input']}). "
                      f"Did it complete? [ran / did not run / cancel]")
            return run                               # a human decides; the process can exit

    save_checkpoint(run)
    transition(run, RunState.RUNNING)
    return run_loop(run)                             # continue from the saved messages`,
          tip: 'The question to the human is specific on purpose: the call <i>and its arguments</i>. “Something went wrong, continue?” is a rubber stamp.',
        },
        {
          h: 'Pausing for a human, and cancelling at a safe point',
          p: '<p>A permission gate that blocks a thread is fine on a laptop. In a service, the approval may come <b>next week</b>, from a phone, after three deploys. So the gate does not wait — it <b>transitions</b>:</p><ul><li>The loop writes the pending call into the checkpoint, moves to <code>waiting_approval</code>, sends the approval request (email, Slack, a web page) and <b>returns</b>. The worker is free.</li><li>The approval arrives as a normal HTTP request. The handler records the decision in <code>decisions</code>, moves the run back to <code>running</code> and puts a job on the queue.</li><li>A worker picks it up, loads the checkpoint, sees the decision, and dispatches (or feeds back the denial as a tool result).</li></ul><p><b>Cancellation</b> works the same way, in reverse. The kill switch is a flag the loop reads at the top of every step. When it sees it, it finishes nothing new: no new model call, no new tool. If a tool is already running it waits for it (or kills it if it has a timeout) and then moves to <code>cancelled</code>. A cancel never interrupts a side effect halfway — that is what “safe point” means.</p>',
          code: `def run_loop(run: Run) -> Run:
    while run.state == RunState.RUNNING:
        if cancel_requested(run.run_id):             # kill switch: a DB flag or a file
            transition(run, RunState.CANCELLED)
            break
        reason = budget_exhausted(run.budget)
        if reason:
            transition(run, RunState.BUDGET_EXHAUSTED)
            break

        reply = call_model(run.messages)
        # store the blocks as plain dicts (model_dump keeps ids, thinking blocks and signatures intact);
        # the SDK accepts dicts on the next request, and JSON can save them
        run.messages.append({"role": "assistant", "content": [b.model_dump() for b in reply.content]})
        run.step += 1
        charge(run.budget, reply.usage)

        if reply.stop_reason != "tool_use":
            transition(run, RunState.DONE)
            break

        calls = [b for b in reply.content if b.type == "tool_use"]
        run.pending_tool_calls = [{"id": c.id, "name": c.name, "input": c.input} for c in calls]
        save_checkpoint(run)                         # "these are in flight"

        results = []
        for c in calls:
            ok, why = permitted(c, run.decisions)
            if ok is None:                           # needs a human
                transition(run, RunState.WAITING_APPROVAL)
                request_approval(run, c)
                return run                           # come back later via resume()
            results.append(dispatch(c) if ok else denied(c, why))
        run.messages.append({"role": "user", "content": results})
        run.pending_tool_calls = []
        save_checkpoint(run)
    return run`,
          tip: '<code>permitted()</code> returns three values here, not two: allow, deny, or <i>“I don’t know, ask”</i>. The third one is the transition.',
        },
        {
          h: 'Replay: reproduce any run for free',
          p: '<p>The trace from the observability lesson records every model reply and every tool result. <b>Replay</b> runs the harness again but, instead of calling the API or running tools, it <b>returns the recorded answers</b>. The harness code is the only thing that actually executes.</p><p>Why this matters:</p><ul><li><b>Reproduce a bug at zero cost.</b> Yesterday’s run looped at step 9? Replay it and put a breakpoint at step 9.</li><li><b>Test a harness change.</b> You changed <code>compact()</code> or the permission rules. Replay 50 saved runs: does any of them now take a different path (a tool call that was not in the trace)? That difference is the regression — or the fix.</li><li><b>Golden traces.</b> Keep ten traces of runs you know are correct in the repo. CI replays them on every harness commit. Harness tests catch crashes; evals catch model quality; golden traces catch “the same model reply now leads to a different tool call”.</li></ul><p>Replay is only possible if the trace recorded the <b>whole</b> model reply (the content blocks, not just the text) and every tool result. Decide that on day one.</p>',
          code: `class Replayer:
    """Serves recorded model replies and tool results instead of live ones."""
    def __init__(self, trace_path):
        events = [json.loads(l) for l in open(trace_path)]
        self.replies = [e for e in events if e["event"] == "model_reply"]   # full content blocks
        self.results = {(e["name"], json.dumps(e["args"], sort_keys=True)): e["result"]
                        for e in events if e["event"] == "result"}

    def call_model(self, messages):
        if not self.replies:
            raise AssertionError("harness asked for one more model call than the trace has")
        return FakeReply(**self.replies.pop(0))

    def dispatch(self, call):
        key = (call.name, json.dumps(call.input, sort_keys=True))
        if key not in self.results:
            raise AssertionError(f"DIVERGENCE: harness made a call not in the trace: {key}")
        return {"type": "tool_result", "tool_use_id": call.id, "content": self.results[key]}

# in the harness:
#   backend = Replayer("runs/golden/ticket-summary-1.jsonl") if REPLAY else LiveBackend()
#   reply = backend.call_model(messages); result = backend.dispatch(call)`,
          out: `$ REPLAY=1 pytest tests/test_golden.py
test_golden[ticket-summary-1] PASSED
test_golden[file-research-3] FAILED
  AssertionError: DIVERGENCE: harness made a call not in the trace: ('read_file', '{"path": "src/config.py"}')
  (after compact() change: the goal was dropped, model re-read the file)`,
          tip: 'A divergence is not always a bug — a better truncation rule can legitimately change the path. The point is that you <b>see</b> it and decide, instead of finding out from a user.',
        },
        {
          h: 'Where this already exists',
          p: '<p>You do not always have to build it. But you do need to know what you are getting.</p><table class="cmp-table"><tr><th>System</th><th>Checkpoint</th><th>Pause for a human</th><th>Replay</th></tr><tr><td>Your harness</td><td>JSON file or DB row, written by you</td><td>State transition + a queue</td><td>Trace-backed <code>Replayer</code></td></tr><tr><td>LangGraph</td><td>A <b>checkpointer</b> (<code>InMemorySaver</code>, SQLite, Postgres) saves state after every node, keyed by <code>thread_id</code></td><td><code>interrupt()</code> stops the graph; <code>Command(resume=…)</code> continues it, days later if needed</td><td>Time travel: re-run from any earlier checkpoint</td></tr><tr><td>Managed Agents</td><td>The session is the checkpoint; Anthropic stores it</td><td>Tool-confirmation events; the session waits</td><td>Session event log in the Console</td></tr><tr><td>Claude Code</td><td>Session transcripts on disk; <code>--resume</code></td><td>Permission prompts block the turn</td><td>Transcript, not a deterministic replay</td></tr></table><p>Whatever the system, the <b>pending-tool rule</b> is yours to enforce. A framework saves state; it does not know whether your <code>send_invoice</code> tool is safe to run twice.</p>',
          widget: { id: 'run-state', title: 'Playground — a run through the states', try: 'drive a run: approve, crash it mid-tool, cancel it, then replay it.' },
        },
      ],
      gotchas: [
        'Saving only the final text, or only the messages, is not a checkpoint. Without <code>pending_tool_calls</code> you cannot answer the one question that matters after a crash: did the side effect happen?',
        'Resuming with a different system prompt or tool set silently produces a different run. Hash the config and refuse to resume on a mismatch.',
        'A checkpoint written with <code>open(path, "w")</code> can be half-written when the process dies. Write a temp file and rename it.',
        'Replay breaks if the trace stored the model reply as text. Store the content blocks, with their <code>tool_use</code> ids and thinking blocks, exactly as the API returned them.',
        '“Cancel” that kills the process mid-tool is not a cancel, it is a crash. Read the flag at the top of the step and stop at a safe point.',
        'Decisions must be scoped to the run. A human’s “allow” from last week’s run must not pre-approve a call in this one.',
      ],
      tryit: [
        { task: 'Add <code>save_checkpoint()</code> to your harness after every step and before/after every tool call. Kill the process (Ctrl+C) during a tool call and write <code>resume()</code> so the run continues from the checkpoint.', hint: 'Record <code>pending_tool_calls</code> before dispatch; clear it after the results are appended.', sol: `# in the loop, around dispatch:
run.pending_tool_calls = [{"id": c.id, "name": c.name, "input": c.input} for c in calls]
save_checkpoint(run)
results = [dispatch(c) for c in calls]
run.messages.append({"role": "user", "content": results})
run.pending_tool_calls = []
save_checkpoint(run)

# resume():
run = load_checkpoint(run_id)
for call in list(run.pending_tool_calls):
    if TOOLS[call["name"]]["idempotent"]:
        run.messages.append({"role": "user", "content": [dispatch(call)]})
        run.pending_tool_calls.remove(call)
    else:
        print("ASK HUMAN:", call); return
run_loop(run)` },
        { task: 'Add an <code>idempotent</code> flag to every tool in your registry. Write a test that resumes a run with a pending <code>send_email</code> and asserts the harness <b>asks</b> instead of sending.', hint: 'Build a fake checkpoint by hand with one pending call.', sol: `def test_resume_asks_for_non_idempotent(tmp_path, monkeypatch):
    run = Run(run_id="r1", goal="x", state="running",
              pending_tool_calls=[{"id": "t1", "name": "send_email", "input": {"to": "a@b"}}])
    save_checkpoint(run)
    asked = []
    monkeypatch.setattr("harness.ask_human", lambda msg: asked.append(msg))
    sent = []
    monkeypatch.setitem(TOOLS["send_email"], "fn", lambda **kw: sent.append(kw))
    resume("r1")
    assert asked and not sent
    assert load_checkpoint("r1").state == "waiting_approval"` },
        { task: 'Record one real run as a trace (full content blocks + results). Write a <code>Replayer</code> and run the harness in replay mode; it must finish with the same final text and zero API calls. Then change your truncation limit and see whether the replay diverges.', sol: `import os
REPLAY = os.environ.get("REPLAY")
backend = Replayer(REPLAY) if REPLAY else Live()

def call_model(messages):
    return backend.call_model(messages)

def dispatch(call):
    return backend.dispatch(call)

# run: REPLAY=runs/abc.jsonl python harness.py "same goal as recorded"
# assert the final text equals the recorded one; count API calls == 0` },
      ],
      quiz: [
        { q: 'After a crash, the checkpoint shows a pending <code>send_email</code> call. What should resume do?', opts: ['Run it again — the model asked for it', 'Skip it and continue', 'Ask a human whether it already happened (unless the tool has an idempotency key)', 'Mark the run as failed'], a: 2, why: 'You cannot know whether the side effect happened. A human decides, or an idempotency key makes the re-run safe.' },
        { q: 'Which field makes a resumed run refuse to continue if the harness changed?', opts: ['<code>updated_at</code>', '<code>config_hash</code>', '<code>step</code>', '<code>decisions</code>'], a: 1, why: 'The hash of system prompt, tool schemas, model and harness version. A different config is a different run.' },
        { q: 'What does replay mode execute?', opts: ['The model and the tools, with the same prompt', 'Only the harness code; model replies and tool results come from the trace', 'Only the tools', 'Nothing — it prints the trace'], a: 1, why: 'Replay serves recorded answers so that only your harness logic runs. Zero tokens, deterministic.' },
        { q: 'A “safe point” for cancellation is…', opts: ['Any moment — kill the process', 'The top of a step, before a new model call or tool starts', 'After the final answer only', 'During a tool call'], a: 1, why: 'Cancelling mid-side-effect is a crash with a nicer name. Read the flag at the top of each step.' },
        { q: 'Why write the checkpoint to a temp file and rename it?', opts: ['It is faster', 'So a crash during the write cannot leave a half-written file', 'To keep two versions', 'Because JSON requires it'], a: 1, why: 'Rename is atomic on the filesystem; you either have the old checkpoint or the new one, never a broken one.' },
        { q: 'A golden trace replay reports a divergence after you changed <code>compact()</code>. What does that mean?', opts: ['The API is down', 'The model got worse', 'Your harness now leads the same model reply to a different tool call — look at it and decide if it is a fix or a regression', 'The trace file is corrupt'], a: 2, why: 'Divergence is a signal that the harness path changed. It may be good or bad; the point is you see it before users do.' },
      ],
      keywords: ['state machine', 'checkpoint', 'resume', 'pending tool call', 'idempotent', 'waiting_approval', 'safe point', 'replay', 'golden trace', 'divergence', 'config hash'],
      docs: [
        ['Tool use — Claude docs', 'https://platform.claude.com/docs/en/build-with-claude/tool-use'],
        ['Sub-agents in Claude Code', 'https://code.claude.com/docs/en/sub-agents'],
      ],
      related: ['observability', 'permission-gate', 'deploy-agent', 'langgraph-basics', 'harness-metrics', 'sub-agents-testing'],
    },

    // ───────────────────────────── coding-harness ─────────────────────────────
    {
      id: 'coding-harness',
      stage: 'deep',
      level: 3,
      e: '🧑‍💻',
      title: 'A coding-agent harness: read, edit, bash and the test loop',
      one: 'A coding agent is the general harness plus three tools that touch a repository — <b>read</b>, <b>edit</b>, <b>bash</b> — and one loop that runs the tests and feeds failures back. The hard part is not the model; it is making <code>edit</code> and <code>bash</code> safe enough to leave running.',
      why: 'Coding is where agents pay off first, and where they do the most damage. A bad edit overwrites work, a <code>bash</code> call deletes a folder, a “fix” loops twenty times against the same failing test. Claude Code, Cursor and Aider are all answers to the same four design questions. How does the model see a file? How does it change a file without clobbering (destroying) other changes? What may it run? How does it know when it is done? Build it once and you will understand every coding tool you use.',
      remember: 'Edit by exact string, refuse stale edits, allowlist bash, cap the test loop — and never push.',
      analogy: { e: '🔧', t: 'A junior mechanic in your garage. You give them a torch (read), a wrench that only fits the bolt you point at (edit by exact string), and a toolbox with the dangerous tools locked away (bash allowlist). They must test-drive after every change (the test loop), and they may not drive the car out of the garage (no push). Give them a sledgehammer and no test drive, and you will find out what happens.' },
      sections: [
        {
          h: 'The tool trio, and why these three',
          p: '<p>Every coding harness converges on the same tools, because they map to the three things a developer does: look, change, run.</p><table class="cmp-table"><tr><th>Tool</th><th>Shape</th><th>Why this shape</th></tr><tr><td><code>read_file(path, offset?, limit?)</code></td><td>Returns <b>line-numbered</b> text, a window at a time</td><td>Line numbers let the model refer to places precisely; windows keep a 5,000-line file out of the context</td></tr><tr><td><code>edit_file(path, old, new)</code></td><td>Replace one <b>exact</b> occurrence of <code>old</code> with <code>new</code></td><td>Safer than “write the whole file”: the model shows you precisely what changes, and an edit that does not match fails instead of guessing</td></tr><tr><td><code>write_file(path, content)</code></td><td>Create or overwrite a whole file</td><td>For new files only; rejected on existing files unless the model read them first</td></tr><tr><td><code>bash(command)</code></td><td>Run a command in the worktree with a timeout</td><td>Breadth: build, test, grep, git. Also the most dangerous tool you have</td></tr><tr><td><code>glob(pattern)</code>, <code>grep(pattern, path)</code></td><td>Cheap search without a shell</td><td>Parallel-safe, auditable, and they keep <code>bash</code> for things that need it</td></tr></table><p>Notice what is <b>not</b> here: “apply this diff”. Diffs with line numbers go stale the moment the file changes; exact-string edits do not care about line numbers.</p>',
          code: `READ = {
    "name": "read_file",
    "description": ("Read a text file from the repository, line-numbered. Use offset/limit for big files "
                    "(default: first 200 lines). Always read a file before editing it. "
                    "Fails for binary files and for paths outside the repository."),
    "input_schema": {"type": "object",
        "properties": {"path": {"type": "string"},
                       "offset": {"type": "integer", "minimum": 1, "default": 1},
                       "limit": {"type": "integer", "minimum": 1, "maximum": 2000, "default": 200}},
        "required": ["path"], "additionalProperties": False},
    "strict": True,
}

def read_file(path: str, offset: int = 1, limit: int = 200) -> str:
    p = safe_path(path)                                  # resolves and refuses ../ escapes
    lines = p.read_text(encoding="utf-8").splitlines()
    window = lines[offset - 1: offset - 1 + limit]
    LAST_READ[str(p)] = file_fingerprint(p)              # remembered for the staleness check
    body = "\\n".join(f"{offset + i:>5}  {l}" for i, l in enumerate(window))
    more = f"\\n… {len(lines) - offset - limit + 1} more lines" if len(lines) > offset - 1 + limit else ""
    return body + more`,
          tip: 'The description says “always read before editing”. The harness <b>enforces</b> it too (next section). Prompt and code say the same thing; the code is the one that counts.',
        },
        {
          h: 'edit_file: exact strings and the staleness check',
          p: '<p>Two failure modes make naive edit tools dangerous:</p><ol><li><b>Ambiguous match.</b> <code>old</code> appears three times; the tool replaces the wrong one (or all three). Rule: <code>old</code> must match <b>exactly once</b>, otherwise fail and tell the model to include more context.</li><li><b>Stale edit.</b> The model read the file at step 3; a test run at step 7 regenerated it; at step 9 the model edits based on the old content. Rule: the harness remembers a <b>fingerprint</b> (mtime + size, or a hash) at read time and <b>refuses the edit if the file changed since</b> — with the message “re-read it first”.</li></ol><p>Both failures become tool results, not crashes, so the model recovers in one step. And every successful edit returns the <b>new lines in context</b>, so the model sees the result without another read.</p>',
          code: `import hashlib

LAST_READ: dict[str, str] = {}

def file_fingerprint(p) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()

def edit_file(path: str, old: str, new: str) -> str:
    p = safe_path(path)
    if str(p) not in LAST_READ:
        return err("You have not read this file in this run. Call read_file first.")
    if file_fingerprint(p) != LAST_READ[str(p)]:
        return err("File changed since you read it (a test or another edit touched it). Re-read it, then edit.")
    text = p.read_text(encoding="utf-8")
    n = text.count(old)
    if n == 0:
        return err("old_string not found. Copy it exactly from read_file, including whitespace.")
    if n > 1:
        return err(f"old_string matches {n} places. Include more surrounding lines so it matches once.")
    updated = text.replace(old, new, 1)
    p.write_text(updated, encoding="utf-8")
    LAST_READ[str(p)] = file_fingerprint(p)            # the model's view is current again
    line = text[:text.index(old)].count("\\n") + 1
    snippet = "\\n".join(updated.splitlines()[max(0, line - 3): line + new.count("\\n") + 3])
    return f"Edited {path} at line {line}. Context now:\\n{snippet}"`,
          tip: '<code>err()</code> is the same helper as in the harness stage: a <code>tool_result</code> with <code>is_error: true</code>. Four different error messages, each telling the model the <b>next action</b>, not just “failed”.',
        },
        {
          h: 'bash: the dangerous tool, made boring',
          p: '<p><code>bash</code> gives the model everything, which is exactly the problem: the harness sees an opaque string. Four controls turn it from a shell on your machine into a tool you can leave running:</p><table class="cmp-table"><tr><th>Control</th><th>How</th></tr><tr><td><b>Allowlist by command word</b></td><td><code>pytest</code>, <code>npm test</code>, <code>git status/diff/log/add/commit</code>, <code>ls</code>, <code>cat</code> allowed; <code>rm -rf</code>, <code>curl</code>, <code>git push</code>, <code>sudo</code>, anything with <code>&gt;</code> redirection outside the worktree denied or gated</td></tr><tr><td><b>Pinned working directory</b></td><td>Every command runs with <code>cwd=worktree</code>; <code>cd ..</code> inside a command is rejected by a simple check, and the sandbox makes the parent read-only anyway</td></tr><tr><td><b>Timeout</b></td><td><code>timeout=120</code> on the host and <code>timeout 120</code> inside the sandbox; a hung test suite is a stop condition, not a hang</td></tr><tr><td><b>Output cap, head + tail</b></td><td>Test output is long and the failure is at the end. Keep the first 2k and the last 6k characters</td></tr></table><p>Then <b>promote</b>: the actions you keep gating by regex (<code>git commit</code>, <code>git push</code>, deleting files) become dedicated tools with typed arguments, so the gate sees “delete 3 files” instead of a string. Rule of thumb from the Anthropic agent-design guidance: start with bash for breadth; promote an action to its own tool when you need to gate, render, audit or parallelise it.</p>',
          code: `import shlex, subprocess

ALLOWED_FIRST = {"pytest", "python", "npm", "node", "ls", "cat", "grep", "rg", "git"}
ALLOWED_GIT = {"status", "diff", "log", "add", "commit", "stash", "checkout"}
DENY_SUBSTRINGS = ["rm -rf", "sudo", "curl", "wget", " > /", "../", "git push", "--force"]

def bash(command: str) -> str:
    for bad in DENY_SUBSTRINGS:
        if bad in command:
            return err(f"'{bad}' is not allowed. Use the dedicated tool, or ask the user.")
    words = shlex.split(command)
    if not words or words[0] not in ALLOWED_FIRST:
        return err(f"Command '{words[0] if words else ''}' is not on the allowlist: {sorted(ALLOWED_FIRST)}")
    if words[0] == "git" and (len(words) < 2 or words[1] not in ALLOWED_GIT):
        sub = words[1] if len(words) > 1 else ""
        return err(f"git {sub} is not allowed. Allowed: {sorted(ALLOWED_GIT)}")
    try:
        p = subprocess.run(words, cwd=WORKTREE, capture_output=True, text=True, timeout=120)
    except subprocess.TimeoutExpired:
        return err("Command timed out after 120 s. Run a smaller subset (one test file).")
    out = (p.stdout + ("\\n[stderr]\\n" + p.stderr if p.stderr else ""))
    return f"exit code {p.returncode}\\n" + head_tail(out, head=2000, tail=6000)`,
          tip: 'This allowlist is a <b>second</b> layer, not the boundary. The worktree lives inside the sandbox from the safety stage: no network, no secrets, parent directory read-only. A regex is bypassable; a container is not.',
        },
        {
          h: 'The test loop',
          p: '<p>What makes a coding agent useful is that it can <b>check its own work</b>: run the tests, read the failures, edit, run again. What makes it expensive is that the same loop can run forever against a test that cannot pass. So the test loop is a loop inside the loop, with its own cap:</p><ul><li>After any edit, the model should run the <b>narrowest</b> test that covers the change (one file, one test id), not the whole suite. Say so in the system prompt and in the <code>bash</code> description.</li><li>Feed back the failure <b>tail</b> (the assertion and the traceback), not 400 lines of dots.</li><li>Count edit→test cycles per run. At 3 failures on the same test, inject: “You have tried this three times. Stop, explain what you think is wrong, and ask the user.” At 5, stop the run.</li><li>Track which tests were failing <b>before</b> the agent started (run the suite once at the beginning). A pre-existing failure is not the agent’s to fix unless asked.</li></ul>',
          code: `class TestLoopGuard:
    def __init__(self, max_same=3, max_total=8):
        self.fails: dict[str, int] = {}
        self.total = 0
        self.max_same, self.max_total = max_same, max_total

    def record(self, test_id: str, passed: bool) -> str | None:
        """Return a message to inject into the context, or None."""
        if passed:
            self.fails.pop(test_id, None)
            return None
        self.total += 1
        self.fails[test_id] = self.fails.get(test_id, 0) + 1
        if self.fails[test_id] >= self.max_same:
            return (f"{test_id} has failed {self.fails[test_id]} times after your edits. "
                    "Stop editing. Explain what you think the real cause is and ask the user.")
        if self.total >= self.max_total:
            return "Too many failing test runs this session. Summarise what you changed and stop."
        return None

# after each bash("pytest ...") result:
#   for test_id, passed in parse_pytest(result): nudge = guard.record(test_id, passed)
#   if nudge: messages.append({"role": "system", "content": nudge})   # mid-conversation operator note`,
          tip: 'The nudge goes in as a <b>system</b> message mid-conversation (Opus 5.5 and newer; it must follow a user message). It is an operator instruction, not data, so it does not belong inside a tool result.',
        },
        {
          h: 'Showing the human what changed',
          p: '<p>A coding agent’s output is a <b>diff</b>, and the human’s job is to review it. The harness should make that cheap:</p><ul><li>After the run, produce <code>git diff</code> against the starting commit and show it, file by file, with the test result next to it.</li><li>Keep the trace link next to the diff: “why did it change this?” is answered by the step that made the edit.</li><li>For gated edits in <code>ask</code> mode, render the edit as a diff <b>in the approval prompt</b> — “edit src/auth.py?” is a rubber stamp; three red lines and four green lines is a decision.</li></ul><p>And the git discipline that keeps all of this reversible:</p><table class="cmp-table"><tr><th>Rule</th><th>Why</th></tr><tr><td>One <b>git worktree</b> per run, on its own branch</td><td>Parallel runs cannot clobber each other; a bad run is <code>git worktree remove --force</code></td></tr><tr><td>Record the starting commit in the checkpoint</td><td>The diff and the rollback both need it</td></tr><tr><td>Commit at the <b>end</b> of the run (or at the end of each successful test cycle), with the run id in the message</td><td>Reviewable units; the trace and the commit point at each other</td></tr><tr><td><b>Never push</b> automatically</td><td>Push is irreversible-ish and public. A human pushes, or a dedicated <code>push</code> tool sits behind the gate</td></tr></table>',
          code: `def finish_run(run):
    diff = subprocess.run(["git", "diff", run.start_commit], cwd=WORKTREE,
                          capture_output=True, text=True).stdout
    tests = run.last_test_summary                       # e.g. "12 passed, 0 failed"
    subprocess.run(["git", "add", "-A"], cwd=WORKTREE)
    subprocess.run(["git", "commit", "-m", f"agent run {run.run_id}: {run.goal[:60]}\\n\\nTrace: runs/{run.run_id}.jsonl"],
                   cwd=WORKTREE)
    return {"diff": diff, "tests": tests, "branch": run.branch, "trace": f"runs/{run.run_id}.jsonl"}
    # the human reviews the diff and decides whether to merge and push`,
          widget: { id: 'coding-harness', title: 'Playground — edit, stale edit, bash and the test loop', try: 'read a file, let a test run change it, then try to edit from the old view. Then try a forbidden command.' },
        },
        {
          h: 'What the reference implementations do',
          p: '<p>You can check this design against tools you already use:</p><table class="cmp-table"><tr><th>Tool</th><th>Read</th><th>Edit</th><th>Run</th><th>Isolation</th></tr><tr><td><b>Claude Code</b></td><td><code>Read</code> with offset/limit, line-numbered</td><td><code>Edit</code> by exact old/new string; must read first; rejects stale or ambiguous edits</td><td><code>Bash</code> behind permission rules and modes; hooks around it</td><td>Permission modes, optional sandboxing, git worktrees per session</td></tr><tr><td><b>Aider</b></td><td>Files you add to the chat</td><td>Search/replace blocks in the model’s reply, applied by the tool</td><td>Runs tests and lint on request, feeds failures back</td><td>Commits every change to git automatically</td></tr><tr><td><b>Cursor agent</b></td><td>Editor buffers and search</td><td>Diffs rendered inline for accept/reject</td><td>Terminal commands with approval</td><td>The editor’s workspace</td></tr></table><p>Three different products, the same four decisions. When you build your own, you are choosing answers to the same questions — and you can now read theirs.</p>',
        },
      ],
      gotchas: [
        'An edit tool that takes line numbers goes stale after the first edit above it. Exact strings do not care where the line moved to.',
        'If <code>old</code> matches twice and you replace the first, you have silently changed the wrong place. Require exactly one match.',
        'Running the whole test suite after every edit burns minutes and tokens. Teach the model to run the narrowest test, and cap the loop.',
        'A bash allowlist that checks only the first word lets <code>git push --force</code> through if you allowed <code>git</code>. Check subcommands and deny substrings too — and keep the container as the real boundary.',
        'Pre-existing failing tests are not the agent’s fault. Run the suite once before the agent starts and compare against that baseline.',
        'Automatic push is how an agent’s mistake reaches your colleagues. A human pushes.',
      ],
      tryit: [
        { task: 'Implement <code>edit_file(path, old, new)</code> with the uniqueness check and the staleness fingerprint. Write tests for: not read yet, changed since read, zero matches, two matches, success.', hint: 'Fingerprint = sha256 of the bytes; store it in a dict at read time.', sol: `def test_stale_edit(tmp_path):
    f = tmp_path / "a.py"; f.write_text("x = 1\\n")
    WORKTREE_ROOT[0] = tmp_path
    read_file("a.py")
    f.write_text("x = 2\\n")                      # something else changed it
    r = edit_file("a.py", "x = 2", "x = 3")
    assert r["is_error"] and "changed since" in r["content"]
    read_file("a.py")
    r = edit_file("a.py", "x = 2", "x = 3")
    assert not r.get("is_error") and f.read_text() == "x = 3\\n"` },
        { task: 'Write <code>bash()</code> with an allowlist, a 120 s timeout and head+tail output capping. Run <code>pytest</code> on a repo with a failing test and confirm the assertion line survives the cap.', sol: `def head_tail(s, head=2000, tail=6000):
    if len(s) <= head + tail: return s
    return s[:head] + f"\\n…[{len(s) - head - tail} chars cut]…\\n" + s[-tail:]

# pytest prints the failure summary last, so it is always inside the tail` },
        { task: 'Add <code>TestLoopGuard</code> to your harness. Give the agent a task whose test cannot pass (an assertion that is simply wrong) and confirm it stops after three attempts and explains instead of looping.', sol: `# in the loop, after a bash result whose command started with "pytest":
for test_id, passed in parse_pytest(result_text):
    nudge = guard.record(test_id, passed)
    if nudge:
        messages.append({"role": "system", "content": nudge})
        trace(run_id, "nudge", text=nudge)
# expected: the third failure produces a text reply explaining the suspected cause, no fourth edit` },
      ],
      quiz: [
        { q: 'Why edit by exact string instead of by line number?', opts: ['Strings are shorter', 'Line numbers go stale after any edit above them; an exact string either matches or fails safely', 'The API requires it', 'It is faster'], a: 1, why: 'An exact-string edit does not care where the text moved to, and a non-match is an error the model can fix.' },
        { q: 'The model edits a file that a test run regenerated since the last read. The harness should…', opts: ['Apply the edit', 'Refuse with “file changed since you read it — re-read first”', 'Crash', 'Re-read silently and apply'], a: 1, why: 'The staleness check: the model’s view is outdated, so the edit might clobber real changes. Make it re-read.' },
        { q: '<code>old</code> matches two places in the file. Correct behaviour?', opts: ['Replace both', 'Replace the first', 'Fail and ask for more surrounding context', 'Replace the last'], a: 2, why: 'Ambiguity means the model did not specify the place. Replacing either one may be wrong.' },
        { q: 'Which is the real boundary around <code>bash</code>?', opts: ['The allowlist regex', 'The system prompt', 'The sandbox container the worktree lives in', 'The timeout'], a: 2, why: 'Regexes are bypassable; the container with no network and a read-only parent is the containment. The allowlist is defence in depth.' },
        { q: 'What should happen after the same test fails three times after the agent’s edits?', opts: ['Keep trying — it will get there', 'Inject a nudge: stop, explain the suspected cause, ask the user', 'Delete the test', 'Restart the run'], a: 1, why: 'Endless retries against a test that cannot pass is the most expensive loop a coding agent has. Cap it and surface the reasoning.' },
        { q: 'Why does the harness never push automatically?', opts: ['Push is slow', 'Push makes the agent’s mistake public and is hard to undo; a human pushes or a gated tool does', 'git does not allow it', 'Pushing breaks the worktree'], a: 1, why: 'Commit locally for reviewability; the irreversible, outward-facing step stays with a person or behind the gate.' },
      ],
      keywords: ['read_file', 'edit_file', 'exact string', 'staleness check', 'fingerprint', 'bash allowlist', 'head + tail', 'test loop', 'narrowest test', 'diff review', 'worktree', 'never push'],
      docs: [
        ['Claude Code overview', 'https://code.claude.com/docs/en/overview'],
        ['Tool use — Claude docs', 'https://platform.claude.com/docs/en/build-with-claude/tool-use'],
        ['git worktree', 'https://git-scm.com/docs/git-worktree'],
      ],
      related: ['tool-design', 'permission-gate', 'build-sandbox', 'git-worktrees', 'claude-code-harness', 'run-state-machine'],
    },

    // ───────────────────────────── claude-code-harness ─────────────────────────────
    {
      id: 'claude-code-harness',
      stage: 'deep',
      level: 2,
      e: '🧭',
      title: 'Case study: how Claude Code’s harness is put together',
      one: 'Claude Code is a complete, public harness you can run on your own repo today. Every piece you have built in this course — tools, gate, hooks, context management, sub-agents, MCP, worktrees — has a visible counterpart in it. Read it as a reference implementation, then copy the parts you need.',
      why: 'Reading a working harness teaches more than any lesson. Claude Code is the one you can watch. Start it in a repo and give it a task. You will see it read before it writes, ask before it runs something risky, compact when the context fills, and hand research to a sub-agent. The question for every feature is not “what does it do?” but “which harness component is this, and should my harness have one?”.',
      remember: 'Every Claude Code feature is a harness component with a name from this course. Map it, then decide whether to copy it.',
      analogy: { e: '🏎️', t: 'Learning to build engines by taking apart a production car. You already know what a piston, a valve and a fuel line are for. Now you see how a real manufacturer arranged them, what they protected with a cover, and what they left adjustable. You do not copy the whole car — you copy the arrangements that solve problems you have.' },
      sections: [
        {
          h: 'The tool registry: built-in tools',
          p: '<p>Claude Code ships a fixed set of tools. They are the tool trio from the coding-harness lesson plus search and web access, each a narrow, dedicated tool rather than one big shell:</p><table class="cmp-table"><tr><th>Tool</th><th>What it does</th><th>Harness component</th><th>Copy?</th></tr><tr><td><code>Read</code></td><td>Reads a file, line-numbered, with offset and limit; also images and PDFs</td><td>Tool registry — read-only tool</td><td>Yes, exactly this shape</td></tr><tr><td><code>Edit</code></td><td>Exact old-string → new-string replacement; the file must have been read first</td><td>Tool with a staleness rule</td><td>Yes</td></tr><tr><td><code>Write</code></td><td>Creates or overwrites a whole file</td><td>Write tool, gated</td><td>Yes, gated</td></tr><tr><td><code>Bash</code></td><td>Runs shell commands with a timeout, optionally in the background</td><td>The broad tool, wrapped in permissions and hooks</td><td>Yes, with an allowlist</td></tr><tr><td><code>Glob</code>, <code>Grep</code></td><td>File search by pattern; content search</td><td>Cheap, parallel-safe read tools promoted out of bash</td><td>Yes</td></tr><tr><td><code>WebFetch</code>, <code>WebSearch</code></td><td>Fetch a page as text; search the web</td><td>Brokered network access — the agent never holds a socket</td><td>Yes: rung 4 of the egress ladder</td></tr><tr><td><code>Task</code> / Agent</td><td>Spawns a sub-agent with its own context and tool set</td><td>Sub-agent spawning</td><td>When one context would overflow</td></tr></table><p>Notice <code>Glob</code> and <code>Grep</code> exist even though <code>Bash</code> could run <code>find</code> and <code>grep</code>. They were <b>promoted</b> so the harness can treat them as parallel-safe and never needs to ask about them.</p>',
        },
        {
          h: 'The permission layer: modes and rules',
          p: '<p>Claude Code’s gate has two dials. <b>Modes</b> set the default behaviour for a session; <b>rules</b> decide per tool and pattern.</p><table class="cmp-table"><tr><th>Mode</th><th>Behaviour</th></tr><tr><td>default</td><td>Read tools run; edits and commands ask the first time</td></tr><tr><td>accept edits</td><td>File edits run without asking; commands still ask</td></tr><tr><td>plan</td><td>Read-only: the model may explore and propose, not change</td></tr><tr><td>bypass permissions</td><td>No prompts (for sandboxed or trusted environments only)</td></tr></table><p>Rules are written as <code>Tool(pattern)</code> and sorted into <b>allow</b>, <b>ask</b> and <b>deny</b> lists in the settings file. For example: allow <code>Bash(npm test:*)</code>, deny <code>Bash(git push:*)</code>, ask <code>Edit(src/billing/**)</code>. For <code>Bash</code> the pattern is a command prefix: <code>:*</code> at the end means “this command followed by anything”. For file tools the pattern is a path (gitignore-style, relative to the project). Deny wins over allow. This is the “gate on effect, not on name” idea with a syntax. The pattern reaches into the <b>arguments</b>, so <code>git status</code> and <code>git push</code> are different decisions even though both are <code>Bash</code>.</p>',
          code: `{
  "permissions": {
    "allow": ["Bash(npm test:*)", "Bash(git status)", "Bash(git diff:*)"],
    "ask":   ["Edit(src/billing/**)", "Bash(git commit:*)"],
    "deny":  ["Bash(git push:*)", "Bash(rm -rf:*)", "Read(./.env)", "Read(~/.ssh/**)"]
  }
}`,
          lang: 'json',
          tip: 'Copy the <b>shape</b>: three lists, patterns over tool + arguments, deny wins. The policy-engine lesson builds exactly this evaluator in forty lines of Python.',
        },
        {
          h: 'Hooks: your code around every tool call',
          p: '<p><b>Hooks</b> are commands you register in settings. They run at fixed points of the loop: <code>PreToolUse</code> (before a tool runs — can block it), <code>PostToolUse</code> (after — can add context or fail the step), <code>Stop</code> (when the model wants to finish), and others for session start, notifications and sub-agent completion. They are <b>deterministic</b> (they behave the same way every time): a hook is a shell command with an exit code, not a prompt the model might ignore.</p><p>Typical uses map straight onto harness needs:</p><ul><li>PreToolUse on <code>Edit</code>/<code>Write</code>: refuse paths outside the project; refuse if the content contains something that looks like a secret.</li><li>PostToolUse on <code>Edit</code>: run the formatter and the linter, feed problems back as context.</li><li>PreToolUse on <code>Bash</code>: your own allowlist, stricter than the permission rules.</li><li>Stop: block finishing until the tests have been run at least once.</li></ul><p>In your own harness these are the two function lists <code>before_tool</code> and <code>after_tool</code>; the hooks lesson builds them. Claude Code shows the useful detail: a hook receives the tool name and its <b>resolved input</b> (for example the file path) as JSON on stdin. Its exit code decides what happens next: 0 continues, 2 blocks the call and sends stderr back to the model.</p>',
          code: `{
  "hooks": {
    "PreToolUse": [{
      "matcher": "Edit|Write",
      "hooks": [{ "type": "command", "command": "python3 .claude/hooks/block_secrets.py" }]
    }],
    "PostToolUse": [{
      "matcher": "Edit|Write",
      "hooks": [{ "type": "command", "command": "python3 .claude/hooks/format_file.py" }]
    }]
  }
}`,
          lang: 'json',
          tip: 'Hooks are the place for rules you refuse to leave to the model: “never write a key into a file” is a hook, not a sentence in the system prompt.',
        },
        {
          h: 'Context management: CLAUDE.md, compaction, skills',
          p: '<p>Three features handle the context window, each a different technique from the context-management lesson:</p><table class="cmp-table"><tr><th>Feature</th><th>Technique</th><th>Detail</th></tr><tr><td><code>CLAUDE.md</code></td><td>Stable context injected at start</td><td>A project file (and a user-level one) with conventions, commands and rules. It sits in the stable prefix, so it is cached. It is memory you edit by hand — the “markdown file before a vector DB” idea</td></tr><tr><td>Automatic compaction</td><td>Summarise the middle when the window fills</td><td>Older turns are replaced by a summary; the recent turns stay verbatim. You can trigger it yourself, and a hook can run before it</td></tr><tr><td>Slash commands and skills</td><td>Progressive disclosure</td><td>Instructions that are <b>not</b> in context until needed: a one-line description is loaded; the full instructions load when the task calls for them. This keeps the fixed prompt small even with dozens of workflows</td></tr><tr><td>Sub-agents</td><td>Externalise reading into another context</td><td>A search that would dump thousands of lines into the main conversation runs in a sub-agent that returns a summary</td></tr></table><p>The lesson here is that there is no single trick. A production harness uses stable injected context <i>and</i> compaction <i>and</i> on-demand loading <i>and</i> isolation, each for a different kind of content.</p>',
        },
        {
          h: 'Extension points: MCP, sub-agents, worktrees, the SDK',
          p: '<ul><li><b>MCP servers</b> — extra tools from outside the harness, discovered with <code>tools/list</code> and called with <code>tools/call</code>. Registered with <code>claude mcp add</code>; stdio for local servers, HTTP for remote ones. Harness component: portable tool registry.</li><li><b>Sub-agents</b> — defined as small markdown files with a description, a tool allowlist and a system prompt; the main agent delegates by description. Harness component: sub-agent spawning with its own tool set and context.</li><li><b>Git worktrees</b> — parallel sessions each get their own checkout on their own branch, so two agents on one repo cannot clobber each other. Harness component: blast-radius isolation (not a security boundary).</li><li><b>Claude Agent SDK</b> — the same harness as a library (<code>claude-agent-sdk</code> for Python, <code>@anthropic-ai/claude-agent-sdk</code> for TypeScript): you call <code>query(prompt, options)</code> and get the built-in tools, permissions, hooks, sub-agents and sessions on your own infrastructure. This is option 4 of the vendor-harness lesson.</li></ul><p>The pattern: the core loop and tools are fixed. Everything a team might want to customise is an extension point with a file format: <code>.claude/settings.json</code>, <code>CLAUDE.md</code>, agent and command markdown files, MCP config. That is what makes one harness usable by many teams.</p>',
          widget: { id: 'claude-code-anatomy', title: 'Playground — the map', try: 'click each Claude Code feature to see which harness component it is and what to copy.' },
        },
        {
          h: 'What to copy, in order',
          p: '<p>If you are building your own harness, this is the order in which Claude Code’s arrangements pay off:</p><ol><li><b>Exact-string Edit with a read-first rule.</b> Stops the most common destructive bug.</li><li><b>Three permission lists with argument patterns.</b> Gate on effect without a thousand prompts.</li><li><b>A project memory file in the stable prefix.</b> Cheap, cached, human-editable.</li><li><b>Pre/post tool hooks.</b> Deterministic rules the model cannot talk its way around.</li><li><b>Promoted search tools</b> (glob, grep) so the gate never has to think about them.</li><li><b>Sub-agents for reading-heavy work</b>, returning summaries.</li><li><b>MCP for tools you want to reuse</b> in other clients.</li></ol><p>And one thing <b>not</b> to copy blindly: the permission <i>defaults</i>. They are tuned for a developer at a keyboard. A service with no human watching needs <code>deny</code> by default and a sandbox, not a prompt.</p>',
        },
      ],
      gotchas: [
        'Claude Code’s prompts are designed for a human who is present. Running it unattended with prompts auto-accepted turns the gate off; use a sandbox and explicit deny rules instead.',
        'A long <code>CLAUDE.md</code> is a long system prompt: it costs tokens on every request and competes with tool descriptions. Keep it to what changes behaviour.',
        'Hooks run as your user with your environment. A hook is code you trust; review hooks that arrive with a repository before enabling them.',
        'MCP tool descriptions come from the server and are read by the model as instructions. A third-party server is a prompt injection surface.',
        'Worktrees isolate files, not secrets or the network. The container is still the boundary.',
      ],
      tryit: [
        { task: 'Run Claude Code on a small repo with a task like “add input validation to the signup endpoint and run the tests”. Watch the tool calls and write down, for each one, which harness component it is (registry, gate, context, sub-agent).', hint: 'Look for the order: read → edit → bash(tests). Note when it asked and when it did not.', sol: `# a typical observed sequence and its mapping:
# Grep("signup")            -> promoted read tool, parallel-safe, no prompt
# Read(src/routes/auth.py)   -> read tool; fingerprint taken for the Edit rule
# Edit(src/routes/auth.py)   -> write tool; asked (default mode) or auto (accept-edits)
# Bash("pytest tests/test_auth.py -q")  -> broad tool behind permission rules; narrowest test
# (compaction, if the session is long) -> context manager
# final text with a diff summary        -> stop condition: end_turn` },
        { task: 'Write a <code>.claude/settings.json</code> with allow/ask/deny rules for your repo: allow tests and read-only git, ask on edits under a sensitive folder, deny push and reading <code>.env</code>. Trigger each rule once.', sol: `{
  "permissions": {
    "allow": ["Bash(pytest:*)", "Bash(git status)", "Bash(git diff:*)", "Bash(git log:*)"],
    "ask":   ["Edit(src/payments/**)", "Bash(git commit:*)"],
    "deny":  ["Bash(git push:*)", "Read(./.env)", "Read(./.env.*)", "Bash(rm -rf:*)"]
  }
}` },
        { task: 'Add a PreToolUse hook on Write/Edit that blocks any content containing <code>sk-ant-</code> or <code>AKIA</code>. Ask the agent to “save my API key in config.py” and confirm the hook blocks it.', sol: `# .claude/hooks/block_secrets.py
import json, sys, re
data = json.load(sys.stdin)                      # tool name + input as JSON
text = json.dumps(data.get("tool_input", {}))
if re.search(r"sk-ant-|AKIA[0-9A-Z]{16}", text):
    print("Blocked: content looks like a secret. Use an environment variable.", file=sys.stderr)
    sys.exit(2)                                  # non-zero = block the tool call
sys.exit(0)` },
      ],
      quiz: [
        { q: 'Why does Claude Code have separate <code>Glob</code> and <code>Grep</code> tools when <code>Bash</code> could do the same?', opts: ['Bash cannot run grep', 'Promoted tools are parallel-safe and never need a permission prompt; the harness can treat them differently from an opaque command', 'They are faster than grep', 'For Windows support'], a: 1, why: 'A dedicated tool gives the harness typed arguments it can audit, schedule and auto-allow. A bash string does not.' },
        { q: 'In the permission rules, a tool call matches both an allow and a deny pattern. What happens?', opts: ['Allow wins', 'Deny wins', 'The user is asked', 'The first rule in the file wins'], a: 1, why: 'Deny takes precedence. Same rule you should build into your own policy engine.' },
        { q: 'What is a PreToolUse hook?', opts: ['A sentence in the system prompt', 'A command that runs before a tool call and can block it, based on the tool name and resolved input', 'A sub-agent', 'A tool description'], a: 1, why: 'Hooks are deterministic code around the loop — exit codes, not persuasion.' },
        { q: '<code>CLAUDE.md</code> is best described as…', opts: ['A vector database', 'Stable project context injected into the prompt, cached, edited by hand', 'A log of past runs', 'A permission file'], a: 1, why: 'It is the markdown-file-before-a-vector-DB idea, living in the cached prefix.' },
        { q: 'Which statement about worktrees in Claude Code is true?', opts: ['They stop the agent reading secrets', 'They block network access', 'They isolate files so parallel sessions cannot clobber each other; they are not a security boundary', 'They replace git branches'], a: 2, why: 'Worktrees bound accidental damage. Containment is the sandbox’s job.' },
        { q: 'The Claude Agent SDK is…', opts: ['The same thing as the API tool runner', 'Claude Code’s harness as a library with built-in tools, hooks and sub-agents, run on your own infra', 'A hosted service that runs agents for you', 'A vector store'], a: 1, why: 'Harness only, you host — distinct from both the tool runner (tools you define) and Managed Agents (Anthropic hosts).' },
      ],
      keywords: ['Read / Edit / Write / Bash', 'Glob / Grep', 'permission modes', 'allow / ask / deny', 'hooks', 'PreToolUse', 'CLAUDE.md', 'compaction', 'skills', 'sub-agents', 'MCP', 'worktrees', 'Claude Agent SDK'],
      docs: [
        ['Claude Code overview', 'https://code.claude.com/docs/en/overview'],
        ['Hooks', 'https://code.claude.com/docs/en/hooks'],
        ['Sub-agents', 'https://code.claude.com/docs/en/sub-agents'],
        ['Memory (CLAUDE.md)', 'https://code.claude.com/docs/en/memory'],
      ],
      related: ['harness-anatomy', 'coding-harness', 'agent-sdks', 'what-is-mcp', 'git-worktrees', 'context-management'],
    },

    // ───────────────────────────── harness-metrics ─────────────────────────────
    {
      id: 'harness-metrics',
      stage: 'deep',
      level: 3,
      e: '📏',
      title: 'Measuring a harness: from traces to numbers',
      one: 'You already write a JSONL trace per run. Ten lines of Python turn a folder of traces into the numbers that tell you whether a harness change helped: steps per task, tokens per task, cache hit rate, tool error rate, cost per completed task.',
      why: '“It feels faster” is how harness work goes wrong. A compaction change that saves tokens can add steps. A sharper tool description can cut both. A new hook can double the denied-call rate, and nobody notices until users complain. Evals measure whether the <i>answers</i> are right. Harness metrics measure whether the <i>path</i> is healthy — and they come for free from data you are already writing.',
      remember: 'Cost per completed task, steps per task and cache hit rate — computed from the trace, compared across harness versions, on the same eval set.',
      analogy: { e: '🏃', t: 'A runner’s watch. Finishing the race is the eval. The watch tells you the <i>how</i>: pace per kilometre, heart rate, how often you stopped. Two runners can finish in the same time while one of them is about to collapse. Harness metrics are the watch.' },
      sections: [
        {
          h: 'The metrics, and the question each one answers',
          p: '<table class="cmp-table"><tr><th>Metric</th><th>Computed from</th><th>Question it answers</th><th>Bad direction</th></tr><tr><td><b>Steps per completed task</b></td><td><code>step</code> events per run with <code>stop = end_turn</code></td><td>How much wandering before the answer?</td><td>Up</td></tr><tr><td><b>Input tokens per task</b></td><td>sum of <code>in_tok</code></td><td>Context growth; the biggest cost driver</td><td>Up</td></tr><tr><td><b>Cache hit rate</b></td><td><code>cache_read</code> ÷ (<code>in_tok</code> + <code>cache_read</code>) — the API’s <code>input_tokens</code> counts only the <i>uncached</i> part</td><td>Is the stable prefix actually stable?</td><td>Down</td></tr><tr><td><b>Tool error rate (per tool)</b></td><td><code>result</code> events with <code>ok: false</code></td><td>Which tool confuses the model, or is flaky?</td><td>Up</td></tr><tr><td><b>Denied-call rate</b></td><td>gate denials ÷ write calls</td><td>Is the gate too tight, or is the model reaching for things it should not?</td><td>Either extreme</td></tr><tr><td><b>Loop detections</b></td><td>loop-detector events</td><td>Results not reaching the model?</td><td>Any</td></tr><tr><td><b>Time to first tool call</b></td><td>first <code>tool</code> ts − start</td><td>Is the model stalling or over-thinking the plan?</td><td>Up</td></tr><tr><td><b>p95 run time</b></td><td>per-run seconds, 95th percentile</td><td>What the slowest users feel</td><td>Up</td></tr><tr><td><b>Cost per completed task</b></td><td>usd ÷ runs that ended <code>end_turn</code></td><td>The only cost number that matters</td><td>Up</td></tr><tr><td><b>Stop-reason mix</b></td><td>count by <code>stop.reason</code></td><td>How often do caps end runs instead of the model?</td><td>Caps rising</td></tr></table><p>Note “per <b>completed</b> task”. A run that hit the step cap is cheap and useless; counting it in the average hides the real cost.</p>',
        },
        {
          h: 'Ten lines that read the traces',
          p: '<p>Everything above comes from the events the observability lesson defined: <code>run_start</code>, <code>step</code>, <code>tool</code>, <code>result</code>, <code>stop</code>. One script, one folder:</p>',
          code: `import json, glob, statistics as st
from collections import Counter, defaultdict

def load(pattern="runs/*.jsonl"):
    for path in glob.glob(pattern, recursive=True):
        events = [json.loads(l) for l in open(path)]
        if any(e["event"] == "stop" for e in events):
            yield events

def summarise(runs):
    steps, toks, cost, secs, ttft = [], [], [], [], []
    cache_read = cache_in = 0
    tool_calls, tool_errs = Counter(), Counter()
    denied = loops = 0
    stops = Counter()
    for ev in runs:
        stop = next(e for e in ev if e["event"] == "stop")
        stops[stop["reason"]] += 1
        s = [e for e in ev if e["event"] == "step"]
        cache_read += sum(e.get("cache_read", 0) for e in s)
        cache_in += sum(e["in_tok"] + e.get("cache_read", 0) for e in s)   # in_tok is the uncached part only
        for e in ev:
            if e["event"] == "result":
                tool_calls[e["name"]] += 1
                if not e["ok"]: tool_errs[e["name"]] += 1
                if "DENIED" in str(e.get("error", "")): denied += 1
            if e["event"] == "loop_detected": loops += 1
        first_tool = next((e["ts"] for e in ev if e["event"] == "tool"), stop["ts"])
        ttft.append(first_tool - ev[0]["ts"])
        if stop["reason"] == "end_turn":                      # completed tasks only
            steps.append(len(s)); toks.append(sum(e["in_tok"] for e in s))
            cost.append(stop["usd_total"]); secs.append(stop["seconds"])
    p95 = lambda xs: sorted(xs)[max(0, int(len(xs) * 0.95) - 1)] if xs else 0
    return {
        "runs": sum(stops.values()), "completed": stops["end_turn"],
        "steps/task": st.mean(steps) if steps else 0,
        "input tok/task": st.mean(toks) if toks else 0,
        "cache hit %": 100 * cache_read / cache_in if cache_in else 0,
        "cost/task $": st.mean(cost) if cost else 0,
        "p95 seconds": p95(secs), "time to first tool": st.mean(ttft),
        "tool error %": {t: round(100 * tool_errs[t] / n) for t, n in tool_calls.items()},
        "denied": denied, "loops": loops, "stop mix": dict(stops),
    }

if __name__ == "__main__":
    import sys
    for k, v in summarise(list(load(sys.argv[1] if len(sys.argv) > 1 else "runs/*.jsonl"))).items():
        print(f"{k:>20}: {v}")`,
          out: `$ python metrics.py "runs/v2/*.jsonl"
                runs: 48
           completed: 45
          steps/task: 6.2
      input tok/task: 41,300
         cache hit %: 71.4
         cost/task $: 0.19
         p95 seconds: 58
  time to first tool: 1.9
        tool error %: {'read_file': 4, 'search_tickets': 0, 'send_email': 0}
              denied: 2
               loops: 0
            stop mix: {'end_turn': 45, 'step limit': 2, 'budget': 1}`,
          tip: 'This is deliberately boring Python with no dependencies. Put it next to the harness; it is the one script that will still work when the dashboard tool changes.',
        },
        {
          h: 'Comparing two harness versions fairly',
          p: '<p>Numbers from last week’s runs and this week’s runs are not comparable: different tasks, different users, different days. To compare harness <b>v1</b> and <b>v2</b> you need the same inputs. Two ways, cheap first:</p><ol><li><b>Replay the same traces.</b> From the state-machine lesson: run v2 against v1’s recorded model replies and tool results. If nothing diverges, the only metric that can change is one the harness controls directly — e.g. cache hit rate after a prefix fix, or tokens per task after a truncation change. Free.</li><li><b>Run the same eval set live, twice.</b> Same 20 goals, v1 and v2, three repeats each (the model is not deterministic). Now every metric can move. Costs tokens; worth it before a deploy.</li></ol><p>Report both as a table with the <b>delta</b>, and state the eval pass rate next to it. A harness change that cuts cost by 30% and pass rate by 10 points is not a win.</p>',
          code: `def compare(a, b, keys=("steps/task", "input tok/task", "cache hit %", "cost/task $", "p95 seconds")):
    print(f"{'metric':>18} {'v1':>10} {'v2':>10} {'delta':>8}")
    for k in keys:
        x, y = a[k], b[k]
        d = (y - x) / x * 100 if x else 0
        flag = "  <-- worse" if (d > 5 and k != "cache hit %") or (d < -5 and k == "cache hit %") else ""
        print(f"{k:>18} {x:>10.1f} {y:>10.1f} {d:>+7.0f}%{flag}")

compare(summarise(list(load("runs/v1/*.jsonl"))), summarise(list(load("runs/v2/*.jsonl"))))`,
          out: `            metric         v1         v2    delta
        steps/task        6.2        8.9     +44%  <-- worse
    input tok/task    41300.0    29800.0     -28%
       cache hit %       71.4       70.9      -1%
       cost/task $        0.19       0.17     -11%
       p95 seconds       58.0       81.0     +40%  <-- worse`,
          tip: 'The example is a real pattern: aggressive truncation cut tokens and cost, but the model lost information and needed 44% more steps to finish. Cheaper per step, slower per task, and the users feel the p95.',
        },
        {
          h: 'What a regression looks like',
          p: '<p>Patterns you will learn to read at a glance:</p><table class="cmp-table"><tr><th>Signal</th><th>Usual cause</th><th>Look at</th></tr><tr><td>Steps up, tokens down</td><td>Over-truncation or compaction dropped something the model needed</td><td>The step where the model re-reads something it already had</td></tr><tr><td>Cache hit rate drops to ~0</td><td>A timestamp, a request id or an unsorted dict crept into the system prompt or tool list</td><td>Diff two consecutive requests’ prefixes byte by byte</td></tr><tr><td>One tool’s error rate jumps</td><td>Its description or schema changed, or the backend did</td><td>The arguments the model sends vs what the tool accepts</td></tr><tr><td>Denied rate up</td><td>A new rule is too broad, or the model found a new way to be helpful</td><td>The denied calls, grouped by tool and argument pattern</td></tr><tr><td>Stop mix: caps rising</td><td>Tasks got harder, or a loop you cannot see yet</td><td>Runs that hit the cap: are they repeating a call?</td></tr><tr><td>Time to first tool up</td><td>Longer system prompt or more tools; the model plans longer before acting</td><td>Prefix size; consider deferring tools (tool search) or trimming the prompt</td></tr></table>',
          widget: { id: 'harness-metrics', title: 'Playground — v1 vs v2', try: 'compare two harness versions on the same traces. Toggle the change each version made and watch which metrics move.' },
        },
        {
          h: 'A dashboard per deploy, and the alert that matters',
          p: '<p>In production the script runs on a schedule (or the traces stream into whatever you already use: Postgres, a log store, an observability tool). Put the numbers on one page, <b>grouped by harness version and model id</b>, so a deploy shows up as a step in every chart. The one alert worth paging on: <b>cost per completed task</b> or <b>steps per task</b> jumps more than 25% after a deploy. Everything else is for the weekly review.</p><p>And keep the metrics script in the same repository as the harness, under test. A metrics script that silently breaks is worse than none — you will trust the old numbers.</p>',
          code: `# minimal weekly review, from the same function
import datetime as dt
weeks = defaultdict(list)
for ev in load("runs/**/*.jsonl"):
    week = dt.date.fromtimestamp(ev[0]["ts"]).isocalendar()[1]
    weeks[(ev[0].get("harness_version", "?"), week)].append(ev)
for (version, week), runs in sorted(weeks.items()):
    m = summarise(runs)
    print(version, week, f"cost/task \${m['cost/task $']:.2f}", f"steps {m['steps/task']:.1f}",
          f"cache {m['cache hit %']:.0f}%", f"completed {m['completed']}/{m['runs']}")`,
        },
      ],
      gotchas: [
        'Averaging cost over all runs, including the ones that hit a cap, hides the real cost of a completed task. Divide by completed runs.',
        'Comparing this week’s traces with last week’s compares different tasks. Use the same eval set or replay the same traces.',
        'A single eval run is noisy. Repeat three times before believing a 10% change.',
        'A better cache hit rate with the same tokens per task means nothing changed in behaviour — good. A better hit rate with <i>fewer</i> tokens usually means you also changed truncation; separate the two.',
        'Token metrics depend on the model’s tokenizer. Re-baseline when you change models.',
        'If the metrics script lives outside the repo, it will drift from the trace format. Keep it next to the harness and test it on a fixture trace.',
      ],
      tryit: [
        { task: 'Write <code>metrics.py</code> against your trace folder. Make sure every metric in the table prints. Add one metric of your own that you wish you had last week.', hint: 'Start from the script in section 2; your event names may differ.', sol: `# add e.g. "re-reads": tool calls identical to an earlier one in the same run
def rereads(ev):
    seen, n = set(), 0
    for e in ev:
        if e["event"] == "tool":
            key = (e["name"], json.dumps(e["args"], sort_keys=True))
            n += key in seen; seen.add(key)
    return n
# then in summarise: "re-reads/task": st.mean([rereads(ev) for ev in runs])` },
        { task: 'Change one thing in your harness (a truncation limit or a tool description), replay your golden traces into a new folder, and run <code>compare()</code>. Explain each delta in one sentence.', sol: `REPLAY_OUT=runs/v2 REPLAY=runs/golden/*.jsonl python harness.py   # writes new traces per replayed run
python -c "from metrics import *; compare(summarise(list(load('runs/golden/*.jsonl'))), summarise(list(load('runs/v2/*.jsonl'))))"
# expected: tokens/task moves if truncation changed; steps/task moves only if replay diverged (which the Replayer flags)` },
        { task: 'Run your 15-case eval set three times on v1 and three times on v2. Put pass rate, cost per task and steps per task in one table. Decide whether v2 ships, and write the one-paragraph reason.', sol: `for v in v1 v2; do for i in 1 2 3; do HARNESS_VERSION=$v python run_evals.py --out runs/eval-$v-$i; done; done
python -c "
from metrics import *
for v in ('v1','v2'):
    m = summarise(list(load(f'runs/eval-{v}-*/*.jsonl'))); print(v, m['cost/task $'], m['steps/task'], m['completed'], '/', m['runs'])"
# the decision needs the eval pass rate from run_evals.py next to these numbers` },
      ],
      quiz: [
        { q: 'Why compute cost per <b>completed</b> task rather than per run?', opts: ['Completed runs are cheaper', 'Runs that hit a cap are cheap and useless; including them hides the real cost of a success', 'The API bills per task', 'It is easier to compute'], a: 1, why: 'The number you want is “what does a successful task cost?”. Capped runs drag the average down for the wrong reason.' },
        { q: 'Tokens per task fell 28% but steps per task rose 44% after a change. Most likely cause?', opts: ['The model improved', 'The cache broke', 'Over-truncation dropped information, so the model re-read things and took more steps', 'The traces are corrupt'], a: 2, why: 'Cheaper steps, more of them: the classic signature of truncating or compacting too hard.' },
        { q: 'Cache hit rate drops from 70% to nearly 0 after a deploy. First thing to check?', opts: ['The model id', 'Whether something that changes per request (timestamp, id, unsorted JSON) entered the stable prefix', 'The eval set', 'Disk space'], a: 1, why: 'Any byte change in the prefix invalidates the cache from that point on. Diff two consecutive requests.' },
        { q: 'What is the cheapest fair way to compare harness v1 and v2?', opts: ['Compare this week with last week', 'Replay the same recorded traces through v2', 'Ask users', 'Run v2 in production and watch'], a: 1, why: 'Replay uses the same model replies and tool results, so only harness-controlled metrics can move — and it costs no tokens.' },
        { q: 'Which single alert is worth paging on after a deploy?', opts: ['Any tool error', 'Cost per completed task or steps per task up more than ~25%', 'Cache hit rate below 100%', 'Any denied call'], a: 1, why: 'Those two move when the harness regressed in a way users will pay for. The rest belongs in the weekly review.' },
      ],
      keywords: ['steps per task', 'tokens per task', 'cache hit rate', 'tool error rate', 'denied-call rate', 'stop-reason mix', 'p95', 'cost per completed task', 'replay comparison', 'regression', 'dashboard per deploy'],
      docs: [
        ['Tool use — Claude docs', 'https://platform.claude.com/docs/en/build-with-claude/tool-use'],
        ['Claude Code overview', 'https://code.claude.com/docs/en/overview'],
      ],
      related: ['observability', 'evals', 'cost-latency', 'run-state-machine', 'cache-aware-harness', 'context-management'],
    },
  ]);
})(window.SD);
