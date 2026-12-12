import React, { useEffect, useState } from "react";
import {
  Section, Sub, Callout, Summary, Figure, Btn, Segmented, Flash, Pill, CodeBlock, useStepper, StepControls,
  Diagram, Canvas, Box, Label, Arrow, Tree, Flow, Analogy, OneLine, Words,
} from "../kit";

/* ---------- 13.1 The big picture ---------- */

const BIG_STEPS = [
  { icon: "👆", title: "Trigger", text: "Something asks for an update.", tone: "orange" },
  { icon: "📜", title: "Render", text: "React calls your components.", tone: "purple" },
  { icon: "🔍", title: "Compare", text: "Old plan vs new plan.", tone: "pink" },
  { icon: "✏️", title: "Commit", text: "Change only what is different.", tone: "green" },
  { icon: "🖌️", title: "Paint", text: "The browser draws pixels.", tone: "gray" },
  { icon: "⚡", title: "Effects", text: "useEffect code runs (if its deps changed).", tone: "blue" },
];

function BigPicture() {
  const stepper = useStepper(BIG_STEPS.length, { interval: 1500 });
  return (
    <Figure
      number="13.1"
      title="From a click to pixels: the whole journey"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={BIG_STEPS.length} />}
      caption="Press Play, or click a step. Render and Compare happen in memory, out of sight. Only Commit touches the real page."
    >
      <Flow steps={BIG_STEPS} active={stepper.step} onStep={stepper.setStep} />
    </Figure>
  );
}

/* ---------- 13.2 – 13.4 Triggers, batching, snapshot ---------- */

function TriggerDiagram() {
  const rows = [
    { icon: "🚀", title: "First load", sub: "root.render(<App />)", tone: "orange" },
    { icon: "👆", title: "State changes", sub: "setCount(1)", tone: "orange" },
    { icon: "⬇️", title: "Parent renders", sub: "its children render too", tone: "purple" },
    { icon: "📡", title: "Context changes", sub: "its readers render", tone: "purple" },
  ];
  return (
    <Diagram
      number="13.2"
      title="What starts a render?"
      caption="Only two things start a render: the first load and a state update (orange). A render then spreads down to children and to context readers (purple)."
    >
      <Canvas width={620} height={290}>
        {rows.map((r, i) => (
          <g key={r.title}>
            <Box x={10} y={10 + i * 70} w={230} h={56} tone={r.tone} icon={r.icon} title={r.title} sub={r.sub} />
            <Arrow from={[240, 38 + i * 70]} to={[418, 145]} tone={r.tone} animated={i < 2} dashed={i >= 2} curve={(i - 1.5) * 8} />
          </g>
        ))}
        <Label x={340} y={44} tone="orange" weight={700}>starts a render</Label>
        <Label x={340} y={258} tone="purple" weight={700}>spreads it down</Label>
        <Box x={420} y={100} w={190} h={90} tone="purple" icon="📜" title="Render" sub="React calls components" />
      </Canvas>
    </Diagram>
  );
}

function BatchingDiagram() {
  const calls = ["setName('Ada')", "setAge(31)", "setCart([…])"];
  return (
    <Diagram
      number="13.3"
      title="Many updates, one render (batching)"
      caption="Three updates in one click. React puts them in a queue, waits for your click code to finish, then renders once."
    >
      <Canvas width={620} height={230}>
        <Box x={10} y={80} w={120} h={60} tone="orange" icon="👆" title="One click" sub="handleClick()" />
        {calls.map((c, i) => (
          <g key={c}>
            <Arrow from={[130, 110]} to={[168, 40 + i * 70]} tone="orange" />
            <Box x={170} y={20 + i * 70} w={150} h={40} tone="orange" title={c} mono />
            <Arrow from={[320, 40 + i * 70]} to={[358, 110]} tone="orange" animated />
          </g>
        ))}
        <Box x={360} y={70} w={100} h={80} tone="gray" icon="🧺" title="Queue" sub="waits…" dashed />
        <Arrow from={[460, 110]} to={[498, 110]} tone="green" animated label="once" />
        <Box x={500} y={70} w={110} h={80} tone="green" icon="📜" title="1 render" sub="not 3!" />
        <Label x={310} y={222} size={12.5}>React 18 does this everywhere: in clicks, timers and fetch callbacks.</Label>
      </Canvas>
    </Diagram>
  );
}

function SnapshotDiagram() {
  return (
    <Diagram
      number="13.4"
      title="Why the variable doesn't change right away"
      caption="Each render is like a photo. Inside one photo, count never changes. setCount asks for a new photo with the new value."
    >
      <Canvas width={620} height={200}>
        <rect x={10} y={10} width={290} height={180} rx={14} fill="var(--c-blue-soft)" stroke="var(--c-blue)" strokeDasharray="6 5" />
        <Label x={155} y={36} weight={800} tone="blue">📸 This render: count = 0</Label>
        <Box x={26} y={52} w={258} h={56} tone="orange" title="setCount(count + 1)" sub="asks for count = 1 next time" mono />
        <Box x={26} y={120} w={258} h={56} tone="blue" title="console.log(count)" sub="prints 0: this photo has 0" mono />
        <Arrow from={[302, 100]} to={[352, 100]} tone="blue" animated label="next" labelOffset={-10} />
        <rect x={356} y={10} width={254} height={180} rx={14} fill="var(--c-green-soft)" stroke="var(--c-green)" strokeDasharray="6 5" />
        <Label x={483} y={36} weight={800} tone="green">📸 Next render</Label>
        <Box x={376} y={70} w={214} h={64} tone="green" title="count = 1" sub="a new photo, a new value" />
      </Canvas>
    </Diagram>
  );
}

/* ---------- 13.5 – 13.7 Render ---------- */

function ElementsDiagram() {
  return (
    <Diagram
      number="13.5"
      title="Render makes a plan, not a page"
      caption="Your component returns JSX, which becomes a plain JavaScript object (an element). The real page is not touched during render."
    >
      <Canvas width={620} height={240}>
        <rect x={10} y={10} width={400} height={220} rx={14} fill="var(--c-purple-soft)" stroke="var(--c-purple)" strokeDasharray="6 5" />
        <Label x={210} y={34} weight={800} tone="purple">🧠 Render (in memory)</Label>
        <Box x={26} y={70} w={150} h={60} tone="purple" title="Product()" sub="your function" mono />
        <Arrow from={[176, 100]} to={[222, 100]} tone="purple" animated />
        <Box x={226} y={70} w={170} h={60} tone="blue" title="<li>Bread</li>" sub="what you return" mono />
        <Arrow from={[311, 130]} to={[311, 156]} tone="blue" />
        <Label x={320} y={148} anchor="start" size={12} tone="blue" weight={700}>is really</Label>
        <Box x={226} y={158} w={170} h={60} tone="blue" title={'{ type: "li", … }'} sub="a plain object" mono />
        <rect x={430} y={10} width={180} height={220} rx={14} fill="var(--c-green-soft)" stroke="var(--c-green)" />
        <Label x={520} y={34} weight={800} tone="green">🖥️ Real page</Label>
        <Box x={446} y={90} w={148} h={60} tone="green" title="<li> on page" sub="not touched yet" dashed />
        <Arrow from={[396, 188]} to={[460, 152]} tone="gray" dashed />
        <Label x={520} y={200} size={12} tone="gray" weight={700}>only later, in commit</Label>
      </Canvas>
    </Diagram>
  );
}

const CASCADE = {
  id: "app",
  label: "App",
  children: [
    { id: "nav", label: "Navbar", children: [{ id: "logo", label: "Logo" }, { id: "menu", label: "Menu" }] },
    {
      id: "main",
      label: "Main",
      children: [
        { id: "feed", label: "Feed", children: [{ id: "post1", label: "Post" }, { id: "post2", label: "Post" }] },
        { id: "side", label: "Sidebar" },
      ],
    },
  ],
};

function findNode(n, id) {
  if (n.id === id) return n;
  for (const c of n.children ?? []) {
    const f = findNode(c, id);
    if (f) return f;
  }
  return null;
}
function flatten(n, d = 0, out = []) {
  out.push({ id: n.id, label: n.label, d, kids: (n.children ?? []).map((c) => c.id) });
  (n.children ?? []).forEach((c) => flatten(c, d + 1, out));
  return out;
}
function mapTree(n, fn) {
  return { ...n, ...fn(n), children: n.children?.map((c) => mapTree(c, fn)) };
}
const ALL_CASCADE = flatten(CASCADE);

function CascadeTree() {
  const [origin, setOrigin] = useState(null);
  const [level, setLevel] = useState(0);
  const sub = origin ? flatten(findNode(CASCADE, origin)) : [];
  const maxD = sub.length ? Math.max(...sub.map((s) => s.d)) : 0;

  useEffect(() => {
    if (!origin || level >= maxD) return;
    const t = setTimeout(() => setLevel((l) => l + 1), 800);
    return () => clearTimeout(t);
  }, [origin, level, maxD]);

  const lit = sub.filter((s) => s.d <= level).map((s) => s.id);
  const subIds = sub.map((s) => s.id);
  const dim = origin ? ALL_CASCADE.map((s) => s.id).filter((id) => !subIds.includes(id)) : [];
  const flows = sub.filter((s) => s.d === level - 1).flatMap((s) => s.kids.map((k) => ({ from: s.id, to: k, tone: "purple" })));
  const data = mapTree(CASCADE, (n) => ({
    tone: n.id === origin ? "orange" : "purple",
    sub: n.id === origin ? "state changed" : lit.includes(n.id) ? "renders" : undefined,
  }));
  const name = origin ? ALL_CASCADE.find((s) => s.id === origin).label : "";
  const done = origin && level >= maxD;

  return (
    <Figure
      number="13.6"
      title="Try it: a render flows down the tree"
      onReset={() => setOrigin(null)}
      caption="Click any box to “set state” in it. Watch the render flow down to every box inside it. Boxes above it and beside it are left alone."
    >
      <Tree data={data} highlight={lit} dim={dim} flows={flows} onSelect={(id) => { setOrigin(id); setLevel(0); }} nodeW={104} nodeH={48} gapX={14} gapY={44} />
      <div className="d-box tone-purple" style={{ fontSize: 14.5 }}>
        {!origin && "👆 Click a box to give it a state change."}
        {origin && !done && `${name} changed its state. React is calling the components inside it…`}
        {done &&
          (subIds.length === 1
            ? `${name} has nothing inside it, so only ${name} renders. 1 of ${ALL_CASCADE.length} components.`
            : `Done: ${subIds.length} of ${ALL_CASCADE.length} components rendered. ${name} and everything inside it.`)}
      </div>
    </Figure>
  );
}

function PureDiagram() {
  const banned = ["✕ Change the page", "✕ Fetch data", "✕ Edit outside vars"];
  return (
    <Diagram
      number="13.7"
      title="Rendering must be pure: just calculate"
      caption="During render, a component only works out its JSX. Same input, same output. Side jobs go in event handlers or effects."
    >
      <Canvas width={620} height={215}>
        <Box x={10} y={30} w={150} h={60} tone="blue" title="Props + state" sub="same input…" />
        <Arrow from={[160, 60]} to={[228, 60]} tone="blue" animated />
        <Box x={230} y={20} w={160} h={80} tone="purple" icon="📜" title="Component" sub="just calculates" />
        <Arrow from={[390, 60]} to={[458, 60]} tone="green" animated />
        <Box x={460} y={30} w={150} h={60} tone="green" title="JSX" sub="…same output" />
        <Arrow from={[310, 100]} to={[310, 135]} tone="red" dashed />
        <Label x={322} y={123} anchor="start" tone="red" weight={700} size={12.5}>not during render</Label>
        <rect x={10} y={139} width={600} height={68} rx={12} fill="none" stroke="var(--c-red)" strokeDasharray="6 5" />
        {banned.map((b, i) => (
          <Box key={b} x={24 + i * 198} y={151} w={186} h={44} tone="red" title={b} />
        ))}
      </Canvas>
    </Diagram>
  );
}

/* ---------- 13.8 – 13.9 Compare (reconciliation) ---------- */

function RulesDiagram() {
  return (
    <Diagram
      number="13.8"
      title="Three rules React uses to compare"
      caption="Same type in the same spot: keep it and update it. Different type: throw it away and build a new one. Lists: match rows by key."
    >
      <Canvas width={620} height={230}>
        <Label x={105} y={22} weight={800}>1. Same type</Label>
        <Box x={15} y={36} w={180} h={40} tone="blue" title="<p>Cart: 1</p>" mono />
        <Arrow from={[105, 76]} to={[105, 120]} tone="gray" />
        <Box x={15} y={122} w={180} h={40} tone="orange" title="<p>Cart: 2</p>" mono />
        <Label x={105} y={190} tone="green" weight={700}>✔ keep it,</Label>
        <Label x={105} y={208} tone="green" weight={700}>update the text</Label>

        <Label x={315} y={22} weight={800}>2. Different type</Label>
        <Box x={225} y={36} w={180} h={40} tone="red" title="<Counter />" mono />
        <Arrow from={[315, 76]} to={[315, 120]} tone="gray" />
        <Box x={225} y={122} w={180} h={40} tone="green" title="<Timer />" mono />
        <Label x={315} y={190} tone="red" weight={700}>✕ throw away, rebuild</Label>
        <Label x={315} y={208} tone="red" weight={700}>(its state is lost)</Label>

        <Label x={520} y={22} weight={800}>3. A list with keys</Label>
        {["a", "b"].map((k, i) => (
          <Box key={k} x={466 + i * 64} y={36} w={44} h={40} tone="blue" title={k} mono />
        ))}
        {["c", "a", "b"].map((k, i) => (
          <Box key={k} x={440 + i * 56} y={122} w={44} h={40} tone={k === "c" ? "green" : "blue"} title={k} mono />
        ))}
        <Arrow from={[488, 76]} to={[518, 120]} tone="blue" />
        <Arrow from={[552, 76]} to={[574, 120]} tone="blue" />
        <Label x={520} y={190} tone="green" weight={700}>✔ matched by key,</Label>
        <Label x={520} y={208} tone="green" weight={700}>c is new: insert it</Label>
      </Canvas>
    </Diagram>
  );
}

const OLD_ROWS = [
  { t: "<div>", i: 0 },
  { t: "<h1>Shop</h1>", i: 1 },
  { t: "<p>Cart: 1</p>", i: 1 },
  { t: "<Counter /> (5)", i: 1 },
  { t: "<ul>", i: 1 },
  { t: '<li key="a">Apple', i: 2 },
  { t: '<li key="b">Bread', i: 2 },
];
const NEW_ROWS = [
  { t: "<div>", i: 0 },
  { t: "<h1>Shop</h1>", i: 1 },
  { t: "<p>Cart: 2</p>", i: 1 },
  { t: "<Timer />", i: 1 },
  { t: "<ul>", i: 1 },
  { t: '<li key="c">Cherry', i: 2 },
  { t: '<li key="a">Apple', i: 2 },
  { t: '<li key="b">Bread', i: 2 },
];
const PAIRS = [
  { s: 1, l: 0, r: 0, k: "same" },
  { s: 2, l: 1, r: 1, k: "same" },
  { s: 3, l: 2, r: 2, k: "update" },
  { s: 4, l: 3, r: 3, k: "replace" },
  { s: 5, l: 4, r: 4, k: "same" },
  { s: 5, l: 5, r: 6, k: "same" },
  { s: 5, l: 6, r: 7, k: "same" },
  { s: 5, l: null, r: 5, k: "new" },
];
const KINDS = {
  same: { l: "gray", r: "gray", line: "gray", text: "same" },
  update: { l: "orange", r: "orange", line: "orange", text: "update" },
  replace: { l: "red", r: "green", line: "red", text: "replace" },
  new: { r: "green" },
};
const COMPARE_TEXT = [
  "Before and after. React walks both trees from the top and compares the same spot in each.",
  "<div> and <div>: same type in the same spot. Keep it, then look inside.",
  "<h1>Shop</h1> and <h1>Shop</h1>: nothing changed. Nothing to do.",
  "<p> and <p>: same type, but the text changed. Keep the <p> and update only its text.",
  "<Counter> and <Timer>: different types! Remove Counter (its state, 5, is lost) and build a new Timer.",
  "A list: React matches rows by key, not by position. a ↔ a and b ↔ b are kept. Key c is new, so it gets inserted.",
  "Done. The change list is short: update 1 text, remove Counter, add Timer, insert Cherry.",
];
const COMPARE_LABELS = ["Start", "<div>", "<h1>", "<p>", "Counter vs Timer", "The list", "Result"];

function CompareStepper() {
  const stepper = useStepper(COMPARE_TEXT.length, { interval: 2200 });
  const { step } = stepper;
  const y = (r) => 48 + r * 40;
  const tone = (side, idx) => {
    const p = PAIRS.find((p) => p[side] === idx && p.s <= step);
    return p ? KINDS[p.k][side] : "blue";
  };
  const active = (side, idx) => PAIRS.some((p) => p[side] === idx && p.s === step);

  return (
    <Figure
      number="13.9"
      title="Step through a comparison"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={COMPARE_TEXT.length} labels={COMPARE_LABELS} />}
      caption="Press Next. Gray = same, orange = update, red = removed, green = new. Watch the list rows: they match by key, even though they moved."
    >
      <Canvas width={620} height={380}>
        <Label x={125} y={26} weight={800}>Before (old plan)</Label>
        <Label x={495} y={26} weight={800}>After (new plan)</Label>
        {PAIRS.filter((p) => p.s <= step && p.l !== null).map((p) => {
          const kind = KINDS[p.k];
          return (
            <g key={`${p.l}-${p.r}`}>
              <Arrow from={[240, y(p.l) + 16]} to={[378 + NEW_ROWS[p.r].i * 20, y(p.r) + 16]} tone={kind.line} dashed={p.k === "replace"} />
              {p.l === p.r && (
                <Label x={310} y={y(p.l) + 10} tone={kind.line} weight={700} size={12}>
                  {kind.text}
                </Label>
              )}
            </g>
          );
        })}
        {OLD_ROWS.map((r, idx) => (
          <Box key={`o${idx}`} x={10 + r.i * 20} y={y(idx)} w={230 - r.i * 20} h={32} rx={8} tone={tone("l", idx)} active={active("l", idx)} title={r.t} mono />
        ))}
        {NEW_ROWS.map((r, idx) => (
          <Box key={`n${idx}`} x={380 + r.i * 20} y={y(idx)} w={230 - r.i * 20} h={32} rx={8} tone={tone("r", idx)} active={active("r", idx)} title={r.t} mono />
        ))}
      </Canvas>
      <div className="d-box tone-pink" style={{ fontSize: 14.5 }}>
        🔍 {COMPARE_TEXT[step]}
        {step === COMPARE_TEXT.length - 1 && (
          <div className="d-row" style={{ marginTop: 8, gap: 6 }}>
            <Pill tone="orange">✏️ update &lt;p&gt; text</Pill>
            <Pill tone="red">➖ remove Counter</Pill>
            <Pill tone="green">➕ add Timer</Pill>
            <Pill tone="green">➕ insert Cherry</Pill>
          </div>
        )}
      </div>
    </Figure>
  );
}

/* ---------- 13.10 Commit and paint ---------- */

function CommitDiagram() {
  const changes = [
    { icon: "✏️", title: "Update text", sub: "Cart: 1 → Cart: 2", tone: "orange", to: 85 },
    { icon: "➖", title: "Remove", sub: "<Counter>", tone: "red", to: 118 },
    { icon: "➕", title: "Add", sub: "<Timer>", tone: "green", to: 150 },
    { icon: "➕", title: "Insert", sub: "<li> Cherry", tone: "green", to: 188 },
  ];
  const spot = (y, h, tone, text, extra = {}) => (
    <g>
      <rect x={298} y={y} width={164} height={h} rx={7} fill={tone ? `var(--c-${tone}-soft)` : "var(--bg-sunken)"} stroke={tone ? `var(--c-${tone})` : "var(--border)"} strokeDasharray={extra.dashed ? "5 4" : undefined} />
      <text x={310} y={y + h / 2 + 5} fontSize={13} style={{ fill: "var(--text)", textDecoration: extra.strike ? "line-through" : undefined, opacity: extra.strike ? 0.55 : 1 }}>
        {text}
      </text>
    </g>
  );
  return (
    <Diagram
      number="13.10"
      title="Commit: apply the change list, then the browser paints"
      caption="React makes only the changes on its list. Everything else on the page is left exactly as it was. Then the browser draws the new pixels."
    >
      <Canvas width={620} height={280}>
        <Label x={115} y={22} weight={800} tone="orange">📝 Change list</Label>
        {changes.map((c, i) => (
          <g key={c.sub}>
            <Box x={10} y={36 + i * 60} w={200} h={50} tone={c.tone} icon={c.icon} title={c.title} sub={c.sub} />
            <Arrow from={[210, 61 + i * 60]} to={[294, c.to]} tone={c.tone} animated />
          </g>
        ))}
        <rect x={286} y={10} width={188} height={262} rx={12} fill="var(--bg-elev)" stroke="var(--border-strong)" strokeWidth="2" />
        <circle cx={302} cy={24} r={4} fill="var(--c-red)" />
        <circle cx={315} cy={24} r={4} fill="var(--c-orange)" />
        <circle cx={328} cy={24} r={4} fill="var(--c-green)" />
        <Label x={298} y={56} anchor="start" weight={800} size={14}>🛍 Shop</Label>
        {spot(72, 26, "orange", "Cart: 2")}
        {spot(106, 24, "red", "Counter", { dashed: true, strike: true })}
        {spot(138, 24, "green", "⏱ Timer")}
        {spot(176, 24, "green", "• Cherry")}
        {spot(206, 24, null, "• Apple")}
        {spot(236, 24, null, "• Bread")}
        <Arrow from={[474, 110]} to={[506, 80]} tone="gray" />
        <Box x={508} y={40} w={102} h={64} tone="gray" icon="🖌️" title="Paint" sub="browser draws" />
        <Arrow from={[559, 104]} to={[559, 156]} tone="green" animated />
        <Box x={508} y={158} w={102} h={64} tone="green" icon="👀" title="Seen!" sub="new pixels" />
      </Canvas>
    </Diagram>
  );
}

/* ---------- 13.11 Effects timeline ---------- */

function EffectsTimeline() {
  const marks = [
    { title: "Render", sub: "run components", tone: "purple", notes: ["in memory"] },
    { title: "Commit", sub: "DOM updated", tone: "green", notes: ["page changed"] },
    { title: "Layout effect", sub: "useLayoutEffect", tone: "pink", notes: ["1. old cleanup", "2. new effect", "before paint"] },
    { title: "🖌️ Paint", sub: "you see it", tone: "gray", notes: ["browser's job"] },
    { title: "Effect", sub: "useEffect", tone: "blue", notes: ["1. old cleanup", "2. new effect", "after paint"] },
  ];
  return (
    <Diagram
      number="13.11"
      title="When do effects run? A timeline"
      caption="useLayoutEffect runs after the page changes but before you can see it. useEffect runs after that, usually once the browser has painted. Each one cleans up its old run first."
    >
      <Canvas width={620} height={250}>
        <Arrow from={[16, 120]} to={[606, 120]} tone="gray" animated dur={5} />
        <Label x={600} y={142} anchor="end" size={12} italic>time →</Label>
        {marks.map((m, i) => {
          const cx = 70 + i * 120;
          return (
            <g key={m.title}>
              <Box x={cx - 57} y={30} w={114} h={60} tone={m.tone} title={m.title} sub={m.sub} />
              <line x1={cx} y1={90} x2={cx} y2={114} stroke={`var(--c-${m.tone})`} strokeWidth="2" />
              <circle cx={cx} cy={120} r={6} fill={`var(--c-${m.tone})`} />
              {m.notes.map((n, j) => (
                <Label key={n} x={cx} y={160 + j * 20} size={12.5} tone={j === m.notes.length - 1 && m.notes.length > 1 ? m.tone : undefined} weight={j === m.notes.length - 1 && m.notes.length > 1 ? 800 : 500}>
                  {n}
                </Label>
              ))}
            </g>
          );
        })}
      </Canvas>
    </Diagram>
  );
}

/* ---------- 13.12 – 13.13 Fiber and urgent updates ---------- */

function FiberDiagram() {
  const cards = [
    { t: "App", s: "done ✓", tone: "green" },
    { t: "Header", s: "done ✓", tone: "green" },
    { t: "List", s: "done ✓", tone: "green" },
    { t: "Row 1", s: "next", tone: "purple", active: true },
    { t: "Row 2", s: "to do", tone: "gray" },
    { t: "Row 3", s: "to do", tone: "gray" },
  ];
  return (
    <Diagram
      number="13.12"
      title="Fiber: render work cut into small cards"
      caption="React keeps one small work card (a fiber) for each component. It does one card at a time. In a non-urgent render, it checks between cards for something more urgent."
    >
      <Canvas width={620} height={190}>
        <Label x={310} y={22} weight={800}>One work card per component</Label>
        <Label x={312} y={52} tone="orange" weight={800}>⏸ Anything urgent?</Label>
        <Arrow from={[312, 58]} to={[312, 84]} tone="orange" />
        {cards.map((c, i) => (
          <Box key={c.t} x={10 + i * 102 + (i >= 3 ? 4 : 0)} y={88} w={90} h={56} tone={c.tone} title={c.t} sub={c.s} active={c.active} />
        ))}
        <Label x={310} y={176} size={12.5}>React can stop between cards, do the urgent job, then come back.</Label>
      </Canvas>
    </Diagram>
  );
}

function UrgentDemo() {
  const [mode, setMode] = useState("pieces");
  const big = mode === "big";
  const chunk = (i, x, tone = "purple") => <rect key={i} x={x} y={96} width={34} height={44} rx={6} fill={`var(--c-${tone}-soft)`} stroke={`var(--c-${tone})`} strokeWidth="2" />;
  return (
    <Figure
      number="13.13"
      title="Try it: a slow render and a key press"
      controls={
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "big", label: "One big job" },
            { value: "pieces", label: "Small pieces (transition)" },
          ]}
        />
      }
      caption={
        big
          ? "One big job: React can't stop. Your key press waits until the whole list is done, so typing feels stuck."
          : "Small pieces: React pauses the slow list, shows your letter right away, then starts the list again with the newest text."
      }
    >
      <Canvas width={620} height={210}>
        <Label x={170} y={34} tone="orange" weight={800}>⌨️ You press a key</Label>
        <Arrow from={[170, 42]} to={[big ? 170 : 200, 92]} tone="orange" />
        {big ? (
          <>
            <Box key="big" x={20} y={96} w={480} h={44} tone="purple" title="Render 5,000 rows (can't stop)" />
            <Box key="late" x={510} y={96} w={90} h={44} tone="orange" title="key" />
            <Arrow from={[176, 70]} to={[548, 94]} tone="red" dashed curve={-30} label="waits…" />
          </>
        ) : (
          <>
            {[0, 1, 2, 3].map((i) => chunk(i, 20 + i * 38))}
            <Box key="soon" x={176} y={96} w={64} h={44} tone="orange" title="key" active />
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => chunk(`b${i}`, 250 + i * 38))}
            <Label x={95} y={160} size={12} tone="purple" weight={700}>list, piece by piece</Label>
            <Label x={420} y={160} size={12} tone="purple" weight={700}>list again, with the new text</Label>
          </>
        )}
        <line x1={20} y1={186} x2={600} y2={186} stroke="var(--border-strong)" strokeWidth="2" />
        <Label x={600} y={204} anchor="end" size={12} italic>time →</Label>
      </Canvas>
      <div className="d-row" style={{ justifyContent: "center" }}>
        {big ? <Pill tone="red">❌ Typing feels stuck</Pill> : <Pill tone="green">✅ Typing feels smooth</Pill>}
      </div>
    </Figure>
  );
}

/* ---------- 13.14 Watch it all happen: a tiny shop ---------- */

const PRODUCTS = [
  { id: "apple", icon: "🍎", name: "Apple" }, { id: "bread", icon: "🍞", name: "Bread" }, { id: "milk", icon: "🥛", name: "Milk" },
];
const PHASES = [
  { icon: "👆", title: "Trigger", tone: "orange" }, { icon: "📜", title: "Render", tone: "purple" }, { icon: "🔍", title: "Compare", tone: "pink" },
  { icon: "✏️", title: "Commit", tone: "green" }, { icon: "🖌️", title: "Paint", tone: "gray" }, { icon: "⚡", title: "Effect", tone: "blue" },
];
const SIM_LABELS = ["Ready", ...PHASES.map((p) => p.title)];
const sum = (cart) => Object.values(cart).reduce((a, b) => a + b, 0);

function shopTree(step, target) {
  const changed = ["header", target];
  const tone = (id) => {
    if (step === 1 && id === "app") return "orange";
    if (step === 3 && changed.includes(id)) return "pink";
    if ((step === 4 || step === 5) && changed.includes(id)) return "green";
    if (step === 6 && id === "header") return "blue";
    return "purple";
  };
  const node = (id, label, sub, children) => ({ id, label, sub, tone: tone(id), children });
  return node("app", "App", "holds cart state", [
    node("header", "Header", "shows count"),
    node("list", "ProductList", undefined, PRODUCTS.map((p) => node(p.id, "Product", `${p.icon} ${p.name}`))),
  ]);
}

function treeView(step, target) {
  const all = ["app", "header", "list", ...PRODUCTS.map((p) => p.id)];
  const changed = ["header", target];
  if (step === 1) return { highlight: ["app"], dim: [], flows: [] };
  if (step === 2)
    return {
      highlight: all,
      dim: [],
      flows: [
        { from: "app", to: "header", tone: "purple" },
        { from: "app", to: "list", tone: "purple" },
        ...PRODUCTS.map((p) => ({ from: "list", to: p.id, tone: "purple" })),
      ],
    };
  if (step >= 3 && step <= 5) return { highlight: changed, dim: all.filter((id) => !changed.includes(id)), flows: [] };
  if (step === 6) return { highlight: ["header"], dim: all.filter((id) => id !== "header"), flows: [] };
  return { highlight: [], dim: [], flows: [] };
}

function ShopSimulation() {
  const [prev, setPrev] = useState({});
  const [next, setNext] = useState({});
  const [target, setTarget] = useState(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = SIM_LABELS.length - 1;

  useEffect(() => {
    if (!playing) return;
    if (step >= last) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setStep((s) => s + 1), 2000);
    return () => clearTimeout(t);
  }, [playing, step, last]);

  function add(id) {
    setPrev(next);
    setNext({ ...next, [id]: (next[id] ?? 0) + 1 });
    setTarget(id);
    setStep(1);
    setPlaying(true);
  }
  function reset() {
    setPrev({});
    setNext({});
    setTarget(null);
    setStep(0);
    setPlaying(false);
  }

  const s = target ? step : 0;
  const controls = {
    step: s,
    playing,
    setStep: (i) => target && setStep(i),
    next: () => target && setStep((x) => Math.min(last, x + 1)),
    prev: () => setStep((x) => Math.max(0, x - 1)),
    play: () => {
      if (!target) return add("bread");
      if (step >= last) setStep(1);
      setPlaying(true);
    },
    pause: () => setPlaying(false),
  };

  const screen = s >= 5 ? next : prev;
  const titleCount = sum(s >= 6 ? next : prev);
  const p = PRODUCTS.find((x) => x.id === target);
  const a = target ? prev[target] ?? 0 : 0;
  const b = target ? next[target] ?? 0 : 0;
  const view = treeView(s, target);
  const rows = [
    { what: "🛒 badge in Header", old: String(sum(prev)), now: String(sum(next)) },
    ...PRODUCTS.map((x) => ({
      what: `${x.icon} ${x.name} row`,
      old: prev[x.id] ? `×${prev[x.id]}` : "no badge",
      now: next[x.id] ? `×${next[x.id]}` : "no badge",
    })),
  ];
  const phase = s > 0 ? PHASES[s - 1] : { icon: "👋", title: "Ready", tone: "gray" };

  return (
    <Figure
      number="13.14"
      title="Watch it happen: one click in a tiny shop"
      onReset={reset}
      controls={<StepControls stepper={controls} total={SIM_LABELS.length} labels={SIM_LABELS} />}
      caption="Click “Add” on any product (or press Play). Each step waits 2 seconds; press Pause to read. Click Add again to see an update instead of an insert."
    >
      <div className="ch13-wrap">
        <div className="ch13-sim">
          <div className="d-col">
            <span className="d-label">🖥️ The screen</span>
            <div className="ch13-browser">
              <div className="ch13-tab">
                <Flash trigger={titleCount} color="blue" className="ch13-tab-title">
                  🌐 Shop ({titleCount})
                </Flash>
              </div>
              <Flash trigger={JSON.stringify(screen)} color="green" className="ch13-screen">
                <div className="ch13-shop-head">
                  <strong>🛍 Shop</strong>
                  <span className="ch13-badge">🛒 {sum(screen)}</span>
                </div>
                {PRODUCTS.map((x) => (
                  <div key={x.id} className="ch13-prod">
                    <span>
                      {x.icon} {x.name}
                    </span>
                    {screen[x.id] > 0 && <Pill tone="blue">×{screen[x.id]}</Pill>}
                    <Btn small onClick={() => add(x.id)}>
                      Add
                    </Btn>
                  </div>
                ))}
              </Flash>
            </div>
            {s >= 1 && s <= 4 && <Pill tone="gray">👀 Screen not changed yet</Pill>}
            {s >= 5 && <Pill tone="green">👀 Screen updated</Pill>}
          </div>
          <div className="d-col ch13-tree">
            <span className="d-label">🌳 The component tree</span>
            <Tree data={shopTree(s, target)} highlight={view.highlight} dim={view.dim} flows={view.flows} nodeW={120} nodeH={48} gapX={12} gapY={44} />
          </div>
        </div>

        <div className="ch13-phases">
          {PHASES.map((ph, i) => (
            <span key={ph.title} className={`ch13-phase tone-${ph.tone} ${s === i + 1 ? "is-current" : s > i + 1 ? "is-done" : ""}`}>
              {ph.icon} {ph.title}
            </span>
          ))}
        </div>

        <div className={`ch13-panel tone-${phase.tone}`} key={`${s}-${target}`}>
          <div className="ch13-panel-title">
            {phase.icon} {s > 0 ? `Step ${s}: ${phase.title}` : "Ready"}
          </div>
          {s === 0 && <p>Click “Add” on any product in the shop. Then watch each step, one at a time.</p>}
          {s === 1 && (
            <p>
              You clicked Add on {p.icon} {p.name}. The click handler calls <code className="inline">setCart(…)</code>, and the cart state lives in{" "}
              <strong>App</strong>. That asks React for a new render. Nothing on the screen has changed yet.
            </p>
          )}
          {s === 2 && (
            <>
              <p>
                React calls <strong>App()</strong> again. Everything below App renders too, so 6 functions run. This all happens in memory. The page
                is still untouched.
              </p>
              <div className="d-row" style={{ gap: 6 }}>
                {["App()", "Header()", "ProductList()", "Product(🍎)", "Product(🍞)", "Product(🥛)"].map((f) => (
                  <Pill key={f} tone="purple">{f}</Pill>
                ))}
              </div>
            </>
          )}
          {s === 3 && (
            <>
              <p>React compares the new plan with the old one, spot by spot. Only 2 things are different:</p>
              <div className="ch13-table">
                {rows.map((r) => (
                  <div key={r.what} className={r.old !== r.now ? "is-changed" : ""}>
                    <span>{r.what}</span>
                    <span className="d-mono">
                      {r.old} → {r.now}
                    </span>
                    <span>{r.old !== r.now ? "✏️ changed" : "✔ same"}</span>
                  </div>
                ))}
              </div>
            </>
          )}
          {s === 4 && (
            <>
              <p>React changes the real page (the DOM). Just 2 small changes. Everything else is left alone:</p>
              <div className="d-col" style={{ gap: 6 }}>
                <div className="d-box tone-orange">
                  ✏️ Update the cart badge text: {sum(prev)} → {sum(next)}
                </div>
                {a === 0 ? (
                  <div className="d-box tone-green">➕ Insert a new “×1” badge in the {p.name} row</div>
                ) : (
                  <div className="d-box tone-orange">
                    ✏️ Update the {p.name} badge text: ×{a} → ×{b}
                  </div>
                )}
              </div>
            </>
          )}
          {s === 5 && <p>The browser paints the new pixels. Now you can see the new number in the shop (look for the green flash).</p>}
          {s === 6 && (
            <p>
              After the paint, Header's <code className="inline">useEffect</code> runs, because <code className="inline">count</code> changed. It sets
              the browser tab title to “Shop ({sum(next)})”. Look at the tab above the shop. (Because this came from a click, real React may run
              this effect just before the paint. Either way, it runs after the page was updated.)
            </p>
          )}
        </div>
      </div>
    </Figure>
  );
}

/* ---------- Chapter ---------- */

export const quiz = [
  {
    question: "What does “render” mean in React?",
    options: ["The browser draws pixels on the screen", "React calls your component functions to work out what the screen should look like", "React reloads the whole page", "React sends data to the server"],
    answer: 1,
    explain: "Rendering is just calling your functions. Changing the real page comes later, in the commit step.",
  },
  {
    question: "A parent component sets its state. Which components render?",
    options: ["Only the parent", "Only the children", "The parent and every component inside it", "Every component in the whole app"],
    answer: 2,
    explain: "A render flows down. The parent and everything below it render. Components above and beside it don't.",
  },
  {
    question: "In the same spot, <Counter /> is swapped for <Timer />. What happens to Counter's state?",
    options: ["Timer gets Counter's state", "It is thrown away", "It is saved for later", "Nothing, React keeps both"],
    answer: 1,
    explain: "Different type in the same spot means React removes the old one, with its state, and builds a new one.",
  },
  {
    question: "When does useEffect run?",
    options: ["Before React renders", "In the middle of rendering", "After React updates the page, usually after the browser paints", "Only once, ever"],
    answer: 2,
    explain: "Effects run after the commit, usually after the paint, so the screen is not held up. useLayoutEffect is the one that always runs before paint.",
  },
];

export default function Rendering() {
  return (
    <>
      <p className="lead">
        You click a button and the screen changes. But what does React actually <strong>do</strong> in between? This chapter follows one update
        from the click to the pixels, step by step. Once you see the steps, re-renders, keys and effects all make sense.
      </p>

      <Words
        items={[
          { word: "Render", means: "React calling your component functions to find out what the screen should look like." },
          { word: "DOM", means: "The browser's real page: the actual buttons, text and boxes you see." },
          { word: "Reconcile", means: "Compare the old plan with the new plan to find what changed." },
          { word: "Commit", means: "Apply those changes to the real page (the DOM)." },
          { word: "Paint", means: "The browser drawing the pixels on your screen." },
        ]}
      />

      <Section id="big-picture" title="1. The big picture">
        <p>Every update in React goes through the same steps, in the same order.</p>
        <p>
          First something <strong>triggers</strong> an update. Then React <strong>renders</strong>: it runs your components to get a new plan. It{" "}
          <strong>compares</strong> the new plan with the old one. It <strong>commits</strong> only the differences to the page. The browser{" "}
          <strong>paints</strong>. Finally, your <strong>effects</strong> run.
        </p>
        <p className="muted">
          (Inside React, comparing actually happens while it renders, one component at a time. Thinking of them as two separate steps just makes
          it easier to follow.)
        </p>
        <BigPicture />
        <p>Think of a restaurant table that already has some dishes on it:</p>
        <Analogy
          items={[
            { emoji: "🙋", real: "You ask for a change to your order", react: "Trigger" },
            { emoji: "👩‍🍳", real: "The chef writes the new order on paper", react: "Render" },
            { emoji: "🔍", real: "The chef checks it against the table", react: "Compare" },
            { emoji: "🍽️", real: "The waiter swaps only the changed dishes", react: "Commit" },
            { emoji: "👀", real: "You see your table", react: "Paint" },
            { emoji: "🧾", real: "The waiter updates your bill", react: "Effects" },
          ]}
        />
        <OneLine>Trigger → render → compare → commit → paint → effects.</OneLine>
      </Section>

      <Section id="trigger" title="2. Trigger: what starts a render">
        <p>
          React never renders for no reason. A render starts in only two ways: when the app <strong>first loads</strong>, and when some state is{" "}
          <strong>set</strong>. (If you set state to the value it already has, React usually skips the render.)
        </p>
        <p>
          Once a component renders, the render spreads. Its children render too. Components that read a context render when that context
          changes.
        </p>
        <TriggerDiagram />
        <CodeBlock
          label="main.jsx and a component"
          highlight={[3, 6]}
          code={`// 1. First load: draw <App /> for the first time
const root = createRoot(document.getElementById("root"));
root.render(<App />);

// 2. Later, a state update asks for a new render
setCount(count + 1);`}
        />

        <Sub>Many updates, one render</Sub>
        <p>
          What if one click sets three pieces of state? React does not render three times. It collects the updates in a queue. When your click
          code finishes, it renders <strong>once</strong>. This is called <strong>batching</strong>.
        </p>
        <BatchingDiagram />

        <Sub>Why the variable doesn't change right away</Sub>
        <p>
          <code className="inline">setCount</code> does not change <code className="inline">count</code> on the spot. It asks for a new render. In the
          current render, <code className="inline">count</code> keeps its old value, like a photo that can't change.
        </p>
        <SnapshotDiagram />
        <OneLine>A render starts on first load or a state update. Several updates in one event make one render.</OneLine>
      </Section>

      <Section id="render" title="3. Render: React calls your components">
        <p>
          To render, React simply <strong>calls your component function</strong>. Your function returns JSX, and JSX turns into a plain
          JavaScript object that describes what you want, called an <strong>element</strong>.
        </p>
        <p>
          So render means “make a plan”, not “change the page”. A component can render and nothing on the screen changes at all.
        </p>
        <ElementsDiagram />
        <p>
          If a component's JSX contains other components, React calls those too, and so on, all the way down. So when one component sets state,
          it and <strong>everything inside it</strong> render. Nothing above it renders.
        </p>
        <CascadeTree />
        <p className="muted">
          One way to skip: a child wrapped in <code className="inline">memo</code> does not render if its props are the same as last time. More on
          that in the Performance chapter.
        </p>
        <Callout type="key" title="Render ≠ DOM update">
          A render is usually cheap: it is just calling functions in memory. Changing the real page is the slow part. React keeps that part as
          small as it can.
        </Callout>
        <p>
          Because React may call your component many times, rendering must be <strong>pure</strong>. That means: only calculate the JSX from
          props and state. Don't change things outside the function while rendering. In development, Strict Mode even calls your components
          twice on purpose, to help you catch code that isn't pure.
        </p>
        <PureDiagram />
        <OneLine>Render = React calls your functions to make a plan. It flows down to every child.</OneLine>
      </Section>

      <Section id="compare" title="4. Compare: find what changed">
        <p>
          Now React has two plans: the old one and the new one. It compares them, spot by spot, from the top. This is called{" "}
          <strong>reconciliation</strong>. React follows three simple rules.
        </p>
        <RulesDiagram />
        <p>Let's walk through a real comparison. Press Next to move one spot at a time.</p>
        <CompareStepper />
        <Callout type="gotcha" title="Changing the type wipes the state">
          If a different component type shows up in the same spot, the old one is thrown away with all its state. So don't swap component
          types (or define components inside other components) unless you want a fresh start.
        </Callout>
        <OneLine>Same type in the same spot is kept. A different type is rebuilt. Lists match by key.</OneLine>
      </Section>

      <Section id="commit" title="5. Commit and paint: change the real page">
        <p>
          The comparison gives React a short <strong>change list</strong>. In the commit step, React walks that list and changes the real page
          (the DOM). It inserts, updates and removes only what is on the list.
        </p>
        <p>
          Then the browser takes over. It <strong>paints</strong> the new pixels. Only now can you see the change.
        </p>
        <CommitDiagram />
        <Callout type="tip">
          If the comparison finds no differences, the change list is empty. React then commits nothing, and the page is not touched at all.
        </Callout>
        <OneLine>Commit = React changes only what is on the list. Paint = the browser draws it.</OneLine>
      </Section>

      <Section id="effects" title="6. Effects: code that runs after">
        <p>
          After the commit, React runs your effects. There are two kinds, and the only difference is <strong>when</strong> they run.
        </p>
        <p>
          <code className="inline">useEffect</code> is the normal one. It runs after the page is updated, usually after the browser paints, so it never
          holds up the screen. <code className="inline">useLayoutEffect</code> runs just <strong>before</strong> the paint. Use it only when you must
          measure the page before the user sees it.
        </p>
        <EffectsTimeline />
        <p>
          An effect only runs again when one of its dependencies changed. Before it runs again, React first runs the cleanup from its last run.
        </p>
        <Callout type="info" title="A small exception">
          When the update came from a click or a key press, React 18 and later may run <code className="inline">useEffect</code> just{" "}
          <em>before</em> the paint. It still always runs after the commit, so the page is already updated when your effect runs.
        </Callout>
        <CodeBlock
          label="Header.jsx"
          highlight={[3]}
          code={`function Header({ count }) {
  useEffect(() => {
    document.title = \`Shop (\${count})\`;  // runs after commit
  }, [count]);

  return <h1>🛍 Shop {count}</h1>;
}`}
        />
        <OneLine>useLayoutEffect runs before paint. useEffect usually runs after. Cleanup always comes first.</OneLine>
      </Section>

      <Section id="fiber" title="7. Small pieces: Fiber and urgent updates">
        <p>
          Some renders are big, like a list with thousands of rows. If React did it all in one go, the page would freeze. A key press would have
          to wait.
        </p>
        <p>
          So React splits render work into small pieces. It keeps one little work card for each item in the tree (each component and each tag
          like <code className="inline">{"<div>"}</code>), called a <strong>fiber</strong>. When the update is not urgent, React can stop between
          cards to check if something more urgent came in.
        </p>
        <FiberDiagram />
        <p>
          By default, updates are <strong>urgent</strong>: React renders them in one go. You can mark a slow update as{" "}
          <strong>not urgent</strong> with <code className="inline">startTransition</code>. React then renders it in small pieces, and can pause
          it, or throw away the half-done work, to handle your typing first.
        </p>
        <UrgentDemo />
        <CodeBlock
          label="Search.jsx"
          highlight={[6]}
          code={`const [isPending, startTransition] = useTransition();

function handleType(e) {
  setText(e.target.value);         // urgent: show the letter now
  startTransition(() => {
    setFilter(e.target.value);     // not urgent: the big list can wait
  });
}`}
        />
        <Callout type="info">
          Pausing only happens in the render step. The commit step always runs in one go, so you never see a half-updated page.
        </Callout>
        <OneLine>React renders in small pieces, so urgent things like typing can go first.</OneLine>
      </Section>

      <Section id="watch" title="8. Watch it all happen">
        <p>Let's put every step together in one tiny shop. It has three parts:</p>
        <ul>
          <li>
            <strong>App</strong> holds the cart state.
          </li>
          <li>
            <strong>Header</strong> shows how many items are in the cart. It also has an effect that sets the tab title.
          </li>
          <li>
            <strong>ProductList</strong> shows one <strong>Product</strong> row per item, each with an “Add” button.
          </li>
        </ul>
        <p>Click “Add” and follow the click all the way to the screen.</p>
        <ShopSimulation />
        <p>
          Notice three things. All 6 components rendered, but only 2 small spots on the page changed. The screen only changed at the paint step.
          And the effect ran last.
        </p>
        <OneLine>Many components may render, but React changes only the few spots that are really different.</OneLine>
      </Section>

      <Summary
        title="Remember"
        items={[
          { term: "The steps", def: "Trigger → render → compare → commit → paint → effects." },
          { term: "Trigger", def: "First load or a state update. Several updates in one event make one render." },
          { term: "Render", def: "React calls your components to make a plan. It flows down to every child. Keep it pure." },
          { term: "Compare", def: "Same type in the same spot is kept. A different type is rebuilt. Lists match by key." },
          { term: "Commit + paint", def: "React changes only what is different. Then the browser draws the pixels." },
          { term: "Effects", def: "useLayoutEffect runs before paint. useEffect usually runs after. Cleanup runs first." },
        ]}
      />
    </>
  );
}
