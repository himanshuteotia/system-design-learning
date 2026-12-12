// Azure module 4 — Networking.
(function (SD) {
  'use strict';
  const R = SD.dv.R;

  SD.dv.add([
    // ------------------------------------------------------------------
    {
      id: 'az-vnet', mod: 'network', e: '🏘️', level: 2, mins: 16,
      title: 'Virtual networks, subnets & NSGs',
      sub: 'Your private network in Azure, and the ordered rules that guard it.',
      plain: [
        'A <b>virtual network (VNet)</b> is your private network in Azure — an address range such as <code>10.0.0.0/16</code> that only your resources live in. You split it into <b>subnets</b> (one for web, one for apps, one for data…) and control traffic with <b>Network Security Groups (NSGs)</b>: ordered allow/deny rules on ports and addresses.',
        'Resources in a VNet talk to each other privately by default. Nothing from the internet gets in unless you open a path (a public IP, a load balancer, an Application Gateway) <i>and</i> an NSG rule allows it.',
      ],
      analogy: { e: '🏘️', t: 'A gated housing estate. The VNet is the estate with its own street numbering (address space). Subnets are the streets. Each street has a guard (NSG) with a checklist read top to bottom — the first line that matches decides.' },
      d: { type: 'widget', id: 'nsg' },
      dTry: 'send packets from different sources to different ports. Then switch on the deny rule and test SSH from your office.',
      points: [
        '<b>Address space</b>: use private ranges (10.x, 172.16–31.x, 192.168.x) that <b>never overlap</b> with on-prem or any VNet you might connect — overlapping ranges can’t be peered or routed. Plan generously and keep an IP plan.',
        '<b>Subnets</b>: carve the space by tier — <code>snet-web 10.0.1.0/24</code>, <code>snet-app 10.0.2.0/24</code>, <code>snet-data 10.0.3.0/24</code>. Azure reserves 5 addresses in every subnet. Some services need their own named subnet (<code>AzureBastionSubnet</code>, <code>GatewaySubnet</code>, <code>AzureFirewallSubnet</code>) or a delegated one (App Service VNet integration, Container Apps).',
        '<b>NSG rules</b>: priority 100–4096 (lower is checked first), source/destination (IP, CIDR, or a <b>service tag</b> like <code>Internet</code>, <code>VirtualNetwork</code>, <code>AzureLoadBalancer</code>, <code>Storage</code>), port, protocol, allow/deny. <b>First match wins.</b> Built-in defaults (65000+) allow traffic inside the VNet and LB probes, deny other inbound, and allow outbound.',
        '<b>Application Security Groups</b> let rules say “from <i>web servers</i> to <i>app servers</i> on 8080” instead of maintaining IP lists.',
        '<b>Outbound internet</b>: give subnets explicit egress — a <b>NAT Gateway</b> (stable outbound IPs, lots of connections) or a route through a firewall. Azure is retiring the old implicit “default outbound access” for new VNets, so don’t rely on it.',
        '<b>Routing</b>: Azure routes between subnets automatically. <b>User-defined routes (UDRs)</b> override that — e.g. send <code>0.0.0.0/0</code> through Azure Firewall for inspection.',
        '<b>DNS</b>: VNets use Azure-provided DNS by default. Link <b>Private DNS zones</b> for internal names and private endpoints, or point the VNet at your own DNS servers.',
      ],
      pick: {
        cols: ['NSG', 'NAT Gateway', 'User-defined route', 'Private DNS zone'],
        items: [
          ['Only allow port 443 into the web subnet', 0, 'NSG rules filter by port and source.'],
          ['All app VMs must call a partner API from one fixed public IP', 1, 'NAT Gateway gives the subnet stable outbound IPs.'],
          ['Force every outbound packet through Azure Firewall', 2, 'A 0.0.0.0/0 route with the firewall as next hop.'],
          ['Make <code>db.internal.contoso.com</code> resolve to a private IP inside the VNet', 3, 'A Private DNS zone linked to the VNet.'],
        ],
      },
      code: [
        { t: 'A three-tier VNet with an NSG', c: R`
az network vnet create -g rg-net -n vnet-shop-dev --address-prefixes 10.10.0.0/16 \
  --subnet-name snet-web --subnet-prefixes 10.10.1.0/24
az network vnet subnet create -g rg-net --vnet-name vnet-shop-dev -n snet-app  --address-prefixes 10.10.2.0/24
az network vnet subnet create -g rg-net --vnet-name vnet-shop-dev -n snet-data --address-prefixes 10.10.3.0/24

# NSG: HTTPS from the internet, SSH only from the office
az network nsg create -g rg-net -n nsg-web
az network nsg rule create -g rg-net --nsg-name nsg-web -n AllowHttps --priority 100 \
  --direction Inbound --access Allow --protocol Tcp \
  --source-address-prefixes Internet --destination-port-ranges 443
az network nsg rule create -g rg-net --nsg-name nsg-web -n AllowSshOffice --priority 110 \
  --direction Inbound --access Allow --protocol Tcp \
  --source-address-prefixes 203.0.113.10/32 --destination-port-ranges 22

# Attach it to the subnet
az network vnet subnet update -g rg-net --vnet-name vnet-shop-dev -n snet-web --network-security-group nsg-web` },
        { t: 'A stable outbound IP with NAT Gateway', c: R`
az network public-ip create -g rg-net -n pip-nat --sku Standard
az network nat gateway create -g rg-net -n ng-shop --public-ip-addresses pip-nat
az network vnet subnet update -g rg-net --vnet-name vnet-shop-dev -n snet-app --nat-gateway ng-shop` },
        { t: 'Debugging: why can’t A reach B?', c: R`
# The rules actually applied to a VM's network interface
az network nic list-effective-nsg -g rg-learn -n <nic-name>

# Network Watcher: would this flow be allowed?
az network watcher test-ip-flow -g rg-learn --vm vm-web-01 --direction Inbound \
  --protocol TCP --local 10.10.1.4:443 --remote 198.51.100.7:50000` },
      ],
      lab: {
        goal: 'Build a VNet with a subnet NSG, then prove with Network Watcher that rule <b>priority</b> decides who gets in — without opening any real SSH connection.',
        cost: 'One Standard_B1s VM for well under an hour: a few cents. The VNet, subnet and NSG are free.',
        steps: [
          { t: 'Create a resource group and a VNet with one subnet:', code: R`
az group create -n rg-net-lab -l eastus2
az network vnet create -g rg-net-lab -n vnet-lab --address-prefix 10.10.0.0/16 \
  --subnet-name snet-app --subnet-prefixes 10.10.1.0/24` },
          { t: 'Create an NSG with two rules: allow SSH from one “office” IP at priority 100, deny SSH from everywhere at 200. (198.51.100.7 is a documentation address — no real traffic needed.)', code: R`
az network nsg create -g rg-net-lab -n nsg-app
az network nsg rule create -g rg-net-lab --nsg-name nsg-app -n allow-ssh-office --priority 100 \
  --direction Inbound --access Allow --protocol Tcp --destination-port-ranges 22 \
  --source-address-prefixes 198.51.100.7/32
az network nsg rule create -g rg-net-lab --nsg-name nsg-app -n deny-ssh-all --priority 200 \
  --direction Inbound --access Deny --protocol Tcp --destination-port-ranges 22 \
  --source-address-prefixes '*'` },
          { t: 'Attach the NSG to the <b>subnet</b> (not the NIC), so every VM in it gets the same rules:', code: 'az network vnet subnet update -g rg-net-lab --vnet-name vnet-lab -n snet-app --network-security-group nsg-app' },
          { t: 'Create a small VM in that subnet. <code>--nsg ""</code> stops the CLI from adding a second NSG on the NIC:', code: R`
az vm create -g rg-net-lab -n vm-lab --image Ubuntu2204 --size Standard_B1s \
  --vnet-name vnet-lab --subnet snet-app --nsg "" --public-ip-address "" \
  --admin-username azureuser --generate-ssh-keys
ip=$(az vm show -d -g rg-net-lab -n vm-lab --query privateIps -o tsv); echo $ip` },
          { t: 'Ask Network Watcher what the NSG would do with SSH from the office IP, then from a stranger:', code: R`
az network watcher test-ip-flow -g rg-net-lab --vm vm-lab --direction Inbound --protocol TCP \
  --local $ip:22 --remote 198.51.100.7:50000
az network watcher test-ip-flow -g rg-net-lab --vm vm-lab --direction Inbound --protocol TCP \
  --local $ip:22 --remote 203.0.113.50:50000` },
          'Read the answers: the office IP gets <b>Allow</b> by <i>allow-ssh-office</i>, the stranger gets <b>Deny</b> by <i>deny-ssh-all</i>. The first matching rule (lowest number) wins and checking stops.',
          { t: 'Now break it on purpose — give the deny rule a <b>lower</b> number than the allow rule and test the office IP again:', code: R`
az network nsg rule update -g rg-net-lab --nsg-name nsg-app -n deny-ssh-all --priority 90
az network watcher test-ip-flow -g rg-net-lab --vm vm-lab --direction Inbound --protocol TCP \
  --local $ip:22 --remote 198.51.100.7:50000` },
          'The office is now <b>Deny</b>ed too: the deny rule at 90 matches first. This is the classic “I added an allow rule and nothing changed” bug — always check what sits <i>above</i> your rule.',
        ],
        cleanup: 'az group delete -n rg-net-lab --yes --no-wait\n# Azure may have created NetworkWatcherRG for the region: it is free, you can leave it',
      },
      gotchas: [
        'Every team used <code>10.0.0.0/16</code>. Now nothing can be peered without re-addressing. Keep a central IP address plan.',
        'Adding an allow rule at priority 4000 and wondering why it doesn’t work — an earlier deny already matched. Check the effective rules.',
        'NSGs on both the subnet <i>and</i> the NIC: traffic must pass both. Pick one level (usually the subnet) and stick to it.',
        'Subnets sized too small (/28) for services that scale out. Container Apps, AKS and App Service integration all need room to grow.',
      ],
      quiz: [
        ['An NSG has: 100 Allow 443 from Internet, 200 Deny 443 from Internet. A request to 443 from the internet is…', ['Denied — deny always wins', 'Allowed — rule 100 matches first', 'Dropped at random', 'Sent to the firewall'], 1, 'The lowest priority number is evaluated first; first match wins.'],
        ['Why must VNet address spaces not overlap?', ['It costs more', 'Overlapping networks can’t be peered or routed to each other', 'Azure forbids 10.x', 'For DNS reasons'], 1, 'Routing needs unique addresses on each side.'],
        ['What gives a subnet’s VMs a fixed public outbound IP?', ['NSG', 'NAT Gateway', 'Private endpoint', 'Bastion'], 1, 'NAT Gateway provides predictable, scalable outbound connections.'],
      ],
      keywords: ['VNet', 'address space', 'CIDR', 'subnet', 'NSG', 'priority', 'service tag', 'ASG', 'NAT Gateway', 'UDR', 'Private DNS zone', 'Network Watcher'],
      docs: ['Azure Virtual Network overview', 'Network security groups'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-connect', mod: 'network', e: '🌉', level: 3, mins: 16,
      title: 'Connecting networks privately: peering, VPN, ExpressRoute, private endpoints',
      sub: 'Hub-and-spoke, hybrid links, and taking PaaS services off the public internet.',
      plain: [
        'Real systems span many networks: several VNets, an office, an on-premises datacenter, and PaaS services like SQL and Storage that sit on the public internet by default. Azure gives you ways to join them all <b>privately</b>.',
        '<b>VNet peering</b> links two VNets over Microsoft’s backbone. <b>VPN Gateway</b> and <b>ExpressRoute</b> connect offices and datacenters. <b>Private endpoints</b> give a PaaS service (SQL, Storage, Key Vault, even your web app) a private IP inside your VNet — so traffic never touches the internet and you can switch public access off.',
      ],
      analogy: { e: '🌉', t: 'Peering is a private bridge between two estates. A VPN is a secure tunnel through public roads; ExpressRoute is your own private motorway to Microsoft. A private endpoint is the bank opening a counter inside your estate — you never step onto the public street to use it.' },
      d: {
        type: 'flow', w: 900, h: 360,
        nodes: {
          onprem: { x: 90, y: 180, e: '🏢', l: 'On-premises' },
          hub: { x: 320, y: 180, e: '🛡️', l: 'Hub: FW · VPN · Bastion', w: 200 },
          prod: { x: 590, y: 80, e: '🧩', l: 'Spoke: shop-prod', w: 160 },
          dev: { x: 590, y: 290, e: '🧩', l: 'Spoke: shop-dev', w: 160 },
          pe: { x: 805, y: 80, e: '🔒', l: 'SQL (private IP)', w: 150 },
        },
        edges: [['onprem', 'hub', 'VPN / ExpressRoute'], ['hub', 'prod', 'peering'], ['hub', 'dev', 'peering'], ['prod', 'pe', 'private endpoint']],
        steps: [
          { t: '<b>Hub-and-spoke</b>: shared services — firewall, VPN gateway, Bastion, DNS — live in one central <b>hub</b> VNet. Each workload gets its own <b>spoke</b> VNet.', hl: ['hub'] },
          { t: 'Spokes are <b>peered</b> with the hub. Peering is private and low-latency but <b>not transitive</b>: prod can reach dev through the hub only if you route it via the firewall (or use Virtual WAN).', hl: ['prod', 'dev'], path: ['prod', 'hub', 'dev'], label: 'via FW' },
          { t: 'On-prem connects to the hub with a <b>site-to-site VPN</b> (IPsec over the internet) or <b>ExpressRoute</b> (a private circuit). <i>Gateway transit</i> lets every spoke use the hub’s gateway.', hl: ['onprem'], path: ['onprem', 'hub', 'prod'] },
          { t: 'The SQL server has a <b>private endpoint</b> in the prod spoke: a network interface with a private IP like <code>10.20.3.5</code>. Public network access on the server is switched off.', hl: ['pe'], path: ['prod', 'pe'], label: '1433' },
          { t: '<b>DNS makes it seamless</b>: <code>sql-shop.database.windows.net</code> resolves through the <code>privatelink.database.windows.net</code> private zone to the private IP. Same connection string — private path.', hl: ['pe', 'prod'] },
        ],
      },
      points: [
        '<b>VNet peering</b>: same region or global, private backbone, billed per GB. Not transitive. Address spaces must not overlap.',
        '<b>VPN Gateway</b>: site-to-site (office ↔ Azure over IPsec) or point-to-site (individual laptops). Quick to set up; bandwidth limited by SKU and the internet.',
        '<b>ExpressRoute</b>: a private, dedicated connection via a provider — predictable latency, high bandwidth, never over the public internet. Takes weeks to provision; often backed up by a VPN.',
        '<b>Private endpoint vs service endpoint</b>: a <i>private endpoint</i> gives the service a private IP in your subnet (reachable from peered VNets and on-prem, and lets you disable public access). A <i>service endpoint</i> just lets a subnet reach the service’s public endpoint over the backbone — simpler, but the service keeps its public face.',
        '<b>Private DNS zones</b> (<code>privatelink.blob.core.windows.net</code>, <code>privatelink.vaultcore.azure.net</code>…) make the normal hostname resolve to the private IP. Getting DNS right is most of private-endpoint troubleshooting.',
        '<b>Azure Firewall</b> in the hub filters traffic between spokes, to on-prem and to the internet (FQDN rules, threat intel). <b>Azure Virtual WAN</b> is a Microsoft-managed hub for many sites and regions.',
      ],
      compare: {
        cols: ['VNet peering', 'VPN Gateway', 'ExpressRoute', 'Private endpoint'],
        rows: [
          ['Connects', 'VNet ↔ VNet', 'Office / datacenter ↔ Azure, over the internet', 'Datacenter ↔ Azure, private circuit', 'Your VNet ↔ one PaaS resource'],
          ['Path', 'Microsoft backbone', 'IPsec tunnel', 'Private line', 'Microsoft backbone'],
          ['Setup time', 'Minutes', 'About an hour', 'Weeks (provider)', 'Minutes'],
          ['Typical use', 'Hub-spoke, multi-VNet apps', 'Branch offices, quick hybrid', 'Large or critical hybrid', 'Lock down SQL, Storage, Key Vault, web apps'],
        ],
      },
      code: [
        { t: 'Peer two VNets (it takes one peering in each direction)', c: R`
az network vnet peering create -g rg-net -n hub-to-prod --vnet-name vnet-hub \
  --remote-vnet vnet-shop-prod --allow-vnet-access --allow-forwarded-traffic
az network vnet peering create -g rg-net -n prod-to-hub --vnet-name vnet-shop-prod \
  --remote-vnet vnet-hub --allow-vnet-access --allow-forwarded-traffic` },
        { t: 'Private endpoint for Blob Storage, with private DNS', c: R`
stId=$(az storage account show -g rg-shop-data-prod -n stshopprod01 --query id -o tsv)

az network private-endpoint create -g rg-net -n pe-stshop-blob \
  --vnet-name vnet-shop-prod --subnet snet-data \
  --private-connection-resource-id $stId --group-id blob \
  --connection-name stshop-blob

az network private-dns zone create -g rg-net -n privatelink.blob.core.windows.net
az network private-dns link vnet create -g rg-net -n link-shop-prod \
  --zone-name privatelink.blob.core.windows.net \
  --virtual-network vnet-shop-prod --registration-enabled false
az network private-endpoint dns-zone-group create -g rg-net --endpoint-name pe-stshop-blob \
  -n default --private-dns-zone privatelink.blob.core.windows.net --zone-name blob

# Now switch off public access
az storage account update -g rg-shop-data-prod -n stshopprod01 --public-network-access Disabled` },
      ],
      gotchas: [
        'Private endpoint created, but the app still connects publicly: DNS isn’t resolving to the private IP. Run <code>nslookup</code> from inside the VNet.',
        'Expecting spoke-to-spoke traffic to flow through a peered hub automatically. Peering isn’t transitive — add routes via a firewall, or use Virtual WAN.',
        'Disabling public access before your pipeline agents can reach the resource privately — deployments suddenly fail. Use VNet-connected or self-hosted agents first.',
      ],
      quiz: [
        ['VNet A peers with B, and B peers with C. Can A reach C?', ['Yes, peering is transitive', 'No — not without extra routing', 'Only on weekends', 'Only over VPN'], 1, 'Peering joins exactly two VNets; route through a hub firewall or use Virtual WAN for transit.'],
        ['What does a private endpoint give an Azure SQL server?', ['A faster CPU', 'A private IP inside your VNet so traffic stays private', 'A public IP', 'Automatic backups'], 1, 'The service gets a private IP; you can then disable public access.'],
        ['Which takes weeks and a connectivity provider?', ['VNet peering', 'VPN Gateway', 'ExpressRoute', 'NSG'], 2, 'ExpressRoute is a private circuit provisioned through a provider.'],
      ],
      keywords: ['hub-and-spoke', 'VNet peering', 'gateway transit', 'VPN Gateway', 'ExpressRoute', 'private endpoint', 'service endpoint', 'privatelink DNS zone', 'Azure Firewall', 'Virtual WAN'],
      docs: ['Hub-spoke network topology in Azure', 'What is a private endpoint'],
    },

    // ------------------------------------------------------------------
    {
      id: 'az-lb', mod: 'network', e: '🚦', level: 2, mins: 14,
      title: 'Load balancing: Front Door, Traffic Manager, Application Gateway, Load Balancer',
      sub: 'Two questions pick the right one: is it HTTP? Is it global?',
      plain: [
        'Azure has four load balancers. Pick with two questions: <b>Is the traffic HTTP(S)?</b> (Layer 7 — it can read URLs and headers) or any TCP/UDP (Layer 4)? And <b>is it global</b> (many regions) or <b>regional</b> (one region)?',
        '<b>Front Door</b> = global HTTP(S) with CDN caching and WAF. <b>Traffic Manager</b> = global DNS-based routing for any protocol. <b>Application Gateway</b> = regional HTTP(S) with WAF and path-based routing. <b>Load Balancer</b> = regional TCP/UDP, extremely fast, no HTTP awareness.',
      ],
      analogy: { e: '🚦', t: 'Front Door is an international hub airport sending you to the nearest healthy city. Traffic Manager is a road sign saying which city to drive to (DNS only — you drive yourself). Application Gateway is a building’s reception reading your appointment letter (URL) to send you to the right floor. Load Balancer is a turnstile spreading people across doors without reading anything.' },
      d: {
        type: 'flow', w: 900, h: 360,
        nodes: {
          users: { x: 80, y: 180, e: '👥', l: 'Users' },
          fd: { x: 270, y: 180, e: '🚪', l: 'Front Door + WAF', w: 160 },
          agwA: { x: 520, y: 85, e: '🧱', l: 'App Gateway · East US 2', w: 200 },
          agwB: { x: 520, y: 285, e: '🧱', l: 'App Gateway · Central US', w: 200 },
          appA: { x: 790, y: 85, e: '🖥️', l: 'Web tier A' },
          appB: { x: 790, y: 285, e: '🖥️', l: 'Web tier B' },
        },
        edges: [['users', 'fd'], ['fd', 'agwA'], ['fd', 'agwB'], ['agwA', 'appA'], ['agwB', 'appB']],
        steps: [
          { t: 'A user opens <code>www.shop.com</code>. Anycast sends them to the nearest <b>Front Door</b> edge location: TLS ends there, the WAF filters attacks, and cached static files are served straight from the edge.', hl: ['fd'], path: ['users', 'fd'] },
          { t: 'Front Door’s health probes say East US 2 is healthy and closest, so the request goes to that region’s <b>Application Gateway</b>.', hl: ['agwA'], path: ['users', 'fd', 'agwA'] },
          { t: 'Application Gateway reads the URL: <code>/api/*</code> → API pool, everything else → web pool. It can also rewrite headers and run its own regional WAF.', hl: ['appA'], path: ['agwA', 'appA'], label: '/api' },
          { t: 'East US 2 starts failing its health probes. Front Door notices and sends everyone to <b>Central US</b> — no DNS change, no human.', bad: ['agwA', 'appA'], hl: ['agwB', 'appB'], path: ['users', 'fd', 'agwB', 'appB'] },
          { t: 'Inside each region, an internal <b>Standard Load Balancer</b> can spread plain TCP traffic (e.g. to a database or cache tier) — no HTTP awareness needed.', hl: ['appB'] },
        ],
      },
      compare: {
        cols: ['Front Door', 'Traffic Manager', 'Application Gateway', 'Load Balancer'],
        rows: [
          ['Scope', 'Global', 'Global', 'Regional', 'Regional'],
          ['Layer', '7 (HTTP/S)', 'DNS', '7 (HTTP/S)', '4 (TCP/UDP)'],
          ['WAF', '✅', '❌', '✅ WAF v2', '❌'],
          ['Extras', 'CDN caching, edge TLS, Private Link to origins', 'Priority, weighted, performance, geographic routing', 'Path/host routing, rewrites, AKS ingress', 'HA ports, huge throughput, internal or public'],
          ['Typical use', 'Public sites & APIs, multi-region', 'Non-HTTP multi-region failover', 'Web apps in one region, inside a VNet', 'VM pools, non-HTTP services, internal tiers'],
        ],
      },
      pick: {
        cols: ['Front Door', 'Traffic Manager', 'Application Gateway', 'Load Balancer'],
        items: [
          ['Global e-commerce site in two regions that needs WAF and image caching', 0, 'Global + HTTP + WAF + CDN = Front Door.'],
          ['Multi-region failover for an MQTT (plain TCP) broker', 1, 'Non-HTTP and global → DNS-based Traffic Manager.'],
          ['Send /api to one VM pool and /images to another, in one region, with WAF', 2, 'Regional Layer 7 with path routing.'],
          ['Spread TCP 1433 across SQL VMs inside a VNet', 3, 'An internal Layer 4 load balancer.'],
        ],
      },
      points: [
        '<b>Health probes</b> are the heart of every balancer — they decide who gets traffic. Point them at a real <code>/health</code> endpoint that checks key dependencies, not just “nginx answers 200”.',
        '<b>Front Door</b> (Standard / Premium): edge locations worldwide, TLS offload, caching, rules engine, WAF; Premium adds managed WAF rule sets, bot protection and Private Link to origins. It also replaces the classic Azure CDN.',
        '<b>Traffic Manager</b> only answers DNS queries; clients then connect directly. Failover speed depends on DNS TTL and client caching.',
        '<b>Application Gateway v2</b>: autoscaling, zone-redundant, WAF v2, URL and host routing, rewrites — plus <i>Application Gateway for Containers</i> for AKS ingress.',
        '<b>Load Balancer (Standard)</b>: public or internal, zone-redundant, millions of flows, outbound rules. The old Basic SKU is retired — always use Standard.',
        '<b>Combining is normal</b>: Front Door → Application Gateway → AKS/VMs, or Front Door → App Service / Container Apps directly (they load-balance their own instances).',
      ],
      code: [
        { t: 'Front Door in front of a web app', c: R`
az afd profile create -g rg-shop-edge --profile-name afd-shop --sku Standard_AzureFrontDoor
az afd endpoint create -g rg-shop-edge --profile-name afd-shop --endpoint-name shop --enabled-state Enabled

az afd origin-group create -g rg-shop-edge --profile-name afd-shop --origin-group-name og-web \
  --probe-request-type GET --probe-protocol Https --probe-interval-in-seconds 60 --probe-path /health \
  --sample-size 4 --successful-samples-required 3 --additional-latency-in-milliseconds 50

az afd origin create -g rg-shop-edge --profile-name afd-shop --origin-group-name og-web \
  --origin-name eastus2 --host-name app-shop-eus2.azurewebsites.net \
  --origin-host-header app-shop-eus2.azurewebsites.net \
  --priority 1 --weight 1000 --enabled-state Enabled --http-port 80 --https-port 443

az afd route create -g rg-shop-edge --profile-name afd-shop --endpoint-name shop --route-name default \
  --origin-group og-web --supported-protocols Https --patterns-to-match "/*" \
  --forwarding-protocol HttpsOnly --https-redirect Enabled --link-to-default-domain Enabled` },
        { t: 'An internal Standard Load Balancer', c: R`
az network lb create -g rg-net -n lbi-sql --sku Standard \
  --vnet-name vnet-shop-prod --subnet snet-data \
  --frontend-ip-name fe-sql --backend-pool-name be-sql
az network lb probe create -g rg-net --lb-name lbi-sql -n probe-1433 --protocol Tcp --port 1433
az network lb rule create -g rg-net --lb-name lbi-sql -n rule-1433 --protocol Tcp \
  --frontend-port 1433 --backend-port 1433 \
  --frontend-ip-name fe-sql --backend-pool-name be-sql --probe-name probe-1433` },
      ],
      gotchas: [
        'A health probe that always returns 200 while the database is down — traffic keeps flowing to a broken backend. Make health checks meaningful (but cheap).',
        'Traffic Manager failover “feels slow”: clients cache DNS. Lower the TTL, or use Front Door for HTTP traffic.',
        'Origins still publicly reachable behind Front Door — attackers just skip your WAF. Lock origins to Front Door (service tag + <code>X-Azure-FDID</code> header check, or Private Link).',
      ],
      quiz: [
        ['Which is a global Layer-7 load balancer with WAF and caching?', ['Load Balancer', 'Application Gateway', 'Front Door', 'Traffic Manager'], 2, 'Front Door: global, HTTP(S), WAF, CDN.'],
        ['Traffic Manager routes traffic using…', ['TCP proxying', 'DNS responses', 'BGP', 'Service Bus'], 1, 'It returns the best endpoint in DNS; the client connects directly.'],
        ['You need /api vs /images routing in one region with a WAF. Pick…', ['Application Gateway', 'Load Balancer', 'Traffic Manager', 'NAT Gateway'], 0, 'Application Gateway is the regional Layer-7 option with WAF.'],
      ],
      keywords: ['Layer 4 vs Layer 7', 'Front Door', 'WAF', 'CDN', 'Traffic Manager', 'Application Gateway', 'Standard Load Balancer', 'health probe', 'origin'],
      docs: ['Load-balancing options in Azure', 'Azure Front Door overview'],
    },
  ]);
})(window.SD);
