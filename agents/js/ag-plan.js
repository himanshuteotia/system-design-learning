// AI Agents study plan: how to learn, the lab setup, an 11-week path, projects, milestones, resources.
(function (SD) {
  'use strict';
  SD.agPlan = {
    intro: 'You don’t learn agents by reading about frameworks. You learn them by writing the loop yourself, watching it fail, and adding one piece of harness at a time. Every lesson here has runnable Python, a playground and a quiz. The order matters: the loop first (so nothing is magic later), then safety (before anything can write), then frameworks (so you know what they hide), then shipping it at work. At about one hour a day you go from “what is an agent?” to a draft-and-approve agent on a real internal system in eight weeks. Weeks 9–11 are the optional deep dive: harness engineering for people who will run agents in production.',

    loop: [
      ['📖', 'Read the lesson', 'Read the plain-English explanation and the “why”. Aim to understand the mechanism, not memorise the API.'],
      ['🎮', 'Play first', 'Open the playground and predict what the harness will do before you click. Being wrong is the lesson.'],
      ['⌨️', 'Type the code', 'Type (don’t paste) the examples into your harness file and run them against a real tool. Change one thing and run again.'],
      ['📝', 'Trace it', 'Watch the run’s JSONL trace scroll past. If you can’t explain a line, you found your next question.'],
      ['🧑‍💻', 'Do the exercises', 'Try them before opening the solution. Each one adds a piece to the harness you keep for the whole course.'],
      ['🔁', 'Quiz + revisit', 'Get every quiz answer right to auto-complete the lesson. Come back through Practice a few days later.'],
    ],

    lab: [
      'Install Python 3.12+ and the SDK: <code>pip install -U anthropic pydantic</code>. Set <code>ANTHROPIC_API_KEY</code> (or run <code>ant auth login</code>). Put a <b>spend cap on the key</b> in the console before anything else.',
      'Make a <code>~/agent-lab</code> folder with one file you grow for the whole course: <code>harness.py</code>. Keep <code>runs/</code> next to it for traces and <code>evals.jsonl</code> for cases.',
      'Install Docker Desktop (or Podman). You will build the sandbox image in week 4 and never run agent-written code outside it again.',
      'Pick one <b>read-only</b> internal data source you use every week (Jira, a database replica, a docs folder, an API). Get a scoped read-only token for it, separate from your own login.',
      'Install Claude Code and run it on a real repo once. Watch the tool calls it makes — it is the reference implementation of a good harness.',
      'Keep an “agent surprises” notes file. Every time the model picks a tool you didn’t expect or the harness does something odd, write one line about why. Re-read it weekly.',
    ],

    weeks: [
      { when: 'Week 1', title: 'Foundations', goal: 'You can explain the loop, the three tiers, and what tool calling actually sends over the wire — without notes.',
        lessons: ['what-is-agent', 'three-tiers', 'workflow-patterns', 'tool-calling', 'context-memory', 'where-agents-pay-off'],
        build: 'Call the API with <code>curl</code>, then with the SDK. Define one tool (<code>get_weather</code>), handle the <code>tool_use</code> block by hand, send the <code>tool_result</code> back. Add a second tool so the model has to choose.' },
      { when: 'Week 2', title: 'The harness, passes 1–3', goal: 'A 60-line loop with a validated tool registry where errors are feedback, not crashes.',
        lessons: ['harness-anatomy', 'loop-by-hand', 'tool-registry', 'errors-as-feedback'],
        build: 'A <b>personal file agent</b>: <code>list_files</code>, <code>read_file</code>, <code>search_files</code> over one folder on your laptop. Make it survive a wrong path and a 5 MB file.' },
      { when: 'Week 3', title: 'The harness, passes 4–7', goal: 'Your harness has all four stop conditions, a JSONL trace per run, a permission gate and a compaction strategy.',
        lessons: ['stop-conditions', 'observability', 'permission-gate', 'context-management', 'long-term-memory', 'sub-agents-testing'],
        build: 'Your own ~200-line harness with <code>Budget</code>, <code>trace()</code>, <code>permitted()</code> and <code>compact()</code>. Replay a saved trace without calling the model. Write the 9 harness tests with fake tools.' },
      { when: 'Week 4', title: 'Sandbox & security', goal: 'Agent-written code runs only in a container with no network; you can name the three sources of danger and the five dimensions you control.',
        lessons: ['prompt-injection', 'sandboxing', 'build-sandbox', 'egress-control', 'git-worktrees'],
        build: 'Build the Docker sandbox, wire it in as <code>run_python</code>, and run all escape and egress tests — every one must fail. Then plant an injected instruction in a file and watch your agent <i>not</i> follow it.' },
      { when: 'Week 5', title: 'Frameworks', goal: 'You can rebuild your harness in LangChain in an afternoon, say what disappeared, and name the signal that means you need LangGraph.',
        lessons: ['frameworks-overview', 'agent-sdks', 'langchain-agent', 'langchain-middleware', 'langgraph-basics'],
        build: 'Port the file agent to <code>create_agent</code> with the same tools. Add a checkpointer and hold a 5-turn conversation. Put <code>HumanInTheLoopMiddleware</code> on one write tool. Then build one small LangGraph: classify → route → draft → interrupt → send.' },
      { when: 'Week 6', title: 'MCP', goal: 'Your tools are an MCP server that Claude Desktop, Claude Code and Cursor can all use.',
        lessons: ['what-is-mcp', 'build-mcp-server', 'mcp-case-study'],
        build: 'Expose your harness tools as an MCP server over stdio. Register it in Claude Code with <code>claude mcp add</code> and use it from there. Inspect it with the MCP Inspector. Read the Insta Product Studio case study and find the job-id pattern in it.' },
      { when: 'Week 7', title: 'Ship it: tools, evals, cost', goal: 'Every tool description says when and when not; 15 eval cases run on every change; you know what a run costs before you start it.',
        lessons: ['tool-design', 'evals', 'cost-latency'],
        build: 'Rewrite every tool description against the weak/strong table. Write <code>evals.jsonl</code> from real questions and a runner that prints pass rate and cost. Turn on prompt caching and prove <code>cache_read_input_tokens</code> &gt; 0 on step 2.' },
      { when: 'Week 8', title: 'Agents at work + capstone', goal: 'You know when a second agent earns its place and how a run survives in production (queue, retries, kill switch). The capstone: a draft-and-approve agent on one internal system, with the guardrails checklist ticked and a number for minutes saved.',
        lessons: ['multi-agent', 'deploy-agent', 'agents-at-work'],
        build: 'The <b>capstone</b>: a read-only agent over your chosen internal API, plus <code>draft_*</code> tools whose output lands where the team already works (a draft ticket, reply or PR). Three users, one week, an eval that grows from their questions, and the guardrails checklist as a one-page doc.' },
      { when: 'Week 9', title: 'Deep harness I: the request, the cache, the history', goal: 'You can say byte for byte what the model receives, keep the cache hit rate above 70%, and never edit history in a way the API rejects.',
        lessons: ['request-anatomy', 'cache-aware-harness', 'append-only-history', 'streaming-harness'],
        build: 'Instrument your harness: log <code>cache_read_input_tokens</code> per step, find and remove every silent cache invalidator, and switch to streaming with <code>input_json_delta</code> accumulation so big tool inputs show progress.' },
      { when: 'Week 10', title: 'Deep harness II: parallel tools, policy, hooks, errors', goal: 'Parallel tool calls run concurrently and come back in one message; a rules file decides allow/ask/deny; hooks enforce what prompts cannot; every error has a retry policy.',
        lessons: ['parallel-tools', 'policy-engine', 'hooks', 'error-taxonomy'],
        build: 'Add <code>asyncio.gather</code> dispatch with parallel-safe flags, a <code>Tool(pattern)</code> policy evaluator with deny-wins, PreToolUse/PostToolUse hook lists, and a retry table with backoff + jitter and a per-tool circuit breaker.' },
      { when: 'Week 11', title: 'Deep harness III: state, coding agent, metrics', goal: 'A run survives a crash, waits a week for approval, replays for free — and you can prove a harness change helped with numbers.',
        lessons: ['run-state-machine', 'coding-harness', 'claude-code-harness', 'harness-metrics'],
        build: 'Checkpoints after every step with the pending-tool rule; a <code>Replayer</code> plus three golden traces in CI; the read/edit/bash trio with staleness checks and a test-loop cap; <code>metrics.py</code> comparing v1 and v2 on the same traces.' },
    ],

    projects: [
      ['📁 Personal file agent', 'Ask questions about a folder on your laptop. Tools: list, read, search. Zero risk; teaches the loop, truncation and tool descriptions. Build it in week 2 and keep it as your test bed.', ['tool calling', 'the loop', 'truncation', 'step cap']],
      ['🎫 Read-only work agent', 'Point it at one internal read endpoint: “summarise every ticket assigned to me this sprint and flag blockers.” Scoped read-only credentials, full trace, evals from real questions.', ['least privilege', 'trace', 'evals', 'output caps']],
      ['✍️ Draft-and-approve agent', 'It writes the artifact — email, report, PR, ticket — and a human presses send. This is where real time savings start, with the risk still at zero.', ['permission gate', 'structured output', 'draft_* tools', 'human-in-the-loop']],
      ['🐍 Code-running agent in a sandbox', 'A data-munging agent whose generated Python runs in your Docker sandbox with <code>--network=none</code>. Pre-bake deps, cap output, test the escapes in CI.', ['sandbox', 'egress control', 'run_python', 'escape tests']],
    ],

    milestones: [
      ['Foundations (week 1–3)', [
        'Draw the loop from memory and say what each of model, harness, tools and stop condition does.',
        'Explain why a tool description is a prompt, and rewrite a weak one.',
        'Build a loop by hand that appends assistant content verbatim and sends all tool results in one message.',
        'List all four stop conditions and say what each one catches.',
        'Read a JSONL trace and find the step where quality collapsed.',
      ]],
      ['Safe & framework-literate (week 4–6)', [
        'Name the combination that bites: untrusted input + write tools + egress — and remove one of them.',
        'Write the <code>docker run</code> command for a sandbox and explain every flag.',
        'Say why DNS and the cloud metadata endpoint must be blocked, not just HTTP.',
        'Rebuild your loop in LangChain and say which harness pieces became middleware.',
        'Expose a tool over MCP and use it from two different clients.',
      ]],
      ['Shipping (week 7–8)', [
        'Keep an eval file that runs in CI and fails the build on a regression.',
        'Estimate the cost of a 30-step run before running it, and cut it with caching and truncation.',
        'Choose the first project at work from the value/risk grid and defend the choice.',
        'Present the guardrails checklist to the owner of a system and get a yes.',
        'Ship a draft-and-approve agent to three colleagues and measure minutes saved.',
      ]],
      ['Harness engineer (week 9–11)', [
        'Draw the exact order of what the model receives (tools → system → messages) and point at the cache breakpoints.',
        'Explain why the history must be append-only, what a thinking block round trip is, and which edits the API rejects.',
        'Run four tool calls in parallel, return them in one message, and say which tools may never run in parallel.',
        'Write a deny-wins policy file and a PreToolUse hook that blocks secrets — and show that neither depends on the model obeying.',
        'Resume a crashed run safely, replay a golden trace with zero API calls, and show a metrics table that proves a change helped.',
      ]],
    ],

    tips: [
      '<b>Build it in passes.</b> Each harness lesson is a working agent. Stop at the pass that matches your risk level; most internal read-only agents never need past the trace.',
      '<b>Suspect the harness before the model.</b> Loops, context collapse, wrong arguments and “gave up after one error” are almost always harness bugs. Change the model last.',
      '<b>Read-only first, always.</b> Every safety component exists because of writes. Earn them.',
      '<b>Keep one harness file for the whole course.</b> By week 8 it is 200 lines you fully understand — worth more than any framework you don’t. By week 11 it has checkpoints, hooks and metrics, and you can read Claude Code’s design like a map.',
      '<b>Watch Claude Code work</b> on a real repo once a week. Notice how often it reads before writing, when it asks, and how it compacts.',
      '<b>Write the eval before you tune.</b> If you cannot say which case got worse, you cannot say the change helped.',
    ],

    resources: [
      ['Official docs', [
        ['Tool use — Claude docs', 'https://platform.claude.com/docs/en/build-with-claude/tool-use', 'the core API; read it end to end once'],
        ['Prompt caching — Claude docs', 'https://platform.claude.com/docs/en/build-with-claude/prompt-caching', 'the biggest cost cut with no quality downside'],
        ['Building Effective Agents — Anthropic', 'https://www.anthropic.com/research/building-effective-agents', 'the workflow-vs-agent framing this course rests on'],
        ['Model Context Protocol', 'https://modelcontextprotocol.io/', 'spec, SDKs, inspector'],
      ]],
      ['Frameworks', [
        ['LangChain docs', 'https://docs.langchain.com/', 'create_agent, tools, middleware'],
        ['LangGraph docs', 'https://langchain-ai.github.io/langgraph/', 'state graphs, checkpointing, interrupts'],
      ]],
      ['Isolation', [
        ['Docker security', 'https://docs.docker.com/engine/security/', 'capabilities, namespaces, what the daemon can do'],
        ['git worktree', 'https://git-scm.com/docs/git-worktree', 'the manual for per-agent checkouts'],
      ]],
    ],
  };
})(window.SD);
