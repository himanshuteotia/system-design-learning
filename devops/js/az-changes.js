// What changed in Foundry — a dated list of changes that matter for people who manage agents, each linked to the
// lesson it affects and to Microsoft's announcement. Sources: the Azure updates feed (azure.microsoft.com/updates,
// read 2026-12-12; only items whose text was read word for word) and Microsoft Learn pages already used in lessons.
// The feed could only be read back to 17 November 2026, so older items here come from the lessons.
(function () {
  const { h } = SD, dv = SD.dv;
  const CHECKED = '2026-12-12';
  const T = { ga: ['✅', 'Now available'], preview: ['🧪', 'New preview'], retire: ['🪦', 'Retirement'], docs: ['📘', 'Docs update'] };
  const U = (id) => 'https://azure.microsoft.com/updates?id=' + id;
  // [date, type, title, what it means for you, lesson, source]
  const CH = [
    ['2026-12-11', 'docs', 'A2A: a request without a version gets 0.3 (preview)', 'Protocol 1.0 is GA and 0.3 is preview — but if the call names no version, Foundry serves 0.3. Set 1.0 for production agents.', 'az-foundry-multiagent', 'https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/enable-agent-to-agent-endpoint'],
    ['2026-12-09', 'docs', 'Cost controls: what they count and who they cover', 'Budgets per project, deployment, agent or session — not per user or Entra group. Tool charges, hosted compute and PTU deployments are not counted. Still applies behind an AI gateway.', 'az-foundry-costs', 'https://learn.microsoft.com/en-us/azure/foundry/concepts/cost-controls'],
    ['2026-12-07', 'docs', 'AI Gateway in Foundry: connecting is not routing', 'Manage → Gateways lists Azure AI Gateway resources; API Management is added under Connections. Only agents whose model is the connected <code>&lt;connection&gt;/&lt;alias&gt;</code> name go through the gateway, and their identity needs Runtime access.', 'az-ai-gateway', 'https://learn.microsoft.com/en-us/azure/foundry/configuration/enable-ai-api-management-gateway-portal'],
    ['2026-11-30', 'docs', 'Token limits for API Management gateways moved out of Foundry', 'Limits made earlier in Foundry are read-only now. Edit them in the API Management policy (<code>llm-token-limit</code>): over the rate → 429, over the quota → 403.', 'az-ai-gateway', 'https://learn.microsoft.com/en-us/azure/foundry/control-plane/how-to-enforce-limits-models'],
    ['2026-11-30', 'docs', 'Agent memory limits written down', '100 scopes per memory store, 10,000 memories per scope, 1,000 searches and 1,000 updates per minute. TTL works only for stores created after TTL support arrived.', 'az-foundry-memory', 'https://learn.microsoft.com/en-us/azure/foundry/agents/concepts/what-is-memory'],
    ['2026-11-24', 'docs', 'Gateway-connected models: tool and feature limits', 'An agent on a <code>&lt;connection&gt;/&lt;alias&gt;</code> model loses guardrails, Foundry IQ, memory, the optimizer and real-time audio; Bing grounding, image generation, computer use and memory search fail with HTTP 400.', 'az-ai-gateway', 'https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/connected-models'],
    ['2026-12-01', 'retire', 'Visual Foundry workflows retired', 'The visual designer is gone. Build multi-agent flows with Microsoft Agent Framework, Logic Apps or A2A instead.', 'az-foundry-multiagent', null],
    ['2026-11-30', 'docs', 'Foundry Control Plane is now “Microsoft Foundry governance”', 'Same Manage area (Fleet, Cost, Operations, Compliance, Quota, Gateways), new name. New Control Plane custom agents can’t be added — register outside agents as external agents.', 'az-foundry-governance', 'https://learn.microsoft.com/en-us/azure/foundry/control-plane/overview'],
    ['2026-11-24', 'preview', 'Optimize agents from insights', 'Foundry suggests and evaluates better instructions and tool descriptions for prompt agents, based on what traces show. Review every suggestion before you ship it.', 'az-foundry-improve', U(581483)],
    ['2026-11-24', 'preview', 'Govern MCP tools with your own gateway', 'MCP tool traffic from agents can go through your AI gateway or API Management — one place for limits, logs and allow-lists.', 'az-foundry-tools', U(581498)],
    ['2026-11-24', 'ga', 'Azure Storage permissions in Foundry IQ', 'Search results follow each user’s storage permissions. Still pass the user’s token, or permission-enabled sources return everything.', 'az-foundry-knowledge', U(581303)],
    ['2026-11-24', 'preview', 'Cost controls for model and agent spending', 'A spending or token budget that sends an Event Grid alert or blocks new requests.', 'az-foundry-costs', U(581323)],
    ['2026-11-24', 'preview', 'Azure Policy for hosted-agent outbound domains', 'Central IT can require an outbound (egress) policy on every hosted agent.', 'az-foundry-hosted-ops', U(581328)],
    ['2026-11-18', 'docs', 'Azure AI Gateway documented as its own product', 'A dedicated AI Gateway resource; Foundry connects it under Manage → Gateways and shares model aliases as connected models. Learn does not state GA or preview, and the Foundry integration is still rolling out.', 'az-ai-gateway', 'https://learn.microsoft.com/en-us/azure/ai-gateway/overview'],
    ['2026-11-23', 'preview', 'Updated guardrails experience', 'Runtime safety controls for agents with classifiers, rules and LLM judges. Agent guardrails stay preview — test changes in a dev project.', 'az-foundry-guardrails', U(581338)],
    ['2026-11-23', 'preview', 'Human annotation for agent evaluations', 'People can rate and tag agent traces, and the results become evaluation datasets.', 'az-foundry-evals', U(581358)],
    ['2026-11-23', 'ga', 'Agent insights', 'Foundry groups recurring failures from agent traces into “insights”, so you see patterns instead of single bad answers.', 'az-foundry-improve', U(581363)],
    ['2026-11-23', 'ga', 'Files knowledge source for Foundry IQ', 'Upload files straight into a managed knowledge source — no storage account or indexer to run.', 'az-foundry-knowledge', U(581368)],
    ['2026-11-23', 'preview', 'Enterprise Knowledge Graph in Foundry IQ', 'A knowledge source that extracts entities and relationships, guided by an ontology.', 'az-foundry-knowledge', U(581333)],
    ['2026-11-23', 'preview', 'IQ Retriever Zero in Foundry IQ', 'Iterative retrieval that searches again within a budget you set.', 'az-foundry-knowledge', U(581343)],
    ['2026-11-23', 'ga', 'Model router supports the Responses API', 'Agents and apps on the Responses API can let the model router pick a model per request.', 'az-foundry-costs', U(581393)],
    ['2026-11-23', 'preview', 'Model router without a deployment', 'Set the model to <code>auto</code> in a request instead of creating a router deployment.', 'az-foundry-costs', U(581378)],
    ['2026-11-23', 'preview', 'Model router with AI Gateway', 'Automatic model choice behind one model alias in the gateway.', 'az-ai-gateway', U(581398)],
    ['2026-11-23', 'ga', 'Hosted agents from your own container registry (VS Code)', 'The Foundry Toolkit for VS Code can deploy hosted agents from your own registry.', 'az-foundry-hosted-ops', U(581478)],
    ['2026-11-21', 'ga', 'Governance policy guidance while building', 'Foundry Canvas and VS Code show which policies apply to agent types, models, toolboxes and guardrails — before you deploy.', 'az-foundry-manage', U(581463)],
    ['2026-11-21', 'preview', 'Copilot harness in Foundry Toolkit for VS Code', 'Agent Builder in VS Code supports prompt agents on the Microsoft Copilot harness.', 'az-foundry-agents', U(581468)],
    ['2026-11-20', 'preview', 'Multi-turn evaluation', 'Grades whole agent conversations, not only single answers.', 'az-foundry-evals', U(581746)],
    ['2026-11-20', 'retire', 'Azure Functions OpenAI extension: support ends 20 April 2027', 'Move function code to the OpenAI, Microsoft Foundry or Azure AI Search SDKs before then.', 'az-functions', U(579952)],
    ['2026-11-17', 'preview', 'Agent Grid', 'Identity-based Zero Trust controls for communication between agents, models and tools.', 'az-foundry-identity', U(580684)],
    ['2026-11-17', 'preview', 'Agent Sandbox cluster extension', 'Isolated per-session sandboxes on Kubernetes for agents that run untrusted code.', 'az-aks-journey', U(580916)],
    ['2026-10-14', 'retire', 'AI Gateway tier of API Management → new resource type', 'API Management resources with sku AIGateway move to <code>Microsoft.ApiManagement/aigateways</code>; new ones of the old kind can’t be created. Old ones work until 15 January 2027, then are permanently removed. Callers change to …ai.gateway.azure.com and Authorization: Bearer. Other API Management tiers are not affected.', 'az-ai-gateway', 'https://learn.microsoft.com/en-us/azure/ai-gateway/ai-gateway-resource'],
    ['2026-09-30', 'retire', 'Trace content moves to AppGenAIContent', 'Since 30 September 2026, recorded prompt and response content goes to its own table. Update queries that read it from AppDependencies or AppTraces.', 'az-foundry-traces', null],
  ];
  CH.sort((a, b) => b[0].localeCompare(a[0]));   // newest first (stable within a day)
  // announced dates still ahead
  const AHEAD = [
    ['2027-01-14', 'gpt-4o 2024-05-13 retires — calls get 410 Gone unless the deployment upgrades (replacement gpt-5.1; provisioned never auto-upgrades)', 'az-foundry-model-lifecycle', 'https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/model-retirement-schedule'],
    ['2027-01-15', 'Last day for API Management resources with sku AIGateway — then permanently removed (move to the aigateways resource type)', 'az-ai-gateway', 'https://learn.microsoft.com/en-us/azure/ai-gateway/ai-gateway-resource'],
    ['2027-04-14', 'gpt-4o 2024-08-06, gpt-4o-mini 2024-07-18 and gpt-4.1 2025-04-14 retire', 'az-foundry-model-lifecycle', 'https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/model-retirement-schedule'],
    ['2027-04-20', 'Azure Functions OpenAI extension support ends', 'az-functions', U(579952)],
    ['2027-04-30', 'Selected Azure AI Content Safety features retire (multimodal analysis, custom categories, container previews)', 'az-foundry-guardrails', U(577474)],
    ['2027-05-07', 'Foundry Control Plane custom agents deprecated (move them to external agents)', 'az-foundry-governance', 'https://learn.microsoft.com/en-us/azure/foundry/control-plane/register-custom-agent'],
    ['2027-09-30', 'Opt-out from the new trace-content table ends', 'az-foundry-traces', null],
  ];

  SD.pages.changes = (app) => {
    const byId = dv.byId();
    const seen = SD.store.get('dv-changes-seen', '');
    const newest = CH.map((c) => c[0]).sort().pop();
    const fmt = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    let filt = 'all';
    app.append(h('div', { class: 'page-head' }, h('h1', null, '📰 What changed in Foundry'),
      h('p', { class: 'lead' }, `Changes that matter if you build or manage agents — each with what it means for you and the lesson it affects. Last checked ${fmt(CHECKED)}.`)));
    const ahead = h('div', { class: 'card ch-ahead' }, h('b', null, '⏳ Dates coming up'),
      ...AHEAD.map(([d, t, l, src]) => {
        const days = Math.round((new Date(d) - new Date()) / 864e5);
        return h('div', { class: 'ch-ahead-row' }, h('span', { class: 'ch-days' + (days < 150 ? ' soon' : '') }, days > 0 ? `in ${days} days` : 'passed'),
          h('span', null, `${fmt(d)} — ${t}`), h('a', { href: '#/l/' + l, class: 'gl-link' }, 'lesson →'), src ? h('a', { href: src, target: '_blank', rel: 'noopener', class: 'gl-link' }, 'source ↗') : null);
      }));
    const list = h('div', { class: 'ch-list' });
    app.append(ahead, h('div', { class: 'sim-controls' }, SD.kit.pills([['all', 'All'], ...Object.entries(T).map(([k, v]) => [k, v[0] + ' ' + v[1]])], filt, (v) => { filt = v; draw(); })), list,
      h('div', { class: 'card ch-keep' }, h('b', null, '🗞️ How to keep up yourself'),
        h('ul', null,
          h('li', { html: 'The <a href="https://azure.microsoft.com/updates" target="_blank" rel="noopener">Azure updates</a> page (or its RSS feed) — tags say <i>In preview</i>, <i>Launched</i> or <i>Retirements</i>.' }),
          h('li', { html: 'Microsoft Learn “What’s new in Foundry docs” — a monthly digest of new and updated articles.' }),
          h('li', { html: 'Once a month: re-check the <a href="#/l/az-foundry-runbook">preview-or-GA cheat sheet</a> for every feature your agents depend on, and put retirement dates in the team calendar.' }))));
    function draw() {
      list.innerHTML = '';
      let month = '';
      CH.filter((c) => filt === 'all' || c[1] === filt).forEach(([d, type, title, what, lesson, src]) => {
        const m = new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
        if (m !== month) { month = m; list.append(h('div', { class: 'gl-phase' }, m)); }
        const L = byId[lesson];
        list.append(h('div', { class: 'ch-item ' + type },
          h('div', { class: 'ch-top' }, h('span', { class: 'ch-tag' }, T[type][0] + ' ' + T[type][1]), h('span', { class: 'muted small' }, fmt(d)),
            seen && d > seen ? h('span', { class: 'ch-new' }, 'new for you') : null),
          h('b', null, title), h('div', { class: 'small', html: what }),
          h('div', { class: 'ch-links' }, L ? h('a', { href: '#/l/' + lesson, class: 'gl-link' }, `${L.e} ${L.title} →`) : null,
            src ? h('a', { href: src, target: '_blank', rel: 'noopener', class: 'gl-link' }, src.includes('learn.microsoft.com') ? 'Microsoft Learn page ↗' : 'Microsoft announcement ↗') : h('span', { class: 'muted small' }, 'from the lesson’s Learn sources'))));
      });
    }
    draw();
    SD.store.set('dv-changes-seen', newest);
  };
  dv.changes = { CH, AHEAD, CHECKED };
})();
