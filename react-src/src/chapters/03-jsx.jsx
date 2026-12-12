import React, { useState } from "react";
import {
  Section,
  Callout,
  Summary,
  Figure,
  Btn,
  Segmented,
  Pill,
  CodeBlock,
  useStepper,
  StepControls,
  Diagram,
  Canvas,
  Box,
  Label,
  Arrow,
  Flow,
  Analogy,
  OneLine,
  Words,
} from "../kit";

/* ------------------------------------------------------------------ */
/* Diagram 3.1: HTML + JavaScript = JSX                                */
/* ------------------------------------------------------------------ */

function MixDiagram() {
  return (
    <Diagram
      number="3.1"
      title="JSX = HTML-style tags + JavaScript"
      caption="JSX looks like HTML, so it is easy to read. But it lives inside JavaScript, so you can use names, maths and logic in it."
    >
      <Canvas width={600} height={200}>
        <Box x={20} y={16} w={210} h={62} tone="gray" icon="🧱" title="HTML" sub="tags like <h1> and <p>" />
        <Box x={20} y={122} w={210} h={62} tone="orange" icon="⚙️" title="JavaScript" sub="names, maths, logic" />
        <Arrow from={[230, 47]} to={[346, 88]} tone="gray" label="looks like" curve={-10} labelOffset={-16} animated />
        <Arrow from={[230, 153]} to={[346, 112]} tone="orange" label="really is" curve={10} labelOffset={22} animated />
        <Box x={350} y={60} w={230} h={80} tone="purple" icon="✨" title="JSX" sub="the best of both" active />
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3.2: from JSX to the screen                                  */
/* ------------------------------------------------------------------ */

const PIPE_STEPS = [
  { icon: "✍️", title: "You write JSX", text: "The HTML-style code in your file.", tone: "purple" },
  { icon: "🔧", title: "Turned into JavaScript", text: "A tool rewrites it as normal JavaScript before the browser runs it.", tone: "orange" },
  { icon: "📝", title: "A plain object", text: "That code makes a small note: a description of what to show.", tone: "blue" },
  { icon: "🖥️", title: "Shown on screen", text: "React reads the note and builds the real thing.", tone: "green" },
];

const PIPE_CODE = [
  { label: "What you write (JSX)", code: `<h1 className="title">Hi, Ada</h1>` },
  { label: "What the tool turns it into (roughly)", code: `jsx("h1", { className: "title", children: "Hi, Ada" })` },
  {
    label: "What that makes: a plain object (simplified)",
    code: `{
  type: "h1",
  props: { className: "title", children: "Hi, Ada" }
}`,
  },
];

function PipelineDemo() {
  const stepper = useStepper(PIPE_STEPS.length, { interval: 1600 });
  const s = stepper.step;
  return (
    <Figure
      number="3.2"
      title="From JSX to the screen"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={PIPE_STEPS.length} />}
      caption="Press Play, or click a step. Watch the same heading change shape at each step. You only write step 1. The rest happens for you."
    >
      <div className="d-col" style={{ gap: 16 }}>
        <Flow steps={PIPE_STEPS} active={s} onStep={stepper.setStep} />
        <div key={s} className="fade-in">
          {s < 3 ? (
            <CodeBlock label={PIPE_CODE[s].label} code={PIPE_CODE[s].code} />
          ) : (
            <div className="ch03-browser">
              <div className="ch03-browser-bar">
                <span /> <span /> <span />
              </div>
              <h1 className="ch03-browser-h1">Hi, Ada</h1>
            </div>
          )}
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Diagram 3.3: curly braces are a window                              */
/* ------------------------------------------------------------------ */

function WindowDiagram() {
  return (
    <Diagram
      number="3.3"
      title="Curly braces are a window into JavaScript"
      caption="Most of the line is plain text and tags. The { } part is a window. React looks through it, finds the value of name (“Ada”), and puts it in its place."
    >
      <Canvas width={600} height={280}>
        <Label x={20} y={18} anchor="start" size={12} weight={800} tone="purple">JSX (tags and text)</Label>
        <rect x={20} y={28} width={560} height={70} rx={14} fill="var(--c-purple-soft)" stroke="var(--c-purple)" strokeWidth="2" />
        <text x={70} y={72} fontFamily="var(--mono)" fontSize={22} style={{ fill: "var(--text)" }}>{"<h1>Hello, "}</text>
        <rect x={222} y={40} width={110} height={46} rx={10} fill="var(--bg-elev)" stroke="var(--c-blue)" strokeWidth="3" />
        <line x1={277} y1={40} x2={277} y2={86} stroke="var(--c-blue)" strokeWidth="1.5" opacity="0.4" />
        <line x1={222} y1={63} x2={332} y2={63} stroke="var(--c-blue)" strokeWidth="1.5" opacity="0.4" />
        <text x={236} y={72} fontFamily="var(--mono)" fontSize={22} fontWeight={800} style={{ fill: "var(--c-blue)" }}>{"{name}"}</text>
        <text x={342} y={72} fontFamily="var(--mono)" fontSize={22} style={{ fill: "var(--text)" }}>{"!</h1>"}</text>
        <Label x={277} y={20} size={12} weight={700} tone="blue">🪟 the window</Label>

        <Arrow from={[262, 100]} to={[170, 194]} tone="blue" label="look inside" curve={-10} animated />
        <Box x={30} y={198} w={240} h={66} tone="orange" icon="⚙️" title={'name = "Ada"'} sub="JavaScript world" mono />
        <Arrow from={[270, 231]} to={[376, 231]} tone="green" label="gives back" animated />
        <Box x={380} y={198} w={200} h={66} tone="green" icon="🖥️" title="Hello, Ada!" sub="what you see" />
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3.4: try the braces                                          */
/* ------------------------------------------------------------------ */

const EXPRS = [
  { value: "name", label: "{name}", code: "{name}", run: (n) => n },
  { value: "upper", label: "{name.toUpperCase()}", code: "{name.toUpperCase()}", run: (n) => n.toUpperCase() },
  { value: "maths", label: "{2 + 2}", code: "{2 + 2}", run: () => 4 },
  { value: "plain", label: "no braces", code: "name", run: () => "name", plain: true },
];

function BracesDemo() {
  const [name, setName] = useState("Ada");
  const [pick, setPick] = useState("name");
  const expr = EXPRS.find((e) => e.value === pick);
  const result = String(expr.run(name));
  return (
    <Figure
      number="3.4"
      title="Try it: look through the window"
      onReset={() => {
        setName("Ada");
        setPick("name");
      }}
      controls={
        <>
          <label className="d-row" style={{ gap: 8, fontSize: 14 }}>
            name =
            <input className="ch03-input" value={name} maxLength={14} onChange={(e) => setName(e.target.value)} aria-label="name" />
          </label>
          <Segmented value={pick} onChange={setPick} options={EXPRS.map(({ value, label }) => ({ value, label }))} />
        </>
      }
      caption="Type a name, then pick what goes inside the braces. Try “no braces”: without the window, React just shows the word “name” as plain text."
    >
      <div className="ch03-try">
        <div className="ch03-line">
          <span>{"<h1>Hello, "}</span>
          <span className={expr.plain ? "ch03-plain" : "ch03-window"}>{expr.code}</span>
          <span>{"!</h1>"}</span>
        </div>
        <div className="ch03-down" aria-hidden="true">↓</div>
        <div className={`ch03-out ${expr.plain ? "is-bad" : ""}`} key={pick + name}>
          <span className="fade-in">Hello, {result}!</span>
        </div>
        <div className="d-row" style={{ justifyContent: "center" }}>
          {expr.plain ? <Pill tone="red">no window: plain text</Pill> : <Pill tone="blue">JavaScript worked it out: {result || "(empty)"}</Pill>}
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Diagram 3.5: the rules checklist                                    */
/* ------------------------------------------------------------------ */

const RULES = [
  { icon: "📦", rule: "Return one parent box", bad: "<h1/>  <p/>", good: "<><h1/> <p/></>" },
  { icon: "🏷️", rule: "Use className, not class", bad: '<p class="note">', good: '<p className="note">' },
  { icon: "🔒", rule: "Close every tag", bad: '<img src="cat.png">', good: '<img src="cat.png" />' },
  { icon: "🐫", rule: "camelCase names", bad: "onclick={go}", good: "onClick={go}" },
  { icon: "🪟", rule: "JavaScript goes in { }", bad: "<p>Hi name</p>", good: "<p>Hi {name}</p>" },
];

function RulesDiagram() {
  return (
    <Diagram
      number="3.5"
      title="Five JSX rules: wrong vs right"
      caption="Red is what people often write by mistake (it's how HTML works). Green is the JSX way."
    >
      <div className="ch03-rules">
        {RULES.map((r, i) => (
          <div key={r.rule} className="ch03-rule">
            <div className="ch03-rule-name">
              <span className="ch03-rule-icon">{r.icon}</span>
              <span>
                <span className="ch03-rule-num">{i + 1}</span> {r.rule}
              </span>
            </div>
            <code className="ch03-rchip is-bad">❌ {r.bad}</code>
            <code className="ch03-rchip is-good">✅ {r.good}</code>
          </div>
        ))}
      </div>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Diagram 3.6: one parent box                                         */
/* ------------------------------------------------------------------ */

function OneBoxDiagram() {
  return (
    <Diagram
      number="3.6"
      title="Rule 1 as a picture: one parent box"
      caption="A component can only hand back one thing. Put your tags inside one wrapper. The empty tag <> </> is an invisible box: it holds things but shows nothing itself."
    >
      <Canvas width={600} height={230}>
        <Label x={145} y={18} size={14} weight={800} tone="red">❌ Two loose boxes</Label>
        <Box x={20} y={50} w={115} h={50} tone="red" title="<h1>" mono />
        <Box x={155} y={50} w={115} h={50} tone="red" title="<p>" mono />
        <Arrow from={[145, 190]} to={[80, 106]} tone="red" dashed />
        <Arrow from={[145, 190]} to={[212, 106]} tone="red" dashed />
        <Label x={145} y={212} size={13} weight={700} tone="red">return: which one? 🤔</Label>

        <line x1={300} y1={14} x2={300} y2={220} stroke="var(--border)" strokeDasharray="4 6" />

        <Label x={455} y={18} size={14} weight={800} tone="green">✅ One box holds both</Label>
        <rect x={325} y={32} width={260} height={92} rx={14} fill="var(--c-green-soft)" stroke="var(--c-green)" strokeWidth="2.5" strokeDasharray="7 5" />
        <Label x={337} y={50} anchor="start" size={12} weight={800} tone="green">{"<> … </>"}</Label>
        <Box x={340} y={60} w={110} h={50} tone="blue" title="<h1>" mono />
        <Box x={460} y={60} w={110} h={50} tone="blue" title="<p>" mono />
        <Arrow from={[455, 190]} to={[455, 128]} tone="green" animated />
        <Label x={455} y={212} size={13} weight={700} tone="green">return: this one box 👍</Label>
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3.7: spot the mistake                                        */
/* ------------------------------------------------------------------ */

const SNIPPETS = [
  { code: '<div class="box">Hi</div>', ok: false, why: "It breaks rule 2: in JSX you write className, not class. React shows a warning." },
  { code: '<img src="dog.png" />', ok: true, why: "It is fine: the tag is closed with />." },
  { code: "<button onclick={save}>Save</button>", ok: false, why: "It breaks rule 4: write onClick with a capital C. With onclick, the button does nothing." },
  { code: "<p>You have {count} messages</p>", ok: true, why: "It is fine: count is inside the { } window." },
];

function SpotDemo() {
  const [answers, setAnswers] = useState({});
  const score = SNIPPETS.filter((s, i) => answers[i] !== undefined && answers[i] === s.ok).length;
  const done = Object.keys(answers).length;
  return (
    <Figure
      number="3.7"
      title="Try it: spot the mistake"
      onReset={() => setAnswers({})}
      caption="For each line, decide: is it fine, or does it break a rule? You'll see why straight away."
    >
      <div className="d-col">
        {SNIPPETS.map((s, i) => {
          const a = answers[i];
          const answered = a !== undefined;
          const right = answered && a === s.ok;
          return (
            <div key={s.code} className={`ch03-spot ${answered ? (right ? "is-right" : "is-wrong") : ""}`}>
              <code className="ch03-spot-code">{s.code}</code>
              <div className="d-row" style={{ gap: 8 }}>
                <Btn small onClick={() => setAnswers((prev) => ({ ...prev, [i]: true }))} disabled={answered}>
                  👍 Fine
                </Btn>
                <Btn small onClick={() => setAnswers((prev) => ({ ...prev, [i]: false }))} disabled={answered}>
                  🐞 Breaks a rule
                </Btn>
              </div>
              {answered && (
                <div className="ch03-spot-why fade-in">
                  {right ? "✅ Yes. " : "❌ Not quite. "}
                  {s.why}
                </div>
              )}
            </div>
          );
        })}
        {done === SNIPPETS.length && (
          <div className="fade-in" style={{ fontWeight: 700 }}>
            You got {score} of {SNIPPETS.length} right. {score === SNIPPETS.length ? "🎉" : "Press Reset to try again."}
          </div>
        )}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Chapter                                                             */
/* ------------------------------------------------------------------ */

export const quiz = [
  {
    question: "What do curly braces { } do in JSX?",
    options: ["Make text bold", "Open a window into JavaScript, so you can use values like name", "Start a comment", "Close a tag"],
    answer: 1,
    explain: "Anything inside { } is JavaScript. React works out its value and shows it.",
  },
  {
    question: "How do you give an element a CSS class in JSX?",
    options: ['class="note"', 'className="note"', 'css="note"', 'style="note"'],
    answer: 1,
    explain: "In JSX you write className. The word class already means something else in JavaScript.",
  },
  {
    question: "Before anything is shown, your JSX becomes…",
    options: ["A picture file", "A plain object: a description that React reads", "A web page on a server", "A database row"],
    answer: 1,
    explain: "JSX turns into JavaScript, which makes a small description (a plain object). React reads it and builds the screen.",
  },
];

export default function Jsx() {
  return (
    <>
      <p className="lead">
        In React you write your screen with tags that look like HTML. This is called <strong>JSX</strong>. In this chapter you'll see what JSX
        really is, how to put JavaScript inside it, and the few simple rules it follows.
      </p>

      <Words
        items={[
          { word: "JSX", means: "HTML-style tags written inside JavaScript. It's how you describe what a component shows." },
          { word: "Tag", means: "A label in angle brackets, like <h1> or <Card />. It says what kind of thing to show." },
          { word: "Curly braces", means: "The { } signs. Inside them you can write JavaScript." },
          { word: "Plain object", means: "A small bundle of labelled information, like { type: \"h1\" }." },
        ]}
      />

      <Section id="what" title="1. JSX looks like HTML, but it's JavaScript">
        <p>JSX looks just like HTML. You can read it even if you've never seen React.</p>
        <p>
          But it lives inside a JavaScript file. That means you can mix in JavaScript things, like a name stored in a variable (a named box that holds a value).
        </p>
        <MixDiagram />
        <CodeBlock
          label="Hello.jsx"
          highlight={[3]}
          code={`function Hello() {
  const name = "Ada";
  return <h1>Hello, {name}!</h1>;
}`}
        />
        <OneLine>JSX is HTML-style tags that live inside JavaScript.</OneLine>
      </Section>

      <Section id="journey" title="2. From JSX to the screen">
        <p>Browsers don't understand JSX. So before your app runs, a tool quietly turns it into normal JavaScript.</p>
        <p>
          When that JavaScript runs, it makes a <strong>plain object</strong>: a small note that describes what to show. React reads the note and
          builds the real heading on the screen.
        </p>
        <PipelineDemo />
        <Analogy
          items={[
            { emoji: "✍️", real: "Writing your order", react: "Writing JSX" },
            { emoji: "🧾", real: "The order ticket", react: "The plain object (a description)" },
            { emoji: "👩‍🍳", real: "The kitchen cooks it", react: "React builds the screen" },
          ]}
        />
        <Callout type="tip">You never write the object yourself. Just write JSX. It's only useful to know the note exists.</Callout>
        <OneLine>JSX → JavaScript → a description → React shows it.</OneLine>
      </Section>

      <Section id="braces" title="3. Curly braces: a window into JavaScript">
        <p>Most of your JSX is fixed text and tags. But often you want to show something that changes, like a person's name.</p>
        <p>
          That's what curly braces are for. Think of <code className="inline">{"{ }"}</code> as a <strong>window</strong>. Through it, React looks
          into JavaScript, gets the value, and puts it on the screen.
        </p>
        <WindowDiagram />
        <BracesDemo />
        <Callout type="key">
          Inside the braces, put anything that gives back a value: a name like <code className="inline">name</code>, maths like{" "}
          <code className="inline">2 + 2</code>, or <code className="inline">name.toUpperCase()</code>.
        </Callout>
        <OneLine>{"Text outside { } is shown as-is. Inside { } is JavaScript."}</OneLine>
      </Section>

      <Section id="rules" title="4. Five simple rules">
        <p>JSX is close to HTML, but not the same. There are a few small differences. Learn these five and you'll avoid most mistakes.</p>
        <RulesDiagram />
        <p>Rule 1 surprises people the most, so here it is as a picture:</p>
        <OneBoxDiagram />
        <CodeBlock
          label="Profile.jsx"
          highlight={[3, 6]}
          code={`function Profile() {
  return (
    <>
      <h1>Ada</h1>
      <p>Loves maths</p>
    </>
  );
}`}
        />
        <SpotDemo />
        <OneLine>One parent box, className, close every tag, camelCase, and {"{ }"} for JavaScript.</OneLine>
      </Section>

      <Summary
        title="Remember"
        items={[
          { term: "JSX", def: "HTML-style tags inside JavaScript. It describes what to show." },
          { term: "Behind the scenes", def: "JSX becomes JavaScript, which makes a plain object. React reads it and draws the screen." },
          { term: "{ }", def: "A window into JavaScript. Put names, maths or other values inside." },
          { term: "One parent", def: "Return one box. Use <> </> if you don't want an extra box on the page." },
          { term: "Small differences", def: "className not class, close every tag, onClick not onclick." },
        ]}
      />
    </>
  );
}
