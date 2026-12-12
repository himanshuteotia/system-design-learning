// Azure module 6 — Deploying code, part 1: the landscape, Azure DevOps, YAML pipelines.
(function (SD) {
  'use strict';
  const R = SD.dv.R;

  SD.dv.add([
    // ------------------------------------------------------------------
    {
      id: 'az-deploy-options', mod: 'deploy', e: '🛤️', level: 1, mins: 12,
      title: 'How code gets to Azure: from right-click deploy to CI/CD',
      sub: 'Every route ends on the same services — they differ in how repeatable and safe they are.',
      plain: [
        'Getting code onto Azure ranges from “right-click → Deploy” to fully automated pipelines. They all end the same way — files or an image land on App Service, Functions, Container Apps or AKS — but they differ hugely in how <b>repeatable, reviewable and safe</b> they are.',
        'The DevOps target is <b>CI/CD</b>. Every commit is built and tested automatically (<b>Continuous Integration</b>), producing one versioned <b>artifact</b> that is promoted through dev → test → prod with automatic checks and human approvals where needed (<b>Continuous Delivery / Deployment</b>). On Azure the two main engines are <b>Azure Pipelines</b> (part of Azure DevOps) and <b>GitHub Actions</b>.',
      ],
      analogy: { e: '🎂', t: 'A bakery. Hand-making each cake when ordered (manual deploys) works until there are 50 orders a day. A production line (CI/CD) mixes, bakes, checks and boxes every cake the same way — and a quality inspector signs off before anything leaves the shop (the approval gate).' },
      d: { type: 'widget', id: 'pipeline' },
      dTry: 'run the pipeline once normally. Then break a unit test and run it again. Then run it and reject the prod approval.',
      points: [
        '<b>Manual routes</b> (fine for learning): VS Code / Visual Studio “Deploy”, <code>az webapp up</code>, zip deploy, Portal upload. Not repeatable, no audit trail, no tests.',
        '<b>Deployment Center</b> on App Service, Functions and Container Apps can generate a GitHub Actions workflow for you — a good way to bootstrap a pipeline that you then own in Git.',
        '<b>CI</b> = on every push / pull request: restore, build, lint, unit test, scan, then publish an <b>artifact</b> (a zip, a container image, templates). Fail fast — broken code never moves on.',
        '<b>CD</b> = take that exact artifact and deploy it to each environment in turn, smoke-test after each, and require approval before prod. <b>Build once, deploy many</b>: never rebuild per environment.',
        '<b>Environments differ only by configuration</b> — app settings, Key Vault contents, IaC parameters — never by code.',
        '<b>Infrastructure is code too</b>: the same pipeline (or a sibling) deploys Bicep/Terraform, so the app and the infrastructure it needs change together.',
        '<b>Push vs pull</b>: classic pipelines <i>push</i> to the target. GitOps tools (Flux, Argo CD — AKS offers a Flux extension) <i>pull</i> the desired state from Git into the cluster.',
      ],
      compare: {
        cols: ['Manual', 'Azure Pipelines', 'GitHub Actions', 'GitOps (Flux / Argo CD)'],
        rows: [
          ['Repeatable', '❌', '✅', '✅', '✅'],
          ['Defined in', 'Someone’s memory', '<code>azure-pipelines.yml</code> in any Git repo', '<code>.github/workflows/*.yml</code> on GitHub', 'Manifests in Git'],
          ['Approvals & gates', '❌', 'Environments with approvals and checks', 'Environments with required reviewers, wait timers', 'Pull request reviews'],
          ['Best fit', 'Learning, prototypes', 'Enterprises using Azure DevOps Boards / Repos / Test Plans', 'Teams whose code lives on GitHub', 'Kubernetes (AKS)'],
        ],
      },
      gotchas: [
        'Rebuilding per environment (“the prod build”). What you tested isn’t what you shipped. Build once and promote the artifact.',
        'Secrets in pipeline YAML or printed in logs. Use OIDC service connections and Key Vault, and mark secret variables as secret.',
        'A pipeline that deploys but never checks. Add a smoke test (hit <code>/health</code>, call a couple of APIs) after each deploy and fail the stage if it breaks.',
      ],
      quiz: [
        ['What does “build once, deploy many” mean?', ['Deploy once a year', 'Create one artifact in CI and promote that same artifact through every environment', 'Build separately for each environment', 'Deploy many apps together'], 1, 'The bits you tested are exactly the bits that reach prod.'],
        ['What should differ between dev and prod?', ['The source code', 'Configuration (settings, secrets, sizes)', 'The build tool', 'Nothing'], 1, 'Same code and artifact; different configuration.'],
        ['A unit test fails in the pipeline. What should happen?', ['Deploy anyway, fix later', 'The build stage fails and nothing deploys', 'Only prod is skipped', 'Retry until green'], 1, 'Fail fast — broken code never leaves CI.'],
      ],
      keywords: ['CI/CD', 'continuous integration', 'continuous delivery', 'artifact', 'build once deploy many', 'environment', 'smoke test', 'GitOps'],
      docs: ['What is DevOps', 'Deployment best practices for App Service'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-devops', mod: 'deploy', e: '🏢', level: 2, mins: 14,
      title: 'Azure DevOps tour: Boards, Repos, Pipelines, agents & service connections',
      sub: 'Microsoft’s DevOps platform — and the two things every deploy needs: an agent and a way in.',
      plain: [
        '<b>Azure DevOps</b> (dev.azure.com) is Microsoft’s all-in-one DevOps platform — separate from the Azure cloud itself, though it deploys to it beautifully. It has five services: <b>Boards</b> (work items, sprints), <b>Repos</b> (Git), <b>Pipelines</b> (CI/CD), <b>Test Plans</b> (manual and exploratory testing) and <b>Artifacts</b> (package feeds for npm, NuGet, Maven, Python).',
        'Use them together or mix and match — code on GitHub with Azure Pipelines, say. To deploy to Azure, a pipeline needs two things: an <b>agent</b> to run the steps, and a <b>service connection</b> that lets it sign in to your subscription.',
      ],
      analogy: { e: '🏭', t: 'A company campus. Boards is the planning room, Repos the library, Pipelines the factory floor, Test Plans the QA lab, Artifacts the parts warehouse. The service connection is the factory’s visitor pass into the customer’s site (your Azure subscription).' },
      d: {
        type: 'flow', w: 900, h: 360,
        nodes: {
          boards: { x: 100, y: 70, e: '📋', l: 'Boards' }, dev: { x: 100, y: 290, e: '👩‍💻', l: 'Developer' },
          repos: { x: 290, y: 180, e: '📚', l: 'Repos' }, pipes: { x: 480, y: 180, e: '🔁', l: 'Pipelines' },
          agent: { x: 660, y: 80, e: '🤖', l: 'Agent' }, sc: { x: 660, y: 290, e: '🔌', l: 'Service conn.', w: 130 },
          azure: { x: 835, y: 185, e: '☁️', l: 'Azure', w: 100 },
        },
        edges: [['boards', 'repos', 'AB#123', true], ['dev', 'repos', 'push'], ['repos', 'pipes', 'trigger'], ['pipes', 'agent'], ['agent', 'sc'], ['sc', 'azure', 'OIDC']],
        steps: [
          { t: 'Work starts in <b>Boards</b> as a work item (story #123). Commits and PRs mention <code>AB#123</code>, so you can trace a feature from idea to production.', hl: ['boards'], path: ['boards', 'repos'] },
          { t: 'Code is pushed to <b>Repos</b> (or GitHub). <b>Branch policies</b> on main require a pull request, reviewers, linked work items and a green build before merge.', hl: ['repos'], path: ['dev', 'repos'], label: 'PR' },
          { t: 'The merge triggers <b>Pipelines</b>, which reads <code>azure-pipelines.yml</code> from the repo.', hl: ['pipes'], path: ['repos', 'pipes'] },
          { t: 'An <b>agent</b> runs the jobs: <i>Microsoft-hosted</i> (a fresh VM per run — Ubuntu, Windows or macOS) or <i>self-hosted</i> (your own VM / scale set / container — needed to reach private networks).', hl: ['agent'], path: ['pipes', 'agent'] },
          { t: 'Deploy steps sign in through a <b>service connection</b> — Azure Resource Manager with <b>workload identity federation</b> (no secret), scoped to the right subscription or resource group.', hl: ['sc', 'azure'], path: ['agent', 'sc', 'azure'], label: 'token' },
          { t: 'Before prod, the target <b>environment</b> holds the run for its <b>approvals and checks</b> — approvers, business hours, branch control, even “no active alerts in Azure Monitor”.', hl: ['pipes'] },
        ],
      },
      points: [
        '<b>Organisation → projects</b>: an organisation (<code>dev.azure.com/contoso</code>) contains projects; each project has its own boards, repos, pipelines and permissions. Connect the organisation to your Entra tenant so people sign in with work accounts.',
        '<b>Licensing</b>: a free tier covers a few Basic users and limited Microsoft-hosted pipeline time (new organisations may need to request the free grant); Stakeholder access to Boards is free. Buy parallel jobs as you grow.',
        '<b>Agents</b>: Microsoft-hosted agents are clean and maintenance-free (images like <code>ubuntu-latest</code>). Self-hosted agents — or <b>Managed DevOps Pools</b> — run inside your VNet, so they can reach private endpoints.',
        '<b>Service connections</b>: create “Azure Resource Manager → Workload identity federation” connections, one per environment, scoped to a resource group or subscription with only the roles needed. Restrict which pipelines may use the prod one.',
        '<b>Environments</b>: named targets (dev, staging, prod) with deployment history and <b>approvals & checks</b>. A deployment job targeting <code>prod</code> waits until every check passes.',
        '<b>Library</b>: <b>variable groups</b> share variables across pipelines and can be linked to Key Vault; <b>secure files</b> hold certificates and keystores.',
        '<b>Repos & Artifacts</b>: Git with pull requests, branch policies and build validation; private package feeds with upstream sources (npmjs, NuGet.org) so builds stay reproducible.',
      ],
      code: [
        { t: 'Drive Azure DevOps from the CLI', c: R`
az extension add --name azure-devops
az devops configure --defaults organization=https://dev.azure.com/contoso project=shop

az repos list -o table
az pipelines list -o table
az pipelines run --name shop-api-ci --branch main
az boards work-item create --title "Add health endpoint" --type "User Story"` },
      ],
      lab: {
        goal: 'Set up an Azure DevOps project that can deploy to your subscription — without a single stored secret.',
        cost: 'Free tier.',
        steps: [
          'Go to <b>dev.azure.com</b>, sign in, and create an organisation (choose a region near you).',
          'Create a private project named <code>shop</code>.',
          'Push the hello-azure app from the App Service lab into <b>Repos</b> (Repos → Files shows the <code>git remote add</code> command).',
          '<b>Project settings → Service connections → New → Azure Resource Manager → Workload identity federation (automatic)</b>. Choose your subscription and resource group <code>rg-appsvc-lab</code>; name it <code>sc-azure-dev</code>.',
          'See what it created: Portal → Microsoft Entra ID → <b>App registrations</b> → the new app → <b>Certificates & secrets → Federated credentials</b>. No client secret — just a trust for your DevOps organisation.',
          '<b>Pipelines → Environments → New environment</b> <code>prod</code> → ⋯ → <b>Approvals and checks</b> → add yourself as an approver.',
          '<b>Repos → Branches → main → Branch policies</b>: require at least one reviewer. (You’ll add build validation after creating the pipeline in the next lesson.)',
        ],
      },
      gotchas: [
        'One service connection with Owner on the whole subscription, usable by every pipeline. Scope it to a resource group, give the least role, and limit which pipelines can use it.',
        'Microsoft-hosted agents can’t reach resources behind private endpoints. Use self-hosted agents or Managed DevOps Pools inside the VNet.',
        'Building new work with Classic (UI) release pipelines. Use YAML — it lives in Git, is reviewed in PRs, and gets the new features.',
      ],
      quiz: [
        ['Which Azure DevOps service runs CI/CD?', ['Boards', 'Repos', 'Pipelines', 'Artifacts'], 2, 'Pipelines builds, tests and deploys.'],
        ['How should an Azure Pipeline authenticate to Azure?', ['Someone’s password', 'A service connection using workload identity federation', 'A storage account key', 'It doesn’t need to'], 1, 'Federation swaps a short-lived token — no secret to leak or rotate.'],
        ['The pipeline must deploy to an App Service reachable only via a private endpoint. Which agent?', ['Microsoft-hosted ubuntu-latest', 'A self-hosted agent (or Managed DevOps Pool) inside the VNet', 'No agent needed', 'A macOS agent'], 1, 'The agent needs network line-of-sight to private resources.'],
      ],
      keywords: ['Azure DevOps', 'organisation', 'project', 'Boards', 'Repos', 'Pipelines', 'Test Plans', 'Artifacts', 'agent', 'Managed DevOps Pools', 'service connection', 'workload identity federation', 'environment', 'approvals and checks', 'variable group'],
      docs: ['What is Azure DevOps', 'Connect to Azure with an Azure Resource Manager service connection'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-yaml-pipeline', mod: 'deploy', e: '📜', level: 2, mins: 20,
      title: 'Write a YAML pipeline: build, test, deploy to dev and prod',
      sub: 'Trigger → stages → jobs → steps, with an approval and a zero-downtime swap.',
      plain: [
        'An Azure Pipeline is a YAML file in your repo (<code>azure-pipelines.yml</code>). Its shape never changes: a <b>trigger</b> (when to run), then <b>stages</b> (big phases like Build, Dev, Prod), each containing <b>jobs</b> (each runs on one agent), each containing <b>steps</b> (scripts or prebuilt <b>tasks</b>).',
        'The pattern below is what most teams use: a Build stage creates and tests one artifact; Deploy stages pick up that artifact and push it to each environment, with an approval before prod and a slot swap for zero downtime.',
      ],
      analogy: { e: '📖', t: 'A recipe card. <i>Trigger</i> = “make this whenever an order comes in”. <i>Stages</i> = prep, cook, plate. <i>Jobs</i> = each chef’s station. <i>Steps</i> = the individual instructions on the card.' },
      d: {
        type: 'flow', w: 900, h: 340,
        nodes: {
          trig: { x: 85, y: 190, e: '⚡', l: 'trigger: main', w: 130 },
          build: { x: 270, y: 190, e: '🔨', l: 'Stage: Build', w: 130 },
          art: { x: 460, y: 70, e: '📦', l: 'artifact: drop', w: 140 },
          dev: { x: 460, y: 190, e: '🧪', l: 'Stage: Dev', w: 120 },
          gate: { x: 650, y: 70, e: '🛂', l: 'Approval', w: 120 },
          prod: { x: 650, y: 190, e: '🚀', l: 'Stage: Prod', w: 130 },
          swap: { x: 830, y: 190, e: '🔁', l: 'Slot swap', w: 110 },
        },
        edges: [['trig', 'build'], ['build', 'art', 'publish'], ['build', 'dev'], ['art', 'dev', 'download', true], ['dev', 'prod'], ['gate', 'prod', '', true], ['prod', 'swap']],
        steps: [
          { t: '<code>trigger: main</code> and <code>pr: [main]</code>: run on every push to main and on every PR targeting it (PR runs stop after Build).', hl: ['trig'] },
          { t: '<b>Build</b> stage — one job on <code>ubuntu-latest</code>: install, build, run tests, zip the app and publish it as the <code>drop</code> artifact.', hl: ['build', 'art'], path: ['trig', 'build', 'art'], label: 'zip' },
          { t: '<b>Dev</b> stage (<code>dependsOn: Build</code>). A <b>deployment job</b> targets the <code>dev</code> environment; the artifact downloads automatically and <code>AzureWebApp@1</code> deploys it through the <code>sc-azure-dev</code> service connection. A smoke test hits <code>/health</code>.', hl: ['dev'], path: ['art', 'dev'], label: 'drop' },
          { t: '<b>Prod</b> stage runs only for main (<code>condition</code>) and targets the <code>prod</code> environment, whose <b>approval check</b> pauses the run until someone approves.', hl: ['gate', 'prod'], path: ['dev', 'prod'] },
          { t: 'Prod deploys to the <b>staging slot</b>, smoke-tests it, then <b>swaps</b> it into production. Rollback = swap back.', hl: ['swap'], path: ['prod', 'swap'], label: '✓' },
        ],
      },
      code: [
        { t: 'azure-pipelines.yml — Node.js app → App Service: dev → approval → prod with slot swap', lang: 'yaml', c: R`
trigger:
  branches:
    include: [main]
pr:
  branches:
    include: [main]

variables:
  nodeVersion: '22.x'
  artifactName: drop

stages:
- stage: Build
  jobs:
  - job: build
    pool:
      vmImage: ubuntu-latest
    steps:
    - task: NodeTool@0
      inputs:
        versionSpec: $(nodeVersion)
    - script: |
        npm ci
        npm run build --if-present
        npm test
      displayName: Install, build, test
    - task: ArchiveFiles@2
      inputs:
        rootFolderOrFile: $(System.DefaultWorkingDirectory)
        includeRootFolder: false
        archiveFile: $(Build.ArtifactStagingDirectory)/app.zip
    - publish: $(Build.ArtifactStagingDirectory)/app.zip
      artifact: $(artifactName)

- stage: Dev
  dependsOn: Build
  condition: and(succeeded(), ne(variables['Build.Reason'], 'PullRequest'))
  jobs:
  - deployment: deploy_dev
    environment: dev
    pool:
      vmImage: ubuntu-latest
    strategy:
      runOnce:
        deploy:
          steps:
          - task: AzureWebApp@1
            inputs:
              azureSubscription: sc-azure-dev
              appType: webAppLinux
              appName: app-shop-dev-01
              package: $(Pipeline.Workspace)/$(artifactName)/app.zip
          - script: curl --fail --retry 5 --retry-delay 10 https://app-shop-dev-01.azurewebsites.net/health
            displayName: Smoke test

- stage: Prod
  dependsOn: Dev
  condition: and(succeeded(), eq(variables['Build.SourceBranch'], 'refs/heads/main'))
  jobs:
  - deployment: deploy_prod
    environment: prod            # approvals & checks are configured on this environment
    pool:
      vmImage: ubuntu-latest
    strategy:
      runOnce:
        deploy:
          steps:
          - task: AzureWebApp@1
            inputs:
              azureSubscription: sc-azure-prod
              appType: webAppLinux
              appName: app-shop-prod-01
              deployToSlotOrASE: true
              resourceGroupName: rg-shop-app-prod
              slotName: staging
              package: $(Pipeline.Workspace)/$(artifactName)/app.zip
          - script: curl --fail --retry 5 --retry-delay 10 https://app-shop-prod-01-staging.azurewebsites.net/health
            displayName: Smoke test the staging slot
          - task: AzureAppServiceManage@0
            inputs:
              azureSubscription: sc-azure-prod
              Action: Swap Slots
              WebAppName: app-shop-prod-01
              ResourceGroupName: rg-shop-app-prod
              SourceSlot: staging` },
        { t: 'The same idea for containers: build in ACR → update Container Apps', lang: 'yaml', c: R`
variables:
  acr: crshopdev01
  image: shop-api
  tag: $(Build.SourceVersion)      # the commit SHA: immutable and traceable

stages:
- stage: Build
  jobs:
  - job: image
    pool:
      vmImage: ubuntu-latest
    steps:
    - task: AzureCLI@2
      displayName: Build & push in ACR
      inputs:
        azureSubscription: sc-azure-dev
        scriptType: bash
        scriptLocation: inlineScript
        inlineScript: az acr build --registry $(acr) --image $(image):$(tag) .

- stage: Dev
  dependsOn: Build
  jobs:
  - deployment: deploy
    environment: dev
    pool:
      vmImage: ubuntu-latest
    strategy:
      runOnce:
        deploy:
          steps:
          - task: AzureCLI@2
            inputs:
              azureSubscription: sc-azure-dev
              scriptType: bash
              scriptLocation: inlineScript
              inlineScript: |
                az containerapp update -g rg-shop-app-dev -n ca-shop-api \
                  --image $(acr).azurecr.io/$(image):$(tag)` },
        { t: 'Reuse with templates — one deploy definition for every environment', lang: 'yaml', c: R`
# templates/deploy-webapp.yml
parameters:
- name: env
  type: string
- name: serviceConnection
  type: string
- name: appName
  type: string

jobs:
- deployment: deploy_$\{{ parameters.env }}
  environment: $\{{ parameters.env }}
  pool:
    vmImage: ubuntu-latest
  strategy:
    runOnce:
      deploy:
        steps:
        - task: AzureWebApp@1
          inputs:
            azureSubscription: $\{{ parameters.serviceConnection }}
            appType: webAppLinux
            appName: $\{{ parameters.appName }}
            package: $(Pipeline.Workspace)/drop/app.zip

# azure-pipelines.yml (excerpt)
- stage: Test
  jobs:
  - template: templates/deploy-webapp.yml
    parameters: { env: test, serviceConnection: sc-azure-test, appName: app-shop-test-01 }` },
      ],
      points: [
        '<b>Triggers</b>: <code>trigger</code> (CI on push), <code>pr</code> (validate pull requests — on Azure Repos use a branch-policy build instead), <code>schedules</code> (cron), and <code>resources.pipelines</code> (run after another pipeline).',
        '<b>Stages → jobs → steps</b>: stages run in sequence by default (<code>dependsOn</code> changes that); jobs in a stage can run in parallel on separate agents; steps in a job share one agent and its file system.',
        '<b>Tasks</b> are prebuilt steps — <code>AzureWebApp@1</code>, <code>AzureCLI@2</code>, <code>AzureResourceManagerTemplateDeployment@3</code>, <code>Docker@2</code>, <code>KubernetesManifest@1</code>. The <code>@N</code> is the major version; pin it.',
        '<b>Deployment jobs</b> target an <b>environment</b>: they record history, honour approvals/checks, and download artifacts to <code>$(Pipeline.Workspace)</code> automatically. Strategies: <code>runOnce</code>, <code>rolling</code>, <code>canary</code>.',
        '<b>Variables</b>: inline, variable groups (optionally linked to Key Vault) and secret variables (masked in logs). Predefined ones such as <code>$(Build.SourceVersion)</code> (commit SHA) and <code>$(Build.BuildId)</code> are handy for versioning.',
        '<b>Conditions</b> like <code>and(succeeded(), eq(variables[&#39;Build.SourceBranch&#39;], &#39;refs/heads/main&#39;))</code> stop PRs and feature branches deploying to prod.',
        '<b>Templates</b> (<code>template:</code> + <code>parameters</code>) remove copy-paste between stages and repos; a shared template repo is how platform teams standardise pipelines.',
      ],
      lab: {
        goal: 'Create your first YAML pipeline that builds the hello app and deploys it to App Service, with an approval before “prod”.',
        cost: 'Free-tier pipeline minutes; the B1 app from earlier.',
        steps: [
          'You need the <code>shop</code> project, the <code>sc-azure-dev</code> service connection and the <code>prod</code> environment with an approval — all from the previous lab.',
          { t: 'Add a tiny test using Node’s built-in runner:', code: R`
mkdir -p test
cat > test/app.test.js <<'EOF'
const test = require("node:test");
const assert = require("node:assert");
test("maths still works", () => assert.strictEqual(1 + 1, 2));
EOF
npm pkg set scripts.test="node --test"` },
          'Create <code>azure-pipelines.yml</code> from the first example. Use your <code>app-hello-&lt;you&gt;</code> name in both stages and <code>sc-azure-dev</code> for both. Delete the slot inputs and the swap task (B1 has no slots) and adjust the smoke-test URLs.',
          'Commit and push. Then <b>Pipelines → New pipeline → Azure Repos Git → shop → Existing Azure Pipelines YAML file</b> → select it → <b>Run</b>.',
          'The first run asks you to <b>permit</b> the pipeline to use the service connection and environments — that’s a security feature. Approve, then watch Build → Dev. When Prod pauses, <b>Approve</b> it and check the site.',
          'Change the test to <code>1 + 1, 3</code>, push, and confirm that nothing deploys. Fix it and push again.',
          'Open <b>Environments → prod</b>: every deployment, its commit and who approved it.',
          'Go back to <b>Branch policies</b> on main and add this pipeline as <b>build validation</b> — PRs now can’t merge unless it passes.',
        ],
      },
      gotchas: [
        'YAML indentation — the #1 pipeline bug. Use the pipeline editor’s <b>Validate</b> or the VS Code Azure Pipelines extension.',
        'Missing <code>condition</code>s, so a PR build deploys to prod. Gate deploy stages on branch and build reason.',
        '<code>ubuntu-latest</code> and unpinned tools move forward under you. Pin versions where stability matters.',
        'Slow, strictly sequential pipelines. Cache dependencies (<code>Cache@2</code>) and run independent jobs in parallel.',
      ],
      quiz: [
        ['What’s the hierarchy in a YAML pipeline?', ['Steps → jobs → stages', 'Stages → jobs → steps', 'Jobs → stages → tasks', 'Tasks → pipelines → stages'], 1, 'A pipeline has stages; stages have jobs; jobs have steps.'],
        ['What makes a job a “deployment job”?', ['It runs on Windows', 'It targets an environment, records history and respects approvals and checks', 'It has no steps', 'It runs only at night'], 1, '<code>deployment:</code> + <code>environment:</code> gives approvals, history and strategies.'],
        ['Where do you configure a manual approval before prod?', ['In the Dockerfile', 'On the prod environment’s Approvals and checks', 'In Boards', 'In the storage account'], 1, 'Checks live on the environment (or resource) being deployed to.'],
      ],
      keywords: ['azure-pipelines.yml', 'trigger', 'stage', 'job', 'step', 'task', 'deployment job', 'environment', 'artifact', 'condition', 'template', 'variable group', 'AzureWebApp@1', 'AzureCLI@2'],
      docs: ['YAML pipeline schema', 'Deployment jobs', 'Approvals and checks'],
    },
  ]);
})(window.SD);
