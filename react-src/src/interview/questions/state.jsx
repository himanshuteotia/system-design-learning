import React, { useEffect, useRef, useState } from "react";
import {
  Diagram,
  Canvas,
  Box,
  Arrow,
  Label,
  Flow,
  Analogy,
  Figure,
  useStepper,
  StepControls,
  Segmented,
  Btn,
  Callout,
  Compare,
} from "../../kit";

const INPUT_STYLE = {
  font: "inherit",
  fontSize: 16,
  padding: "7px 12px",
  borderRadius: 10,
  border: "2px solid var(--border-strong)",
  background: "var(--bg-elev)",
  color: "var(--text)",
  width: 220,
  maxWidth: "100%",
  minWidth: 0,
};

/** A plain grey connector line (parent → child) for hand-drawn trees. */
function Edge({ from, to, faded }) {
  return (
    <line
      x1={from[0]}
      y1={from[1]}
      x2={to[0]}
      y2={to[1]}
      stroke="var(--border-strong)"
      strokeWidth="2"
      opacity={faded ? 0.35 : 1}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Q: What is prop drilling?                                           */
/* ------------------------------------------------------------------ */

function PropDrillingPicture() {
  const [mode, setMode] = useState("drill");
  const drill = mode === "drill";
  return (
    <Figure
      title="Passing “user” down to the Avatar"
      controls={
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "drill", label: "😩 Prop drilling" },
            { value: "context", label: "✅ With context" },
          ]}
        />
      }
      caption={
        drill
          ? "Only Avatar needs “user”, but Layout and Sidebar must accept it and pass it on. They are just middlemen (red)."
          : "With context, App puts “user” in a shared place and Avatar reads it directly. Layout and Sidebar no longer touch it."
      }
    >
      <Canvas width={600} height={340}>
        {/* tree lines */}
        <Edge from={[370, 60]} to={[260, 100]} />
        <Edge from={[370, 60]} to={[510, 100]} />
        <Edge from={[260, 150]} to={[180, 190]} />
        <Edge from={[260, 150]} to={[370, 190]} />
        <Edge from={[180, 240]} to={[180, 280]} />

        <Box x={300} y={10} w={140} h={50} tone="purple" title="App" sub={drill ? "owns user" : "owns user + Provider"} />
        <Box
          x={190}
          y={100}
          w={140}
          h={50}
          tone={drill ? "red" : "purple"}
          title="Layout"
          sub={drill ? "only passes user" : "no user prop"}
          active={drill}
        />
        <Box x={440} y={100} w={140} h={50} tone="gray" title="Footer" sub="doesn't need it" />
        <Box
          x={110}
          y={190}
          w={140}
          h={50}
          tone={drill ? "red" : "purple"}
          title="Sidebar"
          sub={drill ? "only passes user" : "no user prop"}
          active={drill}
        />
        <Box x={300} y={190} w={140} h={50} tone="gray" title="Main" sub="doesn't need it" />
        <Box x={110} y={280} w={140} h={50} tone="green" title="Avatar" sub="uses user ✓" active />

        {drill ? (
          <>
            <Arrow from={[345, 63]} to={[242, 97]} tone="blue" animated />
            <Arrow from={[232, 152]} to={[152, 187]} tone="blue" animated />
            <Arrow from={[146, 242]} to={[146, 276]} tone="blue" animated />
            <Label x={284} y={72} size={12} weight={700} tone="blue">user</Label>
            <Label x={176} y={160} size={12} weight={700} tone="blue">user</Label>
            <Label x={138} y={264} anchor="end" size={12} weight={700} tone="blue">user</Label>
          </>
        ) : (
          <Arrow from={[300, 35]} to={[106, 305]} tone="blue" curve={200} label="useContext" animated dur={2.2} />
        )}
      </Canvas>
    </Figure>
  );
}

function PropDrillingDetails() {
  return (
    <>
      <p>
        <strong>Prop drilling</strong> means passing a prop through several layers of components that don't use it, only so a deep child
        can get it. It works, but it is annoying: every middle component must accept and forward the prop, and renaming it means editing
        many files.
      </p>
      <p>
        <strong>How to avoid it</strong>, from simplest to biggest:
      </p>
      <ul>
        <li>
          <strong>Composition:</strong> pass the finished child as <code className="inline">children</code>, so the middle components never see the
          data. Often this alone fixes it.
        </li>
        <li>
          <strong>Context:</strong> put the value in a context at the top and read it with <code className="inline">useContext</code> where it's needed.
        </li>
        <li>
          <strong>A state library</strong> (Redux, Zustand) when lots of far-apart components share data that changes often.
        </li>
      </ul>
      <Callout type="tip">
        Passing props 2–3 levels is normal and fine. Only reach for context when the drilling is deep or the same data is needed in many places.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: How does the Context API work?                                   */
/* ------------------------------------------------------------------ */

function ContextPicture() {
  const [theme, setTheme] = useState("dark");
  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    if (!pulse) return;
    const id = setTimeout(() => setPulse(false), 1400);
    return () => clearTimeout(id);
  }, [pulse]);
  const change = () => {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
    setPulse(true);
  };
  return (
    <Figure
      title="One Provider, many readers"
      controls={<Btn small variant="primary" onClick={change}>🎨 Change the theme</Btn>}
      caption="Press the button. Every component that calls useContext(ThemeContext) re-renders (orange), even if a component between them skips rendering. The context change itself does not re-render the grey ones."
    >
      <Canvas width={600} height={280}>
        <Edge from={[300, 64]} to={[115, 110]} />
        <Edge from={[300, 64]} to={[375, 110]} />
        <Edge from={[375, 166]} to={[295, 210]} />
        <Edge from={[375, 166]} to={[475, 210]} />

        <Box x={170} y={10} w={260} h={54} tone="purple" title="ThemeContext.Provider" sub={`value = "${theme}"`} active={pulse} />
        <Box
          x={40}
          y={110}
          w={150}
          h={56}
          tone={pulse ? "orange" : "purple"}
          title="Header"
          sub={pulse ? "re-renders ✨" : "useContext ✓"}
          active={pulse}
        />
        <Box x={300} y={110} w={150} h={56} tone="gray" title="Page" sub="doesn't read it" />
        <Box
          x={220}
          y={210}
          w={150}
          h={56}
          tone={pulse ? "orange" : "purple"}
          title="Button"
          sub={pulse ? "re-renders ✨" : "useContext ✓"}
          active={pulse}
        />
        <Box x={400} y={210} w={150} h={56} tone="gray" title="Text" sub="doesn't read it" />

        <Arrow from={[180, 66]} to={[140, 106]} tone="blue" animated dashed label="theme" />
        <Arrow from={[240, 66]} to={[268, 206]} tone="blue" animated dashed curve={-10} />
        <Label x={246} y={152} anchor="end" size={12} weight={700} tone="blue">theme</Label>
      </Canvas>
    </Figure>
  );
}

function ContextDetails() {
  return (
    <>
      <p>Context has three parts:</p>
      <ol>
        <li>
          <strong>Create it:</strong> <code className="inline">createContext(defaultValue)</code>.
        </li>
        <li>
          <strong>Provide it:</strong> wrap part of the tree in <code className="inline">{"<ThemeContext.Provider value={…}>"}</code>.
        </li>
        <li>
          <strong>Read it:</strong> any component inside calls <code className="inline">useContext(ThemeContext)</code>. It gets the value from the
          nearest Provider above it (or the default value if there is none).
        </li>
      </ol>
      <Analogy
        items={[
          { emoji: "📻", real: "A radio station broadcasting", react: "The Provider sharing a value" },
          { emoji: "🎧", real: "Anyone tuned in hears it", react: "Components that call useContext" },
        ]}
      />
      <p>
        <strong>Downsides</strong>
      </p>
      <ul>
        <li>
          <strong>Re-renders:</strong> when the value changes, <em>every</em> reader re-renders, even if it only uses one small part of the value.
        </li>
        <li>
          <strong>New object every render:</strong> <code className="inline">{"value={{ user, setUser }}"}</code> is a new object each time the
          component that renders the Provider renders, so all readers re-render. Wrap it in <code className="inline">useMemo</code>, or split into
          smaller contexts.
        </li>
        <li>
          <strong>Hidden dependency:</strong> a component that reads context only works inside that Provider, which makes it harder to reuse and test.
        </li>
        <li>
          <strong>Not a full state manager:</strong> it just passes a value down. It has no built-in way to update only the components that use one piece.
        </li>
      </ul>
      <Callout type="gotcha" title="Watch out">
        If the theme state lives in the same component as the Provider (like <code className="inline">App</code> in the code below), changing it
        re-renders App, and so <em>all</em> of App's normal children re-render too — readers or not. That's just the usual “parent renders, children
        render” rule, not context. To keep non-readers still, wrap them in <code className="inline">memo</code> or pass them in as{" "}
        <code className="inline">children</code>.
      </Callout>
      <Callout type="info">In React 19 you can write <code className="inline">{"<ThemeContext value={…}>"}</code> without “.Provider”.</Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Context vs Redux / Zustand                                       */
/* ------------------------------------------------------------------ */

function ContextVsReduxPicture() {
  return (
    <Diagram
      title="The cart changes. Who re-renders?"
      caption="Left: everyone who reads the context re-renders, because they all get the whole value. Right: with a store, each component picks (selects) only the piece it needs, so only Cart re-renders."
    >
      <Canvas width={620} height={300}>
        <Label x={150} y={18} size={14} weight={800} tone="purple">Context</Label>
        <Label x={470} y={18} size={14} weight={800} tone="blue">Redux / Zustand store</Label>
        <line x1={310} y1={8} x2={310} y2={290} stroke="var(--border)" strokeDasharray="5 5" />

        {/* left: context */}
        <Box x={20} y={34} w={260} h={54} tone="purple" title="Provider" sub="value = { user, cart, theme }" />
        <Arrow from={[70, 90]} to={[60, 166]} tone="orange" animated />
        <Arrow from={[150, 90]} to={[150, 166]} tone="orange" animated />
        <Arrow from={[230, 90]} to={[240, 166]} tone="orange" animated />
        <Box x={20} y={170} w={80} h={50} tone="orange" title="Header" sub="re-renders" active />
        <Box x={110} y={170} w={80} h={50} tone="orange" title="Cart" sub="re-renders" active />
        <Box x={200} y={170} w={80} h={50} tone="orange" title="Footer" sub="re-renders" active />
        <Label x={150} y={250} size={12}>All readers get the whole value,</Label>
        <Label x={150} y={268} size={12}>so all of them re-render.</Label>

        {/* right: store */}
        <Box x={340} y={34} w={260} h={54} tone="blue" title="Store" sub="{ user, cart, theme }" />
        <Arrow from={[380, 90]} to={[380, 166]} tone="gray" dashed />
        <Arrow from={[470, 90]} to={[470, 166]} tone="green" animated />
        <Label x={478} y={132} anchor="start" size={12} weight={700} tone="green">cart</Label>
        <Arrow from={[560, 90]} to={[560, 166]} tone="gray" dashed />
        <Box x={340} y={170} w={80} h={50} tone="gray" title="Header" sub="skips" dim />
        <Box x={430} y={170} w={80} h={50} tone="green" title="Cart" sub="re-renders" active />
        <Box x={520} y={170} w={80} h={50} tone="gray" title="Footer" sub="skips" dim />
        <Label x={470} y={250} size={12}>Each component selects one piece.</Label>
        <Label x={470} y={268} size={12}>Only Cart's piece changed.</Label>
      </Canvas>
    </Diagram>
  );
}

function ContextVsReduxDetails() {
  return (
    <>
      <p>
        <strong>Context is a delivery pipe, not a state manager.</strong> It moves a value down the tree. You still keep the state yourself with{" "}
        <code className="inline">useState</code> or <code className="inline">useReducer</code>.
      </p>
      <p>
        <strong>Redux and Zustand are stores.</strong> The state lives outside React. Components subscribe to just the piece they need (a
        “selector”), so they re-render only when that piece changes. Redux also adds strict rules (actions + reducers), great DevTools
        (see every change, time-travel) and middleware.
      </p>
      <Compare
        leftTone="neutral"
        rightTone="neutral"
        leftTitle="🧩 Use Context for…"
        rightTitle="🏪 Use Redux / Zustand for…"
        left={
          <ul>
            <li>Values that rarely change: theme, language, logged-in user.</li>
            <li>Small to medium apps.</li>
            <li>Avoiding prop drilling with no extra library.</li>
          </ul>
        }
        right={
          <ul>
            <li>Big shared state that changes often (cart, editor, dashboards).</li>
            <li>Many far-apart components reading different pieces.</li>
            <li>Teams that want clear rules and DevTools. Zustand = less code, Redux = more structure.</li>
          </ul>
        }
      />
      <Callout type="tip">
        Data that comes from an API (products, profiles) usually belongs in a server-state tool like TanStack Query, not in Redux or context.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: How does Redux work?                                             */
/* ------------------------------------------------------------------ */

const REDUX_STEPS = [
  { icon: "🖱️", title: "1. UI event", text: "The user clicks “Add to cart”.", tone: "purple" },
  { icon: "📨", title: "2. dispatch()", text: "Send an action: an object that says what happened.", tone: "orange" },
  { icon: "⚙️", title: "3. Reducer", text: "(state, action) → new state. A pure function.", tone: "pink" },
  { icon: "🏪", title: "4. Store", text: "Saves the new state. One source of truth.", tone: "blue" },
  { icon: "🔄", title: "5. UI updates", text: "Components using the changed data re-render.", tone: "green" },
];

function ReduxPicture() {
  const stepper = useStepper(REDUX_STEPS.length, { interval: 1500 });
  return (
    <Figure
      title="One-way data flow in Redux"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={REDUX_STEPS.length} />}
      caption="Press Play. Data always goes round in one direction: UI → action → reducer → store → UI. Nothing changes the state in any other way."
    >
      <Flow steps={REDUX_STEPS} active={stepper.step} onStep={stepper.setStep} />
    </Figure>
  );
}

function ReduxDetails() {
  return (
    <>
      <p>Redux has three simple rules:</p>
      <ul>
        <li>
          <strong>One store</strong> holds the shared app state.
        </li>
        <li>
          <strong>State is read-only.</strong> The only way to change it is to <em>dispatch an action</em> (an object describing what happened).
        </li>
        <li>
          <strong>Reducers are pure functions.</strong> Same input → same output, no side effects, and they return a <em>new</em> object instead of
          changing the old one.
        </li>
      </ul>
      <Analogy
        items={[
          { emoji: "🧾", real: "Filling in a request form", react: "Dispatching an action" },
          { emoji: "🏦", real: "The bank clerk who updates the ledger", react: "The reducer" },
          { emoji: "📒", real: "The ledger itself", react: "The store" },
        ]}
      />
      <p>
        Components read data with <code className="inline">useSelector</code> and send actions with <code className="inline">useDispatch</code>.
        Side effects like API calls go in <em>thunks</em> or middleware, not in reducers.
      </p>
      <Callout type="key">
        Today people write Redux with <strong>Redux Toolkit</strong>. <code className="inline">createSlice</code> creates the actions and reducer
        for you, and lets you write “mutating” code that is turned into safe immutable updates behind the scenes.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: What is lifting state up?                                        */
/* ------------------------------------------------------------------ */

function LiftingPicture() {
  const [after, setAfter] = useState(false);
  return (
    <Figure
      title="Two siblings need the same data"
      controls={
        <Segmented
          value={after}
          onChange={setAfter}
          options={[
            { value: false, label: "❌ Before" },
            { value: true, label: "✅ After lifting" },
          ]}
        />
      }
      caption={
        after
          ? "The state moved up to Parent. Parent sends the value down (blue) and a setter function the child calls when the user types (orange)."
          : "SearchBox keeps “query” to itself. Results can't see it: data only flows down, never sideways between siblings."
      }
    >
      <Canvas width={600} height={230}>
        <Box
          x={220}
          y={10}
          w={160}
          h={54}
          tone="purple"
          title="Parent"
          sub={after ? "owns: query" : "no state"}
          active={after}
        />
        {!after && (
          <>
            <Edge from={[300, 64]} to={[150, 150]} />
            <Edge from={[300, 64]} to={[450, 150]} />
          </>
        )}
        <Box
          x={60}
          y={150}
          w={180}
          h={56}
          tone="purple"
          title="SearchBox"
          sub={after ? "gets value + setter" : "own state: query"}
        />
        <Box
          x={360}
          y={150}
          w={180}
          h={56}
          tone={after ? "green" : "red"}
          title="Results"
          sub={after ? "gets query ✓" : "can't see query ✗"}
          active
        />
        {after ? (
          <>
            <Arrow from={[225, 62]} to={[100, 146]} tone="blue" animated />
            <Label x={150} y={98} anchor="end" size={12} weight={700} tone="blue">query</Label>
            <Arrow from={[185, 146]} to={[268, 68]} tone="orange" animated />
            <Label x={240} y={118} anchor="start" size={12} weight={700} tone="orange">setQuery</Label>
            <Arrow from={[372, 62]} to={[450, 146]} tone="blue" label="query" animated />
          </>
        ) : (
          <Arrow from={[244, 178]} to={[354, 178]} tone="red" dashed label="✗ no way" />
        )}
      </Canvas>
    </Figure>
  );
}

function LiftingDetails() {
  return (
    <>
      <p>
        <strong>Lifting state up</strong> means moving state from a child into the <strong>closest common parent</strong> of all the components that
        need it. The parent then passes the value down as a prop, plus a function so children can ask for changes.
      </p>
      <p>
        <strong>Where should state live?</strong> A simple rule:
      </p>
      <ol>
        <li>Find every component that reads or changes this data.</li>
        <li>Find their closest shared parent.</li>
        <li>Put the state there (or as low as possible). Not higher than needed, or more components re-render for no reason.</li>
      </ol>
      <Callout type="tip">
        Keep state as <strong>local</strong> as you can, and lift it only when a second component needs it. If lifting makes the drilling deep,
        that's the moment to consider context.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Local vs global vs server state                                  */
/* ------------------------------------------------------------------ */

const STATE_KINDS = [
  { x: 10, tone: "blue", title: "Local state", sub: "useState / useReducer", items: ["input text", "is menu open?", "selected tab"], foot: "one component uses it" },
  { x: 215, tone: "purple", title: "Global state", sub: "Context / Redux / Zustand", items: ["logged-in user", "theme", "shopping cart"], foot: "many components share it" },
  { x: 420, tone: "green", title: "Server state", sub: "TanStack Query / SWR", items: ["product list", "user profile", "comments"], foot: "a copy of server data" },
];

function StateKindsPicture() {
  return (
    <Diagram
      title="Three kinds of state, three homes"
      caption="Ask: who owns this data? One component → local. The whole app → global. The server (database) → server state, kept as a cached copy."
    >
      <Canvas width={620} height={300}>
        {STATE_KINDS.map((k) => (
          <g key={k.title}>
            <rect x={k.x} y={10} width={190} height={280} rx={14} fill={`var(--c-${k.tone}-soft)`} stroke={`var(--c-${k.tone})`} strokeDasharray="6 5" />
            <Label x={k.x + 95} y={36} size={15} weight={800} tone={k.tone}>{k.title}</Label>
            <Label x={k.x + 95} y={56} size={12}>{k.sub}</Label>
            {k.items.map((it, i) => (
              <Box key={it} x={k.x + 20} y={74 + i * 52} w={150} h={40} tone={k.tone} title={it} />
            ))}
            <Label x={k.x + 95} y={250} size={12} weight={700} tone={k.tone}>{k.foot}</Label>
          </g>
        ))}
      </Canvas>
    </Diagram>
  );
}

function StateKindsDetails() {
  return (
    <>
      <p>
        <strong>Local state</strong> belongs to one component, like what's typed in an input. Use <code className="inline">useState</code>.
      </p>
      <p>
        <strong>Global (client) state</strong> is owned by the browser app and needed in many places: the theme, the logged-in user, a cart that
        isn't saved yet. Use context, or a store like Redux or Zustand.
      </p>
      <p>
        <strong>Server state</strong> is data the server owns. What you have in the browser is just a <em>copy</em> that can go out of date. It
        needs things that normal state doesn't: loading and error states, caching, refetching, and avoiding duplicate requests.
      </p>
      <Diagram title="What TanStack Query (React Query) does for you" caption="Two components ask for the same data. Only one request goes out, the answer is cached, and it is refreshed when it gets old.">
        <Canvas width={600} height={170}>
          <Box x={10} y={14} w={140} h={50} tone="purple" title="ProductList" sub="useQuery(['products'])" />
          <Box x={10} y={100} w={140} h={50} tone="purple" title="ProductCount" sub="useQuery(['products'])" />
          <Arrow from={[152, 40]} to={[226, 74]} tone="blue" />
          <Arrow from={[152, 124]} to={[226, 92]} tone="blue" />
          <Box x={230} y={50} w={160} h={64} tone="green" title="🗂️ Query cache" sub="one shared copy" active />
          <Arrow from={[392, 82]} to={[466, 82]} tone="orange" label="1 request" animated />
          <Box x={470} y={50} w={120} h={64} tone="gray" title="🌐 API" sub="owns the data" />
          <Label x={310} y={140} size={12}>refetch when stale · on window focus</Label>
          <Label x={310} y={158} size={12}>retries · loading/error flags</Label>
        </Canvas>
      </Diagram>
      <Callout type="key">
        A common mistake is copying API data into Redux by hand. A server-state library handles caching and refetching for you, and what is
        left in your global store is usually small.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: How do you handle forms?                                         */
/* ------------------------------------------------------------------ */

function FormsPicture() {
  const [mode, setMode] = useState("controlled");
  const [name, setName] = useState("Ada");
  const [submitted, setSubmitted] = useState(null);
  const inputRef = useRef(null);
  const controlled = mode === "controlled";
  const short = (s) => (s.length > 10 ? `${s.slice(0, 10)}…` : s);
  const switchMode = (m) => {
    setMode(m);
    setSubmitted(null);
  };
  return (
    <Figure
      title="Who keeps the input's value?"
      controls={
        <Segmented
          value={mode}
          onChange={switchMode}
          options={[
            { value: "controlled", label: "Controlled" },
            { value: "uncontrolled", label: "Uncontrolled" },
          ]}
        />
      }
      caption={
        controlled
          ? "Type in the box. Every key goes: input → onChange → state → back into the input. React state is the single source of truth."
          : "Type, then press Submit. The browser keeps the value; React only reads it through a ref when it needs it."
      }
    >
      <Canvas width={600} height={200}>
        {controlled ? (
          <>
            <Box x={20} y={70} w={160} h={60} tone="gray" title="<input>" mono sub={`shows "${short(name)}"`} />
            <Box x={215} y={8} w={170} h={50} tone="orange" title="onChange" sub="setName(e.target.value)" />
            <Box x={420} y={70} w={160} h={60} tone="blue" title="state" sub={`name = "${short(name)}"`} active />
            <Arrow from={[150, 68]} to={[212, 40]} tone="orange" animated />
            <Label x={146} y={48} anchor="end" size={12} weight={700} tone="orange">you type</Label>
            <Arrow from={[388, 40]} to={[470, 66]} tone="orange" animated />
            <Arrow from={[440, 134]} to={[150, 134]} tone="blue" curve={-40} label="value={name}" animated />
          </>
        ) : (
          <>
            <Box x={20} y={70} w={180} h={60} tone="green" title="<input>" mono sub="the DOM keeps the value" />
            <Box x={230} y={8} w={150} h={50} tone="gray" title="ref" sub="points at the input" />
            <Box x={410} y={70} w={170} h={60} tone="orange" title="onSubmit" sub="read ref.current.value" />
            <Arrow from={[228, 40]} to={[150, 66]} tone="gray" dashed />
            <Arrow from={[460, 66]} to={[384, 40]} tone="orange" />
            <Label x={184} y={36} anchor="end" size={12} weight={700} tone="gray">points to</Label>
            <Label x={424} y={34} anchor="start" size={12} weight={700} tone="orange">reads once</Label>
            <Label x={300} y={170} size={13} weight={700} tone={submitted !== null ? "green" : "gray"}>
              {submitted !== null ? `On submit React read: "${short(submitted)}"` : "React doesn't know the value until submit"}
            </Label>
          </>
        )}
      </Canvas>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <span className="muted">Try it:</span>
        {controlled ? (
          <input style={INPUT_STYLE} value={name} onChange={(e) => setName(e.target.value)} aria-label="Name (controlled)" />
        ) : (
          <>
            <input style={INPUT_STYLE} key="u" defaultValue="Ada" ref={inputRef} aria-label="Name (uncontrolled)" />
            <Btn small variant="primary" onClick={() => setSubmitted(inputRef.current?.value ?? "")}>Submit</Btn>
          </>
        )}
      </div>
    </Figure>
  );
}

function FormsDetails() {
  return (
    <>
      <p>
        <strong>Controlled inputs</strong> (the usual way): the value lives in state, <code className="inline">value={"{name}"}</code> shows it, and{" "}
        <code className="inline">onChange</code> updates it. Because React always knows the value, it's easy to validate as you type, format input, or
        disable the Submit button.
      </p>
      <p>
        <strong>Uncontrolled inputs:</strong> the DOM keeps the value. You give a <code className="inline">defaultValue</code> and read it with a ref
        (or <code className="inline">FormData</code>) on submit. Less code, fewer re-renders.
      </p>
      <p>
        <strong>Validation:</strong> check the values (on change, on blur, or on submit), keep an <code className="inline">errors</code> object in
        state, show the message next to the field, and call <code className="inline">e.preventDefault()</code> in <code className="inline">onSubmit</code>{" "}
        so the page doesn't reload.
      </p>
      <p>
        <strong>Form libraries:</strong> for big forms use <strong>React Hook Form</strong> (fast, uses uncontrolled inputs) or Formik, often with a
        schema library like <strong>Zod</strong> or Yup for the rules.
      </p>
      <Callout type="info">
        React 19 also lets you pass a function to <code className="inline">{"<form action={…}>"}</code>, and track it with{" "}
        <code className="inline">useActionState</code>.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */

const questions = [
  {
    id: "prop-drilling",
    topic: "state",
    level: "easy",
    q: "What is prop drilling, and how do you avoid it?",
    short:
      "Prop drilling is passing a prop through many layers of components that don't need it, just to reach a deep child. It makes code noisy and hard to change. You can avoid it with composition (passing children), the Context API, or a state library like Redux or Zustand.",
    Picture: PropDrillingPicture,
    Details: PropDrillingDetails,
    code: `// Composition: Layout never sees "user"
function App() {
  const user = useUser();
  return (
    <Layout sidebar={<Avatar user={user} />}>
      <Main />
    </Layout>
  );
}`,
    codeLabel: "App.jsx",
    codeHighlight: [5],
    mistakes: [
      "“Always use context instead of props.” Props are the normal, clearest way to pass data. Use context only when drilling gets deep or wide.",
      "“Redux is the only fix.” Composition and context fix most cases without any library.",
    ],
    followUps: [
      { q: "What is component composition?", a: "Building components by passing other components in, usually as children or as props like sidebar={<Avatar />}. The middle component just places them without knowing what's inside." },
      { q: "Is prop drilling always bad?", a: "No. A few levels is fine and very easy to follow. It becomes a problem when many layers only forward the prop." },
    ],
    related: ["props", "context", "lifting-state"],
  },
  {
    id: "context-api",
    topic: "state",
    level: "medium",
    q: "How does the Context API work, and what are its downsides?",
    short:
      "You create a context, wrap part of the tree in its Provider with a value, and any component inside can read that value with useContext, no matter how deep. The main downside is that every component that reads it re-renders when the value changes, so it's best for data that changes rarely, like theme or the current user.",
    Picture: ContextPicture,
    Details: ContextDetails,
    code: `const ThemeContext = createContext("light");

function App() {
  const [theme, setTheme] = useState("dark");
  return <ThemeContext.Provider value={theme}><Page /></ThemeContext.Provider>;
}

function Button() {
  const theme = useContext(ThemeContext); // nearest Provider's value
  return <button className={theme}>Save</button>;
}`,
    codeLabel: "ThemeContext.jsx",
    codeHighlight: [5, 9],
    mistakes: [
      "“Context replaces Redux.” Context only passes a value down. It has no selectors, so it can't update just the components that use one piece.",
      "“Context makes things faster.” It avoids prop drilling, not re-renders. It can actually cause more re-renders if used for fast-changing data.",
    ],
    followUps: [
      { q: "How do you stop needless re-renders from context?", a: "Wrap the value object in useMemo, split one big context into smaller ones (e.g. state and setters separately), and keep fast-changing data out of context." },
      { q: "What happens if there is no Provider above?", a: "useContext returns the default value you gave to createContext." },
      { q: "Can you have nested Providers?", a: "Yes. A component reads the value from the nearest Provider above it, so an inner Provider overrides an outer one for its part of the tree." },
      { q: "Does React.memo stop a context reader from re-rendering?", a: "No. memo only checks props. If the component calls useContext and the value changes, it re-renders anyway." },
    ],
    related: ["context", "rendering"],
  },
  {
    id: "context-vs-redux",
    topic: "state",
    level: "medium",
    q: "Context vs Redux (or Zustand) — when would you use each?",
    short:
      "Context is a way to pass a value down without prop drilling; it's great for things that rarely change, like theme or the logged-in user. Redux and Zustand are real state stores: components subscribe to just the piece they need, so only they re-render. I'd use a store for large, frequently-changing shared state, and context for simple app-wide values.",
    Picture: ContextVsReduxPicture,
    Details: ContextVsReduxDetails,
    code: `// Context: the reader gets the whole value
const { cart } = useContext(AppContext);

// Redux: subscribe to one piece only
const cart = useSelector((state) => state.cart);

// Zustand: same idea, no Provider needed
const cart = useStore((state) => state.cart);`,
    codeLabel: "reading-cart.js",
    codeHighlight: [5, 8],
    mistakes: [
      "“Redux is outdated, use context.” They solve different problems. Context has no selectors, middleware or DevTools.",
      "“Put everything in a global store.” Most state should stay local; API data fits better in TanStack Query.",
    ],
    followUps: [
      { q: "Why pick Zustand over Redux?", a: "Zustand is tiny, needs no Provider and very little code. Redux Toolkit gives more structure, middleware and great DevTools, which helps big teams." },
      { q: "Can you use context with useReducer as a mini Redux?", a: "Yes, for small apps. But every reader still re-renders on any change, because there are no selectors." },
    ],
    related: ["context", "performance"],
  },
  {
    id: "how-redux-works",
    topic: "state",
    level: "medium",
    q: "How does Redux work?",
    short:
      "Redux keeps shared state in one store. To change it, the UI dispatches an action: a plain object that says what happened. A pure function called a reducer takes the old state and the action and returns the new state, and the components that use the changed data re-render. Data always flows in one direction.",
    Picture: ReduxPicture,
    Details: ReduxDetails,
    code: `function cartReducer(state = { items: [] }, action) {
  switch (action.type) {
    case "cart/added":
      return { items: [...state.items, action.payload] }; // new object
    default:
      return state;
  }
}
// In a component:
dispatch({ type: "cart/added", payload: book });`,
    codeLabel: "cartReducer.js",
    codeHighlight: [4, 9],
    mistakes: [
      "“The reducer can call an API.” Reducers must be pure. API calls go in thunks, middleware, or a server-state library.",
      "“You change the state directly: state.items.push(x).” Classic reducers must return a new object. (Redux Toolkit allows that syntax only because Immer copies it safely for you.)",
    ],
    followUps: [
      { q: "What is an action creator?", a: "A function that builds an action object, e.g. added(book) → { type: 'cart/added', payload: book }. Redux Toolkit makes them for you." },
      { q: "What is middleware?", a: "Code that sits between dispatch and the reducer. It can log actions, or handle async work (redux-thunk)." },
      { q: "What does Redux Toolkit add?", a: "configureStore, createSlice (actions + reducer in one), Immer for easy immutable updates, and RTK Query for fetching data." },
    ],
    related: ["state", "context"],
  },
  {
    id: "lifting-state-up",
    topic: "state",
    level: "easy",
    q: "What is “lifting state up”? Where should state live?",
    short:
      "When two components need the same data, you move the state up to their closest common parent. The parent passes the value down as props, and passes a function down so the children can change it. State should live in the lowest component that is a parent of everyone who needs it.",
    Picture: LiftingPicture,
    Details: LiftingDetails,
    code: `function Parent() {
  const [query, setQuery] = useState(""); // lifted here
  return (
    <>
      <SearchBox value={query} onChange={setQuery} />
      <Results query={query} />
    </>
  );
}`,
    codeLabel: "Parent.jsx",
    codeHighlight: [2],
    mistakes: [
      "“Put all state at the top of the app.” That makes the whole app re-render on every change. Keep it as low as possible.",
      "“A child can send data to its sibling directly.” It can't. Data flows down; children talk to the parent through callback props.",
    ],
    followUps: [
      { q: "How does a child change the parent's state?", a: "The parent passes a function (like setQuery or onChange) as a prop. The child calls it." },
      { q: "When is lifting not enough?", a: "When the common parent is very far up and you'd drill through many layers. Then context or a store helps." },
    ],
    related: ["lifting-state", "state", "props"],
  },
  {
    id: "local-global-server-state",
    topic: "state",
    level: "medium",
    q: "Local state vs global state vs server state — what's the difference?",
    short:
      "Local state belongs to one component, like an input's text, and lives in useState. Global state is client data many components share, like the theme or the logged-in user, kept in context or a store. Server state is data the server owns, like products; the browser only has a cached copy, so a tool like TanStack Query handles fetching, caching and refetching.",
    Picture: StateKindsPicture,
    Details: StateKindsDetails,
    code: `const [open, setOpen] = useState(false);                // local
const user = useSelector((s) => s.auth.user);            // global
const { data, isLoading, error } = useQuery({            // server
  queryKey: ["products"],
  queryFn: () => fetch("/api/products").then((r) => r.json()),
});`,
    codeLabel: "three-kinds.jsx",
    codeHighlight: [3],
    mistakes: [
      "“Server data is just global state.” It can go stale, so it needs caching, refetching and loading/error handling — things a normal store doesn't give you.",
      "“Everything should be global to be safe.” Global state is harder to follow and causes more re-renders. Start local.",
    ],
    followUps: [
      { q: "What does “stale” mean in React Query?", a: "The cached data might be out of date. React Query still shows it instantly, then refetches in the background (for example when the window gets focus)." },
      { q: "Is URL state a kind of state too?", a: "Yes. Things like the current page or filters often belong in the URL, so they survive a refresh and can be shared as a link." },
    ],
    related: ["state", "context", "effects"],
  },
  {
    id: "forms-in-react",
    topic: "state",
    level: "medium",
    q: "How do you handle forms in React?",
    short:
      "Usually with controlled inputs: the value lives in state, and onChange updates it, so React always knows what's typed. On submit I call preventDefault, validate, and show errors from state. For big forms I'd use a library like React Hook Form with a schema validator such as Zod.",
    Picture: FormsPicture,
    Details: FormsDetails,
    code: `function Signup() {
  const [email, setEmail] = useState("");       // controlled value
  const [error, setError] = useState("");
  const onSubmit = (e) => {
    e.preventDefault();                         // no page reload
    setError(email.includes("@") ? "" : "Enter a valid email");
  };
  return <form onSubmit={onSubmit}><input value={email} onChange={(e) => setEmail(e.target.value)} />
    {error && <p className="error">{error}</p>}</form>;
}`,
    codeLabel: "Signup.jsx",
    codeHighlight: [2, 5, 6],
    mistakes: [
      "“Use value without onChange.” The input becomes read-only. A controlled input needs both.",
      "“Switch between value={undefined} and a string.” That flips the input from uncontrolled to controlled and React warns. Start with \"\" instead.",
    ],
    followUps: [
      { q: "Controlled or uncontrolled — which is better?", a: "Controlled is simpler to reason about and validate. Uncontrolled (refs, FormData, React Hook Form) means fewer re-renders, which helps in very large forms." },
      { q: "How do you handle many fields?", a: "Keep one object in state and update by name: setForm({ ...form, [e.target.name]: e.target.value })." },
      { q: "Why is file input always uncontrolled?", a: "Its value can only be set by the user for security, so you read the file through a ref or the change event." },
    ],
    related: ["state", "refs"],
  },
];

export default questions;
