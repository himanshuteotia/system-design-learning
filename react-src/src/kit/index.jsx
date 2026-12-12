import React, { useEffect, useRef, useState } from "react";

export { default as CodeBlock, Code } from "./CodeBlock";
export { default as Quiz } from "./Quiz";
export { Diagram, Canvas, Box, Label, Arrow, Tree, Flow, Analogy, OneLine, Words } from "./diagrams";

/* ---------- Text structure ---------- */

/** A top-level notes section. Shows up in the "On this page" outline. */
export function Section({ id, title, children }) {
  return (
    <section className="note-section">
      <h2 id={id} data-outline={title}>
        <span
          className="anchor"
          aria-hidden="true"
          onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })}
        >
          #
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function Sub({ children }) {
  return <h3 className="note-sub">{children}</h3>;
}

const CALLOUTS = {
  key: { icon: "🔑", label: "Key idea" },
  tip: { icon: "💡", label: "Tip" },
  gotcha: { icon: "⚠️", label: "Gotcha" },
  analogy: { icon: "🧠", label: "Analogy" },
  info: { icon: "ℹ️", label: "Note" },
};

/** Coloured side-note. type: key | tip | gotcha | analogy | info */
export function Callout({ type = "info", title, children }) {
  const c = CALLOUTS[type];
  return (
    <aside className={`callout callout-${type}`}>
      <div className="callout-title">
        <span aria-hidden="true">{c.icon}</span> {title ?? c.label}
      </div>
      <div className="callout-body">{children}</div>
    </aside>
  );
}

/** Inline glossary term with a hover/focus definition. */
export function Term({ def, children }) {
  return (
    <span className="term" tabIndex={0}>
      {children}
      <span className="term-pop" role="tooltip">
        {def}
      </span>
    </span>
  );
}

/** End-of-chapter cheat sheet. items: [{ term, def }] */
export function Summary({ items, title = "Cheat sheet" }) {
  return (
    <div className="summary">
      <div className="summary-title">📌 {title}</div>
      <dl>
        {items.map((it) => (
          <div key={it.term} className="summary-row">
            <dt>{it.term}</dt>
            <dd>{it.def}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Two side-by-side columns, e.g. "❌ Don't" vs "✅ Do". */
export function Compare({ left, right, leftTitle, rightTitle, leftTone = "bad", rightTone = "good" }) {
  return (
    <div className="compare">
      <div className={`compare-col tone-${leftTone}`}>
        <div className="compare-title">{leftTitle}</div>
        {left}
      </div>
      <div className={`compare-col tone-${rightTone}`}>
        <div className="compare-title">{rightTitle}</div>
        {right}
      </div>
    </div>
  );
}

/* ---------- Interactive figure frame ---------- */

/**
 * Frame for an interactive diagram.
 * Pass `onReset` to show a reset button; `controls` render in the toolbar row.
 */
export function Figure({ title, caption, controls, onReset, children, number }) {
  return (
    <figure className="figure">
      <div className="figure-head">
        <div className="figure-title">
          <span className="badge">Interactive</span>
          {number && <span className="figure-num">Fig. {number}</span>}
          <span>{title}</span>
        </div>
        {onReset && (
          <button className="btn ghost small" onClick={onReset} title="Reset this diagram">
            ↺ Reset
          </button>
        )}
      </div>
      {controls && <div className="figure-controls">{controls}</div>}
      <div className="figure-body">{children}</div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/* ---------- Controls ---------- */

export function Btn({ variant = "default", small, className = "", ...props }) {
  return <button className={`btn ${variant} ${small ? "small" : ""} ${className}`} {...props} />;
}

/** Pill-style option group. options: [{ value, label }] or strings. */
export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {label && <span className="seg-label">{label}</span>}
      {options.map((o) => {
        const opt = typeof o === "string" ? { value: o, label: o } : o;
        return (
          <button
            key={String(opt.value)}
            role="radio"
            aria-checked={value === opt.value}
            className={value === opt.value ? "active" : ""}
            onClick={() => onChange(opt.value)}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function Switch({ checked, onChange, label }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch-track" aria-hidden="true">
        <span className="switch-thumb" />
      </span>
      {label}
    </label>
  );
}

export function Slider({ value, onChange, min = 0, max = 10, step = 1, label }) {
  return (
    <label className="slider">
      {label && <span>{label}</span>}
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <output>{value}</output>
    </label>
  );
}

/* ---------- Step-through animations ---------- */

/** Step through `total` stages manually or with autoplay. */
export function useStepper(total, { interval = 1200 } = {}) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    if (step >= total - 1) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setStep((s) => s + 1), interval);
    return () => clearTimeout(id);
  }, [playing, step, total, interval]);
  return {
    step,
    setStep,
    playing,
    next: () => setStep((s) => Math.min(total - 1, s + 1)),
    prev: () => setStep((s) => Math.max(0, s - 1)),
    reset: () => {
      setPlaying(false);
      setStep(0);
    },
    play: () => {
      if (step >= total - 1) setStep(0);
      setPlaying(true);
    },
    pause: () => setPlaying(false),
  };
}

/** Prev / play / next buttons plus a dot progress indicator for useStepper. */
export function StepControls({ stepper, total, labels }) {
  const { step, setStep, playing, next, prev, play, pause } = stepper;
  return (
    <div className="step-controls">
      <Btn small onClick={prev} disabled={step === 0}>
        ← Back
      </Btn>
      <Btn small variant="primary" onClick={playing ? pause : play}>
        {playing ? "❚❚ Pause" : step >= total - 1 ? "↺ Replay" : "▶ Play"}
      </Btn>
      <Btn small onClick={next} disabled={step >= total - 1}>
        Next →
      </Btn>
      <div className="step-dots">
        {Array.from({ length: total }, (_, i) => (
          <button
            key={i}
            className={`step-dot ${i === step ? "current" : i < step ? "done" : ""}`}
            onClick={() => setStep(i)}
            title={labels?.[i] ?? `Step ${i + 1}`}
            aria-label={labels?.[i] ?? `Step ${i + 1}`}
          />
        ))}
      </div>
      {labels?.[step] && <span className="step-label">{labels[step]}</span>}
    </div>
  );
}

/* ---------- Re-render visualisation ---------- */

/**
 * Wraps content in a box that flashes every time `trigger` changes.
 * Use it to show "this component re-rendered".
 */
export function Flash({ trigger, color = "orange", className = "", children, as: Tag = "div", ...rest }) {
  const [n, setN] = useState(0);
  const prev = useRef(trigger);
  useEffect(() => {
    if (Object.is(prev.current, trigger)) return;
    prev.current = trigger;
    setN((x) => x + 1);
  }, [trigger]);
  return (
    <Tag className={`flash-host ${className}`} {...rest}>
      {n > 0 && <span key={n} className={`flash-ring flash-${color}`} aria-hidden="true" />}
      {children}
    </Tag>
  );
}

/** Counts how many times the calling component has rendered. */
export function useRenderCount() {
  const count = useRef(0);
  count.current += 1;
  return count.current;
}

/** Small labelled pill, e.g. <Pill tone="green">state</Pill>. tone: blue|green|orange|red|purple|pink|gray */
export function Pill({ tone = "gray", children }) {
  return <span className={`pill tone-${tone}`}>{children}</span>;
}

/**
 * Global SVG arrowhead markers, rendered once by the app shell.
 * Any diagram can use markerEnd="url(#arrow-blue)" (blue|green|orange|red|purple|pink|gray).
 */
export function ArrowDefs() {
  const tones = ["blue", "green", "orange", "red", "purple", "pink", "gray"];
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
    <defs>
      {tones.map((t) => (
        <marker key={t} id={`arrow-${t}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={`var(--c-${t})`} />
        </marker>
      ))}
    </defs>
    </svg>
  );
}
