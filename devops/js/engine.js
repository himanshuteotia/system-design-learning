// DevOps engine: tracks, modules, lesson registry, progress, and small UI pieces
// (copyable code blocks, hands-on lab checklists, quick-check quizzes).
(function (SD) {
  'use strict';
  const { h } = SD;
  const dv = (SD.dv = {});

  // ---------- Tracks (Azure is the first; the rest are planned) ----------
  dv.tracks = [
    { id: 'azure', name: 'Microsoft Azure', e: '☁️', live: true, blurb: 'How Azure is organised, how to onboard, the core services, and how to ship code to it with pipelines and Infrastructure as Code.' },
    { id: 'docker', name: 'Docker & containers', e: '🐳', blurb: 'Images, layers, Dockerfiles, registries, compose — packaging an app so it runs the same everywhere.' },
    { id: 'kubernetes', name: 'Kubernetes', e: '☸️', blurb: 'Pods, deployments, services, ingress, Helm and running containers at scale.' },
    { id: 'cicd', name: 'CI/CD in depth', e: '🔁', blurb: 'Branching, build pipelines, testing gates, artifact versioning and release strategies — tool-agnostic.' },
    { id: 'terraform', name: 'Terraform & IaC', e: '🏗️', blurb: 'State, modules, plans, workspaces and multi-environment infrastructure.' },
    { id: 'linux', name: 'Linux & networking for DevOps', e: '🐧', blurb: 'Shell, processes, permissions, systemd, DNS, TLS, ports — the ground everything runs on.' },
    { id: 'observability', name: 'Observability & SRE', e: '🔭', blurb: 'Metrics, logs, traces, SLOs, alerting and incident response.' },
  ];

  // ---------- Azure modules, in learning order ----------
  // color = a data-cat value from style.css / devops.css
  dv.mods = {
    start: { name: 'Cloud & Azure basics', e: '🌱', color: 'basics', why: 'The mental model: what the cloud is, where Azure runs, and how everything in it is organised.' },
    onboard: { name: 'Onboarding & access', e: '🚪', color: 'comm', why: 'Get an account, tools and identity set up properly — and decide who can do what.' },
    compute: { name: 'Compute: running your code', e: '🖥️', color: 'scale', why: 'The places your code can actually run, from full VMs to serverless functions.' },
    network: { name: 'Networking', e: '🌐', color: 'speed', why: 'How traffic reaches your app, how services talk privately, and how you keep the internet out.' },
    data: { name: 'Storage, data & messaging', e: '🗄️', color: 'data', why: 'Where state lives: files, databases, queues, and secrets.' },
    deploy: { name: 'Deploying code (CI/CD)', e: '🚀', color: 'ship', why: 'The DevOps core: pipelines, safe releases and Infrastructure as Code.' },
    operate: { name: 'Operate & optimise', e: '🔭', color: 'ops', why: 'Keep it running, secure and affordable once it is live.' },
    ai: { name: 'AI on Azure: Microsoft Foundry', e: '🏭', color: 'ai', why: 'Use AI models and build agents on Azure — with the same identity, networking and cost rules as everything else.' },
    project: { name: 'Capstone project', e: '🏁', color: 'safety', why: 'Put it all together: one app, end to end, the way a real team ships it.' },
  };

  dv.lessons = [];
  dv.add = (list) => list.forEach((l) => dv.lessons.push(l));
  dv.byId = () => Object.fromEntries(dv.lessons.map((l) => [l.id, l]));
  // lessons sorted by module order, then by the order they were added
  dv.ordered = () => {
    const keys = Object.keys(dv.mods);
    return dv.lessons.slice().sort((a, b) => keys.indexOf(a.mod) - keys.indexOf(b.mod));
  };

  dv.done = {
    all() { return SD.store.get('dv-done', {}); },
    has(id) { return !!this.all()[id]; },
    toggle(id) { const d = this.all(); if (d[id]) delete d[id]; else d[id] = Date.now(); SD.store.set('dv-done', d); dv.pill(); return !!d[id]; },
    count() { return dv.lessons.filter((l) => this.has(l.id)).length; },
  };
  dv.pill = () => {
    const p = document.getElementById('dv-pill');
    const core = (SD.dvCore || []).flatMap((x) => x.ids);
    if (p) p.textContent = `✓ ${core.filter((id) => dv.done.has(id)).length} / ${core.length}`;
  };

  // Raw template tag for code samples: keeps backslashes as typed; write `$\{x}` to get a literal `${x}`.
  dv.R = (s, ...v) => String.raw(s, ...v).replace(/\$\\\{/g, '${').replace(/^\n/, '').replace(/\s+$/, '');

  // ---------- Code block with a copy button ----------
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // Tiny highlighter: dims comments, colours the leading command word. Good enough for bash / yaml / bicep / kql.
  function paint(code, lang) {
    return esc(code).split('\n').map((line) => {
      const cm = ['bicep', 'kql', 'hcl', 'js', 'csharp'].includes(lang) ? line.match(/^(.*?)((?:^|\s)\/\/.*)$/)
        : lang === 'sql' ? line.match(/^(.*?)((?:^|\s)--.*)$/)
          : ['json', 'md'].includes(lang) ? null : line.match(/^(.*?)((?:^|\s)#.*)$/);
      let main = cm ? cm[1] : line;
      const tail = cm ? `<span class="tok-c">${cm[2]}</span>` : '';
      if (lang === 'bash') main = main.replace(/^(\s*)(az|kubectl|docker|git|brew|curl|terraform|npm|func|winget|bicep|sudo)\b/, '$1<span class="tok-k">$2</span>');
      if (lang === 'python') main = main.replace(/\b(from|import|def|return|for|in|if|else|print|with|as|class)\b/g, '<span class="tok-k">$1</span>');
      if (lang === 'yaml') main = main.replace(/^(\s*-?\s*)([\w.\-]+)(:)/, '$1<span class="tok-k">$2</span>$3');
      if (lang === 'bicep') main = main.replace(/\b(param|var|resource|module|output|existing|targetScope)\b/g, '<span class="tok-k">$1</span>');
      if (lang === 'docker') main = main.replace(/^(FROM|RUN|COPY|WORKDIR|ENV|USER|EXPOSE|CMD|ENTRYPOINT|HEALTHCHECK|ARG)\b/, '<span class="tok-k">$1</span>');
      if (lang === 'hcl') main = main.replace(/^(\s*)(terraform|provider|resource|backend|variable|output|data|module)\b/, '$1<span class="tok-k">$2</span>');
      return main + tail;
    }).join('\n');
  }
  dv.code = (title, code, lang = 'bash') => {
    const btn = h('button', { class: 'copy-btn', type: 'button' }, 'Copy');
    btn.addEventListener('click', () => {
      const ok = () => { btn.textContent = 'Copied ✓'; setTimeout(() => { btn.textContent = 'Copy'; }, 1200); };
      try { navigator.clipboard.writeText(code).then(ok, () => { btn.textContent = 'Select & copy'; }); } catch (e) { btn.textContent = 'Select & copy'; }
    });
    return h('div', { class: 'code-card' },
      h('div', { class: 'code-head' }, h('span', { class: 'code-lang' }, lang), h('span', { class: 'code-title' }, title || ''), btn),
      h('pre', null, h('code', { html: paint(code, lang) })));
  };

  // ---------- Hands-on lab: a checklist that remembers your ticks ----------
  dv.lab = (root, lesson) => {
    const L = lesson.lab;
    const key = 'dv-lab-' + lesson.id;
    const ticks = SD.store.get(key, {});
    const bar = h('div', { class: 'lab-bar' }, h('i'));
    const count = h('span', { class: 'muted small' });
    const paintBar = () => {
      const n = L.steps.filter((_, i) => ticks[i]).length;
      bar.firstChild.style.width = (100 * n / L.steps.length) + '%';
      count.textContent = `${n} / ${L.steps.length} steps done`;
    };
    const list = h('ol', { class: 'lab-steps' }, L.steps.map((st, i) => {
      const cb = h('input', { type: 'checkbox', checked: !!ticks[i] });
      const li = h('li', { class: ticks[i] ? 'ticked' : '' }, h('label', null, cb, h('span', { html: typeof st === 'string' ? st : st.t })),
        typeof st === 'object' && st.code ? dv.code('', st.code, st.lang || 'bash') : null);
      cb.addEventListener('change', () => { if (cb.checked) ticks[i] = 1; else delete ticks[i]; li.classList.toggle('ticked', cb.checked); SD.store.set(key, ticks); paintBar(); });
      return li;
    }));
    root.append(h('div', { class: 'card lab' },
      h('div', { class: 'lab-goal' }, h('b', null, '🎯 Goal: '), h('span', { html: L.goal })),
      L.cost ? h('div', { class: 'lab-cost' }, '💸 ', h('span', { html: L.cost })) : null,
      h('div', { class: 'lab-progress' }, bar, count),
      list,
      L.cleanup ? h('div', { class: 'lab-clean' }, h('b', null, '🧹 Clean up (so you don’t pay for it): '), dv.code('', L.cleanup, 'bash')) : null));
    paintBar();
  };

  // ---------- Quick check: multiple choice with explanations ----------
  // items: [[question, [options], answerIndex, why], ...]
  dv.quiz = (root, items, opts = {}) => {
    let i = 0, score = 0, answered = false;
    const box = h('div', { class: 'card quiz-card' });
    root.append(box);
    function render() {
      const [q, choices, ans, why] = items[i];
      answered = false;
      box.innerHTML = '';
      const out = h('div', { class: 'quiz-why' });
      const btns = choices.map((c, k) => h('button', {
        class: 'quiz-opt', type: 'button', html: c,
        onclick: () => {
          if (answered) return;
          answered = true;
          if (k === ans) score++;
          btns.forEach((b, j) => { b.classList.toggle('right', j === ans); b.classList.toggle('wrong', j === k && k !== ans); b.disabled = true; });
          out.innerHTML = (k === ans ? '✅ <b>Correct.</b> ' : '❌ <b>Not quite.</b> ') + why;
          const last = i === items.length - 1;
          out.append(' ', h('button', { class: 'btn primary', type: 'button', onclick: () => { if (last) finish(); else { i++; render(); } } }, last ? 'See score' : 'Next →'));
        },
      }));
      box.append(
        h('div', { class: 'mini-title' }, opts.label ? opts.label(items[i]) : `Question ${i + 1} / ${items.length}`, h('span', { class: 'muted' }, ` · score ${score}`)),
        h('div', { class: 'quiz-q', html: q }),
        h('div', { class: 'quiz-opts' }, btns), out);
    }
    function finish() {
      box.innerHTML = '';
      const pct = Math.round(100 * score / items.length);
      box.append(h('div', { class: 'quiz-done' },
        h('div', { class: 'quiz-score' }, `${score} / ${items.length}`),
        h('p', null, pct === 100 ? '🏆 Perfect. You own this topic.' : pct >= 70 ? '👍 Solid. Re-read the points you missed.' : '📚 Worth another pass through the lesson.'),
        h('button', { class: 'btn', type: 'button', onclick: () => { i = 0; score = 0; if (opts.reshuffle) opts.reshuffle(items); render(); } }, 'Try again ↺')));
      if (opts.onFinish) opts.onFinish(score, items.length);
    }
    render();
  };

  document.addEventListener('DOMContentLoaded', () => dv.pill());
})(window.SD);
