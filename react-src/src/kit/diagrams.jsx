import React, { useEffect, useId, useRef, useState } from "react";

/*
 * Picture-style diagrams: boxes, arrows, trees and flowcharts.
 * Colours come from tones: blue | green | orange | red | purple | pink | gray.
 */

/* ---------- Frame ---------- */

/** A frame for a picture diagram (not interactive). Use Figure from the kit for interactive ones. */
export function Diagram({ title, caption, children, number }) {
  return (
    <figure className="diagram">
      {title && (
        <div className="diagram-head">
          <span className="badge badge-diagram">Diagram</span>
          {number && <span className="figure-num">Fig. {number}</span>}
          <span>{title}</span>
        </div>
      )}
      <div className="diagram-body">{children}</div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/* ---------- Free-form SVG pictures ---------- */

/**
 * An SVG drawing area. Coordinates are in "drawing units"; it scales to fit the width.
 * <Canvas width={600} height={260}> … <Box/> <Arrow/> … </Canvas>
 */
export function Canvas({ width = 600, height = 300, children, maxWidth }) {
  const ref = useRef(null);
  const hint = useOverflowHint(ref);
  return (
    <>
      <svg ref={ref} className="canvas" viewBox={`0 0 ${width} ${height}`} style={{ maxWidth: maxWidth ?? width, "--cw": width }} role="img">
        {children}
      </svg>
      {hint}
    </>
  );
}

/** Shows "swipe to see more" when a picture is wider than its frame (phones). */
function useOverflowHint(ref) {
  const [overflowing, setOverflowing] = useState(false);
  useEffect(() => {
    const svg = ref.current;
    const frame = svg?.parentElement;
    if (!frame || typeof ResizeObserver === "undefined") return;
    const check = () => setOverflowing(frame.scrollWidth > frame.clientWidth + 4);
    const ro = new ResizeObserver(check);
    ro.observe(frame);
    check();
    return () => ro.disconnect();
  }, [ref]);
  return overflowing ? <div className="swipe-hint">👉 Swipe sideways to see the whole picture</div> : null;
}

/**
 * A rounded box with a title and an optional small line underneath.
 * x, y = top-left corner. `icon` is an emoji shown before the title.
 * `active` makes it glow; `dim` fades it; `dashed` draws a dashed border.
 */
export function Box({ x, y, w = 140, h = 56, tone = "blue", title, sub, icon, active, dim, dashed, onClick, mono, rx = 12 }) {
  const cx = x + w / 2;
  const hasSub = sub !== undefined && sub !== null && sub !== "";
  return (
    <g
      className={`d-node ${active ? "is-active" : ""} ${dim ? "is-dim" : ""} ${onClick ? "is-clickable" : ""}`}
      onClick={onClick}
      style={{ "--tone": `var(--c-${tone})`, "--tone-soft": `var(--c-${tone}-soft)` }}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => (e.key === "Enter" || e.key === " ") && onClick(e) : undefined}
    >
      <rect x={x} y={y} width={w} height={h} rx={rx} className="d-node-rect" strokeDasharray={dashed ? "6 5" : undefined} />
      <text x={cx} y={y + h / 2 + (hasSub ? -4 : 5)} textAnchor="middle" className={`d-node-title ${mono ? "mono" : ""}`}>
        {icon ? `${icon} ` : ""}
        {title}
      </text>
      {hasSub && (
        <text x={cx} y={y + h / 2 + 14} textAnchor="middle" className="d-node-sub">
          {sub}
        </text>
      )}
    </g>
  );
}

/** Plain text placed anywhere on a Canvas. */
export function Label({ x, y, children, tone, size = 13, anchor = "middle", weight = 500, italic }) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={size}
      fontWeight={weight}
      fontStyle={italic ? "italic" : undefined}
      style={{ fill: tone ? `var(--c-${tone})` : "var(--text-soft)" }}
    >
      {children}
    </text>
  );
}

/**
 * An arrow between two points. from/to are [x, y].
 * `curve` bends it (positive or negative number). `label` sits at the middle.
 * `animated` sends a moving dot along the arrow (great for "data flows here").
 */
export function Arrow({ from, to, tone = "gray", label, curve = 0, dashed, animated, width = 2, labelOffset = -8, dur = 1.6 }) {
  const id = useId().replace(/:/g, "");
  const [x1, y1] = from;
  const [x2, y2] = to;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  // Bend perpendicular to the line.
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx + (-dy / len) * curve;
  const cy = my + (dx / len) * curve;
  const d = curve ? `M${x1},${y1} Q${cx},${cy} ${x2},${y2}` : `M${x1},${y1} L${x2},${y2}`;
  const lx = curve ? (mx + cx) / 2 : mx;
  const ly = curve ? (my + cy) / 2 : my;
  return (
    <g>
      <path
        id={id}
        d={d}
        fill="none"
        stroke={`var(--c-${tone})`}
        strokeWidth={width}
        strokeDasharray={dashed ? "6 5" : undefined}
        markerEnd={`url(#arrow-${tone})`}
        className={dashed && animated ? "d-march" : undefined}
      />
      {animated && (
        <circle r="5" fill={`var(--c-${tone})`}>
          <animateMotion dur={`${dur}s`} repeatCount="indefinite">
            <mpath href={`#${id}`} />
          </animateMotion>
        </circle>
      )}
      {label && (
        <text x={lx} y={ly + labelOffset} textAnchor="middle" className="d-arrow-label" style={{ fill: `var(--c-${tone})` }}>
          {label}
        </text>
      )}
    </g>
  );
}

/* ---------- Tree diagram ---------- */

/**
 * Draws a tree of boxes joined by lines, laid out automatically.
 * data: { id, label, sub?, tone?, icon?, children?: [...] }
 * highlight: ids to glow · dim: ids to fade · onSelect(id): makes nodes clickable
 * flows: [{ from: id, to: id, tone, label }] draws animated arrows between any two nodes (e.g. data going down).
 */
export function Tree({ data, highlight = [], dim = [], onSelect, flows = [], nodeW = 120, nodeH = 48, gapX = 20, gapY = 54, maxWidth }) {
  const svgRef = useRef(null);
  const hint = useOverflowHint(svgRef);
  const nodes = [];
  const edges = [];
  let leaf = 0;
  function place(n, depth, parent) {
    const kids = n.children ?? [];
    let x;
    if (!kids.length) {
      x = leaf * (nodeW + gapX);
      leaf += 1;
    } else {
      const xs = kids.map((k) => place(k, depth + 1, n));
      x = (xs[0] + xs[xs.length - 1]) / 2;
    }
    const y = depth * (nodeH + gapY);
    nodes.push({ ...n, x, y });
    if (parent) edges.push({ from: parent.id, to: n.id });
    return x;
  }
  place(data, 0, null);
  const pos = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const pad = 10;
  const width = leaf * (nodeW + gapX) - gapX + pad * 2;
  const height = Math.max(...nodes.map((n) => n.y)) + nodeH + pad * 2;

  return (
    <>
    <svg ref={svgRef} className="canvas" viewBox={`${-pad} ${-pad} ${width} ${height}`} style={{ maxWidth: maxWidth ?? width, "--cw": width }} role="img">
      {edges.map((e) => {
        const a = pos[e.from];
        const b = pos[e.to];
        const x1 = a.x + nodeW / 2;
        const y1 = a.y + nodeH;
        const x2 = b.x + nodeW / 2;
        const y2 = b.y;
        const my = (y1 + y2) / 2;
        const faded = dim.includes(e.to);
        return (
          <path
            key={`${e.from}-${e.to}`}
            d={`M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`}
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth="2"
            opacity={faded ? 0.35 : 1}
          />
        );
      })}
      {nodes.map((n) => (
        <Box
          key={n.id}
          x={n.x}
          y={n.y}
          w={nodeW}
          h={nodeH}
          tone={n.tone ?? "blue"}
          title={n.label}
          sub={n.sub}
          icon={n.icon}
          active={highlight.includes(n.id)}
          dim={dim.includes(n.id)}
          dashed={n.dashed}
          onClick={onSelect ? () => onSelect(n.id) : undefined}
        />
      ))}
      {flows.map((f, i) => {
        const a = pos[f.from];
        const b = pos[f.to];
        if (!a || !b) return null;
        const down = b.y > a.y;
        const from = [a.x + nodeW / 2 + (f.offset ?? 0), down ? a.y + nodeH : a.y];
        const to = [b.x + nodeW / 2 + (f.offset ?? 0), down ? b.y - 2 : b.y + nodeH + 2];
        return <Arrow key={i} from={from} to={to} tone={f.tone ?? "orange"} label={f.label} curve={f.curve ?? 0} animated dashed />;
      })}
    </svg>
    {hint}
    </>
  );
}

/* ---------- Flowchart ---------- */

/**
 * Steps in a row joined by arrows (stacks vertically on phones).
 * steps: [{ icon, title, text, tone }] · active: index to highlight (optional)
 * onStep(i): makes the steps clickable.
 */
export function Flow({ steps, active, onStep }) {
  return (
    <div className="flow">
      {steps.map((s, i) => (
        <React.Fragment key={i}>
          <div
            className={`flow-step tone-${s.tone ?? "blue"} ${active === i ? "is-active" : ""} ${active !== undefined && active !== i ? "is-dim" : ""} ${onStep ? "is-clickable" : ""}`}
            onClick={onStep ? () => onStep(i) : undefined}
            role={onStep ? "button" : undefined}
            tabIndex={onStep ? 0 : undefined}
          >
            {s.icon && <div className="flow-icon">{s.icon}</div>}
            <div className="flow-title">{s.title}</div>
            {s.text && <div className="flow-text">{s.text}</div>}
          </div>
          {i < steps.length - 1 && (
            <div className={`flow-arrow ${active !== undefined && i < active ? "is-lit" : ""}`} aria-hidden="true">
              <span>→</span>
            </div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

/* ---------- Picture helpers ---------- */

/** "This is like that": an everyday picture next to the React idea. */
export function Analogy({ items }) {
  return (
    <div className="analogy">
      {items.map((it, i) => (
        <div key={i} className="analogy-row">
          <div className="analogy-side">
            <span className="analogy-emoji">{it.emoji}</span>
            <span>{it.real}</span>
          </div>
          <span className="analogy-eq">=</span>
          <div className="analogy-side react">
            <span>{it.react}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

/** A big "In one line:" takeaway. */
export function OneLine({ children }) {
  return (
    <div className="one-line">
      <span className="one-line-tag">In one line</span>
      <span>{children}</span>
    </div>
  );
}

/** A tiny glossary: words explained in plain English. items: [{ word, means }] */
export function Words({ items }) {
  return (
    <div className="words">
      <div className="words-title">📖 New words</div>
      {items.map((it) => (
        <div key={it.word} className="words-row">
          <strong>{it.word}</strong>
          <span>{it.means}</span>
        </div>
      ))}
    </div>
  );
}
