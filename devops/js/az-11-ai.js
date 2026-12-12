// Azure module "ai" — Microsoft Foundry (formerly Azure AI Foundry): models and agents on Azure.
// Facts checked against Microsoft Learn on 2026-12-12 (What is Microsoft Foundry, Foundry architecture,
// Quickstart: set up Foundry resources, Quickstart: Foundry SDK, Deployment types). Things change fast here:
// role names, SDK major versions and preview features are called out so learners know to re-check.
(function (SD) {
  'use strict';
  const R = SD.dv.R;
  const { h, kit, chart } = SD;
  const W = (id, opts) => ({ type: 'widget', id, opts });

  // ------------------------------------------------------------------
  // Playground: pay-per-token vs provisioned vs batch, as traffic grows
  // Example numbers only — the shape matters, not the prices.
  // ------------------------------------------------------------------
  SD.widgets.tokencost = (root) => {
    let traffic = 40, realtime = true;
    const STD = 1;          // cost units per 1M tokens, pay-per-token
    const BLOCK = 1800;     // cost units per month for one block of reserved capacity
    const PER_BLOCK = 100;  // one block handles about this many million tokens per day
    const note = h('div', { class: 'w-note' });
    const box = h('div');
    root.append(h('div', { class: 'sim-controls' },
      kit.slider('Your traffic', 5, 300, 5, traffic, (v) => { traffic = v; draw(); }, (v) => v + 'M tokens / day'),
      kit.pills([['rt', '⚡ Users wait for the answer'], ['bg', '🌙 Results can wait a day']], realtime ? 'rt' : 'bg', (v) => { realtime = v === 'rt'; draw(); })), box, note);
    const month = (m) => m * 30;
    function draw() {
      const xs = Array.from({ length: 61 }, (_, i) => i * 5);
      const std = xs.map((x) => [x, month(x) * STD]);
      const ptu = xs.map((x) => [x, Math.max(1, Math.ceil(x / PER_BLOCK)) * BLOCK]);
      const batch = xs.map((x) => [x, month(x) * STD * 0.5]);
      const series = [
        { name: 'Standard (pay per token)', color: chart.colors.accent, points: std },
        { name: 'Provisioned (reserved blocks)', color: chart.colors.warn, points: ptu, step: true },
      ];
      if (!realtime) series.push({ name: 'Batch (50% off, within 24 h)', color: chart.colors.good, points: batch, dashed: true });
      box.innerHTML = '';
      box.append(chart.card('Monthly cost as traffic grows (example numbers)', chart.line({
        h: 260, x: { min: 0, max: 300, fmt: (v) => v + 'M', label: 'million tokens per day', ticks: 6 },
        y: { min: 0, fmt: (v) => v >= 1000 ? (v / 1000) + 'k' : String(v), label: 'cost units / month' },
        series, vlines: [{ x: traffic, label: 'you', color: chart.colors.muted }],
      })));
      const c = { std: month(traffic) * STD, ptu: Math.max(1, Math.ceil(traffic / PER_BLOCK)) * BLOCK, batch: month(traffic) * STD * 0.5 };
      const even = BLOCK / (30 * STD);
      if (!realtime) {
        note.className = 'w-note good';
        note.innerHTML = `Nobody is waiting, so use <b>Batch</b>: about <b>${Math.round(c.batch)}</b> units a month — half of Standard (${Math.round(c.std)}). You upload a file of requests and get the answers back within 24 hours. Good for: tagging old tickets, summarising last month’s documents, nightly reports.`;
      } else {
        const blocks = Math.max(1, Math.ceil(traffic / PER_BLOCK)), full = Math.round((100 * traffic) / (blocks * PER_BLOCK));
        const use = `You would need <b>${blocks}</b> reserved block${blocks > 1 ? 's' : ''}, <b>${full}% used</b>.`;
        if (c.std < c.ptu && traffic < even) {
          note.className = 'w-note';
          note.innerHTML = `At ${traffic}M tokens a day, <b>Standard</b> is cheaper: <b>${Math.round(c.std)}</b> vs ${c.ptu} units. ${use} Pay per token until your traffic is steady and high — here the lines first cross at about <b>${Math.round(even)}M tokens a day</b>.`;
        } else if (c.std < c.ptu) {
          note.className = 'w-note';
          note.innerHTML = `At ${traffic}M tokens a day, <b>Standard</b> is cheaper again: <b>${Math.round(c.std)}</b> vs ${c.ptu} units. ${use} The newest block is mostly empty, and you pay for all of it. Real teams often keep the steady part on Provisioned and send the extra peaks to a Standard deployment.`;
        } else {
          note.className = 'w-note warn';
          note.innerHTML = `At ${traffic}M tokens a day, <b>Provisioned</b> is ${c.std === c.ptu ? 'the same price' : 'cheaper'}: <b>${c.ptu}</b> vs ${Math.round(c.std)} units, and its speed is more steady. ${use} But you pay for every hour, busy or not — check that the traffic is <b>steady</b>, not one busy week.`;
        }
      }
    }
    draw();
  };

  const dtQ = {
    start: { q: 'Must the data stay inside one area (for example only the EU) by law or company rule?', short: 'data must stay in an area', yes: 'zoneRt', no: 'wait' },
    zoneRt: { q: 'Do users wait for each answer (a chat, an API call)?', short: 'users wait', yes: 'zoneBig', no: 'dzbatch' },
    zoneBig: { q: 'Is your traffic high and steady all day, every day?', short: 'high, steady traffic', yes: 'dzptu', no: 'dzstd' },
    wait: { q: 'Do users wait for each answer (a chat, an API call)?', short: 'users wait', yes: 'big', no: 'gbatch' },
    big: { q: 'Is your traffic high and steady all day, every day?', short: 'high, steady traffic', yes: 'gptu', no: 'gstd' },
  };
  const dtR = {
    gstd: ['Global Standard', 'The usual starting point. Pay per token, new models arrive here first, and Azure sends each request to wherever there is free capacity — so the data may be processed in any Azure region where the model runs. Speed can vary a little at very busy times.'],
    gptu: ['Global Provisioned', 'Reserved capacity, billed per hour. Speed is steady and you are not fighting other customers for capacity. Only worth it when traffic is high <i>all the time</i> — move to it from Global Standard when the bill and the metrics show it.'],
    gbatch: ['Global Batch', 'Send a file of many requests and get the answers within about 24 hours, at about half the price of Standard. No real-time promise — perfect for nightly or one-off bulk jobs.'],
    dzstd: ['Data Zone Standard', 'Pay per token, but processing stays inside a Microsoft data zone (for example the EU or the US). Pick it when a contract or a data rule says where data may be processed.'],
    dzptu: ['Data Zone Provisioned', 'Reserved, steady capacity that stays inside the data zone. For big, busy production apps with data-location rules.'],
    dzbatch: ['Data Zone Batch', 'Bulk jobs at about half price, answers within about 24 hours, and the processing stays inside the data zone.'],
  };

  SD.dv.add([
    // ------------------------------------------------------------------
    {
      id: 'az-foundry', mod: 'ai', e: '🏭', level: 2, mins: 16,
      title: 'Microsoft Foundry: use AI models on Azure',
      sub: 'One Azure resource for models, agents, safety and monitoring — and the words you need to read its docs.',
      plain: [
        '<b>Microsoft Foundry</b> is Azure’s platform for building with AI models and AI agents. Its old names were <b>Azure AI Studio</b> and then <b>Azure AI Foundry</b> — you will still see “Azure AI Foundry” in many blog posts and older docs. It is the same product.',
        'With Foundry you pick a model from a big catalog (Microsoft, OpenAI, Anthropic, Meta and others — more than 10,000 models), <b>deploy</b> it with a name, and call that name from your code. Azure runs the GPUs; you pay per token or for reserved capacity. On top of that, Foundry gives you <b>agents</b> (a model plus instructions and tools), safety filters, tracing and evaluations — all managed with normal Azure things: Entra ID, RBAC, networking and Azure Policy.',
      ],
      remember: 'Resource = the rules and the bill. Project = the team’s workspace. Your code calls a <b>deployment name</b>, not a model name.',
      analogy: { e: '🏬', t: 'A shopping mall. The <b>Foundry resource</b> is the building: security, power, the rent bill and the house rules. Each <b>project</b> is a shop inside it, run by one team. A <b>model deployment</b> is a kitchen with a name on the door — every shop can order from it. An <b>agent</b> is a trained shop assistant: it follows written instructions and can use tools (look up stock, check an order).' },
      d: {
        type: 'flow', w: 900, h: 380,
        nodes: {
          dev: { x: 90, y: 190, e: '🧑‍💻', l: 'Your app', w: 120 },
          entra: { x: 90, y: 330, e: '🪪', l: 'Entra ID', w: 120 },
          proj: { x: 320, y: 190, e: '📁', l: 'Project endpoint', w: 160 },
          agent: { x: 560, y: 100, e: '🤖', l: 'Agent', w: 120 },
          dep: { x: 560, y: 260, e: '🧠', l: 'Deployment “chat”', w: 170 },
          model: { x: 790, y: 260, e: '⚙️', l: 'Model (gpt-5-mini)', w: 170 },
          tools: { x: 790, y: 100, e: '🧰', l: 'Tools & data', w: 140 },
          ai: { x: 320, y: 330, e: '🔭', l: 'App Insights', w: 140 },
        },
        edges: [['dev', 'entra', '', true], ['dev', 'proj'], ['proj', 'agent'], ['proj', 'dep'], ['agent', 'dep'], ['dep', 'model'], ['agent', 'tools'], ['proj', 'ai', '', true]],
        steps: [
          { t: 'Your app signs in with <b>Entra ID</b> — on your laptop with <code>az login</code>, in Azure with a <b>managed identity</b>. No API key in the code.', hl: ['entra'], path: ['dev', 'entra'] },
          { t: 'It calls the <b>project endpoint</b>: <code>https://&lt;resource&gt;.services.ai.azure.com/api/projects/&lt;project&gt;</code>. One URL for models, agents, evaluations and files.', hl: ['proj'], path: ['dev', 'proj'] },
          { t: 'A simple call goes to a <b>deployment</b> by its name. The deployment fixes the model, its version, the deployment type (where it runs, how you pay) and the rate limit.', hl: ['dep'], path: ['proj', 'dep'] },
          { t: 'Azure runs the <b>model</b> on its GPUs and sends the answer back. Safety filters check the input and the output on the way.', hl: ['model'], path: ['dep', 'model'] },
          { t: 'Or the call goes to an <b>agent</b>: it reads its instructions, decides to use a <b>tool</b> (search your documents, call an API), and uses the same deployment to think and to write the answer.', hl: ['agent', 'tools'], path: ['proj', 'agent', 'tools'] },
          { t: 'Every step can be <b>traced</b> to Application Insights, so you can see later what the agent did, how long it took and how many tokens it used.', hl: ['ai'], path: ['proj', 'ai'] },
        ],
      },
      dTry: 'press Next to follow one request from your code to the model and back.',
      points: [
        '<b>The Foundry resource</b> is an Azure resource of type <code>Microsoft.CognitiveServices/accounts</code> with kind <code>AIServices</code> — the same family as Azure OpenAI, Speech, Vision and Language. It is where IT sets the <b>rules</b>: networking (private endpoints), keys, encryption, model deployments and quota.',
        '<b>Projects</b> (<code>accounts/projects</code>) live inside the resource. Each team gets one: its own endpoint, agents, files, evaluations and connections — while reusing the resource’s model deployments. One resource with one project is the recommended start for one developer.',
        '<b>Model catalog → deployment.</b> You don’t call “a model”, you call a <b>deployment</b>: a name you choose (for example <code>chat</code>) that points at one model + version + deployment type + capacity. Change the model behind the name later, and the code doesn’t change.',
        '<b>Deployment types</b> decide <i>where</i> the request is processed and <i>how</i> you pay: <b>Global</b> (any Azure region), <b>Data Zone</b> (inside an area such as the EU or US) or <b>Regional</b>; and <b>Standard</b> (pay per token), <b>Provisioned</b> (reserved capacity, per hour) or <b>Batch</b> (about 50% cheaper, answers within about 24 hours). <b>Global Standard</b> is the usual first choice.',
        '<b>Agents</b> = a model + instructions + tools. A <b>prompt agent</b> is declarative: you set the model, the instructions and the tools, and Foundry runs it for you. A <b>hosted agent</b> is your own code (Agent Framework, LangGraph, Semantic Kernel…) that Foundry runs as a container with an endpoint, scaling and identity. (Next lesson.)',
        '<b>Access</b> uses normal Azure RBAC. The everyday developer role is <b>Foundry User</b> (it used to be called <i>Azure AI User</i> — the roles were renamed, so scripts should use the role ID). Control-plane actions (create deployments, projects) are separate from data-plane actions (build agents, run evaluations, upload files).',
        '<b>Connected resources</b> — Storage, Key Vault, Azure AI Search (Foundry IQ), Application Insights — are separate Azure resources. Foundry uses them through <b>connections</b>, but their networking and access rules are managed on their own.',
        '<b>Classic vs new.</b> Older setups used a <b>hub</b> plus hub-based projects (Azure Machine Learning style). They still open in the <i>Foundry (classic)</i> portal, but new work — including hosted agents — is on <b>Foundry projects</b>. The Python SDK <code>azure-ai-projects</code> 2.x is for the new projects and does not work with 1.x code.',
      ],
      extra: [
        { title: '🪜 The parts of Foundry, one at a time', d: W('stack', { intro: 'click each level, from the top.', layers: [
          { e: '🏢', name: 'Foundry resource', tag: 'rules + bill', text: '<b>The building.</b> One Azure resource (<code>Microsoft.CognitiveServices/accounts</code>, kind <code>AIServices</code>). Networking, encryption, keys, Azure Policy, model deployments and quota are set here. Metrics for tokens, speed and errors across all projects are here too.' },
          { e: '📁', name: 'Project', tag: 'team workspace', text: '<b>One team’s workspace.</b> Own endpoint (<code>…/api/projects/&lt;name&gt;</code>), own agents, files, evaluations and connections. Give the team <b>Foundry User</b> on the project and they can build without asking IT for every step.' },
          { e: '🧠', name: 'Model deployment', tag: 'a named model', text: '<b>A name your code calls.</b> It fixes: the model and version, the deployment type (Global / Data Zone / Regional × Standard / Provisioned / Batch) and the capacity (the rate limit). Shared by the projects of the resource.' },
          { e: '🤖', name: 'Agent', tag: 'model + instructions + tools', text: '<b>A model that can act.</b> It has instructions (“You answer HR questions…”), a deployment to think with, and tools (search, code, APIs). Agents are versioned: each change makes a new version.' },
          { e: '🔗', name: 'Connected resources', tag: 'outside Foundry', text: '<b>Separate Azure resources</b> that Foundry uses: Storage (files), Key Vault (secrets), Azure AI Search / Foundry IQ (your documents), Application Insights (traces). You manage their network and access rules yourself.' },
        ] }) },
        { title: '🧭 Which deployment type?', d: W('decide', { hint: 'You are about to deploy a model.', resultLabel: 'Deploy it as', Q: dtQ, R: dtR }) },
        { title: '📈 Pay per token or reserve capacity?', try: 'move your traffic up, then switch to “results can wait a day”.', d: W('tokencost') },
      ],
      compare: {
        cols: ['Global Standard', 'Data Zone Standard', 'Provisioned (Global / Data Zone / Regional)', 'Batch (Global / Data Zone)'],
        rows: [
          ['Where it is processed', 'Any Azure region with the model', 'Inside the data zone (e.g. EU, US)', 'Depends on the variant you pick', 'Global or inside the data zone'],
          ['How you pay', 'Per token', 'Per token', 'Per hour, for reserved capacity', 'Per token, about 50% off'],
          ['Speed', 'Fast; can vary when very busy', 'Fast; can vary when very busy', 'Most steady', 'Answers within about 24 h'],
          ['Use for', 'Most apps, and every first try', 'Data-location rules', 'High, steady production traffic', 'Big jobs nobody waits for'],
        ],
      },
      code: [
        { t: 'Create a Foundry resource, a project and a model deployment (Azure CLI 2.80 or newer, Bash)', c: R`
az group create --name rg-foundry-dev --location eastus

# The resource: kind AIServices, with project management turned on
az cognitiveservices account create \
  --name foundry-shop-dev --resource-group rg-foundry-dev \
  --kind AIServices --sku S0 --location eastus \
  --custom-domain foundry-shop-dev \
  --assign-identity --allow-project-management true

# A project inside it
az cognitiveservices account project create \
  --name foundry-shop-dev --resource-group rg-foundry-dev \
  --project-name shop-assistant --location eastus

# Which versions of the model can I deploy here?
az cognitiveservices model list --location eastus \
  --query "[?model.name=='gpt-5-mini'].{version:model.version,skus:join(',',model.skus[].name)}" -o table

# Deploy it under a name. Capacity = the rate limit (thousands of tokens per minute)
az cognitiveservices account deployment create \
  --name foundry-shop-dev --resource-group rg-foundry-dev \
  --deployment-name chat --model-name gpt-5-mini --model-version "2025-08-07" \
  --model-format OpenAI --sku-name GlobalStandard --sku-capacity 10` },
        { t: 'Get the project endpoint and give a teammate access', note: 'The roles were renamed (Azure AI User → Foundry User). Use the role ID, which did not change.', c: R`
az cognitiveservices account project show \
  --name foundry-shop-dev --resource-group rg-foundry-dev --project-name shop-assistant \
  --query 'properties.endpoints."AI Foundry API"' -o tsv
# → https://foundry-shop-dev.services.ai.azure.com/api/projects/shop-assistant

PROJECT_ID=$(az cognitiveservices account project show \
  --name foundry-shop-dev --resource-group rg-foundry-dev --project-name shop-assistant \
  --query id -o tsv)

# Foundry User (formerly "Azure AI User")
az role assignment create --role "53ca6127-db72-4b80-b1b0-d745d6d5456d" \
  --assignee "asha@contoso.com" --assignee-principal-type User --scope $PROJECT_ID` },
        { t: 'Call the deployment from Python — no key in the code', lang: 'python', note: 'Install with <code>pip install "azure-ai-projects>=2.3.0" azure-identity</code>, then <code>az login</code>. On Azure, the same code uses the app’s managed identity.', c: R`
from azure.identity import DefaultAzureCredential
from azure.ai.projects import AIProjectClient

ENDPOINT = "https://foundry-shop-dev.services.ai.azure.com/api/projects/shop-assistant"

project = AIProjectClient(endpoint=ENDPOINT, credential=DefaultAzureCredential())
openai = project.get_openai_client()

response = openai.responses.create(
    model="chat",   # the DEPLOYMENT name, not the model name
    input="Write one friendly sentence telling a customer their order has shipped.",
)
print(response.output_text)` },
      ],
      lab: {
        goal: 'Create a Foundry resource and project, deploy a small model, and call it from Python with your Entra sign-in.',
        cost: 'Global Standard is pay per token: a few test calls cost almost nothing. The resource itself has no hourly cost. Delete the resource group at the end anyway.',
        steps: [
          { t: 'Check your CLI version (2.80 or newer has the project commands) and sign in:', code: 'az version --query \'"azure-cli"\' -o tsv\naz upgrade   # only if it is older than 2.80\naz login' },
          { t: 'Create the resource group, the Foundry resource and a project (the custom domain must be unique in the world — add your name):', code: R`
az group create -n rg-foundry-lab -l eastus
az cognitiveservices account create -n foundry-lab-<yourname> -g rg-foundry-lab \
  --kind AIServices --sku S0 -l eastus --custom-domain foundry-lab-<yourname> \
  --assign-identity --allow-project-management true
az cognitiveservices account project create -n foundry-lab-<yourname> -g rg-foundry-lab \
  --project-name lab -l eastus` },
          { t: 'Deploy a model under the name <code>chat</code>. If you get <code>DeploymentModelNotSupported</code>, run the <code>model list</code> command from above and pick a version and SKU your region has:', code: R`
az cognitiveservices account deployment create -n foundry-lab-<yourname> -g rg-foundry-lab \
  --deployment-name chat --model-name gpt-5-mini --model-version "2025-08-07" \
  --model-format OpenAI --sku-name GlobalStandard --sku-capacity 10` },
          { t: 'Give <b>yourself</b> the Foundry User role on the project (creating a resource does not always give you data-plane rights):', code: R`
PROJECT_ID=$(az cognitiveservices account project show -n foundry-lab-<yourname> -g rg-foundry-lab --project-name lab --query id -o tsv)
az role assignment create --role "53ca6127-db72-4b80-b1b0-d745d6d5456d" \
  --assignee $(az ad signed-in-user show --query id -o tsv) --assignee-principal-type User --scope $PROJECT_ID` },
          { t: 'Install the SDK and run the Python code from “Commands” with your endpoint:', code: 'python -m venv .venv && source .venv/bin/activate\npip install "azure-ai-projects>=2.3.0" azure-identity\npython hello_foundry.py' },
          'A 401 or 403 right after the role assignment? Wait a minute or two — new role assignments take a little time to work — and run it again.',
          'Open <a href="https://ai.azure.com" target="_blank" rel="noopener">ai.azure.com</a>, find your project, and look at the deployment’s <b>metrics</b>: your calls and tokens are there. Try the same prompt in the <b>playground</b>.',
        ],
        cleanup: 'az group delete -n rg-foundry-lab --yes --no-wait\n# Deleted AI resources are kept for a while (soft delete). To reuse the same name at once, purge it:\naz cognitiveservices account purge -n foundry-lab-<yourname> -g rg-foundry-lab -l eastus',
      },
      gotchas: [
        'Putting the <b>model name</b> in code where the <b>deployment name</b> belongs. They are often the same in samples (<code>gpt-5-mini</code>), which hides the mistake until someone renames the deployment.',
        '<b>429 Too Many Requests</b>: you hit the deployment’s rate limit (its capacity, in tokens per minute) or your subscription’s quota for that model in that region. Retry with back-off, raise the capacity, or ask for more quota — don’t just retry in a tight loop.',
        'Choosing <b>Global</b> when data must stay in the EU. Global means it may be processed in any Azure region with the model. Use a <b>Data Zone</b> or regional type for data-location rules.',
        'Scripts that assign the role by its <b>old name</b> (“Azure AI User”). The roles were renamed to Foundry User / Foundry Owner / Foundry Account Owner / Foundry Project Manager. Use the role <b>ID</b> in scripts.',
        '<code>--allow-project-management</code> can’t be changed after the resource is created. Forget it, and you can’t add projects — you have to create the resource again.',
        'Mixing SDK versions: <code>azure-ai-projects</code> 2.x is for new Foundry projects; 1.x code from older blog posts is for the classic, hub-based projects.',
        'API keys in config files. Use Entra ID (<code>DefaultAzureCredential</code> locally, a managed identity in Azure) and give only <b>Foundry User</b>. Many teams turn key access off completely.',
      ],
      quiz: [
        ['Your code calls <code>model="chat"</code>. What is <code>chat</code>?', ['The name of the AI model', 'The name of a deployment, which points at a model, version and deployment type', 'The project name', 'An Entra group'], 1, 'You call a deployment by the name you gave it. You can change the model behind the name without changing code.'],
        ['A team needs its own agents and files, but the same models as the other teams. What do they get?', ['A new subscription', 'A new Foundry resource', 'A new project in the same Foundry resource', 'A new model deployment'], 2, 'Projects are team workspaces inside one resource and reuse its deployments.'],
        ['The contract says customer data may only be processed in the EU. Which deployment type?', ['Global Standard', 'Data Zone Standard (EU)', 'Developer', 'Any — Azure is in the EU anyway'], 1, 'Global may process data in any Azure region. A data zone keeps processing inside the zone.'],
        ['You must summarise 2 million old support tickets by next week. Cheapest fitting choice?', ['Provisioned', 'Global Standard with many parallel calls', 'Batch', 'A bigger model'], 2, 'Nobody waits for each answer, and Batch is about half price with results within about 24 hours.'],
        ['Which role do you give a developer who builds agents in a project?', ['Owner on the subscription', 'Foundry User (formerly Azure AI User)', 'Key Vault Administrator', 'Reader'], 1, 'Foundry User is the least-privilege role for building and testing. Owner is far too much.'],
      ],
      keywords: ['Microsoft Foundry', 'Azure AI Foundry (old name)', 'Foundry resource (AIServices)', 'project', 'project endpoint', 'model catalog', 'deployment name', 'Global / Data Zone / Regional', 'Standard / Provisioned / Batch', 'TPM quota', '429', 'Foundry User', 'connections', 'hub-based project (classic)'],
      docs: ['What is Microsoft Foundry', 'Microsoft Foundry architecture', 'Deployment types for Foundry Models', 'Role-based access control for Microsoft Foundry'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-foundry-agents', mod: 'ai', e: '🤖', level: 2, mins: 15,
      title: 'Foundry agents: prompt agents, hosted agents, tools and tracing',
      sub: 'When a single model call is not enough — and how to see what the agent did.',
      plain: [
        'A model call is one question and one answer. An <b>agent</b> is a model that can take <b>steps</b>: it reads its instructions, decides to use a tool (search your documents, call an API, run code), looks at the result, and then answers. The <b>Foundry Agent Service</b> runs agents for you on Azure.',
        'There are two kinds. A <b>prompt agent</b> is only settings — a model, instructions and tools — and Foundry runs it. A <b>hosted agent</b> is your own code (for example Microsoft Agent Framework, LangGraph or Semantic Kernel) that Foundry runs as a container with an endpoint, scaling, identity and tracing. Start with a prompt agent; move to a hosted agent when you need your own logic.',
      ],
      remember: 'Prompt agent = settings, Foundry runs it. Hosted agent = your code, Foundry hosts it. Turn on tracing <b>before</b> you need it.',
      analogy: { e: '🧑‍🍳', t: 'A model call is asking a chef one question. A <b>prompt agent</b> is a new cook you give a recipe card (instructions) and a kitchen (tools) — the restaurant manages them. A <b>hosted agent</b> is your own trained cook with their own methods, who works in the restaurant’s kitchen and gets the same uniform, ID badge and camera (scaling, identity, tracing).' },
      d: W('stack', { intro: 'click each step of one agent turn.', layers: [
        { e: '💬', name: '1. The user asks', tag: 'input', text: '“Is order 4471 late, and what should I tell the customer?” The question goes into a <b>conversation</b>, so the agent remembers earlier turns.' },
        { e: '📜', name: '2. Instructions', tag: 'system prompt', text: 'The agent always reads its instructions first: “You help support staff. Always check the order system before answering. Never promise a refund.” Change them → a new <b>agent version</b>.' },
        { e: '🧠', name: '3. The model thinks', tag: 'deployment', text: 'The agent uses a model <b>deployment</b> (by name) to decide: “I need the order status — call the order tool.”' },
        { e: '🧰', name: '4. A tool runs', tag: 'action', text: 'The tool runs: an API call, a search in your documents (Azure AI Search / Foundry IQ), code, or an MCP server. Tools are added with a <b>Toolbox</b>. The result goes back to the model.' },
        { e: '✍️', name: '5. The answer', tag: 'output', text: 'The model writes the answer using the tool result: “Yes, it is 2 days late. Suggested reply: …”. Safety filters check it on the way out.' },
        { e: '🔭', name: '6. The trace', tag: 'observability', text: 'Every step — model calls, tool calls, tokens, time — is saved as a <b>trace</b> in Application Insights (if you connected it). This is how you debug “why did the agent say that?”' },
      ] }),
      points: [
        '<b>Prompt agent</b>: you choose the model deployment, write the instructions and attach tools — in the portal or the SDK. No container, no server. Each change makes a new <b>version</b>, so you can go back.',
        '<b>Hosted agent</b>: bring your own code or framework, package it as source code or a container image, and Foundry runs it with a managed endpoint, scaling, a managed identity and tracing. Hosted agents work only on <b>Foundry projects</b> (not the classic hub-based ones). The Azure Developer CLI (<code>azd</code>) scaffolds, runs and deploys them.',
        '<b>Tools and knowledge</b>: built-in tools (for example web search, code, file search), your own APIs, MCP servers, and retrieval over your documents with Azure AI Search (Foundry IQ). The <b>Toolbox</b> is the recommended way to add tools. Memory is in preview.',
        '<b>Conversations</b> keep the history between turns, so a follow-up question (“and the capital?”) makes sense.',
        '<b>Tracing</b>: connect <b>Application Insights</b> to the project <i>before</i> you test. Foundry-hosted agents then send traces from the server side; agents in your own app also need client-side tracing. To read traces, people need <b>Log Analytics Reader</b> on that Application Insights resource.',
        '<b>Evaluations</b>: run a set of test questions through the agent and grade the answers (correct? grounded in the documents? safe?). Run them before every new version — the AI version of tests in CI.',
        '<b>Safety and access</b>: content filters (guardrails) on input and output, Entra ID and RBAC on the project, and network isolation — agents can be put into your own VNet (a subnet delegated to <code>Microsoft.App/environments</code>) or a managed VNet.',
      ],
      compare: {
        cols: ['Single model call', 'Prompt agent', 'Hosted agent'],
        rows: [
          ['What you build', 'One request, one answer', 'Settings: model + instructions + tools', 'Your own code or framework'],
          ['Who runs it', 'Your app', 'Foundry', 'Foundry (as a container)'],
          ['Tools & multi-step', '❌ (you code it yourself)', '✅ from the Toolbox', '✅ anything your code does'],
          ['Use for', 'Summaries, rewriting, classification', 'Most assistants and helpdesk bots', 'Custom logic, existing LangGraph / Agent Framework code'],
        ],
      },
      extra: [
        { title: '🔍 Read the agent code line by line', d: W('annotated', { lang: 'python', title: 'support_agent.py', intro: 'click a highlighted line, or step through with Next.', code: R`
from azure.identity import DefaultAzureCredential
from azure.ai.projects import AIProjectClient
from azure.ai.projects.models import PromptAgentDefinition

project = AIProjectClient(
    endpoint="https://foundry-shop-dev.services.ai.azure.com/api/projects/shop-assistant",
    credential=DefaultAzureCredential(),
)

project.agents.create_version(
    agent_name="support-helper",
    definition=PromptAgentDefinition(
        model="chat",
        instructions="You help support staff write short, polite replies. Never promise a refund.",
    ),
)

openai = project.get_openai_client(agent_name="support-helper")
conversation = openai.conversations.create()

r = openai.responses.create(conversation=conversation.id, input="A customer says order 4471 is late. Draft a reply.")
print(r.output_text)
r = openai.responses.create(conversation=conversation.id, input="Make it shorter.")
print(r.output_text)`, notes: [
          [1, 3, 'The two packages', '<code>azure-identity</code> signs you in; <code>azure-ai-projects</code> (2.x) talks to a Foundry project. 1.x code from old blog posts will not work with this.'],
          [5, 8, 'Connect to the project', 'One endpoint for the whole project. <code>DefaultAzureCredential</code> uses <code>az login</code> on your laptop and the managed identity on Azure — no key anywhere.'],
          [10, 12, 'Create (a new version of) the agent', '<code>create_version</code> makes the agent, or a new version if it already exists. The definition is just settings: which deployment to think with, and the instructions. This is a <b>prompt agent</b>.'],
          [13, 13, 'model = the deployment name', 'The agent points at the <b>deployment</b> called <code>chat</code>. Change the model behind that deployment and the agent follows.'],
          [14, 14, 'The instructions', 'The agent reads these before every answer. Be exact: what it must always do and what it must never do. Changing them makes a new version.'],
          [18, 19, 'A client bound to the agent, and a conversation', 'The OpenAI-style client now talks to <code>support-helper</code>. A <b>conversation</b> keeps the history between turns.'],
          [21, 24, 'Two turns', 'The second message, “Make it shorter.”, only makes sense because the conversation remembers the first answer.'],
        ] }) },
      ],
      code: [
        { t: 'A prompt agent and a two-turn conversation (Python, azure-ai-projects 2.x)', lang: 'python', c: R`
from azure.identity import DefaultAzureCredential
from azure.ai.projects import AIProjectClient
from azure.ai.projects.models import PromptAgentDefinition

ENDPOINT = "https://foundry-shop-dev.services.ai.azure.com/api/projects/shop-assistant"
project = AIProjectClient(endpoint=ENDPOINT, credential=DefaultAzureCredential())

agent = project.agents.create_version(
    agent_name="support-helper",
    definition=PromptAgentDefinition(
        model="chat",
        instructions="You help support staff write short, polite replies. Never promise a refund.",
    ),
)
print(agent.name, agent.version)

openai = project.get_openai_client(agent_name="support-helper")
conversation = openai.conversations.create()
for question in ["A customer says order 4471 is late. Draft a reply.", "Make it shorter."]:
    r = openai.responses.create(conversation=conversation.id, input=question)
    print(r.output_text, "\n---")` },
        { t: 'Let people read the traces (on the connected Application Insights resource)', note: 'A successful answer does not prove the trace was saved — open the trace once to check.', c: R`
AI_ID=$(az monitor app-insights component show -g rg-foundry-dev -a appi-foundry-dev --query id -o tsv)
az role assignment create --role "Log Analytics Reader" \
  --assignee "asha@contoso.com" --assignee-principal-type User --scope $AI_ID` },
      ],
      lab: {
        goal: 'Build a prompt agent in your lab project, talk to it in two turns, and find the trace.',
        cost: 'Only the tokens you use (pay per token) plus a little Application Insights data.',
        steps: [
          'Do the lab of the previous lesson first: you need a project and a deployment called <code>chat</code>.',
          'In <a href="https://ai.azure.com" target="_blank" rel="noopener">ai.azure.com</a>, open your project and connect an <b>Application Insights</b> resource for tracing (create a new one if you have none).',
          { t: 'Save the agent code from “Commands” as <code>agent.py</code>, put in your endpoint, and run it:', code: 'source .venv/bin/activate\npython agent.py' },
          'You see two answers; the second is a shorter version of the first. The conversation remembered.',
          'Change the instructions (for example “Always answer in Hindi”) and run it again. In the portal, the agent now has <b>version 2</b>.',
          'Open the agent’s <b>traces</b> in the portal. Find the two model calls: how many tokens did each use, and how long did they take?',
          'Try the agent in the portal’s <b>playground</b> and add a tool from the <b>Toolbox</b> (for example web search, if your region has it). Ask a question that needs it and look at the trace again: you see the tool call as its own step.',
        ],
        cleanup: 'az group delete -n rg-foundry-lab --yes --no-wait',
      },
      gotchas: [
        'Testing without tracing. When the agent says something strange in production, a trace is the only way to see which tool it called and what came back. Connect Application Insights first.',
        '“It answered, so tracing works.” Not true — open one trace to check. And people need <b>Log Analytics Reader</b> on the Application Insights resource to read traces.',
        'Instructions that ask the model to “be careful”. Be exact instead: what it must always do, what it must never do, and what to say when it doesn’t know.',
        'No evaluations. A small change to the instructions can break answers that worked yesterday. Keep a set of test questions and run them before each new agent version.',
        'Building a hosted agent on a <b>hub-based</b> (classic) project. Hosted agents need a Foundry project.',
        'Giving the agent’s identity broad rights “so the tools work”. Give the project’s managed identity only the roles its tools really need.',
      ],
      quiz: [
        ['What is the difference between a prompt agent and a hosted agent?', ['A prompt agent is cheaper', 'A prompt agent is settings Foundry runs; a hosted agent is your own code that Foundry hosts', 'A hosted agent has no tools', 'There is none'], 1, 'Prompt agent = model + instructions + tools as settings. Hosted agent = your own code in a container, run by Foundry.'],
        ['Why does the follow-up question “Make it shorter.” work?', ['The model remembers everything forever', 'Both calls use the same conversation, which keeps the history', 'The agent version changed', 'Because of tracing'], 1, 'A conversation keeps the turns, so the second question has context.'],
        ['The agent gave a wrong answer yesterday. Where do you look first?', ['The model catalog', 'The agent’s traces in Application Insights', 'The subscription bill', 'The VNet'], 1, 'Traces show every model call and tool call, with inputs, outputs, tokens and time.'],
        ['You changed the instructions. What should run before you ship the new version?', ['Nothing', 'An evaluation with your test questions', 'A new deployment', 'A quota request'], 1, 'Evaluations are the tests of AI apps: they catch answers that got worse.'],
      ],
      keywords: ['agent', 'Foundry Agent Service', 'prompt agent', 'hosted agent', 'instructions', 'tools', 'Toolbox', 'MCP', 'Foundry IQ (Azure AI Search)', 'conversation', 'agent version', 'tracing', 'Application Insights', 'evaluations', 'guardrails', 'azd'],
      docs: ['What is Foundry Agent Service', 'What are hosted agents', 'Agent development lifecycle', 'Foundry observability'],
    },
  ]);
})(window.SD);
