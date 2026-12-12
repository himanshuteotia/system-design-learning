// Widgets batch 5: JWT tamper demo, Kafka partitions & consumer groups.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const b64 = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  // Demo "signature": a keyed hash. Real JWTs use HMAC-SHA256 or RSA; the idea is identical.
  const sign = (s, key) => { let x = 2166136261; for (const c of key + '.' + s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return (x >>> 0).toString(36) + ((x * 7) >>> 0).toString(36); };

  // =====================================================================
  // JWT: anyone can READ it, nobody can CHANGE it without the secret
  // =====================================================================
  SD.widgets.jwt = (root) => {
    const { controls, stage, footer } = kit.shell(root);
    const SECRET = 'server-secret';
    const header = { alg: 'HS256', typ: 'JWT' };
    let payload = { sub: 'user_42', name: 'Asha', role: 'user', exp: '+15 min' };
    let sig = sign(b64(header) + '.' + b64(payload), SECRET);
    const tok = h('div', { class: 'jwt-token' });
    const dec = h('div', { class: 'jwt-dec' });
    const verdict = h('div', { class: 'jwt-verdict' });
    stage.append(h('div', { class: 'mini-title' }, '🎫 The token the browser sends in every request: Authorization: Bearer …'), tok, dec, verdict);
    const log = kit.log();
    footer.append(log);
    function render() {
      const H = b64(header), P = b64(payload);
      tok.innerHTML = `<span class="jh">${H}</span>.<span class="jp">${P}</span>.<span class="js">${sig}</span>`;
      dec.innerHTML = '';
      dec.append(
        h('div', { class: 'jwt-part jh' }, h('b', null, 'Header'), h('pre', null, JSON.stringify(header, null, 1))),
        h('div', { class: 'jwt-part jp' }, h('b', null, 'Payload (just base64 — NOT encrypted!)'), h('pre', null, JSON.stringify(payload, null, 1))),
        h('div', { class: 'jwt-part js' }, h('b', null, 'Signature'), h('pre', null, `hash(header.payload, secret)\n= ${sig}`)));
      const ok = sign(H + '.' + P, SECRET) === sig;
      verdict.className = 'jwt-verdict ' + (ok ? 'good' : 'bad');
      verdict.innerHTML = ok ? '✅ Server re-computes the signature with its secret → it matches → trust the payload. No database lookup needed.' : '❌ Server re-computes the signature → it does NOT match → token was tampered with → 401 Unauthorized.';
    }
    controls.append(
      kit.btn('😈 Change role to "admin"', () => { payload = { ...payload, role: 'admin' }; render(); log.add('You edited the payload in the browser. Easy — it’s just base64. But you don’t know the server’s secret, so you can’t make a matching signature.', 'warn'); }),
      kit.btn('🔑 Server issues a fresh token', () => { payload = { sub: 'user_42', name: 'Asha', role: 'user', exp: '+15 min' }; sig = sign(b64(header) + '.' + b64(payload), SECRET); render(); log.add('Logged in again: the server signed a new token with its secret.', 'good'); }, 'primary'));
    render();
  };

  // =====================================================================
  // Kafka partitions & consumer groups
  // =====================================================================
  SD.widgets['kafka-partitions'] = (root) => {
    const { controls, stage, footer } = kit.shell(root);
    let P = 4, C = 2, lagBase = [0, 0, 0, 0, 0, 0];
    const COLORS = ['#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];
    const wrap = h('div', { class: 'kp-wrap' });
    stage.append(wrap);
    const note = h('div', { class: 'small' });
    footer.append(note);
    function render() {
      wrap.innerHTML = '';
      const assign = Array.from({ length: P }, (_, i) => i % C); // round-robin assignment
      const parts = h('div', { class: 'kp-col' }, h('div', { class: 'mini-title' }, `📜 Topic “orders” · ${P} partitions`),
        ...Array.from({ length: P }, (_, i) => h('div', { class: 'kp-part', style: { borderColor: COLORS[assign[i]] } },
          h('b', null, 'P' + i), h('span', { class: 'kp-msgs' }, '▮'.repeat(6 + (i * 3) % 5)), h('span', { class: 'small muted' }, `→ consumer ${assign[i] + 1}`))));
      const cons = h('div', { class: 'kp-col' }, h('div', { class: 'mini-title' }, `👷 Consumer group “billing” · ${C} consumers`),
        ...Array.from({ length: C }, (_, c) => {
          const mine = assign.map((a, i) => (a === c ? 'P' + i : null)).filter(Boolean);
          return h('div', { class: 'kp-cons' + (mine.length ? '' : ' idle'), style: { borderColor: COLORS[c] } }, h('b', null, 'Consumer ' + (c + 1)), ' ', mine.length ? 'reads ' + mine.join(', ') : '😴 idle — no partition left');
        }));
      wrap.append(parts, cons);
      const idle = Math.max(0, C - P);
      note.innerHTML = `Each partition is read by <b>exactly one</b> consumer in a group (that keeps order within the partition). ` +
        (idle ? `<b style="color:var(--bad)">${idle} consumer(s) are idle</b> — you can never have more useful consumers than partitions. Add partitions to scale further.` :
          C < P ? `Some consumers read several partitions. Add consumers (up to ${P}) to process faster.` : 'Perfect 1:1 — maximum parallelism for this topic.');
    }
    controls.append(
      kit.slider('Partitions:', 1, 6, 1, P, (v) => { P = v; render(); }),
      kit.slider('Consumers in group:', 1, 6, 1, C, (v) => { C = v; render(); }));
    render();
  };
})(window.SD);
