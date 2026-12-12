import React, { useState } from "react";
import {
  Diagram,
  Canvas,
  Box,
  Arrow,
  Label,
  Analogy,
  Figure,
  useStepper,
  StepControls,
  Segmented,
  Switch,
  Btn,
  Callout,
  Compare,
} from "../../kit";

/** A plain grey connector line (parent → child) for hand-drawn trees. */
function Edge({ from, to }) {
  return <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke="var(--border-strong)" strokeWidth="2" />;
}

/* ------------------------------------------------------------------ */
/* Q: Error boundaries                                                 */
/* ------------------------------------------------------------------ */

function ErrorBoundaryPicture() {
  const [broken, setBroken] = useState(false);
  const [guarded, setGuarded] = useState(true);
  const blank = broken && !guarded;
  const ok = (title, sub) => ({ tone: "green", title, sub: blank ? "removed" : broken ? "still works ✓" : sub, dim: blank });
  return (
    <Figure
      title="One component crashes. What happens to the rest?"
      onReset={() => {
        setBroken(false);
        setGuarded(true);
      }}
      controls={
        <>
          <Btn small variant={broken ? "default" : "primary"} onClick={() => setBroken((b) => !b)}>
            {broken ? "🔧 Fix the Chart" : "💥 Break the Chart"}
          </Btn>
          <Switch checked={guarded} onChange={setGuarded} label="Wrap Chart in an error boundary" />
        </>
      }
      caption={
        blank
          ? "No boundary: an error while rendering unmounts the whole app. The user sees a blank page."
          : broken
            ? "The boundary caught the error and shows a fallback in place of Chart. Header, Menu and Table keep working."
            : "Press “Break the Chart”, then try it again with the switch off."
      }
    >
      <Canvas width={600} height={270}>
        <rect x={10} y={10} width={580} height={250} rx={14} fill="var(--bg)" stroke="var(--border-strong)" strokeWidth="2" />
        <Box x={30} y={26} w={540} h={46} {...ok("Header", "works")} />
        <Box x={30} y={90} w={150} h={150} {...ok("Menu", "works")} />
        {guarded && (
          <>
            <rect x={196} y={84} width={208} height={162} rx={14} fill="none" stroke="var(--c-blue)" strokeWidth="2" strokeDasharray="7 5" opacity={blank ? 0.3 : 1} />
            <Label x={300} y={102} size={12} weight={800} tone="blue">🛡️ ErrorBoundary</Label>
          </>
        )}
        {broken ? (
          guarded ? (
            <Box x={212} y={112} w={176} h={118} tone="orange" title="😵 Chart failed" sub="fallback UI" active />
          ) : (
            <Box x={212} y={112} w={176} h={118} tone="red" title="💥 Chart" sub="threw an error" dim />
          )
        ) : (
          <Box x={212} y={112} w={176} h={118} tone="purple" title="📈 Chart" sub="works" />
        )}
        <Box x={420} y={90} w={150} h={150} {...ok("Table", "works")} />
        {blank && (
          <>
            <rect x={110} y={100} width={380} height={70} rx={12} fill="var(--c-red-soft)" stroke="var(--c-red)" strokeWidth="2" />
            <Label x={300} y={132} size={17} weight={800} tone="red">⬜ Blank white page</Label>
            <Label x={300} y={154} size={12}>the whole app was removed</Label>
          </>
        )}
      </Canvas>
    </Figure>
  );
}

function ErrorBoundaryDetails() {
  return (
    <>
      <p>
        An <strong>error boundary</strong> is a component that catches errors thrown <em>while rendering</em> the components inside it, and shows a
        fallback UI instead. Without one, React removes the whole app from the page, because a half-broken screen could be dangerous (wrong prices,
        wrong data).
      </p>
      <Compare
        leftTitle="❌ It does NOT catch"
        rightTitle="✅ It catches errors in"
        left={
          <ul>
            <li>Event handlers (onClick…) — use try/catch</li>
            <li>Async code: setTimeout, promises, fetch</li>
            <li>Server-side rendering</li>
            <li>Errors inside the boundary itself</li>
          </ul>
        }
        right={
          <ul>
            <li>Rendering (the component function)</li>
            <li>Effects (useEffect, useLayoutEffect) and class lifecycle methods</li>
            <li>Constructors of the class components below it</li>
          </ul>
        }
      />
      <p>
        It must be a <strong>class component</strong> with <code className="inline">static getDerivedStateFromError</code> (to show the fallback)
        and/or <code className="inline">componentDidCatch</code> (to log the error). There is no hook for this yet, so most apps use the small{" "}
        <code className="inline">react-error-boundary</code> package.
      </p>
      <Callout type="tip">
        To show an error from an event handler or async code in a boundary, catch it and save it in state, then throw it during render (or use{" "}
        <code className="inline">showBoundary</code> from react-error-boundary).
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Portals                                                          */
/* ------------------------------------------------------------------ */

function PortalPicture() {
  return (
    <Diagram
      title="Owned by Card in React, placed in <body> on the page"
      caption="The Modal is still a child of Card in the React tree (it gets Card's props, context, and its events bubble up to Card). But in the real page it is placed directly inside <body>, so no parent's overflow: hidden or z-index can clip it."
    >
      <Canvas width={620} height={290}>
        <Label x={140} y={18} size={13} weight={800} tone="purple">React tree (who owns it)</Label>
        <Label x={475} y={18} size={13} weight={800} tone="green">Real page / DOM (where it shows)</Label>
        <line x1={300} y1={8} x2={300} y2={282} stroke="var(--border)" strokeDasharray="5 5" />

        <Edge from={[140, 82]} to={[140, 118]} />
        <Edge from={[140, 170]} to={[140, 206]} />
        <Box x={60} y={30} w={160} h={52} tone="purple" title="App" />
        <Box x={60} y={118} w={160} h={52} tone="purple" title="Card" sub="overflow: hidden" />
        <Box x={60} y={206} w={160} h={58} tone="orange" title="Modal" sub="createPortal(…, body)" active />

        <Edge from={[475, 82]} to={[405, 118]} />
        <Edge from={[475, 82]} to={[548, 118]} />
        <Edge from={[405, 170]} to={[405, 206]} />
        <Box x={395} y={30} w={160} h={52} tone="green" title="<body>" mono />
        <Box x={340} y={118} w={130} h={52} tone="green" title="div#root" mono />
        <Box x={340} y={206} w={130} h={52} tone="green" title="div.card" mono />
        <Box x={488} y={118} w={124} h={52} tone="orange" title="div.modal" mono sub="on top ✓" active />

        <Arrow from={[222, 230]} to={[530, 174]} tone="orange" curve={-30} animated />
        <Label x={228} y={262} anchor="start" size={12} weight={700} tone="orange">rendered here</Label>
      </Canvas>
    </Diagram>
  );
}

function PortalDetails() {
  return (
    <>
      <p>
        <code className="inline">createPortal(children, domNode)</code> renders some JSX into a <strong>different place in the DOM</strong> — usually{" "}
        <code className="inline">document.body</code> — while keeping it in the same spot in the <strong>React tree</strong>.
      </p>
      <p>
        <strong>When to use it:</strong> modals, dialogs, tooltips, dropdown menus, toasts. Anything that must appear on top of everything, and would
        otherwise be cut off by a parent with <code className="inline">overflow: hidden</code> or trapped under another element's{" "}
        <code className="inline">z-index</code>.
      </p>
      <Callout type="gotcha" title="Surprise">
        A click inside the portal bubbles up to its <strong>React</strong> parents (Card's onClick fires), even though in the DOM the modal is not
        inside Card. Context works too.
      </Callout>
      <p>
        For accessibility, a modal should also move focus into itself, close on Escape, and return focus when closed. The native{" "}
        <code className="inline">{"<dialog>"}</code> element can help.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Refs and forwardRef                                              */
/* ------------------------------------------------------------------ */

function RefsPicture() {
  return (
    <Diagram
      title="Handing a ref down to a real <input>"
      caption="The parent makes a ref and passes it down (blue). MyInput forwards it to the real <input>. Now ref.current is that DOM node, so the parent can call .focus() on it (orange)."
    >
      <Canvas width={620} height={200}>
        <Box x={10} y={30} w={170} h={70} tone="purple" title="Form (parent)" sub="const ref = useRef(null)" />
        <Box x={225} y={30} w={170} h={70} tone="purple" title="MyInput" sub="forwards the ref" />
        <Box x={440} y={30} w={170} h={70} tone="green" title="<input>" mono sub="real DOM node" active />
        <Arrow from={[182, 65]} to={[221, 65]} tone="blue" />
        <Arrow from={[397, 65]} to={[436, 65]} tone="blue" />
        <Label x={202} y={56} size={12} weight={700} tone="blue">ref</Label>
        <Label x={417} y={56} size={12} weight={700} tone="blue">ref</Label>
        <Arrow from={[500, 104]} to={[110, 104]} tone="orange" curve={-55} label="ref.current.focus()" animated />
      </Canvas>
    </Diagram>
  );
}

function RefsDetails() {
  return (
    <>
      <p>
        A <strong>ref</strong> is a box (<code className="inline">{"{ current: … }"}</code>) that keeps the same object between renders. Changing{" "}
        <code className="inline">ref.current</code> does <strong>not</strong> cause a re-render. You use refs for two things:
      </p>
      <ul>
        <li>
          <strong>Reaching a DOM node:</strong> <code className="inline">{"<input ref={ref} />"}</code> → focus it, scroll to it, measure it.
        </li>
        <li>
          <strong>Remembering a value</strong> that isn't shown on screen: a timer id, the previous value, a flag.
        </li>
      </ul>
      <p>
        <strong>forwardRef:</strong> in React 18, a <code className="inline">ref</code> prop on your own component is <em>not</em> passed through like
        other props. Wrapping the child in <code className="inline">forwardRef</code> lets it receive the ref and attach it to a DOM element inside.
      </p>
      <Callout type="info">
        React 19: function components get <code className="inline">ref</code> as a normal prop, so <code className="inline">forwardRef</code> is no
        longer needed.
      </Callout>
      <p>
        <strong>useImperativeHandle</strong> lets a child expose only chosen methods (like <code className="inline">focus</code>) instead of the whole
        DOM node.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: HOC vs render props vs hooks                                     */
/* ------------------------------------------------------------------ */

const PATTERNS = {
  hoc: {
    layers: ["withUser(…)", "withTheme(…)", "withMouse(…)"],
    tone: "orange",
    note: "Wrapper hell: which wrapper gave Cat the “x” prop? Names can clash.",
  },
  render: {
    layers: ["<User>{(user) =>", "<Theme>{(theme) =>", "<Mouse>{(pos) =>"],
    tone: "pink",
    note: "Callback pyramid: deep nesting inside the JSX.",
  },
};

function PatternsPicture() {
  const [mode, setMode] = useState("hoc");
  const p = PATTERNS[mode];
  return (
    <Figure
      title="Sharing user + theme + mouse logic with Cat"
      controls={
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "hoc", label: "HOC" },
            { value: "render", label: "Render props" },
            { value: "hook", label: "Hooks" },
          ]}
        />
      }
      caption={
        mode === "hook"
          ? "Hooks: no wrappers at all. Cat calls three functions and gets the values. The tree stays flat and it's clear where each value comes from."
          : p.note
      }
    >
      <Canvas width={600} height={270}>
        {mode === "hook" ? (
          <>
            <rect x={110} y={20} width={380} height={230} rx={14} fill="var(--c-purple-soft)" stroke="var(--c-purple)" strokeWidth="2.5" />
            <Label x={130} y={48} anchor="start" size={15} weight={800} tone="purple">🐱 Cat</Label>
            <Box x={140} y={70} w={320} h={44} tone="green" title="const user = useUser()" mono />
            <Box x={140} y={126} w={320} h={44} tone="green" title="const theme = useTheme()" mono />
            <Box x={140} y={182} w={320} h={44} tone="green" title="const pos = useMouse()" mono />
          </>
        ) : (
          <>
            {p.layers.map((name, i) => (
              <g key={name}>
                <rect
                  x={10 + i * 34}
                  y={10 + i * 46}
                  width={580 - i * 68}
                  height={250 - i * 64}
                  rx={14}
                  fill={`var(--c-${p.tone}-soft)`}
                  stroke={`var(--c-${p.tone})`}
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />
                <Label x={26 + i * 34} y={34 + i * 46} anchor="start" size={13} weight={700} tone={p.tone}>
                  {name}
                </Label>
              </g>
            ))}
            <Box x={150} y={160} w={300} h={58} tone="purple" title="🐱 Cat" sub="gets user, theme, pos from outside" active />
          </>
        )}
      </Canvas>
    </Figure>
  );
}

function PatternsDetails() {
  return (
    <>
      <p>All three are ways to <strong>reuse logic</strong> (not UI) between components.</p>
      <ul>
        <li>
          <strong>Higher-order component (HOC):</strong> a function that takes a component and returns a new, wrapped one:{" "}
          <code className="inline">withMouse(Cat)</code>. Example: Redux's old <code className="inline">connect()</code>.
        </li>
        <li>
          <strong>Render props:</strong> a component that gets a function as a prop (or as children) and calls it with data:{" "}
          <code className="inline">{"<Mouse render={(pos) => …} />"}</code>.
        </li>
        <li>
          <strong>Custom hooks:</strong> a function starting with <code className="inline">use</code> that calls other hooks:{" "}
          <code className="inline">const pos = useMouse()</code>.
        </li>
      </ul>
      <p>
        <strong>Why hooks won:</strong> no extra layers in the tree, no prop-name clashes, it's obvious where each value comes from, and they're
        easy to combine and test.
      </p>
      <Callout type="tip">
        HOCs and render props aren't dead. You still see them in older code and some libraries, and a render prop is handy when the parent must
        decide <em>what to draw</em> (for example a virtualised list's row renderer).
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: SSR vs CSR vs SSG, hydration                                     */
/* ------------------------------------------------------------------ */

const T = (t) => 110 + t * 120; // seconds → x

const STRATEGIES = {
  csr: {
    label: "CSR",
    bars: [
      { row: 0, t0: 0, t1: 0.3, tone: "gray" },
      { row: 1, t0: 0.3, t1: 1.6, tone: "orange", text: "download JS" },
      { row: 1, t0: 1.6, t1: 2.8, tone: "purple", text: "run React + fetch" },
      { row: 2, t0: 0, t1: 2.8, tone: "gray", text: "⬜ blank / spinner" },
      { row: 2, t0: 2.8, t1: 4, tone: "green", text: "👆 usable" },
    ],
    side: { row: 0, t: 0.3, text: "sends an almost empty HTML file" },
    caption: "Client-side rendering: the server sends an empty page and a big JS file. The user stares at a blank screen until React runs in the browser.",
  },
  ssr: {
    label: "SSR",
    bars: [
      { row: 0, t0: 0, t1: 0.8, tone: "orange", text: "build HTML" },
      { row: 1, t0: 0.8, t1: 2.0, tone: "orange", text: "download JS" },
      { row: 1, t0: 2.0, t1: 2.5, tone: "pink", text: "hydrate" },
      { row: 2, t0: 0, t1: 0.8, tone: "gray" },
      { row: 2, t0: 0.8, t1: 2.5, tone: "blue", text: "👀 visible, not clickable" },
      { row: 2, t0: 2.5, t1: 4, tone: "green", text: "👆 usable" },
    ],
    side: { row: 0, t: 0.8, text: "for every request" },
    caption: "Server-side rendering: the server builds the full HTML for each request. The user sees content early. It becomes clickable after hydration.",
  },
  ssg: {
    label: "SSG",
    bars: [
      { row: 0, t0: 0, t1: 0.2, tone: "green" },
      { row: 1, t0: 0.2, t1: 1.4, tone: "orange", text: "download JS" },
      { row: 1, t0: 1.4, t1: 1.9, tone: "pink", text: "hydrate" },
      { row: 2, t0: 0, t1: 0.2, tone: "gray" },
      { row: 2, t0: 0.2, t1: 1.9, tone: "blue", text: "👀 visible" },
      { row: 2, t0: 1.9, t1: 4, tone: "green", text: "👆 usable" },
    ],
    side: { row: 0, t: 0.2, text: "ready-made HTML from a CDN (built earlier)" },
    caption: "Static site generation: the HTML was built once, at build time. It's served instantly from a CDN, then hydrated. Best for pages that rarely change.",
  },
};

const ROW_NAMES = ["Server", "Browser", "User sees"];

function RenderStrategiesPicture() {
  const [mode, setMode] = useState("csr");
  const s = STRATEGIES[mode];
  return (
    <Figure
      title="What the user sees over time"
      controls={
        <Segmented
          value={mode}
          onChange={setMode}
          options={Object.entries(STRATEGIES).map(([value, v]) => ({ value, label: v.label }))}
        />
      }
      caption={s.caption}
    >
      <Canvas width={620} height={200}>
        {ROW_NAMES.map((n, i) => (
          <Label key={n} x={10} y={42 + i * 48} anchor="start" size={13} weight={700}>
            {n}
          </Label>
        ))}
        {s.bars.map((b, i) => (
          <g key={i}>
            <rect
              x={T(b.t0)}
              y={20 + b.row * 48}
              width={T(b.t1) - T(b.t0)}
              height={34}
              rx={7}
              fill={`var(--c-${b.tone}-soft)`}
              stroke={`var(--c-${b.tone})`}
              strokeWidth="2"
            />
            {b.text && (
              <Label x={(T(b.t0) + T(b.t1)) / 2} y={42 + b.row * 48} size={12} weight={700}>
                {b.text}
              </Label>
            )}
          </g>
        ))}
        <Label x={T(s.side.t) + 8} y={42 + s.side.row * 48} anchor="start" size={12} italic>
          {s.side.text}
        </Label>
        <line x1={T(0)} y1={168} x2={T(4)} y2={168} stroke="var(--border-strong)" strokeWidth="2" markerEnd="url(#arrow-gray)" />
        {[0, 1, 2, 3].map((t) => (
          <g key={t}>
            <line x1={T(t)} y1={164} x2={T(t)} y2={172} stroke="var(--border-strong)" strokeWidth="2" />
            <Label x={T(t)} y={188} size={11}>{`${t}s`}</Label>
          </g>
        ))}
      </Canvas>
    </Figure>
  );
}

function RenderStrategiesDetails() {
  return (
    <>
      <ul>
        <li>
          <strong>CSR (client-side rendering):</strong> the browser gets an empty HTML file plus JavaScript, and React builds the page there. Simple
          to host; slow first screen; weak for SEO.
        </li>
        <li>
          <strong>SSR (server-side rendering):</strong> the server runs React for each request and sends ready HTML. Fast first screen, good SEO,
          fresh data — but the server works on every request.
        </li>
        <li>
          <strong>SSG (static site generation):</strong> pages are rendered to HTML once, at build time. Fastest and cheapest. Data is only as fresh
          as the last build (ISR in Next.js can rebuild pages in the background).
        </li>
      </ul>
      <p>
        <strong>Hydration</strong> is the step where React, in the browser, takes over HTML that the server already made. It runs the same
        components, matches them to the existing HTML, and attaches event handlers. Nothing is rebuilt; the page just becomes interactive.
      </p>
      <Analogy
        items={[
          { emoji: "🏠", real: "A show home delivered fully built", react: "Server HTML (you can look)" },
          { emoji: "🔌", real: "Turning on the electricity", react: "Hydration (now things work)" },
        ]}
      />
      <Callout type="gotcha" title="Hydration mismatch">
        If the browser's first render gives different HTML than the server's (e.g. using <code className="inline">Date.now()</code>,{" "}
        <code className="inline">Math.random()</code> or <code className="inline">window</code> during render), React reports an error and may throw
        that server HTML away and re-render it in the browser, which is slower. Put browser-only code in <code className="inline">useEffect</code>.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Suspense                                                         */
/* ------------------------------------------------------------------ */

const SUSPENSE_LABELS = ["Comments isn't ready → fallback shows", "Still waiting for code or data", "Ready → real content replaces the fallback"];

function SuspensePicture() {
  const stepper = useStepper(3, { interval: 1600 });
  const s = stepper.step;
  return (
    <Figure
      title="Suspense shows a fallback while a child is not ready"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={3} labels={SUSPENSE_LABELS} />}
      caption="The nearest <Suspense> above a component that isn't ready shows its fallback. The post and the fallback appear together, right away. The fallback is swapped for the real comments when they're ready."
    >
      <Canvas width={620} height={240}>
        <Label x={130} y={18} size={13} weight={800} tone="purple">Components</Label>
        <Label x={460} y={18} size={13} weight={800} tone="green">Screen</Label>

        <Box x={50} y={30} w={160} h={44} tone="purple" title="Post" />
        <Edge from={[130, 74]} to={[130, 104]} />
        <rect x={20} y={104} width={220} height={124} rx={14} fill="none" stroke="var(--c-blue)" strokeWidth="2" strokeDasharray="7 5" />
        <Label x={130} y={124} size={12} weight={800} tone="blue">{"<Suspense fallback>"}</Label>
        <Box
          x={50}
          y={140}
          w={160}
          h={66}
          tone={s === 2 ? "green" : "orange"}
          title="Comments"
          sub={s === 0 ? "not ready: suspends" : s === 1 ? "still loading…" : "ready ✓"}
          active
        />

        <rect x={320} y={30} width={280} height={198} rx={14} fill="var(--bg)" stroke="var(--border-strong)" strokeWidth="2" />
        <Box x={336} y={44} w={248} h={56} tone="purple" title="📝 Post: Hello React" sub="visible right away" />
        {s < 2 && <Box x={336} y={116} w={248} h={96} tone="blue" title="⏳ Loading comments…" sub="the fallback" active={s === 0} />}
        {s === 2 && <Box x={336} y={116} w={248} h={96} tone="green" title="💬 3 comments" sub="real content" active />}
        <Arrow from={[244, 170]} to={[330, 164]} tone="gray" dashed />
      </Canvas>
    </Figure>
  );
}

function SuspenseDetails() {
  return (
    <>
      <p>
        <strong>Suspense</strong> lets you declare a loading state in one place:{" "}
        <code className="inline">{"<Suspense fallback={<Spinner />}>"}</code>. If any component inside is “not ready yet”, React shows the fallback
        instead of that part, then swaps in the real content when it's ready.
      </p>
      <p>
        <strong>What can make a component “not ready”?</strong>
      </p>
      <ul>
        <li>
          Code loaded on demand with <code className="inline">React.lazy</code> (code splitting).
        </li>
        <li>
          Data from a Suspense-enabled source: frameworks like Next.js, TanStack Query's <code className="inline">useSuspenseQuery</code>, or React
          19's <code className="inline">use(promise)</code>.
        </li>
      </ul>
      <Callout type="gotcha">
        A normal <code className="inline">useEffect</code> + <code className="inline">fetch</code> does <strong>not</strong> trigger Suspense. The data
        source has to support it.
      </Callout>
      <p>
        On the server (React 18+), Suspense also lets HTML <strong>stream</strong>: the page is sent in pieces, and slow parts arrive later.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: React Server Components                                          */
/* ------------------------------------------------------------------ */

function ServerComponentsPicture() {
  return (
    <Diagram
      title="Server components vs client components"
      caption="Server components run only on the server: they can read the database directly and send no JavaScript to the browser. Only client components (marked “use client”) ship their code, because they need state and clicks."
    >
      <Canvas width={620} height={300}>
        <rect x={10} y={10} width={280} height={280} rx={14} fill="var(--c-orange-soft)" stroke="var(--c-orange)" strokeDasharray="6 5" />
        <Label x={150} y={34} size={14} weight={800} tone="orange">🖥️ Server</Label>
        <rect x={330} y={10} width={280} height={280} rx={14} fill="var(--c-blue-soft)" stroke="var(--c-blue)" strokeDasharray="6 5" />
        <Label x={470} y={34} size={14} weight={800} tone="blue">🌐 Browser</Label>

        <Box x={25} y={50} w={250} h={58} tone="purple" title="ProductPage" sub="server component · async" />
        <Box x={25} y={160} w={110} h={50} tone="gray" title="🗄️ Database" />
        <Box x={155} y={160} w={120} h={50} tone="purple" title="Reviews" sub="server component" />
        <Arrow from={[80, 158]} to={[80, 112]} tone="blue" />
        <Label x={88} y={140} anchor="start" size={11} weight={700} tone="blue">await db…</Label>
        <Edge from={[215, 108]} to={[215, 160]} />
        <Label x={150} y={250} size={13} weight={800} tone="green">0 KB of JavaScript sent</Label>
        <Label x={150} y={270} size={12}>for these components</Label>

        <Box x={345} y={50} w={250} h={58} tone="blue" title="Rendered result" sub="product + reviews, ready" />
        <Box x={345} y={160} w={250} h={50} tone="green" title="🛒 AddToCartButton" sub="'use client' · useState, onClick" active />
        <Label x={470} y={138} size={11} italic>placed here by ProductPage</Label>
        <Label x={470} y={250} size={13} weight={800} tone="green">Only this component's JS</Label>
        <Label x={470} y={270} size={12}>is downloaded and hydrated</Label>

        <Arrow from={[277, 79]} to={[341, 79]} tone="blue" animated />
        <Label x={310} y={70} size={11} weight={700} tone="blue">result</Label>
        <Arrow from={[277, 100]} to={[341, 176]} tone="purple" dashed />
      </Canvas>
    </Diagram>
  );
}

function ServerComponentsDetails() {
  return (
    <>
      <p>
        <strong>React Server Components (RSC)</strong> are components that run only on the server (or at build time). Their code is never sent to
        the browser. They can be <code className="inline">async</code> and read data directly (database, files, secret API keys).
      </p>
      <p>
        <strong>Client components</strong> are the components you already know. You mark the boundary with <code className="inline">"use client"</code>{" "}
        at the top of a file. Only they can use state, effects, and event handlers like onClick.
      </p>
      <Compare
        leftTone="neutral"
        rightTone="neutral"
        leftTitle="🖥️ Server component"
        rightTitle="🌐 Client component"
        left={
          <ul>
            <li>Fetch data, read secrets</li>
            <li>No JS sent → smaller bundle</li>
            <li>No useState, useEffect, onClick</li>
          </ul>
        }
        right={
          <ul>
            <li>Interactivity: state, effects, events</li>
            <li>Browser APIs (localStorage, window)</li>
            <li>Its JS is downloaded and hydrated</li>
          </ul>
        }
      />
      <Callout type="key" title="RSC is not the same as SSR">
        SSR turns <em>all</em> components into HTML on the server, but still sends all their JavaScript for hydration. Server components send only
        their <em>result</em>, never their code. Frameworks like Next.js (App Router) use both together.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: What's new in React 18 and 19?                                   */
/* ------------------------------------------------------------------ */

const R18 = [
  { id: "createRoot", text: "createRoot (new root API)", info: "ReactDOM.createRoot(el).render(<App />) replaces ReactDOM.render. It turns on all the new React 18 features." },
  { id: "batching", text: "Automatic batching", info: "Several setState calls are grouped into one re-render everywhere — also inside setTimeout, promises and native events, not just React event handlers." },
  { id: "concurrent", text: "Concurrent rendering", info: "React can pause, interrupt or throw away a render to keep the page responsive. It's used by transitions and Suspense." },
  { id: "useTransition", text: "useTransition", mono: true, info: "Mark an update as “not urgent” (e.g. filtering a big list). Typing stays smooth; the slow update can be interrupted." },
  { id: "useDeferredValue", text: "useDeferredValue", mono: true, info: "Get a “lagging” copy of a value. Fast parts use the new value; slow parts use the deferred one and catch up." },
  { id: "useId", text: "useId", mono: true, info: "Creates a stable unique id that is the same on server and client — great for linking a label to an input." },
  { id: "ssrSuspense", text: "Suspense on the server", info: "Streaming SSR: the server sends HTML in pieces, and parts of the page can hydrate separately." },
];

const R19 = [
  { id: "actions", text: "Actions (async transitions)", info: "Pass an async function to startTransition or a form. React tracks pending state, errors and optimistic updates for you." },
  { id: "useActionState", text: "useActionState", mono: true, info: "const [state, action, isPending] = useActionState(fn, initial) — the result and pending flag of an action." },
  { id: "useOptimistic", text: "useOptimistic", mono: true, info: "Show the expected result immediately (e.g. a sent message) while the request is still running. It rolls back if it fails." },
  { id: "use", text: "use(promise / context)", mono: true, info: "Read a promise (suspends until it resolves) or a context. Unlike hooks, it can be called inside if statements." },
  { id: "refProp", text: "ref as a normal prop", info: "Function components receive ref like any other prop. forwardRef is no longer needed." },
  { id: "formAction", text: "<form action={fn}>", mono: true, info: "Forms can call a function directly. useFormStatus lets a button know the form is submitting." },
  { id: "metadata", text: "<title>, <meta> anywhere", mono: true, info: "Render document metadata inside any component; React moves it into <head> for you." },
];

function ReactVersionsPicture() {
  const [sel, setSel] = useState("batching");
  const all = [...R18, ...R19];
  const chosen = all.find((f) => f.id === sel);
  const col = (list, x, tone) =>
    list.map((f, i) => (
      <Box
        key={f.id}
        x={x}
        y={66 + i * 42}
        w={280}
        h={34}
        rx={9}
        tone={tone}
        title={f.text}
        mono={f.mono}
        active={sel === f.id}
        onClick={() => setSel(f.id)}
      />
    ));
  return (
    <Figure
      title="Click a feature to see what it does"
      caption="Left: React 18 (March 2022) was about concurrency and performance. Right: React 19 (December 2024) is about forms, async actions and less boilerplate."
    >
      <Canvas width={620} height={366}>
        <Box x={10} y={8} w={280} h={44} tone="blue" title="React 18 · 2022" />
        <Box x={330} y={8} w={280} h={44} tone="purple" title="React 19 · 2024" />
        <Arrow from={[292, 30]} to={[326, 30]} tone="gray" />
        {col(R18, 10, "blue")}
        {col(R19, 330, "purple")}
      </Canvas>
      <Callout type="key" title={chosen.text}>
        {chosen.info}
      </Callout>
    </Figure>
  );
}

function ReactVersionsDetails() {
  return (
    <>
      <p>
        <strong>React 18 in one sentence:</strong> React can now prepare updates in the background and choose what's urgent (concurrent rendering),
        and it batches state updates everywhere.
      </p>
      <p>
        <strong>React 19 in one sentence:</strong> working with async data and forms got much simpler (Actions, useActionState, useOptimistic,
        use), and some old boilerplate went away (forwardRef, Context.Provider).
      </p>
      <Callout type="tip">
        You don't need to list everything. Pick 2–3 per version and explain one well, for example: “useTransition marks an update as non-urgent so
        typing stays smooth.”
      </Callout>
      <p>
        Also worth knowing: the <strong>React Compiler</strong> (a separate build tool, 1.0 in October 2025) can add memoization automatically, so you
        need <code className="inline">useMemo</code>/<code className="inline">useCallback</code> less often. And React 19.2 (October 2025) added{" "}
        <code className="inline">{"<Activity>"}</code> and <code className="inline">useEffectEvent</code>.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Synthetic events                                                 */
/* ------------------------------------------------------------------ */

function SyntheticEventsPicture() {
  return (
    <Diagram
      title="From a real click to your onClick"
      caption="React listens once at the root of your app. When a real browser event bubbles up to it, React wraps it in a SyntheticEvent (same shape in every browser) and calls your handler."
    >
      <Canvas width={620} height={160}>
        <Box x={10} y={40} w={135} h={64} tone="orange" title="🖱️ Real click" sub="from the browser" />
        <Box x={165} y={40} w={135} h={64} tone="purple" title="Root listener" sub="one for the app" />
        <Box x={320} y={40} w={135} h={64} tone="blue" title="SyntheticEvent" sub="same in all browsers" />
        <Box x={475} y={40} w={135} h={64} tone="green" title="onClick(e)" mono sub="your handler" active />
        <Arrow from={[147, 72]} to={[161, 72]} tone="orange" />
        <Arrow from={[302, 72]} to={[316, 72]} tone="purple" />
        <Arrow from={[457, 72]} to={[471, 72]} tone="blue" />
        <Label x={232} y={30} size={11}>bubbles up to #root</Label>
        <Label x={387} y={30} size={11}>React wraps it</Label>
        <Arrow from={[540, 108]} to={[90, 108]} tone="gray" curve={-40} dashed label="e.nativeEvent = the original browser event" labelOffset={20} />
      </Canvas>
    </Diagram>
  );
}

function SyntheticEventsDetails() {
  return (
    <>
      <p>
        A <strong>synthetic event</strong> is React's wrapper around the browser's event. It has the same methods you know —{" "}
        <code className="inline">e.target</code>, <code className="inline">e.preventDefault()</code>, <code className="inline">e.stopPropagation()</code>{" "}
        — but behaves the same in every browser.
      </p>
      <ul>
        <li>
          <strong>Event delegation:</strong> React doesn't add a listener to every button. It adds one per event type at the root container (since
          React 17; before that it was on <code className="inline">document</code>).
        </li>
        <li>
          <strong>Need the original?</strong> Use <code className="inline">e.nativeEvent</code>.
        </li>
        <li>
          <strong>No more pooling:</strong> since React 17 you can keep and read the event object later (e.g. in a setTimeout).
        </li>
        <li>
          <strong>onChange</strong> in React fires on every keystroke (like the native <code className="inline">input</code> event), not only when the
          field loses focus.
        </li>
      </ul>
    </>
  );
}

/* ------------------------------------------------------------------ */

const questions = [
  {
    id: "error-boundaries",
    topic: "advanced",
    level: "medium",
    q: "What are error boundaries?",
    short:
      "An error boundary is a component that catches errors thrown while rendering its children and shows a fallback UI instead of crashing the whole app. It's a class component with getDerivedStateFromError or componentDidCatch. It does not catch errors in event handlers or async code like setTimeout or fetch.",
    Picture: ErrorBoundaryPicture,
    Details: ErrorBoundaryDetails,
    code: `class ErrorBoundary extends React.Component {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; } // show fallback
  componentDidCatch(error, info) { logError(error, info); }        // report it
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}
// <ErrorBoundary fallback={<p>Chart failed</p>}><Chart /></ErrorBoundary>`,
    codeLabel: "ErrorBoundary.jsx",
    codeHighlight: [3, 6],
    mistakes: [
      "“Wrap everything in try/catch inside the component.” try/catch can't catch errors thrown by child components during render. That's what boundaries are for.",
      "“Error boundaries catch all errors.” Not errors in event handlers, async code, SSR, or in the boundary itself (those go to the next boundary above).",
    ],
    followUps: [
      { q: "Can you write an error boundary with hooks?", a: "No, there's no hook for it yet. Use a class component, or the react-error-boundary package." },
      { q: "Where should you put them?", a: "Around big independent areas (a page, a sidebar, a widget), so one failure doesn't take down everything. Often one at the top too." },
      { q: "How do you let the user retry?", a: "Reset the boundary's state (react-error-boundary has resetErrorBoundary), or change its key so it remounts." },
    ],
    related: ["components", "rendering"],
  },
  {
    id: "portals",
    topic: "advanced",
    level: "medium",
    q: "What are portals, and when do you use them?",
    short:
      "A portal renders a component into a different DOM node, usually document.body, while it stays in the same place in the React tree. I use them for modals, tooltips and dropdowns so they aren't clipped by a parent's overflow or z-index. Context and event bubbling still follow the React tree.",
    Picture: PortalPicture,
    Details: PortalDetails,
    code: `import { createPortal } from "react-dom";

function Modal({ children }) {
  return createPortal(
    <div className="modal">{children}</div>,
    document.body // where it goes in the DOM
  );
}`,
    codeLabel: "Modal.jsx",
    codeHighlight: [4, 6],
    mistakes: [
      "“A portal moves the component out of React.” It's still a normal child in the React tree: props, state, context and events work as usual.",
      "“Events from a portal don't reach the parent.” They do — they bubble through the React tree, not the DOM tree.",
    ],
    followUps: [
      { q: "Why not just use position: fixed?", a: "If any parent has a transform or filter, a fixed element is positioned inside that parent instead of the window, so it can be clipped. A parent's z-index layer can also keep it underneath other things. Placing it in <body> with a portal avoids both." },
      { q: "Do portals work with SSR?", a: "document.body doesn't exist on the server, so render the portal only after mounting in the browser (e.g. after a useEffect)." },
    ],
    related: ["components", "refs"],
  },
  {
    id: "refs-forwardref",
    topic: "advanced",
    level: "medium",
    q: "What are refs and forwardRef?",
    short:
      "A ref is an object with a .current property that stays the same between renders, and changing it doesn't cause a re-render. Refs are mostly used to reach DOM nodes, like focusing an input. forwardRef lets your own component accept a ref and pass it to a DOM element inside. In React 19, ref is just a normal prop, so forwardRef isn't needed.",
    Picture: RefsPicture,
    Details: RefsDetails,
    code: `const MyInput = forwardRef(function MyInput(props, ref) {
  return <input ref={ref} {...props} />;
});

function Form() {
  const ref = useRef(null);
  return <><MyInput ref={ref} /><button onClick={() => ref.current.focus()}>Focus</button></>;
}
// React 19: function MyInput({ ref, ...props }) — no forwardRef`,
    codeLabel: "Form.jsx",
    codeHighlight: [1, 7],
    mistakes: [
      "“Use refs to store data you show on screen.” Changing a ref doesn't re-render, so the screen won't update. Use state for that.",
      "“Read ref.current during render.” It may be null on the first render. Read it in effects or event handlers.",
    ],
    followUps: [
      { q: "What is useImperativeHandle?", a: "It lets a child choose what the parent's ref sees, e.g. only { focus, clear } instead of the whole DOM node." },
      { q: "What is a callback ref?", a: "Passing a function as ref: ref={(node) => …}. React calls it with the DOM node when it mounts and with null when it unmounts. (In React 19 it can return a cleanup function instead.)" },
    ],
    related: ["refs", "components"],
  },
  {
    id: "hoc-render-props-hooks",
    topic: "advanced",
    level: "hard",
    q: "Higher-order components vs render props vs hooks?",
    short:
      "All three share logic between components. A HOC is a function that wraps a component and injects props. A render prop is a component that calls a function you give it with the data. Custom hooks do the same job without any wrappers, so the tree stays flat, there are no prop-name clashes, and it's clear where data comes from — which is why hooks are the modern default.",
    Picture: PatternsPicture,
    Details: PatternsDetails,
    code: `// HOC: takes a component, returns a new one
const CatWithMouse = withMouse(Cat);

// Render prop: calls your function with the data
<Mouse render={(pos) => <Cat pos={pos} />} />

// Custom hook: just call it
function Cat() {
  const pos = useMouse();
  return <img src="/cat.png" style={{ left: pos.x, top: pos.y }} />;
}`,
    codeLabel: "three-patterns.jsx",
    codeHighlight: [9],
    mistakes: [
      "“HOCs share state between components.” Each use gets its own state. They share logic, not data — same for hooks.",
      "“Hooks completely replace render props.” Mostly, but render props are still useful when the parent must decide what to render.",
    ],
    followUps: [
      { q: "Name a HOC you've used.", a: "React.memo, Redux's connect(), or React Router's old withRouter." },
      { q: "What problems do HOCs have?", a: "Deep wrapper trees, unclear prop origins, name clashes, and you must copy static methods and forward refs." },
    ],
    related: ["components", "hooks-rules"],
  },
  {
    id: "ssr-csr-ssg-hydration",
    topic: "advanced",
    level: "hard",
    q: "SSR vs CSR vs SSG — and what is hydration?",
    short:
      "CSR builds the page in the browser, so the user sees a blank screen until the JavaScript runs. SSR builds the HTML on the server for each request, so content shows quickly. SSG builds the HTML once at build time and serves it from a CDN. Hydration is when React in the browser takes over that server HTML and attaches event handlers, making it interactive.",
    Picture: RenderStrategiesPicture,
    Details: RenderStrategiesDetails,
    code: `// Browser entry for a server-rendered page
import { hydrateRoot } from "react-dom/client";

// Reuse the HTML already on the page instead of rebuilding it
hydrateRoot(document.getElementById("root"), <App />);

// A pure client-side app would use:
// createRoot(document.getElementById("root")).render(<App />);`,
    codeLabel: "main.jsx",
    codeHighlight: [5],
    mistakes: [
      "“SSR means no JavaScript in the browser.” The JS still downloads and runs to hydrate the page. Until then, buttons don't work.",
      "“Hydration re-creates the DOM.” It reuses the existing HTML and only attaches handlers (unless there's a mismatch).",
    ],
    followUps: [
      { q: "Which is best for SEO?", a: "SSR or SSG, because search engines get full HTML straight away." },
      { q: "What is ISR?", a: "Incremental Static Regeneration (Next.js): static pages that are rebuilt in the background after a set time, so SSG pages can stay fresh." },
      { q: "What is streaming SSR?", a: "The server sends HTML in chunks using Suspense, so fast parts show first and slow parts arrive later." },
    ],
    related: ["rendering", "effects"],
  },
  {
    id: "suspense",
    topic: "advanced",
    level: "medium",
    q: "What is Suspense?",
    short:
      "Suspense lets you show a fallback, like a spinner, while some part of the tree isn't ready yet. You wrap components in <Suspense fallback={…}>; if one of them is waiting for lazy-loaded code or Suspense-enabled data, React shows the fallback there and swaps in the real content when it's ready.",
    Picture: SuspensePicture,
    Details: SuspenseDetails,
    code: `const Comments = lazy(() => import("./Comments")); // loaded on demand

function Post() {
  return (
    <Suspense fallback={<p>Loading comments…</p>}>
      <Comments />
    </Suspense>
  );
}`,
    codeLabel: "Post.jsx",
    codeHighlight: [1, 5],
    mistakes: [
      "“Suspense works with any fetch in useEffect.” It doesn't. Only lazy(), use(), and Suspense-enabled libraries/frameworks trigger it.",
      "“Suspense is an error handler.” It handles waiting. Errors still need an error boundary.",
    ],
    followUps: [
      { q: "What if there are nested Suspense boundaries?", a: "The nearest one above the waiting component shows its fallback. Nesting lets you reveal the page in stages." },
      { q: "How do transitions interact with Suspense?", a: "If an update is inside startTransition, React keeps showing the old content instead of switching back to a fallback." },
    ],
    related: ["rendering", "performance"],
  },
  {
    id: "react-server-components",
    topic: "advanced",
    level: "hard",
    q: "What are React Server Components?",
    short:
      "Server Components run only on the server. They can be async and read data directly, and their code is never sent to the browser, which makes the bundle smaller. Client Components, marked with “use client”, are the interactive parts that use state and event handlers. It's different from SSR: SSR still sends every component's JavaScript to hydrate, while server components send their result but none of their code.",
    Picture: ServerComponentsPicture,
    Details: ServerComponentsDetails,
    code: `// ProductPage.jsx — a server component (the default in Next.js App Router)
export default async function ProductPage({ id }) {
  const product = await db.products.find(id);    // runs on the server only
  return <><h1>{product.name}</h1><AddToCartButton id={id} /></>;
}

// AddToCartButton.jsx
"use client";                                      // interactive → client component
export function AddToCartButton({ id }) { const [added, setAdded] = useState(false); /* … */ }`,
    codeLabel: "ProductPage.jsx",
    codeHighlight: [3, 8],
    mistakes: [
      "“Server Components are just SSR.” SSR renders to HTML but still ships all JS. RSC ships no JS for server components.",
      "“You can use useState in a server component.” No state, effects, or event handlers there — move that part into a client component.",
    ],
    followUps: [
      { q: "Can a client component import a server component?", a: "If it imports it, that component becomes a client component too (its code ships to the browser). To keep it on the server, let a server component pass it to the client component as children." },
      { q: "What can you pass from server to client components?", a: "Serializable props only: strings, numbers, plain objects, arrays, JSX. Not functions (except Server Actions)." },
    ],
    related: ["rendering", "components"],
  },
  {
    id: "react-18-19-features",
    topic: "advanced",
    level: "medium",
    q: "What's new in React 18 and React 19?",
    short:
      "React 18 brought concurrent rendering, automatic batching, createRoot, useTransition, useDeferredValue, useId and Suspense on the server for streaming. React 19 added Actions with useActionState and useOptimistic, form actions, the use() API for promises and context, ref as a normal prop, and rendering <title> and <meta> from any component.",
    Picture: ReactVersionsPicture,
    Details: ReactVersionsDetails,
    code: `// React 18: mark a slow update as non-urgent
const [isPending, startTransition] = useTransition();
startTransition(() => setFilter(text));

// React 19: a form that calls an async action
const [error, submit, isPending2] = useActionState(saveName, null);
<form action={submit}><input name="name" /><button disabled={isPending2}>Save</button></form>`,
    codeLabel: "new-apis.jsx",
    codeHighlight: [3, 6],
    mistakes: [
      "“React 18 made setState synchronous.” No — it made batching automatic everywhere, so updates are grouped even more.",
      "“Concurrent mode is a setting you switch on.” There is no mode. With createRoot, React uses concurrent rendering only for updates you mark as non-urgent (useTransition, useDeferredValue) and some Suspense cases. Normal updates render in one go.",
    ],
    followUps: [
      { q: "What is automatic batching?", a: "Several setState calls in the same event or callback become one re-render, even in setTimeout or promise callbacks. Before 18, that only happened in React event handlers." },
      { q: "useTransition vs useDeferredValue?", a: "useTransition wraps the code that sets state. useDeferredValue is used when you only receive the value (e.g. a prop) and want a lagging copy." },
    ],
    related: ["rendering", "performance", "refs"],
  },
  {
    id: "synthetic-events",
    topic: "advanced",
    level: "easy",
    q: "What are synthetic events?",
    short:
      "A synthetic event is React's wrapper around the browser's native event. It has the same API — target, preventDefault, stopPropagation — but behaves the same in every browser. React attaches one listener at the root and uses event delegation, and you can get the original event with e.nativeEvent.",
    Picture: SyntheticEventsPicture,
    Details: SyntheticEventsDetails,
    code: `function Link() {
  function handleClick(e) {       // e is a SyntheticEvent
    e.preventDefault();           // works the same in every browser
    console.log(e.nativeEvent);   // the original browser event
  }
  return <a href="/about" onClick={handleClick}>About</a>;
}`,
    codeLabel: "Link.jsx",
    codeHighlight: [3],
    mistakes: [
      "“React adds a listener to every element.” It uses one listener per event type at the root (event delegation).",
      "“return false stops the default action.” Not in React — call e.preventDefault().",
    ],
    followUps: [
      { q: "What was event pooling?", a: "Before React 17, event objects were reused and cleared after the handler. That's gone now, so you can read e later." },
      { q: "Does stopPropagation work?", a: "Yes. It stops the event reaching React parents' handlers. But native listeners you added yourself with addEventListener on elements inside the root have already run, because the real event bubbled through them before React saw it." },
    ],
    related: ["components", "state"],
  },
];

export default questions;
