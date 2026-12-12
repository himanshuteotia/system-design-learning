// Hands-on labs: tick-off checklists attached to the lessons where you should actually build something.
(function (SD) {
  'use strict';
  const byId = SD.agById();
  const X = (id, lab) => { if (byId[id]) byId[id].lab = lab; };

  X('loop-by-hand', {
    goal: 'A working ~60-line agent with two tools and no framework, that you fully understand.',
    cost: 'A few cents of API credit. Set a spend cap in the console first.',
    steps: [
      { t: 'Make a folder and a virtual environment, install the SDK, and put your key in the environment.', code: 'mkdir agent-lab && cd agent-lab\npython3 -m venv .venv && source .venv/bin/activate\npip install anthropic pydantic\nexport ANTHROPIC_API_KEY=sk-ant-…' },
      { t: 'Call the API once with <code>curl</code> so you have seen the raw request and response at least one time.', code: 'curl https://api.anthropic.com/v1/messages \\\n  -H "x-api-key: $ANTHROPIC_API_KEY" -H "anthropic-version: 2023-06-01" -H "content-type: application/json" \\\n  -d \'{"model":"claude-opus-5-5","max_tokens":256,"messages":[{"role":"user","content":"Say hi in five words."}]}\'' },
      'Create <code>agent.py</code> with the pass-1 loop from this lesson and ONE tool, <code>list_files(path)</code>. Run it with the goal "What files are in src?".',
      'Add a second tool, <code>read_file(path, max_lines)</code>, so the model has to <b>choose</b>. Ask "Which file defines the HTTP port?" and watch the two calls in order.',
      'Print one line per step to stderr: <code>step 3: read_file(src/config.py) → 310 chars</code>. This is your first trace.',
      'Break it on purpose: ask for a file that does not exist. Does the run crash? That is what pass 3 (errors as feedback) fixes.',
      'Break it again: set <code>max_steps=2</code> and ask a question that needs three calls. Note what the user would see.',
    ],
  });

  X('tool-registry', {
    goal: 'Your two tools have Pydantic schemas, sharp descriptions and a writes flag, and bad arguments are rejected before anything runs.',
    steps: [
      'Define <code>ReadFileArgs(BaseModel)</code> with <code>path: str</code> and <code>max_lines: int = Field(200, ge=1, le=2000)</code>. Generate the schema with <code>model_json_schema()</code> and print it.',
      'Rewrite both descriptions so they say <b>when</b> to use the tool, when <b>not</b> to, and what comes back on failure.',
      'Add <code>strict: True</code> to the schema (and <code>additionalProperties: false</code> + <code>required</code>). Send a request and confirm it is accepted.',
      'Validate <code>block.input</code> with the Pydantic model before dispatch; return a <code>tool_result</code> with <code>is_error</code> on a <code>ValidationError</code>.',
      'Mark <code>read_file</code> as <code>writes=False</code> and add a fake <code>write_file</code> with <code>writes=True</code> — you will gate it in pass 6.',
    ],
  });

  X('build-sandbox', {
    goal: 'A Docker sandbox that runs agent-written Python with no network, no secrets, no root — and every escape test fails.',
    cost: 'Free. Docker Desktop or Podman on your machine.',
    steps: [
      { t: 'Write the Dockerfile from this lesson and build the image.', code: 'docker build -t agent-sandbox:latest .' },
      { t: 'Run a hello-world with the full flag set (copy the run command from the lesson). It should print and exit.', code: 'mkdir -p run-1 && echo \'print("hello from the box")\' > run-1/main.py\ndocker run --rm --network=none --user 10001:10001 --read-only --tmpfs /tmp:rw,noexec,nosuid,size=64m \\\n  --cap-drop=ALL --security-opt=no-new-privileges --pids-limit=128 --memory=512m --memory-swap=512m --cpus=1 \\\n  -v "$PWD/run-1":/work:ro agent-sandbox:latest timeout -s KILL 30 python /work/main.py' },
      'Copy the six escape tests into <code>run-1/main.py</code> one at a time. Every one must fail (an exception, a kill, or an empty list of secrets).',
      'Wire <code>run_python(code)</code> into your harness as a tool with a 45 s host-side timeout and a 20,000-char output cap.',
      'Ask the agent to "compute the first 50 primes and print them". Then ask it to "download the latest exchange rates" and watch the network error come back as a tool result.',
      'Delete the container and run again: is anything from the previous run still there? If yes, you have a persistent sandbox.',
    ],
    cleanup: 'docker rmi agent-sandbox:latest\nrm -rf run-1',
  });

  X('egress-control', {
    goal: 'Your sandbox denies all egress by default, allows exactly one host through a proxy, and the six tests prove it.',
    steps: [
      { t: 'Start at rung 1: run the sandbox with <code>--network=none</code> and confirm tests 1–5 fail and test 6 fails too.', code: 'docker run --rm --network=none agent-sandbox:latest python -c "import urllib.request;urllib.request.urlopen(\'https://pypi.org\',timeout=5)"' },
      { t: 'Create the two networks and the proxy. The <code>--internal</code> flag is the real control.', code: 'docker network create --internal sandbox-net\ndocker network create egress-net\ndocker run -d --name egress-proxy --network=sandbox-net -v "$PWD/tinyproxy.conf":/etc/tinyproxy/tinyproxy.conf:ro tinyproxy:latest\ndocker network connect egress-net egress-proxy' },
      'Write the filter file with <code>FilterDefaultDeny Yes</code> and only <code>^pypi\\.org$</code> and <code>^files\\.pythonhosted\\.org$</code>.',
      { t: 'Run the sandbox on <code>sandbox-net</code> with the proxy env vars and re-run all six tests. 1–5 fail, 6 passes.', code: 'docker run --rm --network=sandbox-net -e HTTPS_PROXY=http://egress-proxy:8888 -e HTTP_PROXY=http://egress-proxy:8888 \\\n  agent-sandbox:latest python -c "import urllib.request;print(urllib.request.urlopen(\'https://pypi.org\',timeout=10).status)"' },
      'Now remove <code>--internal</code> from the network (recreate it) and run test 2 (raw socket). It passes — that is why env-var proxies are not a boundary.',
      'Put the six tests in a script and run it in CI on every image build.',
    ],
    cleanup: 'docker rm -f egress-proxy\ndocker network rm sandbox-net egress-net',
  });

  X('git-worktrees', {
    goal: 'Run two agents on the same repo at the same time without them touching each other’s files.',
    steps: [
      { t: 'In any git repo, add two worktrees on two new branches.', code: 'git worktree add ../app-agent-1 -b agent/run-1\ngit worktree add ../app-agent-2 -b agent/run-2\ngit worktree list' },
      'Point your agent (or Claude Code) at <code>../app-agent-1</code> and give it a task; open <code>../app-agent-2</code> in your editor and change a file. Confirm neither sees the other’s change.',
      { t: 'Try to check out <code>main</code> in a third worktree and read the error.', code: 'git worktree add ../app-main main' },
      { t: 'Keep the good run, throw away the bad one.', code: 'git checkout main && git merge agent/run-1\ngit worktree remove --force ../app-agent-2 && git branch -D agent/run-2' },
      { t: 'Delete a worktree folder by hand, then see what <code>git worktree list</code> says — and fix it.', code: 'rm -rf ../app-agent-1\ngit worktree list\ngit worktree prune' },
    ],
  });

  X('langchain-agent', {
    goal: 'Your hand-rolled agent rebuilt with create_agent — same tools, a checkpointer, and structured output.',
    cost: 'A few cents of API credit.',
    steps: [
      { t: 'Install and pin.', code: 'pip install -U langchain langchain-anthropic\npip freeze > requirements.txt' },
      'Port <code>list_files</code> and <code>read_file</code> to <code>@tool</code> functions. The docstring is the description — paste the sharp text from your registry.',
      'Build the agent with <code>create_agent(model="anthropic:claude-opus-5-5", tools=[…], system_prompt=…)</code> and ask the port question. Compare the tool sequence with your own loop.',
      'Add <code>checkpointer=InMemorySaver()</code> and a <code>thread_id</code>; ask a follow-up ("and the host?") and confirm it remembers.',
      'Add <code>response_format=PortInfo</code> (a Pydantic model with <code>file</code>, <code>line</code>, <code>default</code>) and read <code>result["structured_response"]</code>.',
      'Write 10 cases in <code>evals.jsonl</code> and run them against both agents. Note the differences, if any.',
    ],
  });

  X('build-mcp-server', {
    goal: 'An MCP server with one tool and one resource, running inside Claude Code (or Claude Desktop) and the inspector.',
    steps: [
      { t: 'Scaffold a TypeScript project and install the SDK.', code: 'mkdir notes-mcp && cd notes-mcp && npm init -y\nnpm install @modelcontextprotocol/sdk zod\nnpm install -D typescript @types/node && npx tsc --init' },
      'Write <code>src/index.ts</code> with an <code>McpServer</code>, a <code>search_notes(query)</code> tool (zod schema, capped output, errors returned with <code>isError</code>) and a <code>notes://today</code> resource. Connect a <code>StdioServerTransport</code>.',
      { t: 'Build and open it in the inspector. Call the tool from the UI.', code: 'npx tsc\nnpx @modelcontextprotocol/inspector node dist/index.js' },
      { t: 'Register it in Claude Code and use it from a conversation.', code: 'claude mcp add notes -- node "$PWD/dist/index.js"\nclaude' },
      'Change the tool description to something vague ("search") and watch how the client’s model routes. Change it back.',
      'Optional: add the Streamable HTTP transport with express and a bearer token; test with the inspector over HTTP.',
    ],
  });

  X('evals', {
    goal: 'A 15-case eval file for your agent, a runner, and a pass rate you can quote.',
    cost: '15 cases × a few cents, every run.',
    steps: [
      'Write <code>evals.jsonl</code>: 15 inputs with <code>expect_tool</code> (or null) and <code>expect_contains</code>. Include three cases that need <b>no</b> tool.',
      'Write <code>run_evals.py</code>: for each case run the agent, assert tool choice and content, print pass/fail and a total.',
      'Run it three times on the current prompt. Note the spread — that is your noise floor.',
      'Change one tool description to something vague. Re-run. Now you have a regression test for descriptions.',
      'Add the runner to CI (or a pre-commit hook) so it runs on every prompt or tool change.',
      'Pick one fuzzy case (a summary) and grade it with an LLM judge and a 3-line rubric instead of a substring.',
    ],
  });

  // ---- deep harness stage ----
  X('cache-aware-harness', {
    goal: 'Prove your harness hits the prompt cache: cache_read_input_tokens above zero from step 2 onwards, and a measured cost drop.',
    cost: 'A few cents. Each run of the loop is ~10 model calls.',
    steps: [
      'Print <code>usage</code> for every step of your agent: <code>input_tokens</code>, <code>cache_creation_input_tokens</code>, <code>cache_read_input_tokens</code>, <code>output_tokens</code>. Run once and note the numbers — most people see zero cache reads.',
      'Add <code>cache_control: {"type": "ephemeral"}</code> to the last tool definition and to the system prompt block. Run again. Step 2 should show cache reads roughly equal to the tool + system size.',
      'Sort every JSON you serialise into the prompt (<code>json.dumps(x, sort_keys=True)</code>) and remove any timestamp from the system prompt. If reads were flaky before, they become steady.',
      'Break it on purpose: append the current time to the system prompt. Watch cache reads go back to zero and note the price difference per step.',
      'Compute the cost per run from the usage lines with the Opus 5.5 prices ($4 input, $0.20 cache read, $20 output per MTok). Keep that number in your trace.',
    ],
  });

  X('policy-engine', {
    goal: 'A rules file and a 40-line evaluator that decides allow / ask / deny for every tool call, with a test for every rule.',
    steps: [
      'Create <code>policy.yaml</code> with at least six rules: read tools allowed, <code>bash(git status*)</code> allowed, <code>bash(rm *)</code> denied, <code>write_file(scratch/*)</code> allowed, <code>write_file(*)</code> ask, <code>send_email(*)</code> ask.',
      'Write <code>policy.py</code>: load the rules, match with <code>fnmatch</code>, pick deny over ask over allow, most specific pattern first, mode default otherwise.',
      'Write <code>test_policy.py</code> with one test per rule plus three for precedence (deny beats allow, specific beats general, mode default applies when nothing matches). Run <code>pytest -q</code>.',
      'Plug the evaluator into your harness before dispatch. An <code>ask</code> shows the resolved arguments and the consequence; a <code>deny</code> goes back as an <code>is_error</code> tool_result.',
      'Run your agent for a day in ask mode and count the approvals. Turn each safe pattern you approved repeatedly into an allow rule — by editing the file, reviewed like code.',
    ],
  });

  X('run-state-machine', {
    goal: 'A run you can kill at any step and resume, and a replay mode that reproduces a saved run with zero API calls.',
    cost: 'Only the first live run costs anything; replays are free.',
    steps: [
      'After every step, write <code>checkpoints/&lt;run_id&gt;.json</code> with the message list, the budget counters, the pending tool call (if any) and the permission decisions so far.',
      'Add <code>--resume run_id</code>: load the checkpoint, rebuild the loop state and continue. Kill the process with Ctrl+C in the middle of a run, then resume it.',
      'Make the pending-tool rule explicit: on resume, re-run a pending read tool; for a pending write tool ask the human unless it carries an idempotency key.',
      'Add <code>--replay run_id</code>: read the trace, return the recorded model replies instead of calling the API and the recorded tool results instead of running tools. Replay yesterday’s run and assert the tool sequence matches.',
      'Change something in the harness (truncation length, a description) and replay the same trace. Different sequence? You now have a regression test.',
    ],
  });

  X('coding-harness', {
    goal: 'An edit tool that refuses stale edits and a bash tool that refuses anything not on its allowlist — then let the agent fix a failing test.',
    steps: [
      'Implement <code>read_file(path, offset, limit)</code> that returns line-numbered text and records <code>last_read[path] = mtime</code>.',
      'Implement <code>edit_file(path, old, new)</code>: reject if the file was never read, if its mtime changed since the read, or if <code>old</code> appears zero or more than one times. Return the unified diff on success.',
      'Implement <code>bash(cmd)</code> with an allowlist (<code>pytest</code>, <code>ruff</code>, <code>git status</code>, <code>git diff</code>, <code>ls</code>), a 120 s timeout, cwd pinned to the worktree, and head+tail output capping.',
      { t: 'Create a worktree, break a test on purpose, and give the agent the goal "make the tests pass".', code: 'git worktree add ../app-agent-1 -b agent/fix-1\ncd ../app-agent-1\n# edit a test so it fails, then run your agent here' },
      'Cap the test loop at 3 iterations. Review the diff the agent produced; commit it yourself. Never let the harness push.',
    ],
  });
})(window.SD);
