// Azure module 3 — Compute: where your code runs.
(function (SD) {
  'use strict';
  const R = SD.dv.R;

  SD.dv.add([
    // ------------------------------------------------------------------
    {
      id: 'az-compute', mod: 'compute', e: '🧭', level: 1, mins: 10,
      title: 'Choosing where your code runs',
      sub: 'From whole servers to pay-per-event functions — and how to pick.',
      plain: [
        'Azure offers a ladder of compute options. At the bottom, <b>Virtual Machines</b> give you a whole server. Climb up and Azure takes more work off you: <b>App Service</b> runs web apps from your code, <b>Container Apps</b> runs containers with no cluster to manage, <b>AKS</b> gives you managed Kubernetes, and <b>Functions</b> runs small pieces of code only when an event arrives.',
        'There’s no single best option. Choose by how much control you need, how the app is packaged, what the traffic looks like and what your team knows. Most teams end up using two or three — e.g. Container Apps or App Service for APIs, Functions for event glue, and a VM for the odd legacy system.',
      ],
      analogy: { e: '🚚', t: 'Moving goods across town. Buy a truck (VM): total control, you service it. Lease a serviced truck (App Service). Hand boxes to a delivery fleet (Container Apps). Run your own depot of trucks (AKS). Or pay a courier per parcel (Functions).' },
      d: { type: 'widget', id: 'compute-picker' },
      compare: {
        cols: ['VMs', 'App Service', 'Functions', 'Container Apps', 'AKS'],
        rows: [
          ['You deploy', 'An OS + whatever you install', 'Code or a container', 'Functions (code)', 'Container images', 'Images + Kubernetes manifests / Helm'],
          ['Scaling', 'Scale Sets + autoscale', 'More instances (manual / auto)', 'Automatic, per event', 'Automatic: HTTP, CPU, queues (KEDA)', 'Pod + node autoscalers you configure'],
          ['Scale to zero', '❌', '❌', '✅ serverless plans', '✅', '❌ system nodes stay'],
          ['Ops effort', 'High', 'Low', 'Lowest', 'Low', 'High'],
          ['Great for', 'Legacy, special OS needs', 'Web apps & APIs', 'Event glue, schedules', 'Microservices, APIs, workers, jobs', 'Large platforms, full k8s ecosystem'],
        ],
      },
      points: [
        '<b>Start high, step down only when forced</b>: default to the most managed option that fits. Every step down the ladder adds patching, scaling and security work.',
        '<b>Packaging matters</b>: containers keep your options open — the same image runs on App Service, Container Apps, AKS or a VM.',
        '<b>Traffic shape</b>: spiky or idle most of the day → scale-to-zero options (Functions, Container Apps). Steady heavy traffic → dedicated instances can be cheaper.',
        '<b>Team skills</b>: Kubernetes is powerful but a real operational commitment (upgrades, networking, security). Don’t pick AKS for one small API.',
        '<b>Special cases</b>: Azure Batch for large parallel compute, GPU VMs (N-series) for ML, Azure Virtual Desktop for desktops, Container Apps jobs or ACI for one-off containers.',
      ],
      gotchas: [
        'Choosing AKS because it’s popular, then spending more time on the cluster than on the product.',
        'Using Functions for heavy, always-busy, long-running work — a dedicated plan or Container Apps is often simpler and cheaper.',
        'Forgetting that an App Service plan bills for its instances even when no app is busy.',
      ],
      quiz: [
        ['A small Python API, steady traffic, nobody knows Kubernetes. Best start?', ['AKS', 'App Service or Container Apps', 'A hand-built VM', 'Azure Batch'], 1, 'Managed hosting gets you running with the least operations work.'],
        ['Which can scale to zero when idle?', ['VMs and AKS', 'Functions (serverless plans) and Container Apps', 'App Service Basic', 'None of them'], 1, 'Serverless options bill (almost) nothing when idle.'],
        ['Why is a container image a flexible packaging choice?', ['Containers are always faster than VMs', 'The same image runs on App Service, Container Apps, AKS or a VM', 'They need no registry', 'They remove all security work'], 1, 'Build once, run on many hosts.'],
      ],
      keywords: ['IaaS vs PaaS', 'App Service', 'Functions', 'Container Apps', 'AKS', 'scale to zero', 'compute decision tree'],
      docs: ['Choose an Azure compute service'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-vm', mod: 'compute', e: '🖥️', level: 1, mins: 15,
      title: 'Virtual Machines & Scale Sets',
      sub: 'A whole server in the cloud — most control, most responsibility.',
      plain: [
        'A <b>virtual machine</b> is a full computer in Azure: pick an OS image (Ubuntu, Windows Server…), a <b>size</b> (CPU and RAM), <b>disks</b> and a <b>network</b>, and you get a server you can SSH or RDP into. It’s the most flexible option — and the most work, because the OS and everything on it is yours to patch, secure and back up.',
        'When you need many identical VMs that grow and shrink with load, use a <b>Virtual Machine Scale Set (VMSS)</b>: one definition, many instances, autoscale rules and rolling upgrades.',
      ],
      analogy: { e: '🏠', t: 'Renting an unfurnished flat. Walls, power and water are provided (hardware, hypervisor), but you furnish, clean and lock it yourself (OS, software, patches, firewall).' },
      d: {
        type: 'flow', w: 900, h: 360,
        nodes: {
          osdisk: { x: 160, y: 90, e: '💽', l: 'OS disk' }, datadisk: { x: 160, y: 280, e: '💾', l: 'Data disk' },
          vm: { x: 390, y: 185, e: '🖥️', l: 'VM (size, image)', w: 150 }, nic: { x: 610, y: 185, e: '🔌', l: 'NIC' },
          subnet: { x: 810, y: 100, e: '🧩', l: 'Subnet + NSG', w: 130 }, pip: { x: 610, y: 320, e: '🌍', l: 'Public IP' }, bastion: { x: 810, y: 290, e: '🛡️', l: 'Bastion' },
        },
        edges: [['vm', 'osdisk'], ['vm', 'datadisk'], ['vm', 'nic'], ['nic', 'subnet'], ['nic', 'pip', 'avoid', true], ['bastion', 'subnet', 'SSH/RDP']],
        steps: [
          { t: 'A “VM” is really several resources working together. The <b>VM</b> resource holds the size (vCPU/RAM) and the image it was built from.', hl: ['vm'] },
          { t: 'The <b>OS disk</b> is a managed disk holding the operating system. Choose a type for performance: Standard HDD, Standard SSD, Premium SSD, Premium SSD v2 or Ultra.', hl: ['osdisk'], path: ['vm', 'osdisk'] },
          { t: '<b>Data disks</b> keep your data separate, so you can resize, snapshot or move them independently. (A <i>temporary</i> disk, if the size has one, is wiped on redeploy — never keep data there.)', hl: ['datadisk'], path: ['vm', 'datadisk'] },
          { t: 'The <b>network interface</b> plugs the VM into a <b>subnet</b> of a virtual network with a private IP. An <b>NSG</b> on the subnet or NIC filters traffic.', hl: ['nic', 'subnet'], path: ['vm', 'nic', 'subnet'] },
          { t: 'A <b>public IP</b> makes the VM reachable from the internet. Avoid it for admin access — open SSH/RDP ports get brute-forced within minutes.', bad: ['pip'], path: ['nic', 'pip'] },
          { t: 'Use <b>Azure Bastion</b> instead: SSH/RDP through the Portal or CLI over TLS, with no public IP on the VM at all.', hl: ['bastion', 'vm'], path: ['bastion', 'subnet', 'nic', 'vm'], label: 'ssh' },
        ],
      },
      points: [
        '<b>Sizes</b> come in families: B (burstable, cheap for low average CPU), D (general purpose), E (memory), F (compute), L (storage), N (GPU), M (huge memory). The name encodes it: <code>Standard_D4s_v5</code> = D family, 4 vCPUs, <i>s</i> = premium-storage capable, generation 5.',
        '<b>Disks</b>: managed disks are replicated three times automatically. Pick the type by IOPS/throughput; protect data with <b>snapshots</b> or <b>Azure Backup</b>.',
        '<b>Images</b>: Marketplace images, or your own golden images in an <b>Azure Compute Gallery</b>, built repeatably with Packer or Azure VM Image Builder.',
        '<b>Configure at boot</b>: <b>cloud-init</b> (Linux) or the <b>Custom Script Extension</b> runs setup on first boot, so a VM can be rebuilt from code instead of by hand.',
        '<b>Operate</b>: <b>Azure Update Manager</b> schedules OS patches, the <b>Azure Monitor Agent</b> ships logs and metrics, <b>auto-shutdown</b> saves money on dev VMs.',
        '<b>Scale Sets</b>: one model, many instances, autoscale on CPU / queue length / schedule, spread across zones, rolling image upgrades. <i>Flexible</i> orchestration is the modern default.',
        '<b>Stopped ≠ deallocated</b>: shutting down from inside the OS leaves the VM <i>Stopped</i> — you still pay for compute. <b>Stop (deallocate)</b> from Azure to stop compute billing (disks still cost).',
      ],
      code: [
        { t: 'Create a Linux VM without a public IP, configured by cloud-init', c: R`
# cloud-init.yaml installs nginx on first boot
cat > cloud-init.yaml <<'EOF'
#cloud-config
package_upgrade: true
packages: [nginx]
EOF

az vm create \
  --resource-group rg-learn \
  --name vm-web-01 \
  --image Ubuntu2404 \
  --size Standard_B2s \
  --admin-username azureuser \
  --generate-ssh-keys \
  --public-ip-address "" \
  --custom-data cloud-init.yaml` },
        { t: 'Everyday VM operations', c: R`
az vm list -d -o table                        # -d adds power state + IPs
az vm deallocate -g rg-learn -n vm-web-01     # stop paying for compute
az vm start -g rg-learn -n vm-web-01
az vm resize -g rg-learn -n vm-web-01 --size Standard_D2s_v5
az vm auto-shutdown -g rg-learn -n vm-web-01 --time 1900   # daily, 19:00 UTC

# SSH privately through Bastion (needs a Bastion host in the VNet)
az network bastion ssh --name bas-hub --resource-group rg-net \
  --target-resource-id $(az vm show -g rg-learn -n vm-web-01 --query id -o tsv) \
  --auth-type ssh-key --username azureuser --ssh-key ~/.ssh/id_rsa` },
        { t: 'A zone-spread scale set with CPU autoscale', c: R`
az vmss create \
  --resource-group rg-learn --name vmss-web \
  --image Ubuntu2404 --vm-sku Standard_B2s \
  --instance-count 2 --zones 1 2 3 \
  --orchestration-mode Flexible \
  --admin-username azureuser --generate-ssh-keys

az monitor autoscale create -g rg-learn --resource vmss-web \
  --resource-type Microsoft.Compute/virtualMachineScaleSets \
  --name as-web --min-count 2 --max-count 10 --count 2

az monitor autoscale rule create -g rg-learn --autoscale-name as-web \
  --condition "Percentage CPU > 70 avg 5m" --scale out 2` },
      ],
      lab: {
        goal: 'Create a web-server VM, see everything it’s made of, and stop it costing money.',
        cost: 'A B2s VM costs a few cents per hour. Deallocate or delete it when you finish.',
        steps: [
          { t: 'Create a resource group:', code: 'az group create -n rg-vm-lab -l eastus2' },
          { t: 'Write a cloud-init file and create the VM (this lab uses a public IP so you can browse to it):', code: R`
printf '#cloud-config\npackages: [nginx]\n' > cloud-init.yaml
az vm create -g rg-vm-lab -n vm-lab --image Ubuntu2404 --size Standard_B2s \
  --admin-username azureuser --generate-ssh-keys --custom-data cloud-init.yaml
az vm open-port -g rg-vm-lab -n vm-lab --port 80` },
          'Copy <code>publicIpAddress</code> from the output and open <code>http://&lt;ip&gt;</code>. You should see the nginx welcome page (give cloud-init a minute).',
          { t: 'A VM is many resources — list them:', code: 'az resource list -g rg-vm-lab -o table' },
          'In the Portal open the VM → <b>Network settings</b>. Find the NSG rules: port 80 (you opened it) and SSH 22 — open to the whole internet. That is exactly why Bastion and just-in-time access exist.',
          { t: 'Deallocate it and check the power state:', code: 'az vm deallocate -g rg-vm-lab -n vm-lab\naz vm list -d -g rg-vm-lab -o table' },
        ],
        cleanup: 'az group delete -n rg-vm-lab --yes --no-wait',
      },
      gotchas: [
        'Shutting down from inside the OS: the VM shows <i>Stopped</i> but still bills compute. Use Stop in the Portal or <code>az vm deallocate</code>.',
        'SSH/RDP open to the internet. Bots find it within minutes. Use Bastion, just-in-time VM access, or at least restrict the source IP.',
        'Keeping data on the temporary disk (<code>/mnt</code> or <code>D:</code>) — it’s wiped on redeploy or resize.',
        'Hand-configured “pet” VMs nobody can rebuild. Script the setup (cloud-init, extensions, image builds) so any VM is replaceable.',
      ],
      quiz: [
        ['How do you stop paying for a VM’s compute but keep its disks?', ['Shut down from inside the OS', 'Deallocate it (Stop in the Portal / az vm deallocate)', 'Remove its public IP', 'Detach the NIC'], 1, 'Only a deallocated VM stops compute billing; disks are still charged.'],
        ['Safest way for admins to SSH into VMs that have no public IP?', ['Open 22 to 0.0.0.0/0', 'Azure Bastion', 'Email the private key around', 'FTP'], 1, 'Bastion brokers SSH/RDP over TLS with no public IP on the VM.'],
        ['You need 2–20 identical web VMs that grow with CPU load. Use…', ['20 separate VMs', 'A VM Scale Set with autoscale', 'An availability set', 'One huge VM'], 1, 'VMSS = one model, many instances, autoscale rules.'],
      ],
      keywords: ['VM size', 'managed disk', 'cloud-init', 'Compute Gallery', 'Bastion', 'deallocate', 'VM Scale Set', 'autoscale', 'Update Manager'],
      docs: ['Virtual machines in Azure', 'Virtual Machine Scale Sets overview'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-appservice', mod: 'compute', e: '🌐', level: 1, mins: 15,
      title: 'App Service: web apps without managing servers',
      sub: 'Push code, get an HTTPS URL — Azure runs the servers, patching and scaling.',
      plain: [
        '<b>Azure App Service</b> hosts web apps, REST APIs and mobile back ends. You bring code (.NET, Node.js, Python, Java, PHP) or a container; Azure provides the servers, OS patching, load balancing, TLS certificates, autoscale and deployment features.',
        'Keep two things straight: the <b>App Service plan</b> is the set of servers you pay for (their size and how many), and each <b>web app</b> runs on a plan. Several apps can share one plan — and therefore share its CPU and memory.',
      ],
      analogy: { e: '🏨', t: 'An App Service plan is a hotel floor you rent — a room size and a number of rooms. Each web app is a guest on that floor. Guests share the floor’s rooms, and you pay for the floor whether the guests are in or not.' },
      d: {
        type: 'flow', w: 900, h: 360,
        nodes: {
          users: { x: 90, y: 180, e: '👥', l: 'Users' },
          fe: { x: 290, y: 180, e: '⚖️', l: 'Front end (TLS)', w: 140 },
          i1: { x: 540, y: 70, e: '🖥️', l: 'Instance 1', w: 140 }, i2: { x: 540, y: 180, e: '🖥️', l: 'Instance 2', w: 140 }, i3: { x: 540, y: 290, e: '🖥️', l: 'Instance 3', w: 140, ghost: true },
          sql: { x: 800, y: 120, e: '🗄️', l: 'Azure SQL' }, kv: { x: 800, y: 260, e: '🔐', l: 'Key Vault' },
        },
        edges: [['users', 'fe'], ['fe', 'i1'], ['fe', 'i2'], ['fe', 'i3', '', true], ['i1', 'sql'], ['i2', 'sql'], ['i2', 'kv']],
        steps: [
          { t: 'A user opens <code>https://app-shop.azurewebsites.net</code> (or your custom domain). App Service’s <b>front end</b> terminates TLS — certificates can be free and auto-renewed.', hl: ['fe'], path: ['users', 'fe'] },
          { t: 'The request is load-balanced to one of the plan’s <b>instances</b>. Every app on the plan runs on every instance.', hl: ['i1'], path: ['users', 'fe', 'i1'] },
          { t: 'Traffic grows → <b>scale out</b>: autoscale adds Instance 3. No code change, no load balancer to set up.', hl: ['i3'], path: ['fe', 'i3'] },
          { t: 'Your code reads its config from <b>app settings</b> (environment variables). Secrets come from <b>Key Vault references</b>, fetched with the app’s managed identity.', hl: ['kv'], path: ['i2', 'kv'], label: 'secret' },
          { t: 'It talks to the database — ideally with the managed identity too, over a private connection via <b>VNet integration</b>.', hl: ['sql'], path: ['i1', 'sql'] },
        ],
      },
      points: [
        '<b>Plan tiers</b>: <i>Free / Shared</i> (learning only), <i>Basic</i> (dedicated, small, manual scale), <i>Standard</i> (autoscale, deployment slots, backups), <i>Premium v3/v4</i> (faster hardware, more slots, zone redundancy, automatic scaling), <i>Isolated v2</i> (an App Service Environment inside your own VNet).',
        '<b>Scale up vs scale out</b>: <i>up</i> = bigger instances (change tier/size); <i>out</i> = more instances (manual, rule-based autoscale, or automatic scaling on Premium).',
        '<b>Configuration</b>: <i>app settings</i> and <i>connection strings</i> become environment variables. Mark them as <b>deployment slot settings</b> when they differ per slot. Reference secrets with <code>@Microsoft.KeyVault(SecretUri=…)</code> instead of pasting values.',
        '<b>Deploying</b>: zip deploy (<code>az webapp deploy</code>), <code>az webapp up</code> for quick starts, GitHub Actions / Azure Pipelines, or a container image from a registry. Disable FTP.',
        '<b>Built in</b>: custom domains + free managed certificates, Easy Auth (Entra/social sign-in with no code), a <b>health check</b> path that pulls bad instances out of rotation, deployment slots, VNet integration (private outbound) and private endpoints (private inbound).',
        '<b>Always On</b> (Basic and up) keeps the app loaded so the first request after a quiet spell isn’t slow. Turn it on for APIs.',
      ],
      compare: {
        cols: ['Free / Basic', 'Standard', 'Premium v3 / v4', 'Isolated v2'],
        rows: [
          ['Autoscale', '❌ (Basic: manual scale out)', '✅ rules', '✅ rules + automatic', '✅'],
          ['Deployment slots', '❌', '✅', '✅ more', '✅'],
          ['Zone redundancy', '❌', '❌', '✅', '✅'],
          ['Use for', 'Learning, tiny internal tools', 'Most production apps', 'Busy or critical production', 'Strict isolation & compliance'],
        ],
      },
      code: [
        { t: 'From a folder of code to a live URL in one command', c: R`
cd my-node-app
az webapp up --name app-shop-dev-01 --resource-group rg-shop-app-dev \
  --runtime "NODE:22-lts" --sku B1 --location eastus2

# Which runtimes can I choose?
az webapp list-runtimes --os linux -o table` },
        { t: 'The explicit way (what pipelines and IaC do)', c: R`
az appservice plan create -g rg-shop-app-dev -n asp-shop-dev --sku P0v3 --is-linux
az webapp create -g rg-shop-app-dev -p asp-shop-dev -n app-shop-dev-01 --runtime "NODE:22-lts"

# Settings become environment variables
az webapp config appsettings set -g rg-shop-app-dev -n app-shop-dev-01 --settings \
  NODE_ENV=production \
  PAYMENT_KEY="@Microsoft.KeyVault(SecretUri=https://kv-shop-dev.vault.azure.net/secrets/PaymentKey/)"

# Security & reliability basics
az webapp update -g rg-shop-app-dev -n app-shop-dev-01 --https-only true
az webapp config set -g rg-shop-app-dev -n app-shop-dev-01 \
  --always-on true --ftps-state Disabled --min-tls-version 1.2 \
  --generic-configurations '{"healthCheckPath": "/health"}'

# Deploy a zip of your build, then watch the logs
az webapp deploy -g rg-shop-app-dev -n app-shop-dev-01 --src-path app.zip --type zip
az webapp log tail -g rg-shop-app-dev -n app-shop-dev-01` },
      ],
      lab: {
        goal: 'Deploy a tiny Node.js app to App Service, change its config without redeploying, and stream its logs.',
        cost: 'B1 costs a little per hour; delete the resource group afterwards.',
        steps: [
          { t: 'Create a tiny app:', code: R`
mkdir hello-azure && cd hello-azure
npm init -y
npm pkg set scripts.start="node server.js"
cat > server.js <<'EOF'
const http = require("http");
const port = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.end("Hello from Azure! env=" + (process.env.APP_ENV || "unset"));
}).listen(port);
EOF` },
          { t: 'Create a resource group and deploy (the app name must be globally unique):', code: R`
az group create -n rg-appsvc-lab -l eastus2
az webapp up --name app-hello-<yourname> --resource-group rg-appsvc-lab \
  --runtime "NODE:22-lts" --sku B1 --location eastus2` },
          'Open <code>https://app-hello-&lt;yourname&gt;.azurewebsites.net</code> — it says <i>env=unset</i>.',
          { t: 'Add an app setting (the app restarts with a new environment variable):', code: 'az webapp config appsettings set -g rg-appsvc-lab -n app-hello-<yourname> --settings APP_ENV=dev' },
          'Refresh: it now says <i>env=dev</i>. No redeploy — config lives outside the code. That’s how one build runs in dev, test and prod.',
          { t: 'Stream logs while you refresh the page:', code: 'az webapp log config -g rg-appsvc-lab -n app-hello-<yourname> --docker-container-logging filesystem\naz webapp log tail -g rg-appsvc-lab -n app-hello-<yourname>' },
          'In the Portal, explore the app’s <b>Deployment Center</b>, <b>Environment variables</b>, <b>Scale out</b> and <b>Diagnose and solve problems</b>.',
        ],
        cleanup: 'az group delete -n rg-appsvc-lab --yes --no-wait',
      },
      gotchas: [
        'Hard-coding the port. App Service tells your app which port to use (<code>PORT</code> for Node; <code>WEBSITES_PORT</code> tells it which port a custom container listens on). Get it wrong and the app “fails to start”.',
        'Many apps on one small plan: they share CPU and memory, so one noisy app slows all of them. Give critical apps their own plan.',
        'Secrets in plain app settings. Use Key Vault references plus a managed identity.',
        'Scaling out an app that keeps sessions or files on local disk. Use a shared store (Redis, Blob, database) so any instance can serve any user.',
      ],
      quiz: [
        ['What is an App Service plan?', ['A pricing PDF', 'The compute instances (size and count) your web apps run on', 'A deployment pipeline', 'A database'], 1, 'Apps run on a plan; you pay for the plan’s instances.'],
        ['Adding more instances during peak hours is…', ['Scaling up', 'Scaling out', 'Swapping slots', 'Changing region'], 1, 'Out = more instances; up = bigger instances.'],
        ['Best way to give an App Service app a database password?', ['Hard-code it', 'A plain app setting', 'A Key Vault reference — or better, a managed identity and no password', 'Commit a .env file'], 2, 'Key Vault references keep secrets out of config; managed identity removes them entirely.'],
      ],
      keywords: ['App Service plan', 'web app', 'scale up', 'scale out', 'app settings', 'Key Vault reference', 'Always On', 'health check', 'VNet integration', 'Easy Auth'],
      docs: ['App Service overview', 'App Service plans'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-functions', mod: 'compute', e: '⚡', level: 2, mins: 14,
      title: 'Azure Functions: serverless code that runs on events',
      sub: 'Write the reaction; Azure handles servers, scaling and waiting.',
      plain: [
        '<b>Azure Functions</b> runs small pieces of code in response to <b>triggers</b>: an HTTP request, a queue message, a new file in Blob Storage, a timer, an Event Grid event. You write the function; Azure starts instances when events arrive, scales them out, and on serverless plans scales back to zero when it’s quiet.',
        '<b>Bindings</b> connect inputs and outputs declaratively, so a function can read a queue message and write a database row with very little plumbing code. Functions are the glue of many Azure architectures.',
      ],
      analogy: { e: '🛎️', t: 'A doorbell. Nothing happens — and nothing costs anything — until someone rings (the trigger). Then someone answers (your function), does the job and goes back to waiting. Ten people ring at once? Ten people answer.' },
      d: {
        type: 'flow', w: 900, h: 360,
        nodes: {
          user: { x: 90, y: 180, e: '👤', l: 'User' },
          blob: { x: 290, y: 180, e: '🧺', l: 'uploads/', w: 120 },
          fn: { x: 520, y: 180, e: '⚡', l: 'ResizeImage()', w: 150 },
          out: { x: 780, y: 90, e: '🖼️', l: 'thumbnails/', w: 130 },
          q: { x: 780, y: 280, e: '📬', l: 'image-ready queue', w: 160 },
        },
        edges: [['user', 'blob', 'upload'], ['blob', 'fn', 'trigger'], ['fn', 'out', 'output'], ['fn', 'q', 'output']],
        steps: [
          { t: 'A user uploads a photo to the <code>uploads</code> container in Blob Storage.', hl: ['blob'], path: ['user', 'blob'], label: 'photo' },
          { t: 'The <b>blob trigger</b> fires. If no instance is running, Azure starts one (a <i>cold start</i> on serverless plans) and calls your function with the blob.', hl: ['fn'], path: ['blob', 'fn'], label: 'event' },
          { t: 'The function resizes the image and returns it — an <b>output binding</b> writes it to <code>thumbnails</code>. No storage SDK code needed.', hl: ['out'], path: ['fn', 'out'] },
          { t: 'A second output binding drops a message on the <code>image-ready</code> queue so another service can react — loose coupling.', hl: ['q'], path: ['fn', 'q'], label: 'msg' },
          { t: '500 uploads at once? The platform runs many instances in parallel, then scales back when the burst ends — to zero on Flex Consumption / Consumption.', hl: ['fn'] },
        ],
      },
      points: [
        '<b>Triggers</b> (exactly one per function): HTTP, Timer (CRON), Blob, Storage Queue, Service Bus, Event Grid, Event Hubs, Cosmos DB change feed, and more.',
        '<b>Bindings</b> (any number): declarative input/output to Storage, Cosmos DB, Service Bus, SQL, SignalR… your code just receives and returns plain objects.',
        '<b>Hosting plans</b>: <i>Flex Consumption</i> (the recommended serverless plan: per-execution billing, scale to zero, VNet support, optional always-ready instances), <i>Consumption</i> (classic serverless), <i>Premium</i> (pre-warmed instances, VNet, long runs), <i>Dedicated</i> (on an App Service plan), or Container Apps.',
        '<b>Cold start</b>: on scale-to-zero plans the first request after idle waits for an instance to start (from well under a second to several seconds). Use always-ready / pre-warmed instances when latency matters.',
        '<b>Durable Functions</b>: write long-running, stateful workflows — chaining, fan-out/fan-in, waiting for a human approval — as ordinary code; the framework checkpoints state for you.',
        '<b>Local dev</b>: Azure Functions Core Tools (<code>func</code>) runs functions on your laptop, with <b>Azurite</b> emulating Storage.',
        '<b>Design rules</b>: keep functions short, stateless and <b>idempotent</b> — triggers can deliver the same event more than once. Put a queue between bursts and slow downstream systems.',
      ],
      compare: {
        cols: ['Flex Consumption', 'Consumption', 'Premium', 'Dedicated'],
        rows: [
          ['Scale to zero', '✅', '✅', '❌ (at least 1 warm)', '❌'],
          ['Cold starts', 'Possible (always-ready option)', 'Yes', 'No — pre-warmed', 'No — Always On'],
          ['VNet integration', '✅', '❌', '✅', '✅'],
          ['Billing', 'Per execution + memory', 'Per execution + memory', 'Per instance, always on', 'The App Service plan'],
          ['Good for', 'Most new serverless apps', 'Existing apps', 'Low latency, steady heavy load', 'Using spare App Service capacity'],
        ],
      },
      code: [
        { t: 'Create and run a function locally (Node.js)', c: R`
npm install -g azure-functions-core-tools@4
func init fn-shop --worker-runtime node --language javascript
cd fn-shop
func new --name hello --template "HTTP trigger"
func start              # http://localhost:7071/api/hello` },
        { t: 'Create the Azure resources and publish', c: R`
az group create -n rg-fn-lab -l eastus2
az storage account create -g rg-fn-lab -n stfnlab<unique> --sku Standard_LRS
az functionapp create -g rg-fn-lab -n fn-shop-<unique> \
  --storage-account stfnlab<unique> \
  --flexconsumption-location eastus2 \
  --runtime node --runtime-version 22

func azure functionapp publish fn-shop-<unique>` },
        { t: 'A timer function with a queue output (Node.js v4 model)', lang: 'js', c: R`
const { app, output } = require("@azure/functions");

const queueOut = output.storageQueue({ queueName: "nightly-report", connection: "AzureWebJobsStorage" });

// Every day at 02:00 UTC (NCRONTAB: sec min hour day month weekday)
app.timer("nightlyReport", {
  schedule: "0 0 2 * * *",
  extraOutputs: [queueOut],
  handler: async (timer, context) => {
    context.extraOutputs.set(queueOut, { reportDate: new Date().toISOString() });
    context.log("Queued tonight's report");
  },
});` },
      ],
      gotchas: [
        'Long-running work on the Consumption plan hits the execution timeout (minutes). Use Durable Functions, Flex/Premium with a longer timeout, or Container Apps jobs.',
        'Non-idempotent handlers: a retry processes the same order twice. Check an ID before acting.',
        'A burst of hundreds of instances can flatten a small database. Limit concurrency or put a queue in between.',
        'Secrets in <code>local.settings.json</code> committed to Git. It’s git-ignored by default — keep it that way.',
      ],
      quiz: [
        ['How many triggers can one function have?', ['None', 'Exactly one', 'Up to five', 'Unlimited'], 1, 'One trigger starts it; bindings handle extra inputs and outputs.'],
        ['Which plan avoids cold starts with pre-warmed instances?', ['Consumption', 'Premium', 'Free', 'None can'], 1, 'Premium keeps warm instances ready (Flex Consumption offers always-ready instances too).'],
        ['Why should functions be idempotent?', ['Azure enforces a code style', 'The same event can be delivered more than once', 'It makes them cheaper', 'For logging'], 1, 'At-least-once delivery means duplicates happen; handle them safely.'],
      ],
      keywords: ['trigger', 'binding', 'Flex Consumption', 'Premium plan', 'cold start', 'Durable Functions', 'Core Tools', 'Azurite', 'idempotent'],
      docs: ['Azure Functions overview', 'Azure Functions hosting options'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-containers', mod: 'compute', e: '📦', level: 2, mins: 16,
      title: 'Containers on Azure: ACR, Container Apps & AKS',
      sub: 'Store images privately, then run them serverless or on full Kubernetes.',
      plain: [
        'A <b>container image</b> packages your app with everything it needs, so it behaves the same on a laptop and in the cloud. On Azure you keep images in <b>Azure Container Registry (ACR)</b> — a private Docker registry — and run them on the host that fits.',
        '<b>Azure Container Apps</b> is serverless containers: give it an image and it runs, scales (even to zero) and load-balances it, with Kubernetes and KEDA hidden underneath. <b>Azure Kubernetes Service (AKS)</b> is a real managed Kubernetes cluster for when you need the full Kubernetes API and ecosystem. <b>Azure Container Instances (ACI)</b> runs a single container on demand.',
      ],
      analogy: { e: '🚢', t: 'Shipping containers. ACR is the port warehouse where boxes wait. Container Apps is a delivery company — hand over the box, they handle trucks and routes. AKS is running your own logistics depot: full control of every truck, and every truck is your problem.' },
      d: {
        type: 'flow', w: 900, h: 360,
        nodes: {
          dev: { x: 80, y: 180, e: '👩‍💻', l: 'git push' },
          ci: { x: 250, y: 180, e: '🔨', l: 'CI build' },
          acr: { x: 440, y: 180, e: '📦', l: 'ACR' },
          aca: { x: 660, y: 90, e: '🟦', l: 'Container Apps', w: 140 },
          aks: { x: 660, y: 280, e: '☸️', l: 'AKS' },
          users: { x: 850, y: 180, e: '👥', l: 'Users' },
        },
        edges: [['dev', 'ci'], ['ci', 'acr', 'push'], ['acr', 'aca', 'pull'], ['acr', 'aks', 'pull'], ['users', 'aca'], ['users', 'aks']],
        steps: [
          { t: 'You push code. The pipeline runs <code>docker build</code> (or <code>az acr build</code>, which builds in Azure) and tags the image with the <b>commit SHA</b>.', hl: ['ci'], path: ['dev', 'ci'] },
          { t: 'The image is pushed to <b>ACR</b> — e.g. <code>crshop.azurecr.io/shop-api:3f9c2a1</code>. Treat tags as immutable: never overwrite one you have deployed.', hl: ['acr'], path: ['ci', 'acr'], label: 'image' },
          { t: '<b>Container Apps</b> pulls the image with its managed identity (role <i>AcrPull</i> — no registry password) and creates a new <b>revision</b>.', hl: ['aca'], path: ['acr', 'aca'], label: 'pull' },
          { t: 'Or <b>AKS</b>: you apply a Kubernetes Deployment that references the same image; the cluster’s kubelet identity pulls it (wire this up with <code>--attach-acr</code>).', hl: ['aks'], path: ['acr', 'aks'], label: 'pull' },
          { t: 'Users reach the app through Container Apps’ built-in HTTPS ingress — or, on AKS, an ingress controller / Application Gateway you set up.', hl: ['users'], path: ['users', 'aca'] },
        ],
      },
      points: [
        '<b>ACR tiers</b>: Basic, Standard, Premium (geo-replication, private endpoints, higher throughput). <code>az acr build</code> builds images in Azure with no local Docker; ACR Tasks can rebuild automatically when a base image is patched.',
        '<b>Tag with the commit SHA</b> or a version — not just <code>latest</code>. Deploy exact tags so you always know what’s running and can roll back.',
        '<b>Container Apps</b>: an <i>environment</i> (shared network and logging) holds many <i>container apps</i>; every change makes an immutable <i>revision</i>, and you can split traffic between revisions (blue/green, canary). Scale rules use HTTP concurrency, CPU or KEDA scalers (queue length, Kafka lag…). <i>Jobs</i> run tasks to completion.',
        '<b>Dapr</b> (optional in Container Apps) adds service invocation, pub/sub and state stores as simple sidecar APIs.',
        '<b>AKS</b>: Microsoft runs the <i>control plane</i>; you run <i>node pools</i> (VM scale sets) — a system pool for cluster services, user pools for apps. You own Kubernetes upgrades, node image updates, ingress, network policy and add-ons. Use <b>workload identity</b> so pods reach Azure services without secrets.',
        '<b>ACI</b>: one container (or a small group) billed per second with no orchestration — good for quick jobs, CI agents and bursts.',
      ],
      compare: {
        cols: ['Container Apps', 'AKS', 'App Service (container)', 'ACI'],
        rows: [
          ['You manage', 'App config only', 'Cluster, nodes, upgrades, add-ons', 'App config only', 'The container only'],
          ['Kubernetes API', '❌ hidden', '✅ full', '❌', '❌'],
          ['Scale to zero', '✅', '❌ system nodes stay', '❌', 'n/a — runs, then stops'],
          ['Traffic splitting', '✅ revisions', '✅ via ingress / mesh', '✅ slots', '❌'],
          ['Best for', 'Most microservices, APIs, workers', 'Large platforms, k8s ecosystem', 'A single web app in a container', 'Short jobs, bursts'],
        ],
      },
      code: [
        { t: 'Registry: create it, build in the cloud, list images', c: R`
az acr create -g rg-shop-app-dev -n crshopdev01 --sku Basic
az acr build --registry crshopdev01 --image shop-api:v1 .   # uses ./Dockerfile
az acr repository list -n crshopdev01 -o table
az acr repository show-tags -n crshopdev01 --repository shop-api -o table` },
        { t: 'Container Apps: from image to HTTPS URL', c: R`
az extension add --name containerapp --upgrade
az containerapp env create -g rg-shop-app-dev -n cae-shop-dev --location eastus2

az containerapp create -g rg-shop-app-dev -n ca-shop-api \
  --environment cae-shop-dev \
  --image crshopdev01.azurecr.io/shop-api:v1 \
  --registry-server crshopdev01.azurecr.io --registry-identity system \
  --ingress external --target-port 8080 \
  --min-replicas 0 --max-replicas 10

# Ship a new version (creates a new revision)
az containerapp update -g rg-shop-app-dev -n ca-shop-api \
  --image crshopdev01.azurecr.io/shop-api:v2` },
        { t: 'AKS: a small cluster wired to your registry', c: R`
az aks create -g rg-shop-app-dev -n aks-shop-dev \
  --node-count 2 --node-vm-size Standard_D2s_v5 \
  --attach-acr crshopdev01 \
  --enable-oidc-issuer --enable-workload-identity \
  --generate-ssh-keys

az aks get-credentials -g rg-shop-app-dev -n aks-shop-dev
kubectl get nodes
kubectl create deployment shop-api --image=crshopdev01.azurecr.io/shop-api:v1
kubectl expose deployment shop-api --port 80 --target-port 8080 --type LoadBalancer` },
      ],
      gotchas: [
        'Deploying <code>:latest</code>. You can’t tell what’s running, and a node that pulls later may get different code. Use immutable tags.',
        'The registry’s admin user and password in pipelines. Use managed identity + AcrPull, and <code>az acr login</code> with Entra ID.',
        'Skipping AKS upgrades. Kubernetes versions fall out of support quickly — plan upgrades (and auto-upgrade channels) from day one.',
        'Writing important data inside the container’s filesystem. It vanishes with the container — use volumes, Blob Storage or a database.',
      ],
      quiz: [
        ['Where do you keep private container images on Azure?', ['Blob Storage only', 'Azure Container Registry', 'Key Vault', 'App Configuration'], 1, 'ACR is Azure’s private, OCI-compatible registry.'],
        ['Which service runs containers serverlessly, with scale to zero and revision-based traffic splitting?', ['AKS', 'Azure Container Apps', 'Virtual Machines', 'Azure Batch'], 1, 'Container Apps hides Kubernetes and adds revisions, KEDA scaling and scale-to-zero.'],
        ['How should AKS pull from ACR without passwords?', ['The registry admin user', 'Attach ACR so the kubelet identity gets AcrPull', 'Make the registry public', 'Copy images to each node'], 1, '<code>--attach-acr</code> grants AcrPull to the cluster’s identity.'],
      ],
      keywords: ['container image', 'ACR', 'az acr build', 'Container Apps', 'revision', 'KEDA', 'Dapr', 'AKS', 'node pool', 'workload identity', 'ACI', 'immutable tags'],
      docs: ['Azure Container Apps overview', 'AKS core concepts', 'Azure Container Registry'],
    },
  ]);
})(window.SD);
