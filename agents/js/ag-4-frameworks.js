// AI Agents lessons — 🧩 Frameworks (frame): LangChain vs LangGraph, LangChain agents, middleware, LangGraph.
(function (SD) {
  'use strict';
  SD.agAdd([

    // ───────────────────────────── frameworks-overview ─────────────────────────────
    {
      id: 'frameworks-overview',
      stage: 'frame',
      level: 1,
      e: '🧩',
      title: 'LangChain vs LangGraph: the honest split',
      one: 'A <b>framework</b> gives you a ready-made loop plus integrations. <b>LangChain</b> is one prebuilt agent loop; <b>LangGraph</b> is the runtime under it, where <i>you</i> draw the control flow. Start in LangChain; drop to LangGraph only when you can name the decision you need to take away from the model.',
      why: 'Every week someone builds a “LangGraph multi-agent system” for a task that was one tool call. And every week someone else fights <code>create_agent</code> with prompt hacks, because they needed a fixed sequence of steps. Both are the same mistake: they picked the layer by hype, not by the control flow the task needs. Knowing the split saves you weeks.',
      remember: 'Start in LangChain. Go to LangGraph only when you can name the control-flow decision you must take away from the model.',
      analogy: { e: '🚆', t: 'LangChain is a train: you buy a ticket (tools + prompt), the train follows the track the model picks. LangGraph is the rail network itself: you lay the track, decide every junction, and can stop the train at a station for a human to check. Most trips only need a ticket. You lay track when the trip has a route that must not change.' },
      sections: [
        {
          h: 'What the two things are (since v1, October 2025)',
          p: '<p>Both libraries reached <b>version 1.0</b> in October 2025, and after that the relationship is simple:</p><ul><li><b>LangChain</b> = <code>create_agent()</code>: one prebuilt agent loop (model → tool → observe → repeat), plus a large library of integrations (models, tools, retrievers), plus <b>middleware</b> (hooks you add around the loop). It <i>runs on</i> LangGraph.</li><li><b>LangGraph</b> = the runtime: a graph of <b>nodes</b> (functions) and <b>edges</b> (which node comes next), with <b>state</b> that flows through them, <b>checkpoints</b> (saved state you can pause and resume), and durability.</li></ul><p>The old world — <code>initialize_agent</code>, <code>AgentExecutor</code>, <code>LLMChain</code>, <code>create_react_agent</code> — is deprecated and lives in <code>langchain-classic</code>. If a tutorial imports those, it is from before v1. Skip it.</p>',
          code: `# LangChain: the model decides the path
from langchain.agents import create_agent
agent = create_agent(model="anthropic:claude-opus-5-5", tools=[search_docs])

# LangGraph: YOU decide the path, node by node
from langgraph.graph import StateGraph, START, END
g = StateGraph(State)
g.add_node("classify", classify)
g.add_node("answer", answer)
g.add_edge(START, "classify")
g.add_conditional_edges("classify", route)   # your function picks the next node
g.add_edge("answer", END)`,
          lang: 'py',
          tip: '<b>Carry the ideas over:</b> everything from the <a href="#/learn/harness-anatomy">harness</a> stage maps onto these two. LangChain owns the loop driver, tool dispatch, message state and stop condition. LangGraph lets you own the control flow too.',
        },
        {
          h: 'Side by side',
          p: '<table class="cmp-table"><tr><th></th><th>LangChain</th><th>LangGraph</th></tr><tr><td>Abstraction</td><td>One prebuilt agent loop (<code>create_agent</code>)</td><td>A graph of nodes and edges you wire yourself</td></tr><tr><td>You write</td><td>Tools, prompt, middleware</td><td>Nodes, a state schema, conditional edges</td></tr><tr><td>Who decides the next step</td><td>The model</td><td><b>You</b>, node by node (the model decides only inside a node)</td></tr><tr><td>Best for</td><td>Tool-using assistants, RAG, extraction — about 80% of work use cases</td><td>Multi-step workflows, branching, human approval gates, multi-agent, long-running jobs</td></tr><tr><td>Relationship</td><td>Built <b>on</b> LangGraph</td><td>The runtime underneath</td></tr><tr><td>Learning cost</td><td>An afternoon</td><td>A few days to think in graphs</td></tr></table>',
        },
        {
          h: 'The one rule',
          p: '<p><b>Start in LangChain. Drop to LangGraph only when you can name the specific control-flow decision you need to take away from the model.</b></p><p>This is the same rule as “workflow vs agent” from <a href="#/learn/three-tiers">the three tiers</a>, one layer down. You do not “graduate” to LangGraph. You go there when the single loop stops fitting the job.</p><p><b>Signals you have outgrown <code>create_agent</code>:</b></p><ul><li>You need a <b>fixed sequence</b> of steps with branches (“classify → route → three different paths”).</li><li>You need to <b>pause for human approval</b> mid-run and resume hours or days later.</li><li>You need <b>parallel fan-out</b> (research 5 subtopics at once, then merge the results).</li><li>You need <b>cycles you control</b> — retry one specific stage, not the whole loop.</li><li>Several specialised agents must hand off to each other.</li></ul><p>None of these yet? Stay in LangChain.</p>',
          widget: { id: 'decide', title: '🧭 Which layer do I need?', opts: {
            hint: 'Answer about the agent you are building now, not the one you imagine next year.',
            resultLabel: 'Build with',
            Q: {
              start: { q: 'Have you already hand-rolled one agent loop yourself (model → tool → result, in a <code>while</code> loop)?', short: 'rolled a loop before', yes: 'fixed', no: 'hand' },
              fixed: { q: 'Must the steps run in a <b>fixed order</b> you decide (classify, then route, then one of several paths)?', short: 'fixed order', yes: 'graph', no: 'pause' },
              pause: { q: 'Must the run <b>pause for a human</b> and resume later (hours, days), or fan out in parallel and merge?', short: 'pause / fan-out', yes: 'graph', no: 'chain' },
            },
            R: {
              hand: ['✍️ Hand-roll the loop first', 'About 40 lines, no framework. Until you have done it once, every framework is magic you cannot debug. Then come back here.', 'loop-by-hand'],
              chain: ['🦜 LangChain create_agent', 'The model picks the steps. You write tools, a prompt and middleware (step caps, approval, summarisation). Covers most tool-using assistants, RAG and extraction jobs.', 'langchain-agent'],
              graph: ['🕸️ LangGraph', 'You draw the graph: nodes, conditional edges, interrupts for approval, parallel branches with a merge. The model decides only inside a node.', 'langgraph-basics'],
            },
          } },
        },
        {
          h: 'What a framework does NOT solve',
          p: '<p>A framework gives you integrations and a loop. It does <b>not</b> give you:</p><ul><li><b>Good tool descriptions</b> — the model routes on that text; nobody can write it for you (<a href="#/learn/tool-design">Tool design</a>).</li><li><b>A context strategy</b> — when to truncate, summarise or externalise (<a href="#/learn/context-management">Context management</a>).</li><li><b>Permission checks</b> — which writes need a human (<a href="#/learn/permission-gate">Permission gate</a>).</li><li><b>Sandboxing</b> and <b>egress control</b> — where tool code runs and what it can reach (<a href="#/learn/sandboxing">Sandboxing</a>, <a href="#/learn/egress-control">Egress</a>).</li><li><b>Evals</b> — the only way to know a change helped (<a href="#/learn/evals">Evals</a>).</li></ul><p>Those are still yours, and they are where agent quality actually comes from. The framework saves you the loop. It does not save you the thinking.</p>',
          tip: 'A framework is worth it when you want <b>provider swapping</b> (<code>anthropic:…</code> → <code>openai:…</code>), <b>streaming</b>, <b>checkpointing</b> and <b>observability</b> for free. It is not worth it when you are gluing two API calls together — that is a script.',
        },
        {
          h: 'The other options on the table',
          p: '<p>LangChain is not the only harness you can rent. Pick by how much you want to own. The vendor options get their own lesson: <a href="#/learn/agent-sdks">Vendor SDKs: tool runner, Agent SDK, Managed Agents</a>.</p><table class="cmp-table"><tr><th>Option</th><th>What it gives you</th><th>Pick it when</th></tr><tr><td><b>Anthropic SDK tool runner</b> (<code>client.beta.messages.tool_runner</code>, <code>@beta_tool</code>)</td><td>The loop over tools you define, with per-turn hooks. Thin, close to the API.</td><td>You are on one model vendor and want the least code</td></tr><tr><td><b>Claude Agent SDK</b></td><td>The Claude Code harness as a library: file, shell and search tools, permissions, sub-agents, compaction</td><td>You want a batteries-included coding or filesystem agent on your own infra</td></tr><tr><td><b>LangChain / LangGraph</b></td><td>Provider-agnostic loop, 700+ integrations, middleware, graphs, checkpoints</td><td>You need to swap providers, or you need explicit state machines</td></tr><tr><td><b>OpenAI Agents SDK</b></td><td>Vendor loop with hand-offs and guardrails</td><td>You are on OpenAI models</td></tr><tr><td><b>Pydantic AI</b></td><td>Type-safe agents built around Pydantic models</td><td>You care most about structured output and typing</td></tr><tr><td><b>n8n / Make</b></td><td>Visual canvas: nodes are tools, the canvas is the loop</td><td>Business automation with existing connectors, no code team</td></tr></table>',
        },
        {
          h: 'Build order for this stage',
          p: '<ol><li><a href="#/learn/langchain-agent">LangChain agent</a> — hello world, one tool, 20 lines.</li><li>Same lesson — real tools, memory across turns, structured output.</li><li><a href="#/learn/langchain-middleware">Middleware</a> — summarisation, human-in-the-loop, retries, custom hooks.</li><li>Wire an <a href="#/learn/evals">eval file</a> before you tune anything.</li><li><a href="#/learn/langgraph-basics">LangGraph</a> — only after a LangChain agent is in front of a real user.</li></ol>',
        },
      ],
      gotchas: [
        'A tutorial that imports <code>AgentExecutor</code>, <code>initialize_agent</code> or <code>LLMChain</code> is pre-v1. Close it. The v1 entry point is <code>create_agent</code>.',
        '“Multi-agent” is not a reason to use LangGraph. One agent with more tools beats five agents modelled on an org chart. Fan out only when contexts genuinely need to be separate.',
        'The framework does not write your tool descriptions. If the agent picks the wrong tool, the fix is almost always the description text, not a new library.',
        'LangGraph does not make a run safe. A node that calls <code>send_email</code> still needs a permission gate and a sandbox for anything that executes code.',
        'This ecosystem breaks between minor versions more than most. Pin versions on day one: <code>pip freeze > requirements.txt</code>.',
      ],
      tryit: [
        { task: 'Write down, in one sentence each, three tasks from your work. For each, decide: prompt, workflow (LangGraph), or agent (LangChain)? Name the control-flow decision that forced LangGraph, if any.', hint: 'If you cannot name the decision, it is LangChain or a plain prompt.', sol: `# Example answers
# 1. "Summarise every ticket assigned to me"      -> prompt / one tool call
# 2. "Triage a ticket: classify, then route to
#     one of three playbooks, then draft a reply"  -> LangGraph: fixed order + branch
# 3. "Answer policy questions over our docs"       -> LangChain: search_docs tool, model decides when to search`, lang: 'py' },
        { task: 'Install both packages and print their versions so you know what you are reading docs for.', sol: `pip install -U langchain langchain-anthropic langgraph
python -c "import langchain, langgraph; print(langchain.__version__, langgraph.__version__)"
pip freeze | grep -i lang > requirements-lang.txt   # pin them`, lang: 'sh' },
        { task: 'Take the 40-line loop from <a href="#/learn/loop-by-hand">The loop, by hand</a> and list which of its parts LangChain’s <code>create_agent</code> would own, and which you would still write as middleware.', sol: `# create_agent owns: the while loop, appending messages, dispatching tool calls,
#                    stopping when the model stops calling tools, streaming
# Still yours (middleware or tools): step cap, spend cap, audit log,
#                    permission gate, truncating tool output, summarisation trigger`, lang: 'py' },
      ],
      quiz: [
        { q: 'What is LangChain, since v1?', opts: ['A graph runtime you wire yourself', 'One prebuilt agent loop (<code>create_agent</code>) plus integrations and middleware, running on LangGraph', 'A vector database', 'A replacement for the model API'], a: 1, why: 'LangChain v1 is a thin, opinionated agent loop plus a library of integrations; it runs on the LangGraph runtime.' },
        { q: 'When should you drop from LangChain to LangGraph?', opts: ['As soon as the agent has more than two tools', 'When the project is “important”', 'When you can name a specific control-flow decision you must take away from the model', 'Never — LangGraph is deprecated'], a: 2, why: 'The one rule: stay in the single loop until a fixed sequence, a human pause, parallel fan-out or controlled retries force you to draw the graph.' },
        { q: 'Which of these does a framework give you for free?', opts: ['Good tool descriptions', 'A permission gate for writes', 'Provider swapping, streaming and checkpointing', 'Evals'], a: 2, why: 'Integrations, streaming, checkpoints and provider swapping are what you rent. Tool descriptions, permissions, sandboxing, egress and evals stay yours.' },
        { q: 'A tutorial imports <code>AgentExecutor</code>. What does that tell you?', opts: ['It is the recommended production path', 'It is pre-v1 code; the v1 entry point is <code>create_agent</code>', 'It uses LangGraph', 'It needs Python 2'], a: 1, why: 'AgentExecutor, initialize_agent and LLMChain are deprecated and live in langchain-classic.' },
        { q: 'Which is a signal you have outgrown <code>create_agent</code>?', opts: ['The agent sometimes picks the wrong tool', 'You need to pause for a human approval and resume two days later', 'The system prompt is long', 'Costs went up'], a: 1, why: 'Pausing and resuming mid-run needs checkpoints and an interrupt — graph territory. Wrong tool choice is a description problem, not a framework problem.' },
      ],
      keywords: ['LangChain', 'LangGraph', 'create_agent', 'runtime', 'middleware', 'checkpoint', 'control flow', 'conditional edge', 'tool runner'],
      docs: [
        ['LangChain documentation', 'https://docs.langchain.com/'],
        ['LangGraph documentation', 'https://langchain-ai.github.io/langgraph/'],
      ],
      related: ['three-tiers', 'harness-anatomy', 'agent-sdks', 'langchain-agent', 'langgraph-basics'],
    },

    // ───────────────────────────── langchain-agent ─────────────────────────────
    {
      id: 'langchain-agent',
      stage: 'frame',
      level: 2,
      e: '🦜',
      title: 'LangChain: a real agent in 20 lines',
      one: '<code>create_agent(model, tools, system_prompt)</code> gives you the whole harness loop. You write <b>tools</b> (a function plus a docstring the model reads), add a <b>checkpointer</b> for memory across turns, and a <b>response_format</b> when the answer must be machine-readable.',
      why: 'This is the fastest path from “I understand the loop” to “an agent is doing something useful at work”. The model string is <code>provider:model</code>, so the same code runs on Claude, GPT or a local model. The three features here — tools, memory, structured output — are 80% of every work agent you will build.',
      remember: 'The docstring is the prompt. State is the message list. Memory is a checkpointer plus a thread id.',
      analogy: { e: '🍳', t: 'A meal kit. The recipe and the pan (the loop) come in the box. You still choose and prepare the ingredients (tools), decide how spicy it is (system prompt), and whether to keep leftovers in the fridge (checkpointer). Nobody delivers a finished dinner — but you skip the shopping.' },
      sections: [
        {
          h: 'Install and set up',
          p: '<table class="cmp-table"><tr><th>Package</th><th>What it gives you</th></tr><tr><td><code>langchain</code></td><td><code>create_agent</code>, <code>@tool</code>, middleware, <code>init_chat_model</code></td></tr><tr><td><code>langchain-core</code></td><td>Message types and base interfaces (installed automatically)</td></tr><tr><td><code>langgraph</code></td><td>The runtime and checkpointers (installed automatically)</td></tr><tr><td><code>langchain-anthropic</code></td><td>Claude models. Swap for <code>langchain-openai</code>, <code>langchain-ollama</code>…</td></tr><tr><td><code>langchain-classic</code></td><td>Only if you must run pre-v1 code</td></tr></table>',
          code: `pip install -U langchain langchain-anthropic
export ANTHROPIC_API_KEY=sk-ant-...
pip freeze > requirements.txt      # pin on day one; this ecosystem moves fast`,
          lang: 'sh',
        },
        {
          h: 'Hello world: one tool, one loop',
          p: '<p>Twenty lines, and it is a real agent: the model reads the tool description, decides to call it, LangChain runs the function, feeds the result back, and the model answers.</p>',
          code: `from langchain.agents import create_agent
from langchain.tools import tool


@tool
def get_weather(city: str) -> str:
    """Get the current weather for a city. Returns a short description."""
    return f"It's 34°C and humid in {city}."


agent = create_agent(
    model="anthropic:claude-opus-5-5",
    tools=[get_weather],
    system_prompt="You are a concise assistant. Use tools rather than guessing.",
)

result = agent.invoke(
    {"messages": [{"role": "user", "content": "What's the weather in Dubai?"}]}
)

print(result["messages"][-1].content)`,
          lang: 'py',
          out: `It's 34°C and humid in Dubai right now.`,
          tip: '<p>Three things to notice:</p><ol><li><b>The model string is <code>provider:model</code>.</b> Swap <code>anthropic:claude-opus-5-5</code> for <code>openai:gpt-5.1</code> or <code>ollama:llama3.1</code> and nothing else changes. That portability is the main reason to use a framework at all.</li><li><b>The docstring is the tool description the model reads.</b> It is prompt, not documentation.</li><li><b>State is <code>{"messages": [...]}</code></b> in and out. Everything the agent knows lives in that list.</li></ol>',
          widget: { id: 'annotated', title: '🔍 Line by line', opts: {
            lang: 'py', title: 'agent.py', intro: 'click a highlighted line to see what it does for the harness.',
            code: `from langchain.agents import create_agent
from langchain.tools import tool
from typing import Literal
from pydantic import BaseModel, Field


class TicketQuery(BaseModel):
    project: str = Field(description="Jira project key, e.g. 'OPS'")
    status: Literal["open", "in_progress", "done"] = "open"
    limit: int = Field(default=20, le=100)


@tool(args_schema=TicketQuery)
def search_tickets(project: str, status: str = "open", limit: int = 20) -> str:
    """Search Jira tickets in a project.

    Use for questions about work items, sprints or assignments.
    Returns one line per ticket: KEY | status | summary.
    Does not modify anything.
    """
    rows = jira_client.search(project=project, status=status, limit=limit)
    if not rows:
        return "No tickets matched."
    return "\\n".join(f"{r.key} | {r.status} | {r.summary}" for r in rows)


agent = create_agent(
    model="anthropic:claude-opus-5-5",
    tools=[search_tickets],
    system_prompt="You are a concise assistant. Use tools rather than guessing.",
)

result = agent.invoke({"messages": [{"role": "user", "content": "Open tickets in OPS?"}]})
print(result["messages"][-1].content)`,
            notes: [
              [1, 2, 'The whole harness in two imports', '<code>create_agent</code> is the loop driver, tool dispatch, message state and stop condition. <code>@tool</code> turns a function into a tool definition the model can see.'],
              [7, 10, 'The schema is the contract', 'A Pydantic model gives the tool typed arguments. <code>Literal</code> limits <code>status</code> to three values and <code>le=100</code> caps <code>limit</code>. The model will invent plausible-but-wrong arguments; the schema rejects them before your code runs.'],
              [13, 14, 'Register the tool', '<code>args_schema</code> links the schema. The function name becomes the tool name the model calls — pick a name that says what it does and whether it writes.'],
              [15, 20, 'The docstring is the prompt', 'The model routes on this text. It says <b>when</b> to use the tool, what it <b>returns</b>, and that it <b>does not modify</b> anything. Weak docstrings are the number one cause of wrong tool choice.'],
              [21, 24, 'Return text the model can read', 'A compact string, one line per row, with a sensible empty-case message. Never dump a raw object; never return unbounded rows — <code>limit</code> protects the context window.'],
              [27, 31, 'Build the agent', 'The model string is <code>provider:model</code>. The system prompt sets the role and the tool policy. There is no loop code here — LangChain owns it.'],
              [33, 34, 'State in, state out', 'You pass <code>{"messages": [...]}</code> and get the full message list back. The last message is the final answer; the tool call and its result are in the list too.'],
            ],
          } },
        },
        {
          h: 'Tools: the rules that actually matter',
          p: '<table class="cmp-table"><tr><th>Rule</th><th>Why</th></tr><tr><td>Docstring says <b>when to use it</b>, not just what it does</td><td>The model routes on this text</td></tr><tr><td>Return a <b>string or JSON the model can read</b>, never a raw object dump</td><td>Junk in the tool result poisons the next turn</td></tr><tr><td><b>Cap output size</b> (limit rows, truncate blobs)</td><td>One <code>SELECT *</code> can eat the context window</td></tr><tr><td>Catch exceptions and <b>return the error as text</b></td><td>A raised exception kills the run; a returned error lets the model retry</td></tr><tr><td>Name the side effect in the name: <code>draft_email</code> vs <code>send_email</code></td><td>Makes the dangerous ones obvious to you <i>and</i> the model</td></tr><tr><td>Fewer, sharper tools beat many overlapping ones</td><td>Tool confusion is the number one quality bug</td></tr></table>',
          code: `@tool
def read_file(path: str) -> str:
    """Read a UTF-8 text file from the project folder.

    Use when you know the exact path. Use search_files first if you don't.
    Returns at most 200 lines, numbered. Returns an error message if the
    file is missing, binary, or outside the project folder.
    """
    try:
        p = (PROJECT / path).resolve()
        if PROJECT not in p.parents:
            return "Error: path is outside the project folder."
        lines = p.read_text("utf-8").splitlines()[:200]
        return "\\n".join(f"{i+1}: {l}" for i, l in enumerate(lines))
    except FileNotFoundError:
        return f"Error: no file at {path}. Try search_files."
    except UnicodeDecodeError:
        return "Error: binary file, cannot show as text."`,
          lang: 'py',
          widget: { id: 'tool-pick', title: '🎯 Does your description route correctly?', try: 'compare a weak and a strong description and watch which tool the model picks.' },
        },
        {
          h: 'Memory across turns: checkpointer + thread id',
          p: '<p>The agent is <b>stateless</b> (it remembers nothing between calls) unless you give it a <b>checkpointer</b> (something that saves the message list after each step) and a <b>thread id</b> (which conversation to load). With both, the second call sees the first.</p>',
          code: `from langgraph.checkpoint.memory import InMemorySaver

agent = create_agent(
    model="anthropic:claude-opus-5-5",
    tools=[search_tickets],
    checkpointer=InMemorySaver(),        # swap for SqliteSaver / PostgresSaver in prod
)

config = {"configurable": {"thread_id": "himanshu-session-1"}}

agent.invoke({"messages": [{"role": "user", "content": "Open tickets in OPS?"}]}, config)
agent.invoke({"messages": [{"role": "user", "content": "Which are blocked?"}]}, config)
# the second call sees the first — same thread_id`,
          lang: 'py',
          tip: '<table class="cmp-table"><tr><th>Memory type</th><th>Where it lives</th><th>How</th></tr><tr><td><b>Short-term</b> (this conversation)</td><td><code>AgentState.messages</code></td><td>checkpointer + <code>thread_id</code></td></tr><tr><td><b>Long-term</b> (across conversations)</td><td>Your DB, files or vector store</td><td>A <code>save_note</code> / <code>search_notes</code> tool, or a LangGraph store — see <a href="#/learn/long-term-memory">Long-term memory</a></td></tr></table><p><b>Persistence is not a memory strategy.</b> A checkpointer replays the whole message list every turn. Long threads still die of context bloat — add summarisation (next lesson) before that happens, not after.</p>',
        },
        {
          h: 'Structured output: when a system reads the answer',
          p: '<p>When the answer feeds a queue, a ticket or a spreadsheet rather than a human, force a schema with <code>response_format</code>. You get a typed object, no regex.</p>',
          code: `from typing import Literal
from pydantic import BaseModel, Field


class TicketTriage(BaseModel):
    key: str
    severity: Literal["low", "medium", "high", "critical"]
    owner_suggestion: str
    rationale: str = Field(description="One sentence, max 30 words")


agent = create_agent(
    model="anthropic:claude-opus-5-5",
    tools=[search_tickets],
    response_format=TicketTriage,
)

result = agent.invoke({"messages": [{"role": "user", "content": "Triage OPS-412"}]})
triage: TicketTriage = result["structured_response"]
print(triage.severity, triage.owner_suggestion)`,
          lang: 'py',
          out: `high Platform team (on-call: Ana)`,
          tip: 'This is the single highest-leverage feature for <b>work</b> use cases: it turns agent output into something you can put straight into a system. Pair it with a human review step until your evals say the severity field is reliable.',
        },
        {
          h: 'What LangChain is doing for you',
          p: '<p>Map it onto the <a href="#/learn/harness-anatomy">harness anatomy</a>:</p><table class="cmp-table"><tr><th>Harness part</th><th>Owned by</th></tr><tr><td>Loop driver</td><td>LangChain</td></tr><tr><td>Tool registry and dispatch</td><td>LangChain (from your <code>@tool</code> functions)</td></tr><tr><td>Message state</td><td>LangChain (<code>AgentState.messages</code>)</td></tr><tr><td>Stop condition (model stops calling tools)</td><td>LangChain</td></tr><tr><td>Step cap, spend cap, timeout</td><td><b>You</b> — middleware</td></tr><tr><td>Permission gate</td><td><b>You</b> — <code>HumanInTheLoopMiddleware</code></td></tr><tr><td>Context compaction</td><td><b>You</b> — <code>SummarizationMiddleware</code></td></tr><tr><td>Tool output truncation, error-as-text</td><td><b>You</b> — inside each tool</td></tr><tr><td>Sandbox, egress</td><td><b>You</b> — outside the framework entirely</td></tr></table><p>The next lesson covers the “you” rows.</p>',
        },
      ],
      gotchas: [
        'The agent ignores a tool → the docstring is weak, or two tools overlap. Rewrite the description first; it is cheaper than any other fix.',
        'Second turn “forgets” everything → no checkpointer, or a new <code>thread_id</code> on each call.',
        'Works locally, flaky in production → <code>InMemorySaver</code> in a multi-worker deployment. Use a durable checkpointer (SQLite, Postgres).',
        'Costs balloon on long threads → the full history is resent every turn and nothing summarises it.',
        'A tool that <code>raise</code>s kills the run. Return the error as a string so the model can retry or route around it.',
        'Never put an API key in the system prompt or a tool argument. The model will happily echo it into a log.',
      ],
      tryit: [
        { task: 'Rebuild your hand-rolled loop with <code>create_agent</code>: same two tools, same system prompt. Note what code disappeared.', hint: 'The while loop, the message appending and the tool dispatch all go.', sol: `from langchain.agents import create_agent
from langchain.tools import tool

@tool
def list_files(folder: str = ".") -> str:
    """List files in a folder of the project. Use before read_file when you don't know the path."""
    import os
    return "\\n".join(sorted(os.listdir(folder))[:200])

@tool
def read_file(path: str) -> str:
    """Read a UTF-8 text file (first 200 lines). Returns an error string if missing."""
    try:
        return "\\n".join(open(path, encoding="utf-8").read().splitlines()[:200])
    except Exception as e:
        return f"Error: {type(e).__name__}: {e}"

agent = create_agent(model="anthropic:claude-opus-5-5", tools=[list_files, read_file],
                     system_prompt="Answer questions about this folder. Read files before answering.")
print(agent.invoke({"messages": [{"role": "user", "content": "What does main.py do?"}]})["messages"][-1].content)` },
        { task: 'Add an <code>InMemorySaver</code> checkpointer and hold a 5-turn conversation with one <code>thread_id</code>. Then start a second thread and confirm it knows nothing.', sol: `from langgraph.checkpoint.memory import InMemorySaver
agent = create_agent(model="anthropic:claude-opus-5-5", tools=[list_files, read_file], checkpointer=InMemorySaver())
a = {"configurable": {"thread_id": "a"}}
for q in ["List the files.", "Open the biggest one.", "Summarise it.", "What was the first file?", "Thanks."]:
    print(agent.invoke({"messages": [{"role": "user", "content": q}]}, a)["messages"][-1].content)
b = {"configurable": {"thread_id": "b"}}
print(agent.invoke({"messages": [{"role": "user", "content": "What did we discuss?"}]}, b)["messages"][-1].content)
# thread b has no history` },
        { task: 'Give the agent a <code>response_format</code> that returns <code>{ files: list[str], summary: str }</code> and print the typed object.', sol: `from pydantic import BaseModel

class FolderReport(BaseModel):
    files: list[str]
    summary: str

agent = create_agent(model="anthropic:claude-opus-5-5", tools=[list_files, read_file], response_format=FolderReport)
r = agent.invoke({"messages": [{"role": "user", "content": "Describe this folder."}]})
report: FolderReport = r["structured_response"]
print(report.files, report.summary)` },
      ],
      quiz: [
        { q: 'In LangChain, what does the model read to decide whether to call a tool?', opts: ['The function body', 'The tool’s docstring and argument schema', 'The file name', 'The return type only'], a: 1, why: 'The docstring is the tool description; the schema is the contract. The model never sees your implementation.' },
        { q: 'What is the shape of the state you pass to <code>agent.invoke</code>?', opts: ['A plain string', '<code>{"messages": [...]}</code>', 'A list of tool names', 'A Pydantic model'], a: 1, why: 'State is the message list in and out. The last message is the final answer.' },
        { q: 'The second turn of a conversation forgets the first. Most likely cause?', opts: ['The model is too small', 'No checkpointer, or a different <code>thread_id</code>', 'The tool raised an exception', 'Structured output is enabled'], a: 1, why: 'Without a checkpointer and a stable thread id the agent is stateless.' },
        { q: 'A tool returns a Python object with 10,000 rows. What happens?', opts: ['LangChain pages it automatically', 'It poisons the context: cap rows and return readable text instead', 'The model ignores it', 'It is cached'], a: 1, why: 'Tool output goes straight into the context window. Cap it and return text the model can read.' },
        { q: 'Why does <code>response_format</code> matter for work use cases?', opts: ['It makes the model faster', 'It turns the answer into a typed object you can put into a queue or ticket without regex', 'It is required by LangGraph', 'It disables tools'], a: 1, why: 'Structured output makes agent output safe to feed into real systems.' },
        { q: 'What changes when you swap <code>anthropic:claude-opus-5-5</code> for <code>ollama:llama3.1</code>?', opts: ['You must rewrite the tools', 'Only the model string — the rest of the code is unchanged', 'The checkpointer breaks', 'Structured output stops working'], a: 1, why: 'Provider portability through the provider:model string is the main reason to use the framework.' },
      ],
      keywords: ['create_agent', '@tool', 'args_schema', 'docstring', 'checkpointer', 'thread_id', 'InMemorySaver', 'response_format', 'structured_response', 'provider:model'],
      docs: [
        ['LangChain documentation', 'https://docs.langchain.com/'],
      ],
      related: ['frameworks-overview', 'tool-registry', 'tool-design', 'long-term-memory', 'langchain-middleware'],
    },

    // ───────────────────────────── langchain-middleware ─────────────────────────────
    {
      id: 'langchain-middleware',
      stage: 'frame',
      level: 3,
      e: '🧅',
      title: 'Middleware, streaming, RAG and the production checklist',
      one: '<b>Middleware</b> is code that wraps the loop at fixed points: before the model call, around each tool call, after the model. It is where step caps, approval gates, redaction, retries and summarisation live — the harness work the framework cannot guess for you.',
      why: 'Two teams run the same model with the same tools. One agent loops forever, leaks emails to the provider and surprises finance with the bill. The other stops at 12 steps, redacts personal data (PII), asks before sending and summarises long threads. The difference is a list of middleware. This lesson turns a demo into something you can leave running.',
      remember: 'If you find yourself forking create_agent, you wanted a middleware — or LangGraph.',
      analogy: { e: '🛂', t: 'An airport. The plane (model) flies; it does not check passports. Security, passport control, baggage limits and the gate agent are layers around the flight. Each layer has one job and a fixed place in the sequence. Middleware is the same: fixed hooks around the model call and around each tool call, each doing one thing.' },
      sections: [
        {
          h: 'The built-in middleware',
          p: '<p>Middleware wraps the loop. This is the v1 headline feature and the reason <code>create_agent</code> replaced <code>AgentExecutor</code>.</p><table class="cmp-table"><tr><th>Middleware</th><th>Solves</th></tr><tr><td><code>SummarizationMiddleware</code></td><td>Context bloat on long runs — compacts old turns automatically</td></tr><tr><td><code>HumanInTheLoopMiddleware</code></td><td>Pauses before named tools and waits for approval. <b>Use it for every write tool.</b></td></tr><tr><td><code>PIIMiddleware</code></td><td>Redacts emails, phones and similar before they reach the provider</td></tr><tr><td><code>ModelRetryMiddleware</code> / <code>ToolRetryMiddleware</code></td><td>Transient API and tool failures</td></tr></table>',
          code: `from langchain.agents import create_agent
from langchain.agents.middleware import (
    SummarizationMiddleware,
    HumanInTheLoopMiddleware,
    PIIMiddleware,
    ModelRetryMiddleware,
    ToolRetryMiddleware,
)

agent = create_agent(
    model="anthropic:claude-opus-5-5",
    tools=[search_tickets, draft_email, send_email],
    middleware=[
        SummarizationMiddleware(max_tokens_before_summary=60_000),
        PIIMiddleware("email"),
        ModelRetryMiddleware(max_retries=3),
        ToolRetryMiddleware(max_retries=2),
        HumanInTheLoopMiddleware(interrupt_on={"send_email": True}),
    ],
)`,
          lang: 'py',
          tip: '<code>HumanInTheLoopMiddleware</code> uses a LangGraph <b>interrupt</b>: the run pauses, the state is checkpointed, and your code resumes it with an approve or reject. So it needs a checkpointer and a <code>thread_id</code> to work.',
          widget: { id: 'middleware-stack', title: '🧅 Where each hook runs', try: 'toggle middleware on and off and see which failure each one catches.' },
        },
        {
          h: 'Custom middleware: the hooks',
          p: '<p>Subclass <code>AgentMiddleware</code> and override the hook you need: <code>before_agent</code>, <code>before_model</code>, <code>wrap_model_call</code>, <code>wrap_tool_call</code>, <code>after_model</code>, <code>after_agent</code>. Two you will write in week one:</p>',
          code: `import logging
from langchain.agents.middleware import AgentMiddleware

logger = logging.getLogger("agent")


class StepCap(AgentMiddleware):
    """Hard stop after N model calls — the runaway-loop guard."""

    def __init__(self, max_steps: int = 12):
        self.max_steps = max_steps
        self.calls = 0

    def before_model(self, state, runtime):
        self.calls += 1
        if self.calls > self.max_steps:
            return {
                "messages": [
                    {"role": "assistant",
                     "content": "Step limit reached — stopping and reporting progress."}
                ],
                "jump_to": "end",
            }
        return None


class AuditLog(AgentMiddleware):
    """One log line per tool call, with arguments — your audit trail."""

    def wrap_tool_call(self, request, handler):
        logger.info("tool=%s args=%s", request.tool_call["name"], request.tool_call["args"])
        result = handler(request)
        logger.info("tool=%s ok", request.tool_call["name"])
        return result


agent = create_agent(
    model="anthropic:claude-opus-5-5",
    tools=[search_tickets],
    middleware=[StepCap(12), AuditLog()],
)`,
          lang: 'py',
          tip: '<b>Where your harness work goes:</b> step caps, spend caps, audit logging, permission checks, redaction and compaction are all middleware. The <code>wrap_*</code> hooks can also <i>change</i> the request or result — truncate a tool output, add a cache marker, retry with a different argument.',
        },
        {
          h: 'Streaming: an agent that feels alive',
          p: '<p>Use <code>agent.stream</code> instead of <code>invoke</code>. <code>stream_mode="values"</code> gives the full state after each step. <code>"updates"</code> gives only the changes (deltas), which is what you want for a live “searching tickets…” display.</p>',
          code: `for chunk in agent.stream(
    {"messages": [{"role": "user", "content": "Summarise OPS blockers"}]},
    config,
    stream_mode="values",      # "values" = full state each step; "updates" = deltas
):
    chunk["messages"][-1].pretty_print()`,
          lang: 'py',
          tip: 'The difference between an agent that looks dead for 40 seconds and one that feels responsive is showing tool activity live. Users forgive slow; they do not forgive silent.',
        },
        {
          h: 'RAG, the un-magical way',
          p: '<p><b>Do not build “a RAG system”. Build an agent with a search tool.</b> The agent decides <i>whether</i> and <i>how often</i> to search, and can reformulate the query — which beats a fixed retrieve-then-answer chain on most real question sets.</p><p>Order of tools to try: <b>grep → SQL → embeddings</b>. Only reach for a vector store after plain search has actually failed you.</p>',
          code: `from langchain_voyageai import VoyageAIEmbeddings     # Anthropic has no embeddings API
from langchain_core.vectorstores import InMemoryVectorStore
from langchain.tools import tool

store = InMemoryVectorStore.from_texts(docs, embedding=VoyageAIEmbeddings(model="voyage-3"))


@tool
def search_docs(query: str) -> str:
    """Search internal documentation. Use for policy, process and how-to questions."""
    hits = store.similarity_search(query, k=4)
    return "\\n\\n---\\n\\n".join(
        f"[{h.metadata.get('source', '?')}]\\n{h.page_content}" for h in hits
    )


agent = create_agent(model="anthropic:claude-opus-5-5", tools=[search_docs])`,
          lang: 'py',
        },
        {
          h: 'Evals and observability',
          p: '<p>Fifteen cases in a file beat intuition. Assert on <b>tool choice</b> and <b>final content</b>, not exact wording. Run the file on every prompt or tool-description change — those are the edits that silently break routing.</p>',
          code: `{"input": "Open tickets in OPS?", "expect_tool": "search_tickets", "expect_contains": "OPS-"}
{"input": "What's 2+2?", "expect_tool": null, "expect_contains": "4"}
{"input": "Email Ana the blockers", "expect_tool": "draft_email", "expect_contains": "draft"}`,
          lang: 'jsonl',
          code2: `import json

def ran_tool(result, name):
    return any(getattr(m, "tool_calls", None) and any(c["name"] == name for c in m.tool_calls)
               for m in result["messages"])

for line in open("evals.jsonl"):
    case = json.loads(line)
    r = agent.invoke({"messages": [{"role": "user", "content": case["input"]}]})
    final = r["messages"][-1].content
    ok_tool = ran_tool(r, case["expect_tool"]) if case["expect_tool"] else True
    ok_text = case["expect_contains"].lower() in str(final).lower()
    print("PASS" if ok_tool and ok_text else "FAIL", case["input"])`,
          lang2: 'py',
          tip: '<b>LangSmith</b> (<code>export LANGSMITH_TRACING=true</code>, <code>LANGSMITH_API_KEY=…</code>) traces every step; it is the fastest way to see <i>why</i> a tool got picked. It is optional, and it ships your prompts and tool results to a third party — check that against your data policy first. See <a href="#/learn/evals">Evals</a> and <a href="#/learn/observability">Observability</a>.',
        },
        {
          h: 'Production checklist',
          p: '<ul><li>Step cap <b>and</b> wall-clock timeout on every run</li><li>Every write tool behind <code>HumanInTheLoopMiddleware</code> or an explicit permission check</li><li>Tool outputs truncated; no unbounded queries</li><li>Summarisation configured before threads get long</li><li>Durable checkpointer (Postgres, SQLite), not <code>InMemorySaver</code></li><li>API keys from env or a secret manager, never in the prompt or a tool argument</li><li>Untrusted content (tickets, emails, web pages) framed as <b>data, not instructions</b> — <a href="#/learn/prompt-injection">Prompt injection</a></li><li>Shell and file tools sandboxed — <a href="#/learn/build-sandbox">Build a sandbox</a></li><li>Outbound network restricted — <a href="#/learn/egress-control">Egress control</a></li><li>Eval file in the repo and run in CI</li><li>Token and cost logging per run</li></ul>',
        },
        {
          h: 'Gotchas table',
          p: '<table class="cmp-table"><tr><th>Gotcha</th><th>Fix</th></tr><tr><td>Tutorial imports <code>AgentExecutor</code> / <code>initialize_agent</code></td><td>Pre-v1. Use <code>create_agent</code>.</td></tr><tr><td>Agent ignores a tool</td><td>The docstring is weak, or two tools overlap. Rewrite the description first.</td></tr><tr><td>Costs balloon on long threads</td><td>No summarisation; full history resent every turn</td></tr><tr><td>Agent loops on a failing tool</td><td>Tool raises instead of returning an error string; no step cap</td></tr><tr><td>Second turn “forgets” everything</td><td>No checkpointer, or a new <code>thread_id</code> each call</td></tr><tr><td>Works locally, flaky in prod</td><td><code>InMemorySaver</code> in a multi-worker deployment</td></tr><tr><td>Fighting the loop with prompt hacks</td><td>You need LangGraph — <a href="#/learn/langgraph-basics">next lesson</a></td></tr></table>',
        },
      ],
      gotchas: [
        '<code>HumanInTheLoopMiddleware</code> needs a checkpointer and a <code>thread_id</code>; without them the interrupt has nowhere to save the paused run.',
        'A step cap that just stops is a truncated run. Inject a final assistant message (“stopping and reporting progress”) so the user gets a partial answer, not silence.',
        'Summarisation is lossy. Trigger it on a token threshold, never every step, and keep the original goal and the last few exchanges intact.',
        'PII middleware redacts before the provider sees the text — but your own logs may still contain the raw value. Redact there too.',
        'Tracing to a hosted service is a data-export decision, not a logging decision. Ask before you turn it on at work.',
      ],
      tryit: [
        { task: 'Write a <code>SpendCap</code> middleware that estimates cost from token usage after each model call and jumps to end when it passes a dollar limit.', hint: 'Use <code>after_model</code>; the last message usually carries <code>usage_metadata</code> with input and output tokens.', sol: `from langchain.agents.middleware import AgentMiddleware

IN, OUT = 4.00, 20.00   # $ per million tokens (claude-opus-5-5)

class SpendCap(AgentMiddleware):
    def __init__(self, max_usd=1.00):
        self.max_usd, self.usd = max_usd, 0.0

    def after_model(self, state, runtime):
        u = getattr(state["messages"][-1], "usage_metadata", None) or {}
        self.usd += (u.get("input_tokens", 0) * IN + u.get("output_tokens", 0) * OUT) / 1e6
        if self.usd >= self.max_usd:
            return {"messages": [{"role": "assistant", "content": f"Budget of \${self.max_usd} reached. Stopping."}],
                    "jump_to": "end"}
        return None` },
        { task: 'Put <code>HumanInTheLoopMiddleware</code> on <code>send_email</code>, run with a checkpointer, and resume the interrupted run with an approval.', sol: `from langgraph.types import Command
from langgraph.checkpoint.memory import InMemorySaver
from langchain.agents.middleware import HumanInTheLoopMiddleware

agent = create_agent(model="anthropic:claude-opus-5-5", tools=[draft_email, send_email],
                     middleware=[HumanInTheLoopMiddleware(interrupt_on={"send_email": True})],
                     checkpointer=InMemorySaver())
cfg = {"configurable": {"thread_id": "t1"}}
r = agent.invoke({"messages": [{"role": "user", "content": "Email Ana the OPS blockers"}]}, cfg)
print(r.get("__interrupt__"))           # the paused tool call, with its arguments
r = agent.invoke(Command(resume={"decisions": [{"type": "approve"}]}), cfg)
print(r["messages"][-1].content)` },
        { task: 'Write 10 eval cases for your file agent and a script that prints PASS/FAIL per case. Then change one tool docstring to be vague and watch which cases fail.', sol: `# evals.jsonl
{"input": "What files are here?", "expect_tool": "list_files", "expect_contains": "."}
{"input": "Show me main.py", "expect_tool": "read_file", "expect_contains": "def"}
{"input": "What is 3*7?", "expect_tool": null, "expect_contains": "21"}
# ... 7 more. Run the loop from section 5 and compare before/after the docstring change.`, lang: 'jsonl' },
      ],
      quiz: [
        { q: 'Which middleware should every write tool sit behind?', opts: ['<code>SummarizationMiddleware</code>', '<code>HumanInTheLoopMiddleware</code>', '<code>PIIMiddleware</code>', '<code>ToolRetryMiddleware</code>'], a: 1, why: 'It pauses before named tools and waits for approval — the permission gate in framework form.' },
        { q: 'Which hook would you use to log every tool call with its arguments?', opts: ['<code>before_agent</code>', '<code>after_model</code>', '<code>wrap_tool_call</code>', '<code>before_model</code>'], a: 2, why: 'wrap_tool_call sees the request, runs the handler and sees the result — the audit point.' },
        { q: 'What does a <code>StepCap</code> middleware return to stop the run cleanly?', opts: ['It raises an exception', 'A state update with a final assistant message and <code>"jump_to": "end"</code>', 'An empty dict', '<code>None</code>'], a: 1, why: 'Returning a message plus jump_to end gives the user a partial answer instead of a crash.' },
        { q: 'What is the recommended way to add RAG to an agent?', opts: ['A fixed retrieve-then-answer chain', 'A <code>search_docs</code> tool the agent decides when to call', 'A bigger system prompt with all the docs', 'A second agent'], a: 1, why: 'Retrieval as a tool lets the model decide whether and how often to search, and reformulate the query.' },
        { q: 'Why is turning on LangSmith tracing a policy decision?', opts: ['It is expensive', 'It ships prompts and tool results to a third party', 'It slows the agent down', 'It disables middleware'], a: 1, why: 'Tracing exports your data; check it against your data policy before enabling it at work.' },
        { q: 'What should evals assert on?', opts: ['Exact wording of the answer', 'Tool choice and that the final answer contains the key fact', 'Token count', 'Latency only'], a: 1, why: 'Exact wording is brittle; tool choice and key content catch the regressions that matter.' },
      ],
      keywords: ['middleware', 'AgentMiddleware', 'before_model', 'wrap_tool_call', 'jump_to', 'HumanInTheLoopMiddleware', 'SummarizationMiddleware', 'PIIMiddleware', 'stream_mode', 'interrupt', 'RAG', 'evals', 'LangSmith'],
      docs: [
        ['LangChain documentation', 'https://docs.langchain.com/'],
        ['LangGraph documentation', 'https://langchain-ai.github.io/langgraph/'],
      ],
      related: ['langchain-agent', 'stop-conditions', 'permission-gate', 'context-management', 'evals', 'langgraph-basics'],
    },

    // ───────────────────────────── langgraph-basics ─────────────────────────────
    {
      id: 'langgraph-basics',
      stage: 'frame',
      level: 3,
      e: '🕸️',
      title: 'LangGraph: when you need control flow back',
      one: 'LangGraph is a <b>state machine</b>: a typed <b>state</b> flows through <b>nodes</b> (your functions) along <b>edges</b> you define. Conditional edges branch, <code>interrupt()</code> pauses for a human, checkpointers let a run resume days later, and parallel branches fan out and merge.',
      why: 'Some tasks have a fixed shape: classify first, then route, then one of three playbooks, with a human sign-off before anything leaves. For those, a single model-driven loop starts fighting you. You add prompt rules (“always classify first!”) and the model follows them 90% of the time. LangGraph lets you make that order a fact of the code, not a request to the model.',
      remember: 'In LangGraph the model decides inside a node. You decide which node comes next.',
      analogy: { e: '🗺️', t: 'A board game with a fixed board. The dice (the model) decide what happens on each square, but the squares and the arrows between them are printed on the board. “Go to jail” is a conditional edge; “wait for the other player” is an interrupt; saving the game is a checkpoint.' },
      sections: [
        {
          h: 'The four ideas',
          p: '<table class="cmp-table"><tr><th>Idea</th><th>What it is</th><th>In code</th></tr><tr><td><b>State</b></td><td>A typed dict that every node reads and updates</td><td><code>class State(TypedDict): ...</code></td></tr><tr><td><b>Node</b></td><td>A plain function: takes state, returns the fields it changed</td><td><code>def classify(state) -> dict</code></td></tr><tr><td><b>Edge</b></td><td>Which node runs next. Fixed, or chosen by a function</td><td><code>add_edge</code>, <code>add_conditional_edges</code></td></tr><tr><td><b>Checkpointer</b></td><td>Saves the state after every node so a run can pause and resume</td><td><code>compile(checkpointer=...)</code></td></tr></table><p><b>Messages in state:</b> for chat-shaped state, <code>messages: Annotated[list, add_messages]</code> tells LangGraph to <i>append</i> new messages instead of replacing the list.</p>',
        },
        {
          h: 'Classify → route → three paths',
          p: '<p>A support triage flow. The first node classifies with the model; a <b>routing function</b> reads the result and names the next node; each path is a small node; everything ends at <code>END</code>.</p>',
          code: `from typing import Annotated, Literal, TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages
from langgraph.checkpoint.memory import InMemorySaver
from langchain.chat_models import init_chat_model

llm = init_chat_model("anthropic:claude-opus-5-5")


class State(TypedDict):
    messages: Annotated[list, add_messages]
    category: str
    draft: str


def classify(state: State) -> dict:
    ticket = state["messages"][-1].content
    out = llm.invoke(f"Classify this ticket as billing, bug or other. One word.\\n\\n{ticket}")
    return {"category": out.content.strip().lower()}


def route(state: State) -> Literal["billing", "bug", "other"]:
    return state["category"] if state["category"] in ("billing", "bug") else "other"


def billing(state: State) -> dict:
    return {"draft": "Hi — I've forwarded this to billing; expect a reply within one business day."}


def bug(state: State) -> dict:
    out = llm.invoke(f"Write 3 repro questions for this bug report:\\n{state['messages'][-1].content}")
    return {"draft": out.content}


def other(state: State) -> dict:
    return {"draft": "Thanks — a human will pick this up."}


g = StateGraph(State)
g.add_node("classify", classify)
g.add_node("billing", billing)
g.add_node("bug", bug)
g.add_node("other", other)
g.add_edge(START, "classify")
g.add_conditional_edges("classify", route)      # route() returns the next node's name
for n in ("billing", "bug", "other"):
    g.add_edge(n, END)

graph = g.compile(checkpointer=InMemorySaver())

cfg = {"configurable": {"thread_id": "ticket-412"}}
result = graph.invoke({"messages": [{"role": "user", "content": "App crashes when I upload a PNG"}]}, cfg)
print(result["category"], "->", result["draft"])`,
          lang: 'py',
          out: `bug -> 1. Which app version are you on? 2. Does it happen with every PNG or one file? 3. Can you share the file size and a screenshot of the error?`,
          tip: 'Notice that <b>classify is a prompt, not an agent</b>. Inside a node you use whatever tier fits: one model call, a tool-using <code>create_agent</code>, or plain Python. The graph is the workflow; the nodes are the work.',
          widget: { id: 'graph-run', title: '🕸️ Watch the graph run', try: 'send different tickets through the graph, then pause at the approval gate and resume.' },
        },
        {
          h: 'Human approval: interrupt() and resume',
          p: '<p>A node can call <code>interrupt()</code>. The run stops, the state is saved by the checkpointer, and <code>invoke</code> returns with an <code>__interrupt__</code> entry. Later — a second later or two days later — you resume with <code>Command(resume=...)</code> on the same <code>thread_id</code>, and the node continues with your answer.</p>',
          code: `from langgraph.types import interrupt, Command


def approve(state: State) -> dict:
    decision = interrupt({"question": "Send this reply?", "draft": state["draft"]})
    if decision == "yes":
        send_reply(state["draft"])
        return {"messages": [{"role": "assistant", "content": "Sent."}]}
    return {"messages": [{"role": "assistant", "content": "Not sent — edited draft needed."}]}


# wire it in: every path goes through approve before END
for n in ("billing", "bug", "other"):
    g.add_edge(n, "approve")
g.add_node("approve", approve)
g.add_edge("approve", END)
graph = g.compile(checkpointer=InMemorySaver())

cfg = {"configurable": {"thread_id": "ticket-412"}}
r = graph.invoke({"messages": [{"role": "user", "content": "App crashes on PNG upload"}]}, cfg)
print(r["__interrupt__"])                       # the question + draft, run paused

r = graph.invoke(Command(resume="yes"), cfg)    # minutes or days later, same thread_id
print(r["messages"][-1].content)`,
          lang: 'py',
          out: `[Interrupt(value={'question': 'Send this reply?', 'draft': '1. Which app version...'})]
Sent.`,
          tip: '<b>The node re-runs from its start on resume</b>, with <code>interrupt()</code> now returning your value. Keep anything before the <code>interrupt()</code> call cheap and side-effect free. In production use a durable checkpointer (<code>SqliteSaver</code>, <code>PostgresSaver</code>) so a restart does not lose the paused run.',
        },
        {
          h: 'Parallel fan-out, then merge',
          p: '<p>Several edges out of one node run those nodes <b>in parallel</b>; a node with several edges in waits for all of them. State fields that several branches write need a <b>reducer</b> (like <code>add_messages</code>, or <code>operator.add</code> for lists) so updates merge instead of overwrite.</p>',
          code: `import operator
from typing import Annotated, TypedDict
from langgraph.graph import StateGraph, START, END


class Research(TypedDict):
    question: str
    findings: Annotated[list[str], operator.add]    # reducer: branches append


def search_docs(state):  return {"findings": [f"docs: ... about {state['question']}"]}
def search_tickets(state): return {"findings": [f"tickets: ... about {state['question']}"]}
def search_web(state):   return {"findings": [f"web: ... about {state['question']}"]}
def merge(state):        return {"findings": ["SUMMARY of " + " | ".join(state["findings"])]}


g = StateGraph(Research)
for n, f in [("docs", search_docs), ("tickets", search_tickets), ("web", search_web), ("merge", merge)]:
    g.add_node(n, f)
for n in ("docs", "tickets", "web"):
    g.add_edge(START, n)          # fan out: three branches start together
    g.add_edge(n, "merge")        # fan in: merge waits for all three
g.add_edge("merge", END)

print(g.compile().invoke({"question": "PNG upload crash", "findings": []})["findings"][-1])`,
          lang: 'py',
        },
        {
          h: 'Retry one stage, not the whole loop',
          p: '<p>A conditional edge can point <b>back</b> to an earlier node. That gives you a controlled cycle: check the draft, and if it fails a rule, send it back to the writer — up to N times, counted in state.</p>',
          code: `class Draft(TypedDict):
    text: str
    attempts: int
    ok: bool


def write(state):  return {"text": llm.invoke("Write a 2-line reply ...").content, "attempts": state.get("attempts", 0) + 1}
def check(state):  return {"ok": len(state["text"]) < 300 and "sorry" in state["text"].lower()}


def after_check(state) -> Literal["write", "done"]:
    if state["ok"] or state["attempts"] >= 3:
        return "done"
    return "write"                    # cycle back to the writer only


g = StateGraph(Draft)
g.add_node("write", write)
g.add_node("check", check)
g.add_node("done", lambda s: {})
g.add_edge(START, "write")
g.add_edge("write", "check")
g.add_conditional_edges("check", after_check)
g.add_edge("done", END)`,
          lang: 'py',
          tip: '<b>Always cap the cycle</b> with a counter in state. A graph with an uncounted cycle is the same runaway loop you came here to avoid — just drawn nicely. LangGraph also has a <code>recursion_limit</code> in the config as a last line of defence.',
        },
        {
          h: 'When NOT to use LangGraph',
          p: '<ul><li><b>The steps are not known in advance.</b> If the model genuinely has to explore, a graph with one big “agent” node is just <code>create_agent</code> with extra ceremony.</li><li><b>“One agent per role”</b> modelled on an org chart. Nodes should separate <i>contexts</i> or <i>control flow</i>, not job titles.</li><li><b>Two API calls glued together.</b> That is a script. A graph adds a runtime and a checkpoint for nothing.</li><li><b>As a safety mechanism.</b> A graph does not sandbox code, control egress or validate tool arguments. Those are still the harness’s job — see the <a href="#/learn/sandboxing">safety stage</a>.</li></ul>',
        },
      ],
      gotchas: [
        'Without a <b>reducer</b> on a state field, parallel branches that write the same field overwrite each other and LangGraph raises an error. Use <code>Annotated[list, operator.add]</code> or <code>add_messages</code>.',
        'A node resumed after <code>interrupt()</code> re-runs from its start. Side effects before the interrupt call will happen twice.',
        'A cycle without a counter in state is an infinite loop. Count attempts; set a <code>recursion_limit</code> in the config too.',
        'Your routing function must return a node name (or a <code>Literal</code> of names). A typo there is a runtime error that only appears on that path.',
        '<code>InMemorySaver</code> forgets on restart. Any run that pauses for a human must use a durable checkpointer.',
        'Putting the whole task into one “agent” node means you have rebuilt <code>create_agent</code> with more code. Use the graph only for the parts that need fixed structure.',
      ],
      tryit: [
        { task: 'Build the classify → route → three paths graph for your own domain (expense claims, PRs, support tickets). Print the category and the draft for three different inputs.', sol: `# Reuse section 2. Change the three categories and the three path nodes.
# For example PRs: "docs", "bugfix", "feature" -> auto-approve docs, request tests for bugfix,
# ask for a design note for feature. Run three PR descriptions through it.` },
        { task: 'Add an <code>approve</code> node with <code>interrupt()</code> before anything is sent. Run it, inspect <code>__interrupt__</code>, then resume with <code>Command(resume="no")</code>.', sol: `from langgraph.types import interrupt, Command
def approve(state):
    d = interrupt({"draft": state["draft"]})
    return {"messages": [{"role": "assistant", "content": "Sent." if d == "yes" else "Held for edit."}]}
# wire: path nodes -> approve -> END ; compile with a checkpointer
r = graph.invoke({"messages": [{"role": "user", "content": "..."}]}, cfg)
print(r["__interrupt__"])
r = graph.invoke(Command(resume="no"), cfg)
print(r["messages"][-1].content)      # Held for edit.` },
        { task: 'Fan out to three fake search nodes in parallel and merge their findings. Then remove the reducer and observe the error.', hint: 'The reducer is the <code>Annotated[list[str], operator.add]</code> on <code>findings</code>.', sol: `# Reuse section 4. Change
#   findings: Annotated[list[str], operator.add]
# to
#   findings: list[str]
# and run again: LangGraph raises InvalidUpdateError because three branches wrote one key in one step.` },
        { task: 'Add a write → check → write cycle capped at 3 attempts. Print how many attempts a deliberately strict check needs.', sol: `# Reuse section 5. Make check() return ok=False always, run, and print result["attempts"]  -> 3
# Then set the config recursion_limit to 4 and see the graph stop even without the counter.
graph.invoke({"text": "", "attempts": 0, "ok": False}, {"recursion_limit": 4})` },
      ],
      quiz: [
        { q: 'In LangGraph, who decides which node runs next?', opts: ['The model, always', 'Your edges and routing functions; the model decides only inside a node', 'The checkpointer', 'A random scheduler'], a: 1, why: 'The graph is the control flow you own. Model calls happen inside nodes.' },
        { q: 'What does a node function return?', opts: ['The whole new state', 'Only the state fields it changed', 'A string', 'The next node name'], a: 1, why: 'Nodes return partial updates; LangGraph merges them into the state (using reducers where defined).' },
        { q: 'What happens when a node calls <code>interrupt()</code>?', opts: ['The run crashes', 'The run pauses, state is checkpointed, and you later resume with <code>Command(resume=...)</code> on the same thread', 'The model is asked to continue', 'The graph restarts from START'], a: 1, why: 'Interrupt is the human-in-the-loop mechanism; it depends on a checkpointer and a thread_id.' },
        { q: 'Three parallel branches each append to <code>findings</code>. What must the state declare?', opts: ['Nothing special', 'A reducer such as <code>Annotated[list, operator.add]</code>', 'A lock', 'A separate graph per branch'], a: 1, why: 'Without a reducer, concurrent writes to one key overwrite each other and LangGraph raises an error.' },
        { q: 'How do you retry only the “write” stage when a check fails?', opts: ['Restart the whole graph', 'A conditional edge from “check” back to “write”, with an attempt counter in state', 'Call the model twice', 'Use a bigger model'], a: 1, why: 'Controlled cycles are a core reason to use LangGraph — but always cap them.' },
        { q: 'Which is a reason NOT to use LangGraph?', opts: ['You need a human approval mid-run', 'You need parallel fan-out and merge', 'The steps cannot be known in advance and the model must explore', 'You need a fixed sequence with branches'], a: 2, why: 'Open-ended exploration is the single-loop case; a graph with one big agent node is create_agent with extra ceremony.' },
      ],
      keywords: ['StateGraph', 'TypedDict', 'node', 'edge', 'add_conditional_edges', 'START', 'END', 'checkpointer', 'thread_id', 'interrupt', 'Command', 'reducer', 'add_messages', 'fan-out', 'recursion_limit'],
      docs: [
        ['LangGraph documentation', 'https://langchain-ai.github.io/langgraph/'],
        ['LangChain documentation', 'https://docs.langchain.com/'],
      ],
      related: ['frameworks-overview', 'langchain-middleware', 'permission-gate', 'multi-agent', 'sub-agents-testing', 'three-tiers'],
    },

  ]);
})(window.SD);
