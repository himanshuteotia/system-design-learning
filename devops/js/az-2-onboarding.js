// Azure module 2 — Onboarding & access.
(function (SD) {
  'use strict';
  const R = SD.dv.R;

  SD.dv.add([
    // ------------------------------------------------------------------
    {
      id: 'az-account', mod: 'onboard', e: '🪪', level: 1, mins: 12,
      title: 'Getting started: account, subscriptions, billing & budgets',
      sub: 'Onboard yourself — or a whole company — without surprise bills or a single point of failure.',
      plain: [
        'To use Azure you need an <b>account</b> to sign in with, an <b>Azure subscription</b> to bill usage to, and a way to pay. Individuals usually start with the <b>Azure free account</b> (a starting credit plus free-tier services) and later upgrade to <b>pay-as-you-go</b>. Companies buy through a Microsoft Customer Agreement, an Enterprise Agreement, or a Microsoft partner (CSP).',
        'Onboarding a company properly is more than signing up: set up the tenant, admin accounts with MFA, a subscription layout, budgets and alerts, and governance — <i>before</i> the first developer creates anything.',
      ],
      analogy: { e: '🏦', t: 'Opening bank accounts for a new business. Register the company (tenant), open an account per department (subscriptions), set card limits and alerts (budgets), and decide who can sign cheques (RBAC) — before anyone starts spending.' },
      d: {
        type: 'flow', w: 900, h: 340,
        nodes: {
          signup: { x: 110, y: 80, e: '✍️', l: 'Sign up' }, tenant: { x: 330, y: 80, e: '🏛️', l: 'Tenant' }, admins: { x: 560, y: 80, e: '🛡️', l: 'Secure admins' }, subs: { x: 780, y: 80, e: '🔑', l: 'Subscriptions' },
          budget: { x: 780, y: 260, e: '💰', l: 'Budgets' }, access: { x: 560, y: 260, e: '👥', l: 'Groups + RBAC' }, policy: { x: 330, y: 260, e: '📏', l: 'Policy + tags' }, first: { x: 110, y: 260, e: '🚀', l: 'First workload' },
        },
        edges: [['signup', 'tenant'], ['tenant', 'admins'], ['admins', 'subs'], ['subs', 'budget'], ['budget', 'access'], ['access', 'policy'], ['policy', 'first']],
        steps: [
          { t: '<b>Sign up</b> with a work or Microsoft account. The free account gives a time-limited credit plus free services; a card verifies identity and you aren’t charged unless you upgrade. Companies usually sign a Microsoft Customer Agreement instead.', hl: ['signup'] },
          { t: 'A <b>Microsoft Entra tenant</b> (e.g. <code>contoso.onmicrosoft.com</code>) is created if you didn’t have one. Add your real domain and create named admin accounts — don’t run the company on the sign-up account.', hl: ['tenant'], path: ['signup', 'tenant'] },
          { t: '<b>Secure the admins</b>: MFA for everyone, two emergency “break-glass” accounts kept safe, and (where licensed) Privileged Identity Management so admin rights are just-in-time.', hl: ['admins'], path: ['tenant', 'admins'] },
          { t: '<b>Subscriptions</b>: at least separate <i>prod</i> and <i>non-prod</i>, plus a <i>sandbox</i> for experiments — placed under management groups.', hl: ['subs'], path: ['admins', 'subs'] },
          { t: '<b>Budgets</b> with alerts at 50 / 80 / 100% per subscription, so nobody is surprised by the invoice.', hl: ['budget'], path: ['subs', 'budget'] },
          { t: '<b>Access</b>: create Entra groups (developers, operators, readers) and give them roles at the right scopes.', hl: ['access'], path: ['budget', 'access'] },
          { t: '<b>Governance</b>: naming rules, required tags, allowed regions — assigned once at the management group.', hl: ['policy'], path: ['access', 'policy'] },
          { t: 'Now teams can deploy their <b>first workload</b> into a subscription that is already safe, tidy and costed. Big orgs call this an <i>Azure landing zone</i>.', hl: ['first'], path: ['policy', 'first'] },
        ],
      },
      points: [
        '<b>Billing models</b>: pay-as-you-go (card, monthly), Microsoft Customer Agreement (most companies, invoiced), Enterprise Agreement (large commitments), CSP (bought and billed through a Microsoft partner).',
        '<b>Free account</b>: a credit for the first month plus selected services free for 12 months and some always free. The exact amounts change — check the current offer page before you plan around it.',
        '<b>Subscription layout</b>: separate prod from non-prod at minimum. Separate subscriptions give clean billing, separate quotas and a hard wall for access.',
        '<b>Quotas</b>: each subscription has per-region limits (e.g. total vCPUs, vCPUs per VM family). New subscriptions start low; <code>QuotaExceeded</code> means request an increase in <i>Quotas</i>, not that Azure is full.',
        '<b>Cost guardrails</b>: budgets alert, they don’t stop spending on pay-as-you-go. Pair them with tags, auto-shutdown on dev VMs and a habit of deleting labs.',
        '<b>Who to ask at work</b>: most companies have a platform/cloud team that “vends” subscriptions. Ask for a sandbox subscription rather than creating your own with a personal card.',
      ],
      code: [
        { t: 'First commands after signing up', c: R`
az login
az account show -o table             # tenant + subscription you're in
az account list -o table             # every subscription you can see

# How much quota is used in a region?
az vm list-usage --location eastus2 -o table` },
      ],
      lab: {
        goal: 'Set up a personal Azure learning environment that can’t surprise you with a bill.',
        cost: 'Free — accounts, budgets, resource groups and basic Entra ID cost nothing.',
        steps: [
          'Go to <b>azure.microsoft.com/free</b> and sign up — or, at work, ask your platform team for a sandbox subscription.',
          'In the Portal, search <b>Microsoft Entra ID</b>. Note your tenant name and <b>tenant ID</b>.',
          'Make sure MFA is on for your account (new tenants have <i>security defaults</i> enabled, which require it).',
          'Search <b>Subscriptions</b> → open yours → note the <b>subscription ID</b>. Rename it to something clear like <code>sub-learning</code>.',
          'Search <b>Cost Management</b> → <b>Budgets</b> → <b>Add</b>: a small monthly amount, with alerts at 50%, 80% and 100% to your email.',
          'Create a resource group <code>rg-learn</code> in a region near you, with tags <code>env=learn</code> and <code>owner=&lt;you&gt;</code>.',
          { t: 'Install the CLI and check you see the same things from the terminal:', code: 'az login\naz account show -o table\naz group list -o table' },
        ],
        cleanup: 'az group delete --name rg-learn --yes --no-wait',
      },
      gotchas: [
        'One person’s account is the only Global Administrator. If it’s lost or compromised, recovery is painful. Keep at least two admins plus break-glass accounts.',
        'Expecting a budget to stop spend. On pay-as-you-go it only alerts — resources keep running.',
        'Personal-card subscriptions for company work. Billing, ownership and offboarding all get messy. Use the company’s billing account.',
      ],
      quiz: [
        ['What does an Azure budget do when you hit 100%?', ['Deletes your resources', 'Stops all billing automatically', 'Sends alerts (and can trigger automation) — it doesn’t stop spend by itself', 'Nothing'], 2, 'Budgets notify; you can wire them to an action group for automation, but resources keep running.'],
        ['Why keep separate prod and non-prod subscriptions?', ['Azure requires it', 'Clean billing, access and policy boundaries between environments', 'Prod is free', 'To unlock more regions'], 1, 'Separate subscriptions make it easy to lock down prod and see costs per environment.'],
        ['A deployment fails with <code>QuotaExceeded</code> for vCPUs. What does that mean?', ['The region is full forever', 'Your subscription’s per-region quota is reached — request an increase', 'Your card was declined', 'RBAC blocked you'], 1, 'Quotas are adjustable limits per subscription and region.'],
      ],
      keywords: ['free account', 'pay-as-you-go', 'MCA', 'EA', 'CSP', 'budget', 'quota', 'break-glass account', 'landing zone'],
      docs: ['Azure free account FAQ', 'Cost Management budgets'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-tools', mod: 'onboard', e: '🧰', level: 1, mins: 12,
      title: 'Your toolbox: Portal, Cloud Shell, Azure CLI, PowerShell, VS Code',
      sub: 'Click to learn, script to repeat, code to keep.',
      plain: [
        'There are several ways to drive Azure, and they all call the same Resource Manager API. The <b>Portal</b> (portal.azure.com) is the website — great for exploring. The <b>Azure CLI</b> (<code>az</code>) and <b>Azure PowerShell</b> (the <code>Az</code> module) are command lines for scripting. <b>Cloud Shell</b> is a terminal in your browser with both pre-installed and already signed in.',
        'For DevOps the rule is: <b>click to learn, script to repeat, code to keep</b>. Use the Portal to understand a service, the CLI for quick tasks and pipeline steps, and Bicep or Terraform for anything that must exist reliably in every environment.',
      ],
      analogy: { e: '🚗', t: 'The Portal is driving by hand — easy, visual, one trip at a time. The CLI is a route you can script and replay. Bicep/Terraform is the route saved in Git: anyone can drive exactly the same trip, and you can review changes to it before they happen.' },
      compare: {
        cols: ['Portal', 'Azure CLI', 'Azure PowerShell', 'Bicep / Terraform'],
        rows: [
          ['Best for', 'Learning, exploring, one-off checks', 'Scripts, pipelines, quick tasks (bash-friendly)', 'PowerShell shops, object pipelines', 'Repeatable infrastructure in every environment'],
          ['Repeatable?', '❌ manual clicks', '✅ as a script', '✅ as a script', '✅✅ declarative, reviewed in Git'],
          ['Example', 'Create → Web App', '<code>az webapp create …</code>', '<code>New-AzWebApp …</code>', '<code>resource app … Microsoft.Web/sites</code>'],
        ],
      },
      points: [
        '<b>Install the CLI</b>: macOS <code>brew install azure-cli</code>, Windows <code>winget install Microsoft.AzureCLI</code>, Linux via Microsoft’s package repository. Keep it current with <code>az upgrade</code>.',
        '<b>Sign in</b>: <code>az login</code> opens a browser. Add <code>--tenant</code> to choose a tenant, or <code>--use-device-code</code> on a machine with no browser. Pipelines never log in as you — they use a service principal or managed identity.',
        '<b>Context</b>: the CLI acts on one active subscription. Check <code>az account show</code> before anything destructive — deleting in the wrong subscription is the classic “oops”.',
        '<b>Output & queries</b>: <code>-o table</code> for humans, <code>-o json</code> for everything, <code>-o tsv</code> for scripts. <code>--query</code> filters with JMESPath, e.g. <code>--query "[].{name:name, loc:location}"</code>.',
        '<b>Defaults & extensions</b>: <code>az config set defaults.group=rg-learn defaults.location=eastus2</code> saves typing. Newer services ship as extensions that install on first use (e.g. <code>containerapp</code>).',
        '<b>Cloud Shell</b>: the <span class="kbd">&gt;_</span> icon in the Portal. Bash or PowerShell, with az, kubectl, terraform and git pre-installed and already authenticated.',
        '<b>VS Code</b>: the Azure Resources, Bicep and App Service extensions let you browse resources, deploy, and get IntelliSense and validation while writing templates.',
      ],
      pick: {
        cols: ['Portal', 'CLI script', 'Bicep / Terraform'],
        items: [
          ['First look at what settings Application Gateway even has', 0, 'The Portal is the best way to explore a service you don’t know yet.'],
          ['Restart every web app in a resource group each night', 1, 'A short CLI script in a scheduled pipeline does it.'],
          ['Create the same network, database and app in dev, test and prod', 2, 'Declarative IaC keeps environments identical and reviewed in Git.'],
          ['Quickly see why yesterday’s deployment failed', 0, 'The resource group’s <i>Deployments</i> view shows the error nicely (or <code>az deployment group show</code>).'],
        ],
      },
      code: [
        { t: 'Install & sign in', c: R`
# macOS
brew update && brew install azure-cli
# Windows
winget install --exact --id Microsoft.AzureCLI

az version
az login                         # browser sign-in
az login --use-device-code       # machine without a browser
az login --tenant <tenant-id>    # pick a specific tenant` },
        { t: 'Context, defaults and output', c: R`
az account list -o table
az account set --subscription "<name-or-id>"
az account show --query "{sub:name, id:id, tenant:tenantId}" -o table

# Save typing
az config set defaults.group=rg-learn defaults.location=eastus2

# Output for humans vs scripts
az group list -o table
az group list --query "[?location=='eastus2'].name" -o tsv` },
        { t: 'Find any command', c: R`
az find "create web app"        # example commands
az webapp --help                # sub-commands
az webapp create --help         # every flag, with examples` },
      ],
      gotchas: [
        '“ClickOps” in production: nobody can reproduce, review or roll back what was clicked. Fine for learning; not for prod.',
        'Running a script while signed in to the wrong subscription. Put <code>az account set --subscription …</code> at the top of every script.',
        'An example fails with “unrecognized arguments”: your CLI is probably old. Run <code>az upgrade</code>.',
      ],
      quiz: [
        ['You need the CLI on a locked-down laptop where you can’t install software. Best option?', ['Give up', 'Azure Cloud Shell in the browser', 'Use FTP', 'Install Python first'], 1, 'Cloud Shell runs in the browser with the CLI pre-installed and signed in.'],
        ['Which output format is best for feeding one value into another command in bash?', ['-o table', '-o json', '-o tsv', '-o yaml'], 2, 'tsv prints raw values with no quotes or headers — perfect inside $(…).'],
        ['Why prefer Bicep/Terraform over Portal clicks for production?', ['The Portal is slow', 'Code is repeatable, reviewable in Git and identical across environments', 'The Portal can’t create resources', 'It’s cheaper'], 1, 'Infrastructure as Code turns infra changes into reviewed, repeatable commits.'],
      ],
      keywords: ['Azure Portal', 'Azure CLI', 'Azure PowerShell', 'Cloud Shell', 'JMESPath', '--query', 'ClickOps'],
      docs: ['Get started with Azure CLI', 'Azure Cloud Shell overview'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-identity', mod: 'onboard', e: '🆔', level: 2, mins: 15,
      title: 'Identity with Microsoft Entra ID: users, groups, apps & managed identities',
      sub: 'Who is calling? People, pipelines and apps all need an identity — ideally one with no password.',
      plain: [
        '<b>Microsoft Entra ID</b> (formerly Azure Active Directory) is the identity system behind Azure. It answers “who are you?” for people <i>and</i> for software. People sign in as <b>users</b>, organised into <b>groups</b>. Apps and pipelines sign in as <b>service principals</b>. Azure resources can get an identity of their own — a <b>managed identity</b> — so they can call other services with <b>no password anywhere</b>.',
        'Getting identity right is the biggest security win in Azure: grant access to groups not individuals, use managed identities for apps, use federated credentials for pipelines, and protect humans with MFA.',
      ],
      analogy: { e: '🪪', t: 'Office ID badges. Employees get personal badges (users) and are grouped into teams (groups). A delivery robot gets a badge too (service principal) — but someone must guard its PIN. A <b>managed identity</b> is a badge built into the robot at the factory: it can’t be lost or copied, and it’s destroyed with the robot.' },
      d: {
        type: 'flow', w: 900, h: 360,
        nodes: {
          app: { x: 200, y: 190, e: '🌐', l: 'Web app + MI', w: 140 },
          idp: { x: 450, y: 60, e: '🪪', l: 'Entra ID' },
          kv: { x: 720, y: 110, e: '🔐', l: 'Key Vault' },
          sql: { x: 720, y: 280, e: '🗄️', l: 'Azure SQL' },
          dev: { x: 450, y: 300, e: '👩‍💻', l: 'You, locally' },
        },
        edges: [['app', 'idp', 'get token'], ['app', 'kv'], ['app', 'sql'], ['dev', 'idp', 'az login', true]],
        steps: [
          { t: 'The web app has a <b>system-assigned managed identity</b> switched on. Azure created a service principal for it in Entra ID — no secret is ever shown to you or stored in config.', hl: ['app'] },
          { t: 'At runtime your code (via the Azure SDK’s <code>DefaultAzureCredential</code>) asks the platform’s local identity endpoint for a token. Entra ID issues a short-lived token for Key Vault.', hl: ['idp'], path: ['app', 'idp', 'app'], label: 'token' },
          { t: 'The app calls Key Vault with the token. Key Vault checks RBAC — the app’s identity holds <i>Key Vault Secrets User</i> — and returns the secret.', hl: ['kv'], path: ['app', 'kv', 'app'], label: 'secret' },
          { t: 'Many services accept Entra tokens directly — Azure SQL, Storage, Service Bus, Cosmos DB — so often you need <b>no secret at all</b>, not even in Key Vault.', hl: ['sql'], path: ['app', 'sql'], label: 'token' },
          { t: 'On your laptop the <i>same code</i> works: <code>DefaultAzureCredential</code> falls back to your <code>az login</code> session. No “local secrets file” to leak.', hl: ['dev', 'idp'], path: ['dev', 'idp'] },
        ],
      },
      points: [
        '<b>Users & groups</b>: create people as users (or sync them from on-prem Active Directory with Entra Connect). Grant access to <b>groups</b> and manage membership — never hand-assign fifty people one by one.',
        '<b>Guests (B2B)</b>: invite partners by email; they sign in with their own home identity and get only what you grant.',
        '<b>App registration vs service principal</b>: the <i>app registration</i> is the global definition of an app; the <i>service principal</i> is its identity inside your tenant, which you give roles to. It authenticates with a <b>secret</b>, a <b>certificate</b>, or — best — <b>federated credentials</b> (OIDC, nothing stored).',
        '<b>Managed identity</b>: an identity Azure runs for a resource. <i>System-assigned</i> lives and dies with that one resource; <i>user-assigned</i> is a separate resource you can attach to many — handy when apps are recreated often or share access.',
        '<b>AuthN vs AuthZ</b>: Entra ID proves <i>who</i> you are and issues tokens (authentication). Azure RBAC and each service decide <i>what</i> you may do (authorization) — next lesson.',
        '<b>Protect people</b>: MFA for all, <b>Conditional Access</b> (e.g. block legacy sign-ins, require a compliant device for admins) and <b>PIM</b> for just-in-time admin. Note <i>Entra roles</i> (Global Administrator — manage the directory) are separate from <i>Azure roles</i> (Owner — manage resources).',
      ],
      compare: {
        cols: ['User', 'Service principal + secret', 'Service principal + federation', 'Managed identity'],
        rows: [
          ['Who uses it', 'A person', 'External app or script', 'GitHub Actions, Azure DevOps, any OIDC issuer', 'Code running on Azure'],
          ['Credential', 'Password + MFA', 'Secret/cert you store and rotate', 'Short-lived token exchange — nothing stored', 'None you ever see; Azure rotates it'],
          ['Leak risk', 'Phishing', 'High', 'Very low', 'Very low'],
          ['Use when', 'Humans', 'Last resort, non-Azure tools', 'CI/CD pipelines', 'Default for apps on Azure'],
        ],
      },
      code: [
        { t: 'Users, groups and service principals', c: R`
# A group, and a user added to it
az ad group create --display-name grp-shop-developers --mail-nickname grp-shop-developers
az ad group member add --group grp-shop-developers \
  --member-id $(az ad user show --id asha@contoso.com --query id -o tsv)

# An app registration + its service principal (no roles yet)
az ad app create --display-name sp-shop-pipeline
az ad sp create --id <appId>` },
        { t: 'Turn on a managed identity and grant it access', c: R`
# System-assigned identity on a web app
principalId=$(az webapp identity assign -g rg-shop-app-dev -n app-shop-dev --query principalId -o tsv)

# Let it read secrets from a Key Vault (RBAC permission model)
az role assignment create \
  --assignee-object-id $principalId --assignee-principal-type ServicePrincipal \
  --role "Key Vault Secrets User" \
  --scope $(az keyvault show -n kv-shop-dev --query id -o tsv)` },
        { t: 'App code: no secrets, same code locally and on Azure (Node.js)', lang: 'js', c: R`
// npm install @azure/identity @azure/keyvault-secrets
import { DefaultAzureCredential } from "@azure/identity";
import { SecretClient } from "@azure/keyvault-secrets";

// Locally it uses your az login; on Azure it uses the managed identity.
const credential = new DefaultAzureCredential();
const client = new SecretClient("https://kv-shop-dev.vault.azure.net", credential);
const secret = await client.getSecret("PaymentApiKey");` },
      ],
      gotchas: [
        'Creating a service principal secret “just for now” and pasting it into a pipeline variable. Secrets leak and expire at the worst moment. Use managed identities on Azure and federated credentials for CI/CD.',
        'Mixing up <b>Entra roles</b> (Global Administrator, User Administrator) with <b>Azure roles</b> (Owner, Contributor). A Global Admin has no subscription access by default.',
        'Role assigned but still “403”? New assignments can take a few minutes to apply, and apps cache tokens — wait, restart, retry.',
      ],
      quiz: [
        ['Your App Service app must read a Key Vault secret. Best identity?', ['A user’s password in app settings', 'A service principal secret in code', 'A managed identity with Key Vault Secrets User', 'The vault’s access key'], 2, 'Managed identity: nothing to store, Azure handles rotation.'],
        ['System-assigned vs user-assigned managed identity?', ['No difference', 'System-assigned is tied to one resource’s lifecycle; user-assigned is a standalone resource you can attach to many', 'User-assigned is for humans', 'System-assigned needs a password'], 1, 'Delete the resource and its system-assigned identity goes with it; user-assigned ones live on.'],
        ['Entra ID mainly handles…', ['Authentication — proving who you are and issuing tokens', 'Billing', 'Blob storage', 'Load balancing'], 0, 'Entra ID is the identity provider; RBAC and services handle authorization.'],
      ],
      keywords: ['Microsoft Entra ID', 'user', 'group', 'guest (B2B)', 'app registration', 'service principal', 'managed identity', 'federated credential', 'MFA', 'Conditional Access', 'PIM', 'DefaultAzureCredential'],
      docs: ['What are managed identities', 'application and service principal objects'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-rbac', mod: 'onboard', e: '🔑', level: 2, mins: 14,
      title: 'Access control with RBAC: who can do what, where',
      sub: 'Every permission in Azure is a role assignment: who + what + where.',
      plain: [
        'Azure role-based access control (RBAC) decides what an identity may do. Every permission is a <b>role assignment</b> made of three parts: a <b>security principal</b> (<i>who</i> — user, group, service principal or managed identity), a <b>role definition</b> (<i>what</i> — a list of allowed actions) and a <b>scope</b> (<i>where</i> — management group, subscription, resource group or single resource).',
        'Azure has hundreds of built-in roles, from broad (Owner, Contributor, Reader) to precise (Storage Blob Data Reader, AcrPull, Key Vault Secrets User). Rule of thumb: <b>the narrowest role, at the smallest scope, given to a group</b>.',
      ],
      analogy: { e: '🗝️', t: 'A hotel key card: <i>who</i> holds it (the guest), <i>what</i> it opens (room and gym, not the safe), and <i>where</i> it works (floor 3 only). Change any one of the three and it’s a different key.' },
      d: { type: 'widget', id: 'hierarchy', opts: { mode: 'rbac' } },
      dTry: 'switch between Reader, Contributor and Owner, and assign them at different levels — the note shows exactly what Asha can reach.',
      points: [
        '<b>The big ones</b>: <i>Owner</i> (everything, including granting access), <i>Contributor</i> (create/change/delete, but can’t grant access), <i>Reader</i> (view only), <i>User Access Administrator</i> (manage access only). <i>Role Based Access Control Administrator</i> can grant access but can be limited to specific roles — a safer alternative to Owner.',
        '<b>Control-plane vs data-plane roles</b>: Contributor can manage a storage account but not read its blobs with Entra auth. Data roles — <i>Storage Blob Data Contributor</i>, <i>Key Vault Secrets User</i>, <i>AcrPull</i>, <i>Azure Service Bus Data Sender</i> — grant access to the contents.',
        '<b>Roles add up</b>: your effective access is the union of all assignments at that scope and above. There’s no “deny” you hand out — remove the assignment to remove access. (Deny assignments exist, but are created by Azure features such as deployment stacks.)',
        '<b>Custom roles</b>: when nothing built-in fits, define one in JSON listing exactly the <code>Actions</code> / <code>DataActions</code> needed and where it may be assigned.',
        '<b>PIM</b>: make powerful roles <i>eligible</i> instead of permanent. People activate them for a few hours with a reason (and maybe approval). Standing Owner access is one of the biggest risks in any tenant.',
        '<b>Review</b>: regularly list assignments; remove leavers and stale service principals. Entra access reviews automate the asking.',
      ],
      compare: {
        cols: ['Owner', 'Contributor', 'Reader', 'User Access Admin'],
        rows: [
          ['Create / delete resources', '✅', '✅', '❌', '❌'],
          ['Grant access to others', '✅', '❌', '❌', '✅'],
          ['View resources', '✅', '✅', '✅', '✅'],
          ['Typical holder', 'A few platform admins, via PIM', 'Pipelines & devs in their own RG', 'Auditors, support, stakeholders', 'Identity / security team'],
        ],
      },
      pick: {
        cols: ['Reader', 'Contributor', 'AcrPull', 'Storage Blob Data Reader'],
        items: [
          ['An auditor needs to see how prod is configured but change nothing', 0, 'Reader at the prod subscription.'],
          ['The CI/CD pipeline deploys infrastructure into rg-shop-app-dev', 1, 'Contributor scoped to that resource group.'],
          ['Container Apps must pull images from your registry', 2, 'AcrPull on the registry for the app’s managed identity — nothing more.'],
          ['A reporting job reads CSV files from one blob container', 3, 'A data-plane role at the container (or account) scope.'],
        ],
      },
      code: [
        { t: 'Assign, inspect and remove roles', c: R`
# Give a GROUP Contributor on one resource group
az role assignment create \
  --assignee $(az ad group show --group grp-shop-developers --query id -o tsv) \
  --role Contributor \
  --scope /subscriptions/<subId>/resourceGroups/rg-shop-app-dev

# Who has access here, including inherited assignments?
az role assignment list --resource-group rg-shop-app-dev --include-inherited -o table

# What does a role actually allow?
az role definition list --name "Storage Blob Data Reader" --query "[].permissions" -o json

# Remove access
az role assignment delete --assignee <objectId> --role Contributor \
  --scope /subscriptions/<subId>/resourceGroups/rg-shop-app-dev` },
        { t: 'A custom role — save as role.json', lang: 'json', note: 'Create it with <code>az role definition create --role-definition @role.json</code>.', c: R`
{
  "Name": "Web App Restarter",
  "Description": "Can view and restart web apps, nothing else.",
  "Actions": [
    "Microsoft.Web/sites/read",
    "Microsoft.Web/sites/restart/action"
  ],
  "NotActions": [],
  "AssignableScopes": ["/subscriptions/<subId>"]
}` },
      ],
      lab: {
        goal: 'Read real role definitions, grant a role at the smallest sensible scope, see who did it in the activity log, and take it away again.',
        cost: 'Free: resource groups, managed identities and role assignments cost nothing.',
        steps: [
          { t: 'See every role <b>you</b> hold, at every scope:', code: 'az role assignment list --assignee $(az ad signed-in-user show --query id -o tsv) --all -o table' },
          { t: 'Look inside two built-in roles. Contributor allows <code>*</code> but lists <code>notActions</code>; a data role uses <code>dataActions</code>:', code: R`
az role definition list --name "Contributor" --query "[0].permissions[0].{actions:actions, notActions:notActions}"
az role definition list --name "Storage Blob Data Reader" --query "[0].permissions[0].{actions:actions, dataActions:dataActions}"` },
          'Contributor’s <code>notActions</code> include <code>Microsoft.Authorization/*/Write</code> — that is exactly why a Contributor cannot hand out access. The data role has almost no <code>actions</code>: it is about the data, not the resource.',
          { t: 'Create a resource group and a user-assigned <b>managed identity</b> to act as “the app”:', code: R`
az group create -n rg-rbac-lab -l eastus2
az identity create -g rg-rbac-lab -n id-report-app
pid=$(az identity show -g rg-rbac-lab -n id-report-app --query principalId -o tsv)
rg=$(az group show -n rg-rbac-lab --query id -o tsv)` },
          { t: 'Give it <b>Reader</b> on this resource group only — not the subscription:', code: R`
az role assignment create --assignee-object-id $pid --assignee-principal-type ServicePrincipal \
  --role Reader --scope $rg
az role assignment list --scope $rg -o table` },
          { t: 'A few minutes later, ask the activity log who changed access here:', code: R`
az monitor activity-log list -g rg-rbac-lab --offset 1h \
  --query "[?contains(operationName.value, 'roleAssignments')].{what:operationName.localizedValue, who:caller, status:status.value}" -o table` },
          'Your account appears as the caller. Every grant leaves a trail — in an audit, “who gave this app access?” has an answer.',
          { t: 'Remove the assignment and check it is gone:', code: R`
az role assignment delete --assignee $pid --role Reader --scope $rg
az role assignment list --scope $rg -o table` },
        ],
        cleanup: 'az group delete -n rg-rbac-lab --yes --no-wait',
      },
      gotchas: [
        'Giving a pipeline Owner on the subscription because Contributor “couldn’t create role assignments”. Use <i>Role Based Access Control Administrator</i> limited to the roles it needs, or have the platform team pre-create the assignments.',
        'Assigning roles to individuals. When someone changes team you hunt assignments across thirty resource groups. Use groups.',
        'Forgetting data-plane roles: “I’m Owner but get 403 reading blobs” is the classic symptom.',
      ],
      quiz: [
        ['A role assignment is made of…', ['User + password + MFA', 'Security principal + role definition + scope', 'Subscription + region + SKU', 'Tenant + policy + tag'], 1, 'Who, what, where.'],
        ['Which built-in role can create resources but NOT grant access?', ['Owner', 'Contributor', 'User Access Administrator', 'Reader'], 1, 'Contributor manages resources; only Owner and access-admin roles assign roles.'],
        ['Bob has Reader on the subscription and Contributor on rg-app. What can he do in rg-app?', ['Only read — the higher scope wins', 'Contribute — permissions add up', 'Nothing — conflicts cancel out', 'Owner-level'], 1, 'Effective access is the union of every assignment that applies.'],
      ],
      keywords: ['role assignment', 'security principal', 'role definition', 'scope', 'Owner', 'Contributor', 'Reader', 'data-plane role', 'custom role', 'least privilege', 'PIM'],
      docs: ['What is Azure RBAC', 'Azure built-in roles'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-governance', mod: 'onboard', e: '📏', level: 2, mins: 14,
      title: 'Governance: naming, tags, Azure Policy & landing zones',
      sub: 'RBAC decides who can build. Governance decides what they’re allowed to build.',
      plain: [
        'RBAC says <i>who</i> can act. <b>Governance</b> makes sure whatever they create follows the rules: consistent <b>names</b>, required <b>tags</b>, only approved <b>regions and sizes</b>, logging switched on, nothing public that shouldn’t be.',
        'The main tool is <b>Azure Policy</b>: rules that Resource Manager evaluates on every create or update (and continuously against what already exists). Bundle policies into <b>initiatives</b>, assign them at management groups, and every subscription below inherits them. At scale this is packaged as an <b>Azure landing zone</b>.',
      ],
      analogy: { e: '🏗️', t: 'Building codes. Builders (RBAC) may construct, but the city inspector (Policy) rejects a building with no fire exits (<i>Deny</i>), writes up minor issues (<i>Audit</i>), or fits the missing smoke detector automatically (<i>Modify</i> / <i>DeployIfNotExists</i>).' },
      d: { type: 'widget', id: 'hierarchy', opts: { mode: 'policy' } },
      dTry: 'assign a policy at different levels, then try deploying into each resource group.',
      points: [
        '<b>Naming convention</b> (Cloud Adoption Framework style): <code>&lt;type&gt;-&lt;workload&gt;-&lt;env&gt;-&lt;region&gt;-&lt;nn&gt;</code> → <code>app-shop-prod-eus2-01</code>, <code>rg-shop-data-prod</code>, <code>kv-shop-dev</code>. Some types forbid dashes — storage accounts are 3–24 lowercase letters/digits: <code>stshopprod01</code>.',
        '<b>Tags</b>: agree a small required set — <code>env</code>, <code>app</code>, <code>owner</code>, <code>costCenter</code> — and enforce or inherit them with policy. Tags power cost reports and automation (“stop everything tagged env=dev at 8pm”).',
        '<b>Policy effects</b>: <i>Deny</i> (block), <i>Audit</i> (allow, flag as non-compliant), <i>Modify</i> / <i>Append</i> (change the request, e.g. add a tag), <i>DeployIfNotExists</i> (deploy something alongside, e.g. diagnostic settings), <i>AuditIfNotExists</i>, <i>Disabled</i>.',
        '<b>Initiatives</b> group many policies — e.g. the built-in <i>Microsoft cloud security benchmark</i> that Defender for Cloud uses. Start in Audit, review compliance, then switch the important ones to Deny.',
        '<b>Exemptions</b> cover legitimate exceptions, ideally with an expiry date — better than weakening a policy for everyone.',
        '<b>Landing zones</b>: the Azure landing zone reference architecture gives you a ready management-group tree (Platform: identity / management / connectivity; Landing zones: corp / online; Sandbox; Decommissioned), baseline policies, a hub network and central logging. App teams receive pre-governed subscriptions — “subscription vending”.',
      ],
      compare: {
        cols: ['Deny', 'Audit', 'Modify', 'DeployIfNotExists'],
        rows: [
          ['What it does', 'Rejects the request', 'Allows it, marks non-compliant', 'Changes the request (e.g. adds a tag)', 'Deploys a related resource afterwards'],
          ['Example', 'Only allowed regions', 'Flag storage without private endpoints', 'Inherit costCenter tag from the RG', 'Send diagnostics to Log Analytics'],
          ['Watch out', 'Can block teams unexpectedly', 'Easy to ignore', 'Needs a managed identity on the assignment', 'Needs a managed identity + remediation for existing resources'],
        ],
      },
      pick: {
        cols: ['Deny', 'Audit', 'Modify', 'DeployIfNotExists'],
        items: [
          ['Nobody may ever create resources outside EU regions', 0, 'A hard rule → Deny.'],
          ['You want to know which storage accounts allow public access before forcing a change', 1, 'Audit first; measure the impact before denying.'],
          ['Every resource should get its resource group’s costCenter tag automatically', 2, 'Modify adds or inherits tags on create/update.'],
          ['Every new SQL database must stream logs to the central workspace', 3, 'DeployIfNotExists creates the diagnostic setting.'],
        ],
      },
      code: [
        { t: 'Assign a built-in policy (allowed locations)', c: R`
# Find the built-in definition's name (a GUID)
az policy definition list --query "[?displayName=='Allowed locations'].name" -o tsv

# Assign it to a resource group (use --scope for a subscription or management group)
az policy assignment create \
  --name only-eastus2 \
  --display-name "Allowed locations: East US 2" \
  --policy <definition-name> \
  --params '{ "listOfAllowedLocations": { "value": ["eastus2"] } }' \
  --resource-group rg-shop-app-dev

# How compliant are we?
az policy state summarize --resource-group rg-shop-app-dev` },
        { t: 'Work with tags', c: R`
az tag update --resource-id <resourceId> --operation merge --tags env=dev owner=asha
az resource list --tag env=dev -o table` },
      ],
      gotchas: [
        'Turning on dozens of Deny policies on day one. Teams hit cryptic errors and start begging for exemptions. Go Audit → fix → Deny.',
        'Existing resources aren’t changed by new Modify/DeployIfNotExists policies until you run a <b>remediation task</b>.',
        'Tags don’t inherit from resource groups by themselves — use the built-in “Inherit a tag from the resource group” policy.',
      ],
      quiz: [
        ['Which policy effect blocks a non-compliant deployment?', ['Audit', 'Deny', 'Append', 'Disabled'], 1, 'Deny rejects the request at Resource Manager.'],
        ['Where should an organisation-wide policy usually be assigned?', ['On each resource', 'On each resource group', 'At a management group, so every subscription inherits it', 'In application code'], 2, 'Assign high in the tree; everything below inherits.'],
        ['What is a policy initiative?', ['A kind of subscription', 'A group of policy definitions assigned together', 'A deployment slot', 'A billing account'], 1, 'Initiatives (policy sets) bundle related policies, e.g. a security benchmark.'],
      ],
      keywords: ['Azure Policy', 'initiative', 'Deny', 'Audit', 'Modify', 'DeployIfNotExists', 'remediation', 'exemption', 'naming convention', 'tags', 'landing zone', 'Cloud Adoption Framework'],
      docs: ['Azure Policy overview', 'Azure landing zone', 'resource naming conventions'],
    },
  ]);
})(window.SD);
