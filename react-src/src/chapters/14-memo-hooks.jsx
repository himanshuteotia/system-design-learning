import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Section,
  Callout,
  Summary,
  Figure,
  Btn,
  Switch,
  Segmented,
  Pill,
  Flash,
  CodeBlock,
  useRenderCount,
  useStepper,
  StepControls,
  Diagram,
  Canvas,
  Box,
  Label,
  Arrow,
  Analogy,
  OneLine,
  Words,
} from "../kit";
import { KeepWhatDiagram, SameBoxDemo, SameThingDiagram, CompareTable, WhichOneFlow, PickTheHook, MemoCallbackMistakes } from "../shared/MemoVsCallback";

/* ------------------------------------------------------------------ */
/* Fig 12.1 — Every redraw runs everything again                       */
/* ------------------------------------------------------------------ */

function RerunDiagram() {
  return (
    <Diagram
      number="12.1"
      title="Every redraw runs your whole component again"
      caption="Each redraw is a fresh run of your function. Every calculation runs again and every function inside is created again. Most of the time that's fine. Sometimes it isn't."
    >
      <Canvas width={620} height={250}>
        {[0, 1, 2].map((i) => {
          const x = 10 + i * 210;
          return (
            <g key={i}>
              <rect x={x} y={10} width={190} height={230} rx={14} fill="var(--bg)" stroke="var(--c-purple)" strokeWidth="2" />
              <Label x={x + 95} y={36} size={14} weight={800} tone="purple">
                Redraw #{i + 1}
              </Label>
              <Box x={x + 14} y={52} w={162} h={52} tone="orange" icon="🐢" title="sort 10,000 items" sub={i === 0 ? "runs" : "runs AGAIN"} />
              <Box x={x + 14} y={116} w={162} h={52} tone="blue" icon="🔧" title="handleClick" sub={`brand new: fn #${i + 1}`} mono />
              <Box x={x + 14} y={180} w={162} h={46} tone="gray" icon="🖥️" title="return <List …/>" mono />
              {i < 2 && <Arrow from={[x + 190, 125]} to={[x + 208, 125]} tone="gray" />}
            </g>
          );
        })}
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 12.2 — useMemo's check, as a flowchart                          */
/* ------------------------------------------------------------------ */

function MemoCheckDiagram() {
  return (
    <Diagram
      number="12.2"
      title="What useMemo does on every redraw"
      caption="useMemo looks at its dependency list. Nothing changed? It hands back the saved answer instantly. Something changed? It runs your function again and saves the new answer."
    >
      <Canvas width={620} height={290}>
        <Box x={205} y={10} w={210} h={50} tone="purple" icon="🔁" title="Component redraws" />
        <Arrow from={[310, 60]} to={[310, 92]} tone="gray" />
        <Box x={160} y={94} w={300} h={56} tone="blue" icon="👀" title="Did anything in [deps] change?" sub="compare with last redraw" />
        <Arrow from={[220, 150]} to={[120, 200]} tone="green" curve={8} />
        <Label x={150} y={170} anchor="end" size={13} weight={800} tone="green">No</Label>
        <Box x={10} y={204} w={230} h={74} tone="green" icon="📝" title="Use the saved answer" sub="fast: nothing is calculated" active />
        <Arrow from={[400, 150]} to={[500, 200]} tone="orange" curve={-8} />
        <Label x={470} y={170} anchor="start" size={13} weight={800} tone="orange">Yes</Label>
        <Box x={380} y={204} w={230} h={74} tone="orange" icon="⚙️" title="Run the function again" sub="then save the new answer" />
      </Canvas>
      <Analogy
        items={[
          { emoji: "📝", real: "A sticky note with the answer to a long sum", react: "The value useMemo saved" },
          { emoji: "🔢", real: "The numbers in the sum", react: "The dependency list" },
        ]}
      />
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 12.3 — Live: slow filter with and without useMemo               */
/* ------------------------------------------------------------------ */

const PRODUCTS = Array.from({ length: 4000 }, (_, i) => ({ id: i, price: (i * 37) % 500 }));

// Deliberately slow so the difference is easy to feel (~60–80 ms).
function slowFilter(maxPrice) {
  const start = performance.now();
  while (performance.now() - start < 70) {
    /* pretend this is heavy work */
  }
  return PRODUCTS.filter((p) => p.price <= maxPrice).length;
}

function SlowFilterDemo() {
  const [useIt, setUseIt] = useState(true);
  const [maxPrice, setMaxPrice] = useState(100);
  const [big, setBig] = useState(false);
  const timing = useRef({ ms: 0, ran: false });
  const runs = useRef(0);

  const t0 = performance.now();
  // When "off", a changing dependency makes useMemo recalculate every redraw — same cost as no useMemo.
  const offKey = useRef(0);
  if (!useIt) offKey.current += 1;
  const count = useMemo(() => {
    runs.current += 1;
    timing.current.ran = true;
    return slowFilter(maxPrice);
  }, [maxPrice, useIt ? 0 : offKey.current]);
  const ms = Math.round(performance.now() - t0);
  const ranThisTime = timing.current.ran;
  timing.current.ran = false;

  return (
    <Figure
      number="12.3"
      title="Try it: a slow calculation, with and without useMemo"
      caption="Click “Bigger text” a few times. That change has nothing to do with the products. Without useMemo the slow filter runs every time (and you can feel the lag). With useMemo it is skipped, until you change the max price."
      controls={
        <div className="d-row">
          <Switch checked={useIt} onChange={setUseIt} label="Use useMemo" />
          <Segmented label="max price" value={maxPrice} onChange={setMaxPrice} options={[{ value: 100, label: "$100" }, { value: 250, label: "$250" }, { value: 400, label: "$400" }]} />
          <Btn small variant="primary" onClick={() => setBig((b) => !b)}>
            🔠 Bigger text (unrelated)
          </Btn>
        </div>
      }
    >
      <div className="d-grid-2">
        <div className="d-box" style={{ fontSize: big ? 20 : 15, transition: "font-size .15s", padding: 16 }}>
          🛒 <strong>{count}</strong> products cost ${maxPrice} or less
        </div>
        <div className="d-col" style={{ gap: 8 }}>
          <div className={`d-box tone-${ranThisTime ? "orange" : "green"}`} style={{ fontSize: 15 }}>
            {ranThisTime ? `🐢 The slow filter ran: ${ms} ms` : `⚡ Used the saved answer: ${ms} ms`}
          </div>
          <span className="muted" style={{ fontSize: 14 }}>
            Slow filter has run <strong>{runs.current}</strong> time{runs.current === 1 ? "" : "s"} in total.
          </span>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 12.4 — The dependency list, step by step                         */
/* ------------------------------------------------------------------ */

const DEP_STEPS = [
  { title: "Redraw 1", deps: "[list = A]", result: "first time: run", tone: "orange", saved: "answer A" },
  { title: "Redraw 2", deps: "[list = A]", result: "same: reuse", tone: "green", saved: "answer A" },
  { title: "Redraw 3", deps: "[list = A]", result: "same: reuse", tone: "green", saved: "answer A" },
  { title: "Redraw 4", deps: "[list = B]", result: "changed: run", tone: "orange", saved: "answer B" },
  { title: "Redraw 5", deps: "[list = B]", result: "same: reuse", tone: "green", saved: "answer B" },
];

function DepsTimeline() {
  const stepper = useStepper(DEP_STEPS.length, { interval: 1300 });
  return (
    <Figure
      number="12.4"
      title="The dependency list decides when to work again"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={DEP_STEPS.length} />}
      caption="Press Play. Orange means the function ran. Green means the saved answer was reused. Only a change in the list makes it run again."
    >
      <Canvas width={640} height={200}>
        {DEP_STEPS.map((s, i) => {
          const x = 8 + i * 127;
          const shown = i <= stepper.step;
          return (
            <g key={s.title} opacity={shown ? 1 : 0.25} style={{ transition: "opacity .3s" }}>
              <Label x={x + 56} y={20} size={13} weight={800}>
                {s.title}
              </Label>
              <Box x={x} y={30} w={112} h={44} tone="blue" title={s.deps} mono active={i === stepper.step} />
              <Box x={x} y={88} w={112} h={56} tone={s.tone} title={s.tone === "orange" ? "⚙️ ran" : "📝 reused"} sub={s.result} active={i === stepper.step} />
              <Label x={x + 56} y={172} size={12} tone="gray">
                saved: {s.saved}
              </Label>
              {i < DEP_STEPS.length - 1 && <Arrow from={[x + 112, 116]} to={[x + 125, 116]} tone="gray" />}
            </g>
          );
        })}
      </Canvas>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 12.5 — Why a new function breaks memo                           */
/* ------------------------------------------------------------------ */

function NewFunctionDiagram() {
  return (
    <Diagram
      number="12.5"
      title="Same-looking function, different box"
      caption="A memo child only skips a redraw if every prop is the same as last time. A function created during the redraw is a new box each time, so the child thinks something changed. useCallback keeps the old box."
    >
      <Canvas width={620} height={250}>
        <Label x={160} y={22} size={14} weight={800} tone="red">Without useCallback</Label>
        <Box x={20} y={36} w={130} h={48} tone="blue" title="fn #1" sub="redraw 1" mono />
        <Box x={170} y={36} w={130} h={48} tone="blue" title="fn #2" sub="redraw 2" mono />
        <Label x={160} y={110} size={14} weight={700} tone="red">
          fn #1 === fn #2 ? ✗ false
        </Label>
        <Arrow from={[160, 120]} to={[160, 158]} tone="red" />
        <Box x={60} y={160} w={200} h={60} tone="red" icon="🔁" title="Memo child redraws" sub="it saw a “new” prop" />

        <line x1={320} y1={16} x2={320} y2={236} stroke="var(--border)" strokeDasharray="5 6" />

        <Label x={470} y={22} size={14} weight={800} tone="green">With useCallback</Label>
        <Box x={340} y={36} w={130} h={48} tone="orange" title="fn #1" sub="redraw 1" mono />
        <Box x={490} y={36} w={120} h={48} tone="orange" title="fn #1" sub="redraw 2" mono />
        <Label x={470} y={110} size={14} weight={700} tone="green">
          fn #1 === fn #1 ? ✓ true
        </Label>
        <Arrow from={[470, 120]} to={[470, 158]} tone="green" />
        <Box x={370} y={160} w={200} h={60} tone="green" icon="😴" title="Memo child skips" sub="nothing changed" />
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 12.6 — Live: a list of rows with onDelete                       */
/* ------------------------------------------------------------------ */

const Row = memo(function Row({ name, onDelete }) {
  const renders = useRenderCount();
  return (
    <Flash trigger={renders} color="orange" className="d-row" style={{ justifyContent: "space-between", padding: "6px 10px", border: "1px solid var(--border)", borderRadius: 10, background: "var(--bg)" }}>
      <span>📄 {name}</span>
      <span className="d-row" style={{ gap: 6 }}>
        <Pill tone={renders > 1 ? "orange" : "gray"}>drawn {renders}×</Pill>
        <Btn small onClick={() => onDelete(name)}>
          🗑
        </Btn>
      </span>
    </Flash>
  );
});

function RowsDemoBody({ onReset }) {
  const [useCb, setUseCb] = useState(false);
  const [items, setItems] = useState(["Invoice.pdf", "Photo.png", "Notes.txt", "Song.mp3"]);
  const [clock, setClock] = useState(0);

  const plainDelete = (name) => setItems((list) => list.filter((n) => n !== name));
  const stableDelete = useCallback((name) => setItems((list) => list.filter((n) => n !== name)), []);
  const onDelete = useCb ? stableDelete : plainDelete;

  return (
    <Figure
      number="12.6"
      title="Try it: rows wrapped in memo, with an onDelete prop"
      onReset={onReset}
      caption="Each row is wrapped in memo. Press “Tick the clock” (it only changes the parent). Without useCallback, every row redraws because onDelete is a new function each time. Turn on useCallback: the rows stay still."
      controls={
        <div className="d-row">
          <Switch checked={useCb} onChange={setUseCb} label="Wrap onDelete in useCallback" />
          <Btn small variant="primary" onClick={() => setClock((c) => c + 1)}>
            ⏰ Tick the clock (parent redraws)
          </Btn>
          <Pill tone="purple">clock: {clock}</Pill>
        </div>
      }
    >
      <div className="d-col" style={{ gap: 8 }}>
        {items.map((n) => (
          <Row key={n} name={n} onDelete={onDelete} />
        ))}
        {items.length === 0 && <span className="muted">All deleted. Press Reset to bring them back.</span>}
      </div>
      <CodeBlock
        highlight={[useCb ? 3 : 2]}
        code={`// remove(name) takes that file out of the list
const onDelete = (name) => remove(name);              // new every redraw
const onDelete = useCallback((name) => remove(name), []); // same every redraw`}
      />
    </Figure>
  );
}

function RowsDemo() {
  const [k, setK] = useState(0);
  return <RowsDemoBody key={k} onReset={() => setK((x) => x + 1)} />;
}

/* ------------------------------------------------------------------ */
/* Fig 12.7 — useCallback and useEffect                                */
/* ------------------------------------------------------------------ */

function EffectDepsDiagram() {
  return (
    <Diagram
      number="12.7"
      title="A function in a useEffect dependency list"
      caption="If an effect depends on a function, and that function is new every redraw, the effect runs after every redraw. useCallback keeps the function the same, so the effect only runs when it should."
    >
      <Canvas width={620} height={200}>
        <Box x={10} y={20} w={180} h={56} tone="purple" icon="🔁" title="Redraw" sub="fetchUser is new" />
        <Arrow from={[190, 48]} to={[236, 48]} tone="red" animated />
        <Box x={240} y={20} w={170} h={56} tone="blue" icon="👀" title="[fetchUser]" sub="changed? yes, again" mono />
        <Arrow from={[410, 48]} to={[456, 48]} tone="red" animated />
        <Box x={460} y={20} w={150} h={56} tone="red" icon="📡" title="Fetch AGAIN" sub="every single redraw" />

        <Box x={10} y={124} w={180} h={56} tone="purple" icon="🔁" title="Redraw" sub="fetchUser kept" />
        <Arrow from={[190, 152]} to={[236, 152]} tone="green" animated />
        <Box x={240} y={124} w={170} h={56} tone="blue" icon="👀" title="[fetchUser]" sub="changed? no" mono />
        <Arrow from={[410, 152]} to={[456, 152]} tone="green" animated />
        <Box x={460} y={124} w={150} h={56} tone="green" icon="😴" title="Effect skipped" sub="only when id changes" />
        <Label x={10} y={112} anchor="start" size={12} weight={800} tone="green">
          WITH useCallback(…, [id])
        </Label>
        <Label x={10} y={14} anchor="start" size={12} weight={800} tone="red">
          WITHOUT useCallback
        </Label>
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Chapter                                                             */
/* ------------------------------------------------------------------ */

export const quiz = [
  {
    question: "What does useMemo give you back?",
    options: ["The function you passed", "The result of running your function", "A new component", "A ref"],
    answer: 1,
    explain: "useMemo runs your function and keeps the answer until a dependency changes.",
  },
  {
    question: "What does useCallback give you back?",
    options: ["The result of running your function", "The same function between redraws", "A promise", "Nothing"],
    answer: 1,
    explain: "useCallback keeps the function itself. It does not run it.",
  },
  {
    question: "When does useMemo run your function again?",
    options: ["Every redraw", "Never", "When something in its dependency list changes", "Only on the first redraw"],
    answer: 2,
    explain: "Same dependencies → saved answer. Changed dependencies → run again.",
  },
  {
    question: "You pass onClick to a plain <button>. Do you need useCallback?",
    options: ["Yes, always", "No. Nothing compares the function, so it gains nothing", "Only in class components", "Only if the button is red"],
    answer: 1,
    explain: "useCallback only helps when something compares the function: a memo child or a dependency list.",
  },
];

export default function MemoHooks() {
  return (
    <>
      <p className="lead">
        Every time a component redraws, React runs your whole function again. Usually that's quick. But sometimes you want React to{" "}
        <strong>remember</strong> something from last time: a slow answer, or a function. That's what <strong>useMemo</strong> and{" "}
        <strong>useCallback</strong> are for.
      </p>

      <Words
        items={[
          { word: "useMemo", means: "Runs your function and remembers the answer until something it depends on changes." },
          { word: "useCallback", means: "Remembers a function, so you get the very same function on every redraw." },
          { word: "Dependency list", means: "The [ ] at the end. The values the hook watches. Change one, and the hook makes a new one." },
          { word: "memo", means: "A wrapper for a component. It skips redrawing if its props are the same as last time." },
        ]}
      />

      <Section id="rerun" title="1. Why remember anything?">
        <p>
          A redraw is a fresh run of your component. Every line runs again. Every calculation is done again. Every function inside is
          created again.
        </p>
        <p>For most components this is fine and fast. It becomes a problem in two cases:</p>
        <ul>
          <li>
            <strong>A slow calculation</strong> runs again even though its input didn't change. 👉 <strong>useMemo</strong>
          </li>
          <li>
            <strong>A new function</strong> is handed to a child that compares its props, so the child redraws for no reason. 👉{" "}
            <strong>useCallback</strong>
          </li>
        </ul>
        <RerunDiagram />
        <OneLine>Each redraw starts from scratch. These two hooks let React keep something from last time.</OneLine>
      </Section>

      <Section id="usememo" title="2. useMemo: remember an answer">
        <p>
          <code className="inline">useMemo</code> takes two things: a function that works out an answer, and a list of the values that answer
          depends on. React runs the function once and saves the answer. On the next redraw it checks the list. If nothing changed, it hands
          back the saved answer without running anything.
        </p>
        <MemoCheckDiagram />
        <CodeBlock
          label="Shop.jsx"
          highlight={[2, 3, 4]}
          code={`function Shop({ products, maxPrice }) {
  const cheap = useMemo(() => {
    return products.filter((p) => p.price <= maxPrice); // slow
  }, [products, maxPrice]); // redo only if these change

  return <List items={cheap} />;
}`}
        />
        <SlowFilterDemo />
        <DepsTimeline />
        <Callout type="tip">
          Use useMemo for <strong>slow</strong> work, like filtering or sorting thousands of items. For small sums, just calculate during
          render. The check itself has a small cost.
        </Callout>
        <OneLine>useMemo runs your function, saves the answer, and reuses it until the dependency list changes.</OneLine>
      </Section>

      <Section id="usecallback" title="3. useCallback: keep the same function">
        <p>
          Functions are values too. Writing <code className="inline">{"const onDelete = () => …"}</code> inside a component creates a brand new
          function on every redraw. It looks identical, but to React it's a different box.
        </p>
        <p>
          That matters when a child is wrapped in <code className="inline">memo</code>. memo skips the redraw only if every prop is the same
          as last time. A new function means “not the same”, so the child redraws anyway.
        </p>
        <NewFunctionDiagram />
        <CodeBlock
          label="Files.jsx"
          highlight={[3, 4, 5]}
          code={`function Files() {
  const [items, setItems] = useState(["a.txt", "b.png"]);
  const onDelete = useCallback((name) => {
    setItems((list) => list.filter((n) => n !== name));
  }, []); // nothing to watch: keep it forever

  return items.map((n) => <Row key={n} name={n} onDelete={onDelete} />);
}`}
        />
        <RowsDemo />
        <p>
          The second place useCallback helps is a <strong>dependency list</strong>. If a <code className="inline">useEffect</code> depends on a
          function, a new function every redraw means the effect runs every redraw.
        </p>
        <EffectDepsDiagram />
        <OneLine>useCallback keeps the same function, so memo children and dependency lists don't see a “new” one.</OneLine>
      </Section>

      <Section id="difference" title="4. The difference, side by side">
        <p>The two hooks are cousins. Both remember something until the dependency list changes. The only difference is what they remember.</p>
        <KeepWhatDiagram number="12.8" />
        <SameBoxDemo number="12.9" />
        <SameThingDiagram number="12.10" />
        <CompareTable />
        <OneLine>useMemo keeps an answer. useCallback keeps a function.</OneLine>
      </Section>

      <Section id="when" title="5. When to use them (and when not)">
        <p>
          These hooks are not free. React has to store the saved value and compare the dependency list on every redraw. On cheap work, that
          can cost more than it saves. So use them for a reason:
        </p>
        <WhichOneFlow number="12.11" />
        <PickTheHook number="12.12" />
        <MemoCallbackMistakes />
        <Callout type="gotcha" title="Don't forget a dependency">
          If your function reads a value but you leave it out of the list, the hook keeps an old version that still sees the old value. Put
          every value from your component that the function uses into the list. The React linter (eslint-plugin-react-hooks) will warn you.
        </Callout>
        <Callout type="info">
          The React Compiler can add useMemo and useCallback for you automatically. It's still worth understanding them, and interviewers ask
          about them a lot.
        </Callout>
        <OneLine>Reach for them when work is slow or something compares the value. Otherwise, skip them.</OneLine>
      </Section>

      <Summary
        title="Remember"
        items={[
          { term: "useMemo", def: "Runs your function and keeps the answer until the dependency list changes." },
          { term: "useCallback", def: "Keeps the same function between redraws. It does not run it." },
          { term: "Dependency list", def: "The values the hook watches. Change one, and the hook makes a new one." },
          { term: "Use useMemo for…", def: "Slow calculations, or keeping an object the same for a memo child." },
          { term: "Use useCallback for…", def: "Functions passed to memo children, or used in a dependency list." },
          { term: "Shortcut", def: "useCallback(fn, deps) is the same as useMemo(() => fn, deps)." },
        ]}
      />
    </>
  );
}
