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
  Btn,
  Callout,
  Compare,
  useStepper,
  StepControls,
} from "../../kit";

/* ------------------------------------------------------------------ */
/* Small helpers (local to this file)                                  */
/* ------------------------------------------------------------------ */

/** A small plain-text panel shown under a picture. */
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

/** A box on a Canvas with a bold heading and a few lines of code under it. */
function CodeCard({ x, y, w, h, tone = "blue", head, lines = [], size = 12.5, active, dim, lineGap = 20, lineTones = [] }) {
  return (
    <g
      className={`d-node ${active ? "is-active" : ""} ${dim ? "is-dim" : ""}`}
      style={{ "--tone": `var(--c-${tone})`, "--tone-soft": `var(--c-${tone}-soft)` }}
    >
      <rect x={x} y={y} width={w} height={h} rx={12} className="d-node-rect" />
      {head && (
        <text x={x + 14} y={y + 24} fontSize={13.5} fontWeight={750} style={{ fill: "var(--text)" }}>
          {head}
        </text>
      )}
      {lines.map((l, i) => (
        <text
          key={i}
          x={x + 14}
          y={y + (head ? 48 : 26) + i * lineGap}
          fontSize={size}
          style={{ fontFamily: "var(--mono)", fill: lineTones[i] ? `var(--c-${lineTones[i]})` : "var(--text)", whiteSpace: "pre" }}
        >
          {l}
        </text>
      ))}
    </g>
  );
}

const TABLE_WRAP = {
  border: "1px solid var(--border)",
  borderRadius: 12,
  overflow: "hidden",
  fontSize: 14,
  lineHeight: 1.45,
  background: "var(--bg-elev)",
};

/* ------------------------------------------------------------------ */
/* Q: How do you test React components?                                */
/* ------------------------------------------------------------------ */

const TEST_STEPS = [
  { title: "1. Render", code: "render(<Counter />)", tone: "purple", say: "Draw the component into a fake page that lives in memory (jsdom). No real browser needed." },
  { title: "2. Find", code: 'getByRole("button", …)', tone: "blue", say: "Find things the way a user would: by their role and visible name, a label, or text. Not by CSS class." },
  { title: "3. Act", code: "await user.click(btn)", tone: "orange", say: "Do what a user does: click, type, press Tab. user-event fires the same events a real person would." },
  { title: "4. Assert", code: 'expect(…"Count: 1")', tone: "green", say: "Check what the user would now SEE on the screen. If this passes, the feature works." },
];

function TestingPicture() {
  const stepper = useStepper(TEST_STEPS.length, { interval: 1600 });
  const s = stepper.step;
  const count = s >= 2 ? 1 : 0;
  const targets = [
    [326, 136],
    [406, 172],
    [406, 172],
    [414, 104],
  ];
  return (
    <Figure
      title="A test does what a user does"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={TEST_STEPS.length} labels={TEST_STEPS.map((t) => t.title)} />}
      caption="Press Play. Every good component test follows these four steps: render it, find something like a user would, act, then check the screen."
    >
      <Canvas width={620} height={272}>
        {TEST_STEPS.map((t, i) => (
          <Box
            key={t.title}
            x={10}
            y={14 + i * 64}
            w={236}
            h={52}
            tone={t.tone}
            title={t.title}
            sub={t.code}
            active={s === i}
            dim={s < i}
            onClick={() => stepper.setStep(i)}
          />
        ))}
        <Arrow
          key={s}
          from={[248, 40 + s * 64]}
          to={targets[s]}
          tone={TEST_STEPS[s].tone}
          animated
          curve={s === 3 ? 18 : 0}
        />

        <rect x={330} y={14} width={280} height={244} rx={14} fill="var(--bg)" stroke="var(--border-strong)" strokeWidth="2" strokeDasharray="6 5" />
        <Label x={470} y={38} size={13} weight={800} tone="gray">🧪 Fake page (jsdom)</Label>

        <Label x={470} y={112} size={22} weight={800} tone={s === 3 ? "green" : undefined}>
          {`Count: ${count}`}
        </Label>
        {s === 3 && (
          <Label x={560} y={112} size={22} weight={800} tone="green">
            ✓
          </Label>
        )}

        <rect
          x={410}
          y={150}
          width={120}
          height={44}
          rx={10}
          fill="var(--c-blue)"
          stroke={s === 1 ? "var(--c-blue)" : s === 2 ? "var(--c-orange)" : "none"}
          strokeWidth={s === 1 || s === 2 ? 8 : 0}
          strokeOpacity={0.35}
        />
        <Label x={470} y={178} size={15} weight={800}>
          <tspan style={{ fill: "var(--bg)" }}>Add</tspan>
        </Label>
        {s === 1 && (
          <Label x={470} y={222} size={13} weight={700} tone="blue">🔍 role = button, name = “Add”</Label>
        )}
        {s === 2 && (
          <>
            <Label x={520} y={204} size={22}>👆</Label>
            <Label x={470} y={240} size={13} weight={700} tone="orange">click → Counter re-renders</Label>
          </>
        )}
      </Canvas>
      <Note tone={TEST_STEPS[s].tone}>
        <strong>{TEST_STEPS[s].title}:</strong> {TEST_STEPS[s].say}
      </Note>
    </Figure>
  );
}

function TestingDetails() {
  return (
    <>
      <p>
        <strong>The tools.</strong> A <strong>test runner</strong> (Jest, or Vitest in Vite projects) finds your test files, runs them and
        gives you <code className="inline">expect</code>. <strong>React Testing Library</strong> (RTL) renders a component into{" "}
        <strong>jsdom</strong>, a fake browser page in Node, and gives you ways to find things on it.{" "}
        <code className="inline">@testing-library/user-event</code> types and clicks like a person, and{" "}
        <code className="inline">@testing-library/jest-dom</code> adds checks like <code className="inline">toBeInTheDocument()</code>.
      </p>
      <Compare
        leftTitle="❌ Testing the inside"
        left={
          <ul>
            <li>“state.count is 1”</li>
            <li>“handleClick was called”</li>
            <li>Finding by CSS class</li>
            <li>Breaks when you refactor, even if the app still works</li>
          </ul>
        }
        rightTitle="✅ Testing what the user sees"
        right={
          <ul>
            <li>“The page says Count: 1”</li>
            <li>“Clicking Save shows ‘Saved!’”</li>
            <li>Finding by role, label, text</li>
            <li>Only breaks when the feature really breaks</li>
          </ul>
        }
      />
      <p>
        <strong>Which query?</strong> Prefer <code className="inline">getByRole</code> (it also nudges you to write accessible HTML), then{" "}
        <code className="inline">getByLabelText</code>, then <code className="inline">getByText</code>. Use{" "}
        <code className="inline">getByTestId</code> only as a last resort. The prefix matters too: <code className="inline">getBy</code> throws if
        nothing is found, <code className="inline">queryBy</code> returns null (to check something is <em>not</em> there), and{" "}
        <code className="inline">findBy</code> waits for something that appears later, like data from a fetch.
      </p>
      <p>
        <strong>Network calls</strong> are faked, often with MSW (Mock Service Worker), so tests are fast and don't depend on a real server.
        For whole user journeys in a real browser, teams add a few <strong>end-to-end</strong> tests with Playwright or Cypress.
      </p>
      <Callout type="tip" title="The RTL motto">
        The more your tests look like the way your software is used, the more confidence they give you.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: How do you use TypeScript with React?                            */
/* ------------------------------------------------------------------ */

const TS_CASES = {
  props: {
    type: ["type ButtonProps = {", "  label: string;", "  onClick: () => void;", '  size?: "sm" | "lg";', "};"],
    ok: '<Button label="Hi" onClick={go}/>',
    okMsg: "✓ fits the contract",
    bad: "<Button label={42} onClick={go}/>",
    badMsg: "✗ 'number' is not 'string'",
    note: "Props get a type, like a contract. The ? makes a prop optional, and \"sm\" | \"lg\" means only those two values are allowed.",
  },
  state: {
    type: ["type User = { name: string };", "", "const [user, setUser] =", "  useState<User | null>(null);"],
    ok: 'setUser({ name: "Ada" })',
    okMsg: "✓ matches User",
    bad: 'setUser("Ada")',
    badMsg: "✗ 'string' is not 'User'",
    note: "useState usually guesses the type from the starting value. When it starts as null or [], tell it the type in <angle brackets>.",
  },
  events: {
    type: ["function onChange(", "  e: React.ChangeEvent<", "       HTMLInputElement>", ") { … }"],
    ok: "e.target.value",
    okMsg: "✓ TypeScript knows: a string",
    bad: "e.target.valu",
    badMsg: "✗ 'valu' does not exist",
    note: "Events have ready-made types: React.ChangeEvent, React.MouseEvent, React.FormEvent… with the element in <angle brackets>. Write the handler inline and TypeScript works it out for you.",
  },
  children: {
    type: ["type CardProps = {", "  title: string;", "  children: React.ReactNode;", "};"],
    ok: '<Card title="Hi"><p>…</p></Card>',
    okMsg: "✓ title given, children OK",
    bad: "<Card><p>…</p></Card>",
    badMsg: "✗ property 'title' is missing",
    note: "React.ReactNode means “anything React can show”: text, numbers, JSX, arrays, null. It's the usual type for children.",
  },
};

function TypeScriptPicture() {
  const [kind, setKind] = useState("props");
  const c = TS_CASES[kind];
  return (
    <Figure
      title="Types are a contract, checked before the code runs"
      onReset={() => setKind("props")}
      controls={
        <Segmented
          label="Type the…"
          value={kind}
          onChange={setKind}
          options={[
            { value: "props", label: "Props" },
            { value: "state", label: "State" },
            { value: "events", label: "Events" },
            { value: "children", label: "Children" },
          ]}
        />
      }
      caption="Pick a tab. The left side is the type you write once. On the right, your editor checks every use of it and underlines mistakes in red while you type."
    >
      <Canvas width={620} height={236}>
        <Label x={150} y={20} size={13} weight={800} tone="blue">📜 The type (the contract)</Label>
        <CodeCard x={10} y={30} w={280} h={160} tone="blue" lines={c.type} size={13} lineGap={24} />

        <Arrow from={[292, 92]} to={[332, 66]} tone="green" />
        <Arrow from={[292, 128]} to={[332, 156]} tone="red" />

        <Label x={472} y={20} size={13} weight={800} tone="gray">✍️ Using it</Label>
        <CodeCard x={336} y={30} w={274} h={72} tone="green" lines={[c.ok]} size={12} />
        <Label x={350} y={86} anchor="start" size={13} weight={700} tone="green">{c.okMsg}</Label>
        <CodeCard x={336} y={118} w={274} h={72} tone="red" lines={[c.bad]} size={12} />
        <Label x={350} y={174} anchor="start" size={13} weight={700} tone="red">{c.badMsg}</Label>

        <Label x={310} y={222} size={13} weight={700} tone="gray">Caught in your editor — before the code ever runs</Label>
      </Canvas>
      <Note tone="blue">{c.note}</Note>
    </Figure>
  );
}

function TypeScriptDetails() {
  return (
    <>
      <p>
        <strong>TypeScript</strong> is JavaScript plus types. You write <code className="inline">.tsx</code> files, and the editor checks that
        every value is used the right way. The types are <strong>removed when the app is built</strong>, so they cost nothing at runtime, but
        they also don't check data that arrives while the app runs (like an API response).
      </p>
      <ul>
        <li>
          <strong>Props:</strong> a <code className="inline">type</code> (or <code className="inline">interface</code>) for the props object.
          Most teams type the props parameter directly instead of using <code className="inline">React.FC</code>.
        </li>
        <li>
          <strong>State:</strong> usually inferred. Add a type when it starts empty:{" "}
          <code className="inline">{"useState<User | null>(null)"}</code>.
        </li>
        <li>
          <strong>Refs:</strong> <code className="inline">{"useRef<HTMLInputElement>(null)"}</code>.
        </li>
        <li>
          <strong>Events:</strong> <code className="inline">React.ChangeEvent</code>, <code className="inline">React.MouseEvent</code>,{" "}
          <code className="inline">React.FormEvent</code>…
        </li>
        <li>
          <strong>Children:</strong> <code className="inline">React.ReactNode</code>.
        </li>
        <li>
          <strong>Copy a native element's props:</strong> <code className="inline">{'React.ComponentProps<"button">'}</code> gives you every
          prop a real button accepts.
        </li>
      </ul>
      <Callout type="info" title="What about PropTypes?">
        PropTypes checked props while the app ran, in development only. TypeScript replaced them, and React 19 no longer checks propTypes at
        all.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: How does client-side routing work?                               */
/* ------------------------------------------------------------------ */

const ROUTES = [
  { path: "/", label: "Home", comp: "Home", sub: "the home page", pattern: "/" },
  { path: "/about", label: "About", comp: "About", sub: "the about page", pattern: "/about" },
  { path: "/users/42", label: "User 42", comp: "User", sub: "useParams() → id = 42", pattern: "/users/:id" },
];

function RoutingPicture() {
  const [mode, setMode] = useState("link");
  const [path, setPath] = useState("/");
  const [loads, setLoads] = useState(1);
  const [last, setLast] = useState(null);
  const idx = ROUTES.findIndex((r) => r.path === path);
  const route = ROUTES[idx];

  function go(p) {
    setPath(p);
    if (mode === "a") setLoads((n) => n + 1);
    setLast(mode);
  }
  function reset() {
    setMode("link");
    setPath("/");
    setLoads(1);
    setLast(null);
  }
  const ry = 40 + idx * 58;
  const reloaded = last === "a";
  return (
    <Figure
      title="The URL changes, the page does not reload"
      onReset={reset}
      controls={
        <Segmented
          label="Links are"
          value={mode}
          onChange={(m) => {
            setMode(m);
            setLast(null);
          }}
          options={[
            { value: "link", label: "<Link> (router)" },
            { value: "a", label: "plain <a href>" },
          ]}
        />
      }
      caption="Click the links inside the little browser. With <Link>, the router changes the URL itself and swaps the component: the server is not asked again. A plain <a> reloads the whole page."
    >
      <Canvas width={620} height={296}>
        <rect x={10} y={10} width={330} height={276} rx={14} fill="var(--bg)" stroke="var(--border-strong)" strokeWidth="2" />
        <rect x={22} y={22} width={306} height={30} rx={15} fill="var(--bg-sunken)" stroke={reloaded ? "var(--c-red)" : "var(--border)"} />
        <text x={38} y={42} fontSize={13} style={{ fontFamily: "var(--mono)", fill: "var(--text)" }}>
          {reloaded ? "⟳ " : "🔒 "}myapp.com{path}
        </text>

        {ROUTES.map((r, i) => (
          <Box
            key={r.path}
            x={22 + i * 104}
            y={64}
            w={96}
            h={34}
            rx={9}
            tone="blue"
            title={r.label}
            active={path === r.path}
            onClick={() => go(r.path)}
          />
        ))}

        <rect x={22} y={110} width={306} height={164} rx={10} fill="none" stroke="var(--c-purple)" strokeDasharray="6 5" />
        <Label x={175} y={130} size={12} weight={700} tone="purple">{"<Routes> shows the match here"}</Label>
        <Box x={62} y={148} w={226} h={74} tone="purple" title={`<${route.comp} />`} sub={route.sub} mono active={!!last} />
        <Label x={175} y={256} size={12.5} weight={700} tone={reloaded ? "red" : last ? "green" : "gray"}>
          {reloaded ? "⟳ Full reload: state is lost" : last ? "✨ Only this part changed" : "👆 Click a link above"}
        </Label>

        <Label x={490} y={26} size={13} weight={800} tone="orange">🗺️ Your routes (the map)</Label>
        {ROUTES.map((r, i) => (
          <Box
            key={r.pattern}
            x={370}
            y={40 + i * 58}
            w={240}
            h={46}
            tone={i === idx ? "orange" : "gray"}
            title={`${r.pattern}  →  <${r.comp} />`}
            mono
            active={i === idx}
            dim={i !== idx}
          />
        ))}
        <Arrow key={`u${path}`} from={[330, 44]} to={[366, ry + 14]} tone="orange" animated />
        <Arrow key={`c${path}`} from={[370, ry + 38]} to={[292, 186]} tone="purple" animated curve={-14} />

        <Box
          x={370}
          y={222}
          w={240}
          h={56}
          tone={reloaded ? "red" : "gray"}
          icon="🖥️"
          title="Server"
          sub={`asked for the page: ${loads}×`}
          active={reloaded}
        />
        {reloaded && <Arrow key={`s${loads}`} from={[340, 250]} to={[366, 250]} tone="red" animated />}
      </Canvas>
      <Note tone={reloaded ? "red" : "green"}>
        {reloaded ? (
          <>
            <strong>Plain &lt;a href&gt;:</strong> the browser throws the page away and asks the server again. All JavaScript reloads and
            every bit of React state (a cart, a typed draft) is lost.
          </>
        ) : (
          <>
            <strong>&lt;Link&gt;:</strong> the router stops the normal page load, updates the address bar with the History API, finds the
            matching route and renders its component. Same page, same JavaScript, state kept.
          </>
        )}
      </Note>
    </Figure>
  );
}

function RoutingDetails() {
  return (
    <>
      <p>
        A React app is usually a <strong>single-page app</strong> (SPA): the server sends one HTML page and one JavaScript bundle. After that,
        “moving between pages” is just React showing different components.
      </p>
      <ol>
        <li>
          You click a <code className="inline">{"<Link to=\"/about\">"}</code>. It renders a real <code className="inline">{"<a>"}</code>, but
          stops the browser's normal page load.
        </li>
        <li>
          The router changes the URL with the browser's <strong>History API</strong> (<code className="inline">history.pushState</code>). No
          request goes to the server.
        </li>
        <li>
          It matches the new URL against your route list and renders that route's component. Parts like <code className="inline">:id</code>{" "}
          are URL parameters you read with <code className="inline">useParams()</code>.
        </li>
        <li>The Back and Forward buttons still work: the router listens for them and renders the right route again.</li>
      </ol>
      <p>
        Other useful pieces: <code className="inline">useNavigate()</code> to move in code (after a form is saved), nested routes with{" "}
        <code className="inline">{"<Outlet />"}</code> for shared layouts, and <code className="inline">React.lazy</code> to load each page's code
        only when it is visited.
      </p>
      <Callout type="gotcha" title="The refresh 404">
        If someone refreshes on <code className="inline">/about</code>, the browser asks the <em>server</em> for /about. The server must be set
        up to send back <code className="inline">index.html</code> for every app URL, so React Router can take over.
      </Callout>
      <p>
        React Router (v7 merged in Remix) can also be used as a full framework. Next.js uses its own file-based router: a file at{" "}
        <code className="inline">app/about/page.tsx</code> becomes the <code className="inline">/about</code> page.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: What are the ways to style React components?                     */
/* ------------------------------------------------------------------ */

const STYLES = [
  {
    id: "css",
    name: "Plain CSS file",
    file: "📄 styles.css",
    lines: [".btn { color: white; }", "", 'import "./styles.css";', '<button className="btn">'],
    how: "used as-is",
    out: '<button class="btn">',
    verdict: "⚠️ Global: any other .btn can clash with it",
    vTone: "orange",
    pros: "Simple. No extra tools. Fast.",
    cons: "Class names are global, so they can clash. Unused CSS is hard to spot.",
  },
  {
    id: "modules",
    name: "CSS Modules",
    file: "📄 Button.module.css",
    lines: [".btn { color: white; }", "", 'import s from "./Button…";', "<button className={s.btn}>"],
    how: "renamed",
    out: '<button class="btn_x7f2a">',
    verdict: "✅ Each file gets unique class names: no clashes",
    vTone: "green",
    pros: "Plain CSS, but scoped to one component. Built into Vite and Next.js.",
    cons: "Changing styles from props means switching class names. One more file.",
  },
  {
    id: "cssinjs",
    name: "CSS-in-JS",
    file: "📄 Button.jsx",
    lines: ["const Btn = styled.button`", "  color: ${(p) => p.color};", "`;", "<Btn color=\"white\">"],
    how: "JS → class",
    out: '<button class="sc-a1b2">',
    verdict: "Styles live next to the component and can use props",
    vTone: "purple",
    pros: "Styles next to the component. Easy to change from props. Scoped.",
    cons: "Runtime libraries (styled-components, Emotion) do extra work while rendering, and don't suit Server Components.",
  },
  {
    id: "tailwind",
    name: "Tailwind CSS",
    file: "📄 Button.jsx",
    lines: ['<button className="', "  px-4 py-2 rounded", "  bg-blue-600 text-white", '">'],
    how: "CSS generated",
    out: '<button class="px-4 py-2 …">',
    verdict: "✅ Small ready-made classes; tiny final CSS",
    vTone: "green",
    pros: "Very fast to write. Consistent spacing and colours. No naming. Small CSS file.",
    cons: "Long className strings. You must learn the class names.",
  },
  {
    id: "inline",
    name: "Inline style",
    file: "📄 Button.jsx",
    lines: ["<div style={{", '  width: pct + "%",', "  background: color", "}}>"],
    how: "as-is",
    out: '<div style="width: 40%">',
    verdict: "No :hover, no @media — best for values that change",
    vTone: "orange",
    pros: "Perfect for truly dynamic values (a progress bar's width).",
    cons: "No :hover, media queries or animations. Hard to reuse. Bloats the markup.",
  },
];

function StylingPicture() {
  const [pick, setPick] = useState("modules");
  const s = STYLES.find((x) => x.id === pick);
  return (
    <Figure
      title="Where the styles live, and what the browser gets"
      onReset={() => setPick("modules")}
      controls={
        <Segmented
          label="Approach"
          value={pick}
          onChange={setPick}
          options={STYLES.map((x) => ({ value: x.id, label: x.name }))}
        />
      }
      caption="Pick an approach. Left: what you write. Right: what ends up on the button in the real page. The table compares them all."
    >
      <Canvas width={620} height={206}>
        <Label x={135} y={18} size={13} weight={800} tone="purple">✍️ You write</Label>
        <CodeCard x={10} y={28} w={250} h={140} tone="purple" head={s.file} lines={s.lines} size={12} />
        <Arrow from={[262, 98]} to={[372, 98]} tone="orange" animated label={s.how} />
        <Label x={492} y={18} size={13} weight={800} tone="green">🌐 Browser gets</Label>
        <CodeCard x={376} y={60} w={234} h={76} tone="green" lines={[s.out]} size={12} />
        <Label x={310} y={196} size={13.5} weight={800} tone={s.vTone}>{s.verdict}</Label>
      </Canvas>
      <div style={TABLE_WRAP}>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(86px, 0.7fr) 1fr 1fr", fontWeight: 800, background: "var(--bg-sunken)" }}>
          <span style={{ padding: "8px 10px" }}>Approach</span>
          <span style={{ padding: "8px 10px", color: "var(--c-green)" }}>👍 Good</span>
          <span style={{ padding: "8px 10px", color: "var(--c-red)" }}>👎 Watch out</span>
        </div>
        {STYLES.map((x) => (
          <div
            key={x.id}
            onClick={() => setPick(x.id)}
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(86px, 0.7fr) 1fr 1fr",
              borderTop: "1px solid var(--border)",
              cursor: "pointer",
              background: x.id === pick ? "var(--c-orange-soft)" : undefined,
              outline: x.id === pick ? "2px solid var(--c-orange)" : undefined,
              outlineOffset: -2,
            }}
          >
            <span style={{ padding: "8px 10px", fontWeight: 700 }}>{x.name}</span>
            <span style={{ padding: "8px 10px", color: "var(--text-soft)" }}>{x.pros}</span>
            <span style={{ padding: "8px 10px", color: "var(--text-soft)" }}>{x.cons}</span>
          </div>
        ))}
      </div>
    </Figure>
  );
}

function StylingDetails() {
  return (
    <>
      <p>
        React doesn't force one way to style. In JSX you use <code className="inline">className</code> (not <code className="inline">class</code>)
        for CSS classes, and <code className="inline">style</code> takes a <strong>JavaScript object</strong> with camelCase names:{" "}
        <code className="inline">{"style={{ backgroundColor: \"red\" }}"}</code>.
      </p>
      <p>
        <strong>The big question is scope.</strong> Plain CSS is global: a <code className="inline">.title</code> rule hits every{" "}
        <code className="inline">.title</code> on the page. CSS Modules, CSS-in-JS and Tailwind all avoid that problem in different ways.
      </p>
      <p>
        <strong>A safe answer today:</strong> CSS Modules or Tailwind for most styles, plus inline <code className="inline">style</code> for the
        few values that are truly dynamic. Runtime CSS-in-JS is less popular now, because it adds work during rendering and doesn't fit React
        Server Components. “Zero-runtime” versions (vanilla-extract, Linaria) do the work at build time instead.
      </p>
      <Callout type="tip">
        For conditional classes, build the string in JavaScript: <code className="inline">{"className={isActive ? \"tab active\" : \"tab\"}"}</code>,
        or use a tiny helper like <code className="inline">clsx</code>.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: XSS and dangerouslySetInnerHTML                                   */
/* ------------------------------------------------------------------ */

const XSS_MODES = {
  escaped: {
    process: "⚛️ React escapes it",
    processSub: "< becomes &lt;   > becomes &gt;",
    pTone: "blue",
    result: "✅ Shown as harmless text",
    resultSub: "the user just sees the characters",
    rTone: "green",
    note: "Anything inside { } is turned into plain text before it reaches the page. The browser never treats it as HTML, so no code can run.",
  },
  danger: {
    process: "⚠️ dangerouslySetInnerHTML",
    processSub: "React skips escaping: raw HTML goes in",
    pTone: "red",
    result: "💥 The browser runs onerror!",
    resultSub: "attacker's code runs: steals data, acts as the user",
    rTone: "red",
    note: "The string becomes real HTML. The broken image fires onerror, and the attacker's JavaScript runs on your site, as the logged-in user.",
  },
  sanitized: {
    process: "🧼 DOMPurify.sanitize() first",
    processSub: "removes scripts and on… attributes",
    pTone: "purple",
    result: "✅ Safe HTML shown",
    resultSub: '<img src="x">   (onerror removed)',
    rTone: "green",
    note: "If you really must show HTML (say, a blog post from a CMS), clean it with a sanitizer like DOMPurify, then pass the cleaned string.",
  },
};

function XssPicture() {
  const [mode, setMode] = useState("escaped");
  const m = XSS_MODES[mode];
  return (
    <Figure
      title="Same nasty comment, three ways to show it"
      onReset={() => setMode("escaped")}
      controls={
        <Segmented
          label="Show it with"
          value={mode}
          onChange={setMode}
          options={[
            { value: "escaped", label: "{comment}" },
            { value: "danger", label: "dangerouslySetInnerHTML" },
            { value: "sanitized", label: "sanitize, then set" },
          ]}
        />
      }
      caption="A user types HTML with hidden JavaScript into a comment box. What happens depends on how you put it on the page."
    >
      <Canvas width={620} height={292}>
        <CodeCard x={110} y={8} w={400} h={70} tone="orange" head="💬 Comment typed by an attacker" lines={['<img src="x" onerror="steal()">']} size={13} />
        <Arrow from={[310, 80]} to={[310, 108]} tone="orange" />
        <Box x={110} y={110} w={400} h={64} tone={m.pTone} title={m.process} sub={m.processSub} active={mode !== "escaped"} />
        <Arrow from={[310, 176]} to={[310, 204]} tone={m.rTone} animated />
        <Box x={110} y={206} w={400} h={64} tone={m.rTone} title={m.result} sub={m.resultSub} active />
        <Label x={556} y={244} size={30}>{m.rTone === "red" ? "☠️" : "🛡️"}</Label>
      </Canvas>
      <Note tone={m.rTone}>{m.note}</Note>
    </Figure>
  );
}

function XssDetails() {
  return (
    <>
      <p>
        <strong>XSS</strong> (cross-site scripting) means an attacker gets <em>their</em> JavaScript to run on <em>your</em> site, usually by
        sneaking it into text that other users will see. That code can read the page, call your API as the victim, or steal data.
      </p>
      <p>
        <strong>React's protection:</strong> every value you put in <code className="inline">{"{ }"}</code> is <strong>escaped</strong>. React
        sets it as text, so <code className="inline">{"<"}</code> shows up as a “&lt;” character instead of starting a tag.
      </p>
      <p>
        <strong>dangerouslySetInnerHTML</strong> is React's version of <code className="inline">innerHTML</code>. It inserts a raw HTML string
        with no escaping. The long, scary name and the odd <code className="inline">{"{ __html: … }"}</code> shape are on purpose: you can't
        use it by accident.
      </p>
      <Compare
        leftTitle="Still your job"
        leftTone="bad"
        left={
          <ul>
            <li>
              Links from users: <code className="inline">{"href=\"javascript:…\""}</code> runs code. Allow only http/https URLs.
            </li>
            <li>Touching the DOM yourself (ref.current.innerHTML = …)</li>
            <li>Third-party scripts and libraries you load</li>
          </ul>
        }
        rightTitle="Good habits"
        rightTone="good"
        right={
          <ul>
            <li>Avoid dangerouslySetInnerHTML; prefer rendering data as JSX</li>
            <li>If you need HTML, sanitize it (DOMPurify)</li>
            <li>Add a Content-Security-Policy header as a second wall</li>
          </ul>
        }
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: How do you make a React app accessible?                          */
/* ------------------------------------------------------------------ */

const A11Y = {
  bad: {
    order: ["input", "away"],
    say: { input: "“Edit text”", away: "(Send never reached)" },
    saySub: { input: "no name: which field is this?", away: "Tab left the page" },
    inputCode: "<span>Email</span><input/>",
    btnCode: "<div onClick={send}>",
    verdict: "❌ Looks the same, but keyboard and screen-reader users are stuck",
  },
  good: {
    order: ["input", "button"],
    say: { input: "“Email, edit text”", button: "“Send, button”" },
    saySub: { input: "the label gives it a name", button: "Enter or Space presses it" },
    inputCode: "<label htmlFor> + <input id>",
    btnCode: "<button onClick={send}>",
    verdict: "✅ Looks the same, and works for everyone",
  },
};

function A11yPicture() {
  const [mode, setMode] = useState("bad");
  const [pos, setPos] = useState(-1);
  const m = A11Y[mode];
  const focused = pos >= 0 ? m.order[pos] : null;
  const ring = { stroke: "var(--c-orange)", strokeWidth: 3, fill: "none" };
  return (
    <Figure
      title="Press Tab like a keyboard user"
      onReset={() => {
        setMode("bad");
        setPos(-1);
      }}
      controls={
        <>
          <Segmented
            label="Markup"
            value={mode}
            onChange={(v) => {
              setMode(v);
              setPos(-1);
            }}
            options={[
              { value: "bad", label: "div + span" },
              { value: "good", label: "semantic HTML" },
            ]}
          />
          <Btn small variant="primary" onClick={() => setPos((p) => (p + 1) % m.order.length)}>
            ⇥ Press Tab
          </Btn>
        </>
      }
      caption="Both versions look identical with a mouse. Press Tab to move the keyboard focus (orange ring) and see what a screen reader would say."
    >
      <Canvas width={620} height={262}>
        <rect x={10} y={10} width={300} height={226} rx={14} fill="var(--bg)" stroke="var(--border-strong)" strokeWidth="2" />
        <Label x={160} y={34} size={12.5} weight={800} tone="gray">The page</Label>

        <Label x={36} y={62} anchor="start" size={14} weight={700}>Email</Label>
        <rect x={36} y={72} width={248} height={38} rx={8} fill="var(--bg-elev)" stroke="var(--border-strong)" strokeWidth="1.5" />
        {focused === "input" && <rect x={31} y={67} width={258} height={48} rx={11} {...ring} />}
        <text x={36} y={130} fontSize={11.5} style={{ fontFamily: "var(--mono)", fill: "var(--text-muted)" }}>{m.inputCode}</text>

        <rect x={36} y={146} width={120} height={42} rx={10} fill="var(--c-blue)" />
        <Label x={96} y={172} size={15} weight={800}>
          <tspan style={{ fill: "var(--bg)" }}>Send</tspan>
        </Label>
        {focused === "button" && <rect x={31} y={141} width={130} height={52} rx={13} {...ring} />}
        <text x={36} y={210} fontSize={11.5} style={{ fontFamily: "var(--mono)", fill: "var(--text-muted)" }}>{m.btnCode}</text>

        <Box
          x={330}
          y={14}
          w={280}
          h={64}
          tone={focused ? (focused === "away" || mode === "bad" ? "red" : "green") : "gray"}
          title={focused ? `🔊 ${m.say[focused]}` : "🔊 (press Tab)"}
          sub={focused ? m.saySub[focused] : "what a screen reader says"}
          active={!!focused}
        />

        <Label x={470} y={108} size={13} weight={800} tone="orange">⌨️ Tab goes to…</Label>
        <Box x={330} y={120} w={112} h={46} tone="blue" title="Email field" active={focused === "input"} />
        <Arrow from={[444, 143]} to={[466, 143]} tone="orange" />
        <Box
          x={470}
          y={120}
          w={140}
          h={46}
          tone={mode === "bad" ? "red" : "blue"}
          title="Send"
          sub={mode === "bad" ? "skipped: can't focus" : "button"}
          dashed={mode === "bad"}
          active={focused === "button"}
        />
        <Label x={470} y={196} size={12} weight={700} tone="gray">
          {mode === "bad" ? "A div is not focusable or pressable" : "Buttons get focus + Enter/Space for free"}
        </Label>
        <Label x={310} y={254} size={13.5} weight={800} tone={mode === "bad" ? "red" : "green"}>{m.verdict}</Label>
      </Canvas>
    </Figure>
  );
}

function A11yDetails() {
  return (
    <>
      <p>
        <strong>Accessibility</strong> (a11y) means people can use your app with a keyboard, a screen reader, zoom, or other tools. React
        outputs normal HTML, so the usual rules apply. A checklist you can say in an interview:
      </p>
      <ol>
        <li>
          <strong>Semantic HTML first.</strong> <code className="inline">{"<button>"}</code>, <code className="inline">{"<a href>"}</code>,{" "}
          <code className="inline">{"<nav>"}</code>, <code className="inline">{"<main>"}</code>, headings in order. They come with focus,
          keyboard support and roles for free.
        </li>
        <li>
          <strong>Label everything.</strong> Every input needs a <code className="inline">{"<label>"}</code> (in JSX:{" "}
          <code className="inline">htmlFor</code>). Images need <code className="inline">alt</code> text (<code className="inline">alt=""</code>{" "}
          if purely decorative). Icon-only buttons need an <code className="inline">aria-label</code>.
        </li>
        <li>
          <strong>Keyboard.</strong> Everything clickable must work with Tab, Enter and Space. Never remove the focus outline without a
          visible replacement.
        </li>
        <li>
          <strong>Manage focus.</strong> When a modal opens, move focus into it and keep it there; when it closes, put focus back on the
          button that opened it. After a client-side route change, move focus to the new page's heading. Use refs for this.
        </li>
        <li>
          <strong>ARIA only to fill gaps.</strong> For custom widgets (tabs, comboboxes) and live messages (<code className="inline">aria-live</code>
          ). A native element is always better than a div plus ARIA.
        </li>
      </ol>
      <Callout type="tip" title="Tools">
        eslint-plugin-jsx-a11y catches mistakes as you type, axe DevTools and Lighthouse audit the page, and React Testing Library's{" "}
        <code className="inline">getByRole</code> fails if your markup isn't accessible. Then try it yourself with only the keyboard.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: What does a build tool like Vite do? Why not CRA?                */
/* ------------------------------------------------------------------ */

const VITE_FILES = [
  { name: "App.jsx", tone: "purple" },
  { name: "Button.jsx", tone: "purple" },
  { name: "styles.css", tone: "blue" },
];

function VitePicture() {
  const [mode, setMode] = useState("dev");
  const dev = mode === "dev";
  return (
    <Figure
      title={dev ? "npm run dev: a fast server that updates as you type" : "npm run build: small, optimised files to deploy"}
      onReset={() => setMode("dev")}
      controls={
        <Segmented
          label="Mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: "dev", label: "💻 Development" },
            { value: "build", label: "📦 Production build" },
          ]}
        />
      }
      caption={
        dev
          ? "In development Vite serves your files almost as they are, turning JSX into JavaScript one file at a time, when the browser asks for it. Save a file and only that module is swapped in."
          : "For production Vite bundles everything into a few small files: joined, minified, unused code removed, and file names with a content hash so browsers can cache them."
      }
    >
      <Canvas width={620} height={262}>
        <Label x={85} y={20} size={13} weight={800} tone="purple">Your code</Label>
        {VITE_FILES.map((f, i) => (
          <Box key={f.name} x={10} y={32 + i * 62} w={150} h={46} tone={f.tone} title={f.name} mono active={dev && i === 1} />
        ))}
        {VITE_FILES.map((f, i) => (
          <Arrow key={f.name} from={[162, 55 + i * 62]} to={[216, 117 + (i - 1) * 18]} tone="gray" />
        ))}
        <Box
          x={220}
          y={72}
          w={200}
          h={90}
          tone="pink"
          icon={dev ? "⚡" : "📦"}
          title={dev ? "Vite dev server" : "vite build"}
          sub={dev ? "JSX → JS, file by file" : "bundle · minify · tree-shake"}
          active
        />
        {dev ? (
          <>
            <Arrow from={[422, 117]} to={[456, 117]} tone="green" animated />
            <Box x={460} y={62} w={150} h={110} tone="green" icon="🌐" title="Browser" sub="localhost:5173" />
            <Arrow from={[330, 164]} to={[516, 176]} tone="orange" curve={40} animated dashed label="you save → update pushed (HMR)" labelOffset={18} />
            <Label x={310} y={250} size={13} weight={700} tone="gray">No big bundle up front, so it starts in about a second</Label>
          </>
        ) : (
          <>
            <Arrow from={[422, 117]} to={[456, 117]} tone="green" animated />
            <CodeCard
              x={460}
              y={32}
              w={150}
              h={168}
              tone="green"
              head="📁 dist/"
              lines={["index.html", "assets/", " index-4f2a.js", " index-9c1e.css"]}
              size={12}
              lineGap={26}
            />
            <Label x={310} y={250} size={13} weight={700} tone="gray">Upload dist/ to any static host (Netlify, Vercel, S3…)</Label>
          </>
        )}
      </Canvas>
    </Figure>
  );
}

function ViteDetails() {
  return (
    <>
      <p>
        Browsers can't run JSX or TypeScript, and shipping hundreds of separate source files is slow. A <strong>build tool</strong> fixes both:
      </p>
      <ul>
        <li>
          <strong>Transforms</strong> JSX and TypeScript into plain JavaScript.
        </li>
        <li>
          <strong>Dev server</strong> with <strong>HMR</strong> (hot module replacement): edit a file and the page updates in place, often
          keeping your component state.
        </li>
        <li>
          <strong>Production build:</strong> bundles files together, <strong>minifies</strong> them, drops unused code (
          <strong>tree-shaking</strong>), splits code for lazy-loaded pages, and adds hashes to file names for caching.
        </li>
        <li>Handles CSS, images and environment variables.</li>
      </ul>
      <p>
        <strong>Why Vite is fast:</strong> in development it doesn't bundle your app. It uses the browser's own ES modules and transforms
        only the files the page actually asks for. Dependencies are pre-bundled once with esbuild. For production it bundles with Rollup
        (newer versions are moving to Rolldown, a faster rewrite in Rust).
      </p>
      <Callout type="info" title="Why not Create React App?">
        CRA was built on webpack. It became slow, stopped getting updates, and the React team officially deprecated it in February 2025.
        The React docs now suggest starting with a framework (Next.js, React Router, Expo for mobile), or a build tool like Vite, Parcel
        or Rsbuild if you want to set things up yourself.
      </Callout>
      <Analogy
        items={[
          { emoji: "🧑‍🍳", real: "Cooking to order while you taste", react: "Dev server: transform each file when asked" },
          { emoji: "🍱", real: "Packing lunch boxes for delivery", react: "Production build: bundle, shrink, label" },
        ]}
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Environment variables and secrets                                */
/* ------------------------------------------------------------------ */

function EnvPicture() {
  const [mode, setMode] = useState("bad");
  const bad = mode === "bad";
  return (
    <Figure
      title={bad ? "VITE_ variables are pasted into the code you ship" : "Keep the secret on a server you control"}
      onReset={() => setMode("bad")}
      controls={
        <Segmented
          label="Where is the secret?"
          value={mode}
          onChange={setMode}
          options={[
            { value: "bad", label: "❌ In the frontend .env" },
            { value: "good", label: "✅ On the server" },
          ]}
        />
      }
      caption={
        bad
          ? "At build time Vite replaces import.meta.env.VITE_… with the actual text. The bundle is downloaded by every visitor, so anything in it is public."
          : "The browser calls your own server (or serverless function). Only the server knows the secret and adds it when it calls the other service."
      }
    >
      <Canvas width={620} height={274}>
        {bad ? (
          <>
            <CodeCard
              x={10}
              y={20}
              w={262}
              h={124}
              tone="orange"
              head="📄 .env"
              lines={["VITE_API_URL=https://api…", "VITE_SECRET=sk_live_51H…", "DB_PASSWORD=hunter2"]}
              lineTones={[null, "red", "gray"]}
              size={12}
            />
            <Arrow from={[274, 82]} to={[336, 82]} tone="orange" animated label="vite build" />
            <CodeCard
              x={340}
              y={20}
              w={270}
              h={124}
              tone="red"
              head="📦 app.js (sent to everyone)"
              lines={['fetch("https://api…")', 'const key="sk_live_51H…"', "// DB_PASSWORD: left out"]}
              lineTones={[null, "red", "gray"]}
              size={12}
              active
            />
            <Arrow from={[475, 146]} to={[475, 190]} tone="red" animated />
            <Box x={340} y={194} w={270} h={64} tone="red" icon="🕵️" title="Anyone: DevTools → Sources" sub="finds the secret in seconds" active />
            <Arrow from={[141, 146]} to={[141, 190]} tone="gray" dashed />
            <Box x={10} y={194} w={262} h={64} tone="gray" title="DB_PASSWORD: no VITE_ prefix" sub="so Vite leaves it out of the bundle" />
          </>
        ) : (
          <>
            <CodeCard x={200} y={10} w={230} h={64} tone="green" head="🔒 Secret lives here" lines={["process.env.STRIPE_KEY"]} size={12} />
            <Arrow from={[315, 76]} to={[315, 112]} tone="green" />
            <Box x={10} y={116} w={160} h={80} tone="blue" icon="🌐" title="Browser" sub="only public values" />
            <Box x={235} y={116} w={160} h={80} tone="green" icon="🖥️" title="Your server" sub="adds the secret" active />
            <Box x={450} y={116} w={160} h={80} tone="purple" icon="💳" title="Payment API" sub="checks the secret" />
            <Arrow from={[172, 156]} to={[231, 156]} tone="orange" animated label="POST /api/pay" labelOffset={-48} />
            <Arrow from={[397, 156]} to={[446, 156]} tone="green" animated label="+ secret key" labelOffset={-48} />
            <Label x={310} y={234} size={13.5} weight={800} tone="green">The browser never sees the secret. Only your server does.</Label>
            <Label x={310} y={258} size={12.5} weight={600} tone="gray">Public keys made for browsers (e.g. Stripe “publishable”) are fine in VITE_ vars.</Label>
          </>
        )}
      </Canvas>
    </Figure>
  );
}

function EnvDetails() {
  return (
    <>
      <p>
        <strong>How it works in Vite:</strong> you put values in a <code className="inline">.env</code> file. Only names that start with{" "}
        <code className="inline">VITE_</code> are exposed to your code, as <code className="inline">import.meta.env.VITE_SOMETHING</code>. Vite also
        gives you <code className="inline">import.meta.env.MODE</code>, <code className="inline">DEV</code> and{" "}
        <code className="inline">PROD</code>.
      </p>
      <ul>
        <li>
          The values are <strong>baked in at build time</strong>: Vite swaps the expression for the actual text. Change the .env and you must
          restart the dev server or rebuild.
        </li>
        <li>
          Files: <code className="inline">.env</code> (always), <code className="inline">.env.development</code> /{" "}
          <code className="inline">.env.production</code> (per mode), and <code className="inline">.env.local</code> (your machine only, keep it
          out of git).
        </li>
        <li>
          Other tools use other prefixes: Create React App used <code className="inline">REACT_APP_</code> and{" "}
          <code className="inline">process.env</code>; Next.js uses <code className="inline">NEXT_PUBLIC_</code>.
        </li>
      </ul>
      <Callout type="gotcha" title="Why secrets can never go in the frontend">
        Everything in the bundle is downloaded to the user's computer. Minifying or “hiding” it in an env variable doesn't help: anyone can
        open DevTools and read it. Put secret keys on a backend (or a serverless function) that the frontend calls.
      </Callout>
      <p>
        The prefix is a safety net, not a vault: it stops you from shipping server-only variables by accident. It doesn't make a{" "}
        <code className="inline">VITE_</code> variable private.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */

const questions = [
  {
    id: "testing-react-components",
    topic: "ecosystem",
    level: "medium",
    q: "How do you test React components?",
    short:
      "I use React Testing Library with Jest or Vitest. I render the component, find elements the way a user would (by role, label or text), interact with them using user-event, and check what appears on the screen. I test behaviour, not internals like state or function names, so the tests survive refactors.",
    Picture: TestingPicture,
    Details: TestingDetails,
    code: `import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

test("adds one when clicked", async () => {
  render(<Counter />);                                          // 1. render
  const button = screen.getByRole("button", { name: "Add" });   // 2. find
  await userEvent.click(button);                                // 3. act
  expect(screen.getByText("Count: 1")).toBeInTheDocument();     // 4. assert
});`,
    codeLabel: "Counter.test.jsx",
    codeHighlight: [5, 6, 7, 8],
    mistakes: [
      "“I check the component's state in the test.” RTL deliberately doesn't give you state. Check what the user sees instead.",
      "“I use getByTestId for everything.” It works, but it's the last resort. getByRole and getByLabelText test what users and screen readers really use.",
      "“Enzyme shallow rendering.” Enzyme is outdated and doesn't support modern React. RTL is the standard now.",
    ],
    followUps: [
      { q: "getBy vs queryBy vs findBy?", a: "getBy throws if not found. queryBy returns null (use it to check something is NOT there). findBy returns a promise and waits, for things that appear later." },
      { q: "How do you test code that fetches data?", a: "Mock the network (often with MSW), render, then await a findBy… query for the data to appear." },
      { q: "How do you test a custom hook?", a: "Test it through a small component that uses it, or with renderHook from React Testing Library." },
      { q: "Unit, integration or end-to-end?", a: "Mostly integration-style component tests with RTL, a few unit tests for pure logic, and a handful of end-to-end tests (Playwright or Cypress) for key user journeys." },
    ],
    related: ["components", "state"],
  },
  {
    id: "typescript-with-react",
    topic: "ecosystem",
    level: "medium",
    q: "How do you use TypeScript with React?",
    short:
      "I write components in .tsx files and give the props a type, like a contract. State is usually inferred, and I add a type when it starts as null or an empty array. Events and children have ready-made types like React.ChangeEvent and React.ReactNode. The editor then catches wrong props and typos before the code ever runs.",
    Picture: TypeScriptPicture,
    Details: TypeScriptDetails,
    code: `type ButtonProps = {
  label: string;
  onClick: () => void;
  size?: "sm" | "lg";              // optional, only these two values
};

function Button({ label, onClick, size = "sm" }: ButtonProps) {
  return <button className={size} onClick={onClick}>{label}</button>;
}`,
    codeLabel: "Button.tsx",
    codeHighlight: [1, 7],
    mistakes: [
      "“TypeScript checks the data while the app runs.” It doesn't. Types are removed at build time. Validate API data at runtime (for example with Zod) if you need to.",
      "“You must use React.FC for every component.” You don't. Typing the props parameter directly is simpler and more common.",
      "“Just use any when it's hard.” any switches checking off. Prefer unknown, or a proper type.",
    ],
    followUps: [
      { q: "type or interface for props?", a: "Either works. Many teams use type for props because it also handles unions; interface can be extended and merged. Pick one and be consistent." },
      { q: "How do you type a ref to an input?", a: "useRef<HTMLInputElement>(null), then use ref.current?.focus() because it can be null before mount." },
      { q: "How do you accept all the props of a native button?", a: "Extend React.ComponentProps<\"button\"> (or ButtonHTMLAttributes) and spread the rest onto the <button>." },
    ],
    related: ["props", "state", "refs"],
  },
  {
    id: "client-side-routing",
    topic: "ecosystem",
    level: "medium",
    q: "How does client-side routing work (for example, React Router)?",
    short:
      "In a single-page app the server sends one HTML page. When you click a router Link, the router stops the normal page load, changes the URL with the browser's History API, and renders the component whose route matches the new URL. Nothing is reloaded, so it's fast and React state is kept, and the Back button still works.",
    Picture: RoutingPicture,
    Details: RoutingDetails,
    code: `<BrowserRouter>
  <nav>
    <Link to="/">Home</Link>
    <Link to="/users/42">User 42</Link>
  </nav>
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/users/:id" element={<User />} />  {/* User reads id with useParams() */}
  </Routes>
</BrowserRouter>`,
    codeLabel: "App.jsx (React Router)",
    codeHighlight: [3, 4, 8],
    mistakes: [
      "“Use <a href> to move between pages.” That causes a full page reload. Use <Link> (or useNavigate) for pages inside your app.",
      "“Client-side routing needs no server setup.” The server must return index.html for every app URL, or refreshing on /about gives a 404.",
    ],
    followUps: [
      { q: "How do you navigate in code, for example after a form is saved?", a: "Call the function from useNavigate(): navigate(\"/orders\")." },
      { q: "How do you read :id from the URL?", a: "const { id } = useParams(). For ?search=… values, use useSearchParams()." },
      { q: "How do you protect a page that needs login?", a: "Wrap it in a component (or a loader) that checks the user and redirects with <Navigate to=\"/login\" /> if they're not logged in. The server must still check permissions too." },
      { q: "BrowserRouter vs HashRouter?", a: "BrowserRouter gives clean URLs (/about) but needs the server fallback. HashRouter uses /#/about, which works on any static host because the server never sees the part after #." },
    ],
    related: ["components", "what-is-react"],
  },
  {
    id: "styling-react-components",
    topic: "ecosystem",
    level: "easy",
    q: "What are the ways to style React components?",
    short:
      "The main options are plain CSS files, CSS Modules, CSS-in-JS libraries like styled-components, utility classes with Tailwind, and inline styles. The big difference is scope: plain CSS is global, while CSS Modules, CSS-in-JS and Tailwind avoid name clashes. I'd usually pick CSS Modules or Tailwind, and inline styles only for truly dynamic values.",
    Picture: StylingPicture,
    Details: StylingDetails,
    code: `import styles from "./Card.module.css";   // CSS Modules

function Card({ highlighted, progress }) {
  return (
    <div className={highlighted ? styles.highlight : styles.card}>
      <div style={{ width: progress + "%" }} />  {/* inline: a truly dynamic value */}
    </div>
  );
}`,
    codeLabel: "Card.jsx",
    codeHighlight: [1, 6],
    mistakes: [
      "“Inline styles are the React way.” They're just one option, and they can't do :hover, media queries or animations.",
      "“Writing class= in JSX.” It's className, because class is a reserved word in JavaScript.",
    ],
    followUps: [
      { q: "How do CSS Modules avoid clashes?", a: "The build tool renames each class to something unique per file (btn → Button_btn_x7f2a) and gives you an object that maps the old name to the new one." },
      { q: "Why is runtime CSS-in-JS less popular now?", a: "It generates styles while components render, which costs time, and it doesn't work well with React Server Components. Zero-runtime tools and Tailwind avoid that." },
      { q: "How do you add a class conditionally?", a: "Build the string in JS: className={isActive ? \"tab active\" : \"tab\"}, or use a helper like clsx." },
    ],
    related: ["jsx", "components"],
  },
  {
    id: "xss-dangerously-set-inner-html",
    topic: "ecosystem",
    level: "medium",
    q: "How does React protect against XSS, and what is dangerouslySetInnerHTML?",
    short:
      "React escapes every value you put in curly braces, so text from users is shown as plain text and never run as HTML or code. dangerouslySetInnerHTML is the escape hatch that inserts a raw HTML string with no escaping, so a script hidden in it can run. Avoid it, and if you really need it, sanitize the HTML first with a library like DOMPurify.",
    Picture: XssPicture,
    Details: XssDetails,
    code: `const comment = '<img src="x" onerror="steal()">';

<p>{comment}</p>                                          // ✅ shown as text

<p dangerouslySetInnerHTML={{ __html: comment }} />       // ❌ the code runs

import DOMPurify from "dompurify";
<p dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(comment) }} />  // ✅ cleaned`,
    codeLabel: "Comment.jsx",
    codeHighlight: [3, 5],
    mistakes: [
      "“React makes my app completely safe from XSS.” It protects text in braces. User-supplied href links (javascript:…), dangerouslySetInnerHTML and direct DOM writes are still your job.",
      "“A <script> tag inside innerHTML is the danger.” Script tags inserted with innerHTML don't run, but event attributes like onerror do. Sanitize everything.",
    ],
    followUps: [
      { q: "Why the weird { __html: … } object?", a: "It's a deliberate speed bump, so you can't pass a plain string by accident. The name reminds the reader that it's risky." },
      { q: "When is dangerouslySetInnerHTML OK?", a: "When the HTML comes from a trusted source (your own Markdown renderer, a CMS you control) and ideally after sanitizing it anyway." },
      { q: "What else helps against XSS?", a: "A Content-Security-Policy header that blocks inline and unknown scripts, validating URLs (only http/https), and escaping on the server too." },
    ],
    related: ["jsx"],
  },
  {
    id: "accessibility-a11y",
    topic: "ecosystem",
    level: "medium",
    q: "How do you make a React app accessible?",
    short:
      "I start with semantic HTML, like real buttons, links, headings and labelled inputs, because they work with the keyboard and screen readers for free. I make sure everything works with Tab and Enter, keep focus visible, and manage focus in modals and after route changes. I only add ARIA to fill gaps, and I check with tools like axe and eslint-plugin-jsx-a11y.",
    Picture: A11yPicture,
    Details: A11yDetails,
    code: `<label htmlFor="email">Email</label>
<input id="email" type="email" />

<button onClick={send}>Send</button>    {/* ✅ focusable, Enter/Space work */}
<div onClick={send}>Send</div>          {/* ❌ mouse only */}

<img src="cat.jpg" alt="A cat asleep on a sofa" />
<button aria-label="Close dialog" onClick={close}>✕</button>`,
    codeLabel: "Form.jsx",
    codeHighlight: [1, 4, 8],
    mistakes: [
      "“Add role=\"button\" to the div and it's fine.” You'd still need tabIndex, Enter and Space handling. Just use <button>.",
      "“Accessibility is only for blind users.” It also helps keyboard users, people with low vision, motor issues, and anyone on a small screen or in bright sunlight.",
      "“outline: none looks cleaner.” Removing the focus ring makes the app unusable with a keyboard. Style it instead.",
    ],
    followUps: [
      { q: "How do you manage focus in a modal?", a: "On open, move focus into the modal (with a ref). Keep Tab inside it while open. On close, return focus to the button that opened it. The native <dialog> element helps with this." },
      { q: "How do you announce a message like “Saved!”?", a: "Put it in an element with aria-live=\"polite\" (or role=\"status\"). Screen readers read changes to it." },
      { q: "How do you connect a label and input without hard-coded ids?", a: "Generate the id with useId(), so it's unique even when the component appears many times." },
    ],
    related: ["jsx", "refs"],
  },
  {
    id: "vite-build-tools",
    topic: "ecosystem",
    level: "easy",
    q: "What does a build tool like Vite do? Why not Create React App anymore?",
    short:
      "A build tool turns JSX and TypeScript into plain JavaScript, runs a dev server that updates the page instantly when you save, and makes an optimised production build: bundled, minified, with unused code removed. Vite is fast because in development it serves files as native ES modules instead of bundling everything first. Create React App was deprecated in 2025; the React docs now recommend a framework like Next.js or React Router, or Vite if you set it up yourself.",
    Picture: VitePicture,
    Details: ViteDetails,
    code: `npm create vite@latest my-app -- --template react
cd my-app && npm install

npm run dev       # dev server with instant updates (HMR)
npm run build     # optimised files in dist/
npm run preview   # serve dist/ locally to check the build`,
    codeLabel: "terminal",
    codeHighlight: [4, 5],
    mistakes: [
      "“Vite is a framework like Next.js.” It's a build tool. It doesn't give you routing, data loading or server rendering on its own.",
      "“The dev server is what users get.” Users get the output of npm run build. The dev server is only for development.",
    ],
    followUps: [
      { q: "What is tree-shaking?", a: "Removing code you import but never use, so it doesn't end up in the bundle. It works best with ES module import/export." },
      { q: "What is HMR?", a: "Hot module replacement: when you save a file, only that module is swapped in the running page, usually without losing component state." },
      { q: "Why the hash in file names (index-4f2a.js)?", a: "The hash changes when the content changes, so browsers can cache files forever and still get the new version after a deploy." },
    ],
    related: ["jsx", "performance"],
  },
  {
    id: "env-variables-secrets",
    topic: "ecosystem",
    level: "medium",
    q: "How do environment variables work in a React (Vite) app, and why must secrets never go in the frontend?",
    short:
      "In Vite you put values in a .env file, and only names starting with VITE_ are exposed, as import.meta.env.VITE_NAME. They're replaced with the real text at build time, so they end up inside the JavaScript bundle that every visitor downloads. That means they're public: anyone can read them in DevTools. Real secrets must stay on a server, which the frontend calls.",
    Picture: EnvPicture,
    Details: EnvDetails,
    code: `# .env
VITE_API_URL=https://api.myshop.com    # ✅ public: fine in the browser
DB_PASSWORD=hunter2                    # not exposed: no VITE_ prefix

// src/api.js
const res = await fetch(\`\${import.meta.env.VITE_API_URL}/products\`);

// ❌ Never: VITE_STRIPE_SECRET=sk_live_…  (it would end up in the bundle)`,
    codeLabel: ".env and src/api.js",
    codeHighlight: [2, 6],
    mistakes: [
      "“Env variables are secret because they're not in the source code.” In a frontend they are copied into the bundle at build time. They're public.",
      "“I'll just obfuscate the key.” Anyone can still find it in the network tab or the bundle. Move the call to a server.",
      "“Changing .env updates the running app.” The values are baked in. Restart the dev server or rebuild.",
    ],
    followUps: [
      { q: "Which keys are OK in the frontend?", a: "Ones designed to be public and limited: a Stripe publishable key, a Firebase web config, a maps key restricted to your domain." },
      { q: "How do you use different values for dev and production?", a: "Use .env.development and .env.production (or set the variables in your hosting provider's settings before building)." },
      { q: "Where should a secret API call happen?", a: "On a backend: your own server, an API route in a framework like Next.js, or a serverless function. The browser calls that, and it adds the secret." },
    ],
    related: ["what-is-react"],
  },
];

export default questions;
