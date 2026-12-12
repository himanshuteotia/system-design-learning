// Blog engine: post registry, block renderer, speech helper, reading progress.
//
// A post is { slug, title, kicker, date, tags, summary, minutes, blocks: [...] }.
// Block shapes (all html strings may contain inline tags):
//   { t:'lead',  html }                      big intro paragraph
//   { t:'h2',    id, text }                  numbered section heading (goes in the TOC)
//   { t:'h3',    text }
//   { t:'p',     html }
//   { t:'ul' | 'ol', items:[html] }
//   { t:'quote', html, by }
//   { t:'callout', kind:'key'|'tip'|'warn'|'story'|'remember', title, html }
//   { t:'table', head:[...], rows:[[...]] }
//   { t:'phrases', items:[{ say, when }] }   phrase list with speaker buttons
//   { t:'dialogue', lines:[{ who, text, me, note }] }
//   { t:'widget', id, title, hint }          interactive widget from BLOG.widgets[id]
window.BLOG = { posts: [], widgets: {} };
SD.concepts = [];
(function (B) {
  'use strict';
  const h = SD.h;

  B.register = (post) => { B.posts.push(post); };
  B.post = (slug) => B.posts.find((p) => p.slug === slug);

  // ---------- storage ----------
  B.get = (k, d) => SD.store.get('blog-' + k, d);
  B.set = (k, v) => SD.store.set('blog-' + k, v);

  // ---------- speech ----------
  let voice = null;
  function pickVoice() {
    const vs = speechSynthesis.getVoices();
    voice = vs.find((v) => /en-(GB|US|IN)/i.test(v.lang) && /Google|Samantha|Daniel|Karen|Rishi|Natural/i.test(v.name))
      || vs.find((v) => /^en/i.test(v.lang)) || null;
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  B.say = (text, btn) => {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.rate = 0.95;
    if (btn) { btn.classList.add('on'); u.onend = u.onerror = () => btn.classList.remove('on'); }
    speechSynthesis.speak(u);
  };
  B.spk = (text) => h('button', { class: 'spk', type: 'button', title: 'Listen', onclick: (e) => B.say(text, e.currentTarget) }, '🔊');

  // ---------- helpers ----------
  B.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  B.shuffle = (arr) => arr.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  B.todayKey = () => new Date().toISOString().slice(0, 10);
  B.toast = (msg) => {
    let box = document.getElementById('blog-toasts');
    if (!box) { box = h('div', { id: 'blog-toasts', style: { position: 'fixed', right: '18px', bottom: '18px', zIndex: 200, display: 'flex', flexDirection: 'column', gap: '8px' } }); document.body.append(box); }
    const t = h('div', { class: 'card', style: { padding: '8px 14px', fontWeight: 700, background: 'var(--text)', color: 'var(--bg)' } }, msg);
    box.append(t);
    setTimeout(() => t.remove(), 2200);
  };

  // widget frame
  B.widgetFrame = (title, hint, body, extraCls) =>
    h('div', { class: 'widget ' + (extraCls || '') },
      h('div', { class: 'widget-head' }, h('h4', {}, title), hint ? h('span', { class: 'hint' }, hint) : null),
      h('div', { class: 'widget-body' }, body));

  // ---------- block renderer ----------
  let sectionNo = 0;
  B.renderBlock = (b) => {
    switch (b.t) {
      case 'lead': return h('p', { class: 'lead', html: b.html });
      case 'h2': { sectionNo++; return h('h2', { id: b.id }, h('span', { class: 'num' }, String(sectionNo).padStart(2, '0')), b.text); }
      case 'h3': return h('h3', { id: b.id }, b.text);
      case 'p': return h('p', { html: b.html });
      case 'ul': return h('ul', {}, b.items.map((i) => h('li', { html: i })));
      case 'ol': return h('ol', {}, b.items.map((i) => h('li', { html: i })));
      case 'quote': return h('blockquote', {}, h('span', { html: b.html }), b.by ? h('span', { class: 'by' }, '— ' + b.by) : null);
      case 'callout': {
        const ic = { key: '🔑', tip: '💡', warn: '⚠️', story: '📖', remember: '' }[b.kind] || '💡';
        if (b.kind === 'remember') return h('div', { class: 'callout remember' }, h('div', {}, h('div', { class: 'ct' }, 'Remember this'), h('div', { html: b.html })));
        return h('div', { class: 'callout ' + b.kind }, h('div', { class: 'ic' }, ic), h('div', {}, b.title ? h('div', { class: 'ct' }, b.title) : null, h('p', { html: b.html })));
      }
      case 'table': return h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' },
        h('thead', {}, h('tr', {}, b.head.map((c) => h('th', { html: c })))),
        h('tbody', {}, b.rows.map((r) => h('tr', {}, r.map((c) => h('td', { html: c })))))));
      case 'phrases': return h('div', { class: 'phrases' }, b.items.map((p) =>
        h('div', { class: 'phrase' }, B.spk(p.say), h('div', {}, h('div', { class: 'say' }, p.say), p.when ? h('div', { class: 'when' }, p.when) : null))));
      case 'dialogue': return h('div', { class: 'dialogue' }, b.lines.map((l) =>
        h('div', { class: 'dl' + (l.me ? ' me' : '') }, h('span', { class: 'who' }, l.who), h('span', { class: 'txt' }, B.spk(l.text), ' ', l.text), l.note ? h('span', { class: 'note' }, l.note) : null)));
      case 'widget': {
        const fn = B.widgets[b.id];
        if (!fn) return h('div', { class: 'w-note bad' }, 'Missing widget: ' + b.id);
        return B.widgetFrame(b.title || '', b.hint || '', fn(), b.printable ? 'printable' : '');
      }
      default: return h('p', {}, '?');
    }
  };

  B.renderPost = (app, post) => {
    sectionNo = 0;
    const heads = post.blocks.filter((b) => b.t === 'h2');
    const toc = h('aside', { class: 'post-toc' },
      h('div', { class: 'toc-title' }, 'In this post'),
      h('ol', {}, heads.map((b, i) => h('li', {}, h('a', { href: '#/post/' + post.slug + '/' + b.id, 'data-id': b.id }, `${i + 1}. ${b.text}`)))),
      h('div', { class: 'toc-done muted' }, `${post.minutes} min read · ${heads.length} sections`));
    const body = h('article', { class: 'post-body' },
      h('div', { class: 'post-hero' },
        h('div', { class: 'kicker' }, post.kicker),
        h('h1', {}, post.title),
        h('div', { class: 'meta' }, h('span', {}, '📅 ' + post.date), h('span', {}, '⏱️ ' + post.minutes + ' min read'), post.tags.map((t) => h('span', { class: 'tag' }, t)))),
      post.blocks.map(B.renderBlock),
      h('div', { class: 'post-foot' },
        h('span', { class: 'muted' }, 'Written for one reader: you. Come back to the drills every day.'),
        h('a', { class: 'btn primary', href: '#/practice' }, '🏋️ Go to daily practice')));
    app.append(h('div', { class: 'post' }, toc, body));

    // scroll-spy + reading bar
    const links = [...toc.querySelectorAll('a[data-id]')];
    const bar = document.querySelector('#read-bar i');
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      if (bar) bar.style.width = (max > 0 ? Math.min(100, (scrollY / max) * 100) : 0) + '%';
      let cur = heads[0] && heads[0].id;
      for (const b of heads) { const el = document.getElementById(b.id); if (el && el.getBoundingClientRect().top < 120) cur = b.id; }
      links.forEach((a) => a.classList.toggle('on', a.dataset.id === cur));
    };
    addEventListener('scroll', onScroll, { passive: true });
    SD.onLeave(() => { removeEventListener('scroll', onScroll); if (bar) bar.style.width = '0'; });
    onScroll();
  };
})(window.BLOG);
