import React from "react";

const TOKEN = new RegExp(
  [
    String.raw`(\/\/[^\n]*|\/\*[\s\S]*?\*\/|\{\/\*[\s\S]*?\*\/\})`, // comment
    String.raw`("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|` + "`(?:[^`\\\\]|\\\\.)*`)", // string
    String.raw`(<\/?[A-Za-z][\w.]*|\/?>)`, // jsx tag
    String.raw`\b(const|let|var|function|return|if|else|import|from|export|default|new|true|false|null|undefined|typeof|async|await|for|of|while)\b`, // keyword
    String.raw`\b(use[A-Z]\w*|createContext|memo)\b`, // hook
    String.raw`\b(\d+(?:\.\d+)?)\b`, // number
  ].join("|"),
  "g"
);
const KINDS = ["comment", "string", "tag", "keyword", "hook", "number"];

function highlight(line, keyPrefix) {
  const out = [];
  let last = 0;
  for (const m of line.matchAll(TOKEN)) {
    if (m.index > last) out.push(line.slice(last, m.index));
    const kind = KINDS[m.slice(1).findIndex((g) => g !== undefined)];
    out.push(
      <span key={`${keyPrefix}-${m.index}`} className={`tok-${kind}`}>
        {m[0]}
      </span>
    );
    last = m.index + m[0].length;
  }
  out.push(line.slice(last));
  return out;
}

/**
 * Syntax-highlighted code snippet.
 * `highlight` is a list of 1-based line numbers to emphasise (e.g. [2, 3]).
 */
export default function CodeBlock({ code, label, highlight: marked = [] }) {
  const source = code.replace(/^\n/, "").replace(/\s+$/, "");
  const lines = source.split("\n");
  return (
    <div className="code-block">
      {label && (
        <div className="code-block-head">
          <span>{label}</span>
        </div>
      )}
      <pre>
        <code>
          {lines.map((line, i) => (
            <span key={i} className={`code-line${marked.includes(i + 1) ? " marked" : ""}`}>
              {highlight(line, i)}
              {"\n"}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

export function Code({ children }) {
  return <code className="inline">{children}</code>;
}
