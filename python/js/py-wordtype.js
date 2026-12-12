// ⌨️ Type the word: lenient answer checking and blanking for glossary terms (used by 🃏 word cards).
(function (SD) {
  'use strict';
  // pairs where either word is a full answer (the two are names for the same thing)
  const SAME = new Set(['SQLite / sqlite3', 'pathlib / Path', 'Memoization / @cache', 'Endpoint / route', 'Scope / LEGB', 'Call stack / frame']);
  const EXTRA_OK = new Set(['venv', 'regex', 'f-string', '429']);   // a word in brackets that is also a full answer
  const norm = (s) => s.toLowerCase().replace(/\(\)/g, '').replace(/[\s_\-@`'"]/g, '');
  // forms accepted for one part of a term: "to_numeric(errors=...)" → also "to_numeric"; "Word boundary \b" → also "Word boundary"
  const forms = (p) => {
    const out = [p], m = p.match(/^(.*?) \((.+)\)$/);
    if (m) { out.push(m[1]); if (EXTRA_OK.has(m[2])) out.push(m[2]); }
    const call = p.match(/^([\w.]+)\(.+\)$/); if (call) out.push(call[1]);
    if (/ \\b$/.test(p)) out.push(p.replace(/ \\b$/, ''));
    if (p[0] === '@') out.push(p.slice(1));
    return [...new Set(out)];
  };
  SD.pyWordParts = (term) => {
    const parts = term.split(' / ');
    return { parts: parts.map(forms), either: parts.length > 1 && SAME.has(term) };
  };
  const dist = (a, b) => {   // edit distance, small strings only
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  };
  // one typed piece vs one part: 'right' | 'typo' | null
  const hit = (typed, fs) => {
    const t = norm(typed);
    if (!t) return null;
    if (fs.some((f) => norm(f) === t)) return 'right';
    if (fs.some((f) => norm(f).length >= 5 && dist(norm(f), t) <= 1)) return 'typo';
    return null;
  };
  // → { res: 'right' | 'typo' | 'half' | 'wrong' }
  SD.pyWordCheck = (term, typed) => {
    const { parts, either } = SD.pyWordParts(term);
    const whole = hit(typed, parts.flat().concat([term]));
    if (parts.length === 1 || either) return whole || 'wrong';
    if (whole === 'right' && hit(typed, [term])) return 'right';
    const pieces = typed.split(/\s*(?:\/|,|\band\b|&)\s*/i).filter(Boolean);
    const got = parts.map((fs) => pieces.map((p) => hit(p, fs)).find(Boolean) || null);
    if (got.every(Boolean)) return got.includes('typo') ? 'typo' : 'right';
    return got.some(Boolean) ? 'half' : 'wrong';
  };
  // hide the term (and its plural) inside a definition so it does not give the answer away
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  SD.pyWordBlank = (term, html) => {
    const all = [...new Set(SD.pyWordParts(term).parts.flat().concat([term]))].sort((a, b) => b.length - a.length);
    let out = html;
    all.forEach((f) => {
      const g = f.replace(/\(\)$/, '');
      if (g.length < 2) return;
      out = out.replace(new RegExp('(?<![\\w])' + esc(g) + '(?:\\(\\))?(?:e?s)?(?![\\w])', 'gi'), '<span class="py-wt-blank">____</span>');
    });
    // longer words that contain a term of 4+ letters give it away too: AssertionError, getLogger, smtplib, reset_index
    const longs = all.map((f) => f.replace(/\(\)$/, '')).filter((g) => /^\w{4,}$/.test(g)).map((g) => g.toLowerCase());
    if (longs.length) out = out.replace(/(<[^>]*>)|\w+/g, (w, tag) => (tag ? w : longs.some((g) => w.toLowerCase().includes(g)) ? '<span class="py-wt-blank">____</span>' : w));
    return out;
  };
  SD.pyWordHint = (term) => { const { parts, either } = SD.pyWordParts(term);
    const pat = (f) => f.replace(/[A-Za-z0-9]/g, (c, i) => (i === 0 ? c : '·'));
    return (either ? [parts[0]] : parts).map((fs) => pat(fs[fs.length > 1 && /\(/.test(fs[0]) ? 1 : 0])).join('  /  '); };
})(window.SD);
