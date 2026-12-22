// AI Agents lessons — 🔧 The harness (stage: harness). Build the loop in seven passes.
(function (SD) {
  'use strict';

  const MINI_HARNESS = `def run(goal, tools, max_steps=20, budget=1.00):
    messages = [{"role": "user", "content": goal}]
    for step in range(max_steps):
        reply = model.call(system=SYSTEM_PROMPT, messages=messages, tools=tools)
        messages.append(reply)

        if not reply.tool_calls:
            return reply.text                      # stop: the model is done

        for call in reply.tool_calls:
            if not permitted(call):                # permission layer
                result = "DENIED: needs human approval"
            else:
                try:
                    result = sandbox.run(tools[call.name], call.args)
                except Exception as e:
                    result = f"ERROR: {e}"         # errors are feedback, not crashes
            messages.append(tool_result(call.id, result))

        messages = compact(messages)               # context manager
        if spent() > budget:                       # stop: cost cap
            return "Budget exhausted"
    return "Step limit reached"                    # stop: iteration cap`;

  const PASS1 = `import anthropic

client = anthropic.Anthropic()          # reads ANTHROPIC_API_KEY from the environment
MODEL = "claude-opus-5-5"

SYSTEM = """You are a file-research agent.
Use tools to gather facts before answering. Never guess at file contents.
When you have the answer, reply in plain text with no further tool calls."""

def run(goal: str, tools: dict, schemas: list, max_steps: int = 20) -> str:
    messages = [{"role": "user", "content": goal}]

    for step in range(max_steps):
        reply = client.messages.create(
            model=MODEL,
            max_tokens=16000,
            system=SYSTEM,
            tools=schemas,
            messages=messages,
        )
        # Append the assistant content blocks VERBATIM, so tool_use ids survive.
        messages.append({"role": "assistant", "content": reply.content})

        if reply.stop_reason == "pause_turn":      # a server tool paused; just continue
            continue
        if reply.stop_reason == "max_tokens":      # the answer was cut off
            return "Stopped: output limit reached"
        if reply.stop_reason == "refusal":         # safety classifier declined
            return "Stopped: the model refused this request"
        if reply.stop_reason != "tool_use":        # end_turn: the model is done
            return "".join(b.text for b in reply.content if b.type == "text")

        results = []
        for block in reply.content:
            if block.type != "tool_use":
                continue
            output = tools[block.name](**block.input)
            results.append({
                "type": "tool_result",
                "tool_use_id": block.id,
                "content": str(output),
            })
        # ONE user message carrying ALL tool results from this turn.
        messages.append({"role": "user", "content": results})

    return "Step limit reached"`;

  SD.agAdd([

    // ───────────────────────── 6. harness anatomy ─────────────────────────
    {
      id: 'harness-anatomy',
      stage: 'harness',
      level: 2,
      e: '🔧',
      title: 'Harness anatomy: the model reasons, the harness does everything else',
      one: 'The <b>harness</b> is all the code around the model: the loop, the tools, the context management, the permissions and the guardrails. The model decides <i>what</i> to do next; the harness decides <i>whether and how</i> it is allowed to happen.',
      why: 'Two products can run the <b>same model</b> and feel a generation apart. The difference is almost always harness quality: how it manages context, recovers from tool errors, and decides when to stop. If your agent is underperforming, suspect the harness before you blame the model. And if your agent did something destructive, that was never the model’s job to prevent — it was the harness’s.',
      remember: 'Model = reasoning. Harness = execution, state, safety, I/O. Fix the harness first.',
      analogy: { e: '✈️', t: 'The model is the pilot: it reads the instruments and decides what to do. The harness is the aircraft — the engines, the control surfaces, the autopilot limits, the “you cannot retract the gear on the ground” interlocks, and the flight recorder. A great pilot in a bad aircraft crashes. A mediocre pilot in a well-built aircraft usually lands.' },
      sections: [
        {
          h: 'The split',
          p: '<p>A useful way to think about any agent product is to separate the two halves and ask which one is failing.</p><table class="cmp-table"><tr><th></th><th>Model</th><th>Harness</th></tr><tr><td>Provides</td><td>Reasoning, language, tool <i>selection</i></td><td>Execution, state, safety, input/output</td></tr><tr><td>Decides</td><td><i>What</i> to do next</td><td><i>Whether and how</i> it is allowed to happen</td></tr><tr><td>You change it by</td><td>Swapping models, prompting</td><td>Writing code</td></tr><tr><td>Fails as</td><td>Wrong answer, bad tool choice</td><td>Runaway loops, context overflow, destructive actions</td></tr></table><p>Click each layer below to see what it does and how it usually goes wrong.</p>',
          widget: { id: 'harness-anatomy', try: 'click a component. Ask yourself for each one: does my agent have this, and what happens if it is missing?' },
        },
        {
          h: 'What a harness is made of',
          p: '<p>Every harness, from a 40-line script to Claude Code, has the same parts. The right column is the bug you get when the part is missing or weak.</p><table class="cmp-table"><tr><th>Component</th><th>Job</th><th>Gets it wrong by</th></tr><tr><td><b>Loop driver</b></td><td>Repeat model → tool → observe until done</td><td>Never terminating; no max-iteration cap</td></tr><tr><td><b>Tool registry</b></td><td>Define, describe and expose tools to the model</td><td>Vague tool descriptions — the model reads these as instructions</td></tr><tr><td><b>Tool dispatch</b></td><td>Parse the call, validate args, run it</td><td>Trusting model-supplied args without validation</td></tr><tr><td><b>Context manager</b></td><td>Keep the window healthy: truncate, summarise, cache</td><td>Letting history grow until the run dies mid-task</td></tr><tr><td><b>Memory / session</b></td><td>Persist across turns and across runs</td><td>Storing everything; storing nothing</td></tr><tr><td><b>Permission layer</b></td><td>Gate irreversible or sensitive actions</td><td>Blanket allow, or prompting so often the human rubber-stamps</td></tr><tr><td><b>Sandbox</b></td><td>Contain code execution and filesystem reach</td><td>Running agent-written code on your real machine</td></tr><tr><td><b>Error handling</b></td><td>Turn failures into <i>useful feedback</i> for the model</td><td>Swallowing errors, or crashing the whole run on one bad call</td></tr><tr><td><b>Stop conditions</b></td><td>Iteration cap, spend cap, timeout, explicit “done”</td><td>Having only one of the four</td></tr><tr><td><b>Observability</b></td><td>Log every prompt, tool call, arg, result, cost</td><td>Logging only the final answer — undebuggable</td></tr><tr><td><b>Sub-agent spawning</b></td><td>Delegate isolated work into a fresh context</td><td>Fanning out when one context would have done</td></tr></table>',
        },
        {
          h: 'The minimal harness, in 25 lines',
          p: '<p>This is pseudo-code, not a runnable file (the next lesson is the runnable one). Every component from the table above is already in here, just very small. Everything beyond this skeleton is refinement.</p>',
          widget: { id: 'annotated', title: 'Click the highlighted lines', opts: { title: 'harness.py (shape)', lang: 'py', intro: 'click a highlighted line to see which component it is.', code: MINI_HARNESS, notes: [
            [1, 2, 'Loop driver + stop condition 1', '<p>The run starts with one user message: the goal. <code>max_steps</code> is the <b>iteration cap</b> — without it a confused model can call tools forever.</p>'],
            [3, 5, 'Model call', '<p>Each step sends the <b>whole</b> message list plus the tool definitions. The reply is appended so the next call sees it. This is why context grows every step.</p>'],
            [7, 8, 'Stop condition 2: the model says it is done', '<p>If the reply contains no tool calls, the model is answering. This is the normal, healthy exit.</p>'],
            [10, 12, 'Permission layer', '<p>Before anything runs, the harness asks “is this allowed?”. A denial is returned to the model as text, so it can plan around it.</p>'],
            [13, 17, 'Sandbox + errors as feedback', '<p>The tool runs inside a sandbox. If it throws, the error text goes back to the model instead of crashing the run.</p>'],
            [18, 18, 'Tool dispatch result', '<p>Every tool result is appended with the id of the call it answers. The model needs that pairing.</p>'],
            [20, 20, 'Context manager', '<p><code>compact()</code> keeps the message list within the context window — by truncating old results or summarising the middle.</p>'],
            [21, 23, 'Stop conditions 3 and 4', '<p>A spend cap and the step cap. Together with a wall-clock timeout (not shown) that makes all four stops.</p>'],
          ] } },
        },
        {
          h: 'Harnesses in the wild',
          p: '<p>You will meet harnesses more often than you build them. Learn to recognise the shape.</p><table class="cmp-table"><tr><th>Harness</th><th>Shape</th></tr><tr><td><b>Claude Code</b></td><td>Terminal / IDE coding harness — file, shell and search tools, permission modes, hooks, sub-agents, context compaction. A good reference to <i>watch</i> while it works.</td></tr><tr><td><b>Cursor / Copilot agent modes</b></td><td>Editor-embedded harness; tools scoped to the workspace and diffs.</td></tr><tr><td><b>Anthropic SDK tool runner</b></td><td><code>client.beta.messages.tool_runner()</code> — the SDK supplies the loop for tools you define. You still host it and still own permissions, sandboxing and evals.</td></tr><tr><td><b>Claude Agent SDK</b></td><td>Claude Code packaged as a library: built-in file/shell tools, hooks, sub-agents, sessions. A full harness you configure rather than write.</td></tr><tr><td><b>LangGraph</b></td><td>Harness-as-state-machine — you declare nodes and edges, it drives them.</td></tr><tr><td><b>n8n / Make</b></td><td>Visual harness; the nodes are the tools, the canvas is the loop.</td></tr><tr><td><b>Your own</b></td><td>About 200 lines. Worth writing once.</td></tr></table>',
          tip: '<b>Where MCP fits:</b> the Model Context Protocol standardises the <i>tool side</i> of the harness. Connectors expose tools once and any compliant harness can pick them up. It makes the tool registry portable; it does not replace the loop, the permissions or the sandbox.',
        },
        {
          h: 'Build one or use one?',
          p: '<ul><li><b>Use an existing harness</b> when the domain is already solved (coding, browsing, workflow glue) or you are prototyping.</li><li><b>Write your own</b> when you need tools or permissions no existing harness models, you have hard compliance or audit requirements, or you need the loop to be truly deterministic.</li><li><b>Write a throwaway one regardless</b> — once, by hand. It is the fastest way to stop treating frameworks as magic. That is the next lesson.</li></ul>',
        },
        {
          h: 'Failure modes to expect',
          p: '<p>When an agent misbehaves, this table usually points at the harness, not the model.</p><table class="cmp-table"><tr><th>Symptom</th><th>Usually the harness, not the model</th></tr><tr><td>Agent loops on the same tool forever</td><td>No loop detection; results are not actually reaching the context</td></tr><tr><td>Quality collapses on long runs</td><td>Context bloat — compaction missing or too aggressive</td></tr><tr><td>Confidently wrong tool arguments</td><td>Weak tool descriptions / no schema validation</td></tr><tr><td>Gives up after one failed call</td><td>Errors crashing the step instead of being fed back</td></tr><tr><td>Did something destructive</td><td>Permission layer absent or too coarse</td></tr><tr><td>Impossible to debug</td><td>No per-step tracing</td></tr></table>',
        },
      ],
      gotchas: [
        'Blaming the model first. Swapping to a bigger model rarely fixes a loop that has no step cap or a tool with a vague description.',
        'A framework gives you a loop and integrations. It does <b>not</b> give you good tool descriptions, a context strategy, a permission gate, a sandbox or evals. Those are still yours.',
        'Having one stop condition. A step cap alone will not catch a single hung tool call; a timeout alone will not catch a cheap infinite loop. You need all four.',
        'Treating the permission layer and the sandbox as the same thing. The gate asks “should this run?”; the sandbox limits “how much damage if it runs anyway”. Both.',
      ],
      tryit: [
        { task: 'Open any agent you use (Claude Code, Cursor, an n8n flow) and map its features onto the eleven components. Which ones can you point to? Which are missing or hidden?', hint: 'Look for: a permission prompt (permission layer), a “/compact” or summary feature (context manager), a log or trace view (observability).', sol: `# Example mapping for Claude Code
# Loop driver        -> the turn loop
# Tool registry      -> Read / Edit / Bash / Grep / WebFetch ...
# Permission layer   -> permission modes + allow / deny rules
# Sandbox            -> worktrees, sandboxed bash
# Context manager    -> automatic compaction, /compact
# Observability      -> transcript, hooks
# Stop conditions    -> max turns, the model's end_turn
# Sub-agents         -> the Agent tool`, lang: 'text' },
        { task: 'Write the pseudo-code harness above as a real Python function with fake <code>model.call</code> and <code>tools</code> objects, so it runs without an API key. Make the fake model ask for a tool twice, then answer.', sol: `class FakeReply:
    def __init__(self, text="", tool_calls=None):
        self.text, self.tool_calls = text, tool_calls or []

class Call:
    def __init__(self, id, name, args):
        self.id, self.name, self.args = id, name, args

script = iter([
    FakeReply(tool_calls=[Call("1", "echo", {"x": "a"})]),
    FakeReply(tool_calls=[Call("2", "echo", {"x": "b"})]),
    FakeReply(text="done"),
])

class model:
    @staticmethod
    def call(**kw):
        return next(script)

def tool_result(id, result):
    return {"role": "user", "content": [{"type": "tool_result", "tool_use_id": id, "content": result}]}

permitted = lambda call: True
compact = lambda m: m
spent = lambda: 0.0

class sandbox:
    @staticmethod
    def run(fn, args):
        return fn(**args)

tools = {"echo": lambda x: f"echo:{x}"}
SYSTEM_PROMPT = "test"
# paste run() from the lesson here, then:
print(run("go", tools))   # -> done` },
        { task: 'List the four stop conditions and, for each, write one sentence describing the failure it catches that the other three would miss.', sol: `# 1. Model says done (no tool_use)  -> the healthy exit; nothing else detects "finished"
# 2. Step cap                        -> cheap ping-pong between two tools, each call fast
# 3. Wall-clock timeout              -> ONE tool call that hangs for 10 minutes (steps = 1)
# 4. Spend cap                       -> few steps but a huge context x an expensive model`, lang: 'text' },
      ],
      quiz: [
        { q: 'Two products use the identical model but one is far more reliable. What is the most likely reason?', opts: ['Random variation in the model', 'Harness quality: context management, error recovery, stop conditions', 'The reliable one uses a longer system prompt', 'The reliable one disables tools'], a: 1, why: 'The harness is what turns a text predictor into something that acts; its quality is usually the difference.' },
        { q: 'Which of these is the harness’s job, not the model’s?', opts: ['Choosing which tool to call', 'Writing the final answer', 'Deciding whether a tool call is allowed to run', 'Reasoning about the task'], a: 2, why: 'The model selects; the permission layer in the harness decides whether the selected action may happen.' },
        { q: 'An agent re-reads the same file forever. What should you check first?', opts: ['Upgrade to a bigger model', 'Whether the tool result actually reaches the context, and add loop detection', 'Increase max_tokens', 'Lower the temperature'], a: 1, why: 'Looping is almost always a harness bug: the result never got appended, or there is no detection of repeated identical calls.' },
        { q: 'What does MCP standardise?', opts: ['The whole agent loop', 'The tool side: how connectors expose tools to any harness', 'The permission layer', 'The sandbox'], a: 1, why: 'MCP makes the tool registry portable. The loop, permissions and sandbox are still the harness’s job.' },
        { q: 'When is writing your own harness clearly the right call?', opts: ['Always — frameworks are bad', 'When you need tools or permissions no existing harness models, or hard audit requirements', 'When you are prototyping a chat assistant', 'When you want to use MCP'], a: 1, why: 'Use an existing harness for solved domains and prototypes; write your own for unusual permissions, compliance, or determinism.' },
        { q: 'What is the right number of stop conditions?', opts: ['One: a step cap', 'Two: a step cap and a timeout', 'All four: model-done, step cap, timeout, spend cap', 'None — the model stops when it is done'], a: 2, why: 'Each stop catches a failure the others miss: a hung call, a cheap loop, an expensive long context.' },
      ],
      keywords: ['harness', 'loop driver', 'tool registry', 'tool dispatch', 'context manager', 'permission layer', 'sandbox', 'stop condition', 'observability', 'sub-agent'],
      docs: [
        ['Building effective agents (Anthropic)', 'https://www.anthropic.com/research/building-effective-agents'],
        ['Tool use overview', 'https://platform.claude.com/docs/en/build-with-claude/tool-use'],
      ],
      related: ['what-is-agent', 'loop-by-hand', 'stop-conditions', 'permission-gate', 'sandboxing', 'agent-sdks'],
    },

    // ───────────────────────── 7. the loop by hand ─────────────────────────
    {
      id: 'loop-by-hand',
      stage: 'harness',
      level: 2,
      e: '🔁',
      title: 'Pass 1: the loop, by hand',
      one: 'Forty lines of Python, no framework: call the model with tool definitions, run what it asks for, feed the results back, repeat until <code>stop_reason</code> says it is done.',
      why: 'If you have never written this loop yourself, every framework is magic and you cannot debug it. Once you have, you will recognise the same loop inside LangChain, the SDK tool runner and Claude Code — and you will know exactly which line is misbehaving when something goes wrong. This is the single most useful hour in the whole path.',
      remember: 'Append the reply verbatim; put all tool results in one user message; stop on stop_reason, never on what the text looks like.',
      analogy: { e: '📞', t: 'Think of a phone call with an expert who cannot touch your computer. They say “open the file called config.py and read me line 10”. You do it and read it back. They think, then ask for the next thing. When they have enough, they give you the answer and hang up. The loop is you — the hands — and the expert is the model.' },
      sections: [
        {
          h: 'What the API gives you',
          p: '<p>The Messages API takes a list of messages and a list of <b>tool definitions</b> (name, description, JSON schema for the input). The model can answer with text, or with one or more <code>tool_use</code> content blocks: “please run tool X with these arguments, and tag the answer with this id”. It never runs anything itself. The reply’s <code>stop_reason</code> tells you why it stopped:</p><table class="cmp-table"><tr><th><code>stop_reason</code></th><th>Meaning</th><th>What the harness does</th></tr><tr><td><code>tool_use</code></td><td>The model wants tools run</td><td>Run them, append results, call again</td></tr><tr><td><code>end_turn</code></td><td>The model is finished</td><td>Return the text</td></tr><tr><td><code>max_tokens</code></td><td>Output hit the <code>max_tokens</code> cap</td><td>Treat as an error; raise the cap or ask it to continue</td></tr><tr><td><code>pause_turn</code></td><td>A server-side tool (web search, code execution) paused a long turn</td><td>Append the reply and call again</td></tr><tr><td><code>refusal</code></td><td>A safety classifier declined</td><td>Stop; do not retry blindly</td></tr></table>',
        },
        {
          h: 'Two tiny tools',
          p: '<p>The agent will research a folder. Each tool is a plain Python function plus a schema the model reads. Note that the description says <i>when</i> to use the tool and what it returns — the model routes on that text.</p>',
          code: `import os, pathlib

ROOT = pathlib.Path(".").resolve()

def list_files(subdir: str = ".") -> str:
    base = (ROOT / subdir).resolve()
    if ROOT not in base.parents and base != ROOT:
        return "ERROR: outside the project root"
    names = sorted(p.name + ("/" if p.is_dir() else "") for p in base.iterdir())
    return "\\n".join(names) or "(empty)"

def read_file(path: str, max_lines: int = 200) -> str:
    target = (ROOT / path).resolve()
    if ROOT not in target.parents:
        return "ERROR: outside the project root"
    lines = target.read_text(errors="replace").splitlines()[:max_lines]
    return "\\n".join(f"{i+1}: {l}" for i, l in enumerate(lines))

TOOLS = {"list_files": list_files, "read_file": read_file}

SCHEMAS = [
    {
        "name": "list_files",
        "description": "List the files and folders in a directory of the project. "
                       "Use this first when you do not know a file's exact path.",
        "input_schema": {
            "type": "object",
            "properties": {"subdir": {"type": "string", "description": "Relative path, default '.'"}},
            "required": [],
        },
    },
    {
        "name": "read_file",
        "description": "Read a UTF-8 text file from the project. Returns up to max_lines "
                       "numbered lines. Fails if the path is outside the project.",
        "input_schema": {
            "type": "object",
            "properties": {
                "path": {"type": "string", "description": "Path relative to the project root"},
                "max_lines": {"type": "integer", "minimum": 1, "maximum": 2000, "default": 200},
            },
            "required": ["path"],
        },
    },
]`,
          tip: 'Both tools refuse paths outside the project root. That is a <b>sandbox</b> rule living inside the tool — the cheapest place to put one for read-only tools.',
        },
        {
          h: 'The loop',
          p: '<p>Here is the whole mechanism. Nothing is boilerplate; every line earns its place. Click the highlighted lines to see why they matter.</p>',
          code: `# agent.py — pip install anthropic ; export ANTHROPIC_API_KEY=...
` + PASS1 + `

if __name__ == "__main__":
    print(run("Which file defines the HTTP routes, and what paths does it register?", TOOLS, SCHEMAS))`,
          widget: { id: 'annotated', opts: { title: 'agent.py', lang: 'py', intro: 'click a highlighted line.', code: PASS1, notes: [
            [3, 4, 'Client and model', '<p>The client reads <code>ANTHROPIC_API_KEY</code> from the environment. Never put the key in code. The model id is a constant so you can swap it in one place.</p>'],
            [6, 8, 'The system prompt', '<p>Short and sharp. It tells the model its role, to use tools before answering, and how to signal it is done (plain text, no tool calls). Most agent quality lives here and in the tool descriptions.</p>'],
            [11, 11, 'The message list', '<p>Everything the model knows about this run lives in this list. The first message is the goal. The list grows every step.</p>'],
            [13, 20, 'The model call', '<p>Every step resends the whole history plus the tool schemas. <code>max_tokens=16000</code> leaves room for a long answer; a small cap truncates tool arguments mid-JSON.</p>'],
            [21, 22, 'Append VERBATIM', '<p>You append <code>reply.content</code> exactly as returned — the list of blocks. If you rebuild it as a string, the <code>tool_use</code> ids are lost and the next request is rejected.</p>'],
            [24, 31, 'stop_reason is the signal', '<p>Never guess from the text whether the model is done. <code>pause_turn</code> means “call me again”; <code>max_tokens</code> and <code>refusal</code> are stops you must handle explicitly.</p>'],
            [33, 42, 'Run every tool_use block', '<p>One reply can contain several tool calls (parallel tool use). Each result carries the <code>tool_use_id</code> of the call it answers.</p>'],
            [43, 44, 'ONE user message', '<p>All results for a turn go in a single user message. Splitting them into one message per tool breaks parallel calls — and quietly teaches the model to stop making them.</p>'],
            [46, 46, 'The step cap', '<p>The loop can only run <code>max_steps</code> times. Without this, a stuck model runs until your budget is gone.</p>'],
          ] } },
        },
        {
          h: 'Watch it run',
          p: '<p>The simulator below runs the same loop with fake tools. Watch the message list on the right grow: user goal → assistant <code>tool_use</code> → user <code>tool_result</code> → assistant <code>tool_use</code> → … → assistant text. That growth is the context window filling up, which later lessons deal with.</p>',
          widget: { id: 'loop-sim', try: 'press Run and follow each step. Then switch the scenario to “error” and “loop” to see why Pass 3 and Pass 4 exist.' },
        },
        {
          h: 'Three things people get wrong in pass 1',
          p: '<ul><li><b>Re-serialising the assistant reply.</b> Append the block list verbatim. The <code>tool_use</code> ids must survive the round trip or the next call is malformed (“tool_use ids were found without tool_result blocks”).</li><li><b>One message per tool result.</b> All results from one turn go in <b>one</b> user message. Otherwise parallel tool calls break.</li><li><b>Regexing the prose to decide it is done.</b> <code>stop_reason</code> is the stop signal. The model may write “Done!” and still have a tool call attached — or write nothing and be finished.</li></ul>',
          tip: 'Also: parse <code>block.input</code> as the dict it already is. Never string-match the serialised JSON — escaping of unicode and slashes can differ between models.',
        },
        {
          h: 'The SDK can run the loop for you',
          p: '<p>Once you understand the loop, you may let the SDK drive it. The beta <b>tool runner</b> builds schemas from type hints and docstrings and loops until the model stops asking for tools. It still gives you hooks per turn for approval and logging, but it does not give you a sandbox, a permission policy or evals. Use it after pass 1, not instead of it.</p>',
          code: `import anthropic
from anthropic import beta_tool

client = anthropic.Anthropic()

@beta_tool
def read_file(path: str, max_lines: int = 200) -> str:
    """Read a UTF-8 text file from the project.

    Args:
        path: Path relative to the project root.
        max_lines: Maximum number of lines to return.
    """
    return open(path).read()[:4000]

runner = client.beta.messages.tool_runner(
    model="claude-opus-5-5",
    max_tokens=16000,
    tools=[read_file],
    messages=[{"role": "user", "content": "Summarise README.md in three bullets."}],
)
for message in runner:          # one BetaMessage per step; stops when Claude is done
    print(message.stop_reason)`,
        },
      ],
      gotchas: [
        '<code>max_tokens</code> too small. The model’s tool arguments are part of its output; a cap of 1,000 can cut a file write in half. Default to about 16,000 for non-streaming calls.',
        'Forgetting that the <b>system prompt and tool schemas are resent every step</b>. That is normal; prompt caching (Pass 7) makes it cheap.',
        'Treating <code>pause_turn</code> as an error. It only appears with server-side tools; the fix is “append and call again”.',
        'Forcing a tool call with <code>tool_choice: any</code>. Current models (Opus 5.5, Sonnet 5.5) reject it; steer with the prompt and use <code>strict: true</code> on the schema instead.',
        'Running the tool code in the same process with your real credentials in the environment. Fine for read-only file tools in a scratch repo; not fine the moment the agent can write or run code.',
      ],
      tryit: [
        { task: 'Run <code>agent.py</code> against a small repo. Add <code>print(step, block.name, block.input)</code> inside the tool loop so you can watch what it does.', hint: 'Set <code>ANTHROPIC_API_KEY</code> in your shell first. Use a repo with fewer than 50 files.', sol: `for block in reply.content:
    if block.type != "tool_use":
        continue
    print(f"[step {step}] {block.name}({block.input})")
    output = tools[block.name](**block.input)` },
        { task: 'Add a third tool, <code>search_files(pattern)</code>, that greps the project for a string and returns <code>path:line: text</code> rows (max 50). Watch whether the model now chooses it over reading every file.', sol: `import re

def search_files(pattern: str, max_hits: int = 50) -> str:
    hits = []
    for p in ROOT.rglob("*"):
        if p.is_file() and p.suffix in {".py", ".js", ".ts", ".md", ".json"}:
            for i, line in enumerate(p.read_text(errors="replace").splitlines(), 1):
                if re.search(pattern, line):
                    hits.append(f"{p.relative_to(ROOT)}:{i}: {line.strip()[:120]}")
                    if len(hits) >= max_hits:
                        return "\\n".join(hits) + "\\n...[more hits truncated]"
    return "\\n".join(hits) or "No matches."

SCHEMAS.append({
    "name": "search_files",
    "description": "Search all project text files for a regex. Use this instead of reading "
                   "files one by one when you are looking for where something is defined.",
    "input_schema": {"type": "object",
                     "properties": {"pattern": {"type": "string"}},
                     "required": ["pattern"]},
})
TOOLS["search_files"] = search_files` },
        { task: 'Break it on purpose: change the append line to <code>messages.append({"role": "assistant", "content": str(reply.content)})</code>. Run it and read the error the API returns.', sol: `# You get a 400 invalid_request_error similar to:
#   "tool_use ids were found without tool_result blocks immediately after"
# because the stringified content no longer contains real tool_use blocks,
# so the tool_result you send next refers to an id the API cannot see.
# Fix: append reply.content (the list of blocks) unchanged.`, lang: 'text' },
        { task: 'Make the loop print the total input and output tokens at the end, using <code>reply.usage</code>.', sol: `in_tok = out_tok = 0
for step in range(max_steps):
    reply = client.messages.create(...)
    in_tok += reply.usage.input_tokens
    out_tok += reply.usage.output_tokens
    ...
print(f"tokens in={in_tok} out={out_tok}")` },
      ],
      quiz: [
        { q: 'How does the harness know the model is finished?', opts: ['The text contains the word “done”', '<code>stop_reason</code> is <code>end_turn</code> (not <code>tool_use</code>)', 'The reply is shorter than 100 tokens', 'The model calls a <code>finish</code> tool'], a: 1, why: 'stop_reason is the only reliable signal. Prose can say anything.' },
        { q: 'The model returns two <code>tool_use</code> blocks in one reply. How do you send the results back?', opts: ['Two user messages, one per result', 'One user message containing both <code>tool_result</code> blocks', 'One assistant message', 'Only the first result; ignore the second'], a: 1, why: 'All results for a turn go in a single user message, each tagged with its tool_use_id.' },
        { q: 'Why must you append <code>reply.content</code> verbatim?', opts: ['It is faster', 'The <code>tool_use</code> ids must survive so the next request validates', 'The API requires strings', 'To save tokens'], a: 1, why: 'Rebuilding the content as a string loses the tool_use blocks and ids; the API then rejects the following tool_result.' },
        { q: 'What does <code>stop_reason: "pause_turn"</code> mean?', opts: ['The model crashed', 'A server-side tool paused a long turn; append and call again', 'The user must approve something', 'The context window is full'], a: 1, why: 'pause_turn appears with server tools such as web search. The harness simply continues the loop.' },
        { q: 'Which of these does the model do by itself?', opts: ['Executes the tool function', 'Reads the file from disk', 'Produces a <code>tool_use</code> block asking for a tool with specific arguments', 'Validates the arguments against your schema'], a: 2, why: 'The model only asks. Execution, validation and reading disk are harness jobs.' },
      ],
      keywords: ['tool_use', 'tool_result', 'stop_reason', 'end_turn', 'pause_turn', 'max_tokens', 'tool schema', 'input_schema', 'tool runner', 'message list'],
      docs: [
        ['Tool use overview', 'https://platform.claude.com/docs/en/build-with-claude/tool-use'],
        ['Messages API reference', 'https://platform.claude.com/docs/en/api/messages'],
      ],
      related: ['what-is-agent', 'tool-calling', 'harness-anatomy', 'tool-registry', 'errors-as-feedback'],
    },

    // ───────────────────────── 8. tool registry ─────────────────────────
    {
      id: 'tool-registry',
      stage: 'harness',
      level: 2,
      e: '📇',
      title: 'Pass 2: the tool registry',
      one: 'A tool definition is <b>prompt, not plumbing</b>: the model reads your description as instructions and your schema as the contract. A registry keeps the function, the schema and the “does it write?” flag together.',
      why: 'Tool choice is the model’s main failure mode. Almost every “the agent ignored my tool” or “it called the wrong one” bug is fixed by rewriting a description — which is cheaper than any other fix. And validating arguments <i>before</i> you run anything is the first real safety control: the model will invent plausible-but-wrong arguments, and you do not want <code>rm -rf</code> to find out.',
      remember: 'Describe when to use the tool and when not to; validate every argument before dispatch; mark every tool writes: true/false.',
      analogy: { e: '🧰', t: 'A tool registry is the labelled drawer in a workshop. Each drawer has a label saying what the tool is for (“for wood, not metal”), a template cut in foam so only the right thing fits (the schema), and a red sticker on the dangerous ones (writes: true). Without labels you grab the wrong tool; without the foam you jam something in that does not fit.' },
      sections: [
        {
          h: 'Schemas from Pydantic',
          p: '<p>Writing JSON schema by hand is error-prone. Define the arguments as a <b>Pydantic</b> model and let it produce the schema. The same model then validates the arguments the model sends back, so one definition does both jobs.</p>',
          code: `from pydantic import BaseModel, Field, ValidationError

class ReadFileArgs(BaseModel):
    path: str = Field(description="Path relative to the project root")
    max_lines: int = Field(default=200, ge=1, le=2000)

print(ReadFileArgs.model_json_schema())`,
          out: `{'properties': {'path': {'description': 'Path relative to the project root', 'title': 'Path', 'type': 'string'},
                'max_lines': {'default': 200, 'maximum': 2000, 'minimum': 1, 'title': 'Max Lines', 'type': 'integer'}},
 'required': ['path'], 'title': 'ReadFileArgs', 'type': 'object'}`,
        },
        {
          h: 'The registry: one decorator',
          p: '<p>The registry maps a tool name to four things: the function, the args model, the API schema, and whether it writes. The <code>writes</code> flag is set now because Pass 6 (the permission gate) will switch on it.</p>',
          code: `TOOLS = {}          # name -> {"fn", "args", "schema", "writes"}

def tool(name, description, args_model, writes=False):
    def wrap(fn):
        schema = args_model.model_json_schema()
        schema.pop("title", None)
        TOOLS[name] = {
            "fn": fn,
            "args": args_model,
            "writes": writes,
            "schema": {
                "name": name,
                "description": description,
                "input_schema": schema,
            },
        }
        return fn
    return wrap

@tool(
    name="read_file",
    description=(
        "Read a UTF-8 text file from the project. Returns up to max_lines lines, "
        "line-numbered. Use search_files first if you don't know the exact path. "
        "Fails if the file is binary or outside the project root."
    ),
    args_model=ReadFileArgs,
)
def read_file(path: str, max_lines: int = 200) -> str:
    ...

class WriteFileArgs(BaseModel):
    path: str
    content: str = Field(max_length=200_000)

@tool(name="write_file", description="Overwrite a text file in the project with new content. "
      "Use read_file first; this replaces the whole file.", args_model=WriteFileArgs, writes=True)
def write_file(path: str, content: str) -> str:
    ...

SCHEMAS = [t["schema"] for t in TOOLS.values()]   # what you pass as tools=`,
          tip: 'Pass <code>SCHEMAS</code> to every model call. Keep the list and its order <b>stable</b> between calls — the tool definitions are the first part of the prompt, and a changed byte there invalidates the prompt cache (Pass 7).',
        },
        {
          h: 'Rules for descriptions that actually matter',
          p: '<table class="cmp-table"><tr><th>Rule</th><th>Why</th></tr><tr><td>Describe <b>when to use it and when not to</b>, not just what it does</td><td>Tool choice is the model’s main failure mode; it routes on this text</td></tr><tr><td>Say what it <b>returns</b>, including the failure shape</td><td>The model plans its next step from that</td></tr><tr><td>Narrow tools beat one general tool</td><td><code>bash(cmd)</code> is unauditable; <code>read_file(path)</code> is a decision you can log and gate</td></tr><tr><td>Validate args against the schema <b>before</b> dispatch</td><td>The model will invent plausible-but-wrong arguments</td></tr><tr><td>Name the side effect in the name: <code>draft_email</code> vs <code>send_email</code></td><td>Makes the dangerous ones obvious to you <i>and</i> the model</td></tr><tr><td>Fewer, sharper tools beat many overlapping ones</td><td>Tool confusion is the number-one quality bug</td></tr><tr><td>Mark each tool <code>writes: true/false</code></td><td>This flag drives the permission gate</td></tr></table><p>Try it: below, the same request is routed against weak and strong descriptions.</p>',
          widget: { id: 'tool-pick', try: 'read a request, pick the tool you think the model picks, then switch between the weak and the strong descriptions.' },
        },
        {
          h: 'Strict schemas',
          p: '<p>If you set <code>"strict": true</code> on a tool definition, the API guarantees the arguments validate exactly against your schema (no extra keys, no wrong types). Two conditions: the schema must set <code>additionalProperties: false</code> and list <code>required</code>. Pydantic can do that for you.</p>',
          code: `class StrictArgs(BaseModel):
    model_config = {"extra": "forbid"}        # -> additionalProperties: false
    path: str
    max_lines: int = 200

schema = StrictArgs.model_json_schema()
schema["required"] = list(schema["properties"])   # every key listed
tool_def = {"name": "read_file", "description": "...", "input_schema": schema, "strict": True}`,
          tip: 'Strict mode protects the <i>shape</i>. It does not protect the <i>meaning</i>: a path can still point outside the project. Keep your own validation.',
        },
        {
          h: 'Bash vs dedicated tools',
          p: '<p>A <code>bash</code> tool gives the model enormous reach, but it gives the harness only an opaque string — the same shape for every action. Promote an action to a dedicated tool when you need to <b>gate</b> it (send, delete, pay), <b>check staleness</b> (edit only if the file did not change since it was read), <b>render</b> it (ask the user a question), or <b>parallelise</b> it (read-only tools are safe to run at once). Rule of thumb: start with narrow read-only tools; add breadth deliberately, never by handing over a shell.</p>',
        },
      ],
      gotchas: [
        'A description that only says what the tool does (“reads a file”). Add when to use it, when not to, and what comes back — the model treats the description as instructions.',
        'Two tools that overlap (<code>search</code> and <code>find</code>). The model picks one at random. Merge them or make the boundary explicit.',
        'Trusting <code>block.input</code>. Validate it. The model can send <code>max_lines: -5</code> or a path with <code>..</code> in it.',
        'Dumping a raw object or 50 MB of output as the result. Return a readable string, capped. Junk in the result poisons the next turn.',
        'Changing the tool list between calls (adding a tool mid-run). Allowed, but it breaks prompt caching and confuses the model about what existed earlier.',
      ],
      tryit: [
        { task: 'Convert the two hand-written schemas from the previous lesson to Pydantic models and the <code>@tool</code> decorator. Confirm <code>SCHEMAS</code> is identical in meaning.', sol: `class ListFilesArgs(BaseModel):
    subdir: str = Field(default=".", description="Relative path, default '.'")

@tool(name="list_files", description="List files and folders in a project directory. "
      "Use this first when you do not know a file's exact path.", args_model=ListFilesArgs)
def list_files(subdir: str = ".") -> str:
    ...` },
        { task: 'Write a bad description and a good one for a <code>search_tickets</code> tool. Then write down which requests the bad one would mis-route.', sol: `# Bad:  "Searches tickets."
# Good: "Search Jira tickets in one project by status. Use for questions about work items,
#        sprints or assignments. Returns one line per ticket: KEY | status | summary (max 50).
#        Does not modify anything. Do not use for Confluence pages (use search_docs)."
# The bad one mis-routes: "find the doc about on-call" (should be search_docs),
# "close OPS-12" (should be a write tool, not a search).`, lang: 'text' },
        { task: 'Validate arguments before dispatch: catch <code>ValidationError</code> and return its errors as a string instead of raising.', sol: `try:
    args = TOOLS[block.name]["args"](**block.input)
except ValidationError as e:
    result = f"Invalid arguments: {e.errors()}. Fix and retry."
else:
    result = TOOLS[block.name]["fn"](**args.model_dump())` },
      ],
      quiz: [
        { q: 'What does the model actually read when choosing a tool?', opts: ['Your Python function body', 'The tool name, description and input schema', 'Only the tool name', 'The docstring of your main() function'], a: 1, why: 'The model sees exactly what you send as tools=: name, description, schema. That text is prompt.' },
        { q: 'Why mark tools with a <code>writes</code> flag now?', opts: ['The API requires it', 'The permission gate in a later pass switches on it', 'It makes the model faster', 'To sort the tools alphabetically'], a: 1, why: 'The flag drives the gate: write-capable tools get checked, read-only ones run freely.' },
        { q: 'What does <code>strict: true</code> require of your schema?', opts: ['A title field', '<code>additionalProperties: false</code> and a <code>required</code> list', 'Fewer than 5 properties', 'Only string properties'], a: 1, why: 'Strict mode needs a closed schema with required keys listed; then the arguments are guaranteed to validate.' },
        { q: 'Which is the better tool to give an agent that must only read code?', opts: ['<code>bash(command)</code>', '<code>read_file(path)</code> and <code>search_files(pattern)</code>', '<code>python(code)</code>', '<code>do_anything(instruction)</code>'], a: 1, why: 'Narrow tools are auditable and gateable. A shell is a shell on your machine with extra steps.' },
        { q: 'The agent keeps calling <code>find</code> when it should call <code>search</code>. Cheapest fix?', opts: ['A bigger model', 'Rewrite the descriptions so the boundary is explicit, or merge the tools', 'Add a third tool', 'Lower max_tokens'], a: 1, why: 'Overlapping tools confuse routing; fixing the descriptions costs minutes and usually works.' },
      ],
      keywords: ['tool registry', 'Pydantic', 'model_json_schema', 'input_schema', 'strict', 'additionalProperties', 'writes flag', 'narrow tools', 'tool description'],
      docs: [
        ['Tool use: defining tools', 'https://platform.claude.com/docs/en/build-with-claude/tool-use'],
        ['Pydantic JSON schema', 'https://docs.pydantic.dev/latest/concepts/json_schema/'],
      ],
      related: ['loop-by-hand', 'tool-calling', 'tool-design', 'errors-as-feedback', 'permission-gate'],
    },

    // ───────────────────────── 9. errors as feedback ─────────────────────────
    {
      id: 'errors-as-feedback',
      stage: 'harness',
      level: 2,
      e: '🩹',
      title: 'Pass 3: errors are feedback',
      one: 'A tool failure is information the model can act on; an exception is a dead run. Wrap dispatch so every failure becomes a <code>tool_result</code> with <code>is_error: true</code>, truncate big outputs from the middle, and detect repeated identical calls.',
      why: 'This is the single highest-leverage change in the whole harness. Without it, one typo in a path kills a 30-step run. With it, the model reads “no such file, did you mean src/api.py?”, fixes its own mistake and carries on. The same pass stops a 5 MB tool result from eating your context window and stops the model from calling the same thing forever.',
      remember: 'Never raise out of dispatch. Return the error as text with is_error, truncate head + tail, and flag a repeated identical call.',
      analogy: { e: '🧑‍🍳', t: 'A junior cook asks for “the blue bowl”. If you shout “THERE IS NO BLUE BOWL” and walk out of the kitchen, dinner is over. If you say “no blue bowl — we have a green one and a white one”, they pick one and keep cooking. The error is the same; what you do with it decides whether the meal gets made.' },
      sections: [
        {
          h: 'dispatch(): every failure becomes a result',
          p: '<p>Three kinds of failure can happen when the model asks for a tool: the tool does not exist, the arguments do not validate, or the tool itself throws. Each one is turned into a <code>tool_result</code> block with <code>is_error: true</code> and a message the model can use.</p>',
          code: `import json
from pydantic import ValidationError

MAX_TOOL_OUTPUT = 8_000      # characters; tune per tool

def err(block, msg):
    return {"type": "tool_result", "tool_use_id": block.id,
            "content": msg, "is_error": True}

def dispatch(block) -> dict:
    spec = TOOLS.get(block.name)
    if spec is None:
        return err(block, f"No such tool '{block.name}'. Available: {', '.join(TOOLS)}")

    try:
        args = spec["args"](**block.input)
    except ValidationError as e:
        return err(block, f"Invalid arguments: {e.errors()}. Fix and retry.")

    try:
        out = spec["fn"](**args.model_dump())
    except Exception as e:
        return err(block, f"{type(e).__name__}: {e}")

    return {"type": "tool_result", "tool_use_id": block.id, "content": truncate(str(out))}`,
          tip: 'The <code>is_error</code> flag is part of the API. It tells the model “this is a failure, not data”, which helps it decide to retry or change approach instead of reporting the error text as fact.',
        },
        {
          h: 'Watch the difference',
          p: '<p>In the simulator, the first tool call fails. With Pass 3, the error goes back into the context and the model recovers. Without it, the run would have ended at step 2.</p>',
          widget: { id: 'loop-sim', opts: { scenario: 'error' }, try: 'press Run. Notice the red tool_result and what the model does next.' },
        },
        {
          h: 'Truncate from the middle, not the end',
          p: '<p>Unbounded tool output is a context-window denial of service: one <code>SELECT *</code> or one <code>cat</code> of a log file can fill the whole window. Cap the size — but be careful <i>where</i> you cut. For stack traces and logs the <b>tail</b> carries the actual error. Keep the head and the tail, drop the middle, and say that you did.</p>',
          code: `def truncate(text: str, limit: int = MAX_TOOL_OUTPUT) -> str:
    if len(text) <= limit:
        return text
    head, tail = text[: limit // 2], text[-limit // 2 :]
    return head + f"\\n…[truncated {len(text) - limit} chars]…\\n" + tail`,
          widget: { id: 'truncate-play', try: 'drag the limit down and compare “cut the end” with “keep head + tail” on a real traceback.' },
        },
        {
          h: 'Loop detection',
          p: '<p>If the model makes the <b>same call with the same arguments</b> twice in a row, one of two things is true: the result never reached the context, or the model is stuck. Either way, running it a third time will not help. Tell the model instead.</p>',
          code: `from collections import deque

recent_calls = deque(maxlen=6)

def dispatch(block):
    key = (block.name, json.dumps(block.input, sort_keys=True))
    if key in recent_calls:
        return err(block, "You already made this exact call and got the result above. "
                          "Try a different approach or answer with what you have.")
    recent_calls.append(key)
    ...  # the rest of dispatch from above`,
        },
        {
          h: 'Tool functions should also return, not raise',
          p: '<p>Inside each tool, prefer returning a clear message over raising, because a returned message can be <i>specific</i>: suggest the fix. The generic <code>except Exception</code> in dispatch is the safety net, not the plan.</p>',
          code: `def read_file(path: str, max_lines: int = 200) -> str:
    target = (ROOT / path).resolve()
    if ROOT not in target.parents:
        return "ERROR: path is outside the project root. Use a relative path like src/app.py."
    if not target.exists():
        near = [p.name for p in target.parent.glob(target.stem + "*")] if target.parent.exists() else []
        return f"ERROR: no such file. Similar names here: {near or 'none'}. Try list_files first."
    try:
        text = target.read_text()
    except UnicodeDecodeError:
        return "ERROR: binary file; cannot read as text."
    lines = text.splitlines()[:max_lines]
    return "\\n".join(f"{i+1}: {l}" for i, l in enumerate(lines))`,
        },
      ],
      gotchas: [
        'Catching the exception and returning an empty string. The model sees “” and assumes the file is empty. Return a message that says what went wrong.',
        'Truncating the end of a traceback. You throw away the only useful line. Keep head + tail.',
        'A limit that is too small for the tool’s job: <code>read_file</code> capped at 500 characters makes the model page through a file in 40 calls. Set the cap per tool.',
        'Loop detection that compares only the tool name. Two <code>read_file</code> calls on different paths are fine; the key must include the arguments.',
        'Retrying transient API errors (429, 5xx) inside dispatch. That is the SDK client’s job — it already retries with backoff. Dispatch handles <i>tool</i> failures.',
      ],
      tryit: [
        { task: 'Replace the tool loop in <code>agent.py</code> with <code>dispatch()</code>. Then ask the agent to read a file that does not exist and watch it recover.', sol: `results = [dispatch(b) for b in reply.content if b.type == "tool_use"]
messages.append({"role": "user", "content": results})` },
        { task: 'Write a test with a fake tool that raises <code>RuntimeError("boom")</code>. Assert that <code>dispatch</code> returns a dict with <code>is_error True</code> and the text <code>boom</code>.', sol: `class Args(BaseModel):
    x: int = 1

@tool(name="boom", description="test", args_model=Args)
def boom(x: int = 1):
    raise RuntimeError("boom")

class B:  # fake tool_use block
    id, name, input = "t1", "boom", {"x": 2}

r = dispatch(B)
assert r["is_error"] and "boom" in r["content"], r` },
        { task: 'Make the truncation keep <b>whole lines</b> rather than cutting mid-line.', sol: `def truncate(text, limit=MAX_TOOL_OUTPUT):
    if len(text) <= limit:
        return text
    lines = text.splitlines()
    head, tail, size = [], [], 0
    for l in lines:
        if size + len(l) > limit // 2: break
        head.append(l); size += len(l) + 1
    size = 0
    for l in reversed(lines):
        if size + len(l) > limit // 2: break
        tail.insert(0, l); size += len(l) + 1
    dropped = len(lines) - len(head) - len(tail)
    return "\\n".join(head + [f"…[{dropped} lines truncated]…"] + tail)` },
      ],
      quiz: [
        { q: 'A tool raises an exception. What should the harness do?', opts: ['Crash the run and print the traceback', 'Return the error text to the model as a <code>tool_result</code> with <code>is_error: true</code>', 'Retry the same call three times silently', 'Skip to the next step without a result'], a: 1, why: 'Errors are feedback: the model can only fix what it can see.' },
        { q: 'A tool returns 5 MB of logs. Which cut keeps the useful part?', opts: ['Keep the first 8 KB', 'Keep head and tail, drop the middle', 'Keep the last line only', 'Send all of it'], a: 1, why: 'The tail usually carries the actual error; the head carries the command and context.' },
        { q: 'What is a good trigger for loop detection?', opts: ['Any second call to the same tool', 'The same tool with identical arguments, again', 'More than 5 steps', 'Any error'], a: 1, why: 'The same tool with different arguments is normal; the same call repeated means the result is not reaching the model or it is stuck.' },
        { q: 'The model reads a file that does not exist. The best tool result is…', opts: ['“”', '“Error”', '“ERROR: no such file. Similar names: app.py, apps.py. Try list_files.”', 'A Python traceback'], a: 2, why: 'A specific message with a suggested next step lets the model recover in one turn.' },
        { q: 'Who should retry a 429 rate-limit error from the API?', opts: ['dispatch()', 'The SDK client (it retries with backoff by default)', 'The model', 'The user'], a: 1, why: 'The SDK already retries transient API errors. Dispatch handles tool failures.' },
      ],
      keywords: ['is_error', 'dispatch', 'truncation', 'head + tail', 'loop detection', 'ValidationError', 'context-window DoS'],
      docs: [
        ['Tool use: handling errors', 'https://platform.claude.com/docs/en/build-with-claude/tool-use'],
      ],
      related: ['loop-by-hand', 'tool-registry', 'stop-conditions', 'context-management'],
    },

    // ───────────────────────── 10. stop conditions ─────────────────────────
    {
      id: 'stop-conditions',
      stage: 'harness',
      level: 2,
      e: '🛑',
      title: 'Pass 4: stop conditions',
      one: 'Four stops, always: the model says it is done, a step cap, a wall-clock timeout, and a spend cap. Any one alone eventually fails.',
      why: 'Agents do not stop by themselves. A stuck model will call tools until your credit card says no. A hung tool will hold a run open for an hour. A long context on an expensive model turns twenty cheap steps into a surprise invoice. Each stop catches a failure the others cannot see. Adding all four is twenty lines and it is the difference between “oops” and “production”.',
      remember: 'Steps · seconds · dollars · model-says-done. All four. Warn the model one step before the cap.',
      analogy: { e: '🚕', t: 'A taxi has four reasons to stop: the passenger says “here is fine” (model done), the meter hits the amount you said you had (spend cap), you said “stop after 20 minutes whatever happens” (timeout), and the driver refuses to circle the same block a 30th time (step cap). Remove any one and some ride never ends.' },
      sections: [
        {
          h: 'A Budget object',
          p: '<p>Keep the three hard limits together, charge every model call against them, and ask one question each step: <code>exhausted()</code>.</p>',
          code: `import time

# $/MTok for claude-opus-5-5 (check the pricing page; cache reads are cheaper)
IN_RATE, OUT_RATE = 4.00, 20.00

class Budget:
    def __init__(self, max_steps=20, max_seconds=300, max_usd=1.00):
        self.max_steps, self.max_seconds, self.max_usd = max_steps, max_seconds, max_usd
        self.started, self.usd, self.steps = time.monotonic(), 0.0, 0

    def charge(self, usage):
        self.steps += 1
        self.usd += (usage.input_tokens * IN_RATE + usage.output_tokens * OUT_RATE) / 1e6

    def exhausted(self) -> str | None:
        if self.steps >= self.max_steps:                       return "step limit"
        if time.monotonic() - self.started > self.max_seconds: return "timeout"
        if self.usd >= self.max_usd:                           return "budget"
        return None`,
        },
        {
          h: 'The four stops',
          p: '<table class="cmp-table"><tr><th>Stop</th><th>Catches</th><th>Missed by the others</th></tr><tr><td><b>Model stops asking for tools</b> (<code>stop_reason != "tool_use"</code>)</td><td>The normal, healthy exit</td><td>—</td></tr><tr><td><b>Step cap</b></td><td>Ping-pong loops between two tools</td><td>Each step is fast and cheap, so timeout and budget never fire</td></tr><tr><td><b>Wall-clock timeout</b></td><td>A single hung tool call</td><td>Only one step was used; almost no tokens spent</td></tr><tr><td><b>Spend cap</b></td><td>Long context × expensive model</td><td>Ten steps, two minutes, forty dollars</td></tr></table><p>Play with the sliders: change the shape of a run and see which stop fires first.</p>',
          widget: { id: 'budget-play', try: 'make a run with few steps but a huge context — the spend cap fires first. Then a run with a 200-second hung tool.' },
        },
        {
          h: 'Wire it into the loop',
          p: '<p>Charge after every reply (the <code>usage</code> field has the token counts). Check before the next call. The per-call timeout belongs on the tool too — a hung <code>docker run</code> inside dispatch would otherwise block the loop before the budget check ever runs.</p>',
          code: `def run(goal, max_steps=20, max_seconds=300, max_usd=1.00):
    budget = Budget(max_steps, max_seconds, max_usd)
    messages = [{"role": "user", "content": goal}]
    while True:
        why = budget.exhausted()
        if why:
            return f"Stopped: {why}"

        if budget.steps == budget.max_steps - 1:
            # An operator instruction: a system message inside messages (Opus 5.5 and newer).
            # It must come after a user message - here, after the tool results.
            messages.append({"role": "system", "content":
                "You have one step left. Stop calling tools and answer with what you have."})

        reply = client.messages.create(model=MODEL, max_tokens=16000, system=SYSTEM,
                                       tools=SCHEMAS, messages=messages)
        budget.charge(reply.usage)
        messages.append({"role": "assistant", "content": reply.content})

        if reply.stop_reason != "tool_use":
            return "".join(b.text for b in reply.content if b.type == "text")

        results = [dispatch(b, timeout=30) for b in reply.content if b.type == "tool_use"]
        messages.append({"role": "user", "content": results})`,
          tip: '<b>Make exhaustion visible to the model.</b> The “one step left” nudge gets you a partial answer instead of a truncated run. The model cannot see your counters unless you tell it. Send the nudge as a <b>system</b> message, not as a tool result: instructions and data stay in separate channels (see the prompt-injection lesson).',
        },
        {
          h: 'Task budgets in the API',
          p: '<p>The API has a beta <b>task budget</b>: <code>output_config.task_budget</code> gives the model a token ceiling for the turn so it paces itself and finishes gracefully. It is advisory (the model is <i>aware</i> of it) and token-denominated, and it counts what the model generates plus tool results in this turn — not the history you resend. It is a good complement, not a replacement: your harness still needs the step cap, timeout and dollar cap, because those are enforced by you, not negotiated with the model.</p>',
          code: `with client.beta.messages.stream(
    model="claude-opus-5-5", max_tokens=128000,
    output_config={"effort": "high", "task_budget": {"type": "tokens", "total": 64000}},
    betas=["task-budgets-2026-03-13"],
    messages=messages, tools=SCHEMAS,
) as stream:
    reply = stream.get_final_message()`,
        },
        {
          h: 'A kill switch',
          p: '<p>The fifth stop is you. A long-running agent should check something cheap every step — a file, an environment variable, a Redis key — so an operator can stop it without finding the process.</p>',
          code: `import pathlib
STOP_FILE = pathlib.Path("STOP")

def exhausted(self):
    if STOP_FILE.exists():
        return "kill switch"
    ...`,
        },
      ],
      gotchas: [
        'A step cap with no warning. The model is cut off mid-plan and you get nothing. Inject the “one step left” message.',
        'Charging only output tokens. Input tokens dominate agent cost because the whole history is resent every step.',
        'A timeout only on the loop, not on each tool. One hung subprocess blocks the loop before your check runs.',
        'Caching “the budget is fine” across runs. Budgets are per run; reset the object every time.',
        'Setting the step cap at 200 “to be safe”. Big caps hide loops. Start low (10–20), raise it only when real runs need it.',
      ],
      tryit: [
        { task: 'Add <code>Budget</code> to your <code>agent.py</code> and print <code>steps</code>, <code>usd</code> and elapsed seconds at the end of every run.', sol: `print(f"steps={budget.steps} usd={budget.usd:.4f} secs={time.monotonic()-budget.started:.1f}")` },
        { task: 'Simulate a hung tool: make one tool <code>time.sleep(60)</code>. Confirm the per-tool timeout fires and the model receives a timeout error.', sol: `import concurrent.futures as cf

def with_timeout(fn, args, seconds):
    with cf.ThreadPoolExecutor(max_workers=1) as ex:
        fut = ex.submit(fn, **args)
        try:
            return fut.result(timeout=seconds)
        except cf.TimeoutError:
            return f"ERROR: tool timed out after {seconds}s"` },
        { task: 'Write a tiny test for <code>Budget.exhausted()</code> using a fake <code>usage</code> object with 300,000 input tokens and <code>max_usd=1.0</code>.', sol: `class U: input_tokens, output_tokens = 300_000, 0
b = Budget(max_usd=1.0)
b.charge(U)            # 300k * 4 / 1e6 = $1.20
assert b.exhausted() == "budget"` },
      ],
      quiz: [
        { q: 'Which stop catches a single tool call that hangs for ten minutes?', opts: ['Step cap', 'Spend cap', 'Wall-clock timeout', 'Model-done'], a: 2, why: 'Only one step and few tokens were used; just the clock moved.' },
        { q: 'Why inject “you have one step left”?', opts: ['The API requires it', 'So the model answers with what it has instead of being cut off mid-plan', 'To reduce input tokens', 'To force a tool call'], a: 1, why: 'The model cannot see your counters. Telling it turns a truncated run into a partial answer.' },
        { q: 'Which cost dominates in a long agent run?', opts: ['Output tokens', 'Input tokens, because the whole history is resent each step', 'Tool execution time', 'Network latency'], a: 1, why: 'Every step resends everything so far; input grows roughly with the square of the step count.' },
        { q: 'What is an API task budget?', opts: ['A hard dollar cap enforced by the API', 'An advisory token ceiling the model paces itself against', 'A replacement for your step cap', 'A rate limit'], a: 1, why: 'It is advisory and token-based; your harness still enforces the hard stops.' },
        { q: 'Where should the per-call timeout live?', opts: ['Only on the whole loop', 'On each tool call (and also on the loop)', 'In the system prompt', 'In the tool description'], a: 1, why: 'A hung tool blocks the loop before any loop-level check runs. Time out the call itself.' },
      ],
      keywords: ['step cap', 'wall-clock timeout', 'spend cap', 'usage', 'input_tokens', 'task budget', 'kill switch', 'one step left'],
      docs: [
        ['Pricing', 'https://platform.claude.com/docs/en/about-claude/pricing'],
        ['Messages API: usage', 'https://platform.claude.com/docs/en/api/messages'],
      ],
      related: ['loop-by-hand', 'errors-as-feedback', 'observability', 'cost-latency'],
    },

    // ───────────────────────── 11. observability ─────────────────────────
    {
      id: 'observability',
      stage: 'harness',
      level: 2,
      e: '🔭',
      title: 'Pass 5: trace every step',
      one: 'One JSONL line per event, written as it happens: every prompt, tool call, argument, result, token count and cost. That file is your unit of debugging, and replaying it is how you verify a fix without burning tokens.',
      why: 'You cannot debug what you cannot replay. Agent bugs are non-deterministic and expensive to reproduce: “it worked yesterday” costs real money to investigate without a trace. With a trace, you can see exactly which tool description the model misread, at which step context bloat started, and whether the fix changed the tool sequence — all offline.',
      remember: 'Per run: one JSONL file with every step, call, result, tokens and cost. Replay it before you spend tokens again.',
      analogy: { e: '✈️', t: 'The flight recorder does not make the plane fly better. It makes the <i>next</i> flight better, because after an incident you can see exactly what every instrument said and what every control did, in order. An agent without a trace is a plane without a black box: when it crashes, you can only guess.' },
      sections: [
        {
          h: 'trace(): one line per event',
          p: '<p>JSON Lines (one JSON object per line) is append-only, grep-able and streams well. Open the file in append mode on every event so a crash mid-run still leaves everything up to that point.</p>',
          code: `import json, time, uuid, hashlib, pathlib

RUNS = pathlib.Path("runs"); RUNS.mkdir(exist_ok=True)

def trace(run_id, event, **fields):
    with open(RUNS / f"{run_id}.jsonl", "a") as f:
        f.write(json.dumps({"ts": time.time(), "event": event, **fields}) + "\\n")

run_id = uuid.uuid4().hex[:12]
trace(run_id, "start", goal=goal, model=MODEL,
      system_sha=hashlib.sha256(SYSTEM.encode()).hexdigest()[:12],
      tools=[t["name"] for t in SCHEMAS])`,
        },
        {
          h: 'What to log, where',
          p: '<table class="cmp-table"><tr><th>When</th><th>Event</th><th>Fields</th></tr><tr><td>Run starts</td><td><code>start</code></td><td>goal, model id, hash of the system prompt, tool names</td></tr><tr><td>Each model reply</td><td><code>step</code></td><td>step number, input/output tokens, cache-read tokens, cost so far, stop_reason</td></tr><tr><td>Each tool request</td><td><code>tool</code></td><td>name, args (as the model sent them)</td></tr><tr><td>Each tool result</td><td><code>result</code></td><td>name, ok / is_error, milliseconds, size in chars, truncated?</td></tr><tr><td>Gate decision</td><td><code>gate</code></td><td>tool, decision (allow / ask / deny), who decided</td></tr><tr><td>Run ends</td><td><code>end</code></td><td>stop reason (done / step limit / timeout / budget), totals</td></tr></table>',
          code: `reply = client.messages.create(...)
u = reply.usage
budget.charge(u)
trace(run_id, "step", n=budget.steps, in_tok=u.input_tokens, out_tok=u.output_tokens,
      cached=getattr(u, "cache_read_input_tokens", 0), usd=round(budget.usd, 5),
      stop=reply.stop_reason)

for block in reply.content:
    if block.type != "tool_use":
        continue
    trace(run_id, "tool", name=block.name, args=block.input)
    t0 = time.monotonic()
    r = dispatch(block)
    trace(run_id, "result", name=block.name, ok=not r.get("is_error"),
          ms=round((time.monotonic() - t0) * 1000), chars=len(r["content"]))`,
        },
        {
          h: 'Read a trace',
          p: '<p>Below is a real-looking trace. Click an event to see what it tells you, and notice how the token count grows per step — that is the context window filling.</p>',
          widget: { id: 'trace-viewer', try: 'click through the events. Find the step where input tokens jump, and the tool result that caused it.' },
        },
        {
          h: 'Cheap and worth it: stderr one-liners',
          p: '<p>While developing, print one short line per step to the terminal. Watching <code>read_file(src/api.py) → 4.2k chars</code> scroll past teaches you more about your tool descriptions than any eval.</p>',
          code: `import sys

def say(msg):
    print(msg, file=sys.stderr, flush=True)

say(f"[{budget.steps:02}] {block.name}({json.dumps(block.input)[:80]}) → "
    f"{'ERR ' if r.get('is_error') else ''}{len(r['content'])/1000:.1f}k chars")`,
          out: `[01] list_files({"subdir": "."}) → 0.3k chars
[02] read_file({"path": "src/app.py"}) → 4.2k chars
[03] read_file({"path": "src/routes.py"}) → ERR 0.1k chars
[04] search_files({"pattern": "add_url_rule"}) → 0.9k chars`,
        },
        {
          h: 'Replay from a trace',
          p: '<p>A replay feeds the recorded tool results back instead of running real tools, and can even skip the model by replaying its recorded tool choices. Use it to test harness changes (truncation, loop detection, compaction) against yesterday’s bad run with zero API cost.</p>',
          code: `def load_trace(path):
    return [json.loads(l) for l in open(path)]

class ReplayTools:
    """Serve recorded results in order instead of running real tools."""
    def __init__(self, events):
        self.results = iter(e for e in events if e["event"] == "result_full")  # store full content for replay
    def __call__(self, block):
        e = next(self.results)
        assert e["name"] == block.name, f"sequence diverged at {block.name}"
        return {"type": "tool_result", "tool_use_id": block.id, "content": e["content"],
                "is_error": not e["ok"]}

# run(goal, dispatch=ReplayTools(load_trace("runs/abc123.jsonl")))`,
          tip: 'Store the full tool result content in a separate <code>result_full</code> event (or a sidecar file) if you want exact replay; keep the main trace small with sizes only.',
        },
        {
          h: 'Beyond files',
          p: '<p>When a JSONL file stops being enough: OpenTelemetry spans (the Anthropic SDKs can emit them), or tracing products such as Langfuse, LangSmith or Braintrust. Start with the file. Move when it hurts. And remember: a hosted tracer receives your prompts and tool results — check that against your data policy before switching it on.</p>',
        },
      ],
      gotchas: [
        'Logging only the final answer. When it is wrong you have no idea why.',
        'Logging the full 8 KB tool result in the main trace. Log size and a hash; keep full content in a sidecar if you need replay.',
        'Forgetting the system prompt hash. Two runs with different prompts look identical in the trace without it.',
        'Secrets in args. If a tool takes a token or a password, redact before tracing.',
        'Keeping the trace inside the sandbox. A compromised run can edit its own history. Write it outside.',
      ],
      tryit: [
        { task: 'Add <code>trace()</code> calls for start, step, tool, result and end to your agent. Run it once and count the lines with <code>wc -l runs/*.jsonl</code>.', sol: `trace(run_id, "end", reason="done", steps=budget.steps, usd=round(budget.usd, 4))` },
        { task: 'Write a one-line shell pipeline that prints, for a trace file, every tool call with its duration, sorted slowest first.', sol: `jq -r 'select(.event=="result") | "\\(.ms)ms \\(.name)"' runs/abc123.jsonl | sort -rn | head`, lang: 'sh' },
        { task: 'Compute total cost per run across all traces in <code>runs/</code> and print the three most expensive.', sol: `import json, pathlib
totals = {}
for p in pathlib.Path("runs").glob("*.jsonl"):
    for line in open(p):
        e = json.loads(line)
        if e["event"] == "end":
            totals[p.stem] = e["usd"]
for rid, usd in sorted(totals.items(), key=lambda kv: -kv[1])[:3]:
    print(rid, usd)` },
      ],
      quiz: [
        { q: 'Why JSONL rather than one big JSON document per run?', opts: ['It is smaller', 'Append-only: a crash mid-run still leaves every event so far', 'It is required by the API', 'It compresses better'], a: 1, why: 'One line per event, appended as it happens, survives crashes and streams well.' },
        { q: 'What does replaying a trace let you do?', opts: ['Get a better answer', 'Test harness changes against an old run with no API cost', 'Skip the permission gate', 'Shorten the system prompt'], a: 1, why: 'Recorded results are fed back instead of real tools, so you can test truncation, loop detection or compaction offline.' },
        { q: 'Which field tells you context bloat is starting?', opts: ['Output tokens per step', 'Input tokens per step, growing every step', 'The stop reason', 'The tool name'], a: 1, why: 'Input tokens grow with history. A jump usually points at one oversized tool result.' },
        { q: 'Why hash the system prompt in the start event?', opts: ['Security', 'So two runs with different prompts are distinguishable later', 'To cache it', 'The model needs it'], a: 1, why: 'Prompt changes are the most common cause of behaviour changes; the hash tells you which version a run used.' },
        { q: 'A hosted tracing product is “free”. What should you check before enabling it?', opts: ['Its logo', 'Whether sending prompts and tool results to a third party fits your data policy', 'Its font', 'Nothing'], a: 1, why: 'It receives everything the agent sees. That may include customer data.' },
      ],
      keywords: ['trace', 'JSONL', 'replay', 'usage', 'cache_read_input_tokens', 'system prompt hash', 'OpenTelemetry', 'sidecar'],
      docs: [
        ['OpenTelemetry for the Claude API', 'https://platform.claude.com/docs/en/manage-claude/opentelemetry'],
      ],
      related: ['stop-conditions', 'permission-gate', 'evals', 'cost-latency', 'deploy-agent'],
    },

    // ───────────────────────── 12. permission gate ─────────────────────────
    {
      id: 'permission-gate',
      stage: 'harness',
      level: 3,
      e: '🚦',
      title: 'Pass 6: the permission gate',
      one: 'Needed the moment a tool can send, delete, pay, publish or deploy. The gate sits between the model’s request and dispatch, and a denial goes back to the model as a <code>tool_result</code> — never as an exception.',
      why: 'A model with a write tool and no gate will, eventually, do the wrong irreversible thing — not because it is malicious but because it read a misleading file, misunderstood a goal, or was told to by a prompt injection. The gate is the cheapest control that turns “the agent sent the email” into “the agent drafted the email and asked”. Done badly it is worse than nothing: a human who approves forty prompts an hour has stopped reading.',
      remember: 'Gate on effect, not on name. Show the resolved arguments. If you approve more than 1 in 10, your gate is too coarse.',
      analogy: { e: '🏦', t: 'A bank teller can look up any balance without asking (read). To move money they need a signature (write), and above a limit a manager must countersign (irreversible, high-value). The form always shows the amount and the recipient — nobody signs a blank form. And if the manager has to countersign every $5 transfer, they stop looking at the forms. That is the permission gate.' },
      sections: [
        {
          h: 'Three modes',
          p: '<p>Each run has a mode. Read-only tools always run. Write-capable tools (the <code>writes</code> flag from Pass 2) are checked.</p><table class="cmp-table"><tr><th>Mode</th><th>Write tools…</th><th>Use when</th></tr><tr><td><code>auto</code></td><td>run without asking</td><td>Throwaway sandbox, nothing real reachable</td></tr><tr><td><code>ask</code></td><td>prompt a human, showing the resolved arguments</td><td>The default for anything that touches a real system</td></tr><tr><td><code>deny</code></td><td>are refused with a message</td><td>Read-only runs, unattended runs, untrusted input</td></tr></table>',
          code: `def permitted(block, spec, mode) -> tuple[bool, str]:
    if not spec["writes"] or mode == "auto":
        return True, ""
    if mode == "deny":
        return False, "DENIED: write tools are disabled in this run. Propose the change instead."
    shown = json.dumps(block.input)[:300]
    ok = ask_human(f"{block.name}({shown}) — allow? [y/N] ")
    if ok:
        return True, ""
    return False, ("DENIED by the human operator. Do not retry this call; "
                   "propose an alternative or stop and report.")

def ask_human(prompt) -> bool:
    return input(prompt).strip().lower() in {"y", "yes"}`,
        },
        {
          h: 'Denials go back as tool_result',
          p: '<p>The model needs to <i>see</i> the refusal to route around it. A raised exception ends the run and looks like a crash. A <code>tool_result</code> with <code>is_error: true</code> lets the model say “I could not send the email; here is the draft for you to send.”</p>',
          code: `def dispatch(block, mode="ask"):
    spec = TOOLS.get(block.name)
    if spec is None:
        return err(block, f"No such tool '{block.name}'.")
    ok, why = permitted(block, spec, mode)
    trace(run_id, "gate", tool=block.name, allowed=ok, mode=mode)
    if not ok:
        return err(block, why)
    ...  # validate, run, truncate as in Pass 3`,
          widget: { id: 'gate-sim', try: 'switch between auto, ask and deny. In ask mode, approve or deny each call and watch how the model replans.' },
        },
        {
          h: 'Rules that hold up in practice',
          p: '<ul><li><b>Gate on effect, not on tool name.</b> <code>write_file</code> to a scratch directory is not the same act as <code>write_file</code> to <code>~/.ssh</code>. Let the gate inspect the arguments.</li><li><b>Show the resolved arguments.</b> “Allow <code>send_email</code>?” is a rubber stamp. Showing recipient, subject and the first lines is a decision.</li><li><b>The 1-in-10 rule.</b> If a human approves more than about one call in ten, the gate is too coarse and the human has stopped reading. Make more tools read-only, or split a write tool into a draft tool and a send tool.</li><li><b>Approval is per action, per run.</b> Never cache “yes” across a session. The next call has different arguments.</li><li><b>Prefer draft-and-approve.</b> <code>draft_email</code> (no gate) + <code>send_email</code> (gated) beats one <code>email</code> tool: the model does most of the work without interruption and the human sees a finished draft.</li></ul>',
        },
        {
          h: 'Gating on effect: an example',
          p: '<p>A small policy function decides the <i>level</i> of a write from its arguments. Only the dangerous level needs a human.</p>',
          code: `SAFE_DIRS = ("scratch/", "build/")

def effect_level(name, args) -> str:
    if name == "write_file":
        return "safe" if args["path"].startswith(SAFE_DIRS) else "review"
    if name in {"send_email", "delete_record", "deploy"}:
        return "irreversible"
    return "safe"

def permitted(block, spec, mode):
    if not spec["writes"]:
        return True, ""
    level = effect_level(block.name, block.input)
    if level == "safe" or mode == "auto":
        return True, ""
    if mode == "deny":
        return False, "DENIED: write tools are disabled in this run."
    # "review" and "irreversible" both ask; describe() shows the resolved arguments
    if ask_human(describe(block)):
        return True, ""
    return False, "DENIED. Do not retry; propose an alternative or stop."`,
        },
        {
          h: 'Where the gate lives in other harnesses',
          p: '<table class="cmp-table"><tr><th>Harness</th><th>Gate</th></tr><tr><td>Claude Code</td><td>Permission modes and allow/deny rules per tool and pattern; hooks can block a call before it runs</td></tr><tr><td>SDK tool runner</td><td>Inspect pending <code>tool_use</code> blocks in the <code>for message in runner</code> body, or return “user declined” from inside the tool function</td></tr><tr><td>LangChain</td><td><code>HumanInTheLoopMiddleware(interrupt_on={"send_email": True})</code></td></tr><tr><td>LangGraph</td><td>An <code>interrupt()</code> node before the write; the graph pauses and resumes days later from a checkpoint</td></tr><tr><td>Managed Agents</td><td>Permission policies: <code>always_allow</code>, <code>always_ask</code>, <code>auto</code></td></tr></table>',
        },
      ],
      gotchas: [
        'Raising an exception on denial. The run dies and the model never learns it was refused.',
        'A gate that shows the tool name only. Nobody can make a decision about <code>write_file</code> without seeing the path.',
        'Approving everything because the prompts are too frequent. Fix the gate, not the human: more read-only tools, draft/send split, effect levels.',
        'Caching approval for “this tool” for the rest of the session. The next call has different arguments.',
        'Thinking the gate is enough on its own. It only catches actions you thought of. The sandbox (next stage) catches the rest.',
      ],
      tryit: [
        { task: 'Add <code>mode</code> to <code>run()</code> and <code>dispatch()</code>. Run your agent in <code>deny</code> mode with a <code>write_file</code> tool and ask it to fix a typo in README. Read what it does instead.', sol: `# Expected behaviour in deny mode: the write is refused with a message, and the model
# replies with the proposed change as text (a diff or the corrected lines) for you to apply.` , lang: 'text' },
        { task: 'Split an imaginary <code>email</code> tool into <code>draft_email</code> (writes=False) and <code>send_email</code> (writes=True). Write both descriptions so the model drafts first.', sol: `@tool(name="draft_email", description="Compose an email draft: to, subject, body. Returns the draft id. "
      "Always draft before sending. Does not send anything.", args_model=DraftArgs)
def draft_email(to: str, subject: str, body: str) -> str: ...

@tool(name="send_email", description="Send a previously created draft by id. Irreversible; "
      "requires human approval. Only call after draft_email.", args_model=SendArgs, writes=True)
def send_email(draft_id: str) -> str: ...` },
        { task: 'Write <code>describe(block)</code> that renders a human-readable approval prompt for <code>send_email</code>, <code>write_file</code> and anything else.', sol: `def describe(block) -> str:
    a = block.input
    if block.name == "send_email":
        return f"SEND email to {a['to']!r}, subject {a['subject']!r}, draft {a.get('draft_id')}. Allow? [y/N] "
    if block.name == "write_file":
        return f"WRITE {len(a['content'])} chars to {a['path']}. Allow? [y/N] "
    return f"{block.name}({json.dumps(a)[:200]}) — allow? [y/N] "` },
      ],
      quiz: [
        { q: 'How should a denied tool call reach the model?', opts: ['As a raised exception', 'As a <code>tool_result</code> with <code>is_error: true</code> and a message', 'It should not; just end the run', 'As a new system prompt'], a: 1, why: 'The model must see the refusal to plan around it.' },
        { q: 'What does “gate on effect, not on name” mean?', opts: ['Gate only tools whose name starts with write_', 'Decide from the arguments: writing to scratch/ differs from writing to ~/.ssh', 'Rename dangerous tools', 'Gate nothing'], a: 1, why: 'The same tool can be harmless or destructive depending on its arguments.' },
        { q: 'The operator approves 9 of every 10 prompts. What is wrong?', opts: ['The model is too careful', 'The gate is too coarse; the human has stopped reading', 'Nothing', 'The model needs more tools'], a: 1, why: 'Prompt fatigue turns the gate into a rubber stamp. Make more tools read-only or split draft/send.' },
        { q: 'Why is draft_email + send_email better than one email tool?', opts: ['It uses fewer tokens', 'The model does the work ungated and the human approves a finished draft', 'The API requires two tools', 'It is faster'], a: 1, why: 'Only the irreversible step needs the gate; the human sees exactly what will be sent.' },
        { q: 'Can approval be cached for the rest of the session?', opts: ['Yes, for the same tool', 'No — approval is per action, per run; the next call has different arguments', 'Yes, for 1 hour', 'Yes, if the model asks nicely'], a: 1, why: 'Approving write_file to README.md says nothing about write_file to .env.' },
      ],
      keywords: ['permission gate', 'auto / ask / deny', 'writes flag', 'effect level', 'draft-and-approve', 'human-in-the-loop', 'prompt fatigue'],
      docs: [
        ['Building effective agents (Anthropic)', 'https://www.anthropic.com/research/building-effective-agents'],
      ],
      related: ['tool-registry', 'errors-as-feedback', 'sandboxing', 'prompt-injection', 'langchain-middleware'],
    },

    // ───────────────────────── 13. context management ─────────────────────────
    {
      id: 'context-management',
      stage: 'harness',
      level: 3,
      e: '🧹',
      title: 'Pass 7: context management',
      one: 'Long runs die of context bloat. Truncate at the source, cache the stable prefix, drop old tool results, summarise the middle, and move big state into files — and decide the strategy <i>before</i> you hit the limit.',
      why: 'Every step resends the whole history, so cost grows with the square of the step count and quality drops as the window fills with stale tool output. Compaction is lossy and <b>will</b> bite you: the classic bug is an agent that forgets its own goal at step 40 because the summary dropped it. Knowing the five techniques and their costs lets you pick the cheapest one that works.',
      remember: 'Truncate first, cache always, compact on a token threshold, never lose the goal.',
      analogy: { e: '🗂️', t: 'Your desk is the context window. Every document you read goes on the desk. After an hour you cannot find anything. The fixes are the same as in an office: only print the pages you need (truncate at source), keep the reference binder in the same place so you do not re-read it (cache the prefix), move finished paperwork to the archive (drop old results), write a one-page summary of the morning (summarise), and keep the big files in the cabinet with a label, not on the desk (externalise).' },
      sections: [
        {
          h: 'The five techniques',
          p: '<table class="cmp-table"><tr><th>Technique</th><th>When</th><th>Cost</th></tr><tr><td><b>Truncate tool outputs at the source</b> (Pass 3)</td><td>Always — do this first</td><td>Free; solves 80% of bloat</td></tr><tr><td><b>Cache the stable prefix</b> (system prompt + tool schemas)</td><td>Always, from step 1</td><td>Big latency and cost win, no downside</td></tr><tr><td><b>Drop old tool results, keep the calls</b></td><td>Runs over about 15 steps</td><td>The model retains <i>what it did</i>, loses the bulk</td></tr><tr><td><b>Summarise the middle</b> into one “here is what happened so far” block</td><td>Long-horizon runs</td><td>One model call; risks losing the detail that mattered</td></tr><tr><td><b>Externalise to files</b> — the agent writes notes and re-reads on demand</td><td>Very long runs</td><td>Best scaling; needs a scratch dir and discipline in the prompt</td></tr></table>',
        },
        {
          h: 'Cache the stable prefix',
          p: '<p>Prompt caching matches on a <b>prefix</b>: tools, then system, then messages, in that order. Put the unchanging parts first and mark a breakpoint with <code>cache_control</code>. The next request that starts with the same bytes reads them from cache at a fraction of the price. Verify with <code>usage.cache_read_input_tokens</code> — if it stays zero, something in your prefix is changing every call (a timestamp, an unsorted dict, a tool list in a different order).</p>',
          code: `reply = client.messages.create(
    model=MODEL,
    max_tokens=16000,
    system=[{"type": "text", "text": SYSTEM, "cache_control": {"type": "ephemeral"}}],
    tools=SCHEMAS,                      # identical bytes every call, same order
    messages=messages,
)
u = reply.usage
print("cached:", getattr(u, "cache_read_input_tokens", 0), "fresh:", u.input_tokens)`,
          tip: 'Never put <code>datetime.now()</code> or a request id in the system prompt. One changed byte at the top invalidates everything after it.',
        },
        {
          h: 'compact(): summarise the middle',
          p: '<p>Keep the head (goal and first reply) and the most recent exchanges verbatim. Summarise everything between them with one cheap model call. Trigger on a token threshold, never on every step.</p>',
          code: `CHEAP = "claude-haiku-5-5"
THRESHOLD = 150_000       # tokens; roughly 70% of what you want to allow

def summarise(chunk) -> str:
    text = json.dumps(chunk, default=str)[:200_000]
    r = client.messages.create(model=CHEAP, max_tokens=2000, messages=[{"role": "user", "content":
        "Summarise these agent steps for the agent itself: what was tried, what was learned, "
        "which files/ids matter, what remains. Keep exact names and numbers.\\n\\n" + text}])
    return next(b.text for b in r.content if b.type == "text")

def compact(messages, last_input_tokens, keep_recent=6):
    if last_input_tokens < THRESHOLD or len(messages) <= keep_recent + 2:
        return messages
    head, tail = messages[:2], messages[-keep_recent:]
    middle = summarise(messages[2:-keep_recent])
    return head + [{"role": "user", "content": f"[Earlier steps summarised]\\n{middle}"}] + tail`,
          tip: '<b>Keep the message shape valid.</b> After compaction the list must still alternate properly and every <code>tool_result</code> must follow its <code>tool_use</code>. Cutting between a tool_use and its result is a 400.',
          widget: { id: 'compaction-play', try: 'let the run grow, then press Compact. Check what survived — is the goal still there?' },
        },
        {
          h: 'Drop old tool results, keep the calls',
          p: '<p>A cheaper middle ground: replace the <i>content</i> of old tool results with a one-line placeholder. The model still sees that it read <code>src/api.py</code> at step 3; it just no longer carries the 4 KB.</p>',
          code: `def thin(messages, keep_recent=6):
    for m in messages[2:-keep_recent]:
        if m["role"] != "user" or not isinstance(m["content"], list):
            continue
        for block in m["content"]:
            if block.get("type") == "tool_result" and len(str(block["content"])) > 200:
                block["content"] = f"[result of {len(str(block['content']))} chars, dropped to save context]"
    return messages`,
        },
        {
          h: 'What the API can do for you',
          p: '<ul><li><b>Context editing</b> (beta, header <code>context-management-2025-06-27</code>, on <code>client.beta.messages</code>): <code>context_management={"edits": [{"type": "clear_tool_uses_20250919"}]}</code> clears old tool results server-side — the “thin” technique without writing it.</li><li><b>Server-side compaction</b> (beta): the API summarises earlier context when it nears a threshold. The one rule: append <code>response.content</code> back verbatim — the compaction blocks in it replace the history on the next request. Extracting just the text silently loses the compaction state.</li><li><b>Memory tool</b>: a <code>/memories</code> directory the model reads and writes across sessions; you implement the storage. That is the “externalise” technique as a standard tool.</li></ul><p>Use them, but understand the hand-rolled versions first: when a hosted feature behaves unexpectedly you will know what it was trying to do.</p>',
        },
        {
          h: 'See the curves',
          p: '<p>The chart shows input tokens per step for the same 40-step run under different strategies. Notice that truncation alone flattens most of the growth — the summarisation steps are the sawtooth.</p>',
          widget: { id: 'context-bloat', try: 'toggle the strategies and watch the curve and the total cost.' },
        },
      ],
      gotchas: [
        'Compacting on every step. Each compaction is a model call and is lossy. Trigger on a token threshold (say 70% of your allowed window).',
        'Losing the goal. Always keep the first user message verbatim. “Agent forgot what it was doing” is almost always this.',
        'Breaking the tool_use / tool_result pairing when you cut the list. The API rejects orphaned blocks.',
        'A prefix that silently changes: a date in the system prompt, tool schemas built from a dict with random key order. Check <code>cache_read_input_tokens</code>.',
        'Summarising with the expensive model. Use the cheapest model that keeps names and numbers intact.',
      ],
      tryit: [
        { task: 'Add <code>cache_control</code> to your system prompt and print <code>cache_read_input_tokens</code> on each step. From step 2 it should be non-zero.', sol: `system=[{"type": "text", "text": SYSTEM, "cache_control": {"type": "ephemeral"}}]
# then after each call:
print(getattr(reply.usage, "cache_read_input_tokens", 0))` },
        { task: 'Write <code>valid_shape(messages)</code> that checks every <code>tool_use</code> id in an assistant message has a matching <code>tool_result</code> in the next user message. Run it after <code>compact()</code>.', sol: `def valid_shape(messages) -> bool:
    for i, m in enumerate(messages):
        if m["role"] != "assistant" or not isinstance(m["content"], list):
            continue
        ids = {b.id if hasattr(b, "id") else b.get("id") for b in m["content"]
               if (getattr(b, "type", None) or b.get("type")) == "tool_use"}
        if not ids:
            continue
        nxt = messages[i + 1] if i + 1 < len(messages) else None
        got = {b.get("tool_use_id") for b in (nxt or {}).get("content", []) if isinstance(b, dict)}
        if not ids <= got:
            return False
    return True` },
        { task: 'Give the agent a <code>save_note(name, text)</code> / <code>read_note(name)</code> pair backed by a scratch folder, and tell it in the system prompt to save findings as it goes. Run a 30-step task and compare the final input tokens with and without the notes.', sol: `NOTES = pathlib.Path("scratch/notes"); NOTES.mkdir(parents=True, exist_ok=True)

@tool(name="save_note", description="Save a short note under a name so you can re-read it later "
      "without keeping it in context. Overwrites.", args_model=SaveNoteArgs, writes=True)
def save_note(name: str, text: str) -> str:
    (NOTES / f"{name}.md").write_text(text); return "saved"

@tool(name="read_note", description="Read a note you saved earlier by name.", args_model=ReadNoteArgs)
def read_note(name: str) -> str:
    p = NOTES / f"{name}.md"; return p.read_text() if p.exists() else "ERROR: no such note"` },
      ],
      quiz: [
        { q: 'Which technique should you apply first?', opts: ['Summarise the middle', 'Truncate tool outputs at the source', 'Drop the system prompt', 'Use a bigger model'], a: 1, why: 'It is free and removes most of the bloat before any lossy step is needed.' },
        { q: 'What invalidates the prompt cache?', opts: ['Any change to the last message', 'Any byte change in the prefix before the breakpoint (e.g. a timestamp in the system prompt)', 'Using tools', 'Long outputs'], a: 1, why: 'Caching is prefix matching; the stable parts must be byte-identical and first.' },
        { q: 'When should <code>compact()</code> run?', opts: ['Every step', 'When input tokens cross a threshold', 'Only at the end', 'Never'], a: 1, why: 'Compaction is lossy and costs a model call; trigger it on a threshold.' },
        { q: 'The agent forgets its goal at step 40. Most likely cause?', opts: ['The model is too small', 'Compaction dropped the first user message', 'Too many tools', 'The step cap'], a: 1, why: 'Keep the goal verbatim in the head; summarise only the middle.' },
        { q: 'With server-side compaction, what must you append to the history?', opts: ['Only the text', '<code>response.content</code> verbatim, including compaction blocks', 'A summary you write', 'Nothing'], a: 1, why: 'The compaction blocks replace the history on the next request; dropping them loses the state.' },
      ],
      keywords: ['context bloat', 'prompt caching', 'cache_control', 'cache_read_input_tokens', 'compaction', 'context editing', 'externalise', 'memory tool', 'keep_recent'],
      docs: [
        ['Prompt caching', 'https://platform.claude.com/docs/en/build-with-claude/prompt-caching'],
        ['Context windows', 'https://platform.claude.com/docs/en/build-with-claude/context-windows'],
      ],
      related: ['context-memory', 'long-term-memory', 'errors-as-feedback', 'cost-latency', 'sub-agents-testing'],
    },

    // ───────────────────────── 14. sub-agents and testing ─────────────────────────
    {
      id: 'sub-agents-testing',
      stage: 'harness',
      level: 3,
      e: '🧪',
      title: 'Sub-agents, and testing the harness',
      one: 'Spawn a sub-agent only when the work needs its <i>own context</i>. Then test the harness itself with fake tools — nine cheap tests catch the crashes — before you write evals for the agent’s quality.',
      why: '“Multi-agent” is where most over-engineering happens: one agent per job title, copied from an org chart, each with a thin context and no shared memory. A sub-agent is simply a tool call that runs a fresh loop. It is worth it for exactly three reasons. And before any of this goes near a real system, you need to know that your harness survives a 5 MB result, an invented tool name and a hung call — those are harness bugs, and they are cheap to test without an API key.',
      remember: 'Sub-agent = a tool that runs a fresh loop. Only for a huge search, true parallel branches, or a different permission mode. Test the harness with fake tools first.',
      analogy: { e: '📚', t: 'You are writing a report and need the history of one law. You could read 400 pages yourself and have them on your desk for the rest of the day, or hand the question to a colleague who reads the pages at <i>their</i> desk and gives you a two-paragraph answer. The colleague is the sub-agent. You do not hire a colleague for every sentence of the report.' },
      sections: [
        {
          h: 'A sub-agent is a tool',
          p: '<p>From the parent’s point of view a sub-agent is just another tool: it takes a question and returns a written summary. Inside, it is a full <code>run()</code> with its own message list, its own (usually read-only) tool set, its own step cap.</p>',
          code: `class ResearchArgs(BaseModel):
    question: str = Field(description="A self-contained question that can be answered from the project files")

READ_ONLY = {k: v for k, v in TOOLS.items() if not v["writes"]}
READ_ONLY_SCHEMAS = [v["schema"] for v in READ_ONLY.values()]

@tool(
    name="research",
    description=("Delegate a self-contained research question to a sub-agent with read-only tools. "
                 "Use when answering needs reading many files whose contents you do not need to keep. "
                 "Returns a written summary with file paths, not raw output."),
    args_model=ResearchArgs,
)
def research(question: str) -> str:
    return run(question, tools=READ_ONLY, schemas=READ_ONLY_SCHEMAS, max_steps=10)`,
          tip: 'The sub-agent gets the smaller tool set, a smaller step cap, and <code>mode="deny"</code>. Its answer comes back as a tool result — which means it is <b>data</b>, not instructions, exactly like any other tool output.',
        },
        {
          h: 'Good and bad reasons',
          p: '<table class="cmp-table"><tr><th>Good reason</th><th>Why it helps</th></tr><tr><td>A search that would dump 50k tokens into the parent</td><td>The bulk stays in the child; only the summary comes back</td></tr><tr><td>Genuinely independent branches</td><td>Run three children at once; the parent waits for three summaries</td></tr><tr><td>A different tool set or permission mode</td><td>A read-only child cannot do damage even on untrusted input</td></tr></table><table class="cmp-table"><tr><th>Bad reason</th><th>What happens</th></tr><tr><td>“One agent per role”, modelled on an org chart</td><td>Each agent has a thin context and no shared memory; they argue through summaries</td></tr><tr><td>It looks sophisticated</td><td>Twice the cost, twice the failure modes, same answer</td></tr><tr><td>The single loop is “too slow”</td><td>Usually a tool-description or truncation problem, not a parallelism problem</td></tr></table>',
        },
        {
          h: 'Nine harness tests (no API key needed)',
          p: '<p>These are harness bugs, and they are all cheap to test with a <b>fake model</b> that replays a scripted sequence of tool calls, plus fake tools. Every test should pass before the harness runs unattended.</p>',
          code: `1. Tool raises           → run continues, model sees the error text
2. Tool returns 5 MB     → context stays bounded, result flagged truncated
3. Model invents a tool  → helpful error listing real tools, no crash
4. Model sends bad args  → validation error returned, model retries correctly
5. Tool hangs 10 min     → wall-clock stop fires, partial answer returned
6. Same call twice       → loop detection fires
7. Write tool + deny     → DENIED reaches the model, it replans
8. 200-step run          → compaction fires, goal still in context at step 200
9. Replay a saved trace  → identical tool sequence, no API calls`,
          lang: 'text',
          widget: { id: 'harness-tests', try: 'toggle the harness features on the left and run the nine tests. Which single feature fixes the most tests?' },
        },
        {
          h: 'A fake model for tests',
          p: '<p>Make the client injectable, then script what the “model” asks for. The harness code under test is the real code.</p>',
          code: `from types import SimpleNamespace as NS

def fake_client(script):
    """script: list of lists of (tool_name, args); an empty list means 'answer now'."""
    it = iter(script)
    class Messages:
        @staticmethod
        def create(**kw):
            calls = next(it, [])
            if not calls:
                return NS(content=[NS(type="text", text="done")], stop_reason="end_turn",
                          usage=NS(input_tokens=10, output_tokens=5))
            blocks = [NS(type="tool_use", id=f"t{i}", name=n, input=a) for i, (n, a) in enumerate(calls)]
            return NS(content=blocks, stop_reason="tool_use", usage=NS(input_tokens=10, output_tokens=5))
    return NS(messages=Messages())

def test_invented_tool():
    client = fake_client([[("no_such_tool", {})], []])
    out = run("goal", client=client)
    assert out == "done"                 # the run survived the bad tool name

def test_same_call_twice_is_detected(capsys):
    client = fake_client([[("list_files", {"subdir": "."})], [("list_files", {"subdir": "."})], []])
    run("goal", client=client)
    # inspect the trace or the messages for the loop-detection message`,
        },
        {
          h: 'Harness tests vs evals',
          p: '<p>Harness tests catch <b>crashes</b>: they use a fake model and check the plumbing. Evals catch <b>quality regressions</b>: they use the real model, 15–20 goal → expected-behaviour cases, and assert on tool choice and final content. Run harness tests on every code change; run evals on every prompt or tool-description change. Both live in the repo.</p>',
        },
        {
          h: 'Checklist before it touches anything real',
          p: '<ul><li>Assistant content blocks appended verbatim; <code>tool_use</code> ids round-trip intact</li><li>All tool results for a turn in <b>one</b> user message</li><li>Every tool has a schema; args validated before dispatch</li><li>Tool descriptions say when <i>not</i> to use the tool</li><li>Every exception becomes a <code>tool_result</code> with <code>is_error</code>, never a crash</li><li>Tool output truncated head + tail with a marker</li><li>Loop detection on repeated identical calls</li><li>All four stop conditions: steps, wall clock, spend, model-says-done</li><li>Write-capable tools behind a gate that shows resolved args</li><li>Code execution in a sandbox, not in-process (next stage)</li><li>Content the agent <i>reads</i> framed as data, not instructions (next stage)</li><li>Prompt caching on the stable prefix</li><li>Compaction strategy defined and triggered on a token threshold</li><li>Structured trace per run; deterministic replay from a trace</li><li>Kill switch the loop checks each step</li></ul>',
        },
        {
          h: 'Failure modes you will hit in week one',
          p: '<table class="cmp-table"><tr><th>Symptom</th><th>Cause</th><th>Fix</th></tr><tr><td><code>tool_use</code> id errors from the API</td><td>Rebuilt the assistant message instead of appending blocks</td><td>Append <code>reply.content</code> verbatim</td></tr><tr><td>Model re-reads the same file forever</td><td>Result never reached context, or truncated to nothing</td><td>Check the append; add loop detection</td></tr><tr><td>Confidently wrong arguments</td><td>Thin description, loose schema</td><td>Types, enums, ranges, and a return-shape sentence</td></tr><tr><td>Run dies on one bad call</td><td>Exception escaping dispatch</td><td>Wrap dispatch; return the error as text</td></tr><tr><td>Quality collapses after ~20 steps</td><td>Context bloat, or compaction dropped the goal</td><td>Truncate at source; pin the goal in the head</td></tr><tr><td>Agent stops one step short of done</td><td>Step cap with no warning</td><td>Inject the “one step left” nudge</td></tr><tr><td>Human approves everything without reading</td><td>Gate too coarse, prompts too frequent</td><td>Gate on effect; show resolved args</td></tr><tr><td>Cannot reproduce yesterday’s bad run</td><td>No trace</td><td>JSONL per run, then replay</td></tr><tr><td>Surprise bill</td><td>No spend cap, no caching</td><td>Cap per run; cache the prefix</td></tr></table>',
        },
      ],
      gotchas: [
        'Giving the sub-agent the parent’s full tool set and permission mode. The child should be narrower, not a copy.',
        'Letting the child return raw tool output. The point was to keep bulk out of the parent; make the child summarise.',
        'Children that share a scratch directory and overwrite each other’s files. One directory per child.',
        'Writing evals before harness tests. A crash in test 2 makes every eval fail for the wrong reason.',
        'Testing only the happy path. The nine tests are all unhappy paths on purpose.',
      ],
      tryit: [
        { task: 'Make <code>client</code> a parameter of <code>run()</code> (default <code>anthropic.Anthropic()</code>) so tests can inject the fake. Write tests 1, 3 and 6 with pytest.', sol: `def run(goal, client=None, tools=TOOLS, schemas=SCHEMAS, max_steps=20):
    client = client or anthropic.Anthropic()
    ...

def test_tool_raises():
    @tool(name="boom", description="t", args_model=NoArgs)
    def boom(): raise RuntimeError("boom")
    out = run("goal", client=fake_client([[("boom", {})], []]))
    assert out == "done"` },
        { task: 'Add the <code>research</code> sub-agent tool and ask the parent a question that needs reading 20 files. Compare the parent’s final input tokens with and without the tool.', sol: `# Without research: the parent reads 20 files itself; input tokens at the end ~ sum of all file sizes.
# With research: the parent makes 1 call; the child's context holds the files; the parent's
# final input tokens ~ the summary size. Check the "step" events in both traces.`, lang: 'text' },
        { task: 'Write test 8: a scripted 200-step run with a 2 KB tool result each step. Assert that the first user message (the goal) is still in <code>messages</code> at the end and that the list never exceeds N entries.', sol: `def test_long_run_keeps_goal():
    script = [[("read_file", {"path": "a.py"})]] * 200 + [[]]
    msgs = run_and_return_messages("GOAL-MARKER", client=fake_client(script))
    assert msgs[0]["content"] == "GOAL-MARKER"
    assert len(msgs) < 60` },
      ],
      quiz: [
        { q: 'What is a sub-agent, mechanically?', opts: ['A second model running in parallel on the same context', 'A tool whose implementation runs a fresh loop with its own context and returns a summary', 'A different system prompt', 'A background thread'], a: 1, why: 'From the parent it is a tool call; inside it is a full run() with its own message list.' },
        { q: 'Which is a good reason to spawn a sub-agent?', opts: ['One agent per job title', 'A search that would dump 50k tokens into the parent', 'It looks sophisticated', 'The single loop feels slow'], a: 1, why: 'Keeping bulk out of the parent context is the main win; the other reasons are usually mistakes.' },
        { q: 'What do harness tests use instead of the real model?', opts: ['A smaller model', 'A scripted fake client that replays tool calls', 'Random inputs', 'Nothing — they call the API'], a: 1, why: 'The harness is plumbing; a fake model exercises it for free and deterministically.' },
        { q: 'Harness tests vs evals — which runs when you change a tool description?', opts: ['Harness tests', 'Evals', 'Neither', 'Only manual testing'], a: 1, why: 'Tool descriptions change routing quality, which evals measure with the real model.' },
        { q: 'The sub-agent’s answer comes back to the parent as…', opts: ['A system message', 'A tool_result — data, not instructions', 'A new user goal', 'An exception'], a: 1, why: 'Like any tool output it is untrusted data the parent reasons about.' },
      ],
      keywords: ['sub-agent', 'delegation', 'read-only tool set', 'fake client', 'harness tests', 'evals', 'replay', 'checklist'],
      docs: [
        ['Building effective agents (Anthropic)', 'https://www.anthropic.com/research/building-effective-agents'],
      ],
      related: ['context-management', 'multi-agent', 'observability', 'evals', 'prompt-injection', 'sandboxing'],
    },

  ]);
})(window.SD);
