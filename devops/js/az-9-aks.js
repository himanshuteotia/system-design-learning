// The Kubernetes journey: one app, from a Dockerfile to a production AKS cluster with CI/CD.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const R = SD.dv.R;
  const W = (id, opts) => ({ type: 'widget', id, opts });

  // ------------------------------------------------------------------
  // Rolling update simulator: pods replaced in batches, readiness probes, bad image, undo
  // ------------------------------------------------------------------
  SD.widgets.rollout = (root) => {
    let replicas = 6, surge = 1, unavail = 1, probe = true, broken = false, running = false;
    const alive = SD.alive();
    const grid = h('div', { class: 'users', style: { justifyContent: 'flex-start', gap: '6px' } });
    const log = kit.log();
    const note = h('div', { class: 'w-note' });
    let pods = [];
    const go = kit.btn('🚀 kubectl set image … shop-api=v2', () => run(), 'primary');
    const undo = kit.btn('↩️ kubectl rollout undo', () => rollback());
    root.append(h('div', { class: 'sim-controls' }, go, undo, kit.toggle('🐞 v2 fails its readiness probe', (v) => { broken = v; }), kit.toggle('Readiness probe defined', (v) => { probe = v; }, true)),
      h('div', { class: 'sim-controls' }, kit.slider('replicas', 2, 10, 1, replicas, (v) => { replicas = v; reset(); }), kit.slider('maxSurge', 0, 4, 1, surge, (v) => { surge = v; draw(); }), kit.slider('maxUnavailable', 0, 4, 1, unavail, (v) => { unavail = v; draw(); })),
      h('div', { class: 'mini-title', style: { marginTop: '8px' } }, 'Pods (● ready · ◌ starting · ✖ failing)'), grid, h('div', { style: { height: '8px' } }), note, h('div', { class: 'sim-footer' }, log));
    function reset() { pods = Array.from({ length: replicas }, () => ({ v: 'v1', s: 'ready' })); draw(); }
    function draw() {
      grid.innerHTML = '';
      pods.forEach((p) => grid.append(h('span', { class: 'user-dot ' + (p.s === 'fail' ? 'err' : p.v === 'v2' ? 'v2' : 'v1'), style: { width: '34px', height: '34px', fontSize: '.72rem', opacity: p.s === 'starting' ? 0.5 : 1 }, title: `${p.v} · ${p.s}` }, p.s === 'fail' ? '✖' : p.s === 'starting' ? '◌' : p.v)));
      const ready = pods.filter((p) => p.s === 'ready').length;
      note.className = 'w-note ' + (ready < replicas - unavail ? 'bad' : '');
      note.innerHTML = `<b>${ready}</b> / ${replicas} pods ready and receiving traffic · ${pods.filter((p) => p.v === 'v2' && p.s === 'ready').length} on v2. ` +
        `Rules: at most <b>${surge}</b> extra pod${surge === 1 ? '' : 's'} above ${replicas} (maxSurge), at most <b>${unavail}</b> below (maxUnavailable).` +
        (surge === 0 && unavail === 0 ? ' <br>⚠️ Both zero is invalid — Kubernetes refuses it: nothing could ever change.' : '');
    }
    async function run() {
      if (running) return;
      running = true; go.disabled = true; log.clear();
      log.add(`deployment.apps/shop-api image updated → new ReplicaSet for <b>v2</b>, rolling with maxSurge=${surge}, maxUnavailable=${unavail}`);
      let stalled = false;
      while (alive() && pods.some((p) => p.v === 'v1') && !stalled) {
        const readyOld = pods.filter((p) => p.v === 'v1' && p.s === 'ready');
        const total = pods.length;
        const canAdd = Math.max(0, replicas + surge - total);
        const canRemove = Math.max(0, pods.filter((p) => p.s === 'ready').length - (replicas - unavail));
        let acted = false;
        for (let i = 0; i < canAdd; i++) { pods.push({ v: 'v2', s: 'starting' }); acted = true; }
        for (let i = 0; i < Math.min(canRemove, readyOld.length) && (canAdd === 0 || i < canRemove - canAdd); i++) { const idx = pods.indexOf(readyOld[i]); pods.splice(idx, 1); pods.push({ v: 'v2', s: 'starting' }); acted = true; }
        draw();
        await SD.sleep(650);
        if (!alive()) return;
        // starting pods finish
        pods.filter((p) => p.s === 'starting').forEach((p) => { p.s = broken && probe ? 'fail' : 'ready'; });
        if (broken && !probe) log.add('⚠️ v2 is broken but has no readiness probe — Kubernetes thinks it is fine and keeps sending it traffic. Users see errors.', 'bad');
        draw();
        if (pods.some((p) => p.s === 'fail')) {
          log.add('✖ New pods never become Ready (probe fails) → the rollout <b>stalls</b>. Old v1 pods keep serving — this is the safety net. <code>kubectl rollout status</code> hangs, then times out (progressDeadlineSeconds).', 'bad');
          stalled = true; break;
        }
        // remove old pods now that new ones are ready
        const extra = pods.length - replicas;
        for (let i = 0; i < extra; i++) { const o = pods.find((p) => p.v === 'v1'); if (o) pods.splice(pods.indexOf(o), 1); }
        draw();
        log.add(`✔ ${pods.filter((p) => p.v === 'v2').length}/${replicas} pods on v2`, 'good');
        if (!acted) break;
        await SD.sleep(350);
      }
      if (!stalled && alive()) log.add('deployment "shop-api" successfully rolled out — zero downtime, old ReplicaSet kept at 0 replicas for rollback.', 'good');
      running = false; go.disabled = false;
    }
    async function rollback() {
      if (running) return;
      log.add('↩️ <code>kubectl rollout undo deployment/shop-api</code> → previous ReplicaSet scaled back up', 'warn');
      pods = pods.filter((p) => p.v === 'v1');
      while (pods.length < replicas) pods.push({ v: 'v1', s: 'starting' });
      draw(); await SD.sleep(600); if (!alive()) return;
      pods.forEach((p) => { p.s = 'ready'; }); draw();
      log.add('✔ back on v1. Rollback is just another rolling update, from the kept ReplicaSet.', 'good');
    }
    reset();
  };

  SD.dv.add([{
    id: 'az-aks-journey', mod: 'project', e: '☸️', level: 3, mins: 180,
    title: 'Journey: deploy your app on Kubernetes (AKS), end to end',
    sub: 'From a Dockerfile on your laptop to a scaled, monitored, pipeline-deployed app on a production-shaped AKS cluster.',
    plain: [
      'This is the whole road, in order. You will <b>containerize</b> the app, <b>store</b> the image in Azure Container Registry, <b>create</b> an AKS cluster the way a platform team would, <b>describe</b> the app to Kubernetes in YAML (Deployment, Service, Ingress), <b>expose</b> it on HTTPS, make it <b>scale</b>, make it <b>observable</b>, and finally hand the deployment to a <b>pipeline</b> so nobody runs <code>kubectl apply</code> by hand again.',
      'Kubernetes has one big idea: you tell it the <b>desired state</b> (“6 copies of this image, reachable on port 80”) and controllers work forever to make reality match. Everything in this journey — rolling updates, self-healing, autoscaling — is that one idea applied again and again. AKS is Kubernetes with the hardest part (the control plane) run by Microsoft.',
    ],
    analogy: { e: '🚢', t: 'A shipping company. Your app is the cargo in a standard container (Docker). ACR is the port warehouse. AKS is the fleet: Microsoft runs the harbour master (control plane), you rent the ships (nodes). A Deployment is a standing order — “keep six containers of this cargo at sea at all times” — and the fleet replaces any that sink.' },
    d: {
      type: 'flow', w: 900, h: 400,
      nodes: {
        dev: { x: 80, y: 80, e: '👩‍💻', l: 'Dockerfile' },
        acr: { x: 260, y: 80, e: '📦', l: 'ACR' },
        api: { x: 470, y: 80, e: '🧠', l: 'AKS control plane', w: 170 },
        n1: { x: 420, y: 230, e: '🖥️', l: 'node 1' }, n2: { x: 560, y: 230, e: '🖥️', l: 'node 2' }, n3: { x: 700, y: 230, e: '🖥️', l: 'node 3' },
        ing: { x: 560, y: 350, e: '🚪', l: 'Ingress (LB + NGINX)', w: 180 },
        user: { x: 830, y: 350, e: '👥', l: 'Users' },
        kv: { x: 830, y: 80, e: '🔐', l: 'Key Vault' },
        mon: { x: 830, y: 200, e: '📈', l: 'Monitor' },
      },
      edges: [['dev', 'acr', 'push'], ['acr', 'n1', 'pull', true], ['api', 'n1'], ['api', 'n2'], ['api', 'n3'], ['dev', 'api', 'kubectl apply'], ['ing', 'n1'], ['ing', 'n2'], ['ing', 'n3'], ['user', 'ing'], ['n2', 'kv', 'workload identity', true], ['n3', 'mon', 'logs/metrics', true]],
      steps: [
        { t: '<b>1 · Containerize.</b> A Dockerfile turns the app into an image that runs the same on your laptop and in the cloud. Build it, run it locally, hit <code>/health</code>.', hl: ['dev'] },
        { t: '<b>2 · Push.</b> <code>az acr build</code> builds in Azure and pushes <code>crshop.azurecr.io/shop-api:&lt;git-sha&gt;</code>. Immutable tag = you always know what is running.', hl: ['acr'], path: ['dev', 'acr'], label: 'image' },
        { t: '<b>3 · Create the cluster.</b> <code>az aks create</code>: Microsoft runs the <b>control plane</b> (API server, scheduler, etcd) for free; you pay for the <b>nodes</b> — VMs in a scale set, spread across zones, with the cluster autoscaler on. <code>--attach-acr</code> lets nodes pull images with no password.', hl: ['api', 'n1', 'n2', 'n3'] },
        { t: '<b>4 · Describe the app.</b> You <code>kubectl apply</code> YAML: a <b>Deployment</b> (“6 replicas of this image, with these probes and resource limits”) and a <b>Service</b> (“one stable name and IP for all of them”).', hl: ['api'], path: ['dev', 'api'], label: 'yaml' },
        { t: '<b>5 · Kubernetes makes it so.</b> The scheduler places pods on nodes with free CPU/memory; the kubelet on each node pulls the image from ACR and starts the containers; probes decide when each pod is Ready.', hl: ['n1', 'n2', 'n3'], path: ['acr', 'n1'], label: 'pull' },
        { t: '<b>6 · Expose it.</b> An <b>Ingress</b> (managed NGINX via the app-routing add-on, or Application Gateway for Containers) gets a public load balancer and routes <code>shop.contoso.com</code> → the Service → healthy pods. TLS via a certificate in Key Vault or cert-manager.', hl: ['ing'], path: ['user', 'ing', 'n2'] },
        { t: '<b>7 · Secrets without secrets.</b> The pod runs as a Kubernetes service account federated to an Entra identity (<b>workload identity</b>), so it reads Key Vault and SQL with a token — no connection string in YAML.', hl: ['kv'], path: ['n2', 'kv'], label: 'token' },
        { t: '<b>8 · Scale & observe.</b> A HorizontalPodAutoscaler adds pods on CPU (or KEDA on queue length); the cluster autoscaler adds nodes when pods can’t be placed. Container insights + managed Prometheus/Grafana show it all.', hl: ['mon'], path: ['n3', 'mon'] },
        { t: '<b>9 · Automate.</b> A pipeline builds the image, pushes to ACR, and applies the manifests (or a Helm chart) with the new tag — dev first, prod after approval. Rolling updates keep users served; <code>kubectl rollout undo</code> is the escape hatch.', hl: ['dev', 'acr', 'api'], path: ['dev', 'acr', 'n1'] },
      ],
    },
    dTry: 'press Play and follow the nine stages; each has its own commands below.',
    remember: 'Image in ACR → cluster with managed control plane → Deployment + Service + Ingress in YAML → probes, limits, HPA → pipeline applies it. Desired state; Kubernetes converges.',
    points: [
      '<b>Stage 1 — Containerize.</b> Multi-stage Dockerfile, non-root user, one process per container, config from environment variables, a <code>/health</code> endpoint, and <code>.dockerignore</code>. Test with <code>docker run -p 8080:8080</code>.',
      '<b>Stage 2 — Registry.</b> ACR Basic for dev, Premium for prod (geo-replication, private endpoint). Tag with the commit SHA; never deploy <code>:latest</code>. Defender for Containers scans images for CVEs.',
      '<b>Stage 3 — Cluster.</b> One cluster per environment (or namespaces per team in a shared cluster). <i>System</i> node pool for Kubernetes’ own pods, <i>user</i> pool(s) for yours; 3 zones; cluster autoscaler; managed identity; <code>--attach-acr</code>; workload identity + OIDC issuer; Azure CNI overlay networking; monitoring add-on. In production: private cluster, Entra ID auth with Azure RBAC for Kubernetes, auto-upgrade channel, maintenance windows.',
      '<b>Stage 4 — Manifests.</b> <b>Namespace</b> (isolation + quotas) → <b>Deployment</b> (replicas, image, <b>readiness/liveness probes</b>, <b>resources requests/limits</b>, rolling-update strategy) → <b>Service</b> (ClusterIP: stable virtual IP + DNS name <code>shop-api.shop.svc</code>) → <b>ConfigMap</b> for settings → <b>Ingress</b> for HTTP routing. Secrets: Key Vault via the Secrets Store CSI driver, or no secret at all with workload identity.',
      '<b>Stage 5 — Apply & verify.</b> <code>kubectl apply -f k8s/</code>, then <code>get pods -w</code>, <code>describe pod</code> (events explain 90% of problems: ImagePullBackOff, CrashLoopBackOff, Pending), <code>logs</code>, <code>port-forward</code> to test before exposing.',
      '<b>Stage 6 — Ingress & TLS.</b> The <i>application routing add-on</i> gives a managed NGINX ingress controller with Azure DNS and Key Vault certificate integration; <i>Application Gateway for Containers</i> is the Azure-native Layer-7 option with WAF. Put Front Door in front for global reach.',
      '<b>Stage 7 — Scaling.</b> <b>HPA</b> scales pods on CPU/memory (needs resource <i>requests</i> set); <b>KEDA</b> add-on scales on queue depth, Kafka lag, cron; the <b>cluster autoscaler</b> scales nodes when pods are Pending. Set <b>PodDisruptionBudgets</b> so upgrades never take every replica.',
      '<b>Stage 8 — Observability.</b> Container insights (logs, inventory) → Log Analytics; managed Prometheus + Azure Managed Grafana for metrics; Application Insights inside the app for traces. Alert on pod restarts, Pending pods, node pressure, 5xx rate.',
      '<b>Stage 9 — CI/CD.</b> Build → <code>az acr build</code> → deploy stage sets the image tag and runs <code>kubectl apply</code> / <code>helm upgrade --install</code> / Kustomize, waits on <code>rollout status</code>, smoke-tests through the ingress. Dev namespace/cluster first, prod after approval. For many clusters, <b>GitOps</b>: Flux (AKS extension) or Argo CD pulls manifests from Git.',
      '<b>Stage 10 — Operate.</b> Kubernetes versions leave support in ~a year: use an auto-upgrade channel + node image upgrades + maintenance windows; node surge for upgrades; network policy between namespaces; Defender for Containers; stop or scale down dev clusters at night; spot node pools for batch.',
    ],
    extra: [
      { title: '🧱 The Kubernetes objects you will write', d: W('stack', { intro: 'click each object — this is the vocabulary of every manifest.', layers: [
        { e: '📦', name: 'Pod', tag: 'smallest unit', cat: 'basics', text: 'One or more containers that share a network namespace and storage, scheduled onto a node together. You almost never create pods directly — a controller does, so they can be replaced.' },
        { e: '🔁', name: 'Deployment (+ ReplicaSet)', tag: 'desired state', cat: 'scale', text: '“Keep N replicas of this pod template running.” A change to the template creates a new ReplicaSet and rolls pods over in batches (maxSurge / maxUnavailable). The old ReplicaSet is kept for <code>rollout undo</code>.' },
        { e: '🔌', name: 'Service', tag: 'stable address', cat: 'comm', text: 'Pods come and go with new IPs; a Service gives them one virtual IP and DNS name and load-balances across the Ready ones. Types: ClusterIP (internal), LoadBalancer (an Azure public/internal LB), NodePort.' },
        { e: '🚪', name: 'Ingress', tag: 'HTTP routing', cat: 'speed', text: 'Host- and path-based HTTP(S) routing from one public entry point to many Services, with TLS termination. Needs an ingress <i>controller</i> (managed NGINX add-on, Application Gateway for Containers).' },
        { e: '⚙️', name: 'ConfigMap & Secret', tag: 'config', cat: 'data', text: 'Settings injected as environment variables or files. Secrets are only base64 — treat the cluster as the trust boundary, or pull them from Key Vault with the CSI driver / use workload identity so there is no secret.' },
        { e: '📈', name: 'HorizontalPodAutoscaler', tag: 'scaling', cat: 'scale', text: 'Changes a Deployment’s replica count to hold a target (e.g. 60% CPU of the requested amount). KEDA extends it to external metrics such as queue length.' },
        { e: '🏷️', name: 'Namespace', tag: 'isolation', cat: 'safety', text: 'A folder inside the cluster: scopes names, RBAC, resource quotas and network policies. One per environment or team is the common pattern.' },
        { e: '☂️', name: 'PodDisruptionBudget', tag: 'availability', cat: 'safety', text: '“Never take more than one of these pods down voluntarily at a time.” Protects you during node upgrades and cluster-autoscaler scale-in.' },
      ] }) },
      { title: '🎢 Rolling update simulator', try: 'roll out v2, then break it and watch the rollout stall instead of taking the app down. Then undo.', d: W('rollout') },
      { title: '🔍 Read the Deployment line by line', d: W('annotated', { lang: 'yaml', title: 'k8s/deployment.yaml', intro: 'every line here earns its place in production.', code: R`
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop-api
  namespace: shop
  labels: { app: shop-api }
spec:
  replicas: 3
  selector:
    matchLabels: { app: shop-api }
  strategy:
    type: RollingUpdate
    rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }
  template:
    metadata:
      labels: { app: shop-api }
    spec:
      serviceAccountName: shop-api
      containers:
      - name: api
        image: crshopprod01.azurecr.io/shop-api:3f9c2a1
        ports: [{ containerPort: 8080 }]
        env:
        - name: NODE_ENV
          value: production
        envFrom:
        - configMapRef: { name: shop-api-config }
        resources:
          requests: { cpu: 250m, memory: 256Mi }
          limits: { cpu: "1", memory: 512Mi }
        readinessProbe:
          httpGet: { path: /health, port: 8080 }
          periodSeconds: 5
        livenessProbe:
          httpGet: { path: /health, port: 8080 }
          initialDelaySeconds: 15
          periodSeconds: 20
        securityContext:
          runAsNonRoot: true
          allowPrivilegeEscalation: false
      topologySpreadConstraints:
      - maxSkew: 1
        topologyKey: topology.kubernetes.io/zone
        whenUnsatisfiable: ScheduleAnyway
        labelSelector:
          matchLabels: { app: shop-api }`, notes: [
        [1, 6, 'Kind, name, namespace, labels', 'Every object has an apiVersion/kind and metadata. Labels are how Services, HPAs and you find these pods — keep them consistent.'],
        [8, 10, 'Replicas and selector', 'How many pods to keep, and which pods count as “mine” (must match the template labels). The HPA will change <code>replicas</code> later.'],
        [11, 13, 'Rolling-update strategy', '<code>maxSurge: 1, maxUnavailable: 0</code> = add one new pod, wait until Ready, remove one old — capacity never drops. Try these numbers in the simulator above.'],
        [14, 18, 'Pod template and service account', 'The pod spec Kubernetes stamps out. The service account is federated to an Entra identity (workload identity), so the pod can call Key Vault or SQL without a secret.'],
        [19, 22, 'Image and port', 'The exact ACR image, tagged with the commit SHA; the pipeline rewrites this line. Nodes pull it with the cluster’s AcrPull permission.'],
        [23, 27, 'Configuration', 'Environment variables, inline or from a ConfigMap — same image, different config per namespace/environment.'],
        [28, 30, 'Requests and limits', '<b>Requests</b> are what the scheduler reserves (and what the HPA measures against); <b>limits</b> cap usage. No requests = unschedulable chaos and no autoscaling.'],
        [31, 37, 'Readiness vs liveness', '<b>Readiness</b> gates traffic: not Ready → removed from the Service. <b>Liveness</b> restarts a stuck container. Give liveness an initial delay or it kills slow starters.'],
        [38, 40, 'Security context', 'Run as non-root, no privilege escalation. Pod Security Admission / Azure Policy for AKS can enforce this cluster-wide.'],
        [41, 47, 'Spread across zones', 'Keeps replicas on different availability zones so a zone outage leaves most pods running.'],
      ] }) },
      { title: '🔍 Read the pipeline that deploys it', d: W('annotated', { lang: 'yaml', title: '.github/workflows/aks.yml', intro: 'build → push → deploy, with the image tag threaded through.', code: R`
name: aks-deploy
on:
  push:
    branches: [main]
permissions:
  id-token: write
  contents: read

env:
  ACR: crshopprod01
  IMAGE: shop-api
  TAG: $\{{ github.sha }}

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: azure/login@v2
        with:
          client-id: $\{{ vars.AZURE_CLIENT_ID }}
          tenant-id: $\{{ vars.AZURE_TENANT_ID }}
          subscription-id: $\{{ vars.AZURE_SUBSCRIPTION_ID }}
      - run: az acr build -r $ACR -t $IMAGE:$TAG .

  deploy-prod:
    needs: build
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/checkout@v4
      - uses: azure/login@v2
        with:
          client-id: $\{{ vars.AZURE_CLIENT_ID }}
          tenant-id: $\{{ vars.AZURE_TENANT_ID }}
          subscription-id: $\{{ vars.AZURE_SUBSCRIPTION_ID }}
      - uses: azure/aks-set-context@v4
        with:
          resource-group: rg-shop-prod
          cluster-name: aks-shop-prod
      - run: |
          sed -i "s|shop-api:.*|shop-api:$TAG|" k8s/deployment.yaml
          kubectl apply -f k8s/
          kubectl rollout status deployment/shop-api -n shop --timeout=180s
      - run: curl --fail --retry 6 --retry-delay 10 https://shop.contoso.com/health`, notes: [
        [1, 7, 'Trigger and OIDC permission', 'Runs on pushes to main. <code>id-token: write</code> lets the job get a GitHub OIDC token that Entra ID exchanges for an Azure token — no stored secret.'],
        [9, 12, 'The tag is the commit', '<code>github.sha</code> becomes the image tag: immutable, traceable from a running pod back to the exact commit.'],
        [17, 23, 'Build in ACR', 'No Docker on the runner needed: ACR builds the image from the repo and stores it. Defender scans it on push.'],
        [25, 28, 'Deploy job with approval', '<code>environment: production</code> waits for the required reviewers you configured; <code>needs: build</code> orders the jobs.'],
        [36, 39, 'Point kubectl at the cluster', 'Fetches kubeconfig for the cluster using the pipeline’s Azure identity (which holds the <i>Azure Kubernetes Service RBAC Writer</i> role on the <code>shop</code> namespace).'],
        [40, 43, 'Apply and wait', 'Rewrite the image tag, apply all manifests, then block on <code>rollout status</code> — if new pods never become Ready the step fails and the job goes red instead of silently half-deploying.'],
        [44, 44, 'Smoke test', 'Hit the real URL through the ingress. Failing here is your cue to <code>kubectl rollout undo</code>.'],
      ] }) },
    ],
    compare: {
      cols: ['kubectl apply', 'Helm', 'Kustomize', 'GitOps (Flux / Argo CD)'],
      rows: [
        ['What it is', 'Plain manifests, applied by the pipeline', 'Templated charts with values per environment', 'Overlays that patch base manifests per environment', 'A controller in the cluster pulls desired state from Git'],
        ['Environments', 'Copy files or sed the tag', '<code>values-prod.yaml</code>', '<code>overlays/prod</code>', 'A branch/folder per cluster'],
        ['Best for', 'Learning, one small app', 'Reusable packages, third-party software', 'Your own apps with few differences', 'Many clusters, auditability, drift correction'],
        ['Rollback', 'Re-apply the old tag', '<code>helm rollback</code>', 'Re-apply', 'Revert the commit'],
      ],
    },
    code: [
      { t: 'Stage 1 · Dockerfile (Node.js, multi-stage, non-root)', lang: 'docker', c: R`
# ---- build ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build --if-present && npm prune --omit=dev

# ---- run ----
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY --from=build /app ./
USER node
EXPOSE 8080
HEALTHCHECK CMD wget -qO- http://localhost:8080/health || exit 1
CMD ["node", "server.js"]` },
      { t: 'Stage 1 · Build and run locally', c: R`
docker build -t shop-api:dev .
docker run --rm -p 8080:8080 shop-api:dev
curl http://localhost:8080/health` },
      { t: 'Stage 2 · Registry: build in Azure, tag with the commit', c: R`
az group create -n rg-shop-prod -l eastus2
az acr create -g rg-shop-prod -n crshopprod01 --sku Standard

TAG=$(git rev-parse --short HEAD)
az acr build -r crshopprod01 -t shop-api:$TAG .
az acr repository show-tags -n crshopprod01 --repository shop-api -o table` },
      { t: 'Stage 3 · Create a production-shaped cluster', c: R`
az aks create -g rg-shop-prod -n aks-shop-prod \
  --tier standard \
  --zones 1 2 3 \
  --node-count 3 --node-vm-size Standard_D4s_v5 \
  --enable-cluster-autoscaler --min-count 3 --max-count 9 \
  --network-plugin azure --network-plugin-mode overlay --network-policy cilium --network-dataplane cilium \
  --enable-managed-identity \
  --enable-oidc-issuer --enable-workload-identity \
  --attach-acr crshopprod01 \
  --enable-addons monitoring \
  --enable-app-routing \
  --auto-upgrade-channel patch --node-os-upgrade-channel NodeImage \
  --generate-ssh-keys

# A separate pool for your apps (keeps system pods on their own nodes)
az aks nodepool add -g rg-shop-prod --cluster-name aks-shop-prod -n apps \
  --mode User --node-count 3 --zones 1 2 3 --node-vm-size Standard_D4s_v5 \
  --enable-cluster-autoscaler --min-count 3 --max-count 12

# Connect
az aks get-credentials -g rg-shop-prod -n aks-shop-prod
kubectl get nodes -o wide` },
      { t: 'Stage 4 · Namespace, Service, ConfigMap, HPA, PDB', lang: 'yaml', note: 'Save as <code>k8s/base.yaml</code> next to the Deployment shown in the explorer above.', c: R`
apiVersion: v1
kind: Namespace
metadata:
  name: shop
---
apiVersion: v1
kind: ConfigMap
metadata:
  name: shop-api-config
  namespace: shop
data:
  LOG_LEVEL: info
  SQL_SERVER: sql-shop-prod.database.windows.net
---
apiVersion: v1
kind: Service
metadata:
  name: shop-api
  namespace: shop
spec:
  type: ClusterIP
  selector: { app: shop-api }
  ports:
  - port: 80
    targetPort: 8080
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: shop-api
  namespace: shop
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: shop-api }
  minReplicas: 3
  maxReplicas: 20
  metrics:
  - type: Resource
    resource:
      name: cpu
      target: { type: Utilization, averageUtilization: 60 }
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: shop-api
  namespace: shop
spec:
  minAvailable: 2
  selector:
    matchLabels: { app: shop-api }` },
      { t: 'Stage 5 · Apply, watch, debug', c: R`
kubectl apply -f k8s/
kubectl get pods -n shop -w                 # watch them become Running / Ready
kubectl describe pod -n shop <pod>          # Events at the bottom explain failures
kubectl logs -n shop deploy/shop-api -f     # app output
kubectl port-forward -n shop svc/shop-api 8080:80   # test privately first
curl http://localhost:8080/health

# The three classic failures
#   ImagePullBackOff  → wrong tag, or the cluster can't pull from ACR (--attach-acr)
#   CrashLoopBackOff  → the app exits: read the logs; often a missing env var
#   Pending           → no node has the requested CPU/memory: autoscaler or smaller requests` },
      { t: 'Stage 6 · Ingress with the app-routing add-on (managed NGINX)', lang: 'yaml', c: R`
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop-api
  namespace: shop
  annotations:
    # certificate stored in Key Vault, synced by the add-on
    kubernetes.azure.com/tls-cert-keyvault-uri: https://kv-shop-prod.vault.azure.net/certificates/shop-tls
spec:
  ingressClassName: webapprouting.kubernetes.azure.com
  tls:
  - hosts: [shop.contoso.com]
    secretName: keyvault-shop-api
  rules:
  - host: shop.contoso.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service: { name: shop-api, port: { number: 80 } }` },
      { t: 'Stage 6 · Wire DNS and Key Vault into the add-on', c: R`
az aks approuting zone add -g rg-shop-prod -n aks-shop-prod \
  --ids $(az network dns zone show -g rg-dns -n contoso.com --query id -o tsv) --attach-zones
az aks approuting update -g rg-shop-prod -n aks-shop-prod --enable-kv \
  --attach-kv $(az keyvault show -n kv-shop-prod --query id -o tsv)

kubectl get ingress -n shop          # ADDRESS = the public IP; DNS record is created for you` },
      { t: 'Stage 7 · Workload identity: pods call Azure with no secret', c: R`
ISSUER=$(az aks show -g rg-shop-prod -n aks-shop-prod --query oidcIssuerProfile.issuerUrl -o tsv)
az identity create -g rg-shop-prod -n id-shop-api
CLIENT_ID=$(az identity show -g rg-shop-prod -n id-shop-api --query clientId -o tsv)

# Trust the Kubernetes service account shop/shop-api
az identity federated-credential create -g rg-shop-prod --identity-name id-shop-api -n aks-shop-api \
  --issuer $ISSUER --subject system:serviceaccount:shop:shop-api --audiences api://AzureADTokenExchange

# Grant it what the app needs (e.g. read secrets)
az role assignment create --assignee $CLIENT_ID --role "Key Vault Secrets User" \
  --scope $(az keyvault show -n kv-shop-prod --query id -o tsv)

# The service account the Deployment references
kubectl apply -f - <<EOF
apiVersion: v1
kind: ServiceAccount
metadata:
  name: shop-api
  namespace: shop
  annotations:
    azure.workload.identity/client-id: $CLIENT_ID
EOF
# add label azure.workload.identity/use: "true" to the pod template; DefaultAzureCredential then just works` },
      { t: 'Stage 8 · Scaling, rollouts and rollback', c: R`
kubectl get hpa -n shop -w                                  # HPA decisions
kubectl set image deployment/shop-api api=crshopprod01.azurecr.io/shop-api:$TAG -n shop
kubectl rollout status deployment/shop-api -n shop
kubectl rollout history deployment/shop-api -n shop
kubectl rollout undo deployment/shop-api -n shop             # back to the previous ReplicaSet

# KEDA: scale on a Service Bus queue instead of CPU
az aks update -g rg-shop-prod -n aks-shop-prod --enable-keda` },
      { t: 'Stage 9 · Observe', c: R`
# Container insights is on (--enable-addons monitoring). Managed Prometheus + Grafana:
az aks update -g rg-shop-prod -n aks-shop-prod --enable-azure-monitor-metrics

kubectl top pods -n shop
kubectl get events -n shop --sort-by=.lastTimestamp` },
      { t: 'Stage 9 · KQL: restarts and pending pods', lang: 'kql', c: R`
KubePodInventory
| where Namespace == "shop"
| summarize restarts = max(ContainerRestartCount) by Name, bin(TimeGenerated, 15m)
| where restarts > 0

KubePodInventory
| where PodStatus == "Pending" and TimeGenerated > ago(30m)
| distinct Name, Namespace` },
      { t: 'Stage 10 · Operate: upgrades, cost, lock-down', c: R`
az aks get-upgrades -g rg-shop-prod -n aks-shop-prod -o table
az aks maintenanceconfiguration add -g rg-shop-prod --cluster-name aks-shop-prod \
  -n aksManagedAutoUpgradeSchedule --schedule-type Weekly --day-of-week Sunday --start-hour 2 --duration 4

# Pipeline identity: write only in the shop namespace
az role assignment create --assignee <pipeline-client-id> \
  --role "Azure Kubernetes Service RBAC Writer" \
  --scope "$(az aks show -g rg-shop-prod -n aks-shop-prod --query id -o tsv)/namespaces/shop"

# Dev cluster: stop it at night, spot pool for batch
az aks stop -g rg-shop-dev -n aks-shop-dev
az aks nodepool add -g rg-shop-prod --cluster-name aks-shop-prod -n spot --priority Spot \
  --eviction-policy Delete --spot-max-price -1 --node-count 0 --enable-cluster-autoscaler --min-count 0 --max-count 6` },
    ],
    lab: {
      goal: 'Walk the whole journey in a dev-sized cluster: image → cluster → manifests → ingress → rollout → rollback → pipeline.',
      cost: 'A 2-node D2s cluster costs a few dollars per day — stop (<code>az aks stop</code>) or delete it when you finish. The control plane on the Free tier is free.',
      steps: [
        'Take the hello-azure Node app from earlier, add a <code>/health</code> route that returns 200, and the Dockerfile above. Build and run it locally.',
        { t: 'Registry and image:', code: 'az group create -n rg-aks-lab -l eastus2\naz acr create -g rg-aks-lab -n cr<you>lab --sku Basic\naz acr build -r cr<you>lab -t shop-api:v1 .' },
        { t: 'A small cluster with the routing add-on and monitoring:', code: R`
az aks create -g rg-aks-lab -n aks-lab --node-count 2 --node-vm-size Standard_D2s_v5 \
  --enable-managed-identity --attach-acr cr<you>lab --enable-app-routing --enable-addons monitoring \
  --enable-oidc-issuer --enable-workload-identity --generate-ssh-keys
az aks get-credentials -g rg-aks-lab -n aks-lab
kubectl get nodes` },
        'Create <code>k8s/base.yaml</code> and <code>k8s/deployment.yaml</code> from the lesson (image <code>cr&lt;you&gt;lab.azurecr.io/shop-api:v1</code>, replicas 2, drop the <code>serviceAccountName</code> line for now).',
        { t: 'Apply and verify privately:', code: 'kubectl apply -f k8s/\nkubectl get pods -n shop -w\nkubectl port-forward -n shop svc/shop-api 8080:80 &\ncurl http://localhost:8080/health' },
        { t: 'Expose it (no custom domain yet — use the add-on’s default class and the LB IP):', code: R`
cat > k8s/ingress.yaml <<'EOF'
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata: { name: shop-api, namespace: shop }
spec:
  ingressClassName: webapprouting.kubernetes.azure.com
  rules:
  - http:
      paths:
      - path: /
        pathType: Prefix
        backend: { service: { name: shop-api, port: { number: 80 } } }
EOF
kubectl apply -f k8s/ingress.yaml
kubectl get ingress -n shop -w        # wait for ADDRESS, then open http://<ADDRESS>/health` },
        { t: 'Roll out v2 and watch it happen:', code: 'az acr build -r cr<you>lab -t shop-api:v2 .   # change the response text first\nkubectl set image deployment/shop-api api=cr<you>lab.azurecr.io/shop-api:v2 -n shop\nkubectl rollout status deployment/shop-api -n shop\nkubectl get rs -n shop                  # the old ReplicaSet sits at 0' },
        { t: 'Break it on purpose, then recover:', code: 'kubectl set image deployment/shop-api api=cr<you>lab.azurecr.io/shop-api:does-not-exist -n shop\nkubectl get pods -n shop        # ImagePullBackOff — but the old pods still serve\nkubectl rollout undo deployment/shop-api -n shop' },
        'In the Portal open the cluster → <b>Insights</b>: see nodes, pods, CPU and the restarts you just caused. Run the KQL queries from the lesson in <b>Logs</b>.',
        'Wire the GitHub Actions workflow from the explorer above (OIDC setup from the GitHub lesson, with the pipeline identity given <i>Azure Kubernetes Service RBAC Writer</i> on the cluster). Push a change and watch it deploy.',
      ],
      cleanup: 'az aks stop -g rg-aks-lab -n aks-lab          # pause for later, or:\naz group delete -n rg-aks-lab --yes --no-wait',
    },
    gotchas: [
      'No resource <b>requests</b> on containers: the scheduler packs nodes blindly, the HPA has nothing to measure, and one pod can starve the node.',
      'No <b>readiness probe</b>: a broken rollout keeps sending traffic to pods that can’t serve — the simulator above shows exactly this.',
      'Deploying <code>:latest</code> with <code>imagePullPolicy: Always</code>: you can’t tell which code is running and a restart may silently pull new code.',
      'Running everything in <code>default</code> namespace with cluster-admin for the pipeline. Use namespaces and Azure RBAC for Kubernetes scoped to the namespace.',
      'Forgetting the cluster is yours to upgrade: unsupported Kubernetes versions lose support and SLA. Turn on an auto-upgrade channel from day one.',
      'Pods that write important data to the container filesystem — it vanishes on restart. Use Azure Disk/Files persistent volumes, Blob Storage or a managed database.',
      'A dev cluster running 24/7: <code>az aks stop</code> at night; use the Free tier and spot pools where it fits.',
    ],
    quiz: [
      ['A rollout’s new pods keep failing their readiness probe. What happens to users?', ['The app goes down', 'Nothing — old pods keep serving and the rollout stalls', 'Half the requests fail', 'Kubernetes deletes the Deployment'], 1, 'Readiness gates traffic; a stalled rollout is the safety net. Fix or undo.'],
      ['Which object gives a group of pods one stable DNS name and IP?', ['Deployment', 'Ingress', 'Service', 'ConfigMap'], 2, 'Services load-balance across Ready pods matching their selector.'],
      ['Why set resource requests on containers?', ['Only for billing', 'So the scheduler can place pods and the HPA can measure utilization', 'To enable TLS', 'They are mandatory syntax'], 1, 'Requests drive scheduling, autoscaling and fair sharing.'],
      ['How should a pod on AKS read a Key Vault secret?', ['A connection string in a Kubernetes Secret', 'Workload identity (service account federated to an Entra identity) or the Key Vault CSI driver', 'cluster-admin', 'A public vault'], 1, 'Federate the service account; the pod gets a token — nothing stored in YAML.'],
      ['What does <code>kubectl rollout undo</code> actually do?', ['Restores a backup', 'Scales the previous ReplicaSet back up — another rolling update', 'Deletes the cluster', 'Rebuilds the image'], 1, 'Old ReplicaSets are kept precisely so rollback is instant and safe.'],
    ],
    keywords: ['AKS', 'control plane', 'node pool', 'Pod', 'Deployment', 'ReplicaSet', 'Service', 'Ingress', 'app routing add-on', 'ConfigMap', 'readiness probe', 'liveness probe', 'requests and limits', 'HPA', 'KEDA', 'cluster autoscaler', 'PodDisruptionBudget', 'workload identity', 'rollout undo', 'Helm', 'Kustomize', 'Flux', 'Container insights'],
    docs: ['AKS baseline architecture', 'Deploy an application to AKS', 'Application routing add-on', 'Workload identity on AKS'],
  }]);
})(window.SD);
