// Azure module 6 — Deploying code, part 2: GitHub Actions + OIDC, safe releases, Infrastructure as Code.
(function (SD) {
  'use strict';
  const R = SD.dv.R;

  SD.dv.add([
    // ------------------------------------------------------------------
    {
      id: 'az-gh-actions', mod: 'deploy', e: '🐙', level: 2, mins: 16,
      title: 'Deploy from GitHub Actions with OIDC — no secrets',
      sub: 'GitHub proves which workflow is running; Entra ID trusts exactly that, and nothing is stored.',
      plain: [
        '<b>GitHub Actions</b> runs workflows defined in <code>.github/workflows/*.yml</code>. For Azure, the key question is how the workflow signs in. With <b>OpenID Connect (OIDC)</b>, GitHub issues a short-lived token saying “I am this workflow, in this repo, for this environment”, and Entra ID — which you told to trust exactly that — swaps it for an Azure access token.',
        'No client secret is stored anywhere, nothing expires on you, and a stolen token is useless within the hour. Set it up once per repo or environment and every deployment is passwordless.',
      ],
      analogy: { e: '🎫', t: 'A concert wristband. Instead of giving the bouncer a permanent key (a secret), the box office (GitHub) prints a wristband for tonight only, naming your seat (repo, environment). The bouncer (Entra ID) was told in advance to accept exactly those wristbands.' },
      d: {
        type: 'flow', w: 900, h: 360,
        nodes: {
          gh: { x: 170, y: 220, e: '🐙', l: 'Workflow run', w: 140 },
          issuer: { x: 170, y: 60, e: '🎫', l: 'GitHub OIDC', w: 140 },
          entra: { x: 520, y: 80, e: '🪪', l: 'Entra ID (federated)', w: 180 },
          azure: { x: 700, y: 280, e: '🌐', l: 'App Service', w: 140 },
        },
        edges: [['gh', 'issuer', 'id-token'], ['gh', 'entra', 'exchange'], ['gh', 'azure', 'deploy']],
        steps: [
          { t: '<b>Once</b>: create an app registration (or user-assigned managed identity) with a <b>federated credential</b> trusting issuer <code>token.actions.githubusercontent.com</code> and subject <code>repo:contoso/shop:environment:production</code>. Give it a role — e.g. Contributor on the app’s resource group.', hl: ['entra'] },
          { t: 'A workflow with <code>permissions: id-token: write</code> runs. GitHub’s OIDC provider mints a signed JWT describing <i>this</i> run: repo, branch or environment, workflow.', hl: ['issuer'], path: ['gh', 'issuer', 'gh'], label: 'JWT' },
          { t: '<code>azure/login@v2</code> sends the JWT to Entra ID, which checks issuer, subject and audience against the federated credential and returns an <b>Azure access token</b>.', hl: ['entra'], path: ['gh', 'entra', 'gh'], label: 'token' },
          { t: 'Later steps (<code>azure/webapps-deploy</code>, <code>az</code> commands) deploy with that token. It expires shortly; nothing was ever stored.', hl: ['azure'], path: ['gh', 'azure'], label: 'zip' },
          { t: 'A run from a fork, another repo or an unapproved branch presents a <b>different subject</b> — Entra rejects it. That subject match is your security boundary.', bad: ['gh'], hl: ['entra'] },
        ],
      },
      points: [
        '<b>Workflow anatomy</b>: <code>on</code> (push, pull_request, workflow_dispatch, schedule) → <code>jobs</code> (each on its own runner, in parallel unless linked with <code>needs:</code>) → <code>steps</code> (<code>uses:</code> an action, or <code>run:</code> a shell command).',
        '<b>Runners</b>: GitHub-hosted (<code>ubuntu-latest</code>, Windows, macOS) or self-hosted (your VMs, scale sets, or AKS with Actions Runner Controller) when you need private-network access.',
        '<b>Environments</b> (repo Settings → Environments): required reviewers, wait timers, branch restrictions and environment-scoped variables/secrets. A job with <code>environment: production</code> waits for approval.',
        '<b>The OIDC subject must match exactly</b>: <code>repo:OWNER/REPO:ref:refs/heads/main</code> for a branch, <code>repo:OWNER/REPO:environment:production</code> for an environment job, <code>repo:OWNER/REPO:pull_request</code> for PRs. A mismatch fails with “no matching federated identity record”.',
        '<b>Store IDs, not secrets</b>: <code>AZURE_CLIENT_ID</code>, <code>AZURE_TENANT_ID</code> and <code>AZURE_SUBSCRIPTION_ID</code> are identifiers (fine as repository variables) — none is a password.',
        '<b>Reuse & safety</b>: reusable workflows (<code>workflow_call</code>) and composite actions play the role of Azure Pipelines templates. Pin third-party actions to a version or commit SHA.',
      ],
      code: [
        { t: 'One-time setup: app registration, federated credential, role', c: R`
appId=$(az ad app create --display-name gh-shop-deployer --query appId -o tsv)
az ad sp create --id $appId

# Trust ONLY jobs running in the "production" environment of contoso/shop
cat > fic.json <<'EOF'
{
  "name": "gh-shop-production",
  "issuer": "https://token.actions.githubusercontent.com",
  "subject": "repo:contoso/shop:environment:production",
  "audiences": ["api://AzureADTokenExchange"]
}
EOF
az ad app federated-credential create --id $appId --parameters fic.json

# Least privilege: Contributor on the app's resource group only
az role assignment create --assignee $appId --role Contributor \
  --scope $(az group show -n rg-shop-app-prod --query id -o tsv)

# Values for GitHub → Settings → Secrets and variables → Actions → Variables
echo "AZURE_CLIENT_ID=$appId"
echo "AZURE_TENANT_ID=$(az account show --query tenantId -o tsv)"
echo "AZURE_SUBSCRIPTION_ID=$(az account show --query id -o tsv)"` },
        { t: '.github/workflows/deploy.yml — build, test, approve, deploy', lang: 'yaml', c: R`
name: build-and-deploy

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:

permissions:
  id-token: write      # lets the job request an OIDC token
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run build --if-present
      - run: npm prune --omit=dev
      - uses: actions/upload-artifact@v4
        with:
          name: app
          path: .

  deploy-prod:
    if: github.ref == 'refs/heads/main' && github.event_name != 'pull_request'
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: production          # required reviewers are set on this environment
      url: $\{{ steps.deploy.outputs.webapp-url }}
    steps:
      - uses: actions/download-artifact@v4
        with:
          name: app
      - uses: azure/login@v2
        with:
          client-id: $\{{ vars.AZURE_CLIENT_ID }}
          tenant-id: $\{{ vars.AZURE_TENANT_ID }}
          subscription-id: $\{{ vars.AZURE_SUBSCRIPTION_ID }}
      - id: deploy
        uses: azure/webapps-deploy@v3
        with:
          app-name: app-shop-prod-01
          package: .` },
      ],
      lab: {
        goal: 'Deploy the hello app from a GitHub repo to App Service with OIDC and a required reviewer.',
        cost: 'GitHub’s free minutes; the B1 app from the App Service lab.',
        steps: [
          'Push the hello-azure app to a new GitHub repository (<code>&lt;you&gt;/hello-azure</code>).',
          'In the repo: <b>Settings → Environments → New environment</b> <code>production</code> → add yourself as a <b>required reviewer</b>.',
          'Run the one-time setup commands above, with <code>repo:&lt;you&gt;/hello-azure:environment:production</code> as the subject and <code>rg-appsvc-lab</code> as the scope.',
          'Add the three printed values as <b>repository variables</b> (Settings → Secrets and variables → Actions → <i>Variables</i> tab).',
          'Add the workflow file above, changing <code>app-name</code> to <code>app-hello-&lt;you&gt;</code>. Commit to main.',
          'Open <b>Actions</b>: build runs, then deploy waits for review. Approve it and open the URL shown on the run.',
          'Break it on purpose: change the federated credential subject to a different environment name and re-run. Read the login error — then fix it. Now you’ll recognise it in real life.',
        ],
      },
      gotchas: [
        'Subject mismatch — you trusted <code>ref:refs/heads/main</code>, but the job uses <code>environment: production</code>, so the token’s subject is <code>environment:production</code>. Match the subject to how the job runs.',
        'Forgetting <code>permissions: id-token: write</code> — the login step can’t obtain a token.',
        'A long-lived client secret in an <code>AZURE_CREDENTIALS</code> JSON because an old blog post said so. Switch to OIDC.',
        'Third-party actions pinned to <code>@main</code>. Pin versions or SHAs; popular actions are supply-chain targets.',
      ],
      quiz: [
        ['What does OIDC remove from a GitHub → Azure setup?', ['The workflow file', 'Stored long-lived secrets', 'Entra ID', 'Role assignments'], 1, 'Short-lived tokens are exchanged per run; nothing secret is stored.'],
        ['A job runs with <code>environment: production</code>. Which federated subject matches?', ['repo:contoso/shop:ref:refs/heads/main', 'repo:contoso/shop:environment:production', 'repo:contoso/shop:pull_request', '*'], 1, 'Environment jobs present the environment-based subject.'],
        ['Which workflow permission does azure/login with OIDC need?', ['contents: write', 'id-token: write', 'packages: write', 'actions: read'], 1, '<code>id-token: write</code> lets the job request GitHub’s OIDC token.'],
      ],
      keywords: ['GitHub Actions', 'workflow', 'runner', 'OIDC', 'federated credential', 'subject claim', 'azure/login', 'azure/webapps-deploy', 'environment protection rules', 'reusable workflow'],
      docs: ['Use GitHub Actions to connect to Azure', 'Configure a federated identity credential'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-release', mod: 'deploy', e: '🎭', level: 2, mins: 15,
      title: 'Safe releases: slots, blue-green, canary, feature flags & rollback',
      sub: 'Deploying isn’t the risky part — exposing users to new code is. Separate the two.',
      plain: [
        'Deploying is not the dangerous moment — <b>releasing</b> (exposing new code to users) is. Azure gives you ways to separate the two, so a bad version reaches as few people as possible for as short a time as possible.',
        '<b>Deployment slots</b> (App Service) and <b>revisions</b> (Container Apps) let you deploy the new version next to the live one, test it, then switch traffic — and switch back in seconds. <b>Canary</b> releases send a small percentage of traffic first. <b>Feature flags</b> ship code switched off and turn it on later, with no deployment at all.',
      ],
      analogy: { e: '🎭', t: 'A theatre understudy. The new actor rehearses on the real stage before the doors open (staging slot), then swaps in at the interval (swap). If they freeze, the original actor is still waiting in the wings (swap back).' },
      d: { type: 'widget', id: 'slots' },
      dTry: 'deploy v2, send 20% of traffic to it, then swap. Turn on the bug and roll back.',
      points: [
        '<b>Slots</b> (App Service Standard and up; Functions too): each slot is a live app with its own hostname. A <b>swap</b> warms up the target first, then switches routing — no cold start, no dropped requests.',
        '<b>Slot-sticky settings</b>: mark settings that belong to the <i>environment</i> (e.g. the prod database connection) as <i>deployment slot settings</i> so they don’t travel with a swap.',
        '<b>Swap with preview</b>: applies production settings to staging, lets you verify, then completes — useful when configuration differences matter.',
        '<b>Blue-green</b> = two full copies, switch all traffic at once (slots, Container Apps revisions, two AKS deployments). <b>Canary</b> = 5% → 25% → 100% while watching error rates (App Service traffic routing, Container Apps traffic weights, Front Door weights, a service mesh on AKS).',
        '<b>Rolling</b> updates (VM Scale Sets, Kubernetes Deployments) replace instances in batches. Set max surge / max unavailable and readiness probes so bad pods never get traffic.',
        '<b>Feature flags</b> (Azure App Configuration) decouple deploy from release: ship dark, enable for staff, then 10% of customers, then everyone — and switch off instantly if needed.',
        '<b>Roll back fast, roll forward deliberately</b>: during an incident the quickest fix is swap-back or the previous revision. Keep the last good artifact deployable — and keep database changes backward-compatible so rollback actually works.',
      ],
      compare: {
        cols: ['Slot swap (blue-green)', 'Canary', 'Rolling', 'Feature flag'],
        rows: [
          ['Who sees it first', 'Everyone, at swap time', 'A small % of users', 'Grows batch by batch', 'Chosen users or a %'],
          ['Rollback', 'Instant — swap back', 'Instant — weight to 0', 'Slower — roll batches back', 'Instant — flip off'],
          ['Extra capacity', 'A second slot on the same plan', 'Both versions running', 'Surge instances', 'None'],
          ['On Azure', 'App Service / Functions slots; Container Apps revisions', 'Slot traffic %, Container Apps weights, Front Door', 'VM Scale Sets, AKS Deployments', 'App Configuration feature manager'],
        ],
      },
      code: [
        { t: 'App Service slots from the CLI', c: R`
az webapp deployment slot create -g rg-shop-app-prod -n app-shop-prod-01 \
  --slot staging --configuration-source app-shop-prod-01

# Deploy the new build to staging only
az webapp deploy -g rg-shop-app-prod -n app-shop-prod-01 --slot staging --src-path app.zip --type zip

# Canary: send 10% of production traffic to staging
az webapp traffic-routing set -g rg-shop-app-prod -n app-shop-prod-01 --distribution staging=10

# Promote with a swap — rollback is the same command again
az webapp traffic-routing clear -g rg-shop-app-prod -n app-shop-prod-01
az webapp deployment slot swap -g rg-shop-app-prod -n app-shop-prod-01 --slot staging --target-slot production` },
        { t: 'Container Apps: revisions with weighted traffic', c: R`
az containerapp revision set-mode -g rg-shop-app-prod -n ca-shop-api --mode multiple
az containerapp update -g rg-shop-app-prod -n ca-shop-api \
  --image crshop.azurecr.io/shop-api:v2 --revision-suffix v2

# 90/10 canary, then 100% once the metrics look good
az containerapp ingress traffic set -g rg-shop-app-prod -n ca-shop-api \
  --revision-weight ca-shop-api--v1=90 ca-shop-api--v2=10
az containerapp ingress traffic set -g rg-shop-app-prod -n ca-shop-api \
  --revision-weight ca-shop-api--v2=100` },
        { t: 'A feature flag in code (App Configuration + .NET)', lang: 'csharp', c: R`
// Program.cs
builder.Configuration.AddAzureAppConfiguration(o =>
    o.Connect(new Uri("https://appcs-shop.azconfig.io"), new DefaultAzureCredential())
     .UseFeatureFlags());
builder.Services.AddFeatureManagement();

// In a controller: same deployment, behaviour switched at runtime
if (await featureManager.IsEnabledAsync("NewCheckout"))
    return View("CheckoutV2");
return View("Checkout");` },
      ],
      gotchas: [
        'Swapping in a version that needs a schema the old version can’t handle — now rollback is broken too. Expand/contract migrations keep both versions working.',
        'Forgetting slot-sticky settings: the swap carries the staging connection string into production.',
        'A canary with no metrics. It only helps if you watch error rate and latency per version and have a rule for when to stop.',
        'Feature flags nobody removes. Delete each flag once it’s fully rolled out — old flags become hidden complexity.',
      ],
      quiz: [
        ['What makes an App Service slot swap zero-downtime?', ['It restarts production', 'It warms up the new version first, then switches routing', 'It deletes the old slot', 'It changes DNS'], 1, 'Warm up, then switch routing — no cold start, no dropped requests.'],
        ['How do you roll back after a bad swap?', ['Redeploy from scratch', 'Swap again — the previous version is still warm in the other slot', 'Restore a backup', 'Delete the app'], 1, 'Swapping back takes seconds.'],
        ['Ship code today, enable it for customers next week without redeploying. Use…', ['A bigger plan', 'A feature flag', 'A new region', 'An NSG rule'], 1, 'Flags separate deployment from release.'],
      ],
      keywords: ['deployment slot', 'swap', 'slot setting', 'blue-green', 'canary', 'rolling update', 'revision', 'traffic splitting', 'feature flag', 'App Configuration', 'rollback'],
      docs: ['Set up staging environments in App Service', 'Traffic splitting in Azure Container Apps', 'Feature management overview'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-iac', mod: 'deploy', e: '📐', level: 3, mins: 20,
      title: 'Infrastructure as Code: ARM, Bicep & Terraform',
      sub: 'Describe Azure in files, review changes in PRs, and build every environment the same way.',
      plain: [
        '<b>Infrastructure as Code (IaC)</b> means describing your Azure resources in text files, keeping them in Git, and letting a tool create or update the real thing to match. Every environment is built from the same files, changes are reviewed in pull requests, and nobody has to wonder what was clicked in the Portal.',
        'On Azure you’ll meet three formats: <b>ARM templates</b> (Azure’s original JSON), <b>Bicep</b> (Microsoft’s cleaner language that compiles to ARM — the recommended choice for Azure-only teams) and <b>Terraform</b> (HashiCorp’s multi-cloud tool with its own state file). All are declarative: you describe the end state and the tool works out the steps.',
      ],
      analogy: { e: '📐', t: 'An architect’s blueprint. Instead of telling builders “add a wall here… now a window”, you hand over the whole plan. If the building drifts from the plan, they fix the difference — and every copy of the building matches it.' },
      d: {
        type: 'flow', w: 900, h: 360,
        nodes: {
          code: { x: 85, y: 180, e: '📝', l: 'main.bicep', w: 120 },
          pr: { x: 265, y: 180, e: '🔍', l: 'PR + what-if', w: 140 },
          pipe: { x: 450, y: 180, e: '🔁', l: 'Pipeline' },
          arm: { x: 630, y: 180, e: '🧭', l: 'Resource Manager', w: 160 },
          dev: { x: 830, y: 90, e: '🧪', l: 'dev', w: 100 },
          prod: { x: 830, y: 280, e: '🚀', l: 'prod', w: 100 },
        },
        edges: [['code', 'pr'], ['pr', 'pipe', 'merge'], ['pipe', 'arm'], ['arm', 'dev'], ['arm', 'prod']],
        steps: [
          { t: 'You change <code>main.bicep</code> on a branch — say, add a Key Vault.', hl: ['code'] },
          { t: 'The PR pipeline runs <code>az deployment group what-if</code> and shows the diff: <i>+ create Key Vault, ~ modify web app settings</i>. Reviewers see exactly what will change in Azure.', hl: ['pr'], path: ['code', 'pr'], label: 'diff' },
          { t: 'On merge, the pipeline deploys the template with <code>dev.bicepparam</code>…', hl: ['dev'], path: ['pr', 'pipe', 'arm', 'dev'] },
          { t: '…and, after approval, the <b>same template</b> with <code>prod.bicepparam</code>. Different names and sizes; identical structure.', hl: ['prod'], path: ['pipe', 'arm', 'prod'] },
          { t: 'Resource Manager compares desired vs actual and only creates or updates what differs. Re-running changes nothing — <b>idempotent</b>.', hl: ['arm'] },
        ],
      },
      points: [
        '<b>Bicep building blocks</b>: <code>param</code> (inputs), <code>var</code>, <code>resource</code> (<i>type@apiVersion</i>), <code>module</code> (reuse other files), <code>output</code>. Referencing another resource (<code>plan.id</code>) creates the dependency automatically.',
        '<b>Parameters per environment</b>: <code>.bicepparam</code> files (dev, prod) hold names, SKUs and counts; the template stays identical.',
        '<b>Scopes</b>: deploy to a resource group (<code>az deployment group create</code>), a subscription (create RGs, assign policy), a management group or the tenant.',
        '<b>What-if</b> previews changes before applying — run it on every PR. <b>Deployment stacks</b> track what a deployment manages, and can delete or deny changes to resources removed from the template.',
        '<b>Terraform</b>: the <code>azurerm</code> provider, <code>terraform plan</code> / <code>apply</code>, and a <b>state file</b> mapping code to real resources — keep it in a storage-account backend with locking, never on a laptop. Great when you manage several clouds or SaaS tools from one place.',
        '<b>Drift</b>: someone changes prod in the Portal → what-if/plan shows it and the next deployment reverts it. Remove human write access to prod so IaC is the only path.',
        '<b>Modules</b>: <i>Azure Verified Modules</i> (Bicep and Terraform) are Microsoft-maintained building blocks; publish your own to a private registry (ACR for Bicep).',
      ],
      compare: {
        cols: ['ARM JSON', 'Bicep', 'Terraform'],
        rows: [
          ['Language', 'Verbose JSON', 'Concise DSL → compiles to ARM', 'HCL'],
          ['Clouds', 'Azure only', 'Azure only', 'Multi-cloud + SaaS providers'],
          ['State', 'None — Azure is the truth', 'None — Azure is the truth', 'State file (remote backend needed)'],
          ['Preview', 'what-if', 'what-if', 'plan'],
          ['New Azure features', 'Day zero', 'Day zero', 'When the provider adds them (azapi fills gaps)'],
          ['Choose when', 'Maintaining old templates', 'Azure-focused teams', 'Multi-cloud or existing Terraform skills'],
        ],
      },
      code: [
        { t: 'main.bicep — an App Service plan + web app with managed identity', lang: 'bicep', c: R`
@description('Short app name, e.g. shop')
param appName string
@allowed(['dev', 'prod'])
param env string = 'dev'
param location string = resourceGroup().location

var suffix = '$\{appName}-$\{env}'

resource plan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: 'asp-$\{suffix}'
  location: location
  kind: 'linux'
  sku: { name: env == 'prod' ? 'P0v3' : 'B1' }
  properties: { reserved: true }      // required for Linux plans
}

resource app 'Microsoft.Web/sites@2023-12-01' = {
  name: 'app-$\{suffix}-$\{uniqueString(resourceGroup().id)}'
  location: location
  identity: { type: 'SystemAssigned' }
  properties: {
    serverFarmId: plan.id             // a reference = an automatic dependency
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'NODE|22-lts'
      alwaysOn: true
      ftpsState: 'Disabled'
      minTlsVersion: '1.2'
      healthCheckPath: '/health'
    }
  }
}

output url string = 'https://$\{app.properties.defaultHostName}'
output principalId string = app.identity.principalId` },
        { t: 'prod.bicepparam', lang: 'bicep', c: R`
using './main.bicep'
param appName = 'shop'
param env = 'prod'` },
        { t: 'Preview, deploy, and reverse-engineer', c: R`
az bicep install
az group create -n rg-shop-app-prod -l eastus2

# What WOULD change?
az deployment group what-if -g rg-shop-app-prod --parameters prod.bicepparam

# Apply it, and print the outputs
az deployment group create -g rg-shop-app-prod --parameters prod.bicepparam \
  --query properties.outputs

# Turn Portal-made resources into a Bicep starting point
az group export -n rg-legacy > legacy.json
az bicep decompile --file legacy.json` },
        { t: 'The same app in Terraform, with remote state', lang: 'hcl', c: R`
terraform {
  required_providers {
    azurerm = { source = "hashicorp/azurerm", version = "~> 4.0" }
  }
  backend "azurerm" {
    resource_group_name  = "rg-tfstate"
    storage_account_name = "sttfstate01"
    container_name       = "tfstate"
    key                  = "shop-prod.tfstate"
    use_azuread_auth     = true
  }
}

variable "subscription_id" { type = string }

provider "azurerm" {
  features {}
  subscription_id = var.subscription_id
}

resource "azurerm_service_plan" "plan" {
  name                = "asp-shop-prod"
  resource_group_name = "rg-shop-app-prod"
  location            = "eastus2"
  os_type             = "Linux"
  sku_name            = "P0v3"
}

resource "azurerm_linux_web_app" "app" {
  name                = "app-shop-prod-01"
  resource_group_name = azurerm_service_plan.plan.resource_group_name
  location            = azurerm_service_plan.plan.location
  service_plan_id     = azurerm_service_plan.plan.id
  https_only          = true
  identity { type = "SystemAssigned" }
  site_config {
    application_stack { node_version = "22-lts" }
  }
}` },
        { t: 'IaC in the pipeline: what-if always, deploy only from main', lang: 'yaml', c: R`
- stage: Infra
  jobs:
  - job: bicep
    pool:
      vmImage: ubuntu-latest
    steps:
    - task: AzureCLI@2
      displayName: What-if
      inputs:
        azureSubscription: sc-azure-prod
        scriptType: bash
        scriptLocation: inlineScript
        inlineScript: az deployment group what-if -g rg-shop-app-prod --parameters infra/prod.bicepparam
    - task: AzureCLI@2
      displayName: Deploy (main only)
      condition: eq(variables['Build.SourceBranch'], 'refs/heads/main')
      inputs:
        azureSubscription: sc-azure-prod
        scriptType: bash
        scriptLocation: inlineScript
        inlineScript: az deployment group create -g rg-shop-app-prod --parameters infra/prod.bicepparam` },
      ],
      lab: {
        goal: 'Deploy one Bicep template to two environments, preview a change with what-if, and watch IaC correct drift.',
        cost: 'Two small App Service plans for a few minutes — delete them straight after.',
        steps: [
          'Install the tooling: <code>az bicep install</code>, plus the Bicep extension for VS Code (IntelliSense and validation).',
          'Save <code>main.bicep</code> from above. For the lab, change the prod SKU from <code>P0v3</code> to <code>B1</code> to keep it cheap.',
          { t: 'Create two resource groups and deploy to dev:', code: 'az group create -n rg-iac-dev -l eastus2\naz group create -n rg-iac-prod -l eastus2\naz deployment group create -g rg-iac-dev -f main.bicep -p appName=lab env=dev --query properties.outputs' },
          'Run the exact same command again. Nothing changes — that’s idempotency.',
          { t: 'Set <code>alwaysOn: false</code> in the file and preview:', code: 'az deployment group what-if -g rg-iac-dev -f main.bicep -p appName=lab env=dev' },
          'Read the output: a <code>~</code> line shows one property changing on the web app. This diff is what reviewers see in a PR.',
          { t: 'Deploy the same template to “prod” with different parameters:', code: 'az deployment group create -g rg-iac-prod -f main.bicep -p appName=lab env=prod --query properties.outputs' },
          'In the Portal, turn <b>HTTPS Only</b> off on the prod web app. Re-run the prod deployment and watch it switch back on — drift corrected.',
        ],
        cleanup: 'az group delete -n rg-iac-dev --yes --no-wait\naz group delete -n rg-iac-prod --yes --no-wait',
      },
      gotchas: [
        'Mixing IaC with manual prod changes: the next deploy silently reverts the manual fix (or fights it). Make IaC the only way to change prod.',
        'Terraform state on a laptop or committed to Git — it can contain secrets and drifts out of sync. Use a remote backend with locking and tight access.',
        'Hard-coded names and SKUs. Parameterise them so one template fits every environment.',
        'Skipping what-if / plan review. Some property changes force <i>replacement</i> (delete + recreate) — catch them before they touch prod data.',
      ],
      quiz: [
        ['What does <code>az deployment group what-if</code> do?', ['Deploys immediately', 'Shows what would be created, changed or deleted, without applying', 'Deletes the resource group', 'Exports a template'], 1, 'A dry run of the deployment diff.'],
        ['The key difference in how Bicep and Terraform track resources?', ['Bicep needs a state file', 'Terraform keeps a state file; Bicep treats Azure itself as the source of truth', 'Neither tracks anything', 'Both keep state in Git'], 1, 'Terraform maps code to resources through state; Bicep deploys through ARM directly.'],
        ['One main.bicep serves dev and prod. What differs between them?', ['The template', 'The parameter files', 'The API versions', 'The resource types'], 1, 'Same template, different parameters per environment.'],
      ],
      keywords: ['Infrastructure as Code', 'ARM template', 'Bicep', 'bicepparam', 'module', 'what-if', 'deployment stacks', 'Terraform', 'state file', 'remote backend', 'drift', 'Azure Verified Modules'],
      docs: ['What is Bicep', 'Bicep what-if', 'Terraform on Azure'],
    },
  ]);
})(window.SD);
