// Production is broken: a method and the observability wiring to find the exact failing
// service in a big microservices system. Widgets live in az-incident-widgets.js.
(function (SD) {
  'use strict';
  const R = SD.dv.R;
  const W = (id, opts) => ({ type: 'widget', id, opts });

  SD.dv.add([{
    id: 'az-incident', mod: 'operate', e: '🚨', level: 3, mins: 60,
    title: 'Production is broken: find the exact failing service in a microservices system',
    sub: 'What to check first (hint: not the logs), how metrics, traces and logs fit together, and a step-by-step method to go from “checkout is down” to “this line in this service” in minutes.',
    plain: [
      'When production breaks in a system of dozens of microservices, the hard part is rarely the fix — it is <b>finding where</b> the problem is. One click on “Pay” can pass through a gateway, auth, order, inventory, payment, a database, a cache, a queue and a third-party API. When checkout fails, <i>every</i> service on that path reports errors, so the noise hides the one service that actually broke.',
      'The answer is a <b>method</b> plus <b>wiring</b>. The method: confirm the impact → ask what changed → stop the bleeding → narrow down <b>where</b> with metrics → follow one failing request with a <b>trace</b> to find the exact hop → read that service’s <b>logs for that request</b> to learn <b>why</b>. The wiring: every service emits metrics, traces and logs tagged with the same <code>service.name</code> and the same <code>trace_id</code>, so you can jump from a red graph → to one failing request → to its exact log line in three clicks.',
      'So logs are <b>not</b> the first thing to check. In a big system there are far too many of them to tell you <i>where</i>. <b>Metrics tell you THAT something is wrong, traces tell you WHERE, logs tell you WHY — and the change history usually tells you WHAT caused it.</b>',
    ],
    analogy: { e: '🏥', t: 'An emergency room. Triage first (how bad, who is affected) and stabilise the patient (roll back) before the full diagnosis. Vital signs — pulse, blood pressure — are your <b>metrics</b>: they show that something is wrong and roughly where. The CT scan that follows one path through the body is the <b>trace</b>. The lab report on one sample is the <b>log</b>. And the first question every good doctor asks — “what changed: new medication, a fall, something you ate?” — is your <b>deploy and change history</b>.' },
    d: {
      type: 'tabs', tabs: [
        {
          name: '🧵 How one request is tracked', d: {
            type: 'flow', w: 900, h: 380,
            nodes: {
              user: { x: 70, y: 190, e: '👤', l: 'User' },
              gw: { x: 230, y: 190, e: '🚪', l: 'API gateway' },
              order: { x: 410, y: 190, e: '🧾', l: 'order' },
              inv: { x: 590, y: 75, e: '📦', l: 'inventory' },
              db: { x: 790, y: 75, e: '🗄️', l: 'orders-db' },
              pay: { x: 590, y: 190, e: '💳', l: 'payment' },
              psp: { x: 790, y: 190, e: '🏦', l: 'payment provider', w: 150 },
              kafka: { x: 590, y: 310, e: '📨', l: 'Kafka topic' },
              notify: { x: 790, y: 310, e: '✉️', l: 'notify' },
            },
            edges: [['user', 'gw'], ['gw', 'order', 'traceparent'], ['order', 'inv'], ['inv', 'db'], ['order', 'pay'], ['pay', 'psp'], ['order', 'kafka', 'headers'], ['kafka', 'notify']],
            steps: [
              { t: '<b>1 · A trace is born.</b> The request reaches the gateway — the first instrumented hop. OpenTelemetry creates a random 16-byte <b>trace_id</b> (<code>4bf92f35…</code>) and a <b>root span</b>: “GET /api/checkout, started 14:07:31.102”.', hl: ['user', 'gw'], path: ['user', 'gw'], label: 'req' },
              { t: '<b>2 · Context travels with the call.</b> Before calling order, the gateway adds a header: <code>traceparent: 00-4bf92f35…-00f067aa…-01</code> (trace id + its own span id). order reads it and starts a <b>child span</b> with the same trace_id. Its logger stamps <code>trace_id</code> on every log line it writes.', hl: ['gw', 'order'], path: ['gw', 'order'], label: 'traceparent' },
              { t: '<b>3 · Every hop adds a span.</b> order → inventory → the database: each HTTP call, SQL query and cache lookup becomes a span with a start time, a duration, a status and attributes (<code>db.query.text</code>, <code>http.response.status_code</code>, <code>service.version</code>).', hl: ['order', 'inv', 'db'], path: ['order', 'inv', 'db'], label: 'span' },
              { t: '<b>4 · External calls too.</b> payment calls the provider’s API. You can’t instrument their side, but the <b>client span</b> on yours still records exactly how long they took and what they answered.', hl: ['pay', 'psp'], path: ['order', 'pay', 'psp'], label: 'span' },
              { t: '<b>5 · Async hops keep the thread.</b> order publishes <code>order.created</code> to Kafka with the trace context in the <b>message headers</b>. When notify consumes it — maybe seconds later — its span joins the same trace. Without this, every queue would cut your trace in two.', hl: ['kafka', 'notify'], path: ['order', 'kafka', 'notify'], label: 'msg' },
              { t: '<b>6 · A failure bubbles up.</b> The provider times out after 8 s → payment returns 502 → order returns 500 → gateway returns 500. <b>Every span on the path is red</b>, but only the deepest one holds the cause. That is why you read a trace bottom-up.', hl: ['order', 'gw'], bad: ['psp', 'pay'], path: ['psp', 'pay', 'order', 'gw'], label: '500' },
              { t: '<b>7 · Hand the ID to the user.</b> The gateway returns <code>x-request-id: 4bf92f35…</code> (or shows it on the error page). When support pastes it into the ticket, on-call jumps straight to this exact trace — no searching.', hl: ['user', 'gw'], path: ['gw', 'user'], label: 'id' },
              { t: '<b>8 · Shipped in the background.</b> Spans, metrics and logs are batched and exported asynchronously to a <b>collector</b>, so tracing adds microseconds, not milliseconds. The tracing backend stitches spans with the same trace_id into the waterfall you explore below.', hl: ['gw', 'order', 'inv', 'pay', 'notify'] },
            ],
          },
        },
        {
          name: '🛰️ How telemetry reaches your screens', d: {
            type: 'flow', w: 900, h: 400,
            nodes: {
              svc: { x: 110, y: 80, e: '🧩', l: 'Services + OTel SDK', w: 180 },
              infra: { x: 110, y: 200, e: '☸️', l: 'K8s · VMs · DBs · cloud', w: 180 },
              cicd: { x: 110, y: 320, e: '🚀', l: 'CI/CD · flags · config', w: 180 },
              coll: { x: 340, y: 200, e: '🛰️', l: 'OTel Collector', w: 150 },
              met: { x: 565, y: 80, e: '📊', l: 'Metrics store', w: 140 },
              trc: { x: 565, y: 200, e: '🧵', l: 'Trace store', w: 140 },
              log: { x: 565, y: 320, e: '📜', l: 'Log store', w: 140 },
              graf: { x: 790, y: 120, e: '📈', l: 'Dashboards', w: 140 },
              alert: { x: 790, y: 240, e: '🚨', l: 'Alerting', w: 140 },
              oncall: { x: 790, y: 345, e: '📟', l: 'On-call engineer', w: 150 },
            },
            edges: [['svc', 'coll', 'OTLP'], ['infra', 'coll', 'scrape'], ['coll', 'met'], ['coll', 'trc'], ['coll', 'log'], ['met', 'graf'], ['trc', 'graf'], ['log', 'graf'], ['met', 'alert'], ['alert', 'oncall'], ['cicd', 'log', 'events', true]],
            steps: [
              { t: '<b>1 · Instrument every service the same way.</b> The OpenTelemetry SDK (or zero-code auto-instrumentation) wraps HTTP, gRPC, DB, cache and Kafka clients. Every signal carries <b>resource attributes</b>: <code>service.name</code>, <code>service.version</code> (the git SHA), <code>deployment.environment</code>, region, pod.', hl: ['svc'], path: ['svc', 'coll'], label: 'OTLP' },
              { t: '<b>2 · Collect the platform too.</b> Node and container metrics (kubelet / cAdvisor), Kubernetes events (OOMKilled, Evicted, FailedScheduling), database, cache and queue metrics, and your cloud provider’s platform metrics.', hl: ['infra'], path: ['infra', 'coll'], label: 'metrics' },
              { t: '<b>3 · The Collector is the switchboard.</b> Usually an agent on every node (DaemonSet) plus a gateway tier. It batches, retries, adds Kubernetes metadata, <b>redacts PII</b>, does <b>tail sampling</b> (keep 100% of errors and slow traces, ~5% of the boring ones) and fans out to any backend — so changing vendors never means re-instrumenting.', hl: ['coll'] },
              { t: '<b>4 · Metrics</b> — cheap numbers every 15–60 s: request rate, error rate, latency histograms per service; CPU, memory, pool usage, queue lag. Exemplars attach a sample trace_id to a latency bucket. (Prometheus/Mimir, Azure Monitor, CloudWatch.)', hl: ['met'], path: ['coll', 'met'] },
              { t: '<b>5 · Traces</b> — one tree of spans per request, searchable by trace_id, service, status, duration, attribute. (Jaeger, Grafana Tempo, Application Insights, X-Ray.)', hl: ['trc'], path: ['coll', 'trc'] },
              { t: '<b>6 · Logs</b> — structured JSON with <code>trace_id</code> and <code>span_id</code> in every line. (Loki, Elasticsearch/OpenSearch, Log Analytics, CloudWatch Logs.)', hl: ['log'], path: ['coll', 'log'] },
              { t: '<b>7 · Changes are telemetry too.</b> Every deploy, config change, feature-flag flip and infra operation is recorded as an event and drawn as a vertical line on dashboards. It answers the most valuable question in any incident: <i>what changed?</i>', hl: ['cicd'], path: ['cicd', 'log'], label: 'event' },
              { t: '<b>8 · One place to look, linked by IDs.</b> From a spike on a metric → click an exemplar → the trace → “logs for this span”. The shared trace_id and service.name are what make those clicks possible. (Grafana, Azure Monitor workbooks, Datadog, …)', hl: ['graf'], path: ['met', 'graf'] },
              { t: '<b>9 · Page a human on symptoms.</b> Alerts fire on user pain — SLO burn rate, error ratio, p99 — not on causes like “CPU 80%”. The page links the dashboard and the <b>runbook</b>.', hl: ['alert', 'oncall'], path: ['met', 'alert', 'oncall'], label: '!' },
            ],
          },
        },
      ],
    },
    dTry: 'tab 1 shows how a trace_id follows one request through every service; tab 2 shows how all the telemetry reaches the tools you debug with. Press Play on each.',
    remember: 'Impact → What changed? → Mitigate → <b>Metrics</b> say WHERE (who went red first) → <b>Trace</b> says WHICH HOP (deepest error / biggest self time) → <b>Logs</b> by trace_id say WHY → fix, verify on the same graph, postmortem.',
    points: [
      '<b>Step 0 — Organise before you debug.</b> Acknowledge the page, open an incident channel, pick an <b>incident commander</b> (coordinates, decides) separate from the people debugging, and someone on <b>communications</b> (status page, stakeholders). Write a timestamped log of what you see and do — it becomes the postmortem timeline.',
      '<b>Step 1 — Confirm the impact: the symptom, not the cause.</b> Who is affected (all users? one region, one tenant, one app version?), which journey (login, checkout, search?), how badly (error %, latency), and <b>since when, to the minute</b>. Sources: SLO dashboards, synthetic checks, real-user monitoring, support tickets. This sets the severity and gives you a start time to correlate everything else against.',
      '<b>Step 2 — Ask “what changed?” before anything else.</b> Most outages are triggered by a change to a live system (Google’s SRE book puts it at roughly 70%). Look in the minutes before the start time: deploys (any service, not just the red one), config and feature-flag changes, infra operations (node upgrades, scaling, migrations), secret or certificate <b>expiry</b>, DNS, dependency versions, a traffic event (campaign, bot, big customer onboarding) and your cloud provider’s status page. <i>“No deploys today”</i> does not mean nothing changed.',
      '<b>Step 3 — Mitigate before you diagnose.</b> Users don’t care about root cause; they care that it works. If a change lines up with the start time, <b>roll it back</b> or turn the flag off now and debug later. Other levers: fail over to another region, scale out, shed load or rate-limit, take a bad pod or zone out of rotation, open a circuit breaker to a failing dependency. Preserve evidence while you do it: <code>kubectl logs --previous</code>, a heap dump, relabel a pod out of the Service instead of deleting it.',
      '<b>Step 4 — Find WHERE with the golden signals.</b> For every service look at <b>RED</b>: <b>R</b>ate, <b>E</b>rrors, <b>D</b>uration (p95/p99, never just the average). For every resource — DB, cache, queue, node, connection pool — look at <b>USE</b>: <b>U</b>tilisation, <b>S</b>aturation (queues, waiters, lag), <b>E</b>rrors. On the service map, note <b>who went red first</b>: errors propagate upstream one hop at a time, so the first red service is the suspect and the loudest one is often a victim.',
      '<b>Step 5 — Follow one failing request: the trace.</b> Pick an exemplar trace from the spike (or the <code>x-request-id</code> from a ticket). In the waterfall, the culprit is the <b>deepest span with an error</b>, or for slowness the span with the <b>biggest self time</b> — time spent in that span itself, not in its children. The gateway always has the longest bar; that never makes it guilty. Compare with a healthy trace from an hour ago.',
      '<b>Step 6 — Explain WHY with logs, scoped tightly.</b> Now — and only now — open the logs: <code>trace_id = …</code> for that one request, or <code>service = inventory AND level = error</code> for the last 15 minutes. You want the exception message, stack trace, the input that failed and the version that produced it. Add Kubernetes events (OOMKilled, CrashLoopBackOff, probe failures) and the DB’s slow-query log.',
      '<b>Step 7 — Check the floor under the service.</b> Many “app bugs” are resources running out: CPU throttling, memory limit (OOMKilled, exit 137), full disk or inodes, connection-pool or thread-pool exhaustion, DB locks and deadlocks, cache hit rate collapse, queue lag, file descriptors, DNS failures, TLS expiry, and third-party rate limits (429s).',
      '<b>Step 8 — One hypothesis, one change, verify on the same signal.</b> State it (“inventory v2.14 runs 214 queries per request”), test it with data, change one thing, then watch the <b>same metric that paged you</b> recover and stay recovered for 15–30 minutes before closing the incident.',
      '<b>Step 9 — Blameless postmortem.</b> Timeline, impact, root cause <i>and</i> contributing factors (ask “why?” until you reach a process gap, not a person), what went well, and action items with owners in three buckets: <b>detect</b> faster (the alert that would have fired earlier), <b>mitigate</b> faster (runbook, rollback button, canary) and <b>prevent</b> (test, limit, design change).',
      '<b>Before any of this works — the wiring.</b> Every service: OpenTelemetry for traces and metrics, structured JSON logs with <code>trace_id</code>, consistent <code>service.name</code>/<code>version</code>/<code>env</code>, trace context propagated through HTTP, gRPC <i>and</i> queues. Platform: an OTel Collector, a metrics, trace and log backend, deploy events on dashboards, tail sampling. Organisation: a service catalogue (owner, dashboard, runbook per service), SLOs with burn-rate alerts, an on-call rotation.',
    ],
    extra: [
      { title: '🕵️ Incident hunt: you are on call', try: 'a page arrives. Use the tools — each costs minutes, like in real life — then declare the root cause. Try all six incidents; notice how often the loudest service is <i>not</i> the culprit, and compare grepping all logs with following the method.', d: W('incidentHunt') },
      { title: '🧵 Read a trace waterfall', try: 'switch between healthy, slow and failed. Click spans and compare <b>duration</b> with <b>self time</b>.', d: W('traceExplorer') },
      { title: '📈 What the graphs tell you', try: 'hover the charts. In the first, find which line rises first; in the second, compare the average with p99.', d: W('incidentCharts') },
      { title: '🔗 Logs with and without a trace_id', try: 'press “level ERROR”, then click the trace id on an error line. Then switch structured logs off and try to rebuild the same story.', d: W('logCorrelate') },
      { title: '🌳 Triage decision tree: what to do next', d: W('decide', {
        hint: 'Answer as if you have just been paged',
        resultLabel: 'Next move',
        Q: {
          start: { q: 'Are <b>users actually affected</b> right now — errors, slowness or a broken business flow (orders, logins, payments)?', yes: 'change', no: 'r_noimpact', short: 'users affected' },
          change: { q: 'Did <b>anything change</b> shortly before it started — a deploy (any service), config, feature flag, infra operation, secret or certificate expiry, a traffic event?', yes: 'r_rollback', no: 'scope', short: 'something changed' },
          scope: { q: 'Is it <b>everything</b> — all endpoints, all regions, all customers — rather than one slice?', yes: 'shared', no: 'slice', short: 'everything is affected' },
          shared: { q: 'Is a <b>shared dependency</b> unhealthy — database, cache, DNS, identity provider, network, the cloud region’s status?', yes: 'r_dep', no: 'r_sat', short: 'shared dependency unhealthy' },
          slice: { q: 'In a failing trace, does one service show the error or the extra time in its <b>own</b> spans (self time), not just in its calls downstream?', yes: 'r_svc', no: 'ext', short: 'one service owns the time/error' },
          ext: { q: 'Are the slow or failing spans <b>calls to a third party</b> (payment provider, email, maps, partner API)?', yes: 'r_ext', no: 'r_data', short: 'third-party calls' },
        },
        R: {
          r_noimpact: ['Not an incident (yet)', 'A cause-based alert with no user impact. Note it, open a ticket, and fix the alert so it fires on symptoms (SLO burn) instead of waking people for nothing.'],
          r_rollback: ['Roll back first, debug after', 'Undo the change (<code>kubectl rollout undo</code>, flag off, revert config) and watch the paging metric. If it recovers, you have both mitigation and your prime suspect. If not, you have ruled it out in minutes.'],
          r_dep: ['Fix or fail over the shared dependency', 'Everyone depends on it, so everyone is red — the services are victims. Check its USE metrics (connections, CPU, memory, hit rate, lag), fail over, scale it, or shed load until it recovers.'],
          r_sat: ['Look for saturation', 'All traffic is suffering and nothing changed: something is full. Connection pools, thread pools, CPU throttling, memory limits, queue depth, autoscaler at max. Scale out and rate-limit while you find which.'],
          r_svc: ['You have found the service', 'Open its logs filtered by the trace_id, its pods (<code>describe</code>, restarts, OOMKilled), its recent deploys and its own dependencies. Page its owning team via the service catalogue.'],
          r_ext: ['Contain the third-party failure', 'Check the provider’s status page, open the circuit breaker, fail over to a second provider or degrade gracefully (queue the work, “charge later”). Lower timeouts so your threads don’t pile up waiting.'],
          r_data: ['Probably data-dependent', 'Only some requests fail and no service is generally sick: a specific tenant, a huge payload, a bad record, one hot shard or partition, one app version. Group failing traces by attributes (customer, region, version, endpoint) to find what they share.'],
        },
      }) },
      { title: '📡 The signals you collect and what each answers', d: W('stack', { intro: 'click each signal. You need all of them, joined by trace_id and service.name.', layers: [
        { e: '📊', name: 'Metrics', tag: 'THAT + WHERE', cat: 'scale', text: 'Numbers aggregated over time: request rate, error ratio, latency histograms, CPU, memory, pool usage, queue lag. Cheap to keep for months, fast to query, perfect for dashboards and alerts. They tell you <b>that</b> something is wrong and roughly <b>where</b> — not why. Keep label cardinality low (no user_id labels).' },
        { e: '🧵', name: 'Traces', tag: 'WHICH HOP', cat: 'comm', text: 'One tree of spans per request across every service, queue and database. The only signal that shows the <b>path</b> and where time and errors come from. Sampled to control cost — use tail-based sampling so all errors and slow requests are kept.' },
        { e: '📜', name: 'Logs', tag: 'WHY', cat: 'data', text: 'Detailed events: exception, stack trace, the order id, the input that failed. Structured JSON with trace_id and span_id so they join to traces. The most expensive signal at volume — use levels, sampling of debug logs and retention tiers.' },
        { e: '🕒', name: 'Change events', tag: 'WHAT CAUSED IT', cat: 'ship', text: 'Deploys (with version and commit), config changes, flag flips, infra operations, scaling events, secret rotations. Drawn as markers on every dashboard. The cheapest signal and the one that most often solves the incident.' },
        { e: '☸️', name: 'Platform events', tag: 'THE FLOOR', cat: 'ops', text: 'Kubernetes events (OOMKilled, CrashLoopBackOff, Evicted, FailedScheduling, probe failures), node conditions, cloud activity logs, DB slow-query and lock logs. Explains “the app is fine but the ground under it isn’t”.' },
        { e: '🧑‍💻', name: 'RUM & synthetics', tag: 'USER VIEW', cat: 'basics', text: 'Real-user monitoring from browsers and apps (page load, JS errors, by country and device) and synthetic probes that run a login or checkout every minute from several regions. They catch what server-side metrics miss: CDN, DNS, front-end bugs.' },
        { e: '🔥', name: 'Continuous profiles', tag: 'WHICH LINE', cat: 'speed', text: 'Always-on CPU and memory profiling (Pyroscope, Parca, cloud profilers). When a trace says “this service burns 900 ms of self time”, the profile says which function. Optional, but the last step from service to line of code.' },
      ] }) },
      { title: '🔍 Read a structured log line', d: W('annotated', { lang: 'json', title: 'one log line from payment-service', intro: 'every field here exists so you can filter or join on it during an incident.', code: R`
{
  "timestamp": "2026-10-18T14:07:55.139Z",
  "level": "error",
  "service.name": "payment-service",
  "service.version": "3f9c2a1",
  "deployment.environment": "prod",
  "cloud.region": "westeurope",
  "k8s.pod.name": "payment-7d9f8b6c5-x2k4q",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "span_id": "00f067aa0ba902b7",
  "http.route": "POST /charge",
  "order_id": "ord_81723",
  "customer.tier": "gold",
  "duration_ms": 8004,
  "error.type": "UpstreamTimeout",
  "message": "PSP charge timed out after 8000ms (attempt 3/3)"
}`, notes: [
        [2, 3, 'When and how bad', 'ISO-8601 UTC timestamps (never local time) so lines from 40 services sort into one timeline. A real level field lets you filter <code>level=error</code> instead of grepping for the word “error”.'],
        [4, 8, 'Who wrote it — resource attributes', 'Service, <b>version</b> (the git SHA — answers “did the new build do this?”), environment, region, pod. With these you can ask “errors by version” and see a bad deploy instantly. OpenTelemetry semantic-convention names keep them identical across teams and languages.'],
        [9, 10, 'The join keys', '<code>trace_id</code> links this line to the trace and to every other service’s logs for the same request. <code>span_id</code> pins it to the exact span. Logging libraries can inject both automatically from the active OpenTelemetry context.'],
        [11, 13, 'Business context', 'Route, order id, customer tier: lets support search by order id and lets you see whether failures cluster on one endpoint, tenant or tier. Never put passwords, card numbers or tokens here.'],
        [14, 16, 'The actual answer', 'Duration, a machine-readable <code>error.type</code> you can count and group by, and a human message. Messages are for reading; fields are for querying.'],
      ] }) },
      { title: '🔍 Wire OpenTelemetry into a service', d: W('annotated', { lang: 'js', title: 'instrumentation.js (Node.js)', intro: 'about twenty lines give a service traces, metrics and trace-aware logs.', code: R`
// Load before the app:  node --require ./instrumentation.js server.js
const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');
const { OTLPMetricExporter } = require('@opentelemetry/exporter-metrics-otlp-http');
const { PeriodicExportingMetricReader } = require('@opentelemetry/sdk-metrics');
const { resourceFromAttributes } = require('@opentelemetry/resources');

const sdk = new NodeSDK({
  resource: resourceFromAttributes({
    'service.name': 'payment-service',
    'service.version': process.env.GIT_SHA,
    'deployment.environment.name': process.env.ENV || 'dev',
  }),
  traceExporter: new OTLPTraceExporter(),
  metricReader: new PeriodicExportingMetricReader({ exporter: new OTLPMetricExporter() }),
  instrumentations: [getNodeAutoInstrumentations()],
});
sdk.start();

// Environment (set in the Deployment):
//   OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4318
//   OTEL_TRACES_SAMPLER=parentbased_always_on   (sample in the Collector instead)`, notes: [
        [1, 1, 'Load it first', 'Instrumentation patches libraries (http, express, pg, redis, kafkajs…) as they are required, so it must run before your app code. Other languages: a Java agent jar, <code>opentelemetry-instrument</code> for Python, the .NET auto-instrumentation, or the Kubernetes OTel Operator injecting it for you.'],
        [2, 7, 'The pieces', 'The SDK, automatic instrumentations for common libraries, OTLP exporters for traces and metrics, and a resource helper. OTLP is the vendor-neutral protocol every backend accepts.'],
        [9, 14, 'Resource = who am I', 'Attached to every span, metric and log. <code>service.name</code> becomes the node on the service map; <code>service.version</code> lets you compare old vs new build during a rollout.'],
        [15, 16, 'Where to send it', 'To the local OTel Collector (endpoint from the environment). The app never knows whether the data ends up in Jaeger, Tempo, Application Insights or Datadog.'],
        [17, 17, 'Zero-code spans', 'Every inbound request, outbound HTTP call, SQL query, Redis command and Kafka message gets a span, and the <code>traceparent</code> header is injected and read for you. Add manual spans only around important business steps.'],
        [21, 23, 'Configuration by environment', 'Endpoint and sampler come from standard <code>OTEL_*</code> variables. Keeping every span in the app and letting the Collector’s tail sampler decide means errors and slow traces are never thrown away.'],
      ] }) },
    ],
    compare: {
      cols: ['📊 Metrics', '🧵 Traces', '📜 Logs', '🕒 Change events'],
      rows: [
        ['Answers', '<b>Is</b> something wrong? How bad, since when, which service?', '<b>Where</b> in the request path? Which hop is slow or failing?', '<b>Why</b>? Exact error, stack trace, failing input', '<b>What</b> changed right before it started?'],
        ['Shape', 'Numbers over time: counters, gauges, histograms', 'A tree of timed spans per request, joined by trace_id', 'Timestamped events — JSON with trace_id', 'Deploys, config, flags, infra ops, expiries, traffic events'],
        ['Cost', 'Cheap (watch label cardinality)', 'Medium — sample, keep all errors and slow ones', 'Expensive at volume — levels and retention', 'Tiny'],
        ['Use it to', 'Alert, spot the first red service, see trends', 'Find the guilty hop, compare slow vs healthy', 'Read the exception, follow one order', 'Decide to roll back'],
        ['Open source', 'Prometheus, Mimir, VictoriaMetrics', 'Jaeger, Grafana Tempo, Zipkin', 'Loki, Elasticsearch / OpenSearch', 'Git history, Argo CD / Flux, flag audit log'],
        ['Azure', 'Azure Monitor metrics, Managed Prometheus', 'Application Insights (app map, transaction search)', 'Log Analytics (KQL)', 'Activity log, deployment history, App Configuration'],
        ['AWS', 'CloudWatch metrics, Managed Prometheus', 'X-Ray, CloudWatch Application Signals', 'CloudWatch Logs Insights', 'CloudTrail, CodeDeploy history'],
        ['All-in-one SaaS', 'Datadog · New Relic · Dynatrace · Grafana Cloud', 'Datadog APM · Honeycomb · Dynatrace', 'Datadog Logs · Splunk · Elastic Cloud', 'Change tracking in Datadog / PagerDuty'],
      ],
    },
    pick: {
      cols: ['📊 Metrics', '🧵 Traces', '📜 Logs', '🕒 Change history'],
      items: [
        ['Is the checkout error rate above normal right now, and since when?', 0, 'An error-ratio graph answers in one glance; no need to read a single line.'],
        ['Nine services sit in the checkout path. Which one is adding the extra 2 seconds?', 1, 'A slow trace’s waterfall shows the span with the biggest self time — the hop that owns the delay.'],
        ['You know payment is failing. What is the actual exception and stack trace?', 2, 'Logs for that service (ideally filtered by the failing trace_id) hold the exception detail.'],
        ['Errors started at exactly 14:02. Why then?', 3, 'A sharp start time almost always lines up with a deploy, flag flip, config change or expiry.'],
        ['Is the order service’s DB connection pool saturated?', 0, 'Pool usage and waiters are saturation metrics — the S in USE.'],
        ['A customer pasted request id 4bf92f35… into a ticket. What happened to their order?', 1, 'The trace for that id shows every service the request touched and where it failed; then jump to its logs.'],
        ['Emails are late but every API dashboard is green.', 0, 'Consumer lag (a metric) on the queue reveals async failures that request metrics never see.'],
        ['Was it the new version or the old one that threw these errors?', 2, 'Errors grouped by the <code>service.version</code> field in the logs (or a version label on metrics) answer it — another reason to log the version.'],
      ],
    },
    code: [
      { t: 'Steps 1–2 · First five minutes on Kubernetes: what is unhealthy, what changed', c: R`
# What is unhealthy right now?
kubectl get pods -A | grep -vE 'Running|Completed'           # CrashLoopBackOff, Pending, Error, ImagePullBackOff
kubectl get events -A --sort-by=.lastTimestamp | tail -30    # OOMKilled, probe failures, evictions, scheduling
kubectl top pods -n shop --sort-by=cpu                       # who is hot
kubectl top nodes

# What changed? (newest ReplicaSets = newest rollouts)
kubectl get rs -n shop --sort-by=.metadata.creationTimestamp | tail
kubectl rollout history deployment/inventory -n shop
kubectl get deploy -n shop -o custom-columns=NAME:.metadata.name,IMAGE:.spec.template.spec.containers[0].image
helm history shop -n shop                                    # if you deploy with Helm

# Why did this pod die?
kubectl describe pod -n shop <pod>         # Last State: OOMKilled / Error, exit code, probe failures
kubectl logs -n shop <pod> --previous      # logs of the crashed container, not its replacement` },
      { t: 'Step 4 · Find WHERE: RED per service in PromQL', lang: 'promql', note: 'Metric and label names follow the OpenTelemetry HTTP semantic conventions as exported to Prometheus; yours may be named slightly differently (e.g. <code>job</code> instead of <code>service_name</code>).', c: R`
# RATE: requests per second per service
sum by (service_name) (rate(http_server_request_duration_seconds_count[5m]))

# ERRORS: share of 5xx per service. Plot it: the line that rises FIRST is your suspect
  sum by (service_name) (rate(http_server_request_duration_seconds_count{http_response_status_code=~"5.."}[5m]))
/ sum by (service_name) (rate(http_server_request_duration_seconds_count[5m]))

# DURATION: p99 per service from the latency histogram
histogram_quantile(0.99, sum by (service_name, le) (rate(http_server_request_duration_seconds_bucket[5m])))

# SATURATION: CPU throttling and memory close to the limit, per pod
  sum by (pod) (rate(container_cpu_cfs_throttled_periods_total{namespace="shop"}[5m]))
/ sum by (pod) (rate(container_cpu_cfs_periods_total{namespace="shop"}[5m]))

  max by (pod) (container_memory_working_set_bytes{namespace="shop", container!=""})
/ max by (pod) (kube_pod_container_resource_limits{namespace="shop", resource="memory"})` },
      { t: 'Steps 4–6 · The same investigation in Application Insights / Log Analytics (KQL)', lang: 'kql', c: R`
// WHERE: which service (cloud role) is failing, and since when — 5-minute buckets
AppRequests
| where TimeGenerated > ago(2h)
| summarize total = count(), failed = countif(Success == false), p99 = percentile(DurationMs, 99)
    by AppRoleName, bin(TimeGenerated, 5m)
| extend failPct = round(100.0 * failed / total, 1)
| order by TimeGenerated asc

// WHICH HOP: dependencies (SQL, HTTP, queues) seen from the caller — slowest first
AppDependencies
| where TimeGenerated > ago(1h)
| summarize calls = count(), failed = countif(Success == false), p99 = percentile(DurationMs, 99)
    by AppRoleName, Target, DependencyType
| order by p99 desc

// WHY: top exceptions per service
AppExceptions
| where TimeGenerated > ago(1h)
| summarize count() by AppRoleName, ProblemId, OuterMessage
| top 10 by count_

// ONE REQUEST: everything every service recorded for one operation / trace id
let op = "4bf92f3577b34da6a3ce929d0e0e4736";
union AppRequests, AppDependencies, AppExceptions, AppTraces
| where OperationId == op
| project TimeGenerated, AppRoleName, Type, Name, DurationMs, Success, ResultCode, Message, OuterMessage
| order by TimeGenerated asc

// WHAT CHANGED in Azure: successful write/delete operations in the last 3 hours
AzureActivity
| where TimeGenerated > ago(3h) and ActivityStatusValue == "Success"
| where OperationNameValue endswith "/write" or OperationNameValue endswith "/delete"
| project TimeGenerated, Caller, OperationNameValue, ResourceGroup, _ResourceId
| order by TimeGenerated desc` },
      { t: 'Step 6 · WHY: logs for one request (Loki, Elasticsearch, or plain kubectl)', lang: 'logql', c: R`
# Loki (LogQL): every log line of one request, all services, in time order
{namespace="shop"} | json | trace_id="4bf92f3577b34da6a3ce929d0e0e4736"

# Loki: error lines per service in 5-minute buckets — which service started erroring first?
sum by (app) (count_over_time({namespace="shop"} | json | level="error" [5m]))

# Kibana / OpenSearch Dashboards search bar (KQL syntax)
trace.id : "4bf92f3577b34da6a3ce929d0e0e4736"
service.name : "payment-service" and log.level : "error" and not message : "card declined"

# No log platform yet? Grep every pod directly (slow, last resort)
for p in $(kubectl get pods -n shop -o name); do kubectl logs -n shop $p --since=15m | grep 4bf92f35 | sed "s|^|$p |"; done` },
      { t: 'Step 7 · On a VM or node: the 60-second Linux checklist', note: 'Popularised by Brendan Gregg. Run top to bottom; each line rules a resource in or out.', c: R`
uptime                       # load averages: rising or falling?
dmesg -T | tail              # OOM killer, disk errors, dropped packets
vmstat 1 5                   # r = run queue, si/so = swapping, wa = waiting on IO
mpstat -P ALL 1 3            # one CPU pinned at 100% = single-threaded bottleneck
pidstat 1 3                  # which process is using the CPU
iostat -xz 1 3               # %util and await: is the disk saturated?
free -m                      # memory — "available" is the number that matters
sar -n DEV 1 3               # network throughput per interface
sar -n TCP,ETCP 1 3          # retransmits = network trouble
df -h && df -i               # full disk or out of inodes — a classic silent killer
ss -s                        # socket summary: too many connections, TIME_WAIT pile-up
journalctl -u myapp --since "15 min ago" -p err` },
      { t: 'Step 3 · Mitigate: roll back, scale, isolate, switch off', c: R`
# Roll back the suspect: the fastest, safest move after a bad deploy
kubectl rollout undo deployment/inventory -n shop
kubectl rollout status deployment/inventory -n shop

# Out of capacity? Scale out and lift the autoscaler's ceiling
kubectl scale deployment/order -n shop --replicas=8
kubectl patch hpa order -n shop -p '{"spec":{"maxReplicas":12}}'

# Take ONE bad pod out of traffic but keep it for debugging:
# its label no longer matches the Service selector, and the ReplicaSet starts a fresh replacement
kubectl label pod -n shop order-7d9f8b6c5-x2k4q app=order-quarantine --overwrite

# Stop new pods landing on a suspicious node while you look at it
kubectl cordon aks-apps-12345678-vmss000003

# Switch a feature off (Azure App Configuration feature flag)
az appconfig feature disable --name appcs-shop-prod --feature new-checkout --yes` },
      { t: 'Step 9 · A blameless postmortem template', lang: 'md', c: R`
Postmortem: checkout errors, 2026-10-18 14:04–14:26 UTC (SEV-2)

IMPACT
  9% of checkouts failed for 22 minutes (~1,900 orders). No data loss.

TIMELINE (UTC)
  14:02  inventory v2.14.0 deployed by the pipeline
  14:04  errors rise: inventory first, then order, then gateway
  14:09  SLO burn-rate alert pages on-call (5 min after impact began)
  14:13  trace shows 214 SQL queries per /reserve call
  14:15  rollback started; 14:17 errors back to baseline
  14:26  closed after 10 minutes of clean metrics

ROOT CAUSE
  N+1 query introduced in PR #812: one SELECT per line item.

CONTRIBUTING FACTORS
  - No test asserts the number of queries per request
  - Canary step skipped for "small" changes

WENT WELL / WENT BADLY
  + Traces pointed to inventory within 4 minutes
  - Alert fired 5 minutes after users were affected

ACTION ITEMS
  [prevent]  query-count test in CI for /reserve        owner: inventory team   due: 25 Oct
  [mitigate] 10% canary for every deploy                owner: platform team    due: 01 Nov
  [detect]   add a 5-minute burn-rate alert window      owner: SRE              due: 25 Oct` },
    ],
    lab: {
      goal: 'Run a real 15-service shop with full OpenTelemetry wiring on your laptop, break it with feature flags, and find each failure using the method — metrics → trace → logs.',
      cost: 'Free and local. Needs Docker with about 6 GB of memory available. Uses the open-source OpenTelemetry Demo (“Astronomy Shop”), which ships Jaeger, Grafana, Prometheus, OpenSearch and a load generator.',
      steps: [
        { t: 'Start the demo (first run pulls images — give it a few minutes):', code: 'git clone https://github.com/open-telemetry/opentelemetry-demo.git\ncd opentelemetry-demo\ndocker compose up --force-recreate --remove-orphans --detach\ndocker compose ps          # wait until the services are up' },
        'Open the shop at <code>http://localhost:8080</code> and buy something. Then open <b>Jaeger</b> at <code>/jaeger/ui</code>, <b>Grafana</b> at <code>/grafana</code>, the <b>feature flag UI</b> at <code>/feature</code> and the <b>load generator</b> at <code>/loadgen</code> (all on port 8080).',
        '<b>Baseline first.</b> In Jaeger, pick service <code>frontend</code>, find a checkout trace and walk its waterfall: which services does one checkout touch? Note the normal duration. In Grafana, open the demo’s service dashboards and note normal error rate and latency.',
        '<b>Break it.</b> In the flag UI enable the payment failure flag (the demo’s flags include ones such as <code>paymentFailure</code>, <code>productCatalogFailure</code>, <code>recommendationCacheFailure</code> and <code>kafkaQueueProblems</code> — the exact list is shown in the UI). Note the time.',
        '<b>Investigate like on-call.</b> (1) Grafana: which service’s error rate rose first? (2) Jaeger: search for traces with <code>error=true</code>, open one and find the deepest red span. (3) Logs: in Grafana’s Explore (OpenSearch data source), filter by that trace id. Write down the root cause in one sentence.',
        '<b>Mitigate and verify.</b> Turn the flag off (your “rollback”) and watch the same error-rate panel return to baseline.',
        '<b>Play the game for real.</b> Ask a friend to enable one random flag without telling you which. Time yourself from “something’s wrong” to the right root cause. Then try once by grepping <code>docker compose logs</code> only — and compare.',
        'Write a five-line postmortem for one of your incidents using the template above: impact, timeline, root cause, one detect / mitigate / prevent action each.',
      ],
      cleanup: 'docker compose down --remove-orphans',
    },
    gotchas: [
      '<b>Starting with logs.</b> Grepping 40 services for “error” returns thousands of lines that are normal every day (declined cards, bots, client bugs). Use metrics and traces to find <i>where</i>, then read logs for <i>why</i>.',
      '<b>Chasing the loudest alarm.</b> The database at 98% CPU or the gateway at 100% errors is usually a victim. Look at <b>who went red first</b> and whose <b>own</b> span time grew.',
      '<b>Diagnosing before mitigating.</b> If a deploy lines up with the start time, roll it back now. You can study the bad version later, off the critical path.',
      '<b>Destroying the evidence.</b> Deleting or restarting the broken pod throws away its logs and memory. Grab <code>kubectl logs --previous</code>, a heap dump or a profile first, or relabel it out of the Service.',
      '<b>Trusting averages.</b> The average latency can look fine while p99 is 3 s. Alert and graph on percentiles and error ratios.',
      '<b>Broken trace context.</b> A queue, cron job, thread pool or proxy that doesn’t forward <code>traceparent</code> cuts traces in half. Check the async hops and any custom HTTP client.',
      '<b>Head sampling at 1%.</b> The rare failing request is the one you threw away. Use tail-based sampling in the Collector to keep every error and slow trace.',
      '<b>Inconsistent field names.</b> <code>traceId</code> in one service, <code>trace_id</code> in another and <code>requestId</code> in a third — and correlation silently stops working. Adopt OpenTelemetry semantic conventions everywhere.',
      '<b>High-cardinality metric labels.</b> A <code>user_id</code> or <code>order_id</code> label creates millions of time series and can take your metrics backend down. Put those in traces and logs.',
      '<b>“Nothing changed.”</b> Certificates and secrets expire, DNS records change, quotas fill up, a partner changes their API, traffic shifts. Time and traffic are changes too.',
      '<b>Alerting on causes.</b> “CPU &gt; 80%” pages people when users are fine and stays quiet when a pool is exhausted at 20% CPU. Page on symptoms (SLO burn rate), dashboard the causes.',
    ],
    quiz: [
      ['Checkout errors start at 14:04. inventory was deployed at 14:02. What do you do first?', ['Grep all logs for “error”', 'Roll back inventory, then investigate', 'Scale up the database', 'Restart every pod'], 1, 'A change lining up with the start time is the prime suspect, and rollback is the fastest mitigation. If errors don’t drop, you have ruled it out in minutes.'],
      ['In a slow trace: gateway 4.0 s, order 3.98 s, inventory 3.95 s, and inventory’s child DB spans add up to 3.9 s across 214 identical queries. Where is the problem?', ['The gateway — longest bar', 'The database — it holds the time', 'inventory’s code issuing 214 queries (N+1)', 'order'], 2, 'Each DB query is fast; the time comes from the caller making 214 of them. Parent bars are long because they wait on their children.'],
      ['orders-db is at 98% CPU and cart is slow. The redis hit rate dropped from 94% to 3% one minute before. Root cause?', ['orders-db is undersized', 'redis — the cache stopped absorbing reads, so the DB is a victim', 'cart has a bug', 'The network'], 1, 'The first signal to change was the cache. The loudest alarm (the DB) is the downstream victim.'],
      ['What lets you see the log lines of eight different services for one user’s request?', ['Matching timestamps', 'The same trace_id, propagated in the traceparent header and written into every log line', 'Same pod name', 'Log level'], 1, 'W3C Trace Context carries the trace id across every hop; logging it on every line makes the join trivial.'],
      ['Why prefer tail-based sampling for traces?', ['It is cheaper to set up', 'The keep/drop decision is made after the trace completes, so errors and slow traces can always be kept', 'It keeps 100% of traces', 'It removes the need for logs'], 1, 'Head sampling decides at the start, before anyone knows the request will fail.'],
      ['Orders succeed, API dashboards are green, but confirmation emails are 40 minutes late. Where do you look?', ['Gateway latency', 'Consumer lag on the queue and the consumer pods’ health (restarts, OOMKilled)', 'The CDN', 'The login service'], 1, 'Async failures don’t show up in request metrics. Lag and restarts are the signals.'],
      ['RED and USE are two checklists. Which pairing is right?', ['RED for resources, USE for services', 'RED (Rate, Errors, Duration) for services; USE (Utilisation, Saturation, Errors) for resources like DBs, pools and nodes', 'Both are only for databases', 'They are the same'], 1, 'Services serve requests (RED); resources get used up (USE). You need both to find where and why.'],
    ],
    keywords: ['incident commander', 'severity', 'MTTD / MTTR', 'SLO', 'error budget', 'burn-rate alert', 'golden signals', 'RED method', 'USE method', 'saturation', 'OpenTelemetry', 'OTLP', 'OTel Collector', 'trace', 'span', 'self time', 'trace_id', 'traceparent', 'W3C Trace Context', 'exemplar', 'tail-based sampling', 'structured logging', 'correlation ID', 'service map', 'cardinality', 'rollback', 'circuit breaker', 'runbook', 'blameless postmortem'],
    docs: ['Application Map in Application Insights', 'Transaction diagnostics in Application Insights', 'Azure Monitor OpenTelemetry Distro', 'Container insights overview', 'Azure Monitor log search alerts'],
  }]);
})(window.SD);
