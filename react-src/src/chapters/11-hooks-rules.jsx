import React, { useState } from "react";
import {
  Section,
  Callout,
  Summary,
  Figure,
  Btn,
  Segmented,
  Flash,
  Pill,
  CodeBlock,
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

/* ------------------------------------------------------------------ */
/* Small SVG helpers                                                   */
/* ------------------------------------------------------------------ */

/** One line of code drawn inside a Canvas. */
function CodeText({ x, y, children, tone }) {
  return (
    <text x={x} y={y} fontSize={13} style={{ fontFamily: "var(--mono)", fill: tone ? `var(--c-${tone})` : "var(--text)" }}>
      {children}
    </text>
  );
}

/** A "code card" background. */
function CodeCard({ x, y, w, h }) {
  return <rect x={x} y={y} width={w} height={h} rx={12} fill="var(--bg-elev)" stroke="var(--border-strong)" strokeWidth="1.5" />;
}

/** A filing cabinet background with a label. */
function Cabinet({ x, y, w, h, label = "🗄️ React's drawers" }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={12} fill="var(--bg-sunken)" stroke="var(--border-strong)" strokeWidth="1.5" />
      <Label x={x + w / 2} y={y + 24} size={13} weight={700}>
        {label}
      </Label>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 11.1: hooks go into numbered drawers                            */
/* ------------------------------------------------------------------ */

const PROFILE_HOOKS = [
  { code: 'useState("Ada")', drawer: 'Drawer 1: "Ada"', sub: "name", tone: "blue" },
  { code: "useState(30)", drawer: "Drawer 2: 30", sub: "age", tone: "blue" },
  { code: "useEffect(…)", drawer: "Drawer 3: effect", sub: "runs after drawing", tone: "purple" },
];

const ROW_Y = [118, 176, 234]; // centre line of each hook row

function DrawersDiagram() {
  return (
    <Diagram
      number="11.1"
      title="React keeps your hooks in numbered drawers"
      caption="Each hook call gets its own drawer. React doesn't know the hooks' names. It only counts: first hook, second hook, third hook."
    >
      <Canvas width={600} height={300}>
        <CodeCard x={10} y={40} w={250} h={245} />
        <CodeText x={26} y={74}>function Profile() {"{"}</CodeText>
        {PROFILE_HOOKS.map((h, i) => (
          <CodeText key={h.code} x={42} y={ROW_Y[i] + 5}>
            {h.code}
          </CodeText>
        ))}
        <CodeText x={26} y={272}>{"}"}</CodeText>
        <Label x={135} y={28} size={13} weight={700} tone="purple">
          📜 Your component
        </Label>

        <Cabinet x={350} y={40} w={240} h={245} />
        {PROFILE_HOOKS.map((h, i) => (
          <g key={h.drawer}>
            <Box x={365} y={ROW_Y[i] - 23} w={210} h={46} tone={h.tone} title={h.drawer} sub={h.sub} />
            <Arrow from={[200, ROW_Y[i]]} to={[362, ROW_Y[i]]} tone="blue" animated dur={1.8 + i * 0.2} />
          </g>
        ))}
      </Canvas>
      <Analogy
        items={[
          { emoji: "🗄️", real: "A cabinet of numbered drawers", react: "React's memory for one component" },
          { emoji: "🔢", real: "Drawer number", react: "The order of the hook call" },
          { emoji: "🧦", real: "What's inside a drawer", react: "That hook's value" },
        ]}
      />
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 11.2: stepper, render 1 fills the drawers, render 2 reads them  */
/* ------------------------------------------------------------------ */

const ORDER_LABELS = [
  'Render 1: the 1st hook runs. React makes drawer 1 and puts "Ada" in.',
  "Render 1: the 2nd hook runs. React makes drawer 2 and puts 30 in.",
  "Render 1: the 3rd hook runs. React makes drawer 3 for the effect.",
  'Render 2: the 1st hook runs again. React opens drawer 1 and finds "Ada". ✓',
  "Render 2: the 2nd hook. React opens drawer 2 and finds 30. ✓",
  "Render 2: the 3rd hook. React opens drawer 3. Everything matches. ✓",
];

function OrderStepper() {
  const stepper = useStepper(6, { interval: 1500 });
  const { step } = stepper;
  const render = step < 3 ? 1 : 2;
  const hook = step % 3;
  const y = ROW_Y[hook];

  return (
    <Figure
      number="11.2"
      title="Every redraw, React walks the drawers in order"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={6} labels={ORDER_LABELS} />}
      caption="Press Play. On the first render React fills the drawers in order. On every render after that, it opens them in the same order."
    >
      <Canvas width={600} height={300}>
        <Box x={150} y={4} w={130} h={30} tone={render === 1 ? "orange" : "gray"} title="Render 1" active={render === 1} dim={render !== 1} />
        <Box x={320} y={4} w={130} h={30} tone={render === 2 ? "green" : "gray"} title="Render 2" active={render === 2} dim={render !== 2} />

        <CodeCard x={10} y={50} w={250} h={240} />
        <CodeText x={26} y={84}>function Profile() {"{"}</CodeText>
        <rect x={34} y={y - 15} width={190} height={28} rx={6} fill="var(--c-orange-soft)" stroke="var(--c-orange)" strokeWidth="1.5" />
        {PROFILE_HOOKS.map((h, i) => (
          <CodeText key={h.code} x={42} y={ROW_Y[i] + 5}>
            {h.code}
          </CodeText>
        ))}
        <CodeText x={26} y={276}>{"}"}</CodeText>
        <Label x={240} y={y + 5} size={13} weight={800} tone="orange">
          {hook + 1}
        </Label>

        <Cabinet x={350} y={50} w={240} h={240} />
        {PROFILE_HOOKS.map((h, i) => {
          const empty = render === 1 && i > hook;
          return (
            <Box
              key={h.drawer}
              x={365}
              y={ROW_Y[i] - 23}
              w={210}
              h={46}
              tone={empty ? "gray" : h.tone}
              title={empty ? `Drawer ${i + 1}` : h.drawer}
              sub={empty ? "empty" : h.sub}
              dashed={empty}
              active={i === hook}
            />
          );
        })}
        {render === 1 ? (
          <Arrow key={`p${step}`} from={[262, y]} to={[362, y]} tone="blue" label="put in" animated />
        ) : (
          <Arrow key={`t${step}`} from={[362, y]} to={[264, y]} tone="green" label="take out" animated />
        )}
      </Canvas>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 11.3: a hook inside an if mixes up the drawers                  */
/* ------------------------------------------------------------------ */

const DRAWERS = ['1: "Ada"', "2: 30", '3: "blue"'];
const RENDER1 = [
  { title: "name", sub: 'useState("Ada")' },
  { title: "age", sub: "useState(30)" },
  { title: "color", sub: 'useState("blue")' },
];
const RY = [95, 165, 235]; // row centres

const BROKEN_CODE = `function Profile({ showAge }) {
  const [name] = useState("Ada");
  if (showAge) {
    const [age] = useState(30);   // ❌ sometimes skipped
  }
  const [color] = useState("blue");
}`;

const FIXED_CODE = `function Profile({ showAge }) {
  const [name] = useState("Ada");
  const [age] = useState(30);     // ✅ always runs
  const [color] = useState("blue");
  return <p>{name} {showAge && age}</p>;
}`;

function IfBugFigure() {
  const [mode, setMode] = useState("broken");
  const broken = mode === "broken";
  const render2 = broken
    ? [
        { title: "name", sub: 'gets "Ada" ✓', tone: "green", from: 0 },
        { title: "color", sub: "gets 30 ❌", tone: "red", from: 1 },
        { title: "age skipped", sub: "so color moved up ⬆", tone: "gray", dashed: true },
      ]
    : [
        { title: "name", sub: 'gets "Ada" ✓', tone: "green", from: 0 },
        { title: "age", sub: "gets 30 ✓ (hidden)", tone: "green", from: 1 },
        { title: "color", sub: 'gets "blue" ✓', tone: "green", from: 2 },
      ];

  return (
    <Figure
      number="11.3"
      title="What goes wrong when a hook hides inside an if"
      controls={
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "broken", label: "❌ Hook inside an if" },
            { value: "fixed", label: "✅ Hook at the top" },
          ]}
        />
      }
      caption={
        broken
          ? "Render 1 shows the age, so 3 hooks run. Render 2 hides the age, so the if skips one hook. Now color opens drawer 2 and gets 30. Wrong!"
          : "Fixed: all 3 hooks run every time. We hide the age in what we show, not by skipping the hook. Every hook finds its own drawer."
      }
    >
      <div className="d-col ch11-stack">
      <Canvas width={620} height={320}>
        <Label x={95} y={28} size={14} weight={800}>Render 1</Label>
        <Label x={95} y={48} size={12} tone="gray">showAge = yes</Label>
        <Label x={310} y={28} size={14} weight={800}>🗄️ Drawers</Label>
        <Label x={525} y={28} size={14} weight={800}>Render 2</Label>
        <Label x={525} y={48} size={12} tone="gray">showAge = no</Label>

        {RENDER1.map((h, i) => (
          <g key={h.title}>
            <Box x={10} y={RY[i] - 25} w={170} h={50} tone="blue" title={h.title} sub={h.sub} />
            <Arrow from={[180, RY[i]]} to={[238, RY[i]]} tone="green" />
          </g>
        ))}

        {DRAWERS.map((d, i) => (
          <Box key={d} x={240} y={RY[i] - 22} w={140} h={44} tone="blue" title={d} dim={broken && i === 2} />
        ))}

        {render2.map((h, i) => (
          <g key={`${mode}-${i}`}>
            <Box x={440} y={RY[i] - 25} w={170} h={50} tone={h.tone} title={h.title} sub={h.sub} dashed={h.dashed} active={h.tone === "red"} />
            {h.from !== undefined && (
              <Arrow
                from={[382, RY[h.from]]}
                to={[438, RY[i]]}
                tone={h.tone === "red" ? "red" : "green"}
                animated={h.tone === "red"}
              />
            )}
          </g>
        ))}

        <Label x={310} y={302} size={14} weight={800} tone={broken ? "red" : "green"}>
          {broken ? "❌ color now shows 30. The drawers got mixed up!" : "✅ Same hooks, same order, every render."}
        </Label>
      </Canvas>
      <CodeBlock label="Profile.jsx" highlight={broken ? [3, 4, 5] : [3, 5]} code={broken ? BROKEN_CODE : FIXED_CODE} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 11.4: the two rules as a checklist picture                      */
/* ------------------------------------------------------------------ */

const RULE1 = [
  { ok: true, title: "At the top of the component" },
  { ok: false, title: "Inside an if" },
  { ok: false, title: "Inside a loop" },
  { ok: false, title: "After an early return" },
];
const RULE2 = [
  { ok: true, title: "In a component", sub: "function Profile()" },
  { ok: true, title: "In your own hook", sub: "function useToggle()" },
  { ok: false, title: "In a click handler" },
  { ok: false, title: "In a normal helper" },
];

function RulesDiagram() {
  const col = (items, x) =>
    items.map((it, i) => (
      <Box key={it.title} x={x} y={50 + i * 54} w={290} h={44} tone={it.ok ? "green" : "red"} title={`${it.ok ? "✅" : "❌"} ${it.title}`} sub={it.sub} />
    ));
  return (
    <Diagram
      number="11.4"
      title="The two rules of hooks"
      caption="Rule 1 is about WHERE you call a hook: always at the top, never inside an if or a loop. Rule 2 is about WHO can call it: only components and your own hooks."
    >
      <Canvas width={620} height={270}>
        <Label x={155} y={30} size={15} weight={800} tone="purple">Rule 1 · Where?</Label>
        <Label x={465} y={30} size={15} weight={800} tone="purple">Rule 2 · Who can call?</Label>
        <line x1={310} y1={14} x2={310} y2={262} stroke="var(--border)" strokeDasharray="4 6" />
        {col(RULE1, 10)}
        {col(RULE2, 320)}
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 11.5: fine or broken? mini game                                 */
/* ------------------------------------------------------------------ */

const SNIPPETS = [
  { code: `function Counter() {\n  const [n, setN] = useState(0);\n  return <b>{n}</b>;\n}`, ok: true, why: "The hook is at the top of a component. Perfect." },
  { code: `function Chat({ loggedIn }) {\n  if (loggedIn) {\n    useEffect(() => connect());\n  }\n}`, ok: false, why: "The hook is inside an if. Move it to the top and put the if inside the effect." },
  { code: `function List({ items }) {\n  items.map(() => useState(0));\n}`, ok: false, why: "The hook is inside a loop. The number of hooks would change when the list changes." },
  { code: `function useTimer() {\n  const [t, setT] = useState(0);\n  return t;\n}`, ok: true, why: "This is your own hook (its name starts with use). Hooks are allowed here." },
  { code: `<button onClick={() => {\n  useState(1);\n}}>Add</button>`, ok: false, why: "A click handler is not a component. Hooks can't go here. Call useState at the top, then use its set function in the click." },
  { code: `function Page({ user }) {\n  if (!user) return null;\n  const [q] = useState("");\n}`, ok: false, why: "The hook comes after an early return, so sometimes it is skipped. Move it above the return." },
];

function FineOrBroken() {
  const [i, setI] = useState(0);
  const [guess, setGuess] = useState(null);
  const [score, setScore] = useState(0);
  const s = SNIPPETS[i];
  const right = guess !== null && guess === s.ok;

  function answer(g) {
    if (guess !== null) return;
    setGuess(g);
    if (g === s.ok) setScore((x) => x + 1);
  }
  function next() {
    setGuess(null);
    setI((x) => (x + 1) % SNIPPETS.length);
    if (i === SNIPPETS.length - 1) setScore(0);
  }

  return (
    <Figure
      number="11.5"
      title="Try it: fine or broken?"
      onReset={() => {
        setI(0);
        setGuess(null);
        setScore(0);
      }}
      caption="Read the code. Is the hook in a good place? Pick an answer, read why, then press Next."
    >
      <div className="d-col">
        <div className="d-row" style={{ justifyContent: "space-between" }}>
          <span className="d-label">
            Snippet {i + 1} of {SNIPPETS.length}
          </span>
          <Pill tone="green">score: {score}</Pill>
        </div>
        <CodeBlock code={s.code} />
        <div className="d-row">
          <Btn variant={guess === true ? "primary" : "default"} onClick={() => answer(true)} disabled={guess !== null}>
            ✅ Fine
          </Btn>
          <Btn variant={guess === false ? "primary" : "default"} onClick={() => answer(false)} disabled={guess !== null}>
            ❌ Breaks a rule
          </Btn>
          <Btn small variant="ghost" onClick={next} disabled={guess === null}>
            Next →
          </Btn>
        </div>
        {guess !== null && (
          <div className={`d-box fade-in tone-${right ? "green" : "red"}`}>
            <strong>{right ? "Right! " : "Not quite. "}</strong>
            {s.why}
          </div>
        )}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 11.6 + 11.7: custom hooks                                       */
/* ------------------------------------------------------------------ */

function RecipeCardDiagram() {
  return (
    <Diagram
      number="11.6"
      title="A custom hook is a recipe card"
      caption="Two components use the same recipe card (useToggle). Each one gets its own drawer, so their values never mix."
    >
      <Canvas width={600} height={300}>
        <Box x={190} y={10} w={220} h={60} tone="pink" icon="📇" title="useToggle" sub="recipe: one on/off drawer" />

        {[
          { x: 30, name: "💡 LightSwitch", value: "on: true" },
          { x: 330, name: "📋 Menu", value: "open: false" },
        ].map((c, i) => (
          <g key={c.name}>
            <rect x={c.x} y={120} width={240} height={150} rx={14} fill="var(--c-purple-soft)" stroke="var(--c-purple)" strokeWidth="2" />
            <Label x={c.x + 120} y={146} size={15} weight={750}>
              {c.name}
            </Label>
            <rect x={c.x + 20} y={160} width={200} height={94} rx={10} fill="var(--bg-sunken)" stroke="var(--border-strong)" />
            <Label x={c.x + 120} y={180} size={12} tone="gray">
              🗄️ its own drawers
            </Label>
            <Box x={c.x + 35} y={192} w={170} h={48} tone="blue" title="Drawer 1" sub={c.value} />
            <Arrow from={[i === 0 ? 260 : 340, 70]} to={[c.x + 120, 118]} tone="pink" dashed animated />
            <Label x={i === 0 ? 200 : 400} y={84} anchor={i === 0 ? "end" : "start"} size={12} weight={700} tone="pink">
              uses
            </Label>
          </g>
        ))}
        <Label x={300} y={292} size={13} weight={700} tone="green">
          Same recipe. Separate drawers.
        </Label>
      </Canvas>
    </Diagram>
  );
}

function useToggle(start = false) {
  const [on, setOn] = useState(start);
  const flip = () => setOn((v) => !v);
  return [on, flip];
}

function ToggleCard({ icon, name, word, onText, offText }) {
  const [on, flip] = useToggle(false);
  return (
    <div className="d-box tone-purple d-col ch11-card">
      <strong>
        {icon} {name}
      </strong>
      <div style={{ fontSize: 15 }}>{on ? onText : offText}</div>
      <Btn small onClick={flip}>
        Flip {name}
      </Btn>
      <Flash trigger={on} color="blue" className="d-box tone-blue" style={{ fontSize: 13.5 }}>
        🗄️ Drawer 1: <code className="inline">{word} = {String(on)}</code>
      </Flash>
    </div>
  );
}

function CustomHookDemo() {
  const [k, setK] = useState(0);
  return (
    <Figure
      number="11.7"
      title="Try it: one recipe, two separate drawers"
      onReset={() => setK((x) => x + 1)}
      caption="Both cards use useToggle. Flip one. Only its own drawer changes. The other card doesn't notice."
    >
      <div className="d-grid-2" key={k}>
        <ToggleCard icon="💡" name="LightSwitch" word="on" onText="💡 The light is ON" offText="🌑 The light is off" />
        <ToggleCard icon="📋" name="Menu" word="open" onText="📂 Menu is open" offText="📁 Menu is closed" />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Chapter                                                             */
/* ------------------------------------------------------------------ */

export const quiz = [
  {
    question: "How does React know which value belongs to which hook?",
    options: ["By the hook's name", "By the order the hooks are called", "By a random id", "By the variable name you use"],
    answer: 1,
    explain: "React counts the hooks: 1st, 2nd, 3rd. That's why the order must stay the same every render.",
  },
  {
    question: "Which of these breaks a rule of hooks?",
    options: ["useState at the top of a component", "useEffect inside an if", "useState inside your own useSomething hook", "Calling two useState hooks"],
    answer: 1,
    explain: "A hook inside an if is sometimes skipped. Then the drawers get mixed up.",
  },
  {
    question: "Two components use the same custom hook. Do they share the same value?",
    options: ["Yes, always", "No, each one gets its own drawers", "Only if they are next to each other", "Only on the first render"],
    answer: 1,
    explain: "A custom hook is a recipe. Each component that uses it gets its own copy of the values.",
  },
];

export default function HooksRules() {
  return (
    <>
      <p className="lead">
        Hooks like <code className="inline">useState</code> and <code className="inline">useEffect</code> come with two simple rules. They
        look strange at first. But once you see <strong>how React stores hooks</strong>, the rules make total sense.
      </p>

      <Words
        items={[
          { word: "Hook", means: "A special React function whose name starts with use, like useState or useEffect." },
          { word: "Drawer (slot)", means: "The place where React keeps one hook's value between redraws." },
          { word: "Order", means: "Which hook runs 1st, 2nd, 3rd… inside your component." },
          { word: "Custom hook", means: "Your own function, named useSomething, that uses other hooks inside." },
        ]}
      />

      <Section id="drawers" title="1. React keeps hooks in numbered drawers">
        <p>Your component is a function. Every time React redraws it, the function runs again from the top. Normal variables start fresh each time.</p>
        <p>
          So where does <code className="inline">useState</code> keep its value? React has a little cabinet for each component on the screen. Each
          hook gets one <strong>numbered drawer</strong>.
        </p>
        <p>Here is the key part: React doesn't know your hooks' names. It just counts. The 1st hook gets drawer 1. The 2nd hook gets drawer 2.</p>
        <DrawersDiagram />
        <OneLine>Each hook gets a numbered drawer. React matches them by counting.</OneLine>
      </Section>

      <Section id="order" title="2. Same order, every redraw">
        <p>On the first render, React fills the drawers one by one. On every render after that, it opens them again in the same order.</p>
        <p>
          The 1st hook opens drawer 1. The 2nd hook opens drawer 2. As long as the order never changes, every hook gets back its own value.
        </p>
        <OrderStepper />
        <Callout type="analogy">
          It's like a coat check that only gives out numbers, not names. If people come back in the same order, everyone gets the right coat.
        </Callout>
        <OneLine>Same hooks, same order, every render = everyone finds their drawer.</OneLine>
      </Section>

      <Section id="if-bug" title="3. What goes wrong with an if">
        <p>Now imagine a hook that sits inside an <code className="inline">if</code>. Sometimes it runs. Sometimes it is skipped.</p>
        <p>
          When it's skipped, every hook after it moves up one place. The next hook opens the wrong drawer and gets the wrong value. Your
          screen shows nonsense, or React stops with an error.
        </p>
        <IfBugFigure />
        <p>
          The fix is easy. Always call the hook. Put the <code className="inline">if</code> somewhere else: in what you show, or inside the
          effect's function (for <code className="inline">useEffect</code>).
        </p>
        <Callout type="gotcha">
          Loops and early <code className="inline">return</code>s cause the same problem. Anything that can skip a hook, or add an extra one,
          shifts the drawers.
        </Callout>
        <OneLine>Never skip a hook. Skip what you show instead.</OneLine>
      </Section>

      <Section id="rules" title="4. The two rules">
        <p>Everything above boils down to two short rules. Here they are as a checklist:</p>
        <RulesDiagram />
        <p>
          Rule 1 keeps the order the same. Rule 2 makes sure hooks only run where React has a cabinet ready: inside a component, or inside your
          own hook that a component calls.
        </p>
        <FineOrBroken />
        <Callout type="tip">
          You don't have to check this by eye. A free code checker (the React hooks plugin for ESLint) warns you, and most React starter
          projects already include it.
        </Callout>
        <OneLine>Hooks go at the top, and only in components or your own hooks.</OneLine>
      </Section>

      <Section id="custom" title="5. Make your own hooks">
        <p>
          You can bundle hooks into your own function. It's called a <strong>custom hook</strong>. Its name must start with{" "}
          <code className="inline">use</code>, like <code className="inline">useToggle</code>.
        </p>
        <p>
          Think of it as a recipe card. Many components can use the same recipe. But each component cooks its own meal: it gets its own drawers
          and its own values.
        </p>
        <RecipeCardDiagram />
        <CustomHookDemo />
        <p>Here is the whole recipe. It's just a function that calls a hook and returns what you need:</p>
        <CodeBlock
          label="useToggle.js"
          highlight={[1, 2]}
          code={`function useToggle(start = false) {
  const [on, setOn] = useState(start);
  const flip = () => setOn(!on);
  return [on, flip];
}

const [light, flipLight] = useToggle(); // in LightSwitch
const [open, flipMenu] = useToggle();   // in Menu`}
        />
        <Callout type="key">
          A custom hook shares the <em>recipe</em>, not the <em>values</em>. To share the same value between components, lift the state up or
          use context.
        </Callout>
        <OneLine>A custom hook is a reusable recipe. Each user gets its own drawers.</OneLine>
      </Section>

      <Summary
        title="Remember"
        items={[
          { term: "Drawers", def: "React keeps each hook's value in a numbered drawer, matched by order." },
          { term: "Same order", def: "Hooks must run in the same order every render, or values get mixed up." },
          { term: "Rule 1", def: "Call hooks at the top. Never inside an if, a loop, or after an early return." },
          { term: "Rule 2", def: "Call hooks only in components or in your own useSomething hooks." },
          { term: "The fix", def: "Always call the hook. Put the if in what you show, or inside the effect." },
          { term: "Custom hook", def: "A reusable recipe. Every component that uses it gets its own values." },
        ]}
      />
    </>
  );
}
