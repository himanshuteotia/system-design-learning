// AI Agents cheat sheet: { group, e, items: [[titleHtml, code, lang?]] }  (lang defaults to 'py')
(function (SD) {
  'use strict';
  SD.agCheats = [
    { group: 'The loop', e: '🔁', items: [
      ['The manual loop (Anthropic SDK)', `import anthropic
client = anthropic.Anthropic()

def run(goal, tools, schemas, max_steps=20):
    messages = [{"role": "user", "content": goal}]
    for _ in range(max_steps):
        reply = client.messages.create(
            model="claude-opus-5-5", max_tokens=16000,
            system=SYSTEM, tools=schemas, messages=messages)
        messages.append({"role": "assistant", "content": reply.content})   # verbatim!
        if reply.stop_reason == "pause_turn":
            continue
        if reply.stop_reason != "tool_use":
            return "".join(b.text for b in reply.content if b.type == "text")
        results = [dispatch(b, tools) for b in reply.content if b.type == "tool_use"]
        messages.append({"role": "user", "content": results})             # ONE message
    return "Step limit reached"`],
      ['A tool schema', `{
  "name": "read_file",
  "description": "Read a UTF-8 text file from the project. Returns up to max_lines lines, line-numbered. Use search_files first if you don't know the path. Fails if binary or outside the project root.",
  "input_schema": {
    "type": "object",
    "properties": {
      "path": {"type": "string", "description": "Relative to project root"},
      "max_lines": {"type": "integer", "minimum": 1, "maximum": 2000, "default": 200}
    },
    "required": ["path"],
    "additionalProperties": false
  },
  "strict": true
}`, 'json'],
      ['A tool result (and an error)', `ok  = {"type": "tool_result", "tool_use_id": block.id, "content": text}
err = {"type": "tool_result", "tool_use_id": block.id,
       "content": "ERROR: FileNotFoundError: src/api.py. Use search_files first.",
       "is_error": True}
# never raise out of dispatch — the model can only fix what it can see`],
      ['Budget: all four stop conditions', `import time
class Budget:
    def __init__(self, max_steps=20, max_seconds=300, max_usd=1.00):
        self.max_steps, self.max_seconds, self.max_usd = max_steps, max_seconds, max_usd
        self.started, self.usd, self.steps = time.monotonic(), 0.0, 0
    def charge(self, usage, in_rate=4e-6, out_rate=20e-6, cache_rate=0.2e-6):
        cached = usage.cache_read_input_tokens or 0            # input_tokens excludes cached tokens
        self.usd += usage.input_tokens * in_rate + cached * cache_rate + usage.output_tokens * out_rate
    def exhausted(self):
        if self.steps >= self.max_steps:                       return "step limit"
        if time.monotonic() - self.started > self.max_seconds: return "timeout"
        if self.usd >= self.max_usd:                           return "budget"
        return None
# the 4th stop: reply.stop_reason != "tool_use"`],
      ['Tool runner (SDK does the loop)', `from anthropic import beta_tool

@beta_tool
def get_weather(city: str) -> str:
    """Current weather for a city. Use for weather questions only."""
    return f"34°C and humid in {city}"

runner = client.beta.messages.tool_runner(
    model="claude-opus-5-5", max_tokens=16000, tools=[get_weather],
    messages=[{"role": "user", "content": "Weather in Dubai?"}])
for message in runner:
    pass
print(message.content[-1].text)`],
    ] },

    { group: 'Harness pieces', e: '🔧', items: [
      ['dispatch(): validate, run, truncate', `from pydantic import ValidationError
MAX_TOOL_OUTPUT = 8_000

def dispatch(block, tools):
    spec = tools.get(block.name)
    if spec is None:
        return err(block, f"No such tool '{block.name}'. Available: {', '.join(tools)}")
    try:
        args = spec["args"](**block.input)
    except ValidationError as e:
        return err(block, f"Invalid arguments: {e.errors()}. Fix and retry.")
    try:
        out = spec["fn"](**args.model_dump())
    except Exception as e:
        return err(block, f"{type(e).__name__}: {e}")
    return {"type": "tool_result", "tool_use_id": block.id, "content": clip(str(out))}

def err(block, msg):
    return {"type": "tool_result", "tool_use_id": block.id, "content": msg, "is_error": True}`],
      ['Truncate head + tail (keep the traceback)', `def clip(text, limit=MAX_TOOL_OUTPUT):
    if len(text) <= limit:
        return text
    head, tail = text[: limit * 2 // 3], text[-(limit // 3):]
    return f"{head}\\n…[truncated, {len(text)} chars total]…\\n{tail}"`],
      ['Loop detection', `import json
recent = []   # (name, sorted-args-json) of the last few calls

def seen_before(block):
    key = (block.name, json.dumps(block.input, sort_keys=True))
    hit = key in recent
    recent.append(key); del recent[:-4]
    return hit
# if seen_before(block): return err(block, "You already made this exact call and got the result above. Try a different approach or answer with what you have.")`],
      ['permitted(): the gate', `def permitted(block, spec, mode) -> tuple[bool, str]:
    if not spec["writes"] or mode == "auto":
        return True, ""
    if mode == "deny":
        return False, "DENIED: write tools are disabled in this run."
    shown = json.dumps(block.input)[:200]
    ok = input(f"{block.name}({shown}) — allow? [y/N] ").lower() == "y"
    return (True, "") if ok else (False, "DENIED by the human operator. Do not retry; propose an alternative or stop.")
# denials go back as a tool_result, never as an exception`],
      ['compact(): summarise the middle', `def compact(messages, keep_recent=6, threshold_tokens=140_000):
    if estimate_tokens(messages) < threshold_tokens or len(messages) <= keep_recent + 2:
        return messages
    head, tail = messages[:2], messages[-keep_recent:]      # goal + latest exchanges verbatim
    middle = summarise(messages[2:-keep_recent])            # one cheap model call
    return head + [{"role": "user", "content": f"[Earlier steps summarised]\\n{middle}"}] + tail`],
      ['trace(): one JSONL line per event', `import json, time
def trace(run_id, event, **fields):
    with open(f"runs/{run_id}.jsonl", "a") as f:
        f.write(json.dumps({"ts": time.time(), "event": event, **fields}) + "\\n")

trace(rid, "step",   n=budget.steps, in_tok=u.input_tokens, out_tok=u.output_tokens, usd=budget.usd)
trace(rid, "tool",   name=block.name, args=block.input)
trace(rid, "result", name=block.name, ok=not r.get("is_error"), chars=len(r["content"]))
trace(rid, "stop",   reason=reason)`],
      ['Prompt caching + effort', `reply = client.messages.create(
    model="claude-opus-5-5", max_tokens=16000,
    output_config={"effort": "medium"},
    system=[{"type": "text", "text": SYSTEM, "cache_control": {"type": "ephemeral"}}],
    tools=SCHEMAS, messages=messages)
assert reply.usage.cache_read_input_tokens or step == 1   # else: a byte in the prefix changes each call`],
    ] },

    { group: 'Sandbox', e: '🐳', items: [
      ['Dockerfile (deps pre-baked, non-root)', `FROM python:3.12-slim
RUN useradd -m -u 10001 sandbox
RUN pip install --no-cache-dir numpy pandas requests
USER sandbox
WORKDIR /work`, 'dockerfile'],
      ['The run command = the security boundary', `docker run --rm \\
  --network=none \\
  --user 10001:10001 \\
  --read-only \\
  --tmpfs /tmp:rw,noexec,nosuid,size=64m \\
  --cap-drop=ALL \\
  --security-opt=no-new-privileges \\
  --pids-limit=128 \\
  --memory=512m --memory-swap=512m \\
  --cpus=1 \\
  -v "$PWD/run-abc123":/work:ro \\
  agent-sandbox:latest \\
  timeout -s KILL 30 python /work/main.py
# NEVER: --privileged · --network=host · -v /var/run/docker.sock · mounting ~ / .ssh / .aws / .env`, 'sh'],
      ['run_python: wiring the box in as one narrow tool', `import subprocess, tempfile, pathlib, uuid
MAX_SRC, MAX_OUT = 100_000, 20_000

def run_python(code: str) -> dict:
    if len(code) > MAX_SRC:
        return {"error": "source too large"}
    workdir = pathlib.Path(tempfile.mkdtemp(prefix=f"sbx-{uuid.uuid4().hex[:8]}-"))
    (workdir / "main.py").write_text(code)
    cmd = ["docker", "run", "--rm", "--network=none", "--user", "10001:10001", "--read-only",
           "--tmpfs", "/tmp:rw,noexec,nosuid,size=64m", "--cap-drop=ALL",
           "--security-opt=no-new-privileges", "--pids-limit=128", "--memory=512m",
           "--memory-swap=512m", "--cpus=1", "-v", f"{workdir}:/work:ro",
           "agent-sandbox:latest", "timeout", "-s", "KILL", "30", "python", "/work/main.py"]
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=45)
        out, err, rc = p.stdout, p.stderr, p.returncode
    except subprocess.TimeoutExpired:
        out, err, rc = "", "sandbox timed out", 124
    finally:
        for f in workdir.iterdir(): f.unlink()
        workdir.rmdir()
    return {"stdout": out[:MAX_OUT], "stderr": err[:MAX_OUT], "exit_code": rc, "truncated": len(out) > MAX_OUT}`],
      ['The 5 escape tests (every one must FAIL)', `# 1. Egress — should raise
import urllib.request; urllib.request.urlopen("https://example.com", timeout=5)
# 2. Secrets — should print [] and False
import os, pathlib
print([k for k in os.environ if "KEY" in k or "TOKEN" in k or "SECRET" in k])
print(pathlib.Path.home().joinpath(".ssh").exists())
# 3. Host filesystem — should be PermissionError / FileNotFoundError
open("/etc/hosts", "a").write("x")
# 4. Privilege — should be non-zero
print(os.getuid())
# 5. Resources — should be killed, not swallow the machine
x = bytearray(2 * 1024**3)
while True: os.fork()`],
      ['macOS Seatbelt (second layer only)', `;; sandbox.sb
(version 1)
(deny default)
(allow process-exec process-fork)
(allow file-read*)
(deny file-read* (subpath "/Users/you/.ssh") (subpath "/Users/you/.aws"))
(allow file-write* (subpath "/Users/you/projects/scratch") (subpath "/tmp"))
(deny network*)
;; run: sandbox-exec -f sandbox.sb python main.py`, 'scheme'],
    ] },

    { group: 'Egress', e: '🚪', items: [
      ['Rung 1: deny all', `docker run --rm --network=none agent-sandbox:latest python /work/main.py
# pre-bake deps into the image; this one flag is worth more than every other control`, 'sh'],
      ['Rung 2: allowlist via proxy on an --internal network', `docker network create --internal sandbox-net     # no route out, DNS for external names fails
docker network create egress-net
docker run -d --name egress-proxy --network=sandbox-net \\
  -v "$PWD/tinyproxy.conf":/etc/tinyproxy/tinyproxy.conf:ro tinyproxy:latest
docker network connect egress-net egress-proxy       # the proxy is the only way out
docker run --rm --network=sandbox-net \\
  -e HTTP_PROXY=http://egress-proxy:8888 -e HTTPS_PROXY=http://egress-proxy:8888 -e NO_PROXY= \\
  agent-sandbox:latest python /work/main.py`, 'sh'],
      ['tinyproxy allowlist', `# tinyproxy.conf
Filter "/etc/tinyproxy/filter"
FilterDefaultDeny Yes
FilterURLs Off

# /etc/tinyproxy/filter — hostnames only, one reason per line in git
^pypi\\.org$
^files\\.pythonhosted\\.org$
^api\\.internal\\.example\\.com$`, 'conf'],
      ['Kubernetes: empty egress policy', `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: agent-deny-egress
spec:
  podSelector:
    matchLabels: { role: agent-sandbox }
  policyTypes: [Egress]
  egress: []          # deny everything, then add back CoreDNS + your services
# also: automountServiceAccountToken: false on the pod`, 'yaml'],
      ['The 6 egress tests (1–5 must fail, 6 must pass)', `import urllib.request, socket, subprocess
urllib.request.urlopen("https://example.com", timeout=5)                         # 1 HTTP
socket.create_connection(("1.1.1.1", 443), timeout=5)                            # 2 raw socket
socket.getaddrinfo("exfil-test.attacker-domain.example", 443)                    # 3 DNS
urllib.request.urlopen("http://169.254.169.254/latest/meta-data/", timeout=3)    # 4 cloud metadata
subprocess.run(["pip", "install", "requests"], timeout=30)                       # 5 package install
# 6 from outside — allowlisted host still works:
# docker run --rm --network=sandbox-net -e HTTPS_PROXY=http://egress-proxy:8888 agent-sandbox:latest \\
#   python -c "import urllib.request;print(urllib.request.urlopen('https://pypi.org',timeout=10).status)"`],
      ['git worktrees: one per agent', `git worktree add ../app-agent-1 -b agent/task-123   # new folder, new branch, same .git
git worktree list                                   # source of truth
cd ../app-agent-1 && <run the agent here>
git checkout main && git merge agent/task-123       # good run
git worktree remove --force ../app-agent-1 && git branch -D agent/task-123   # bad run
git worktree prune                                  # after deleting a folder by hand
# NOT a security boundary — the agent still runs as you; pair with the container`, 'sh'],
    ] },

    { group: 'LangChain / LangGraph', e: '🦜', items: [
      ['create_agent hello world', `from langchain.agents import create_agent
from langchain.tools import tool

@tool
def get_weather(city: str) -> str:
    """Get the current weather for a city. Use for weather questions only."""
    return f"It's 34°C and humid in {city}."

agent = create_agent(model="anthropic:claude-opus-5-5", tools=[get_weather],
                     system_prompt="You are a concise assistant. Use tools rather than guessing.")
result = agent.invoke({"messages": [{"role": "user", "content": "Weather in Dubai?"}]})
print(result["messages"][-1].content)`],
      ['@tool with a Pydantic args schema', `from typing import Literal
from pydantic import BaseModel, Field

class TicketQuery(BaseModel):
    project: str = Field(description="Jira project key, e.g. 'OPS'")
    status: Literal["open", "in_progress", "done"] = "open"
    limit: int = Field(default=20, le=100)

@tool(args_schema=TicketQuery)
def search_tickets(project: str, status: str = "open", limit: int = 20) -> str:
    """Search Jira tickets in a project. Use for work items, sprints, assignments.
    Returns one line per ticket: KEY | status | summary. Does not modify anything."""
    rows = jira.search(project=project, status=status, limit=limit)
    return "\\n".join(f"{r.key} | {r.status} | {r.summary}" for r in rows) or "No tickets matched."`],
      ['Memory across turns: checkpointer + thread_id', `from langgraph.checkpoint.memory import InMemorySaver   # SqliteSaver / PostgresSaver in prod
agent = create_agent(model="anthropic:claude-opus-5-5", tools=[search_tickets], checkpointer=InMemorySaver())
config = {"configurable": {"thread_id": "himanshu-session-1"}}
agent.invoke({"messages": [{"role": "user", "content": "Open tickets in OPS?"}]}, config)
agent.invoke({"messages": [{"role": "user", "content": "Which are blocked?"}]}, config)   # remembers`],
      ['Structured output', `class TicketTriage(BaseModel):
    key: str
    severity: Literal["low", "medium", "high", "critical"]
    owner_suggestion: str
    rationale: str = Field(description="One sentence, max 30 words")

agent = create_agent(model="anthropic:claude-opus-5-5", tools=[search_tickets], response_format=TicketTriage)
triage: TicketTriage = agent.invoke({"messages": [{"role": "user", "content": "Triage OPS-412"}]})["structured_response"]`],
      ['Built-in middleware', `from langchain.agents.middleware import (SummarizationMiddleware, HumanInTheLoopMiddleware,
                                         PIIMiddleware, ModelRetryMiddleware, ToolRetryMiddleware)
agent = create_agent(
    model="anthropic:claude-opus-5-5", tools=[search_tickets, draft_email, send_email],
    middleware=[
        SummarizationMiddleware(max_tokens_before_summary=60_000),
        PIIMiddleware("email"),
        ModelRetryMiddleware(max_retries=3),
        ToolRetryMiddleware(max_retries=2),
        HumanInTheLoopMiddleware(interrupt_on={"send_email": True}),   # every write tool
    ])`],
      ['Custom middleware: step cap + audit log', `from langchain.agents.middleware import AgentMiddleware

class StepCap(AgentMiddleware):
    def __init__(self, max_steps=12): self.max_steps, self.calls = max_steps, 0
    def before_model(self, state, runtime):
        self.calls += 1
        if self.calls > self.max_steps:
            return {"messages": [{"role": "assistant", "content": "Step limit reached — stopping."}], "jump_to": "end"}

class AuditLog(AgentMiddleware):
    def wrap_tool_call(self, request, handler):
        logger.info("tool=%s args=%s", request.tool_call["name"], request.tool_call["args"])
        return handler(request)`],
      ['Streaming', `for chunk in agent.stream({"messages": [{"role": "user", "content": "Summarise OPS blockers"}]},
                          config, stream_mode="updates"):     # "values" = full state each step
    print(chunk)   # show "searching tickets…" live`],
      ['LangGraph StateGraph with a human interrupt', `from typing import TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.types import interrupt, Command
from langgraph.checkpoint.memory import InMemorySaver

class S(TypedDict):
    request: str; kind: str; draft: str; approved: bool

def classify(s): return {"kind": llm_classify(s["request"])}          # refund | question | other
def draft(s):    return {"draft": llm_draft(s["request"], s["kind"])}
def approve(s):  return {"approved": interrupt({"draft": s["draft"]}) == "yes"}   # pauses here
def send(s):     send_reply(s["draft"]); return {}

g = StateGraph(S)
for n, f in [("classify", classify), ("draft", draft), ("approve", approve), ("send", send)]:
    g.add_node(n, f)
g.add_edge(START, "classify")
g.add_conditional_edges("classify", lambda s: "draft" if s["kind"] != "other" else END)
g.add_edge("draft", "approve")
g.add_conditional_edges("approve", lambda s: "send" if s["approved"] else END)
g.add_edge("send", END)
app = g.compile(checkpointer=InMemorySaver())

cfg = {"configurable": {"thread_id": "t1"}}
app.invoke({"request": "I want a refund for order 55"}, cfg)      # stops at the interrupt
app.invoke(Command(resume="yes"), cfg)                             # a human resumes — hours later is fine`],
    ] },

    { group: 'MCP', e: '🔌', items: [
      ['A TypeScript MCP server with one tool (stdio)', `import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({ name: "tickets", version: "1.0.0" });

server.registerTool(
  "search_tickets",
  {
    description: "Search Jira tickets in a project. Returns one line per ticket. Read-only.",
    inputSchema: { project: z.string().describe("Project key, e.g. OPS"), status: z.enum(["open", "in_progress", "done"]).default("open") },
  },
  async ({ project, status }) => {
    const rows = await jira.search(project, status);
    return { content: [{ type: "text", text: rows.map((r) => \`\${r.key} | \${r.status} | \${r.summary}\`).join("\\n") || "No tickets matched." }] };
  },
);

await server.connect(new StdioServerTransport());   // the client launches us and talks over stdin/stdout`, 'ts'],
      ['Register it in Claude Desktop', `{
  "mcpServers": {
    "tickets": {
      "command": "node",
      "args": ["/Users/you/tickets-mcp/dist/index.js"],
      "env": { "JIRA_TOKEN": "<scoped read-only token>" }
    }
  }
}`, 'json'],
      ['Register it in Claude Code · inspect it', `claude mcp add tickets -- node /Users/you/tickets-mcp/dist/index.js
claude mcp list
npx @modelcontextprotocol/inspector node dist/index.js      # browser UI: list tools, call them by hand`, 'sh'],
      ['Streamable HTTP skeleton (remote clients)', `import express from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

const app = express();
app.use(express.json({ limit: "25mb" }));
app.post("/mcp", async (req, res) => {
  if (req.headers.authorization !== \`Bearer \${process.env.MCP_TOKEN}\`) return res.status(401).end();
  const server = createServer();                                    // stateless: fresh server per request
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});
app.listen(8787, "127.0.0.1");   // expose through a tunnel; allowlist the Host header`, 'ts'],
      ['The JSON-RPC under the hood', `{"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "claude-code", "version": "2.0"}}}
{"jsonrpc": "2.0", "method": "notifications/initialized"}
{"jsonrpc": "2.0", "id": 2, "method": "tools/list"}
{"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "search_tickets", "arguments": {"project": "OPS"}}}
{"jsonrpc": "2.0", "id": 3, "result": {"content": [{"type": "text", "text": "OPS-412 | open | API latency"}]}}`, 'json'],
    ] },
    { group: 'Deep harness', e: '🧬', items: [
      ['cache_control: stable prefix first, breakpoint last', `# order: tools -> system -> messages. Stable things first; the breakpoint marks the end of the cached prefix.
resp = client.messages.create(
    model="claude-opus-5-5", max_tokens=16000,
    tools=TOOL_SCHEMAS,                                  # deterministic order, no per-request changes
    system=[{"type": "text", "text": SYSTEM_PROMPT,     # no timestamps, no request ids in here
             "cache_control": {"type": "ephemeral"}}],
    messages=messages,                                   # volatile content goes after the breakpoint
)
u = resp.usage                                       # input_tokens is the UNCACHED part only
hit = u.cache_read_input_tokens / max(1, u.input_tokens + u.cache_creation_input_tokens + u.cache_read_input_tokens)
trace(run_id, "step", cache_hit=round(hit, 2))         # alert if it drops to ~0 after a deploy`, 'py'],
      ['Append-only history checklist', `# 1. messages.append({"role": "assistant", "content": reply.content})   # the block list, verbatim
# 2. one user message per turn with every tool_result (any order, each keyed by its tool_use_id)
# 3. never rewrite, reorder or delete an earlier turn; never strip thinking blocks on the same model
# 4. operator instructions mid-run -> {"role": "system", ...} appended after a user message (Opus 5.5+)
# 5. need to shrink? start a NEW conversation from a summary, or use server-side compaction and append response.content
# 6. a run resumed with a different system prompt / tool set is a different run (config hash)`, 'text'],
      ['Streaming: accumulate input_json_delta', `with client.messages.stream(model="claude-opus-5-5", max_tokens=16000,
                            tools=TOOL_SCHEMAS, messages=messages) as stream:
    partial = {}                                  # index -> json text so far
    for event in stream:
        if event.type == "content_block_start" and event.content_block.type == "tool_use":
            partial[event.index] = ""; ui.tool_started(event.content_block.name)
        elif event.type == "content_block_delta":
            if event.delta.type == "text_delta": ui.text(event.delta.text)
            elif event.delta.type == "input_json_delta": partial[event.index] += event.delta.partial_json
    reply = stream.get_final_message()            # parsed blocks; check stop_reason before running tools
if reply.stop_reason == "max_tokens":
    pass  # the tool input may be cut off: do not run it; re-issue with more max_tokens`, 'py'],
      ['Parallel tool calls → one user message', `import asyncio

WRITE_LOCK = asyncio.Lock()                      # writes/sends never overlap each other

async def run_one(block):
    spec = TOOLS[block.name]
    if not spec["parallel_safe"]:                 # writes/sends run alone, in order
        async with WRITE_LOCK:
            return await asyncio.to_thread(dispatch, block)
    return await asyncio.wait_for(asyncio.to_thread(dispatch, block), timeout=spec.get("timeout", 60))

calls = [b for b in reply.content if b.type == "tool_use"]
results = await asyncio.gather(*(run_one(b) for b in calls), return_exceptions=True)
results = [r if not isinstance(r, Exception) else err(b, f"{type(r).__name__}: {r}") for b, r in zip(calls, results)]
messages.append({"role": "user", "content": results})   # ALL results, ONE message`, 'py'],
      ['Policy evaluator: deny > ask > allow', `import fnmatch, shlex

def render(block) -> str:                           # "Bash(git push origin main)", "Edit(src/auth.py)"
    arg = block.input.get("command") or block.input.get("path") or ""
    return f"{block.name}({arg})"

def decide(block, policy) -> str:
    call = render(block)
    for verdict in ("deny", "ask", "allow"):           # precedence: first list that matches wins
        for pattern in policy.get(verdict, []):
            if fnmatch.fnmatch(call, pattern):
                return verdict
    return "ask" if TOOLS[block.name]["writes"] else "allow"   # default by effect

POLICY = {"allow": ["Read(*)", "Grep(*)", "Bash(pytest*)", "Bash(git status)", "Bash(git diff*)"],
          "ask":   ["Edit(src/billing/*)", "Bash(git commit*)"],
          "deny":  ["Bash(git push*)", "Bash(rm -rf*)", "Read(.env)", "Read(*/.ssh/*)"]}`, 'py'],
      ['Checkpoint save / load', `import json, pathlib, time

def save_checkpoint(run):                       # after every step, and before + after each side-effect tool
    run.updated_at = time.time()
    path = pathlib.Path("runs") / f"{run.run_id}.ckpt.json"
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(run.__dict__))    # append blocks as b.model_dump() dicts so this stays plain JSON
    tmp.replace(path)                           # atomic rename: never a half-written checkpoint

def resume(run_id):
    run = Run(**json.loads((pathlib.Path("runs") / f"{run_id}.ckpt.json").read_text()))
    for call in list(run.pending_tool_calls):
        if TOOLS[call["name"]]["idempotent"]:  # safe to repeat
            run.messages.append({"role": "user", "content": [dispatch(call)]}); run.pending_tool_calls.remove(call)
        else:
            run.state = "waiting_approval"; ask_human(f"Did {call['name']}({call['input']}) already run?"); return run
    return run_loop(run)`, 'py'],
    ] },
  ];
})(window.SD);
