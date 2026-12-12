import React, { useRef, useState } from "react";
import {
  Diagram,
  Canvas,
  Box,
  Arrow,
  Label,
  Tree,
  Analogy,
  Figure,
  Segmented,
  Btn,
  Callout,
  Compare,
  useStepper,
  StepControls,
} from "../../kit";

const INPUT_STYLE = {
  width: "100%",
  padding: "8px 10px",
  fontSize: 15,
  borderRadius: 8,
  border: "1.5px solid var(--border-strong)",
  background: "var(--bg)",
  color: "var(--text)",
  boxSizing: "border-box",
};

const LINE = { stroke: "var(--border-strong)", strokeWidth: 2 };

/* ------------------------------------------------------------------ */
/* Q: What is the virtual DOM?                                         */
/* ------------------------------------------------------------------ */

function VirtualDomPicture() {
  return (
    <Diagram
      title="Compare two copies, then fix only the difference"
      caption="React keeps a light copy of the screen in memory. When data changes it makes a new copy, spots the difference (the red box), and changes only that on the real page."
    >
      <Canvas width={620} height={250}>
        <Label x={100} y={20} size={13} weight={800} tone="gray">Old copy (memory)</Label>
        <Box x={30} y={34} w={140} h={36} tone="gray" title="<ul>" mono />
        <Box x={30} y={84} w={140} h={36} tone="gray" title="Milk" />
        <Box x={30} y={130} w={140} h={36} tone="gray" title="Eggs" />

        <Label x={310} y={20} size={13} weight={800} tone="purple">New copy (memory)</Label>
        <Box x={240} y={34} w={140} h={36} tone="purple" title="<ul>" mono />
        <Box x={240} y={84} w={140} h={36} tone="purple" title="Milk" />
        <Box x={240} y={130} w={140} h={36} tone="purple" title="Eggs" />
        <Box x={240} y={176} w={140} h={36} tone="red" title="Bread  ← new" active />

        <Arrow from={[176, 150]} to={[232, 150]} tone="pink" label="compare" curve={0} />

        <Label x={530} y={20} size={13} weight={800} tone="green">Real page</Label>
        <rect x={450} y={34} width={160} height={186} rx={12} fill="var(--bg)" stroke="var(--c-green)" strokeWidth="2" />
        <Label x={470} y={70} anchor="start" size={14}>• Milk</Label>
        <Label x={470} y={104} anchor="start" size={14}>• Eggs</Label>
        <Label x={470} y={138} anchor="start" size={14} weight={800} tone="green">• Bread ✨</Label>
        <Arrow from={[386, 194]} to={[462, 138]} tone="green" animated curve={-20} label="add 1 item" />
      </Canvas>
      <Analogy
        items={[
          { emoji: "📝", real: "A draft of a letter", react: "The virtual DOM (cheap to change)" },
          { emoji: "🖨️", real: "Printing the final copy", react: "Updating the real page (slow)" },
        ]}
      />
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Q: What is React, and why would you use it?                         */
/* ------------------------------------------------------------------ */

function WhatIsReactPicture() {
  return (
    <Diagram
      title="You describe WHAT. React works out HOW."
      caption="You write the data and the components (the pieces of the page). React turns them into the real page, and keeps the page up to date when the data changes."
    >
      <Canvas width={620} height={220}>
        <Label x={110} y={20} size={13} weight={800} tone="gray">You write</Label>
        <Box x={20} y={34} w={180} h={56} tone="blue" icon="🧾" title="Data" sub="cart has 3 items" />
        <Box x={20} y={110} w={180} h={56} tone="purple" icon="🧩" title="Components" sub="Header, Cart, Button" />
        <Arrow from={[200, 62]} to={[246, 90]} tone="blue" />
        <Arrow from={[200, 138]} to={[246, 112]} tone="purple" />

        <Box x={250} y={66} w={130} h={68} tone="pink" icon="⚛️" title="React" sub="does the work" active />

        <Arrow from={[380, 100]} to={[440, 100]} tone="green" animated label="updates" />

        <Label x={525} y={20} size={13} weight={800} tone="green">Real page</Label>
        <rect x={444} y={34} width={160} height={132} rx={12} fill="var(--bg)" stroke="var(--c-green)" strokeWidth="2" />
        <rect x={456} y={46} width={136} height={26} rx={6} fill="var(--c-blue-soft)" />
        <Label x={466} y={64} anchor="start" size={13} weight={700}>🛍 Shop</Label>
        <Label x={466} y={100} anchor="start" size={13}>🛒 Cart (3)</Label>
        <rect x={466} y={120} width={84} height={28} rx={7} fill="var(--c-green)" />
        <Label x={508} y={139} size={13} weight={700} tone="green">
          <tspan style={{ fill: "var(--bg)" }}>Buy now</tspan>
        </Label>

        <Label x={110} y={196} size={13} weight={700} tone="blue">WHAT the page should show</Label>
        <Label x={420} y={196} size={13} weight={700} tone="green">HOW to change the real page</Label>
      </Canvas>
      <Analogy
        items={[
          { emoji: "🍽️", real: "You order a dish at a restaurant", react: "You describe the screen you want" },
          { emoji: "👩‍🍳", real: "The kitchen works out how to cook it", react: "React works out how to update the page" },
        ]}
      />
    </Diagram>
  );
}

function WhatIsReactDetails() {
  return (
    <>
      <p>
        <strong>React is a JavaScript library for building user interfaces.</strong> It was made by Facebook (now Meta). It only cares
        about the UI. Things like routing or fetching data come from other libraries.
      </p>
      <p>
        <strong>Why people use it:</strong>
      </p>
      <ul>
        <li>
          <strong>Components.</strong> You build the page from small, reusable pieces, like LEGO bricks. A <code className="inline">Button</code>{" "}
          is written once and used everywhere.
        </li>
        <li>
          <strong>Declarative.</strong> You say <em>what</em> the screen should look like for the current data. You don't write the step-by-step
          DOM changes. Fewer bugs, because you can't “forget” to update one part.
        </li>
        <li>
          <strong>Efficient updates.</strong> React compares the old and new UI in memory and changes only what is different on the real page.
        </li>
        <li>
          <strong>Huge ecosystem.</strong> Lots of libraries, tools, jobs and help online. And with React Native, the same ideas build mobile apps.
        </li>
      </ul>
      <Callout type="tip">
        A strong one-line answer: “React lets me describe the UI as a function of state, and it keeps the screen in sync for me.”
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: What is JSX? Can browsers run it?                                */
/* ------------------------------------------------------------------ */

function JsxPicture() {
  return (
    <Diagram
      title="JSX is changed into plain JavaScript before the browser sees it"
      caption="Left: if the browser got JSX as it is, it would fail. Right: a build tool (Babel, or the compiler inside Vite) first turns each tag into a normal function call."
    >
      <Canvas width={620} height={230}>
        <Box x={10} y={30} w={190} h={60} tone="purple" title="<h1>Hi {name}</h1>" sub="JSX (you write)" mono />
        <Arrow from={[200, 60]} to={[236, 60]} tone="orange" />
        <Box x={240} y={30} w={140} h={60} tone="orange" icon="🔧" title="Build tool" sub="Babel / Vite" />
        <Arrow from={[380, 60]} to={[416, 60]} tone="orange" />
        <Box x={420} y={30} w={190} h={60} tone="blue" title="createElement(…)" sub="plain JavaScript" mono />

        <Arrow from={[515, 90]} to={[515, 150]} tone="green" animated />
        <Label x={527} y={126} anchor="start" size={12.5} weight={700} tone="green">runs ✓</Label>
        <Box x={420} y={154} w={190} h={56} tone="green" icon="🌐" title="Browser" sub="understands it" />

        <Arrow from={[105, 90]} to={[105, 150]} tone="red" dashed />
        <Label x={117} y={126} anchor="start" size={12.5} weight={700} tone="red">sent as it is</Label>
        <Box x={10} y={154} w={190} h={56} tone="red" icon="❌" title="Browser" sub="SyntaxError!" dashed />

        <Label x={310} y={176} size={13} weight={700}>JSX is not JavaScript.</Label>
        <Label x={310} y={196} size={13} weight={700}>It must be changed first.</Label>
      </Canvas>
    </Diagram>
  );
}

function JsxDetails() {
  return (
    <>
      <p>
        <strong>JSX</strong> is a syntax that lets you write HTML-like tags inside JavaScript. It is just a nicer way to write{" "}
        <code className="inline">React.createElement(...)</code> calls. Each tag becomes an object that describes a piece of UI.
      </p>
      <p>
        <strong>Browsers can't run it.</strong> A build step (Babel, or the compiler inside Vite / Next.js) changes it into plain JavaScript first.
        Since React 17 the build step uses a newer helper called <code className="inline">jsx()</code>, which is why you no longer need{" "}
        <code className="inline">import React</code> at the top of every file.
      </p>
      <p>
        <strong>JSX rules worth saying in an interview:</strong>
      </p>
      <ul>
        <li>Return one parent element (or a fragment <code className="inline">{"<>…</>"}</code>).</li>
        <li>Close every tag, even <code className="inline">{"<img />"}</code> and <code className="inline">{"<br />"}</code>.</li>
        <li>
          Use <code className="inline">className</code> instead of <code className="inline">class</code>, and camelCase names like{" "}
          <code className="inline">onClick</code>.
        </li>
        <li>
          Curly braces <code className="inline">{"{ }"}</code> hold any JavaScript <em>expression</em> (a value), not statements like{" "}
          <code className="inline">if</code> or <code className="inline">for</code>.
        </li>
        <li>Text inside braces is escaped automatically, which protects you from most injection (XSS) attacks.</li>
      </ul>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Props vs state                                                   */
/* ------------------------------------------------------------------ */

const PS_NAMES = ["Ada", "Sam", "Mia", "Leo"];

function PropsStatePicture() {
  const [nameIdx, setNameIdx] = useState(0);
  const [count, setCount] = useState(0);
  const [last, setLast] = useState(null);
  const name = PS_NAMES[nameIdx];

  const reset = () => {
    setNameIdx(0);
    setCount(0);
    setLast(null);
  };

  const message = {
    props: { tone: "blue", text: "📦 The parent changed its data and sent a new parcel. The child re-rendered with the new name." },
    state: { tone: "green", text: "📓 The child wrote in its own notebook with setCount. The parent did not change at all." },
    illegal: {
      tone: "red",
      text: "✋ Not allowed! Props are read-only. The child can't change its parcel. To change it, the parent must change its own data (often when the child calls a function the parent passed down).",
    },
  }[last];

  return (
    <Figure
      title="A parcel from the parent vs the child's own notebook"
      onReset={reset}
      controls={
        <div className="d-row" style={{ gap: 8 }}>
          <Btn
            small
            variant="primary"
            onClick={() => {
              setNameIdx((i) => (i + 1) % PS_NAMES.length);
              setLast("props");
            }}
          >
            📦 Parent sends a new name
          </Btn>
          <Btn
            small
            onClick={() => {
              setCount((c) => c + 1);
              setLast("state");
            }}
          >
            📓 Child clicks +1
          </Btn>
          <Btn small onClick={() => setLast("illegal")}>
            ✋ Child changes its props
          </Btn>
        </div>
      }
      caption="Props come IN from the parent, like a parcel: the child can read it but not change it. State lives INSIDE the component, like its own notebook: it can change it, and React re-renders."
    >
      <Canvas width={620} height={270}>
        <Box x={190} y={10} w={240} h={60} tone="purple" icon="👩" title="App (parent)" sub={`its data: name = "${name}"`} active={last === "props"} />
        <Arrow from={[310, 70]} to={[310, 128]} tone="blue" animated={last === "props"} />
        <Label x={322} y={104} anchor="start" size={12.5} weight={700} tone="blue">📦 props</Label>

        <rect x={60} y={132} width={500} height={128} rx={14} fill="var(--c-purple-soft)" stroke="var(--c-purple)" strokeWidth="2" strokeDasharray="6 5" />
        <Label x={310} y={154} size={14} weight={800} tone="purple">Greeting (child)</Label>
        <Box x={90} y={170} w={200} h={70} tone={last === "illegal" ? "red" : "blue"} icon="📦" title={`name: "${name}"`} sub="from parent · read-only" active={last === "props" || last === "illegal"} />
        <Box x={330} y={170} w={200} h={70} tone="green" icon="📓" title={`count: ${count}`} sub="its own · can change" active={last === "state"} />
      </Canvas>
      {message && (
        <div key={last + nameIdx + count} className={`d-box fade-in tone-${message.tone}`}>
          {message.text}
        </div>
      )}
    </Figure>
  );
}

function PropsStateDetails() {
  return (
    <>
      <Compare
        leftTone="neutral"
        rightTone="good"
        leftTitle="📦 Props"
        rightTitle="📓 State"
        left={
          <ul>
            <li>Passed in by the parent.</li>
            <li>Read-only inside the child.</li>
            <li>Change when the parent re-renders with new values.</li>
            <li>Like function arguments.</li>
          </ul>
        }
        right={
          <ul>
            <li>Owned by the component itself.</li>
            <li>Changed with the setter, e.g. <code className="inline">setCount</code>.</li>
            <li>Changing it re-renders the component.</li>
            <li>Like a function's private memory.</li>
          </ul>
        }
      />
      <p>
        They work together: one component's <strong>state</strong> is often passed down as another component's <strong>props</strong>. When the
        parent's state changes, the child gets new props automatically.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Function components vs class components                          */
/* ------------------------------------------------------------------ */

const CLASS_TO_HOOK = [
  ["this.state / setState", "useState"],
  ["componentDidMount", "useEffect(fn, [])"],
  ["componentDidUpdate", "useEffect(fn, [x])"],
  ["componentWillUnmount", "return () => cleanup"],
  ["shouldComponentUpdate", "React.memo"],
  ["componentDidCatch", null],
];

function FunctionVsClassPicture() {
  return (
    <Diagram
      title="Each old class feature has a hook version"
      caption="Left: what class components used. Right: what function components use today. The ideas are the same; the hook versions are shorter and keep related code together. The last row is the one gap: catching errors (error boundaries) still needs a class."
    >
      <Canvas width={620} height={352}>
        <Label x={140} y={22} size={13} weight={800} tone="gray">Class component (older)</Label>
        <Label x={480} y={22} size={13} weight={800} tone="purple">Function + hooks (today)</Label>
        {CLASS_TO_HOOK.map(([cls, hook], i) => {
          const y = 40 + i * 52;
          return (
            <g key={cls}>
              <Box x={20} y={y} w={240} h={38} tone="gray" title={cls} mono />
              <Arrow from={[262, y + 19]} to={[356, y + 19]} tone={hook ? "green" : "red"} dashed={!hook} />
              {hook ? (
                <Box x={360} y={y} w={240} h={38} tone="purple" title={hook} mono />
              ) : (
                <Box x={360} y={y} w={240} h={38} tone="red" title="no hook: still a class" dashed />
              )}
            </g>
          );
        })}
      </Canvas>
    </Diagram>
  );
}

function FunctionVsClassDetails() {
  return (
    <>
      <p>
        A <strong>class component</strong> is a JavaScript class with a <code className="inline">render()</code> method. It keeps data in{" "}
        <code className="inline">this.state</code> and reacts to its life (appear, update, disappear) with lifecycle methods.
      </p>
      <p>
        A <strong>function component</strong> is just a function that returns JSX. Since hooks (React 16.8) it can do everything a class can:
        state with <code className="inline">useState</code>, side effects with <code className="inline">useEffect</code>, and so on.
      </p>
      <p>
        <strong>Why functions are preferred today:</strong> less code, no confusing <code className="inline">this</code>, related logic stays in
        one place (one effect instead of code split across three lifecycle methods), and logic can be shared with custom hooks.
      </p>
      <Callout type="gotcha">
        One thing still needs a class: <strong>error boundaries</strong> (catching errors in child components). There is no hook for that yet.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Why do lists need keys? Why not the index?                       */
/* ------------------------------------------------------------------ */

const KEY_START = [
  { id: "milk", name: "Milk" },
  { id: "eggs", name: "Eggs" },
];
const KEY_EXTRA = [
  { id: "bread", name: "Bread" },
  { id: "jam", name: "Jam" },
  { id: "tea", name: "Tea" },
];

function KeysPicture() {
  const [mode, setMode] = useState("index");
  const [items, setItems] = useState(KEY_START);
  const [before, setBefore] = useState(null);
  const [version, setVersion] = useState(0);

  const keyOf = (item, i) => (mode === "index" ? String(i) : item.id);
  const reset = (m = mode) => {
    setMode(m);
    setItems(KEY_START);
    setBefore(null);
    setVersion((v) => v + 1);
  };
  const next = KEY_EXTRA[items.length - KEY_START.length];
  const addTop = () => {
    if (!next) return;
    setBefore(items);
    setItems([next, ...items]);
  };

  const left = (before ?? items).map((it, i) => ({ ...it, key: keyOf(it, i) }));
  const right = items.map((it, i) => ({ ...it, key: keyOf(it, i) }));
  const rowY = (i) => 44 + i * 50;
  const height = 60 + Math.max(left.length, right.length) * 50;
  const confused = before && right.some((r) => left.find((l) => l.key === r.key && l.name !== r.name));

  return (
    <Figure
      title="Add an item to the TOP: index keys vs id keys"
      onReset={() => reset()}
      controls={
        <>
          <Segmented
            value={mode}
            onChange={(m) => reset(m)}
            options={[
              { value: "index", label: "key = index" },
              { value: "id", label: "key = item.id" },
            ]}
          />
          <Btn small variant="primary" onClick={addTop} disabled={!next}>
            ➕ Add “{next?.name ?? "…"}” to the top
          </Btn>
        </>
      }
      caption="React matches old and new rows by key. Lines join rows with the same key. Green = same item, kept as it is. Red = same key but a different item, so React reuses the wrong row (and its checkbox)."
    >
      <Canvas width={620} height={height}>
        <Label x={120} y={24} size={13} weight={800} tone="gray">{before ? "Before" : "The list"}</Label>
        <Label x={500} y={24} size={13} weight={800} tone="purple">{before ? "After" : ""}</Label>
        {left.map((it, i) => (
          <Box key={`l-${it.id}`} x={20} y={rowY(i)} w={200} h={40} tone="gray" title={it.name} sub={`key = ${it.key}`} dim={before && !right.some((r) => r.key === it.key)} />
        ))}
        {before &&
          right.map((it, i) => {
            const match = left.find((l) => l.key === it.key);
            const j = left.indexOf(match);
            const bad = match && match.name !== it.name;
            return (
              <g key={`r-${it.id}`}>
                {match ? (
                  <Arrow from={[222, rowY(j) + 20]} to={[396, rowY(i) + 20]} tone={bad ? "red" : "green"} label={bad ? `${match.name} → ${it.name}?` : "same item ✓"} />
                ) : null}
                <Box x={400} y={rowY(i)} w={200} h={40} tone={!match ? "green" : bad ? "red" : "purple"} title={it.name} sub={!match ? `key = ${it.key} · new row` : `key = ${it.key}`} dashed={!match} active={bad} />
              </g>
            );
          })}
      </Canvas>

      <div className="d-grid-2">
        <div className="d-col">
          <span className="d-label">The real list (tick one, then add)</span>
          <div key={version} className="d-box" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {items.map((it, i) => (
              <label key={keyOf(it, i)} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 15 }}>
                <input type="checkbox" defaultChecked={it.id === "milk"} /> {it.name}
              </label>
            ))}
          </div>
        </div>
        <div className="d-col">
          <span className="d-label">What happened</span>
          {!before && <span className="muted">Click “Add to the top”.</span>}
          {before && confused && (
            <div className="d-box tone-red fade-in">
              ❌ With index keys, “{items[0].name}” got key 0, which belonged to “{before[0].name}”. React thought {before[0].name} was renamed,
              so whatever was ticked on the first row stayed on the first row.
            </div>
          )}
          {before && !confused && (
            <div className="d-box tone-green fade-in">
              ✅ Every item kept its own key. React added one new row at the top and left the others (and their ticks) alone.
            </div>
          )}
        </div>
      </div>
    </Figure>
  );
}

function KeysDetails() {
  return (
    <>
      <p>
        When a list re-renders, React has to match each new item with an old one. The <strong>key</strong> is the name tag it uses. Same key = same
        item, so React keeps that row, its DOM and its state.
      </p>
      <p>
        <strong>Why the index is risky:</strong> the index describes a <em>position</em>, not an item. If you add to the top, remove, or sort,
        every item shifts and gets a new index. React then thinks the items changed, reuses the wrong rows, and things like input text,
        checkboxes or focus end up on the wrong item. It also re-renders more than needed.
      </p>
      <p>
        <strong>Good keys</strong> are stable and unique among siblings: a database id, a slug, an email. Don't use{" "}
        <code className="inline">Math.random()</code>: a new key every render means React throws the row away and rebuilds it each time.
      </p>
      <Callout type="tip">
        The index is OK only when the list never changes order and items are never added or removed in the middle (for example, a fixed menu).
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Controlled vs uncontrolled components                            */
/* ------------------------------------------------------------------ */

const short = (s, n = 10) => (s.length > n ? `${s.slice(0, n)}…` : s);

function ControlledPicture() {
  const [name, setName] = useState("ADA");
  const ref = useRef(null);
  const [read, setRead] = useState(null);
  const [version, setVersion] = useState(0);
  const reset = () => {
    setName("ADA");
    setRead(null);
    setVersion((v) => v + 1);
  };
  return (
    <Figure
      title="Who keeps the input's value: React, or the input itself?"
      onReset={reset}
      caption="Type in both boxes. On the left, every key goes through React state, so React always knows the value (and can change it: here it forces capitals). On the right, the input keeps its own value, and React only finds out when it reads it through a ref."
    >
      <Canvas width={620} height={200}>
        <Label x={150} y={18} size={13} weight={800} tone="blue">Controlled</Label>
        <Label x={470} y={18} size={13} weight={800} tone="gray">Uncontrolled</Label>

        <Box x={40} y={30} w={220} h={56} tone="blue" icon="🧠" title={`name = "${short(name)}"`} sub="React state (the boss)" />
        <Box x={40} y={134} w={220} h={56} tone="green" title="<input value={name}>" sub="shows what state says" mono />
        <Arrow from={[100, 88]} to={[100, 130]} tone="blue" animated />
        <Label x={92} y={114} anchor="end" size={12.5} weight={700} tone="blue">value</Label>
        <Arrow from={[200, 134]} to={[200, 92]} tone="orange" animated />
        <Label x={208} y={114} anchor="start" size={12.5} weight={700} tone="orange">onChange</Label>

        <line x1={310} y1={10} x2={310} y2={195} stroke="var(--border)" strokeDasharray="4 6" />

        <Box x={360} y={30} w={220} h={56} tone="gray" icon="🔎" title={`ref → "${read === null ? "?" : short(read)}"`} sub="reads only when asked" />
        <Box x={360} y={134} w={220} h={56} tone="gray" title="<input defaultValue>" sub="the DOM keeps the value" mono />
        <Arrow from={[470, 134]} to={[470, 92]} tone="gray" dashed />
        <Label x={480} y={116} anchor="start" size={12.5} weight={700} tone="gray">ref.current.value</Label>
      </Canvas>
      <div className="d-grid-2" key={version}>
        <div className="d-col">
          <span className="d-label">Controlled input</span>
          <input style={INPUT_STYLE} value={name} onChange={(e) => setName(e.target.value.toUpperCase())} aria-label="controlled input" />
        </div>
        <div className="d-col">
          <span className="d-label">Uncontrolled input</span>
          <div className="d-row" style={{ flexWrap: "nowrap", gap: 8 }}>
            <input style={INPUT_STYLE} ref={ref} defaultValue="ada" aria-label="uncontrolled input" />
            <Btn small onClick={() => setRead(ref.current.value)}>
              Read it
            </Btn>
          </div>
        </div>
      </div>
    </Figure>
  );
}

function ControlledDetails() {
  return (
    <>
      <p>
        <strong>Controlled:</strong> React state is the “single source of truth”. You pass <code className="inline">value</code> and update state
        in <code className="inline">onChange</code>. Because every keystroke goes through your code, you can validate, format, or disable a
        button as the user types.
      </p>
      <p>
        <strong>Uncontrolled:</strong> the DOM keeps the value, like plain HTML. You set a starting value with{" "}
        <code className="inline">defaultValue</code> and read it when you need it, using a <code className="inline">ref</code> or the form's data
        on submit. Less code, fewer re-renders, but React doesn't know the value while the user types.
      </p>
      <p>
        <strong>Which to pick?</strong> Controlled is the usual default in React. Uncontrolled is fine for simple forms, and required for{" "}
        <code className="inline">{'<input type="file">'}</code>, whose value you can't set from code.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: What is one-way data flow?                                       */
/* ------------------------------------------------------------------ */

const FLOW_STEPS = ["Data flows down as props", "A click calls the parent's function (up)", "The parent updates its state", "New data flows down again"];

function OneWayPicture() {
  const stepper = useStepper(FLOW_STEPS.length, { interval: 1800 });
  const s = stepper.step;
  const added = s >= 3;
  const items = ["Milk", "Eggs", added ? "Bread" : "…"];
  const tree = {
    id: "app",
    label: "App",
    sub: `state: ${added ? 3 : 2} todos`,
    tone: "purple",
    children: [
      {
        id: "list",
        label: "TodoList",
        tone: "purple",
        children: items.map((t, i) => ({ id: `i${i}`, label: i === 2 && !added ? "(none yet)" : "Item", sub: i === 2 && !added ? undefined : t, tone: i === 2 && added ? "green" : "purple", dashed: i === 2 })),
      },
      { id: "add", label: "AddTodo", sub: "has a button", tone: "purple" },
    ],
  };
  const down = [
    { from: "app", to: "list", tone: "blue", label: "todos" },
    { from: "app", to: "add", tone: "blue", label: "onAdd", offset: -22 },
    ...items.slice(0, added ? 3 : 2).map((_, i) => ({ from: "list", to: `i${i}`, tone: "blue" })),
  ];
  const flows = s === 0 || s === 3 ? down : s === 1 ? [{ from: "add", to: "app", tone: "orange", label: "onAdd('Bread')", offset: 22 }] : [];
  const highlight = s === 1 ? ["add"] : s === 2 ? ["app"] : s === 3 ? ["i2"] : [];

  return (
    <Figure
      title="Data goes down, events go up"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={FLOW_STEPS.length} labels={FLOW_STEPS} />}
      caption="Blue = data passed down as props. Orange = an event going up by calling a function the parent passed down. A child never changes its parent's data directly."
    >
      <Tree data={tree} flows={flows} highlight={highlight} dim={added ? [] : ["i2"]} nodeW={130} nodeH={52} gapX={20} gapY={70} maxWidth={600} />
    </Figure>
  );
}

function OneWayDetails() {
  return (
    <>
      <p>
        In React, data moves in <strong>one direction: from parent to child</strong>, through props. A child can read its props but can't change
        them.
      </p>
      <p>
        So how does a child change something? The parent passes down a <strong>function</strong> (a callback) as a prop. The child calls it. The
        parent updates its own state, and the new data flows down again.
      </p>
      <p>
        <strong>Why it's good:</strong> each piece of data has one owner, so when something looks wrong you know exactly where to look. Compare
        this with “two-way binding” (old AngularJS), where the child and parent could both change the same data and bugs were hard to trace.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: What are fragments?                                              */
/* ------------------------------------------------------------------ */

function FragmentsPicture() {
  return (
    <Diagram
      title="A wrapper <div> adds a real box to the page. A fragment adds nothing."
      caption="A component must return one parent. If you wrap two cells in a <div>, that <div> ends up inside the table row and breaks it. A fragment groups them without adding anything to the page."
    >
      <Canvas width={620} height={230}>
        <Label x={150} y={20} size={13} weight={800} tone="red">With a wrapper {"<div>"}</Label>
        <Box x={100} y={34} w={100} h={36} tone="gray" title="<tr>" mono />
        <line x1={150} y1={70} x2={150} y2={96} {...LINE} />
        <Box x={100} y={96} w={100} h={36} tone="red" title="<div>" mono active />
        <Label x={210} y={119} anchor="start" size={12.5} weight={700} tone="red">extra box!</Label>
        <line x1={150} y1={132} x2={95} y2={158} {...LINE} />
        <line x1={150} y1={132} x2={205} y2={158} {...LINE} />
        <Box x={50} y={158} w={90} h={36} tone="gray" title="<td>" mono />
        <Box x={160} y={158} w={90} h={36} tone="gray" title="<td>" mono />
        <Label x={150} y={220} size={12.5} weight={700} tone="red">✗ invalid table, layout breaks</Label>

        <line x1={310} y1={10} x2={310} y2={225} stroke="var(--border)" strokeDasharray="4 6" />

        <Label x={470} y={20} size={13} weight={800} tone="green">With a fragment {"<>…</>"}</Label>
        <Box x={420} y={34} w={100} h={36} tone="gray" title="<tr>" mono />
        <line x1={470} y1={70} x2={415} y2={96} {...LINE} />
        <line x1={470} y1={70} x2={525} y2={96} {...LINE} />
        <Box x={370} y={96} w={90} h={36} tone="green" title="<td>" mono />
        <Box x={480} y={96} w={90} h={36} tone="green" title="<td>" mono />
        <Label x={470} y={160} size={12.5} weight={700} tone="green">✓ cells sit right inside the row</Label>
        <Label x={470} y={182} size={12.5} weight={700} tone="green">nothing extra in the DOM</Label>
      </Canvas>
    </Diagram>
  );
}

function FragmentsDetails() {
  return (
    <>
      <p>
        A component can return only <strong>one</strong> root element. A <strong>fragment</strong> lets you return several elements as a group
        without adding a wrapper element to the page.
      </p>
      <p>
        <strong>Why it matters:</strong> extra <code className="inline">{"<div>"}</code>s can break HTML that has strict rules (tables, lists),
        break CSS flexbox or grid layouts (the div becomes the flex item instead of your elements), and make the DOM bigger for no reason.
      </p>
      <p>
        <strong>Two ways to write it:</strong> the short <code className="inline">{"<>…</>"}</code>, or{" "}
        <code className="inline">{"<Fragment key={id}>…</Fragment>"}</code>. Use the long form when rendering fragments in a list, because the
        short form can't take a <code className="inline">key</code>.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: How do events work in React?                                     */
/* ------------------------------------------------------------------ */

const EVENT_MODES = {
  pass: {
    label: "onClick={handleClick}",
    render: "saves the function",
    click: "React calls it for you",
    when: "click",
    result: "▶ handleClick(e) runs ✓",
  },
  call: {
    label: "onClick={handleClick()}",
    render: "calls it RIGHT NOW",
    click: "onClick is undefined",
    when: "render",
    result: "▶ handleClick() runs ✗",
  },
  arrow: {
    label: "onClick={() => remove(7)}",
    render: "saves a small function",
    click: "React calls it for you",
    when: "click",
    result: "▶ remove(7) runs ✓",
  },
};

function EventsPicture() {
  const [mode, setMode] = useState("pass");
  const m = EVENT_MODES[mode];
  const atRender = m.when === "render";
  return (
    <Figure
      title="When does your handler run?"
      controls={
        <Segmented
          value={mode}
          onChange={setMode}
          options={Object.entries(EVENT_MODES).map(([value, o]) => ({ value, label: o.label }))}
        />
      }
      caption={
        mode === "call"
          ? "With () you call the function while React is rendering, and give onClick its return value (undefined). It runs at the wrong time, and clicking does nothing. If it sets state, you get an endless loop."
          : mode === "arrow"
            ? "To pass an argument, wrap the call in a small arrow function. React stores the arrow, and runs it (and so remove(7)) only on click."
            : "Pass the function itself, without (). React keeps it and calls it on click, giving it an event object e."
      }
    >
      <Canvas width={620} height={210}>
        <Box x={40} y={30} w={220} h={70} tone="purple" icon="🧱" title="1. React renders" sub={m.render} active={atRender} />
        <Arrow from={[262, 65]} to={[356, 65]} tone="gray" dashed label="later…" />
        <Box x={360} y={30} w={220} h={70} tone="orange" icon="👆" title="2. User clicks" sub={m.click} active={!atRender} />

        <Arrow from={[150, 100]} to={[150, 140]} tone={atRender ? "red" : "gray"} dashed={!atRender} />
        <Box
          x={40}
          y={144}
          w={220}
          h={50}
          tone={atRender ? "red" : "gray"}
          title={atRender ? m.result : "nothing runs yet"}
          dashed={!atRender}
          dim={!atRender}
        />
        <Arrow from={[470, 100]} to={[470, 140]} tone={atRender ? "gray" : "green"} animated={!atRender} dashed={atRender} />
        <Box
          x={360}
          y={144}
          w={220}
          h={50}
          tone={atRender ? "gray" : "green"}
          title={atRender ? "nothing happens" : m.result}
          dashed={atRender}
          dim={atRender}
        />
      </Canvas>
    </Figure>
  );
}

function EventsDetails() {
  return (
    <>
      <p>
        You attach events with camelCase props like <code className="inline">onClick</code>, <code className="inline">onChange</code> and{" "}
        <code className="inline">onSubmit</code>, and you pass a <strong>function</strong>, not a string.
      </p>
      <p>
        React gives your handler an <strong>event object</strong> (a “synthetic event”). It wraps the browser's event and works the same in
        every browser: <code className="inline">e.target</code>, <code className="inline">e.preventDefault()</code>,{" "}
        <code className="inline">e.stopPropagation()</code>.
      </p>
      <ul>
        <li>
          <code className="inline">e.preventDefault()</code> stops the browser's default action, e.g. a form reloading the page on submit.{" "}
          <code className="inline">return false</code> does <em>not</em> work in React.
        </li>
        <li>
          React doesn't add a listener to every button. It puts one listener per event type (one for clicks, one for key presses…) on the
          root of your app, and works out which of your handlers to call. This is called <strong>event delegation</strong>.
        </li>
        <li>
          In React, <code className="inline">onChange</code> on an input fires on every keystroke, not only when the input loses focus.
        </li>
      </ul>
    </>
  );
}

/* ------------------------------------------------------------------ */

const questions = [
  {
    id: "virtual-dom",
    topic: "basics",
    level: "easy",
    q: "What is the virtual DOM?",
    short:
      "The virtual DOM is a lightweight copy of the UI that React keeps in memory as plain JavaScript objects. When data changes, React builds a new copy, compares it with the old one, and updates only the parts of the real page that are different.",
    Picture: VirtualDomPicture,
    Details: () => (
      <>
        <p>
          The real DOM is the browser's live page. Changing it is slow, because the browser may have to work out the layout and
          redraw pixels again.
        </p>
        <p>
          The virtual DOM is just objects like <code className="inline">{"{ type: 'li', props: { children: 'Milk' } }"}</code>. Creating and
          comparing these objects is very fast. React uses them to work out the <strong>smallest set of real changes</strong>.
        </p>
        <p>
          The comparing step is called <strong>reconciliation</strong> (or “diffing”).
        </p>
      </>
    ),
    code: `// What <li>Milk</li> becomes in memory:
{ type: "li", props: { children: "Milk" } }`,
    mistakes: [
      "“The virtual DOM is always faster than the real DOM.” It isn't magic. It helps React avoid unnecessary real updates, but it adds a little work of its own.",
      "“The virtual DOM is a browser feature.” It isn't. It's an idea used inside React, in plain JavaScript.",
    ],
    followUps: [
      { q: "What is reconciliation?", a: "The process of comparing the new virtual DOM with the old one to find what changed." },
      { q: "Why do lists need keys?", a: "Keys tell React which item is which between two copies, so it can match them correctly instead of guessing by position." },
      { q: "Is the virtual DOM the same as the shadow DOM?", a: "No. The shadow DOM is a real browser feature that hides a web component's insides and styles. The virtual DOM is React's in-memory copy of the UI, made of plain JavaScript objects." },
    ],
    related: ["what-is-react", "rendering"],
  },
  {
    id: "what-is-react",
    topic: "basics",
    level: "easy",
    q: "What is React, and why would you use it?",
    short:
      "React is a JavaScript library for building user interfaces out of reusable components. You describe what the screen should look like for the current data, and React updates the real page for you when the data changes. People use it because it is component-based, declarative, efficient, and has a huge ecosystem.",
    Picture: WhatIsReactPicture,
    Details: WhatIsReactDetails,
    code: `function Cart({ items }) {
  // Describe WHAT to show. React handles the page updates.
  return <p>🛒 Cart ({items.length})</p>;
}`,
    codeLabel: "Cart.jsx",
    codeHighlight: [3],
    mistakes: [
      "“React is a framework.” It is a library for the UI only. Frameworks like Next.js are built on top of it and add routing, data loading and more.",
      "“React makes every app fast automatically.” It makes updates efficient, but you can still write slow components.",
    ],
    followUps: [
      { q: "What does “declarative” mean?", a: "You describe the result you want (“show 3 items”), not the steps to get there (“find the list, add a row, change the number”)." },
      { q: "Library or framework?", a: "A library. It handles the view. You pick other libraries (or a framework like Next.js) for routing, data fetching and so on." },
      { q: "What is a component?", a: "A JavaScript function that takes data (props) and returns what should appear on screen (JSX). It's a reusable piece of UI." },
    ],
    related: ["what-is-react", "components"],
  },
  {
    id: "what-is-jsx",
    topic: "basics",
    level: "easy",
    q: "What is JSX? Can browsers run it?",
    short:
      "JSX is a syntax extension that lets you write HTML-like tags inside JavaScript. Browsers can't run it directly. A build tool like Babel turns each tag into a normal function call, like React.createElement, which returns a plain object describing the UI.",
    Picture: JsxPicture,
    Details: JsxDetails,
    code: `// You write:
const el = <h1 className="title">Hi {name}</h1>;

// The build tool turns it into (roughly):
const el = React.createElement("h1", { className: "title" }, "Hi ", name);`,
    codeLabel: "jsx.js",
    codeHighlight: [5],
    mistakes: [
      "“JSX is HTML.” It only looks like HTML. It is JavaScript underneath, which is why you write className and onClick.",
      "“You can't use React without JSX.” You can: just call createElement yourself. JSX is simply much easier to read.",
    ],
    followUps: [
      { q: "Why className instead of class?", a: "Because JSX is JavaScript, and class is a reserved word in JavaScript." },
      { q: "Can you put an if statement inside JSX?", a: "Not directly. Braces take expressions. Use a ternary (a ? b : c), &&, or an if before the return." },
      { q: "Is JSX safe from XSS?", a: "Mostly. Values in braces are escaped. The danger is dangerouslySetInnerHTML, which skips that protection." },
    ],
    related: ["jsx"],
  },
  {
    id: "props-vs-state",
    topic: "basics",
    level: "easy",
    q: "What's the difference between props and state?",
    short:
      "Props are data passed into a component by its parent. They are read-only, like function arguments. State is data a component owns and manages itself. It can change over time with a setter like setCount, and changing it makes the component re-render.",
    Picture: PropsStatePicture,
    Details: PropsStateDetails,
    code: `function App() {
  const [name, setName] = useState("Ada");   // state of App
  return <Greeting name={name} />;            // passed as a prop
}

function Greeting({ name }) {                 // read-only here
  const [count, setCount] = useState(0);     // Greeting's own state
  return <button onClick={() => setCount(count + 1)}>Hi {name} ×{count}</button>;
}`,
    codeLabel: "props-vs-state.jsx",
    codeHighlight: [3, 7],
    mistakes: [
      "“A child can update its props.” It can't. Props are read-only. Ask the parent to change them by calling a function it passed down.",
      "“Changing props or state directly (state.x = 1) works.” It doesn't. Only the setter tells React to re-render.",
    ],
    followUps: [
      { q: "Can you copy props into state?", a: "You can, but usually shouldn't. The copy won't update when the prop changes. Use the prop directly, or compute what you need during render." },
      { q: "What happens when props change?", a: "The parent re-rendered with new values, so the child re-renders too and shows the new data." },
      { q: "Where should state live?", a: "In the closest common parent of all the components that need it. This is called lifting state up." },
    ],
    related: ["props", "state", "lifting-state"],
  },
  {
    id: "function-vs-class-components",
    topic: "basics",
    level: "medium",
    q: "What's the difference between function components and class components?",
    short:
      "Class components are ES6 classes with a render method, this.state, and lifecycle methods like componentDidMount. Function components are plain functions that return JSX, and since React 16.8 they use hooks for state and side effects. Today function components are the standard: they're shorter and keep related logic together.",
    Picture: FunctionVsClassPicture,
    Details: FunctionVsClassDetails,
    code: `class Counter extends React.Component {          // class
  state = { count: 0 };
  render() {
    return <button onClick={() => this.setState({ count: this.state.count + 1 })}>{this.state.count}</button>;
  }
}
function Counter() {                              // function + hook
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}`,
    codeLabel: "Counter.jsx",
    codeHighlight: [8],
    mistakes: [
      "“useEffect with [] is exactly componentDidMount.” Close, but not the same: componentDidMount runs before the browser paints, while useEffect usually runs after it. In development StrictMode also runs it twice. Think “keep in sync with something”, not “lifecycle”.",
      "“Class components are removed.” They still work and are still supported. New code just uses functions.",
    ],
    followUps: [
      { q: "Is there anything only classes can do?", a: "Error boundaries. You still need a class with componentDidCatch / getDerivedStateFromError (or a small library that wraps one)." },
      { q: "How do you do componentWillUnmount with hooks?", a: "Return a cleanup function from useEffect. React runs it when the component is removed (and before the effect runs again)." },
      { q: "Why did React move away from classes?", a: "Classes made logic hard to reuse, split related code across lifecycle methods, and `this` confused people (and tools)." },
    ],
    related: ["components", "effects", "hooks-rules"],
  },
  {
    id: "list-keys",
    topic: "basics",
    level: "medium",
    q: "Why do lists need keys? Why shouldn't you use the array index as the key?",
    short:
      "Keys tell React which item is which between renders, so it can keep, move, add or remove the right rows. The index is a position, not an identity: if items are added, removed or reordered, the indexes shift and React can attach state, like input text, to the wrong item. Use a stable unique id instead.",
    Picture: KeysPicture,
    Details: KeysDetails,
    code: `// ❌ index: breaks when the list changes order
{todos.map((todo, i) => <TodoRow key={i} todo={todo} />)}

// ✅ stable id from the data
{todos.map((todo) => <TodoRow key={todo.id} todo={todo} />)}`,
    codeLabel: "TodoList.jsx",
    codeHighlight: [5],
    mistakes: [
      "“Keys are only to silence the console warning.” They decide which component instance (and its state) belongs to which item.",
      "“Use Math.random() as the key.” A new key on every render makes React destroy and rebuild every row, losing state and focus.",
      "“Keys must be unique across the whole app.” Only among siblings in the same list.",
    ],
    followUps: [
      { q: "When is the index OK as a key?", a: "When the list is static: never reordered, filtered, or added to/removed from except at the end." },
      { q: "Can a component read its own key?", a: "No. key is used by React and isn't passed as a prop. Pass the id separately if the child needs it." },
      { q: "Can you use key outside lists?", a: "Yes. Changing a component's key forces React to throw it away and create a fresh one, which resets its state." },
    ],
    related: ["lists-keys", "rendering"],
  },
  {
    id: "controlled-vs-uncontrolled",
    topic: "basics",
    level: "medium",
    q: "What's the difference between controlled and uncontrolled components?",
    short:
      "A controlled input gets its value from React state and reports every change through onChange, so React is the single source of truth. An uncontrolled input keeps its own value in the DOM, and you read it when you need it, usually with a ref. Controlled gives more control, like live validation; uncontrolled is simpler.",
    Picture: ControlledPicture,
    Details: ControlledDetails,
    code: `// Controlled
const [email, setEmail] = useState("");
<input value={email} onChange={(e) => setEmail(e.target.value)} />

// Uncontrolled
const inputRef = useRef(null);
<input defaultValue="" ref={inputRef} />
// later: inputRef.current.value`,
    codeLabel: "inputs.jsx",
    codeHighlight: [3, 7],
    mistakes: [
      "“Setting value without onChange is fine.” The input becomes read-only and React warns you. Add onChange, or use defaultValue.",
      "“Uncontrolled means bad.” It's a valid choice for simple forms and is required for file inputs.",
    ],
    followUps: [
      { q: "Why does React warn about switching from uncontrolled to controlled?", a: "Usually because value starts as undefined and later becomes a string. Start with an empty string instead." },
      { q: "How do form libraries handle this?", a: "React Hook Form leans on uncontrolled inputs and refs to avoid a re-render on every keystroke. Formik uses controlled inputs." },
    ],
    related: ["state", "refs"],
  },
  {
    id: "one-way-data-flow",
    topic: "basics",
    level: "easy",
    q: "What is one-way data flow in React?",
    short:
      "Data moves in one direction: from parent to child through props. A child can't change its parent's data directly. Instead, the parent passes a callback function down, the child calls it, and the parent updates its own state, which then flows down again.",
    Picture: OneWayPicture,
    Details: OneWayDetails,
    code: `function App() {
  const [todos, setTodos] = useState([]);
  const add = (text) => setTodos([...todos, text]);    // parent owns the data
  return <AddTodo onAdd={add} />;                       // passes a function down
}

function AddTodo({ onAdd }) {
  return <button onClick={() => onAdd("Bread")}>Add</button>;   // event goes up
}`,
    codeLabel: "App.jsx",
    codeHighlight: [4, 8],
    mistakes: [
      "“Data can't go up at all.” Data goes up through callbacks. What a child can't do is change the parent's state directly.",
      "“One-way data flow means you can't have forms.” Controlled inputs are exactly one-way flow: value down, onChange up.",
    ],
    followUps: [
      { q: "What if two siblings need the same data?", a: "Lift the state up to their closest common parent and pass it down to both." },
      { q: "What if the data is needed very deep in the tree?", a: "Passing props through many layers (prop drilling) gets tiring. Context lets deep components read the value directly." },
    ],
    related: ["props", "lifting-state", "context"],
  },
  {
    id: "fragments",
    topic: "basics",
    level: "easy",
    q: "What are fragments, and why would you use them?",
    short:
      "A fragment lets a component return several elements without adding an extra wrapper element to the DOM. You write it as <>…</> or <Fragment>. It keeps the HTML valid, for example in tables, and stops extra divs from breaking flexbox or grid layouts.",
    Picture: FragmentsPicture,
    Details: FragmentsDetails,
    code: `function Cells({ user }) {
  return (
    <>
      <td>{user.name}</td>
      <td>{user.age}</td>
    </>
  );
}`,
    codeLabel: "Cells.jsx",
    codeHighlight: [3, 6],
    mistakes: [
      "“Fragments show up in the DOM as an element.” They don't. Only their children appear on the page.",
      "“You can give <> a key.” You can't. Use <Fragment key={id}> for lists.",
    ],
    followUps: [
      { q: "Why must a component return one root?", a: "A function can only return one value. JSX compiles to a single createElement call, so several siblings need a parent, and a fragment is a parent that leaves no trace." },
      { q: "Can a component return an array instead?", a: "Yes, but each item then needs a key. A fragment is usually cleaner." },
    ],
    related: ["jsx", "components"],
  },
  {
    id: "handling-events",
    topic: "basics",
    level: "easy",
    q: "How do events work in React? How do you pass arguments and call preventDefault?",
    short:
      "You pass a function to a camelCase prop like onClick, without calling it. React calls it later with an event object, a cross-browser wrapper around the native event. To pass an argument, wrap it in an arrow function, like onClick={() => remove(id)}. To stop the default browser action, call e.preventDefault().",
    Picture: EventsPicture,
    Details: EventsDetails,
    code: `function TodoForm({ todos, remove }) {
  function handleSubmit(e) {
    e.preventDefault();               // stop the page reload
  }
  return (
    <form onSubmit={handleSubmit}>
      {todos.map((t) => <button type="button" key={t.id} onClick={() => remove(t.id)}>✕</button>)}
    </form>
  );
}`,
    codeLabel: "TodoForm.jsx",
    codeHighlight: [3, 7],
    mistakes: [
      "“onClick={remove(id)} passes an argument.” It calls remove immediately during render. Use onClick={() => remove(id)}.",
      "“return false stops the default action.” Not in React. Call e.preventDefault().",
    ],
    followUps: [
      { q: "What is a synthetic event?", a: "React's wrapper around the browser event. It has the same methods (preventDefault, stopPropagation) and behaves the same in all browsers." },
      { q: "Does an arrow function in onClick hurt performance?", a: "It creates a new function each render. That's almost always fine. It only matters when passing it to a memoized child, where useCallback can help." },
      { q: "Where does React attach event listeners?", a: "On the root container of your app (since React 17; before that, on document), one listener per event type, not one per element. React then calls the right handler for you." },
    ],
    related: ["components", "state"],
  },
];

export default questions;
