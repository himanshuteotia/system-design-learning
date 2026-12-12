// AI Agents lessons — 🧬 Harness engineering, in depth (deep), part A:
// request anatomy, cache-aware design, append-only history, streaming.
(function (SD) {
  'use strict';
  SD.agAdd([

    // ───────────────────────────── request-anatomy ─────────────────────────────
    {
      id: 'request-anatomy',
      stage: 'deep',
      level: 2,
      e: '🧾',
      title: 'Anatomy of one request: what the model actually receives',
      one: 'Every step of an agent is one HTTP request. The model receives exactly three things, in a fixed order: the <b>tools</b>, the <b>system</b> prompt, and the <b>messages</b>. Knowing what sits where, and what each part costs, is the base of every other harness decision.',
      why: 'Most harness bugs are "I thought the model saw X". It did not see your Python, your database or your logs. It saw a rendered prompt: tool schemas, a system prompt and a list of messages, re-sent in full on every step. If you can picture that prompt, you can predict the cost of a step, understand why caching works or fails, and see why editing old messages is dangerous. This lesson draws that picture once, carefully.',
      remember: 'tools → system → messages, re-sent in full every step. Read the usage block after every call: it is the only ground truth.',
      analogy: { e: '📦', t: 'Think of each request as a parcel you post. The address label is the tools and the system prompt — it is printed once and should never change. Inside is the whole conversation so far, plus one new page. The postage is charged on the weight of the whole parcel, not on the new page. Caching is the post office remembering a parcel it has already weighed.' },
      sections: [
        {
          h: 'The three parts, in render order',
          p: '<p>The API builds the prompt in a fixed order: first <code>tools</code>, then <code>system</code>, then <code>messages</code>. The order matters for caching (a cache is a match on the <b>prefix</b>, the beginning of the rendered prompt) and for cost.</p><table class="cmp-table"><tr><th>Part</th><th>What it holds</th><th>Changes</th><th>Typical size</th></tr><tr><td><code>tools</code></td><td>Name, description and JSON schema of every tool</td><td>Never, inside one session</td><td>200–800 tokens <b>per tool</b>. Twenty tools can cost 10k tokens before the model reads a word of your prompt.</td></tr><tr><td><code>system</code></td><td>Role, rules, how to use the tools</td><td>Never, inside one session</td><td>500–5,000 tokens</td></tr><tr><td><code>messages</code></td><td>The whole conversation: user turns, assistant turns (text, thinking, tool_use), user turns that carry tool_results</td><td>Grows every step</td><td>Everything the agent has read so far</td></tr></table><p>Here is the smallest complete request. Read it top to bottom: that is what the model reads.</p>',
          code: `import anthropic

client = anthropic.Anthropic()

response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    # 1. tools — rendered first
    tools=[{
        "name": "read_file",
        "description": "Read a UTF-8 text file from the project, line-numbered. "
                       "Use list_files first if you do not know the exact path.",
        "input_schema": {
            "type": "object",
            "properties": {"path": {"type": "string"}},
            "required": ["path"],
            "additionalProperties": False,
        },
        "strict": True,
    }],
    # 2. system — rendered second
    system="You are a file-research agent. Use tools before answering.",
    # 3. messages — rendered last, grows every step
    messages=[{"role": "user", "content": "Which file sets the HTTP port?"}],
    # not part of the prompt: controls thinking depth and token spend
    output_config={"effort": "medium"},
)
print(response.stop_reason)
print(response.usage)`,
          tip: 'Parameters such as <code>max_tokens</code>, <code>output_config</code> and <code>metadata</code> are <b>not</b> part of the rendered prompt. You can change them between requests without touching the cache or the conversation history.',
          widget: { id: 'context-budget', title: 'Where the tokens go', try: 'add tools and steps, and watch which part of the request dominates.' },
        },
        {
          h: 'Reading the usage block',
          p: '<p>Every response carries a <code>usage</code> object. It is the only true record of what you paid for. Four numbers matter:</p><table class="cmp-table"><tr><th>Field</th><th>Meaning</th><th>Price (Opus 5.5)</th></tr><tr><td><code>input_tokens</code></td><td>Prompt tokens processed at full price — the part <b>not</b> served from cache</td><td>$4 / MTok</td></tr><tr><td><code>cache_read_input_tokens</code></td><td>Prompt tokens served from the prompt cache</td><td>$0.20 / MTok (5%)</td></tr><tr><td><code>cache_creation_input_tokens</code></td><td>Prompt tokens written to the cache on this request</td><td>$5 / MTok (1.25×)</td></tr><tr><td><code>output_tokens</code></td><td>What the model generated: text, tool calls <b>and thinking</b></td><td>$20 / MTok</td></tr></table><p>The size of the whole prompt is the <b>sum</b> of the three input fields, not <code>input_tokens</code> alone. A common mistake is to log only <code>input_tokens</code>, see 4k, and conclude the context is small — when 180k tokens came from the cache.</p>',
          code: `def cost_usd(u, pin=4.0, pout=20.0, pread=0.20, pwrite=5.0):
    """Cost of one request in dollars, Opus 5.5 prices per million tokens."""
    return (u.input_tokens * pin
            + u.cache_read_input_tokens * pread
            + u.cache_creation_input_tokens * pwrite
            + u.output_tokens * pout) / 1e6

u = response.usage
prompt_size = u.input_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens
print(f"prompt {prompt_size:,} tokens ({u.cache_read_input_tokens:,} from cache), "
      f"output {u.output_tokens:,}, cost $" + f"{cost_usd(u):.4f}")`,
          out: `prompt 1,942 tokens (0 from cache), output 71, cost $0.0092`,
          tip: 'Log these four fields on every step of every run. The budget cap, the cost dashboard and the caching check all read from the same four numbers.',
        },
        {
          h: 'What comes back: content blocks',
          p: '<p>The response is a list of <b>content blocks</b>. On Opus 5.5 an assistant turn can contain three kinds:</p><ul><li><code>thinking</code> — the model’s reasoning. By default its text is empty (<code>display: "omitted"</code>); with <code>thinking={"type": "adaptive", "display": "summarized"}</code> you get a readable summary. The block also carries a <code>signature</code>.</li><li><code>text</code> — words for the user.</li><li><code>tool_use</code> — a request to run a tool, with an <code>id</code>, a <code>name</code> and a parsed <code>input</code>.</li></ul><p>The rule that follows: <b>append the whole content list back unchanged</b> as the next assistant message. Thinking blocks must travel back exactly as they came — their signature is checked. Rebuilding the message from its text loses the <code>tool_use</code> ids and the thinking, and the next request is rejected.</p>',
          code: `response = client.messages.create(
    model="claude-opus-5-5", max_tokens=16000,
    thinking={"type": "adaptive", "display": "summarized"},
    tools=tools, system=SYSTEM, messages=messages,
)
for block in response.content:
    if block.type == "thinking":
        print("[thinking]", block.thinking[:80], "…")
    elif block.type == "text":
        print("[text]", block.text)
    elif block.type == "tool_use":
        print("[tool_use]", block.id, block.name, block.input)

# the one correct way to continue the conversation
messages.append({"role": "assistant", "content": response.content})`,
          out: `[thinking] I should read the config file rather than guess the port. …
[tool_use] toolu_01Ab read_file {'path': 'src/config.py'}`,
          tip: 'Thinking is billed as output tokens even when its text is omitted. <code>display</code> only controls what you can see, not what happens or what it costs.',
          widget: { id: 'tool-call-anatomy', title: 'One round trip, as the API sees it' },
        },
        {
          h: 'The five stop reasons and the three exits',
          p: '<p><code>stop_reason</code> tells the harness what to do next. Never decide "the model is done" by reading its prose.</p><table class="cmp-table"><tr><th>stop_reason</th><th>Meaning</th><th>Harness action</th></tr><tr><td><code>tool_use</code></td><td>The model wants tools run</td><td>Run them, append results in ONE user message, call again</td></tr><tr><td><code>end_turn</code></td><td>The model is finished</td><td>Exit 1: return the text</td></tr><tr><td><code>max_tokens</code></td><td>Output was cut off at your <code>max_tokens</code></td><td>Exit 2 (or retry with a higher limit). If a <code>tool_use</code> block is present, its input may be truncated — do not run it</td></tr><tr><td><code>pause_turn</code></td><td>A server-side tool (web search, code execution) hit its iteration limit</td><td>Append the assistant turn as-is and call again — not an exit</td></tr><tr><td><code>refusal</code></td><td>A safety classifier declined</td><td>Exit 3: check <code>stop_details.category</code>, do not run any tool from that turn</td></tr></table>',
          code: `if response.stop_reason == "tool_use":
    run_tools_and_continue(response)
elif response.stop_reason == "pause_turn":
    messages.append({"role": "assistant", "content": response.content})
    continue_loop()
elif response.stop_reason == "max_tokens":
    # an assistant turn cut off mid-way: do NOT run a possibly truncated tool call
    retry_with_larger_max_tokens_or_report()
elif response.stop_reason == "refusal":
    category = response.stop_details.category if response.stop_details else None
    report_refusal(category)
else:  # "end_turn"
    return "".join(b.text for b in response.content if b.type == "text")`,
          tip: '<code>stop_details</code> is only populated when <code>stop_reason == "refusal"</code>; it is <code>null</code> otherwise. Guard before you read it.',
        },
        {
          h: 'The user message that carries tool results',
          p: '<p>After running tools, the harness sends <b>one</b> user message whose content is a list of <code>tool_result</code> blocks, each with the <code>tool_use_id</code> it answers. The order inside the list does not matter; the id does. A failed tool is still a result, with <code>is_error: true</code>.</p><p>Why one message? The model may have asked for several tools in one turn (parallel tool use). Splitting the results across several user messages quietly teaches the model to stop calling tools in parallel, and some SDK helpers reject the shape.</p>',
          code: `results = []
for block in response.content:
    if block.type != "tool_use":
        continue
    try:
        out = TOOLS[block.name](**block.input)
        results.append({"type": "tool_result", "tool_use_id": block.id, "content": str(out)})
    except Exception as e:
        results.append({"type": "tool_result", "tool_use_id": block.id,
                        "content": f"{type(e).__name__}: {e}", "is_error": True})

messages.append({"role": "user", "content": results})   # exactly one message`,
          tip: 'A <code>tool_result</code> can also carry images or documents as content blocks, not just text. Keep it small either way: it is re-sent on every later step.',
        },
        {
          h: 'Top-level system vs a system message in the conversation',
          p: '<p>There are two places for operator instructions, and they behave differently:</p><table class="cmp-table"><tr><th></th><th>Top-level <code>system</code></th><th><code>{"role": "system"}</code> inside <code>messages</code></th></tr><tr><td>Position</td><td>Start of the prompt, before all history</td><td>Wherever you append it</td></tr><tr><td>Changing it</td><td>Changes the prefix → every cached turn is re-processed; on current models it also invalidates later thinking blocks</td><td>Changes nothing before it — the cache and earlier thinking stay valid</td></tr><tr><td>Use for</td><td>The frozen core: role, rules, tool policy</td><td>Mode switches, new facts, per-turn reminders</td></tr><tr><td>Rules</td><td>Any model</td><td>Opus 5, Opus 5.5, Opus 4.8, Fable 5.x, Sonnet 5.5 and Haiku 5.5 (not Sonnet 5); no beta header; text only; must follow a <code>user</code> message and cannot be <code>messages[0]</code></td></tr></table><p>A mid-conversation system message is also the safe channel for instructions: text inside a user or tool message can be forged by anything that writes to it (a web page, a ticket); a <code>role: "system"</code> message cannot.</p>',
          code: `messages = [
    *history,
    {"role": "user", "content": "Now summarise the blockers."},
    # operator instruction that only became true now — goes AFTER the history
    {"role": "system", "content": "Terse mode: keep every answer under 60 words."},
]
response = client.messages.create(model="claude-opus-5-5", max_tokens=16000,
                                  system=FROZEN_SYSTEM, tools=tools, messages=messages)`,
          tip: 'Effort is a request parameter, not prompt text: <code>output_config={"effort": "low"|"medium"|"high"|"xhigh"|"max"}</code>. Opus 5.5 defaults to <code>medium</code>, so set it explicitly per route. Changing the top-level value mid-conversation invalidates the messages cache; a <code>role: "system"</code> message with <code>content: []</code> and its own <code>output_config</code> (beta) changes effort without that cost.',
        },
      ],
      gotchas: [
        'Logging only <code>input_tokens</code> hides the real prompt size. Sum the three input fields.',
        'Rebuilding the assistant message from <code>response.content[0].text</code> drops <code>tool_use</code> ids and thinking blocks. Append <code>response.content</code> itself.',
        'Twenty tools with long schemas can cost more tokens per step than the whole conversation. Count them; use <code>defer_loading</code> with tool search when the catalogue is large.',
        'A <code>role: "system"</code> message as <code>messages[0]</code> is a 400. The first instruction goes in the top-level <code>system</code>.',
        'On a <code>max_tokens</code> stop with a <code>tool_use</code> block present, the tool input may be cut off and still parse as valid JSON. Do not run it.',
      ],
      tryit: [
        { task: 'Make one request with three tools and print <code>usage</code>. Then remove two tools and print it again. How many tokens did each tool schema cost?', sol: `for n in (3, 1):
    r = client.messages.create(model="claude-opus-5-5", max_tokens=64,
                               tools=TOOLS[:n], system=SYSTEM,
                               messages=[{"role": "user", "content": "hi"}])
    print(n, "tools →", r.usage.input_tokens, "input tokens")
# the difference ÷ 2 is the average cost of one of your tool schemas` },
        { task: 'Write <code>prompt_size(usage)</code> and <code>cost_usd(usage)</code> helpers and call them on every step of your loop. Print one line per step.', sol: `def prompt_size(u):
    return u.input_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens

def cost_usd(u):
    return (u.input_tokens * 4 + u.cache_read_input_tokens * 0.2
            + u.cache_creation_input_tokens * 5 + u.output_tokens * 20) / 1e6

# inside the loop, after each call:
u = response.usage
print(f"step {step}: prompt {prompt_size(u):,} (cache {u.cache_read_input_tokens:,}) "
      f"out {u.output_tokens} \${cost_usd(u):.4f}", file=sys.stderr)` },
        { task: 'Handle every stop reason in your loop: <code>tool_use</code>, <code>end_turn</code>, <code>max_tokens</code>, <code>pause_turn</code>, <code>refusal</code>. Test <code>max_tokens</code> by setting it to 50.', hint: 'With <code>max_tokens=50</code> a tool call will usually be cut off. Check that your loop refuses to run it.', sol: `r = client.messages.create(model="claude-opus-5-5", max_tokens=50, tools=tools,
                           system=SYSTEM, messages=messages)
if r.stop_reason == "max_tokens":
    has_tool = any(b.type == "tool_use" for b in r.content)
    print("cut off; tool call present:", has_tool, "→ not running it")` },
      ],
      quiz: [
        { q: 'In which order does the API render the prompt?', opts: ['messages → system → tools', 'system → tools → messages', 'tools → system → messages', 'It depends on cache_control'], a: 2, why: 'Tools first, then the system prompt, then messages. That is why tools and system form the stable cacheable prefix.' },
        { q: 'The usage block shows input_tokens 3,000 and cache_read_input_tokens 150,000. How big was the prompt?', opts: ['3,000 tokens', '150,000 tokens', '153,000 tokens', 'Unknown without output_tokens'], a: 2, why: 'The prompt size is the sum of input_tokens, cache_read_input_tokens and cache_creation_input_tokens. input_tokens is only the uncached remainder.' },
        { q: 'What must you append as the next assistant message?', opts: ['The text of the reply', 'response.content, unchanged', 'Only the tool_use blocks', 'A summary of the reply'], a: 1, why: 'The full content list, including thinking blocks and tool_use ids, must go back unchanged.' },
        { q: 'stop_reason is max_tokens and the reply contains a tool_use block. What should the harness do?', opts: ['Run the tool — the JSON parsed fine', 'Not run it: the input may be truncated; retry with a higher max_tokens', 'Append the turn and call again like pause_turn', 'Treat it as end_turn'], a: 1, why: 'A truncated tool input often still parses as valid JSON. Never run a tool from a max_tokens turn.' },
        { q: 'Where should a mid-session instruction ("terse mode") go to keep the cache and earlier thinking valid?', opts: ['Edit the top-level system prompt', 'Append a {"role": "system"} message after the latest user message', 'Put it in the first user message', 'In the tool description'], a: 1, why: 'A mid-conversation system message sits after the history, so nothing before it changes. Editing the top-level system changes the prefix.' },
        { q: 'Which of these is NOT part of the rendered prompt?', opts: ['The tool schemas', 'The system prompt', 'output_config.effort', 'The tool_result blocks'], a: 2, why: 'Effort, max_tokens and metadata are request parameters, not prompt text. Changing them does not change the conversation.' },
      ],
      keywords: ['render order', 'usage', 'input_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens', 'content blocks', 'thinking block', 'signature', 'stop_reason', 'pause_turn', 'refusal', 'stop_details', 'mid-conversation system message', 'output_config.effort'],
      docs: [
        ['Tool use', 'https://platform.claude.com/docs/en/build-with-claude/tool-use'],
        ['Extended thinking', 'https://platform.claude.com/docs/en/build-with-claude/extended-thinking'],
        ['Prompt caching', 'https://platform.claude.com/docs/en/build-with-claude/prompt-caching'],
      ],
      related: ['tool-calling', 'loop-by-hand', 'cache-aware-harness', 'append-only-history', 'cost-latency'],
    },

    // ───────────────────────────── cache-aware-harness ─────────────────────────────
    {
      id: 'cache-aware-harness',
      stage: 'deep',
      level: 3,
      e: '🧊',
      title: 'Cache-aware harness design',
      one: 'Prompt caching is a <b>prefix match</b>: the API remembers the start of a prompt it has already processed and charges 5% for reading it again. One byte changed early in the prompt and everything after it is paid at full price. A harness that is designed around this rule is 10–20× cheaper on long runs than one that is not.',
      why: 'An agent re-sends its whole history on every step. Without caching, a 40-step run pays for the first tool result 40 times. With caching it pays once, then 5%. The difference is not a tweak; it decides whether an agent costs $0.40 or $6 per task. And the failure is silent. Nothing errors when caching stops working; the bill just doubles, often months after a small change to how the prompt is built.',
      remember: 'Stable content first, volatile content last, and never change the prefix. Then check cache_read_input_tokens after every change.',
      analogy: { e: '📚', t: 'Caching is like a library that remembers a book by its first pages. Bring the same book with one extra chapter at the end and the librarian says "I know this one" and only reads the new chapter. Change a single word on page one — today’s date, say — and she has to read the whole book again from the start.' },
      sections: [
        {
          h: 'The one invariant',
          p: '<p>The cache key is derived from the exact bytes of the rendered prompt up to each <code>cache_control</code> breakpoint. Render order is <code>tools</code> → <code>system</code> → <code>messages</code>. So:</p><ul><li>A breakpoint on the last <code>system</code> block caches tools and system together.</li><li>A breakpoint on the last message caches the whole conversation so far; the next request reuses it and pays full price only for the new tail.</li><li>Any byte that differs at position N invalidates every breakpoint at or after N.</li></ul><p>This is why the harness must classify every input by <b>how often it changes</b> and place it in the prompt in that order: never-changing first, per-session next, per-turn last, per-request (timestamps, ids) at the very end or deleted.</p>',
          code: `# A cache-aware request shape for an agent loop (Opus 5.5)
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    tools=TOOLS,                       # deterministic: same list, same order, every step
    system=[{
        "type": "text",
        "text": FROZEN_SYSTEM_PROMPT,  # no date, no user name, no flags interpolated
        "cache_control": {"type": "ephemeral"},   # explicit breakpoint: tools + system
    }],
    messages=messages,                 # append-only history
    cache_control={"type": "ephemeral"},          # automatic breakpoint on the growing tail
)`,
          tip: 'That shape — one explicit breakpoint on the static prefix plus the top-level automatic breakpoint for the tail — is the robust default for agent loops. The explicit marker guarantees a read point for the expensive part whatever happens later in <code>messages</code>.',
          widget: { id: 'cache-layout', title: 'Build the prompt, watch the cache', try: 'move the timestamp, reorder the tool list, and see how much of the prompt is still a cache hit.' },
        },
        {
          h: 'Breakpoints, minimums and prices',
          p: '<table class="cmp-table"><tr><th>Rule</th><th>Value</th></tr><tr><td>Marker</td><td><code>"cache_control": {"type": "ephemeral"}</code> on a system block, a tool, or a message content block; or top-level on the request (automatic placement on the last cacheable block)</td></tr><tr><td>Max breakpoints</td><td>4 per request (the automatic one uses a slot)</td></tr><tr><td>TTL</td><td>5 minutes by default; <code>"ttl": "1h"</code> for 1 hour. A read refreshes the timer for free.</td></tr><tr><td>Minimum cacheable prefix</td><td>512 tokens on Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5.x — but 1,024 on Sonnet 5 / Opus 4.8, 2,048 on Opus 4.7 and 4,096 on Opus 4.6 / Haiku 4.5. Below the minimum nothing is cached and nothing errors.</td></tr><tr><td>Cache read price</td><td>5% of input on Opus 5.5 ($0.20 vs $4 / MTok); 10% on most models; 2.5% on Fable 5.1</td></tr><tr><td>Cache write price</td><td>1.25× input for 5-minute TTL, 2× for 1-hour</td></tr><tr><td>Break-even</td><td>Two requests on the 5-minute TTL (1.25 + 0.05 &lt; 2); three on the 1-hour TTL</td></tr></table><p>Pick the TTL from the gap between requests that share the prefix: under 5 minutes (an agent loop) → 5-minute, every step refreshes it; 5–60 minutes (a user who answers after coffee) → 1-hour; longer → re-warm on a schedule or accept the miss.</p>',
          code: `# explicit breakpoints at two stability boundaries:
system=[
    {"type": "text", "text": CORE_RULES,                       # never changes
     "cache_control": {"type": "ephemeral", "ttl": "1h"}},     # longer TTL first
    {"type": "text", "text": todays_project_context,          # changes daily
     "cache_control": {"type": "ephemeral"}},                  # 5-minute after it
]
# rule: entries with the longer TTL must come BEFORE shorter ones`,
          tip: 'Caches are per workspace (per organisation on Bedrock and Vertex) and per model. Two workspaces sending the same prompt write two entries and read none of each other’s.',
        },
        {
          h: 'Silent invalidators: the audit list',
          p: '<p>These are the patterns that break caching without any error. Grep your prompt-building code for them.</p><table class="cmp-table"><tr><th>Pattern</th><th>Why it breaks the prefix</th><th>Fix</th></tr><tr><td><code>datetime.now()</code> in the system prompt</td><td>Different bytes every request</td><td>Move the date into a message, or drop it</td></tr><tr><td>A request id or <code>uuid4()</code> early in the content</td><td>Every request is unique</td><td>Put ids in <code>metadata</code>, not in the prompt</td></tr><tr><td><code>json.dumps(d)</code> without <code>sort_keys=True</code>; iterating a <code>set</code></td><td>Key order changes between runs</td><td>Sort keys; sort tool lists by name</td></tr><tr><td>User or session id in the system prompt</td><td>One prefix per user; nothing shared</td><td>Pass it later, in a message</td></tr><tr><td><code>if flag: system += …</code></td><td>Every flag combination is a different prefix</td><td>One frozen prompt; flags as a mid-conversation system message</td></tr><tr><td><code>tools=build_tools(user)</code></td><td>Tools render at position 0; a different set means nothing caches</td><td>Declare the full set once; hide extras with <code>defer_loading</code></td></tr><tr><td>Changing <code>effort</code> or thinking settings mid-conversation</td><td>Invalidates the messages cache</td><td>Pin per route, or use the per-message effort system message (beta)</td></tr><tr><td>Switching model mid-conversation</td><td>Caches are per model</td><td>Keep the main loop on one model; sub-agents may use another</td></tr></table>',
          code: `import json

def render_tools(tools):
    # same bytes every time: sorted by name, keys sorted inside each schema
    return sorted(tools, key=lambda t: t["name"])

SYSTEM = open("prompts/system.md").read()          # a file, frozen at deploy time
assert "{date}" not in SYSTEM and "{user}" not in SYSTEM, "no interpolation in the prefix"

def context_message(user, today):
    # per-session facts go AFTER the cached prefix, as a message
    return {"role": "user", "content": f"Context: user={user}, date={today}."}`,
          tip: 'Which changes break which tier: tool definitions and model switches invalidate <b>everything</b>; system-prompt content invalidates system + messages but keeps the tools cache; message content and <code>tool_choice</code> keep tools + system; <code>effort</code> and thinking changes invalidate the messages cache.',
        },
        {
          h: 'Verify after every change',
          p: '<p>The <code>usage</code> fields are the only proof that caching works. In a healthy agent loop each step shows this signature:</p><ul><li><code>cache_read_input_tokens</code> — the whole prior prefix; grows every step</li><li><code>cache_creation_input_tokens</code> — roughly the previous assistant turn plus the new tool results; small</li><li><code>input_tokens</code> — only the tail after the last breakpoint</li></ul><p>If <code>cache_creation_input_tokens</code> is close to the full conversation size on <b>every</b> step, the prefix is being rewritten somewhere. To find where: log the full JSON body of two consecutive requests, strip the moving <code>cache_control</code> markers, and diff. The previous request must reappear <i>unchanged</i> as a prefix of the next one; the first difference inside that overlap is your invalidator.</p>',
          code: `# a standing check, not a one-time look
def assert_cache_healthy(prev_usage, usage, step):
    if step < 2:
        return
    total = usage.input_tokens + usage.cache_read_input_tokens + usage.cache_creation_input_tokens
    if usage.cache_read_input_tokens == 0:
        raise RuntimeError(f"step {step}: zero cache reads on a {total:,}-token prompt — invalidator?")
    if usage.cache_creation_input_tokens > 0.5 * total:
        print(f"step {step}: writing {usage.cache_creation_input_tokens:,} of {total:,} — prefix rewritten?",
              file=sys.stderr)

# in CI: a second identical request must read from cache
r1 = client.messages.create(**req); r2 = client.messages.create(**req)
assert r2.usage.cache_read_input_tokens > 0`,
          tip: 'On the Claude API, cache diagnostics (beta header <code>cache-diagnosis-2026-04-07</code>, send it on every request, pass the previous response <code>id</code> as <code>diagnostics.previous_message_id</code>) names where two requests diverged — model, system, tools or history — without logging payloads yourself.',
        },
        {
          h: 'Mid-conversation changes that keep the cache',
          p: '<p>Three things harnesses often do by editing the prefix each have a cache-preserving form that goes <b>after</b> the history instead:</p><table class="cmp-table"><tr><th>You want to</th><th>Instead of</th><th>Do</th></tr><tr><td>Change an instruction mid-session</td><td>Editing the top-level system prompt</td><td>Append <code>{"role": "system", "content": "…"}</code> to <code>messages</code> (Opus 5.5+, no beta)</td></tr><tr><td>Remind the model something for one turn</td><td>Injecting text and deleting it next request</td><td>A turn-scoped system message with <code>clear_at: "next_user_message"</code> (beta), left in the transcript; or a text block after the tool results, earlier copies kept</td></tr><tr><td>Change effort for a hard step</td><td>Changing top-level <code>output_config.effort</code></td><td>A <code>role: "system"</code> message with <code>content: []</code> and <code>output_config: {"effort": …}</code> (beta)</td></tr><tr><td>Add or remove a tool</td><td>Rebuilding the <code>tools</code> array</td><td>Declare the full set at start (<code>defer_loading: true</code> for hidden ones); <code>tool_addition</code> / <code>tool_removal</code> blocks (beta)</td></tr></table>',
          code: `# per-turn reminder in a tool loop, without editing history
messages.append({"role": "user", "content": tool_results})
messages.append({"role": "system", "clear_at": "next_user_message",
                 "content": "You have one step left: answer with what you have."})
response = client.beta.messages.create(
    model="claude-opus-5-5", max_tokens=16000, system=FROZEN, tools=TOOLS, messages=messages,
    betas=["mid-conversation-system-clear-at-2026-08-21"],
)
# keep every earlier reminder in the list: cleared ones cost nothing and keep the prefix intact`,
          tip: 'The same moves keep thinking blocks valid under the history-editing check — see the next lesson. Cache hygiene and append-only history are one discipline, not two.',
        },
        {
          h: 'Fan-out, forks and pre-warming',
          p: '<ul><li><b>Concurrent requests:</b> a cache entry becomes readable only after the first response <i>starts streaming</i>. Ten parallel requests with the same prefix all pay full price. Send one, wait for its first token, then fire the other nine.</li><li><b>Forks (sub-agents, summarisers):</b> a side call that rebuilds <code>system</code>, <code>tools</code> or <code>model</code> with any difference misses the parent’s cache entirely. Copy them verbatim and append the fork-specific content at the end.</li><li><b>Pre-warming:</b> before user-visible traffic (app start, after a deploy), send the request with <code>max_tokens: 0</code>. It writes the cache at your breakpoint, returns <code>content: []</code> with <code>stop_reason: "max_tokens"</code>, and bills only the write. Skip it when traffic is continuous or the prefix is tiny.</li><li><b>Long turns:</b> a breakpoint looks back at most 20 positions for an earlier entry. A single turn that appends more than ~20 blocks of text or images can push the previous entry out of reach; add an intermediate breakpoint every ~15 positions.</li></ul>',
          code: `# fan-out that reads the cache instead of writing it N times
with client.messages.stream(**shared_prefix_request) as s:
    first = next(iter(s))            # wait for the first streamed event
    leader = s.get_final_message()
# now the entry exists; the rest read it
others = [client.messages.create(**req) for req in variant_requests]

# pre-warm at startup
client.messages.create(**shared_prefix_request, max_tokens=0)`,
          tip: 'A worked example: a 40-step run with a 12k-token prefix and 1.5k tokens added per step on Opus 5.5 re-sends about 1.65 million input tokens. No caching ≈ $6.60; with caching ≈ $1.00 (reads at 5%, plus the 1.25× write premium on each new tail). The run itself did not change.',
        },
      ],
      gotchas: [
        '<code>cache_control</code> markers do nothing if the prefix changes. Fix the ordering first, then add markers.',
        'A prefix under the model’s minimum (512 tokens on Opus 5.5) silently does not cache. Check <code>cache_creation_input_tokens</code> on the first request.',
        'Automatic caching on a prompt that ends in unique per-request content writes an entry nobody reads back — pure surcharge. Put an explicit marker at the end of the <i>shared</i> part.',
        'Parallel requests started at the same moment do not share a cache entry. Stagger the first one.',
        'A model switch has no escape hatch: caches are model-scoped. Changing the main loop’s model mid-run throws away the whole cache.',
      ],
      tryit: [
        { task: 'Run your agent loop and print <code>cache_read_input_tokens</code> per step. Is it growing every step? If it is zero, find the invalidator by diffing two consecutive request bodies.', hint: 'Dump <code>json.dumps(request, sort_keys=True)</code> to a file per step and use <code>diff</code>.', sol: `import json, difflib
bodies = []  # append json.dumps(req, sort_keys=True, indent=1) per step
a, b = bodies[-2].splitlines(), bodies[-1].splitlines()
for line in difflib.unified_diff(a, b, lineterm="", n=0):
    if not line.startswith(("---", "+++", "@@")) and "cache_control" not in line:
        print(line)   # the first difference inside the overlap is the invalidator` },
        { task: 'Move the current date out of your system prompt into a message, re-run, and compare the cost of a 10-step run before and after.', sol: `SYSTEM = "You are a research agent. Use tools before answering."   # frozen
messages = [{"role": "user", "content": f"Today is {date.today()}. {goal}"}]
# the date now sits after the cached prefix; the tools+system cache survives every day` },
        { task: 'Add the CI assertion: two identical requests, the second must have <code>cache_read_input_tokens &gt; 0</code>. Make it fail on purpose by appending a timestamp to the system prompt.', sol: `def test_cache():
    req = dict(model="claude-opus-5-5", max_tokens=16, tools=TOOLS,
               system=[{"type": "text", "text": SYSTEM, "cache_control": {"type": "ephemeral"}}],
               messages=[{"role": "user", "content": "ping"}])
    client.messages.create(**req)
    r2 = client.messages.create(**req)
    assert r2.usage.cache_read_input_tokens > 0, "prefix not cached"` },
      ],
      quiz: [
        { q: 'What does the prompt cache match on?', opts: ['Any identical block anywhere in the prompt', 'The exact bytes of the prompt prefix up to a breakpoint', 'The system prompt only', 'Tool names'], a: 1, why: 'It is a prefix match on rendered bytes. One changed byte at position N invalidates everything from N onward.' },
        { q: 'Where should a timestamp go if you really need one?', opts: ['At the start of the system prompt', 'In the tool descriptions', 'After the cached prefix, in a message', 'In the model name'], a: 2, why: 'Anything volatile belongs after the last breakpoint. A timestamp at the front invalidates the whole prompt every request.' },
        { q: 'A healthy agent loop shows which pattern in usage?', opts: ['Large cache_creation every step', 'Growing cache_read, small cache_creation, small input_tokens', 'Zero cache_read, large input_tokens', 'Equal values in all three'], a: 1, why: 'Reads should cover the whole prior prefix; writes should be only what the last turn added.' },
        { q: 'How much do cache reads cost on Opus 5.5 compared with normal input?', opts: ['50%', '25%', '10%', '5%'], a: 3, why: 'Opus 5.5 cache reads are $0.20 per million tokens against $4 for input — 5%.' },
        { q: 'You want to change an instruction mid-session without losing the cache. What do you do?', opts: ['Edit the top-level system prompt', 'Append a role: "system" message to messages', 'Rebuild the tools list', 'Switch to a cheaper model'], a: 1, why: 'A mid-conversation system message sits after the history; the cached prefix stays byte-identical.' },
        { q: 'Ten parallel requests share a 50k-token prefix and start at the same time. What happens?', opts: ['Nine read the cache', 'All ten pay full price', 'They are rejected', 'Only the first is billed'], a: 1, why: 'An entry becomes readable only after the first response starts streaming. Stagger: send one, wait for its first token, then the rest.' },
      ],
      keywords: ['prompt caching', 'prefix match', 'cache_control', 'ephemeral', 'breakpoint', 'TTL', 'cache read', 'cache write', 'silent invalidator', 'stable prefix', 'automatic caching', 'pre-warming', 'cache diagnostics', 'fan-out'],
      docs: [
        ['Prompt caching', 'https://platform.claude.com/docs/en/build-with-claude/prompt-caching'],
        ['Tool use', 'https://platform.claude.com/docs/en/build-with-claude/tool-use'],
      ],
      related: ['request-anatomy', 'append-only-history', 'context-management', 'cost-latency', 'multi-agent'],
    },

    // ───────────────────────────── append-only-history ─────────────────────────────
    {
      id: 'append-only-history',
      stage: 'deep',
      level: 3,
      e: '📜',
      title: 'Append-only history: thinking blocks and the history-editing check',
      one: 'A conversation is a log you <b>append</b> to, never a document you edit. On current models each thinking block is signed against everything that came before it; change an earlier turn and the API can reject the request. The same discipline is what keeps the prompt cache warm.',
      why: 'Many harnesses quietly rewrite history. They inject a reminder and delete it next turn, trim old tool results, rebuild the system prompt when a flag changes, or re-serialise the assistant message. On Opus 5.5 and Fable 5.1 those edits now have a name — <i>preserved thinking</i> — and a consequence: for accounts created on or after 31 August 2026 the request fails with a 400. For older accounts it silently degrades the cache and the reasoning. Either way, "append-only" is now a correctness requirement, not a style choice.',
      remember: 'Never edit, reorder or delete an earlier turn. Append. If you must trim, use server-side compaction, or start a new conversation from a summary.',
      analogy: { e: '🧾', t: 'An accountant’s ledger is append-only. You never erase a line; you add a correcting line below. Auditors check that every page matches the one before it. A thinking block is a line that says "given everything above me, I decided this" — if you change the lines above, the signature no longer matches, and the auditor (the API) rejects the book.' },
      sections: [
        {
          h: 'What a thinking block is bound to',
          p: '<p>On Opus 5.5 (and Fable 5.1 / Mythos 5.1) a <code>thinking</code> block’s <code>signature</code> records two things:</p><ol><li><b>The model that produced it.</b> Another model cannot read it. When you switch models mid-conversation the API drops the block before the model sees it — the request succeeds, the dropped block is not billed, and the new model re-plans without that reasoning.</li><li><b>The conversation prefix that produced it</b>: the top-level <code>system</code>, the set of <code>tools</code>, and every message before the block (after a server-side compaction, the prefix starts at the compaction block). Each block also chains to the previous thinking block.</li></ol><p>When the transcript comes back, the API checks that prefix is unchanged. This is the <b>history-editing check</b> (the API calls it the prefix check; the field names say <code>prefix_mismatch_behavior</code>).</p>',
          code: `# the only correct way to carry a turn forward: unchanged
messages.append({"role": "assistant", "content": response.content})
messages.append({"role": "user", "content": tool_results})

# WRONG: re-serialising the assistant turn breaks ids and signatures
messages.append({"role": "assistant",
                 "content": [{"type": "text", "text": response.content[-1].text}]})`,
          tip: 'Keep passing thinking blocks back even when you switch models. The API drops what the target cannot read, unbilled; stripping them yourself can cause ordering and signature errors, and a block left in place is read again when the conversation returns to a model that can read it.',
        },
        {
          h: 'Who is enforced, and what the error looks like',
          p: '<table class="cmp-table"><tr><th>Account</th><th>Opus 5.5 / Fable 5.1</th><th>Mythos 5.1</th></tr><tr><td>Created on or after 2026-08-31</td><td>Enforced by default: an edited history that replays a thinking block → 400</td><td>Enforced</td></tr><tr><td>Created before</td><td>Not enforced by default: a mismatched block still reaches the model (with the beta header it is listed in <code>input_transformations</code> as <code>thinking_mismatch_allowed</code>). Setting <code>thinking.block_binding.prefix_mismatch_behavior</code> to <code>"error"</code> or <code>"drop_block"</code> opts the request into the check</td><td>Enforced</td></tr></table><p>The error is decided before any output and is deterministic — retrying the same body fails the same way:</p>',
          code: `# 400 invalid_request_error
messages.5.content.0: Invalid \`signature\` in \`thinking\` block. The block is bound to a
different conversation. Remove the block, or set
\`thinking.block_binding.prefix_mismatch_behavior\` to "drop_block". That setting requires the
\`thinking-binding-controls-2026-08-01\` value in the \`anthropic-beta\` header.`,
          lang: 'text',
          tip: 'If you ship a tool that other people run with their own API keys, test with the field set: your users on new organisations are enforced before you are. Claude Code, claude.ai, the Agent SDK and Managed Agents already keep the prefix intact; a harness that builds <code>messages</code> itself must check.',
        },
        {
          h: 'What breaks later blocks, and what keeps them valid',
          p: '<table class="cmp-table"><tr><th>❌ Invalidates every later thinking block</th><th>✅ Keeps them valid</th></tr><tr><td>Editing, reordering or removing an earlier turn — including deleting old tool results client-side</td><td>Appending messages (user, assistant, tool results, <code>role: "system"</code>)</td></tr><tr><td>Injecting per-request text into an earlier turn and removing or rebuilding it next request</td><td>A turn-scoped <code>clear_at</code> reminder or a reminder text block left in place, earlier copies kept</td></tr><tr><td>Rebuilding the top-level <code>system</code> or the <code>tools</code> array between requests</td><td>Reordering <code>tools</code> without changing them; adding a <code>defer_loading: true</code> tool nothing has referenced yet</td></tr><tr><td>Removing a thinking block from the <i>middle</i> of the history</td><td>Removing a <i>leading</i> run of thinking blocks, oldest first</td></tr><tr><td>An image or document URL in an earlier turn that serves different bytes later</td><td>Changing any parameter outside system/tools/messages: <code>max_tokens</code>, <code>output_config</code>, <code>tool_choice</code>, <code>metadata</code>; adding or moving <code>cache_control</code> markers</td></tr><tr><td></td><td>Server-side compaction and context editing — the check compares the conversation <i>as you sent it</i>, not the server’s edited copy</td></tr></table>',
          code: `# the append-only replacement for each common edit
# 1. "edit the system prompt mid-session"  → append a system message
messages.append({"role": "system", "content": "From now on, answer in Hindi."})

# 2. "inject a reminder, delete it next turn" → leave it; add a fresh one each turn
messages.append({"role": "system", "clear_at": "next_user_message",
                 "content": "Check the inbox before running more code."})   # beta header needed

# 3. "trim old tool results" → let the server clear them (context editing)
response = client.beta.messages.create(
    model="claude-opus-5-5", max_tokens=16000, tools=TOOLS, system=FROZEN, messages=messages,
    betas=["context-management-2025-06-27"],
    context_management={"edits": [{"type": "clear_tool_uses_20250919"}]},
)

# 4. "reference a file again later" → upload once, send the file_id, not a changing URL`,
          widget: { id: 'append-only', title: 'Edit the history, see what breaks', try: 'apply each edit to a transcript and watch whether the later thinking blocks survive the check.' },
        },
        {
          h: 'Compaction that stays append-only',
          p: '<p>Long runs must shrink the history somehow. Only some shapes survive the check:</p><table class="cmp-table"><tr><th>Shape</th><th>Verdict</th></tr><tr><td><b>Server-side compaction</b> (beta <code>compact-2026-01-12</code>): the API summarises earlier context into a compaction block you keep in the history</td><td>✅ Not an edit. After it, the checked prefix starts at the compaction block.</td></tr><tr><td><b>Context editing</b> (clear old tool results or thinking server-side)</td><td>✅ Not an edit.</td></tr><tr><td><b>Simple client-side compaction</b>: summarise the whole conversation into one message, start the <i>next</i> request from that summary plus the new user turn, replay nothing else</td><td>✅ Nothing carried over is tied to the old transcript. Recommended client-side shape; the cache resets once.</td></tr><tr><td><b>Keep-tail compaction</b>: summarise older turns, replay the most recent turns verbatim</td><td>❌ The retained turns’ thinking blocks were created with the full history present. Strip thinking from the retained turns (text and tool calls may stay) or set <code>drop_block</code>.</td></tr><tr><td><b>Background compaction</b>: swap a summary in while the conversation continues</td><td>❌ Every block after the swap point predates it. Needs <code>drop_block</code> on every request that still carries pre-swap blocks.</td></tr></table><p>And never compact in the middle of a tool round: an assistant turn whose <code>tool_use</code> is still waiting for its <code>tool_result</code> must go back with its thinking intact.</p>',
          code: `def simple_compact(messages, goal):
    """Replace the whole history with one summary. Replay nothing else."""
    summary = summarise(messages)          # one cheap model call, no thinking replayed
    return [{"role": "user", "content": f"Goal: {goal}\\n\\nWhat happened so far:\\n{summary}"}]

if prompt_size(response.usage) > 0.7 * LIMIT and not pending_tool_round(messages):
    messages = simple_compact(messages, goal)`,
          tip: 'Server-side compaction has one rule of its own: append <code>response.content</code> (not just the text) on every turn, because the compaction block lives inside it. Extract only the text and the compaction state is silently lost.',
        },
        {
          h: 'Measuring instead of guessing: drop_block and input_transformations',
          p: '<p>The beta header <code>thinking-binding-controls-2026-08-01</code> gives you a test harness for your harness:</p><ul><li><code>thinking.block_binding.prefix_mismatch_behavior: "error"</code> — a mismatch fails the request (use this in CI so an accidental edit fails the build).</li><li><code>"drop_block"</code> — the API drops the first mismatched block <b>and every thinking block after it</b>, the request proceeds, and the response carries a top-level <code>input_transformations</code> array naming each drop with a <code>reason</code>: <code>prefix_binding_mismatch</code> (your history changed) or <code>model_binding_mismatch</code> (the conversation switched models — expected, not a bug).</li></ul><p>Setting the field opts the request into the check from any account, which is how you test before your organisation is enforced.</p>',
          code: `response = client.beta.messages.create(
    model="claude-opus-5-5", max_tokens=16000, tools=TOOLS, system=FROZEN, messages=messages,
    thinking={"type": "adaptive", "block_binding": {"prefix_mismatch_behavior": "drop_block"}},
    betas=["thinking-binding-controls-2026-08-01"],
)
for t in response.input_transformations or []:
    if t.get("type") == "thinking_dropped":
        log.warning("thinking dropped at %s: %s", t.get("path"), t.get("reason"))
# an empty array on every turn of a normal session = your history is intact`,
          tip: 'The drop applies to that request only. Either keep sending <code>drop_block</code> for the rest of the session, or remove the failing blocks from your history yourself. Ignore entry types you do not recognise; later checks add values.',
        },
        {
          h: 'The three-step self-check',
          p: '<p>Run this once before you trust a harness, and again after any change to how it builds <code>messages</code>:</p><ol><li><b>Capture</b> the full request body of every call in a normal multi-step session (JSON, keys sorted).</li><li><b>Diff</b> each pair of consecutive bodies, ignoring <code>cache_control</code> markers. The previous body must reappear <i>unchanged</i> as a prefix of the next one. Anything else inside the overlap is an edit — find the code that made it and replace it with its append-only form.</li><li><b>Replay</b> the session with <code>prefix_mismatch_behavior: "drop_block"</code> and log <code>input_transformations</code>. Every turn should be empty (confirm the check is live by running one deliberately edited replay that produces an entry). In CI use <code>"error"</code>.</li></ol><p>The payoff is double: a harness that passes this check also keeps its prompt cache warm, because the two rules are the same rule.</p>',
          code: `def check_append_only(bodies):
    """bodies: list of json.dumps(request, sort_keys=True) per step."""
    strip = lambda s: s.replace('"cache_control": {"type": "ephemeral"}', "")
    for i in range(1, len(bodies)):
        prev, cur = strip(bodies[i - 1]), strip(bodies[i])
        # the previous messages array must be a prefix of the current one
        p_msgs = json.loads(prev)["messages"]; c_msgs = json.loads(cur)["messages"]
        if c_msgs[:len(p_msgs)] != p_msgs:
            k = next(j for j, (a, b) in enumerate(zip(p_msgs, c_msgs)) if a != b)
            raise AssertionError(f"step {i}: messages[{k}] changed between requests")
        for key in ("system", "tools", "model"):
            if json.loads(prev).get(key) != json.loads(cur).get(key):
                raise AssertionError(f"step {i}: top-level {key} changed")`,
        },
      ],
      gotchas: [
        'Deleting old tool results client-side is an edit. Use server-side context editing instead.',
        'Keep-tail compaction feels safe because the kept turns are unchanged — but their thinking blocks were signed with the full history present. Strip their thinking or use <code>drop_block</code>.',
        'Switching models produces <code>model_binding_mismatch</code> drops. That is expected; a <code>prefix_binding_mismatch</code> is a bug in your code.',
        'The token-counting endpoint runs the same check. A count request on an edited history fails too.',
        'The check compares what <i>you</i> sent, not the server’s edited copy — so server-side compaction and context editing are always safe.',
      ],
      tryit: [
        { task: 'Add request-body capture to your harness (one JSON file per step) and run the <code>check_append_only</code> function above over a 10-step session.', sol: `# in the loop, before each call
with open(f"runs/{rid}/req-{step:03}.json", "w") as f:
    json.dump(request_kwargs, f, sort_keys=True, default=str)
# afterwards
bodies = [open(p).read() for p in sorted(glob(f"runs/{rid}/req-*.json"))]
check_append_only(bodies)` },
        { task: 'Find one history edit in your harness (a deleted reminder, a trimmed tool result, a rebuilt system prompt) and replace it with its append-only form from the table.', hint: 'The most common one is a reminder that is inserted and then removed. Leave it in and append a fresh copy instead.', sol: `# before: messages = [m for m in messages if not m.get("_reminder")]  (edit!)
# after: leave earlier reminders in place; append a new one after the tool results
messages.append({"role": "user", "content": [*tool_results,
    {"type": "text", "text": "Reminder: you have 2 steps left."}]})` },
        { task: 'Replay a saved session with <code>prefix_mismatch_behavior: "drop_block"</code> and print <code>input_transformations</code> per turn. Then edit one early message on purpose and replay again.', sol: `for step, req in enumerate(saved_requests):
    r = client.beta.messages.create(**req,
        thinking={"type": "adaptive", "block_binding": {"prefix_mismatch_behavior": "drop_block"}},
        betas=["thinking-binding-controls-2026-08-01"])
    print(step, r.input_transformations)   # [] every turn = intact; an entry = an edit before it` },
      ],
      quiz: [
        { q: 'What is a thinking block’s signature bound to on Opus 5.5?', opts: ['Only the model', 'The model and the conversation prefix before the block', 'The tool_use id', 'The user’s API key'], a: 1, why: 'Both: the producing model, and the system prompt, tool set and every earlier message.' },
        { q: 'Which of these is an allowed change between two requests?', opts: ['Deleting an old tool result client-side', 'Appending a role: "system" message after the latest user turn', 'Rewording a reminder injected two turns ago', 'Rebuilding the tools array with one tool removed'], a: 1, why: 'Appending is always fine. The other three edit the prefix that later thinking blocks were signed against.' },
        { q: 'Which client-side compaction shape survives the history-editing check?', opts: ['Keep-tail: summarise old turns, replay the last five verbatim', 'Background: swap in a summary while the run continues', 'Simple: one summary message, then only new turns', 'Any shape, as long as the summary is accurate'], a: 2, why: 'Simple compaction carries nothing tied to the old transcript. Keep-tail and background replay thinking blocks created with a different history.' },
        { q: 'A replay with drop_block reports model_binding_mismatch. What does it mean?', opts: ['Your code edited history', 'The conversation switched models — expected', 'The API key is wrong', 'The tool schema changed'], a: 1, why: 'model_binding_mismatch is the model switch case. prefix_binding_mismatch is the one that points at your code.' },
        { q: 'What is the first step of the self-check?', opts: ['Strip all thinking blocks', 'Capture the full request body of every step', 'Switch to Haiku', 'Delete cache_control markers'], a: 1, why: 'Capture, then diff consecutive bodies (the previous one must be a prefix of the next), then replay with drop_block.' },
        { q: 'Why do append-only history and prompt caching go together?', opts: ['They are unrelated', 'Both depend on the prefix of the prompt staying byte-identical', 'Caching requires thinking to be off', 'Append-only history disables caching'], a: 1, why: 'The cache matches on the prefix; the signature is bound to the prefix. One discipline serves both.' },
      ],
      keywords: ['append-only', 'preserved thinking', 'signature', 'history-editing check', 'prefix_mismatch_behavior', 'drop_block', 'input_transformations', 'thinking-binding-controls', 'clear_at', 'context editing', 'simple compaction', 'keep-tail compaction'],
      docs: [
        ['Extended thinking', 'https://platform.claude.com/docs/en/build-with-claude/extended-thinking'],
        ['Prompt caching', 'https://platform.claude.com/docs/en/build-with-claude/prompt-caching'],
      ],
      related: ['request-anatomy', 'cache-aware-harness', 'context-management', 'run-state-machine', 'observability'],
    },

    // ───────────────────────────── streaming-harness ─────────────────────────────
    {
      id: 'streaming-harness',
      stage: 'deep',
      level: 3,
      e: '🌊',
      title: 'Streaming inside the harness',
      one: 'Streaming means the API sends the response as it is generated, event by event, instead of one block at the end. For an agent it is not a nice-to-have: long outputs time out without it, a 128K <code>max_tokens</code> requires it, and users need to see tool activity while a 40-second step runs.',
      why: 'A non-streaming request that may run for minutes drops the connection before the answer arrives; the SDK even refuses such requests up front. And an agent that shows nothing for a whole step feels broken. Streaming fixes both, but it moves some work to you. Tool inputs arrive in fragments, and with eager streaming you become responsible for validating them before anything runs.',
      remember: 'Stream by default. Accumulate, then validate the parsed tool input against the schema, and never run a tool from a max_tokens or refusal turn.',
      analogy: { e: '📻', t: 'A non-streaming request is a letter: you wait, then read it all. Streaming is a radio broadcast: words arrive as they are spoken. You can react early — show the user something, start preparing a tool — but if the broadcast cuts out mid-sentence, you must notice that the sentence was never finished before you act on it.' },
      sections: [
        {
          h: 'The event sequence',
          p: '<p>A streamed response is a sequence of server-sent events. In order:</p><table class="cmp-table"><tr><th>Event</th><th>Carries</th><th>When</th></tr><tr><td><code>message_start</code></td><td>Message metadata, initial <code>usage</code> (input tokens)</td><td>Once at the start</td></tr><tr><td><code>content_block_start</code></td><td>The type of the new block: <code>text</code>, <code>thinking</code> or <code>tool_use</code> (with its <code>id</code> and <code>name</code>)</td><td>Per block</td></tr><tr><td><code>content_block_delta</code></td><td><code>text_delta</code> (text), <code>thinking_delta</code> (reasoning), or <code>input_json_delta</code> with a <code>partial_json</code> fragment (tool input)</td><td>Many per block</td></tr><tr><td><code>content_block_stop</code></td><td>Block finished</td><td>Per block</td></tr><tr><td><code>message_delta</code></td><td><code>stop_reason</code> and final <code>usage</code> (output tokens)</td><td>Once near the end</td></tr><tr><td><code>message_stop</code></td><td>Done</td><td>Once</td></tr></table><p>The tool input arrives as JSON <b>fragments</b> inside <code>input_json_delta</code> events. You concatenate <code>partial_json</code> and parse the result once the block stops. The SDK helper does this for you.</p>',
          code: `with client.messages.stream(
    model="claude-opus-5-5", max_tokens=64000,
    thinking={"type": "adaptive", "display": "summarized"},
    tools=tools, system=SYSTEM, messages=messages,
) as stream:
    for event in stream:
        if event.type == "content_block_start":
            if event.content_block.type == "tool_use":
                ui.tool_started(event.content_block.name)
        elif event.type == "content_block_delta":
            if event.delta.type == "text_delta":
                ui.text(event.delta.text)
            elif event.delta.type == "thinking_delta":
                ui.thinking(event.delta.thinking)
            elif event.delta.type == "input_json_delta":
                ui.tool_input_fragment(event.delta.partial_json)
        elif event.type == "message_delta":
            ui.stop_reason(event.delta.stop_reason)
    response = stream.get_final_message()     # the accumulated Message, same shape as create()`,
          tip: '<code>get_final_message()</code> returns the complete message after the stream ends. Even if you do not render events, use <code>stream()</code> + <code>get_final_message()</code> for long requests: you get timeout protection for free.',
          widget: { id: 'stream-sim', title: 'Watch a streamed tool call arrive', try: 'play the stream, then cut it off at max_tokens and see what the parsed tool input looks like.' },
        },
        {
          h: 'Why the harness should stream by default',
          p: '<ul><li><b>Timeouts.</b> A non-streaming request holds an idle connection open until the whole response exists. The SDK refuses non-streaming requests it estimates will take more than ~10 minutes (it raises a <code>ValueError</code> for large <code>max_tokens</code>), and proxies drop idle connections earlier.</li><li><b>Long outputs.</b> Up to 128K output tokens are allowed on Opus 5.5 — only with streaming.</li><li><b>Responsiveness.</b> Users see tool names and progress while a step runs. "Searching tickets…" for 20 seconds beats a blank screen for 20 seconds.</li><li><b>Early reactions.</b> The harness can start a tool, or show a tool’s arguments for approval, as soon as the <code>tool_use</code> block is complete — before the model has finished its text.</li></ul>',
          code: `# simplest form: text only, no event handling
with client.messages.stream(
    model="claude-opus-5-5", max_tokens=64000,
    messages=[{"role": "user", "content": "Write the migration plan."}],
) as stream:
    for text in stream.text_stream:
        print(text, end="", flush=True)
    final = stream.get_final_message()
print("\\n", final.usage.output_tokens, "output tokens")`,
          tip: 'Default <code>max_tokens</code> for streaming requests can be generous (~64,000) because timeouts are no longer a concern; for non-streaming requests stay around 16,000.',
        },
        {
          h: 'Eager input streaming: faster, and now your job to validate',
          p: '<p>By default the API <b>buffers</b> each tool-input parameter and validates it before emitting any <code>input_json_delta</code>. For <code>{"path": "x"}</code> that is invisible. For a tool that takes a file body or a code block, nothing arrives until the whole parameter exists — a 20K-token parameter is minutes of silence.</p><p>Setting <code>eager_input_streaming: true</code> on a tool turns the buffering off: fragments stream as they are generated. The rule from the API reference: set it on every <b>client-defined</b> tool in a <b>streamed</b> request. Not on non-streaming requests (ignored), not on server tools (invalid field).</p><p>The price: the API no longer validates or coerces that input. So the accumulated JSON can be (a) cut off at <code>max_tokens</code>, or (b) malformed. The SDK parses it with a <i>tolerant</i> parser, which means malformed input often comes back as a silently truncated object rather than an exception.</p>',
          code: `tools = [{
    "name": "write_file",
    "description": "Write text to a file at the given path inside the project.",
    "eager_input_streaming": True,          # stream the big 'contents' parameter as it is generated
    "input_schema": {
        "type": "object",
        "properties": {"path": {"type": "string"}, "contents": {"type": "string"}},
        "required": ["path", "contents"],
        "additionalProperties": False,
    },
}]`,
          tip: 'The typed tool-runner helpers (<code>@beta_tool</code> on a function with typed parameters, <code>betaZodTool</code> in TypeScript) validate for you and never call your function on bad input. In a manual loop, you validate.',
        },
        {
          h: 'The four guards before a streamed tool runs',
          p: '<ol><li><b>Validate the parsed input against the schema</b> (a Pydantic model, or explicit type checks). A failure is treated exactly like invalid JSON.</li><li><b>Check <code>stop_reason</code> before running anything.</b> <code>max_tokens</code> with a <code>tool_use</code> present means the input is probably truncated — it still parses. <code>refusal</code> can cut a tool call off mid-input. Run nothing from either turn.</li><li><b>Catch the JSON error the SDK does raise</b> — Python raises <code>ValueError</code> from the stream iterator for JSON it cannot parse at all. Wrap the whole <code>with client.messages.stream(…)</code> block. Catch <i>only</i> that error; let <code>RateLimitError</code>, <code>AuthenticationError</code> and friends propagate.</li><li><b>When validation fails and you still hold the block</b>, do not run the tool: return the raw input to the model as an error result so it can retry. When the SDK raised before the block completed, there is no <code>tool_use_id</code> to answer — re-issue the request (bounded).</li></ol>',
          code: `import json
from pydantic import BaseModel, ValidationError

class WriteFileArgs(BaseModel):
    path: str
    contents: str

json_retries = 0
while True:
    try:
        with client.messages.stream(model="claude-opus-5-5", max_tokens=64000,
                                    tools=tools, system=SYSTEM, messages=messages) as stream:
            for event in stream:
                pass                                   # render events here
            response = stream.get_final_message()
        json_retries = 0
    except ValueError:                                 # unparseable JSON, raised by the iterator
        json_retries += 1
        if json_retries > 2:
            raise
        continue                                       # no tool_use_id exists yet: re-issue the turn

    if response.stop_reason == "pause_turn":
        messages.append({"role": "assistant", "content": response.content}); continue
    tool_uses = [b for b in response.content if b.type == "tool_use"]
    if response.stop_reason == "refusal" or not tool_uses:
        break                                          # nothing to run
    if response.stop_reason == "max_tokens":
        raise RuntimeError("tool input truncated; retry with a higher max_tokens")

    results = []
    for block in tool_uses:
        try:
            args = WriteFileArgs(**block.input)         # guard 1: schema validation
        except (ValidationError, TypeError):
            results.append({"type": "tool_result", "tool_use_id": block.id, "is_error": True,
                            "content": json.dumps({"INVALID_JSON": json.dumps(block.input)})})
            continue
        results.append({"type": "tool_result", "tool_use_id": block.id,
                        "content": run_tool(block.name, args.model_dump())})
    messages.append({"role": "assistant", "content": response.content})
    messages.append({"role": "user", "content": results})`,
          tip: 'Schema validation is not path validation. A model-supplied <code>path</code> is untrusted output: resolve it and reject anything that escapes the project root (<code>..</code>, absolute paths, symlinks) before writing.',
        },
        {
          h: 'Harness events alongside model events',
          p: '<p>The model’s stream is one source of events; the harness is another. A good UI (or log) merges both into one timeline. Define a small event vocabulary and emit it from the loop:</p><table class="cmp-table"><tr><th>Event</th><th>Emitted when</th><th>Shows the user</th></tr><tr><td><code>step_started</code> / <code>step_finished</code></td><td>Each model call</td><td>Step counter, tokens, cost so far</td></tr><tr><td><code>thinking</code></td><td><code>thinking_delta</code> (with <code>display: "summarized"</code>)</td><td>A short "thinking…" summary</td></tr><tr><td><code>text</code></td><td><code>text_delta</code></td><td>The answer, as it is written</td></tr><tr><td><code>tool_started</code></td><td><code>tool_use</code> block complete and validated</td><td>"Reading src/config.py…"</td></tr><tr><td><code>tool_finished</code></td><td>Tool returned</td><td>Duration, size, error flag</td></tr><tr><td><code>approval_needed</code></td><td>Permission gate pauses</td><td>The resolved arguments and Allow / Deny</td></tr><tr><td><code>stopped</code></td><td>Any stop condition</td><td>Why the run ended</td></tr></table>',
          code: `def emit(kind, **fields):
    event = {"ts": time.time(), "run": rid, "kind": kind, **fields}
    trace.write(json.dumps(event) + "\\n")       # the same line feeds the trace file
    ui_queue.put(event)                          # and the UI (SSE / websocket)

emit("step_started", n=step)
with client.messages.stream(**req) as stream:
    for ev in stream:
        if ev.type == "content_block_delta" and ev.delta.type == "text_delta":
            emit("text", text=ev.delta.text)
    response = stream.get_final_message()
emit("step_finished", n=step, usage=response.usage.model_dump(), stop=response.stop_reason)`,
          tip: 'On Opus 5.5 the short notes the model writes between tool calls come back as <code>thinking</code> blocks, empty by default. If your UI only renders <code>text</code>, long agentic turns look silent. Set <code>thinking.display</code> to <code>"summarized"</code> (or <code>"updates"</code>, beta) and render non-empty thinking blocks ahead of the tool call they precede.',
        },
        {
          h: 'Errors and interruptions mid-stream',
          p: '<ul><li><b>Connection lost</b> (<code>APIConnectionError</code>): you have a partial response and no final <code>usage</code>. Discard it and retry the step — nothing was appended, so the history is still consistent.</li><li><b>Rate limited</b> (<code>RateLimitError</code>): back off and retry; the SDK already retries twice by default.</li><li><b><code>max_tokens</code> mid tool call</b>: the <code>tool_use</code> block is incomplete. Do not run it; raise <code>max_tokens</code> or ask the model for a smaller change (for a file write, "write it in two parts").</li><li><b>The user cancels</b>: close the stream (leaving the <code>with</code> block does it), append nothing, mark the run cancelled at a safe point.</li></ul>',
          code: `try:
    with client.messages.stream(**req) as stream:
        for text in stream.text_stream:
            if cancel_flag.is_set():
                break                       # leaving the block closes the stream
            print(text, end="", flush=True)
        response = stream.get_final_message() if not cancel_flag.is_set() else None
except anthropic.APIConnectionError:
    log.warning("connection lost mid-stream; retrying step %d", step)   # history untouched
    response = None
except anthropic.RateLimitError:
    time.sleep(backoff(step)); response = None
if response is None:
    continue                                # retry the same step`,
        },
      ],
      gotchas: [
        'Setting <code>eager_input_streaming</code> on a non-streaming request does nothing; on a server tool it is an invalid field; on an old Bedrock deployment it is a 400. Set it only on client tools in streamed requests.',
        'A truncated tool input usually parses as a <i>valid</i> partial object. Only <code>stop_reason == "max_tokens"</code> tells you it was cut off.',
        'Catching <code>Exception</code> around the stream hides auth and rate-limit errors as "bad JSON". Catch <code>ValueError</code> only.',
        '<code>message_delta</code> carries the output token count; <code>message_start</code> carries the input count. Read both for a correct cost.',
        'A UI that renders only <code>text</code> deltas goes quiet on Opus 5.5 during long tool loops, because progress notes arrive as thinking blocks.',
      ],
      tryit: [
        { task: 'Convert your loop from <code>messages.create</code> to <code>messages.stream</code> + <code>get_final_message()</code>. Print tool names as soon as their <code>content_block_start</code> arrives.', sol: `with client.messages.stream(model="claude-opus-5-5", max_tokens=64000,
                            tools=tools, system=SYSTEM, messages=messages) as stream:
    for ev in stream:
        if ev.type == "content_block_start" and ev.content_block.type == "tool_use":
            print("→", ev.content_block.name, file=sys.stderr)
    response = stream.get_final_message()` },
        { task: 'Add <code>eager_input_streaming: True</code> to a <code>write_file</code> tool and ask the agent to write a 300-line file. Watch the fragments arrive. Then set <code>max_tokens=200</code> and confirm your loop refuses to run the truncated call.', hint: 'Check <code>response.stop_reason</code> before dispatch.', sol: `# ... stream as above, then:
if response.stop_reason == "max_tokens" and any(b.type == "tool_use" for b in response.content):
    print("truncated tool input — not running it; raise max_tokens")` },
        { task: 'Validate the parsed input with a Pydantic model and, on failure, return the <code>INVALID_JSON</code> error result. Trigger it by giving the schema an extra required field the model does not know about.', sol: `class Args(BaseModel):
    path: str
    contents: str
    checksum: str            # the model never sends this → ValidationError
try:
    args = Args(**block.input)
except ValidationError:
    results.append({"type": "tool_result", "tool_use_id": block.id, "is_error": True,
                    "content": json.dumps({"INVALID_JSON": json.dumps(block.input)})})` },
      ],
      quiz: [
        { q: 'Which event carries a fragment of a tool’s input?', opts: ['message_start', 'content_block_delta with input_json_delta', 'content_block_stop', 'message_delta'], a: 1, why: 'Tool inputs stream as partial_json fragments inside input_json_delta events; you concatenate them and parse at content_block_stop.' },
        { q: 'When should a client tool have eager_input_streaming: true?', opts: ['Always, on every request', 'On streamed requests only, for client-defined tools', 'On server tools like web_search', 'Never — it is deprecated'], a: 1, why: 'It is the default rule for streamed requests with client tools. It is ignored on non-streaming requests and invalid on server tools.' },
        { q: 'With eager streaming, the parsed tool input looks valid but stop_reason is max_tokens. What do you do?', opts: ['Run the tool', 'Do not run it; retry with a higher max_tokens', 'Append the turn and continue like pause_turn', 'Return it as end_turn'], a: 1, why: 'A truncated input usually parses as a valid partial object. The stop reason is the only signal that it was cut off.' },
        { q: 'Which exception should the stream wrapper catch for unparseable tool JSON in Python?', opts: ['Exception', 'ValueError only', 'RateLimitError', 'KeyError'], a: 1, why: 'The SDK raises ValueError from the stream iterator for JSON it cannot parse. Catching more hides real API errors.' },
        { q: 'Why does the SDK refuse a non-streaming request with max_tokens=128000?', opts: ['The model cannot write that much', 'It estimates the idle connection would exceed ~10 minutes and drop', 'Streaming is cheaper', 'Non-streaming requests have no usage block'], a: 1, why: 'Long non-streaming requests hold an idle connection open. Use stream() or override the timeout explicitly.' },
        { q: 'The connection drops mid-stream before get_final_message(). What is the safe recovery?', opts: ['Append the partial text as an assistant turn', 'Discard the partial response and retry the step; history is untouched', 'Mark the run failed', 'Switch models'], a: 1, why: 'Nothing was appended, so the history is still consistent. Retry the same step.' },
      ],
      keywords: ['streaming', 'server-sent events', 'message_start', 'content_block_delta', 'text_delta', 'input_json_delta', 'partial_json', 'thinking_delta', 'message_delta', 'eager_input_streaming', 'get_final_message', 'text_stream', 'tolerant parser', 'INVALID_JSON', 'harness events'],
      docs: [
        ['Streaming', 'https://platform.claude.com/docs/en/build-with-claude/streaming'],
        ['Tool use', 'https://platform.claude.com/docs/en/build-with-claude/tool-use'],
      ],
      related: ['request-anatomy', 'errors-as-feedback', 'parallel-tools', 'deploy-agent', 'observability'],
    },
  ]);
})(window.SD);
