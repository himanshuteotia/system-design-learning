// Messaging & events questions.
SD.iqAdd([
  {
    id: 'kafka-vs-rabbitmq', cat: 'messaging', level: 2,
    q: 'What is the difference between Kafka and RabbitMQ?',
    short: '<b>Kafka</b> is a <b>distributed log</b>: messages are appended and <b>kept</b> for days; each consumer group tracks its own <b>offset</b>, so many groups can read the same data and even <b>replay</b> it. Built for <b>huge throughput</b> event streaming. <b>RabbitMQ</b> is a <b>message broker / queue</b>: it <b>routes</b> messages (exchanges, routing keys) to queues and <b>deletes them once a worker acks</b>. Built for <b>task distribution</b> and flexible routing.',
    analogy: { e: '📓', t: 'Kafka is a diary: everything written stays, and each reader keeps their own bookmark — you can reread old pages. RabbitMQ is a post office: it sorts each letter to the right mailbox, and once someone takes the letter, it’s gone.' },
    d: { type: 'widget', id: 'kafka-rabbit' },
    compare: {
      cols: ['Kafka', 'RabbitMQ'],
      rows: [
        ['Model', 'Append-only log (topics → partitions)', 'Queues fed by exchanges'],
        ['After reading', 'Message stays (retention: hours–forever)', 'Deleted after ack'],
        ['Who tracks position', 'Consumer (offset)', 'Broker'],
        ['Replay old messages', '✅ Yes — rewind the offset', '❌ No'],
        ['Many readers of same data', 'Each consumer group gets everything', 'Need a queue per reader (fanout)'],
        ['Throughput', 'Very high (millions/sec)', 'High (tens of thousands/sec per node)'],
        ['Ordering', 'Per partition', 'Per queue'],
        ['Routing', 'Simple (topic + partition key)', 'Rich (direct, topic, fanout, headers)'],
        ['Push / pull', 'Consumers pull', 'Broker pushes'],
        ['Best for', 'Event streaming, logs, analytics, event sourcing, CDC', 'Background jobs, RPC, complex routing, per-message acks/priority'],
      ],
    },
    pick: {
      cols: ['Kafka', 'RabbitMQ'],
      items: [
        ['Track every click on a website and feed analytics, search and ML pipelines', 0, 'Huge volume, many independent readers, replay is useful.'],
        ['Send a welcome email after signup (a background job)', 1, 'A simple work queue with acks and retries.'],
        ['Route orders to different queues by country and priority', 1, 'Exchanges and routing keys are RabbitMQ’s strength.'],
        ['Rebuild a new service’s database from the last 30 days of events', 0, 'Only a retained log lets you replay.'],
        ['Stream database changes (CDC) to a data warehouse', 0, 'Ordered, durable, high-throughput log.'],
      ],
    },
    points: [
      '<b>Kafka topic</b> → split into <b>partitions</b> (for parallelism). Messages with the same key go to the same partition, so they stay in order.',
      'A <b>consumer group</b> shares partitions among its members; different groups each get every message.',
      '<b>RabbitMQ</b>: producer → <b>exchange</b> → (routing rules) → <b>queue</b> → consumer. Consumer acks → message removed; no ack → redelivered.',
      'One-liner for the interview: “Kafka is a log you read; RabbitMQ is a queue you drain.”',
    ],
    followups: [
      { q: 'How does Kafka keep order?', a: 'Only inside one partition. Use a partition key (like user_id) so all events of one user land in the same partition.' },
      { q: 'How does Kafka scale consumers?', a: 'Add partitions; each partition is read by one consumer in a group, so max parallelism = number of partitions.' },
      { q: 'Can Kafka do exactly-once?', a: 'Within Kafka, yes, with idempotent producers + transactions. End to end you still want idempotent consumers.' },
    ],
    mistakes: ['Saying one is “better” — they solve different problems.', 'Forgetting that Kafka ordering is per partition, not per topic.'],
    keywords: ['log', 'offset', 'partition', 'consumer group', 'retention', 'exchange', 'routing key', 'ack', 'replay'],
    related: ['queue-vs-pubsub', 'delivery-guarantees', 'why-message-queue'], lesson: 'message-queue',
  },
  {
    id: 'queue-vs-pubsub', cat: 'messaging', level: 1,
    q: 'Message queue vs publish/subscribe?',
    short: 'In a <b>queue</b>, each message goes to <b>exactly one</b> consumer — workers <b>share</b> the work (point-to-point). In <b>pub/sub</b>, each message goes to <b>every</b> subscriber — everyone gets their own copy (broadcast). Use a queue to split tasks; use pub/sub to announce events many services care about.',
    analogy: { e: '📢', t: 'Queue: a stack of tickets at a café — each barista takes a different one. Pub/sub: a radio station — every listener hears every song.' },
    d: {
      type: 'tabs', tabs: [
        { name: 'Queue', d: { type: 'flow', w: 860, h: 260, nodes: { p: { x: 110, y: 130, e: '🛒', l: 'Producer' }, q: { x: 400, y: 130, e: '📬', l: 'Queue' }, w1: { x: 720, y: 60, e: '👷', l: 'Worker 1' }, w2: { x: 720, y: 200, e: '👷', l: 'Worker 2' } }, edges: [['p', 'q'], ['q', 'w1'], ['q', 'w2']], steps: [
          { t: 'Job #1 goes into the queue…', path: ['p', 'q'], label: '#1' }, { t: '…and only Worker 1 gets it.', path: ['q', 'w1'], label: '#1', hl: ['w1'] },
          { t: 'Job #2 → only Worker 2. They split the work.', path: ['p', 'q', 'w2'], label: '#2', hl: ['w2'] }] } },
        { name: 'Pub/Sub', d: { type: 'flow', w: 860, h: 300, nodes: { p: { x: 110, y: 150, e: '🛒', l: 'Order service' }, t: { x: 380, y: 150, e: '📢', l: 'Topic: order-placed' }, a: { x: 720, y: 50, e: '📧', l: 'Email svc' }, b: { x: 720, y: 150, e: '📦', l: 'Inventory svc' }, c: { x: 720, y: 250, e: '📊', l: 'Analytics svc' } }, edges: [['p', 't'], ['t', 'a'], ['t', 'b'], ['t', 'c']], steps: [
          { t: '“Order #42 placed” is published once.', path: ['p', 't'], label: '#42', hl: ['t'] }, { t: 'Email gets a copy…', path: ['t', 'a'], label: '#42', hl: ['a'] },
          { t: 'Inventory gets a copy…', path: ['t', 'b'], label: '#42', hl: ['b'] }, { t: '…Analytics gets a copy. Add a new subscriber any time without touching the order service.', path: ['t', 'c'], label: '#42', hl: ['c'] }] } },
      ],
    },
    compare: { cols: ['Queue', 'Pub/Sub'], rows: [['Each message goes to', 'One consumer', 'All subscribers'], ['Purpose', 'Share work', 'Broadcast events'], ['Example', 'Image resize jobs', '“User signed up” event'], ['Tools', 'SQS, RabbitMQ queue', 'SNS, Kafka topics, Google Pub/Sub, Redis pub/sub']] },
    keywords: ['point-to-point', 'fan-out', 'topic', 'subscriber', 'decoupling'],
    related: ['kafka-vs-rabbitmq', 'why-message-queue'],
  },
  {
    id: 'why-message-queue', cat: 'messaging', level: 1,
    q: 'Why would you use a message queue? What problems does it solve?',
    short: 'A queue lets a service <b>hand off work and reply immediately</b>, while workers process it in the background. It gives <b>decoupling</b> (services don’t call each other directly), <b>buffering of traffic spikes</b>, <b>retries</b> when a worker fails, and easy <b>scaling</b> by adding consumers.',
    analogy: { e: '🎫', t: 'A café cashier puts order tickets on a rail and serves the next customer; baristas pick tickets when free.' },
    d: { type: 'sim', id: 'message-queue' },
    points: ['<b>Decoupling</b>: the producer doesn’t need to know who handles the work or whether they’re up.', '<b>Load levelling</b>: a spike becomes a longer queue, not a crash.', '<b>Reliability</b>: messages wait until a worker acks; failures retry.', '<b>Scalability</b>: add workers when the queue grows (autoscale on queue depth).', 'Cost: eventual processing, harder debugging, duplicates → make consumers idempotent.'],
    followups: [{ q: 'What is a dead-letter queue?', a: 'Where messages go after failing N times, so one “poison” message doesn’t block everything. Someone inspects them later.' }],
    keywords: ['asynchronous processing', 'decoupling', 'load levelling', 'back-pressure', 'dead-letter queue', 'idempotency'],
    related: ['queue-vs-pubsub', 'delivery-guarantees', 'kafka-vs-rabbitmq'], lesson: 'message-queue',
  },
  {
    id: 'delivery-guarantees', cat: 'messaging', level: 3,
    q: 'At-most-once vs at-least-once vs exactly-once delivery? What is idempotency?',
    short: '<b>At-most-once</b>: send and forget — may <b>lose</b> messages, never duplicates. <b>At-least-once</b>: retry until acked — never loses, but may <b>duplicate</b> (the usual choice). <b>Exactly-once</b>: hard end-to-end; in practice we do at-least-once + an <b>idempotent consumer</b> — processing the same message twice has the same effect as once (e.g. remember processed message IDs).',
    analogy: { e: '📨', t: 'At-most-once: drop a letter in the box, hope it arrives. At-least-once: keep sending until they confirm — they might get two copies. Idempotent: they check the letter number and ignore the duplicate.' },
    d: {
      type: 'tabs', tabs: [
        { name: 'At-least-once (duplicate!)', d: { type: 'flow', w: 860, h: 220, nodes: { q: { x: 130, y: 110, e: '📬', l: 'Queue' }, w: { x: 430, y: 110, e: '👷', l: 'Worker' }, db: { x: 740, y: 110, e: '💳', l: 'Payments DB' } }, edges: [['q', 'w'], ['w', 'db']], steps: [
          { t: 'Worker receives “charge ₹500 for order #42”.', path: ['q', 'w'], label: '#42' }, { t: 'It charges the card ✅…', path: ['w', 'db'], label: '₹500', hl: ['db'] },
          { t: '💥 …and crashes before sending the ack.', bad: ['w'] }, { t: 'No ack → the queue redelivers #42. A naive worker charges again: <b>₹1000!</b>', path: ['q', 'w', 'db'], label: '#42 again', bad: ['db'] }] } },
        { name: 'Idempotent consumer', d: { type: 'flow', w: 860, h: 220, nodes: { q: { x: 130, y: 110, e: '📬', l: 'Queue' }, w: { x: 430, y: 110, e: '👷', l: 'Worker' }, db: { x: 740, y: 110, e: '💳', l: 'Payments DB' } }, edges: [['q', 'w'], ['w', 'db']], steps: [
          { t: 'Redelivered “#42” arrives.', path: ['q', 'w'], label: '#42' }, { t: 'Worker checks: “Have I processed #42?” (a unique key / processed-ids table)', path: ['w', 'db', 'w'], label: 'seen?' },
          { t: 'Yes → skip and just ack. Charged exactly once. ✅', hl: ['w'], path: ['w', 'q'], label: 'ack' }] } },
      ],
    },
    compare: { cols: ['At-most-once', 'At-least-once', 'Exactly-once'], rows: [['Can lose messages', 'Yes', 'No', 'No'], ['Can duplicate', 'No', 'Yes', 'No'], ['How', 'Ack before processing / no retry', 'Ack after processing, retry', 'At-least-once + dedupe/transactions'], ['Use for', 'Metrics, logs where loss is OK', 'Most systems', 'Payments, counters (with idempotency)']] },
    keywords: ['ack', 'retry', 'idempotency key', 'deduplication', 'outbox pattern'],
    related: ['kafka-vs-rabbitmq', 'why-message-queue', '2pc-vs-saga'],
  },
]);
