import React, { useState } from "react";
import {
  Diagram,
  Canvas,
  Box,
  Arrow,
  Label,
  Analogy,
  Figure,
  Segmented,
  Switch,
  Btn,
  Callout,
  Compare,
  useStepper,
  StepControls,
} from "../../kit";

/* ------------------------------------------------------------------ */
/* Small helpers (local to this file)                                  */
/* ------------------------------------------------------------------ */

function Note({ tone = "gray", children }) {
  return (
    <div
      style={{
        padding: "10px 14px",
        borderRadius: 10,
        border: `1.5px solid var(--c-${tone})`,
        background: `var(--c-${tone}-soft)`,
        fontSize: 15,
        lineHeight: 1.55,
        color: "var(--text)",
      }}
    >
      {children}
    </div>
  );
}

/** Monospace text on a Canvas. */
function Mono({ x, y, size = 12.5, tone, anchor = "start", weight = 500, children }) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontWeight={weight}
      textAnchor={anchor}
      style={{ fontFamily: "var(--mono)", fill: tone ? `var(--c-${tone})` : "var(--text)", whiteSpace: "pre" }}
    >
      {children}
    </text>
  );
}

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

/* ------------------------------------------------------------------ */
/* Q (hooks): What is useId?                                           */
/* ------------------------------------------------------------------ */

function UseIdPicture() {
  return (
    <Diagram
      title="Each copy of the component gets its own id"
      caption="The same EmailField is used twice. useId gives each copy a different id, so each label points at its own input. The id is also the same on the server and in the browser."
    >
      <Canvas width={620} height={300}>
        {[0, 1].map((i) => {
          const x = 10 + i * 310;
          const id = i === 0 ? ":r1:" : ":r2:";
          return (
            <g key={i}>
              <rect x={x} y={10} width={290} height={170} rx={14} fill="var(--c-purple-soft)" stroke="var(--c-purple)" strokeWidth="2" />
              <Mono x={x + 145} y={34} size={13} weight={700} anchor="middle" tone="purple">
                {"<EmailField />"}
              </Mono>
              <Box x={x + 20} y={46} w={250} h={38} tone="pink" title={`useId() → "${id}"`} mono />
              <Box x={x + 20} y={122} w={110} h={44} tone="blue" title="<label>" sub={`htmlFor="${id}"`} mono />
              <Box x={x + 160} y={122} w={110} h={44} tone="blue" title="<input>" sub={`id="${id}"`} mono />
              <Arrow from={[x + 132, 144]} to={[x + 156, 144]} tone="green" />
              <Arrow from={[x + 110, 86]} to={[x + 75, 118]} tone="pink" />
              <Arrow from={[x + 180, 86]} to={[x + 215, 118]} tone="pink" />
            </g>
          );
        })}

        <Box x={10} y={200} w={290} h={44} tone="green" icon="🖥️" title={'Server HTML: id=":r1:"'} />
        <Box x={320} y={200} w={290} h={44} tone="green" icon="🌐" title={'Browser: id=":r1:"  ✓ same'} />
        <Arrow from={[301, 222]} to={[317, 222]} tone="green" />
        <Box x={10} y={252} w={600} h={40} tone="red" title="Math.random() or a counter: server 0.42 ≠ browser 0.87 → hydration mismatch" dashed />
      </Canvas>
    </Diagram>
  );
}

function UseIdDetails() {
  return (
    <>
      <p>
        <code className="inline">useId()</code> returns a <strong>unique, stable string</strong> for each place a component is used. Stable means
        it stays the same on every re-render of that component, and it's the same on the server and in the browser.
      </p>
      <p>
        <strong>What it's for:</strong> connecting HTML elements by id, mainly for accessibility:{" "}
        <code className="inline">htmlFor</code>/<code className="inline">id</code>, <code className="inline">aria-describedby</code>,{" "}
        <code className="inline">aria-labelledby</code>. A hard-coded <code className="inline">id="email"</code> breaks as soon as the component
        appears twice on one page.
      </p>
      <p>
        <strong>Why not Math.random() or a global counter?</strong> With server rendering, the server and browser would make different
        values, so the HTML wouldn't match (a hydration mismatch). useId is built from the component's position in the tree, so both sides
        agree.
      </p>
      <Callout type="gotcha" title="Not for keys">
        Don't use useId for list keys. Keys must come from your data (like <code className="inline">item.id</code>). Also don't rely on the
        exact format of the id: it has changed between React versions.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q (hooks): Lazy initial state                                       */
/* ------------------------------------------------------------------ */

const LAZY_SLOTS = 5;

function LazyPicture() {
  const [mode, setMode] = useState("eager");
  const [renders, setRenders] = useState(1);
  const eager = mode === "eager";
  const calls = eager ? renders : 1;
  function reset() {
    setRenders(1);
  }
  return (
    <Figure
      title="How many times does loadTodos() run?"
      onReset={() => {
        setMode("eager");
        reset();
      }}
      controls={
        <>
          <Segmented
            label="Code"
            value={mode}
            onChange={(v) => {
              setMode(v);
              reset();
            }}
            options={[
              { value: "eager", label: "useState(loadTodos())" },
              { value: "lazy", label: "useState(() => loadTodos())" },
            ]}
          />
          <Btn small variant="primary" onClick={() => setRenders((r) => Math.min(LAZY_SLOTS, r + 1))} disabled={renders >= LAZY_SLOTS}>
            🔁 Re-render (type a letter)
          </Btn>
        </>
      }
      caption="Re-render the component a few times. The starting value is only USED on the first render either way. The difference is whether the slow function still RUNS every time."
    >
      <Canvas width={620} height={186}>
        {Array.from({ length: LAZY_SLOTS }, (_, i) => {
          const happened = i < renders;
          const ran = happened && (eager || i === 0);
          const x = 10 + i * 122;
          return (
            <g key={i}>
              <Box
                x={x}
                y={24}
                w={110}
                h={56}
                tone="purple"
                title={`Render ${i + 1}`}
                sub={happened ? (i === 0 ? "first render" : "re-render") : "—"}
                dim={!happened}
                active={happened && i === renders - 1}
              />
              <Box
                x={x}
                y={100}
                w={110}
                h={56}
                tone={!happened ? "gray" : ran ? (i === 0 ? "green" : "red") : "gray"}
                title={!happened ? "" : ran ? "🐢 load ran" : "⏭ skipped"}
                sub={!happened ? "" : i === 0 ? "value used" : ran ? "result ignored" : "nothing to do"}
                dim={!happened}
                dashed={happened && !ran}
              />
              {happened && <Arrow from={[x + 55, 82]} to={[x + 55, 96]} tone={ran ? "orange" : "gray"} />}
            </g>
          );
        })}
        <Label x={310} y={178} size={13.5} weight={800} tone={eager && renders > 1 ? "red" : "green"}>
          {`loadTodos() ran ${calls}× in ${renders} render${renders > 1 ? "s" : ""}`}
          {eager && renders > 1 ? " (wasted work)" : ""}
        </Label>
      </Canvas>
    </Figure>
  );
}

function LazyDetails() {
  return (
    <>
      <p>
        React only uses the value you pass to <code className="inline">useState</code> on the <strong>first render</strong>. After that it
        ignores it and gives you the current state.
      </p>
      <p>
        But JavaScript doesn't know that. In <code className="inline">useState(loadTodos())</code>, the brackets after loadTodos mean “call it
        now”, so it runs on <strong>every</strong> render, and the result is thrown away. If you pass a function instead,{" "}
        <code className="inline">{"useState(() => loadTodos())"}</code> or just <code className="inline">useState(loadTodos)</code>, React calls
        it only once, when it needs the starting value. This function is called an <strong>initializer</strong>.
      </p>
      <Compare
        leftTitle="✅ Worth it for"
        leftTone="good"
        left={
          <ul>
            <li>Reading localStorage</li>
            <li>Parsing big JSON</li>
            <li>Building a large array or grid</li>
          </ul>
        }
        rightTitle="Not needed for"
        rightTone="bad"
        right={
          <ul>
            <li>useState(0), useState("")</li>
            <li>useState(props.name)</li>
            <li>Anything cheap: a plain value is fine</li>
          </ul>
        }
      />
      <p>
        The initializer should be pure and take no arguments. In StrictMode, React calls it twice in development to help you spot side
        effects. <code className="inline">useReducer</code> has the same idea as its third argument: <code className="inline">useReducer(reducer, arg, init)</code>.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q (hooks): useImperativeHandle                                      */
/* ------------------------------------------------------------------ */

const DOM_STUFF = ["play()", "pause()", "src", "style", "remove()", "innerHTML", "currentTime", "… 200 more"];

function ImperativePicture() {
  const [mode, setMode] = useState("handle");
  const handle = mode === "handle";
  return (
    <Figure
      title="Give the parent a small remote control, not the whole machine"
      onReset={() => setMode("handle")}
      controls={
        <Segmented
          label="Parent's ref gets"
          value={mode}
          onChange={setMode}
          options={[
            { value: "dom", label: "the raw <video> DOM node" },
            { value: "handle", label: "useImperativeHandle" },
          ]}
        />
      }
      caption={
        handle
          ? "With useImperativeHandle the child decides exactly what the parent can do: here, only play() and pause(). The real <video> stays private."
          : "Passing the ref straight to the DOM node hands the parent everything: it can change styles, remove the element, anything. Hard to change the child later."
      }
    >
      <Canvas width={620} height={250}>
        <Box x={10} y={90} w={160} h={70} tone="purple" icon="👪" title="Parent" sub="player.current.play()" />
        <Arrow from={[172, 125]} to={[244, 125]} tone="orange" animated label="ref" />

        <rect x={250} y={10} width={360} height={230} rx={14} fill="var(--c-purple-soft)" stroke="var(--c-purple)" strokeWidth="2" strokeDasharray="6 5" />
        <Mono x={430} y={32} size={13} weight={700} anchor="middle" tone="purple">
          {"<VideoPlayer ref={player} />"}
        </Mono>

        {handle ? (
          <>
            <Box x={266} y={86} w={140} h={78} tone="green" icon="🎮" title="Handle" sub="play() · pause()" active />
            <Arrow from={[408, 112]} to={[458, 112]} tone="green" label="calls" />
            <Arrow from={[408, 140]} to={[458, 140]} tone="green" />
            <Box x={462} y={70} w={132} h={110} tone="gray" icon="🎬" title="<video>" sub="private to the child" />
            <Label x={430} y={218} size={12.5} weight={700} tone="green">The parent can only press the two buttons</Label>
          </>
        ) : (
          <>
            <Box x={266} y={46} w={328} h={34} tone="red" icon="🎬" title="the real <video> element" active />
            {DOM_STUFF.map((d, i) => (
              <Mono key={d} x={282 + (i % 2) * 164} y={108 + Math.floor(i / 2) * 26} size={12.5} tone="red">
                {`• ${d}`}
              </Mono>
            ))}
            <Label x={430} y={226} size={12.5} weight={700} tone="red">The parent can touch everything</Label>
          </>
        )}
      </Canvas>
      <Analogy items={[{ emoji: "📺", real: "A TV remote: a few buttons, the wiring stays inside", react: "The handle object from useImperativeHandle" }]} />
    </Figure>
  );
}

function ImperativeDetails() {
  return (
    <>
      <p>
        Normally a parent controls a child with <strong>props</strong>. A few actions don't fit props well: “focus now”, “scroll to the top”,
        “play the video”. For those, the parent can hold a <strong>ref</strong> to the child.
      </p>
      <p>
        <code className="inline">{"useImperativeHandle(ref, () => ({ … }), [deps])"}</code> lets the child choose what that ref points to.
        Instead of the raw DOM node, the parent gets your own small object, with only the methods you want to expose.
      </p>
      <ul>
        <li>
          <strong>React 19:</strong> <code className="inline">ref</code> is a normal prop for function components, so you read it from props.
        </li>
        <li>
          <strong>React 18 and before:</strong> wrap the child in <code className="inline">forwardRef</code> to receive the ref as a second
          argument.
        </li>
      </ul>
      <Callout type="gotcha" title="Use it rarely">
        If something can be a prop, make it a prop. <code className="inline">{"<Modal isOpen={open} />"}</code> is better than{" "}
        <code className="inline">modalRef.current.open()</code>, because React stays in charge of what's on screen.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q (hooks): useSyncExternalStore                                     */
/* ------------------------------------------------------------------ */

const SYNC_STEPS = [
  { label: "1. Subscribe", text: "On mount, React calls subscribe(callback): “tell me when you change”." },
  { label: "2. Read", text: "React calls getSnapshot() to read the current value (online: true) and renders with it." },
  { label: "3. Store changes", text: "The Wi-Fi drops. The store calls the callback React gave it: “I changed!”" },
  { label: "4. Re-render", text: "React calls getSnapshot() again. The value is different (false), so it re-renders every component that reads it, all with the same value." },
];

function SyncStorePicture() {
  const stepper = useStepper(SYNC_STEPS.length, { interval: 1700 });
  const s = stepper.step;
  const online = s < 2;
  return (
    <Figure
      title="React subscribes to a store that lives outside it"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={SYNC_STEPS.length} labels={SYNC_STEPS.map((x) => x.label)} />}
      caption="Press Play. The data lives outside React (here: the browser's online status). useSyncExternalStore wires up the subscription and keeps every component in step."
    >
      <Canvas width={620} height={250}>
        <Box
          x={10}
          y={70}
          w={190}
          h={100}
          tone={online ? "blue" : "red"}
          icon="🗄️"
          title="External store"
          sub={`navigator.onLine = ${online}`}
          active={s === 2}
        />
        <Label x={105} y={196} size={12} weight={700} tone="gray">outside React</Label>

        <Arrow from={[412, 76]} to={[204, 76]} tone="purple" dashed={s !== 0} animated={s === 0} label="subscribe(callback)" />
        <Arrow from={[204, 120]} to={[412, 120]} tone="blue" dashed={s !== 1 && s !== 3} animated={s === 1 || s === 3} label={`getSnapshot() → ${online}`} />
        <Arrow from={[204, 164]} to={[412, 164]} tone="orange" dashed={s !== 2} animated={s === 2} label="callback(): “I changed!”" />

        <Box x={416} y={40} w={194} h={64} tone="purple" title="<StatusBar />" sub={online ? "🟢 Online" : "🔴 Offline"} mono active={s === 1 || s === 3} />
        <Box x={416} y={134} w={194} h={64} tone="purple" title="<SaveButton />" sub={online ? "enabled" : "disabled (offline)"} mono active={s === 3} />
        <Label x={513} y={226} size={12} weight={700} tone={s === 3 ? "green" : "gray"}>
          {s === 3 ? "✓ both show the same value" : "components using the hook"}
        </Label>
      </Canvas>
      <Note tone={s === 2 ? "orange" : s === 3 ? "green" : "blue"}>
        <strong>{SYNC_STEPS[s].label}:</strong> {SYNC_STEPS[s].text}
      </Note>
    </Figure>
  );
}

function SyncStoreDetails() {
  return (
    <>
      <p>
        <code className="inline">useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot?)</code> connects a component to data that{" "}
        <strong>React doesn't own</strong>: browser APIs (online status, a media query, window size), or a store library. Redux and Zustand
        use it inside their hooks.
      </p>
      <ul>
        <li>
          <strong>subscribe(callback)</strong>: start listening, call <code className="inline">callback</code> on every change, and return an
          unsubscribe function.
        </li>
        <li>
          <strong>getSnapshot()</strong>: return the current value.
        </li>
        <li>
          <strong>getServerSnapshot()</strong> (optional): the value to use during server rendering and hydration.
        </li>
      </ul>
      <p>
        <strong>Why not useState + useEffect?</strong> That works, but it's more code, it shows a stale value for one render, and with
        concurrent rendering two components could read <em>different</em> values during the same update (called <strong>tearing</strong>).
        useSyncExternalStore prevents that.
      </p>
      <Callout type="gotcha" title="Two classic bugs">
        getSnapshot must return the <strong>same</strong> value when nothing changed. Returning a new object each time (
        <code className="inline">{"() => ({ ...store })"}</code>) causes an infinite re-render loop. And define{" "}
        <code className="inline">subscribe</code> outside the component, or React will re-subscribe on every render.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q (basics): Why shouldn't you mutate state directly?                */
/* ------------------------------------------------------------------ */

function MutatePicture() {
  const [mode, setMode] = useState("mutate");
  const [added, setAdded] = useState(false);
  const mutate = mode === "mutate";
  const before = "Milk, Eggs";
  const after = "Milk, Eggs, Bread";
  return (
    <Figure
      title="Same box, or a new box?"
      onReset={() => {
        setMode("mutate");
        setAdded(false);
      }}
      controls={
        <>
          <Segmented
            label="Add with"
            value={mode}
            onChange={(v) => {
              setMode(v);
              setAdded(false);
            }}
            options={[
              { value: "mutate", label: "todos.push(…)" },
              { value: "copy", label: "[...todos, …]" },
            ]}
          />
          <Btn small variant="primary" onClick={() => setAdded(true)} disabled={added}>
            ➕ Add “Bread”
          </Btn>
        </>
      }
      caption="React decides whether state changed by asking one question: is it the same box (the same object in memory)? It doesn't look inside."
    >
      <Canvas width={620} height={262}>
        <Box x={10} y={30} w={130} h={48} tone="blue" title="old state" mono />
        {added && <Box x={10} y={150} w={130} h={48} tone="blue" title="new state" mono />}

        <Box
          x={200}
          y={22}
          w={210}
          h={64}
          tone={added && mutate ? "orange" : "purple"}
          icon="📦"
          title="Box #1"
          sub={added && mutate ? after + "  (changed!)" : before}
          active={added && mutate}
        />
        <Arrow from={[142, 54]} to={[196, 54]} tone="blue" />

        {added && !mutate && (
          <Box x={200} y={142} w={210} h={64} tone="green" icon="📦" title="Box #2 (new)" sub={after} active />
        )}
        {added && (
          <Arrow
            key={mode}
            from={[142, 174]}
            to={mutate ? [250, 90] : [196, 174]}
            tone="blue"
            animated
            curve={mutate ? 20 : 0}
          />
        )}

        {added && (
          <>
            <Box
              x={450}
              y={22}
              w={160}
              h={64}
              tone={mutate ? "red" : "green"}
              title={mutate ? "old === new" : "old !== new"}
              sub={mutate ? "“nothing changed” → skip" : "changed → re-render"}
              mono
              active
            />
            <Box
              x={450}
              y={142}
              w={160}
              h={64}
              tone={mutate ? "red" : "green"}
              icon="🖥️"
              title="Screen shows"
              sub={mutate ? before + "  ✗" : after + "  ✓"}
            />
            <Arrow from={[530, 88]} to={[530, 138]} tone={mutate ? "red" : "green"} />
            <Arrow from={[412, 54]} to={[446, 54]} tone="gray" />
            {!mutate && <Arrow from={[412, 166]} to={[446, 76]} tone="gray" />}
          </>
        )}
        {!added && <Label x={500} y={130} size={13} weight={700} tone="gray">👆 Press “Add Bread”</Label>}
        <Label x={310} y={248} size={13.5} weight={800} tone={!added ? "gray" : mutate ? "red" : "green"}>
          {!added ? "React compares state by reference, like Object.is(old, new)" : mutate ? "Data changed, screen didn't: a bug" : "New box → React notices → screen updates"}
        </Label>
      </Canvas>
    </Figure>
  );
}

function MutateDetails() {
  return (
    <>
      <p>
        When you call a setter, React compares the old and new value with <code className="inline">Object.is</code>. For objects and arrays
        that only checks <strong>“is it the same object in memory?”</strong>, not what's inside. If you change the array in place and pass it
        back, it's the same object, so React thinks nothing changed and can skip the re-render.
      </p>
      <p>Even when something else makes it re-render, mutation still causes bugs:</p>
      <ul>
        <li>
          <code className="inline">React.memo</code>, <code className="inline">useMemo</code> and effect dependencies also compare by reference,
          so they miss the change.
        </li>
        <li>Old values you kept (for undo, or the previous render) get changed too.</li>
      </ul>
      <Compare
        leftTitle="❌ Mutates (changes the box)"
        left={
          <ul>
            <li>arr.push, pop, splice, sort, reverse</li>
            <li>arr[0] = x</li>
            <li>obj.name = "x"</li>
          </ul>
        }
        rightTitle="✅ Makes a new box"
        right={
          <ul>
            <li>[...arr, x], arr.filter, arr.map</li>
            <li>arr.toSorted(), arr.toReversed()</li>
            <li>{"{ ...obj, name: \"x\" }"}</li>
          </ul>
        }
      />
      <Callout type="tip">
        Nested data needs a copy at every level you change. If that gets painful, Immer (built into Redux Toolkit) lets you write “mutating”
        code that safely produces a new copy.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q (basics): Conditional rendering                                   */
/* ------------------------------------------------------------------ */

const COND = {
  and: {
    code: "{isLoggedIn && <Menu />}",
    cond: (on) => `isLoggedIn = ${on}`,
    yes: "<Menu />",
    no: "nothing",
    noSub: "false renders nothing",
    tip: "Use && when there is nothing to show in the “else” case.",
  },
  ternary: {
    code: "{isLoggedIn ? <Menu /> : <Login />}",
    cond: (on) => `isLoggedIn = ${on}`,
    yes: "<Menu />",
    no: "<Login />",
    noSub: "the other branch",
    tip: "Use the ternary (a ? b : c) when you want one thing OR another.",
  },
  early: {
    code: "if (loading) return <Spinner />;",
    cond: (on) => `loading = ${on}`,
    yes: "<Spinner />",
    yesSub: "return early: stop here",
    no: "<Page />",
    noSub: "keep going to the main return",
    tip: "Use an if with an early return for bigger branches, like loading or error screens. Return null to show nothing.",
  },
  zero: {
    code: "{count && <Badge n={count} />}",
    cond: (on) => `count = ${on ? 3 : 0}`,
    yes: "<Badge n={3} />",
    no: "0",
    noSub: "a stray 0 on the screen!",
    tip: "0 && … gives back 0, and React DOES print numbers. Write count > 0 && … (or a ternary) instead.",
  },
};

function ConditionalPicture() {
  const [pat, setPat] = useState("and");
  const [on, setOn] = useState(true);
  const c = COND[pat];
  const gotcha = pat === "zero" && !on;
  return (
    <Figure
      title="Pick a pattern, then flip the condition"
      onReset={() => {
        setPat("and");
        setOn(true);
      }}
      controls={
        <>
          <Segmented
            label="Pattern"
            value={pat}
            onChange={setPat}
            options={[
              { value: "and", label: "&&" },
              { value: "ternary", label: "? :" },
              { value: "early", label: "early return" },
              { value: "zero", label: "the 0 gotcha" },
            ]}
          />
          <Switch checked={on} onChange={setOn} label={pat === "zero" ? "count is 3" : "condition is true"} />
        </>
      }
      caption="The orange box is the condition. The lit arrow shows which branch React renders. Try “the 0 gotcha” with the switch off."
    >
      <Canvas width={620} height={236}>
        <Mono x={310} y={22} size={13.5} weight={700} anchor="middle" tone="purple">
          {c.code}
        </Mono>
        <Box x={10} y={84} w={200} h={64} tone="orange" title={c.cond(on)} sub={on ? "truthy" : "falsy"} mono active />

        <Arrow from={[212, 102]} to={[372, 60]} tone={on ? "green" : "gray"} animated={on} dashed={!on} width={on ? 3 : 2} label="true" />
        <Arrow
          from={[212, 130]}
          to={[372, 172]}
          tone={!on ? (gotcha ? "red" : "green") : "gray"}
          animated={!on}
          dashed={on}
          width={!on ? 3 : 2}
          label="false"
          labelOffset={22}
        />

        <Box x={376} y={30} w={234} h={60} tone="green" title={c.yes} sub={c.yesSub ?? "shown"} mono active={on} dim={!on} />
        <Box
          x={376}
          y={142}
          w={234}
          h={60}
          tone={pat === "zero" ? "red" : pat === "and" ? "gray" : "green"}
          title={c.no}
          sub={c.noSub}
          mono
          active={!on}
          dim={on}
          dashed={pat === "and"}
        />
        <Label x={310} y={228} size={13.5} weight={800} tone={gotcha ? "red" : "gray"}>
          {gotcha ? "⚠️ The screen shows “0”" : `Screen shows: ${on ? c.yes : c.no}`}
        </Label>
      </Canvas>
      <Note tone={pat === "zero" ? "red" : "blue"}>{c.tip}</Note>
    </Figure>
  );
}

function ConditionalDetails() {
  return (
    <>
      <p>
        Inside JSX braces you can only write <strong>expressions</strong> (things that give back a value), not statements like{" "}
        <code className="inline">if</code>. So there are three everyday patterns:
      </p>
      <ul>
        <li>
          <strong>&&</strong>: “show this, or nothing”.
        </li>
        <li>
          <strong>Ternary</strong> <code className="inline">a ? b : c</code>: “show this OR that”.
        </li>
        <li>
          <strong>if + early return</strong> (or an if that sets a variable before the return): for bigger branches. Returning{" "}
          <code className="inline">null</code> renders nothing.
        </li>
      </ul>
      <p>
        <strong>What renders nothing:</strong> <code className="inline">false</code>, <code className="inline">null</code>,{" "}
        <code className="inline">undefined</code>, <code className="inline">true</code> and empty strings. <strong>Numbers are printed</strong>,
        including <code className="inline">0</code> (and NaN). That's the whole “0 &&” gotcha.
      </p>
      <Callout type="gotcha" title="Hiding vs not rendering">
        When a condition removes a component, it is unmounted and its state is lost. If you need to keep the state (a half-filled form tab),
        hide it with CSS instead.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q (state): Derived state                                            */
/* ------------------------------------------------------------------ */

const PEOPLE = ["Ann", "Bob", "Cara"];

function DerivedPicture() {
  const [mode, setMode] = useState("copy");
  const [i, setI] = useState(0);
  const name = PEOPLE[i % PEOPLE.length];
  const copy = mode === "copy";
  const shown = copy ? PEOPLE[0] : name;
  const stale = copy && i > 0;
  return (
    <Figure
      title="One source of truth, or two copies?"
      onReset={() => {
        setMode("copy");
        setI(0);
      }}
      controls={
        <>
          <Segmented
            label="Child"
            value={mode}
            onChange={(v) => {
              setMode(v);
              setI(0);
            }}
            options={[
              { value: "copy", label: "copies prop into state" },
              { value: "derive", label: "computes from prop" },
            ]}
          />
          <Btn small variant="primary" onClick={() => setI((n) => n + 1)}>
            ✏️ Parent changes the name
          </Btn>
        </>
      }
      caption="The parent passes name down. A useState copy only reads it the first time, so it goes stale. Computing during render always uses the latest prop."
    >
      <Canvas width={620} height={244}>
        <Box x={200} y={10} w={220} h={56} tone="purple" title="Parent" sub={`name = "${name}"`} active={i > 0} />
        <Arrow key={i} from={[310, 68]} to={[310, 104]} tone="blue" animated />
        <Label x={320} y={92} anchor="start" size={12.5} weight={700} tone="blue">prop</Label>

        <rect x={30} y={108} width={560} height={126} rx={14} fill="var(--c-purple-soft)" stroke="var(--c-purple)" strokeWidth="2" strokeDasharray="6 5" />
        <Label x={60} y={130} anchor="start" size={13} weight={800} tone="purple">Child</Label>
        <Box x={50} y={142} w={150} h={56} tone="blue" title={`name: "${name}"`} sub="the prop (fresh)" mono />
        <Arrow from={[202, 170]} to={[240, 170]} tone={copy ? "red" : "green"} dashed={copy && i > 0} />
        <Box
          x={244}
          y={142}
          w={190}
          h={56}
          tone={copy ? (stale ? "red" : "orange") : "green"}
          title={copy ? "useState(name)" : '"Hi " + name'}
          sub={copy ? (stale ? `still "${PEOPLE[0]}": stuck` : "copied once, at mount") : "recomputed every render"}
          mono
          active={i > 0}
        />
        <Arrow from={[436, 170]} to={[454, 170]} tone="gray" />
        <Box x={458} y={142} w={118} h={56} tone={stale ? "red" : "green"} icon="🖥️" title={`Hi ${shown}`} sub={stale ? "wrong!" : "correct"} />
      </Canvas>
    </Figure>
  );
}

function DerivedDetails() {
  return (
    <>
      <p>
        <strong>Derived state</strong> is any value you can <em>calculate</em> from props or other state: a full name from first and last
        name, a filtered list, a total price, “is the form valid?”.
      </p>
      <p>
        <strong>Don't store it. Compute it during render.</strong> If you copy it into state, you now have two copies of the truth that can
        disagree. <code className="inline">useState(prop)</code> only reads the prop on the first render, so later changes are ignored.
      </p>
      <Compare
        leftTitle="❌ Copy and sync"
        left={
          <ul>
            <li>useState(props.x) + a useEffect to keep it updated</li>
            <li>An extra render every time, and a moment showing the old value</li>
            <li>Easy to forget a case</li>
          </ul>
        }
        rightTitle="✅ Derive"
        right={
          <ul>
            <li>const full = first + " " + last;</li>
            <li>Always right, no extra render</li>
            <li>Slow to compute? Wrap it in useMemo</li>
          </ul>
        }
      />
      <Callout type="tip" title="When copying is OK">
        When you really want only the <em>starting</em> value (an editable form pre-filled from a prop). Name the prop{" "}
        <code className="inline">initialName</code> so it's obvious, and use a <code className="inline">key</code> to reset it if the source
        changes.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q (state): Resetting state with a key                               */
/* ------------------------------------------------------------------ */

function DraftBox() {
  const [draft, setDraft] = useState("");
  return (
    <input
      style={INPUT_STYLE}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      placeholder="Type a message, then switch contact…"
      aria-label="Message draft"
    />
  );
}

function ResetKeyPicture() {
  const [useKey, setUseKey] = useState(false);
  const [contact, setContact] = useState("Alice");
  const [switches, setSwitches] = useState(0);
  const [prev, setPrev] = useState(null);
  function pick(c) {
    if (c === contact) return;
    setPrev(contact);
    setContact(c);
    setSwitches((n) => n + 1);
  }
  const switched = switches > 0;
  return (
    <Figure
      title="Same spot, same type = same state. New key = fresh start"
      onReset={() => {
        setUseKey(false);
        setContact("Alice");
        setSwitches(0);
        setPrev(null);
      }}
      controls={
        <>
          <Segmented
            label="Chat is rendered as"
            value={useKey}
            onChange={(v) => {
              setUseKey(v);
              setSwitches(0);
              setPrev(null);
            }}
            options={[
              { value: false, label: "<Chat contact={c} />" },
              { value: true, label: "<Chat key={c} contact={c} />" },
            ]}
          />
        </>
      }
      caption="Type a draft below, then switch contact. Without a key, React sees the same <Chat> in the same place and keeps its state, so your draft to Alice is now addressed to Bob."
    >
      <Canvas width={620} height={176}>
        <Box
          x={10}
          y={40}
          w={230}
          h={70}
          tone={switched && useKey ? "red" : "purple"}
          title={useKey ? `<Chat key="${prev ?? contact}">` : "<Chat>"}
          sub={switched ? (useKey ? "🗑 removed, state thrown away" : `was showing ${prev}`) : `showing ${contact}`}
          mono
          dim={switched && useKey}
          dashed={switched && useKey}
        />
        {switched && (
          <>
            <Arrow
              key={switches}
              from={[242, 75]}
              to={[376, 75]}
              tone={useKey ? "green" : "orange"}
              animated
              label={useKey ? "new key" : "same type + place"}
              labelOffset={-44}
            />
            <Box
              x={380}
              y={40}
              w={230}
              h={70}
              tone={useKey ? "green" : "orange"}
              title={useKey ? `<Chat key="${contact}">` : "<Chat>"}
              sub={useKey ? "✨ new: fresh, empty draft" : `showing ${contact}, OLD draft kept`}
              mono
              active
            />
          </>
        )}
        {!switched && <Label x={490} y={86} size={13} weight={700} tone="gray">👇 Type, then switch contact</Label>}
        <Label x={310} y={156} size={13.5} weight={800} tone={!switched ? "gray" : useKey ? "green" : "red"}>
          {!switched ? "React ties state to a component's place in the tree" : useKey ? "New key → React unmounts the old Chat and mounts a new one" : "Bug: the draft followed you to the other chat"}
        </Label>
      </Canvas>
      <div style={{ border: "1.5px solid var(--border)", borderRadius: 12, padding: 12, display: "grid", gap: 10, background: "var(--bg-elev)" }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontWeight: 700 }}>Chat with:</span>
          {["Alice", "Bob"].map((c) => (
            <Btn key={c} small variant={contact === c ? "primary" : "default"} onClick={() => pick(c)}>
              {c === "Alice" ? "👩" : "👨"} {c}
            </Btn>
          ))}
        </div>
        <div style={{ fontSize: 14, color: "var(--text-soft)" }}>
          To: <strong>{contact}</strong>
        </div>
        {useKey ? <DraftBox key={contact} /> : <DraftBox />}
      </div>
    </Figure>
  );
}

function ResetKeyDetails() {
  return (
    <>
      <p>
        React keeps a component's state as long as the <strong>same type of component stays in the same place</strong> in the tree. Changing
        its props does <em>not</em> reset its state.
      </p>
      <p>
        A <code className="inline">key</code> is part of a component's identity. Give it a different key and React treats it as a{" "}
        <strong>different component</strong>: it unmounts the old one (running effect cleanups, throwing away its state and DOM) and mounts a
        brand-new one with fresh state.
      </p>
      <ul>
        <li>Switching between profiles, chats or documents: <code className="inline">{"<Profile key={userId} />"}</code></li>
        <li>Clearing a form after submit: bump a number and use it as the key</li>
        <li>Restarting an animation or a video player</li>
      </ul>
      <Callout type="tip" title="Other ways">
        You can also lift the state up and reset it there, or keep one draft per contact in an object (if you want each draft remembered).
        Rendering a different component <em>type</em> in the same spot also resets everything below it.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q (advanced): Hydration mismatch                                    */
/* ------------------------------------------------------------------ */

const HYD_STEPS = ["Server renders", "HTML on screen", "Browser renders", "React compares"];

function HydrationPicture() {
  const stepper = useStepper(HYD_STEPS.length, { interval: 1500 });
  const [fixed, setFixed] = useState(false);
  const s = stepper.step;
  const serverText = fixed ? "Time: …" : "Time: 10:00:00";
  const clientText = fixed ? "Time: …" : "Time: 10:00:03";
  return (
    <Figure
      title="The browser's first render must match the server's HTML"
      onReset={() => {
        stepper.reset();
        setFixed(false);
      }}
      controls={
        <>
          <StepControls stepper={stepper} total={HYD_STEPS.length} labels={HYD_STEPS} />
          <Switch checked={fixed} onChange={setFixed} label="Fix: show the time only after mount (useEffect)" />
        </>
      }
      caption="Press Play. The clock is rendered on the server, then again in the browser a few seconds later. Then turn on the fix and play again."
    >
      <Canvas width={620} height={262}>
        <Box x={10} y={30} w={180} h={74} tone="purple" icon="🖥️" title="1. Server" sub={serverText} active={s === 0} />
        <Arrow from={[192, 67]} to={[226, 67]} tone="gray" dashed={s < 1} />
        <Box x={230} y={30} w={170} h={74} tone="blue" icon="📄" title="2. HTML shown" sub="visible, not clickable yet" dim={s < 1} active={s === 1} />
        <Arrow from={[402, 67]} to={[436, 67]} tone="gray" dashed={s < 2} />
        <Box x={440} y={30} w={170} h={74} tone="purple" icon="🌐" title="3. Browser" sub={clientText} dim={s < 2} active={s === 2} />

        {s >= 3 && (
          <>
            <Arrow from={[100, 106]} to={[220, 160]} tone={fixed ? "green" : "red"} curve={-10} />
            <Arrow from={[525, 106]} to={[400, 160]} tone={fixed ? "green" : "red"} curve={10} />
            <Box
              x={160}
              y={160}
              w={300}
              h={70}
              tone={fixed ? "green" : "red"}
              title={fixed ? "✅ Match! Handlers attached" : "❌ Text doesn't match!"}
              sub={fixed ? "then the effect fills in 10:00:03" : "error + React re-renders this part from scratch"}
              active
            />
          </>
        )}
        {s < 3 && <Label x={310} y={200} size={13} weight={700} tone="gray">4. React compares server HTML with its own render…</Label>}
        <Label x={310} y={252} size={12.5} weight={700} tone="gray">Hydration = attaching React to HTML the server already made</Label>
      </Canvas>
    </Figure>
  );
}

function HydrationDetails() {
  return (
    <>
      <p>
        With server rendering, the server sends ready-made HTML. The browser then <strong>hydrates</strong> it: React renders the same
        components again and expects the result to match the HTML exactly, so it can just attach event handlers. If it doesn't match, that's a{" "}
        <strong>hydration mismatch</strong>.
      </p>
      <p>
        <strong>What happens then:</strong> React logs an error and has to throw away the server HTML for that part and render it again in the
        browser. That's slower, can flicker, and loses the benefit of server rendering. (For a mismatched <em>attribute</em> React may even
        leave the wrong server value on the page.)
      </p>
      <Compare
        leftTitle="Common causes"
        leftTone="bad"
        left={
          <ul>
            <li>Dates, times, Math.random()</li>
            <li>typeof window checks or localStorage during render</li>
            <li>Different locale or time zone (toLocaleString)</li>
            <li>Invalid HTML, like a {"<div>"} inside a {"<p>"}</li>
            <li>Browser extensions changing the page</li>
          </ul>
        }
        rightTitle="Fixes"
        rightTone="good"
        right={
          <ul>
            <li>Render the same thing first, update in useEffect</li>
            <li>Send the value from the server (props / data)</li>
            <li>useId instead of random ids</li>
            <li>Fix the HTML nesting</li>
            <li>Last resort: suppressHydrationWarning on one element</li>
          </ul>
        }
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q (rendering): Why must components be pure?                         */
/* ------------------------------------------------------------------ */

function PurePicture() {
  const [mode, setMode] = useState("impure");
  const [renders, setRenders] = useState(0);
  const pure = mode === "pure";
  const outputs = Array.from({ length: renders }, (_, i) => (pure ? "Guest #1" : `Guest #${i + 1}`));
  const shown = outputs.slice(-4);
  const offset = outputs.length - shown.length;
  return (
    <Figure
      title="Same input → same output, every time?"
      onReset={() => {
        setMode("impure");
        setRenders(0);
      }}
      controls={
        <>
          <Segmented
            label="Component"
            value={mode}
            onChange={(v) => {
              setMode(v);
              setRenders(0);
            }}
            options={[
              { value: "impure", label: "changes an outside variable" },
              { value: "pure", label: "pure" },
            ]}
          />
          <Btn small variant="primary" onClick={() => setRenders((r) => r + 1)}>
            ▶ Render it
          </Btn>
        </>
      }
      caption="React may call your component more than once for the same props: StrictMode does it on purpose in development. Press Render a few times and compare the outputs."
    >
      <Canvas width={620} height={240}>
        <Box x={10} y={60} w={150} h={64} tone="blue" title="props" sub="number = 1, always" mono />
        <Arrow from={[162, 92]} to={[220, 92]} tone="blue" animated={renders > 0} key={`a${renders}`} />
        <Box
          x={224}
          y={52}
          w={170}
          h={80}
          tone={pure ? "purple" : "red"}
          icon="⚙️"
          title="Guest()"
          sub={pure ? "uses only its props" : "guests = guests + 1"}
          mono
          active={renders > 0}
        />
        {!pure && (
          <>
            <Box x={224} y={160} w={170} h={50} tone="red" title={`let guests = ${renders}`} sub="outside the component" mono dashed />
            <Arrow from={[309, 134]} to={[309, 156]} tone="red" animated={renders > 0} key={`g${renders}`} />
          </>
        )}
        <Arrow from={[396, 92]} to={[440, 92]} tone={pure ? "green" : "red"} />
        <Label x={527} y={22} size={13} weight={800} tone="gray">Outputs</Label>
        {shown.length === 0 && <Label x={527} y={96} size={13} weight={700} tone="gray">👆 Press Render</Label>}
        {shown.map((o, i) => (
          <Box
            key={offset + i}
            x={444}
            y={34 + i * 50}
            w={166}
            h={40}
            tone={pure || offset + i === 0 ? "green" : "red"}
            title={`${offset + i + 1}: <p>${o}</p>`}
            mono
          />
        ))}
      </Canvas>
      <Note tone={pure ? "green" : renders > 1 ? "red" : "gray"}>
        {pure
          ? "Pure: same props in, same JSX out, however many times React calls it. Nothing outside is changed."
          : renders > 1
            ? "Same props, different result each time. In StrictMode (dev) you'd see Guest #2 straight away, because React renders twice. With concurrent rendering, React may also start a render and throw it away."
            : "This version changes a variable that lives outside the component while rendering. Press Render more than once."}
      </Note>
    </Figure>
  );
}

function PureDetails() {
  return (
    <>
      <p>
        A <strong>pure</strong> component is like a math formula. It follows two rules:
      </p>
      <ol>
        <li>
          <strong>Same inputs, same output.</strong> Given the same props, state and context, it returns the same JSX.
        </li>
        <li>
          <strong>It minds its own business.</strong> While rendering, it doesn't change anything that existed before it was called: no
          changing outside variables or props, no fetch, no touching the DOM, no timers.
        </li>
      </ol>
      <p>
        <strong>Why React needs this:</strong> React decides <em>when</em> and <em>how often</em> to call your components. It may render twice
        in StrictMode, pause and restart a render (concurrent rendering), throw a render away, or skip one (memo). That's only safe if calling
        your function has no effect on the outside world. The React Compiler also relies on it.
      </p>
      <Callout type="key" title="Where side effects go">
        First choice: an <strong>event handler</strong> (things that happen because the user did something). If it must happen because the
        component is on screen (a subscription, syncing with a widget), use <strong>useEffect</strong>. Never in the render body.
      </Callout>
      <p>
        Changing things you created <em>during</em> this render is fine: making a new array and pushing into it is “local mutation” and
        perfectly pure.
      </p>
      <Analogy items={[{ emoji: "📖", real: "A recipe: same ingredients → same cake, and reading it doesn't empty your fridge", react: "A pure component" }]} />
    </>
  );
}

/* ------------------------------------------------------------------ */

const questions = [
  {
    id: "useid-hook",
    topic: "hooks",
    level: "medium",
    q: "What is useId, and when do you use it?",
    short:
      "useId is a hook that gives each instance of a component a unique id that stays stable across re-renders and is the same on the server and in the browser. I use it to connect elements for accessibility, like a label's htmlFor to an input's id, or aria-describedby. It's not for list keys: those should come from the data.",
    Picture: UseIdPicture,
    Details: UseIdDetails,
    code: `function EmailField() {
  const id = useId();                       // unique per copy of the component
  return (
    <>
      <label htmlFor={id}>Email</label>
      <input id={id} type="email" aria-describedby={id + "-hint"} />
      <p id={id + "-hint"}>We never share it.</p>
    </>
  );
}`,
    codeLabel: "EmailField.jsx",
    codeHighlight: [2, 5, 6],
    mistakes: [
      "“I use useId for keys in a list.” Keys must come from your data, so React can match items between renders.",
      "“Math.random() works just as well.” It gives different values on the server and in the browser, which breaks hydration, and a new value on every render.",
    ],
    followUps: [
      { q: "I need several ids in one component. Call useId many times?", a: "One call is enough: add suffixes, like id + \"-name\" and id + \"-email\"." },
      { q: "Can I use the id in a CSS selector?", a: "Avoid it. The format contains special characters and changes between versions. Use classes for styling." },
      { q: "Why is it the same on the server and the client?", a: "It's based on the component's position in the tree, not on a counter or randomness, so both renders produce the same value." },
    ],
    related: ["hooks-rules", "jsx"],
  },
  {
    id: "lazy-initial-state",
    topic: "hooks",
    level: "medium",
    q: "What is lazy initial state (useState(() => …))?",
    short:
      "useState only uses its starting value on the first render, but if you write useState(expensive()), JavaScript still calls expensive() on every render and throws the result away. If you pass a function instead, useState(() => expensive()), React calls it only once, on the first render. It's worth doing when the starting value is slow to compute, like reading localStorage or parsing JSON.",
    Picture: LazyPicture,
    Details: LazyDetails,
    code: `// ❌ loadTodos() runs on EVERY render; the result is ignored after the first
const [todos, setTodos] = useState(loadTodos());

// ✅ React calls it only on the first render
const [todos, setTodos] = useState(() => loadTodos());
// also fine: useState(loadTodos)   ← pass the function, don't call it

function loadTodos() {
  return JSON.parse(localStorage.getItem("todos") ?? "[]");
}`,
    codeLabel: "TodoApp.jsx",
    codeHighlight: [5],
    mistakes: [
      "“useState(fn()) only runs fn once.” The value is only used once, but fn() is still called every render.",
      "“Lazy initial state is the same as the updater function.” No: setCount(c => c + 1) is the updater for later changes. The initializer is only for the first value.",
    ],
    followUps: [
      { q: "Should I always pass a function to useState?", a: "No. For cheap values like 0, \"\" or a prop, a plain value is simpler and just as fast." },
      { q: "Does useReducer have the same thing?", a: "Yes: useReducer(reducer, initialArg, init) calls init(initialArg) only on the first render." },
      { q: "What happens to the initial value if the prop it came from changes later?", a: "Nothing: state ignores it after the first render. Compute from the prop instead, or reset the component with a key." },
    ],
    related: ["state", "performance"],
  },
  {
    id: "use-imperative-handle",
    topic: "hooks",
    level: "hard",
    q: "What does useImperativeHandle do?",
    short:
      "It lets a component decide what a parent gets when it puts a ref on it. Instead of exposing the whole DOM node, you expose a small object with just the methods you choose, like play() and pause(). In React 19 the ref arrives as a normal prop; in React 18 you wrap the component in forwardRef. Use it rarely, only for actions that don't fit props, like focus or scroll.",
    Picture: ImperativePicture,
    Details: ImperativeDetails,
    code: `function VideoPlayer({ ref }) {             // React 18: forwardRef((props, ref) => …)
  const videoRef = useRef(null);
  useImperativeHandle(ref, () => ({
    play: () => videoRef.current.play(),
    pause: () => videoRef.current.pause(),
  }), []);
  return <video ref={videoRef} src="/intro.mp4" />;
}
// Parent: const player = useRef(null);  <VideoPlayer ref={player} />  player.current.play();`,
    codeLabel: "VideoPlayer.jsx (React 19)",
    codeHighlight: [3, 4, 5],
    mistakes: [
      "“Use it to let the parent read the child's state.” If the parent needs the data, lift the state up. Refs are for imperative actions.",
      "“It replaces forwardRef.” It works together with it in React 18. In React 19 you don't need forwardRef because ref is a prop, but you still use useImperativeHandle to customise the value.",
    ],
    followUps: [
      { q: "Why not just pass the DOM node?", a: "That gives the parent full access, which ties it to the child's inner markup. A handle is a small, stable API you control." },
      { q: "What's the third argument?", a: "A dependency array, like useEffect's. React re-creates the handle object when those values change." },
      { q: "Give a real use case.", a: "A custom input exposing focus() and clear(), a carousel exposing next(), or a video player exposing play() and pause()." },
    ],
    related: ["refs", "props"],
  },
  {
    id: "use-sync-external-store",
    topic: "hooks",
    level: "hard",
    q: "What is useSyncExternalStore for?",
    short:
      "It's a hook for reading data that lives outside React, like a browser API or a store library, and re-rendering when it changes. You give it a subscribe function and a getSnapshot function that returns the current value. React subscribes for you and makes sure every component sees the same value, even with concurrent rendering. Libraries like Redux and Zustand use it under the hood.",
    Picture: SyncStorePicture,
    Details: SyncStoreDetails,
    code: `function subscribe(callback) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}
const useOnline = () =>
  useSyncExternalStore(subscribe, () => navigator.onLine, () => true);`,
    codeLabel: "useOnline.js",
    codeHighlight: [10],
    mistakes: [
      "“It's for any state.” For state React owns, use useState or useReducer. This is only for data stored outside React.",
      "“getSnapshot can return a fresh object.” It must return the same value when nothing changed, or React re-renders forever.",
    ],
    followUps: [
      { q: "What is tearing?", a: "When different parts of the screen show different versions of the same data during one update. It can happen with concurrent rendering if components read a changing external value at different times." },
      { q: "What is the third argument for?", a: "getServerSnapshot: the value to use on the server and during hydration, where browser APIs don't exist." },
      { q: "Do I use this hook directly very often?", a: "Not often. You mostly use it through libraries, or to write small custom hooks for browser APIs." },
    ],
    related: ["effects", "rendering"],
  },
  {
    id: "dont-mutate-state",
    topic: "basics",
    level: "easy",
    q: "Why shouldn't you mutate state directly?",
    short:
      "React checks whether state changed by comparing references, like asking “is this the same box?”, not by looking inside. If you change an array or object in place and set it again, it's still the same box, so React may skip the re-render and the screen goes stale. Always make a new copy with the change, using spread, map or filter.",
    Picture: MutatePicture,
    Details: MutateDetails,
    code: `// ❌ Mutating: same array, React sees “no change”
todos.push("Bread");
setTodos(todos);

// ✅ A new array / object each time
setTodos([...todos, "Bread"]);                              // add
setTodos(todos.filter((t) => t !== "Milk"));                // remove
setUser({ ...user, address: { ...user.address, city: "Paris" } });  // nested`,
    codeLabel: "immutable-updates.js",
    codeHighlight: [6, 7, 8],
    mistakes: [
      "“React compares the contents of objects.” It doesn't. It compares references (Object.is), which is fast but means you must create new objects.",
      "“const means I can't change it.” const stops you re-assigning the variable, but you can still mutate the array or object it points to.",
      "“A spread copy is a deep copy.” It only copies one level. Nested objects you change must be copied too.",
    ],
    followUps: [
      { q: "Isn't copying slow?", a: "Spread copies are shallow: only the top level is new, and the items inside are shared. That's cheap for normal UI data." },
      { q: "What is Immer?", a: "A library that lets you write code that looks like mutation on a draft, and it produces a new immutable copy for you. Redux Toolkit uses it." },
      { q: "How do you sort state without mutating it?", a: "Use toSorted() or [...arr].sort(), never arr.sort() on the state array itself." },
    ],
    related: ["state", "rendering"],
  },
  {
    id: "conditional-rendering",
    topic: "basics",
    level: "easy",
    q: "How do you render something conditionally in React?",
    short:
      "Three common ways: cond && <A /> when there's nothing to show otherwise, a ternary cond ? <A /> : <B /> for one thing or another, and an if with an early return for bigger branches like loading screens. Returning null renders nothing. Watch out for count && …: if count is 0, React prints a 0, so write count > 0 && … instead.",
    Picture: ConditionalPicture,
    Details: ConditionalDetails,
    code: `function Inbox({ user, messages }) {
  if (!user) return <LoginButton />;                       // early return

  return (
    <>
      <h1>{user.isAdmin ? "Admin inbox" : "Inbox"}</h1>     {/* either / or */}
      {messages.length > 0 && <Badge n={messages.length} />}  {/* not just messages.length */}
    </>
  );
}`,
    codeLabel: "Inbox.jsx",
    codeHighlight: [2, 6, 7],
    mistakes: [
      "“You can write if inside JSX braces.” Braces take expressions only. Use && or a ternary, or put the if before the return.",
      "“{items.length && <List />} is fine.” When the list is empty it renders a 0 on the screen.",
    ],
    followUps: [
      { q: "How do you render nothing?", a: "Return null (or false) from the component, or let the && expression be false." },
      { q: "Hide with CSS or don't render?", a: "Not rendering unmounts it and resets its state. Hiding with CSS keeps it mounted and keeps its state. Pick based on whether you need that state." },
      { q: "What about many cases (loading / error / empty / data)?", a: "Use early returns for each one, or an object/switch that maps a status to a component. Nested ternaries get hard to read." },
    ],
    related: ["jsx", "components"],
  },
  {
    id: "derived-state",
    topic: "state",
    level: "medium",
    q: "What is derived state, and why should you avoid copying props into state?",
    short:
      "Derived state is anything you can calculate from props or other state, like a full name or a filtered list. You shouldn't store it: just compute it during render. If you copy a prop into state, useState only reads it the first time, so when the prop changes the copy goes stale. Then you need an effect to keep it in sync, which adds an extra render and bugs.",
    Picture: DerivedPicture,
    Details: DerivedDetails,
    code: `// ❌ Copy + sync: two sources of truth and an extra render
const [fullName, setFullName] = useState(first + " " + last);
useEffect(() => setFullName(first + " " + last), [first, last]);

// ✅ Just compute it while rendering
const fullName = first + " " + last;

// ✅ Slow to compute? Remember it with useMemo
const visible = useMemo(() => todos.filter(matches), [todos, matches]);`,
    codeLabel: "derived.jsx",
    codeHighlight: [6, 9],
    mistakes: [
      "“useState(props.value) keeps it in sync with the prop.” It reads the prop once, on the first render only.",
      "“Use useEffect to update state when props change.” That's an extra render with a stale value in between. Compute it instead, or reset with a key.",
    ],
    followUps: [
      { q: "What does “single source of truth” mean?", a: "Each piece of data is stored in exactly one place. Everything else is calculated from it, so nothing can get out of sync." },
      { q: "When is it OK to put a prop into state?", a: "When you only want its starting value, for example an editable form. Call the prop initialValue to make that clear." },
      { q: "Isn't recalculating on every render slow?", a: "Usually not: most calculations are tiny. Only add useMemo when you measure that it's slow." },
    ],
    related: ["state", "props", "memo-hooks"],
  },
  {
    id: "reset-state-with-key",
    topic: "state",
    level: "medium",
    q: "How do you reset a component's state?",
    short:
      "React keeps a component's state as long as the same component type stays in the same place in the tree, even if its props change. To reset it, give it a key that changes, like key={userId}. A new key makes React throw the old component away and mount a fresh one with its initial state.",
    Picture: ResetKeyPicture,
    Details: ResetKeyDetails,
    code: `function Messenger() {
  const [contact, setContact] = useState(contacts[0]);
  return (
    <>
      <ContactList onSelect={setContact} />
      <Chat key={contact.id} contact={contact} />   {/* new key → fresh Chat */}
    </>
  );
}`,
    codeLabel: "Messenger.jsx",
    codeHighlight: [6],
    mistakes: [
      "“Changing a prop resets the child's state.” It doesn't. State is tied to the position in the tree, not to the props.",
      "“Use a useEffect that clears state when the prop changes.” It works, but renders once with the old state first. A key is simpler and has no flash of old data.",
    ],
    followUps: [
      { q: "What does React do when the key changes?", a: "It unmounts the old component (running effect cleanups, removing its DOM) and mounts a new one, with new state and new effects." },
      { q: "Is remounting expensive?", a: "It recreates that part of the DOM, which is usually fine. Don't change keys on every render, only when you really want a fresh start." },
      { q: "What if I want to keep a draft per contact?", a: "Then don't reset: store the drafts in the parent, in an object keyed by contact id." },
    ],
    related: ["lists-keys", "state", "rendering"],
  },
  {
    id: "hydration-mismatch",
    topic: "advanced",
    level: "hard",
    q: "What is a hydration mismatch, and how do you fix it?",
    short:
      "With server rendering, the browser gets ready-made HTML, and React then hydrates it by rendering the same components and attaching event handlers. A hydration mismatch is when React's first render in the browser doesn't match the server's HTML, for example because of the current time, Math.random or reading localStorage. React logs an error and re-renders that part on the client. The fix is to make the first render identical everywhere and do browser-only things in useEffect.",
    Picture: HydrationPicture,
    Details: HydrationDetails,
    code: `// ❌ Different on the server and in the browser
function Clock() { return <p>{new Date().toLocaleTimeString()}</p>; }

// ✅ Same first render everywhere, then update in the browser
function Clock() {
  const [time, setTime] = useState(null);
  useEffect(() => setTime(new Date().toLocaleTimeString()), []);
  return <p>{time ?? "…"}</p>;
}`,
    codeLabel: "Clock.jsx",
    codeHighlight: [6, 7],
    mistakes: [
      "“A mismatch is just a console warning.” React has to throw away the server HTML for that part and render it again, which is slower and can flicker.",
      "“Fix it with typeof window !== 'undefined' in render.” That makes server and client render different things: it causes mismatches. Use useEffect instead.",
    ],
    followUps: [
      { q: "What does suppressHydrationWarning do?", a: "It silences the mismatch warning for one element's text or attributes (one level deep). Use it only for values that must differ, like a timestamp." },
      { q: "Why does a <div> inside a <p> cause a mismatch?", a: "It's invalid HTML, so the browser rearranges it when parsing. The DOM no longer matches what React expected." },
      { q: "Can a browser extension cause it?", a: "Yes. Extensions that inject elements or attributes into the page can make the DOM differ from React's render." },
    ],
    related: ["effects", "rendering"],
  },
  {
    id: "pure-components",
    topic: "rendering",
    level: "medium",
    q: "Why does React need components to be pure?",
    short:
      "A pure component always returns the same JSX for the same props, state and context, and doesn't change anything outside itself while rendering. React needs this because it may render a component more than once, pause or throw away a render, or skip one. If rendering had side effects, those would happen at random. Side effects belong in event handlers or useEffect.",
    Picture: PurePicture,
    Details: PureDetails,
    code: `let guests = 0;
function BadGuest() {                  // ❌ impure: changes an outside variable
  guests = guests + 1;
  return <p>Guest #{guests}</p>;       // different result on every render
}

function Guest({ number }) {           // ✅ pure: depends only on its props
  return <p>Guest #{number}</p>;
}`,
    codeLabel: "Guest.jsx",
    codeHighlight: [3, 7],
    mistakes: [
      "“Pure means it has no state.” Components with state can be pure: same props, state and context in, same JSX out.",
      "“Fetching data in the component body is fine.” It's a side effect: it would run on every render. Use an effect, an event handler or a data library.",
    ],
    followUps: [
      { q: "Why does StrictMode render components twice?", a: "To catch impure components in development: if two calls give different results, you have a side effect in render." },
      { q: "Can I mutate anything during render?", a: "Only things you created during that same render, like a new array you're building. That's local mutation and is fine." },
      { q: "Is this the same as React.PureComponent?", a: "No. PureComponent is an old class that skips re-renders when props are shallowly equal. “Pure” here is about having no side effects." },
    ],
    related: ["rendering", "components", "effects"],
  },
];

export default questions;
