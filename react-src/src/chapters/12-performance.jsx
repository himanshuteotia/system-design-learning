import React, { memo, useMemo, useRef, useState } from "react";
import { KeepWhatDiagram } from "../shared/MemoVsCallback";
import {
  Section,
  Callout,
  Summary,
  Figure,
  Btn,
  Segmented,
  Switch,
  Flash,
  Pill,
  CodeBlock,
  useRenderCount,
  Diagram,
  Canvas,
  Box,
  Label,
  Arrow,
  Tree,
  Analogy,
  OneLine,
  Words,
} from "../kit";

/* ------------------------------------------------------------------ */
/* Fig 14.1: click a node, it and everything below it redraws          */
/* ------------------------------------------------------------------ */

const APP_TREE = {
  id: "App",
  label: "App",
  icon: "🏠",
  children: [
    { id: "Header", label: "Header" },
    {
      id: "Dashboard",
      label: "Dashboard",
      children: [
        { id: "Chart", label: "Chart" },
        { id: "Table", label: "Table" },
      ],
    },
    { id: "Footer", label: "Footer" },
  ],
};

function findNode(id, node = APP_TREE) {
  if (node.id === id) return node;
  for (const k of node.children ?? []) {
    const hit = findNode(id, k);
    if (hit) return hit;
  }
  return null;
}

function idsBelow(node, out = []) {
  out.push(node.id);
  (node.children ?? []).forEach((k) => idsBelow(k, out));
  return out;
}

function withTones(node, redraw) {
  const on = redraw?.includes(node.id);
  return {
    ...node,
    tone: on ? "orange" : "purple",
    sub: !redraw ? "click me" : on ? "redraws 🔄" : "stays still",
    children: node.children?.map((k) => withTones(k, redraw)),
  };
}

const ALL_IDS = idsBelow(APP_TREE);

function CascadeTree() {
  const [picked, setPicked] = useState(null);
  const [n, setN] = useState(0);
  const redraw = picked ? idsBelow(findNode(picked)) : [];
  const still = ALL_IDS.filter((id) => !redraw.includes(id));

  function pick(id) {
    setPicked(id);
    setN((x) => x + 1);
  }

  const data = withTones(APP_TREE, picked ? redraw : null);

  return (
    <Figure
      number="14.1"
      title="Click a component to change its state"
      onReset={() => setPicked(null)}
      caption="Click any box to change that component's state. It redraws, and so does every component inside it. Components above it and beside it stay still."
    >
      <div className="d-col ch12-stack">
      <div key={n} className="ch12-flash">
        <Tree data={data} highlight={redraw} dim={picked ? still : []} onSelect={pick} nodeW={124} nodeH={52} gapY={46} />
      </div>
      <div className="d-box tone-orange" style={{ marginTop: 10 }}>
        {picked ? (
          <>
            <strong>{picked}</strong>'s state changed. Redrawing: {redraw.map((id) => <Pill key={id} tone="orange">{id}</Pill>)}
            {still.length > 0 && (
              <>
                {" "}
                Not touched: {still.map((id) => <Pill key={id} tone="gray">{id}</Pill>)}
              </>
            )}
          </>
        ) : (
          <span className="muted">Click a box in the tree above.</span>
        )}
      </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 14.2: the three reasons a component redraws                    */
/* ------------------------------------------------------------------ */

function ReasonsDiagram() {
  const reasons = [
    { x: 10, tone: "orange", icon: "✏️", title: "Its memory changed", sub: "its state was set" },
    { x: 215, tone: "purple", icon: "👪", title: "Its parent redrew", sub: "children redraw too" },
    { x: 420, tone: "blue", icon: "📻", title: "Its context changed", sub: "the radio station it hears" },
  ];
  return (
    <Diagram
      number="14.2"
      title="Three reasons a component redraws"
      caption="After its first draw, only these three things make a component redraw. Notice that “its props changed” is not on the list. New props only arrive because the parent redrew (reason 2)."
    >
      <Canvas width={620} height={250}>
        {reasons.map((r, i) => (
          <g key={r.title}>
            <Label x={r.x + 95} y={18} size={13} weight={800} tone={r.tone}>
              Reason {i + 1}
            </Label>
            <Box x={r.x} y={28} w={190} h={60} tone={r.tone} icon={r.icon} title={r.title} sub={r.sub} />
            <Arrow from={[r.x + 95, 90]} to={[310 + (i - 1) * 50, 172]} tone={r.tone} animated dur={1.6 + i * 0.25} />
          </g>
        ))}
        <Box x={205} y={176} w={210} h={62} tone="purple" icon="🔄" title="Component redraws" sub="runs its function again" active />
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 14.3–14.5: memo is a Do Not Disturb sign                       */
/* ------------------------------------------------------------------ */

function DoNotDisturbDiagram() {
  return (
    <Diagram
      number="14.3"
      title="memo is a “Do Not Disturb” sign"
      caption="The parent redraws. The plain child redraws too. The child with the sign checks its props first: nothing new, so it skips the redraw."
    >
      <Canvas width={600} height={280}>
        <Box x={210} y={10} w={180} h={56} tone="purple" title="Parent" sub="just redrew 🔄" active />

        <Arrow from={[250, 66]} to={[150, 176]} tone="orange" animated />
        <Box x={40} y={178} w={220} h={66} tone="orange" title="Plain child" sub="redraws too 🔄" active />

        <Arrow from={[350, 66]} to={[450, 126]} tone="gray" dashed />
        <Label x={482} y={118} size={18}>✋</Label>
        <line x1={430} y1={160} x2={460} y2={178} stroke="var(--border-strong)" strokeWidth="1.5" />
        <line x1={490} y1={160} x2={460} y2={178} stroke="var(--border-strong)" strokeWidth="1.5" />
        <rect x={390} y={130} width={140} height={30} rx={6} fill="var(--c-red)" />
        <text x={460} y={150} textAnchor="middle" fontSize={11.5} fontWeight={800} style={{ fill: "white" }}>
          DO NOT DISTURB
        </text>
        <Box x={350} y={178} w={220} h={66} tone="green" title="memo child" sub="same props → skip ✓" />

        <Label x={150} y={268} size={13} weight={700} tone="orange">does the work again</Label>
        <Label x={460} y={268} size={13} weight={700} tone="green">saves the work</Label>
      </Canvas>
      <Analogy
        items={[
          { emoji: "🚪", real: "A “Do Not Disturb” sign on a hotel door", react: "memo around a component" },
          { emoji: "🧹", real: "Cleaner only knocks if something is new", react: "Redraw only if the props changed" },
        ]}
      />
    </Diagram>
  );
}

function ChildCard({ kind, name }) {
  const count = useRenderCount();
  const isMemo = kind === "memo";
  return (
    <Flash trigger={count} color={isMemo ? "green" : "orange"} className={`d-box tone-${isMemo ? "green" : "orange"} ch12-child`}>
      <div className="d-row" style={{ justifyContent: "space-between" }}>
        <strong>{isMemo ? "🚪 memo child" : "Plain child"}</strong>
        {isMemo && <span className="ch12-sign">DO NOT DISTURB</span>}
      </div>
      <div style={{ fontSize: 15 }}>👋 Hi, {name}!</div>
      <div className="muted" style={{ fontSize: 13 }}>
        drawn <strong>{count}</strong> {count === 1 ? "time" : "times"}
      </div>
    </Flash>
  );
}

const MemoChildCard = memo(ChildCard);

function MemoPlayground() {
  const [, setTick] = useState(0);
  const [name, setName] = useState("Ada");
  const draws = useRenderCount();
  return (
    <div className="d-col">
      <div className="d-row">
        <Btn variant="primary" small onClick={() => setTick((x) => x + 1)}>
          🔄 Redraw the parent
        </Btn>
        <Btn small onClick={() => setName((x) => (x === "Ada" ? "Sam" : "Ada"))}>
          ✏️ Change the name prop
        </Btn>
      </div>
      <Flash trigger={draws} color="purple" className="d-box tone-purple">
        <strong>Parent</strong> <span className="muted">(drawn {draws} {draws === 1 ? "time" : "times"})</span> passes <code className="inline">name="{name}"</code>
        <div className="d-grid-2" style={{ marginTop: 10 }}>
          <ChildCard kind="plain" name={name} />
          <MemoChildCard kind="memo" name={name} />
        </div>
      </Flash>
    </div>
  );
}

function MemoDemo() {
  const [k, setK] = useState(0);
  return (
    <Figure
      number="14.4"
      title="Try it: hang the sign on one child"
      onReset={() => setK((x) => x + 1)}
      caption="Click “Redraw the parent” a few times. The plain child is drawn again each time. The memo child isn't. Now change the name: both redraw, because the props really changed."
    >
      <MemoPlayground key={k} />
    </Figure>
  );
}

function NewBoxDiagram() {
  return (
    <Diagram
      number="14.5"
      title="Same contents, different box"
      caption="Each redraw makes a brand-new object or function, even if it looks the same. memo compares the boxes, not what's inside, so it thinks the props changed."
    >
      <Canvas width={600} height={180}>
        <Label x={130} y={22} size={13} weight={700}>Redraw 1 makes…</Label>
        <Box x={30} y={34} w={200} h={70} tone="blue" icon="📦" title={'{ color: "red" }'} sub="box #1" mono />
        <Label x={300} y={80} size={38} weight={800} tone="red">≠</Label>
        <Label x={470} y={22} size={13} weight={700}>Redraw 2 makes…</Label>
        <Box x={370} y={34} w={200} h={70} tone="blue" icon="📦" title={'{ color: "red" }'} sub="box #2" mono />
        <Label x={300} y={142} size={14} weight={700} tone="red">
          memo sees a new box → “props changed!” → redraws
        </Label>
        <Label x={300} y={168} size={12.5} tone="gray">
          Fix: keep the same box with useMemo (objects) or useCallback (functions)
        </Label>
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 14.6 + 14.7: useMemo remembers the answer to a slow sum         */
/* ------------------------------------------------------------------ */

function StickyNoteDiagram() {
  const lane = (y, items) =>
    items.map((b, i) => (
      <g key={b.title}>
        <Box x={[10, 200, 430][i]} y={y} w={[150, 190, 180][i]} h={56} tone={b.tone} icon={b.icon} title={b.title} sub={b.sub} />
        {i < 2 && <Arrow from={[[160, 390][i] + 2, y + 28]} to={[[198, 428][i], y + 28]} tone={b.tone} animated />}
      </g>
    ));
  return (
    <Diagram
      number="14.6"
      title="useMemo: write the answer on a sticky note"
      caption="New input? Do the slow sum and write the answer down. Same input as last time? Just read the note. No slow work at all."
    >
      <Canvas width={620} height={220}>
        <Label x={10} y={22} anchor="start" size={13} weight={800} tone="orange">
          First time, or the input changed
        </Label>
        {lane(32, [
          { icon: "🔄", title: "Redraw", tone: "purple" },
          { icon: "🐢", title: "Do the slow sum", sub: "takes time", tone: "orange" },
          { icon: "📝", title: "Write it down", sub: "1 + 2 + … + 10 = 55", tone: "green" },
        ])}
        <Label x={10} y={130} anchor="start" size={13} weight={800} tone="green">
          Same input as last time
        </Label>
        {lane(140, [
          { icon: "🔄", title: "Redraw", tone: "purple" },
          { icon: "📝", title: "Read the note", sub: "instant ⚡", tone: "green" },
          { icon: "✅", title: "Answer: 55", sub: "no slow work", tone: "green" },
        ])}
      </Canvas>
    </Diagram>
  );
}

const SLOW_MS = 80; // pretend work; short enough that the page never feels broken

function slowSum(n) {
  const start = performance.now();
  while (performance.now() - start < SLOW_MS) {
    // pretend this is heavy maths
  }
  return (n * (n + 1)) / 2;
}

function SlowSumBody({ onReset }) {
  const [remember, setRemember] = useState(false);
  const [n, setN] = useState(10);
  const [other, setOther] = useState(0);
  const draws = useRenderCount();
  const info = useRef({ runs: 0, ms: 0 });
  const before = info.current.runs;

  // Without "remember", `other` is a dependency too, so the sum re-runs on every redraw (like plain code would).
  const answer = useMemo(() => {
    const t0 = performance.now();
    const r = slowSum(n);
    info.current.ms = performance.now() - t0;
    info.current.runs += 1;
    return r;
  }, [n, remember ? -1 : other]);

  const ran = info.current.runs !== before;

  return (
    <Figure
      number="14.7"
      title="Try it: remember the slow answer"
      onReset={onReset}
      controls={
        <>
          <Switch checked={remember} onChange={setRemember} label="Use useMemo (keep a sticky note)" />
          <Segmented label="Add up 1 to" value={n} onChange={setN} options={[10, 20, 30].map((v) => ({ value: v, label: String(v) }))} />
        </>
      }
      caption="With useMemo off, click “Redraw” a few times: every redraw does the slow sum. Turn useMemo on and click again: it just reads the note. Change the number and it does the sum once more."
    >
      <div className="d-grid-2">
        <div className="d-col">
          <Btn variant="primary" onClick={() => setOther((x) => x + 1)}>
            🔄 Redraw (change something else)
          </Btn>
          <Flash trigger={other + n * 1000 + (remember ? 0.5 : 0)} color={ran ? "red" : "green"} className={`d-box tone-${ran ? "red" : "green"}`}>
            <div className="d-label">this redraw</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: "var(--tone)" }}>{ran ? `🐢 ${info.current.ms.toFixed(0)} ms` : "⚡ 0 ms"}</div>
            <div style={{ fontSize: 14.5 }}>{ran ? "Did the slow sum." : "Read the sticky note. 📝"}</div>
          </Flash>
          <div className="d-row" style={{ gap: 6 }}>
            <Pill tone="purple">redraws: {draws}</Pill>
            <Pill tone="orange">slow sums done: {info.current.runs}</Pill>
          </div>
        </div>
        <div className="d-col">
          <div className="d-box tone-blue" style={{ fontSize: 16 }}>
            1 + 2 + … + {n} = <strong>{answer}</strong>
          </div>
          <CodeBlock
            highlight={remember ? [1, 3] : [2]}
            code={
              remember
                ? `const answer = useMemo(\n  () => slowSum(n),\n  [n] // redo only if n changes\n);`
                : `// runs on EVERY redraw:\nconst answer = slowSum(n);`
            }
          />
        </div>
      </div>
    </Figure>
  );
}

function SlowSumDemo() {
  const [k, setK] = useState(0);
  return <SlowSumBody key={k} onReset={() => setK((x) => x + 1)} />;
}

/* ------------------------------------------------------------------ */
/* Fig 14.9: should I optimise? flowchart                              */
/* ------------------------------------------------------------------ */

function ShouldIDiagram() {
  return (
    <Diagram
      number="14.9"
      title="Should I optimise?"
      caption="Start at the top. Most of the time the answer is “no”. If something does feel slow, measure first, then fix only the slow part."
    >
      <Canvas width={620} height={360}>
        <Box x={185} y={10} w={250} h={54} tone="blue" icon="🤔" title="Does the app feel slow?" />

        <Arrow from={[230, 64]} to={[130, 120]} tone="green" curve={10} />
        <Label x={170} y={84} anchor="end" size={12} weight={700} tone="green">No (most of the time)</Label>
        <Box x={10} y={124} w={240} h={70} tone="green" icon="✅" title="Leave it alone" sub="plain code is fine" active />

        <Arrow from={[390, 64]} to={[490, 120]} tone="orange" label="Yes" curve={-10} />
        <Box x={370} y={124} w={240} h={60} tone="orange" icon="📏" title="Measure first" sub="React DevTools Profiler" />

        <Arrow from={[490, 184]} to={[490, 212]} tone="gray" />
        <Box x={370} y={214} w={240} h={54} tone="blue" icon="🔍" title="Found the slow part?" />

        <Arrow from={[370, 241]} to={[180, 196]} tone="green" label="No" curve={-20} />

        <Arrow from={[490, 268]} to={[490, 294]} tone="purple" />
        <Label x={498} y={286} anchor="start" size={12} weight={700} tone="purple">Yes</Label>
        <Box x={370} y={296} w={240} h={56} tone="purple" icon="🛠️" title="Fix just that part" sub="memo / useMemo, then measure again" />

        <Label x={130} y={300} size={18} weight={800} tone="green">Usually: no.</Label>
        <Label x={130} y={326} size={15} weight={700} tone="green">Measure first.</Label>
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Chapter                                                             */
/* ------------------------------------------------------------------ */

export const quiz = [
  {
    question: "What is the main difference between useMemo and useCallback?",
    options: [
      "useMemo is for classes, useCallback is for functions",
      "useMemo runs your function and keeps the answer; useCallback keeps the function itself without running it",
      "useCallback makes functions run faster",
      "There is no difference",
    ],
    answer: 1,
    explain: "useMemo keeps a value (the result). useCallback keeps a function, so memo children and dependency lists see the same one.",
  },
  {
    question: "A parent component redraws. What happens to its children?",
    options: ["Nothing", "They redraw too, by default", "They are removed", "Only the first child redraws"],
    answer: 1,
    explain: "When a component redraws, everything inside it redraws too, by default. A child wrapped in memo can skip it if its props are the same.",
  },
  {
    question: "What does memo do?",
    options: [
      "Makes a component skip redrawing when its props are the same",
      "Saves data to the hard drive",
      "Makes every component faster",
      "Stops a component from ever redrawing",
    ],
    answer: 0,
    explain: "memo is a “Do Not Disturb” sign: no new props, no redraw.",
  },
  {
    question: "Your app feels fine. Should you add memo and useMemo everywhere?",
    options: ["Yes, always", "No. Only optimise when something is slow, and measure first", "Yes, but only useMemo", "Only on Fridays"],
    answer: 1,
    explain: "Redraws are usually cheap. Measure first, then fix only the slow part.",
  },
];

export default function Performance() {
  return (
    <>
      <p className="lead">
        React redraws components a lot. Usually that's fast and you never notice. This chapter shows <strong>when</strong> React redraws,
        and two tools to skip work when you really need to: <code className="inline">memo</code> and{" "}
        <code className="inline">useMemo</code>.
      </p>

      <Words
        items={[
          { word: "Re-render", means: "React running a component again to redraw it. Same as “redraw”." },
          { word: "Memoize", means: "Remember an answer so you don't have to work it out again." },
          { word: "memo", means: "A wrapper that lets a component skip redrawing if its props didn't change." },
          { word: "useMemo", means: "A hook that remembers the result of a slow calculation." },
          { word: "useCallback", means: "A hook that keeps the same function between redraws, without running it." },
        ]}
      />

      <Section id="cascade" title="1. A redraw flows down the tree">
        <p>
          Your app is a tree of components. When one component's state changes, it redraws. By default, React also redraws every component
          inside it.
        </p>
        <p>Components above it, or beside it, are not touched. Try it: click a box.</p>
        <CascadeTree />
        <Callout type="key">
          A redraw is not the same as changing the screen. React redraws in memory, compares, and only changes the screen where something is
          different. So most redraws are cheap.
        </Callout>
        <OneLine>When a component redraws, everything inside it redraws too.</OneLine>
      </Section>

      <Section id="reasons" title="2. Three reasons to redraw">
        <p>A component never redraws at random. After its first draw, there are only three reasons.</p>
        <ReasonsDiagram />
        <Callout type="gotcha">
          Reason 2 surprises people. A child redraws when its parent redraws, <strong>even if its props are exactly the same</strong>. That's
          normal, and usually fine.
        </Callout>
        <OneLine>Redraws come from: its own state, its parent, or its context.</OneLine>
      </Section>

      <Section id="memo" title="3. memo: a “Do Not Disturb” sign">
        <p>
          Sometimes a child is slow to draw, and its props rarely change. You can hang a sign on it. That sign is called{" "}
          <code className="inline">memo</code>.
        </p>
        <p>When the parent redraws, React checks the sign. If the props are the same as last time, React skips that child.</p>
        <DoNotDisturbDiagram />
        <MemoDemo />
        <Callout type="info">
          memo only stops reason 2 (the parent redrew). If the child's own state changes, or a context it reads changes, it still redraws.
        </Callout>
        <p>To hang the sign, wrap your component in <code className="inline">memo</code>:</p>
        <CodeBlock
          label="Chart.jsx"
          highlight={[3]}
          code={`import { memo } from "react";

const Chart = memo(function Chart({ data }) {
  // slow drawing here…
  return <svg>…</svg>;
});`}
        />
        <p>One catch. If you pass a new object or function every redraw, memo is fooled. It looks the same to you, but not to React:</p>
        <NewBoxDiagram />
        <OneLine>memo skips a child's redraw when its props haven't changed.</OneLine>
      </Section>

      <Section id="usememo" title="4. useMemo: remember a slow answer">
        <p>
          Sometimes the slow part isn't a whole component. It's one calculation inside it, like sorting a big list. It runs again on every
          redraw, even when its input didn't change.
        </p>
        <p>
          <code className="inline">useMemo</code> remembers the answer. Same input as last time? It hands back the saved answer. New input? It
          works it out again.
        </p>
        <StickyNoteDiagram />
        <SlowSumDemo />
        <OneLine>useMemo remembers a slow answer until its input changes.</OneLine>
      </Section>

      <Section id="memo-vs-callback" title="5. useMemo vs useCallback, in short">
        <p>
          You'll often see <code className="inline">useCallback</code> next to <code className="inline">useMemo</code>. They are cousins: both
          remember something between redraws. useMemo keeps an <strong>answer</strong>. useCallback keeps a <strong>function</strong>, so a memo
          child sees the same one each time.
        </p>
        <KeepWhatDiagram number="14.8" />
        <Callout type="tip" title="Want the full story?">
          They have their own chapter with live demos, a comparison table and practice questions:{" "}
          <a href="#/memo-hooks">🧠 useMemo &amp; useCallback</a>.
        </Callout>
        <OneLine>useMemo keeps an answer. useCallback keeps a function.</OneLine>
      </Section>

      <Section id="should-i" title="6. Should you optimise? Usually not">
        <p>
          memo and useMemo are not free. They add code, and React has to check the props or inputs every time. On fast components they can
          make things slower.
        </p>
        <p>So don't add them everywhere. Wait until something actually feels slow. Then measure it, and fix only that part.</p>
        <ShouldIDiagram />
        <Callout type="analogy">
          Don't buy a faster car before checking if you're stuck in traffic. Measure first. The slow part is often not where you'd guess.
        </Callout>
        <OneLine>Most apps don't need memo. Measure first, then fix the slow part.</OneLine>
      </Section>

      <Summary
        title="Remember"
        items={[
          { term: "Redraw", def: "React runs a component again. Usually cheap." },
          { term: "Flows down", def: "When a component redraws, everything inside it redraws too." },
          { term: "3 reasons", def: "Its state changed, its parent redrew, or its context changed." },
          { term: "memo", def: "A “Do Not Disturb” sign: skip the redraw if the props are the same." },
          { term: "useMemo", def: "Runs your function and keeps the answer until its input changes." },
          { term: "useCallback", def: "Keeps the same function between redraws (doesn't run it). Useful for memo children and dependency lists." },
          { term: "Golden rule", def: "Don't optimise by default. Measure first." },
        ]}
      />
    </>
  );
}
