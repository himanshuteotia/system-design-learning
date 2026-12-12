// TCP deep-dive widgets: connection timeline, header map, state machine,
// ACK / sliding-window simulator, RTO calculator, congestion-window chart.
(function (SD) {
  'use strict';
  const { h, s, kit } = SD;
  const n0 = (x) => Math.round(x).toLocaleString('en-US');

  // =====================================================================
  // 1. Full connection timeline (ladder diagram) with real numbers
  // =====================================================================
  // dir: 'cs' client→server, 'sc' server→client. k: arrow colour. st: [client, server] state after this step.
  const LADDER = [
    { st: ['CLOSED', 'LISTEN'], ph: 0,
      t: 'The server called <code>listen()</code> on port 443 and waits in <b>LISTEN</b>. The client is <b>CLOSED</b>. Nothing is on the wire yet. Press <b>Next</b>, or click any arrow.' },
    { dir: 'cs', k: 'syn', f: 'SYN', seq: 1000, len: 0, win: '64,240', opt: 'MSS 1460 · SACK permitted · timestamps · window scale 7',
      lab: 'SYN  seq=1000', st: ['SYN_SENT', 'SYN_RCVD'], ph: 0,
      t: 'The client calls <code>connect()</code>. The kernel picks an <b>Initial Sequence Number</b> (1000 here so the maths is easy; real ISNs are random 32-bit numbers) and sends a <b>SYN</b>. It carries no data but <b>uses up one sequence number</b>. The options say what this side supports. Client → <b>SYN_SENT</b>. The server stores a half-open entry in its <b>SYN queue</b> → <b>SYN_RCVD</b>.' },
    { dir: 'sc', k: 'syn', f: 'SYN, ACK', seq: 5000, ack: 1001, len: 0, win: '65,160', opt: 'MSS 1460 · SACK permitted · timestamps · window scale 7',
      lab: 'SYN+ACK  seq=5000  ack=1001', st: ['ESTABLISHED', 'SYN_RCVD'], ph: 0,
      t: 'The server picks its own ISN (5000) and answers <b>SYN+ACK</b>. <code>ack=1001</code> means “I have your byte 1000 (the SYN). The next byte I expect from you is 1001.” Features that <i>both</i> SYNs list get switched on. The client is <b>ESTABLISHED</b> as soon as this arrives.' },
    { dir: 'cs', k: 'ack', f: 'ACK', seq: 1001, ack: 5001, len: 0,
      lab: 'ACK  ack=5001', st: ['ESTABLISHED', 'ESTABLISHED'], ph: 0,
      t: 'The final <b>ACK</b> confirms the server’s ISN (<code>ack=5001</code>). Both starting numbers have now been sent <i>and</i> confirmed. The server moves the connection from the SYN queue to the <b>accept queue</b>, and <code>accept()</code> hands it to the app. Cost: <b>one round trip</b> before any data.' },
    { dir: 'cs', k: 'data', f: 'PSH, ACK', seq: 1001, ack: 5001, len: 120, lab: 'GET /   seq=1001  len=120', ph: 1,
      t: 'The app writes a 120-byte HTTP request. It goes out as bytes <b>1001–1120</b>: <code>seq</code> is the number of the <i>first</i> byte, <code>len</code> how many follow. <b>PSH</b> asks the receiver to hand the data to the app straight away.' },
    { dir: 'sc', k: 'data', seq: 5001, ack: 1121, len: 1460, lab: 'data  seq=5001  len=1460  ack=1121', ph: 1,
      t: 'The server answers with one full segment (MSS = 1460 bytes): bytes 5001–6460. Its <code>ack=1121</code> confirms the request <b>for free</b> on the same segment. This is <b>piggybacking</b>: no separate ACK needed.' },
    { dir: 'cs', k: 'ack', seq: 1121, ack: 6461, len: 0, lab: 'ACK  ack=6461', ph: 1,
      t: 'The client acknowledges with <code>ack=6461</code>: “I have every byte up to 6460; send 6461 next.” The ACK number is always the <b>next byte expected</b>. It counts bytes, not packets. (Real receivers often delay this ACK by up to ~40 ms, or until a second segment arrives.)' },
    { dir: 'sc', k: 'lost', seq: 6461, ack: 1121, len: 1460, lab: 'seq=6461  len=1460', lost: true, ph: 2,
      t: 'The server sends bytes 6461–7920… and a router drops the packet (full queue, radio noise). Nobody tells the server. Its window allows several segments in flight, so it carries on sending.' },
    { dir: 'sc', k: 'data', seq: 7921, ack: 1121, len: 1460, lab: 'seq=7921  len=1460', ph: 2,
      t: 'Bytes 7921–9380 arrive, but the client expected 6461. There is a <b>hole</b>. The client keeps these bytes in its <b>out-of-order queue</b> but <b>can’t give them to the app</b>, because TCP delivers in order. This waiting is <b>head-of-line blocking</b>.' },
    { dir: 'cs', k: 'ack', seq: 1121, ack: 6461, len: 0, sack: '7921–9381', lab: 'ACK 6461 · SACK 7921–9381   dup #1', ph: 2,
      t: 'Out-of-order data makes the receiver ACK <b>immediately</b>. It repeats <code>ack=6461</code>: a <b>duplicate ACK</b> (#1). With SACK it adds the block it does have: <code>7921–9381</code>. (A SACK block’s right edge is the byte <i>after</i> the last one received.)' },
    { dir: 'sc', k: 'data', seq: 9381, ack: 1121, len: 1460, lab: 'seq=9381  len=1460', ph: 2,
      t: 'Bytes 9381–10840 arrive and also wait in the out-of-order queue.' },
    { dir: 'cs', k: 'ack', seq: 1121, ack: 6461, len: 0, sack: '7921–10841', lab: 'ACK 6461 · SACK 7921–10841   dup #2', ph: 2,
      t: 'Duplicate ACK #2: still <code>ack=6461</code>. The SACK block grows to 7921–10841.' },
    { dir: 'sc', k: 'data', seq: 10841, ack: 1121, len: 1460, lab: 'seq=10841  len=1460', ph: 2,
      t: 'Bytes 10841–12300 arrive.' },
    { dir: 'cs', k: 'ack', seq: 1121, ack: 6461, len: 0, sack: '7921–12301', lab: 'ACK 6461 · SACK 7921–12301   dup #3', ph: 2,
      t: 'Duplicate ACK #3. Three dup ACKs mean “one segment is missing, but later ones get through, so the path still works.” The server does a <b>fast retransmit</b> now, without waiting for its retransmission timer. It also treats the loss as congestion and shrinks its congestion window (CUBIC: to 70%).' },
    { dir: 'sc', k: 'rtx', seq: 6461, ack: 1121, len: 1460, lab: '↻ resend  seq=6461  len=1460', ph: 2,
      t: 'The retransmission of bytes 6461–7920. Because of SACK the server knows <i>only</i> this range is missing, so it doesn’t resend the three segments the client already holds.' },
    { dir: 'cs', k: 'ack', seq: 1121, ack: 12301, len: 0, lab: 'ACK 12301   (cumulative)', ph: 2,
      t: 'The hole is filled. The client’s next expected byte jumps from 6461 straight to <b>12301</b>: one <b>cumulative ACK</b> covers all four segments, and the app reads 5,840 bytes at once, in order.' },
    { dir: 'cs', k: 'fin', f: 'FIN, ACK', seq: 1121, ack: 12301, len: 0, lab: 'FIN  seq=1121', st: ['FIN_WAIT_1', 'CLOSE_WAIT'], ph: 3,
      t: 'The client calls <code>close()</code> and sends <b>FIN</b> (<code>seq=1121</code>). Like SYN, a FIN <b>uses one sequence number</b>. Client → <b>FIN_WAIT_1</b>. The server’s kernel tells its app “end of stream” (<code>read()</code> returns 0) and moves to <b>CLOSE_WAIT</b>: now it waits for <i>its</i> app to close.' },
    { dir: 'sc', k: 'ack', seq: 12301, ack: 1122, len: 0, lab: 'ACK  ack=1122', st: ['FIN_WAIT_2', 'CLOSE_WAIT'], ph: 3,
      t: 'The server ACKs the FIN (<code>ack=1122</code>). Client → <b>FIN_WAIT_2</b>. Only the client→server direction is closed. The server could <b>still send data</b>: the connection is <b>half-closed</b>.' },
    { dir: 'sc', k: 'fin', f: 'FIN, ACK', seq: 12301, ack: 1122, len: 0, lab: 'FIN  seq=12301', st: ['TIME_WAIT', 'LAST_ACK'], ph: 3,
      t: 'The server app calls <code>close()</code>, so the server sends its own FIN → <b>LAST_ACK</b>. When the client receives it, it enters <b>TIME_WAIT</b>.' },
    { dir: 'cs', k: 'ack', seq: 1122, ack: 12302, len: 0, lab: 'ACK  ack=12302', st: ['TIME_WAIT', 'CLOSED'], ph: 3,
      t: 'The last ACK. The server goes <b>CLOSED</b> and frees everything. The client stays in <b>TIME_WAIT</b> for 2×MSL (60 s on Linux), in case this ACK is lost and the server resends its FIN, and so stray old segments die before the same 4-tuple is used again.' },
    { st: ['CLOSED', 'CLOSED'], ph: 3,
      t: 'TIME_WAIT expires and the client is <b>CLOSED</b>. In total: 3 segments to open, 4 to close, one loss repaired by fast retransmit, and every byte confirmed. Click any arrow to look at it again.' },
  ];
  const PHASES = ['Opening (3-way handshake)', 'Sending data', 'Loss & fast retransmit', 'Closing (4-way)'];

  SD.widgets['tcp-ladder'] = (root) => {
    const alive = SD.alive();
    const W = 720, XL = 170, XR = 550, TOP = 66, ROW = 40, DROP = 26;
    const H = TOP + LADDER.length * ROW;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'tl-svg', role: 'img', 'aria-label': 'Timeline of a TCP connection between a client and a server' });
    const defs = s('defs');
    ['syn', 'data', 'ack', 'fin', 'rtx'].forEach((k) => defs.append(s('marker', { id: 'tl-h-' + k, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' },
      s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'tl-head ' + k }))));
    svg.append(defs,
      s('text', { x: XL, y: 22, class: 'tl-host' }, 'Client'), s('text', { x: XL, y: 39, class: 'tl-host-sub' }, '192.0.2.10 : 51514'),
      s('text', { x: XR, y: 22, class: 'tl-host' }, 'Server'), s('text', { x: XR, y: 39, class: 'tl-host-sub' }, '203.0.113.7 : 443'),
      s('line', { x1: XL, y1: TOP - 14, x2: XL, y2: H - 4, class: 'tl-life' }),
      s('line', { x1: XR, y1: TOP - 14, x2: XR, y2: H - 4, class: 'tl-life' }));

    const groups = [];
    let prevSt = [null, null], cur = ['CLOSED', 'LISTEN'];
    LADDER.forEach((st, i) => {
      if (st.st) cur = st.st;
      st.cur = cur.slice();
      const g = s('g', { class: 'tl-step' + (st.dir ? ' tl-a ' + st.k : ''), onclick: () => go(i) });
      const y0 = TOP + i * ROW;
      if (st.dir) {
        const y1 = y0 + DROP;
        const [xa, xb] = st.dir === 'cs' ? [XL, XR] : [XR, XL];
        const xe = st.lost ? (xa + xb) / 2 : xb, ye = st.lost ? (y0 + y1) / 2 : y1;
        g.append(s('line', { x1: xa, y1: y0, x2: xe, y2: ye, class: 'tl-hit' }),
          s('line', { x1: xa, y1: y0, x2: xe, y2: ye, class: 'tl-line', 'marker-end': st.lost ? null : `url(#tl-h-${st.k})` }));
        if (st.lost) g.append(s('text', { x: xe, y: ye + 5, class: 'tl-x' }, '✕'));
        let dx = xe - xa, dy = ye - y0;
        if (dx < 0) { dx = -dx; dy = -dy; }
        const ang = Math.atan2(dy, dx) * 180 / Math.PI, mx = (xa + xe) / 2, my = (y0 + ye) / 2;
        g.append(s('text', { x: mx, y: my - 6, class: 'tl-lab', transform: `rotate(${ang.toFixed(2)} ${mx} ${my})` }, st.lab + (st.lost ? '   (lost)' : '')));
      }
      // state labels whenever a side changes state
      const ys = st.dir ? y0 + DROP + 4 : y0 + 12;
      if (cur[0] !== prevSt[0]) g.append(s('text', { x: XL - 12, y: ys, class: 'tl-state l' }, cur[0]));
      if (cur[1] !== prevSt[1]) g.append(s('text', { x: XR + 12, y: ys, class: 'tl-state r' }, cur[1]));
      prevSt = cur.slice();
      svg.append(g);
      groups.push(g);
    });

    const scroller = h('div', { class: 'tl-scroll' }, svg);
    const chipC = h('span', { class: 'tl-chip' }), chipS = h('span', { class: 'tl-chip' });
    const seg = h('table', { class: 'tl-seg' });
    const text = h('div', { class: 'flow-text' });
    const counter = h('span', { class: 'mini-title', style: { margin: 0 } });
    const phaseBar = kit.pills(PHASES.map((p, k) => [k, p]), 0, (k) => go(LADDER.findIndex((x) => x.ph === k)));
    const prev = kit.btn('←', () => go(i - 1));
    const play = kit.btn('▶ Play', () => playAll());
    const next = kit.btn('Next →', () => go(i + 1), 'primary');
    root.append(
      h('div', { class: 'sim-controls' }, phaseBar),
      h('div', { class: 'tl-grid' }, scroller,
        h('div', { class: 'tl-side' },
          h('div', { class: 'tl-states' }, h('div', null, h('small', null, 'Client state'), chipC), h('div', null, h('small', null, 'Server state'), chipS)),
          h('div', { class: 'mini-title' }, 'This segment'), seg, text)),
      h('div', { class: 'flow-ctrl tl-ctrl' }, counter, h('span', { style: { flex: 1 } }), prev, play, next));

    let i = 0, playing = false;
    function go(k, fromPlay) {
      if (k < 0 || k >= LADDER.length) return;
      if (!fromPlay) { playing = false; play.textContent = '▶ Play'; }
      i = k;
      const st = LADDER[i];
      groups.forEach((g, j) => { g.classList.toggle('future', j > i); g.classList.toggle('cur', j === i); });
      chipC.textContent = st.cur[0]; chipS.textContent = st.cur[1];
      seg.innerHTML = '';
      if (st.dir) {
        const rows = [
          ['Direction', st.dir === 'cs' ? 'Client → Server' : 'Server → Client'],
          ['Flags', st.f || 'ACK'],
          ['Seq', n0(st.seq)],
          ['Ack', st.ack ? n0(st.ack) : '— (no ACK flag yet)'],
          ['Payload', st.len ? `${st.len} bytes = bytes ${n0(st.seq)}–${n0(st.seq + st.len - 1)}` : '0 bytes'],
          ['Window', st.win || (st.dir === 'cs' ? '64,256 bytes (502 × 2⁷)' : '65,152 bytes (509 × 2⁷)')],
          ['Options', st.opt || ('timestamps' + (st.sack ? ' · SACK block ' + st.sack : ''))],
        ];
        if (st.lost) rows.push(['Fate', '✕ dropped by a router']);
        rows.forEach(([a, b]) => seg.append(h('tr', null, h('th', null, a), h('td', { class: a === 'Fate' ? 'bad' : '' }, b))));
      } else seg.append(h('tr', null, h('td', { class: 'muted' }, 'No segment on the wire at this moment.')));
      text.innerHTML = st.t;
      counter.textContent = `Step ${i + 1} / ${LADDER.length}`;
      phaseBar.set(st.ph);
      prev.disabled = i === 0; next.disabled = i === LADDER.length - 1;
      const scale = svg.clientWidth / W;
      if (scroller.scrollHeight > scroller.clientHeight) {
        scroller.scrollTo({ top: Math.max(0, (TOP + i * ROW) * scale - scroller.clientHeight / 2), behavior: 'smooth' });
      }
    }
    async function playAll() {
      if (playing) { playing = false; play.textContent = '▶ Play'; return; }
      playing = true; play.textContent = '⏸ Pause';
      for (let k = i === LADDER.length - 1 ? 0 : i; k < LADDER.length && playing && alive(); k++) {
        go(k, true);
        await SD.sleep(2600);
      }
      playing = false; play.textContent = '▶ Play';
    }
    go(0);
  };

  // =====================================================================
  // 2. The TCP header, clickable field by field
  // =====================================================================
  const HDR = [
    ['Source port', 16, 'addr', 'The sender’s port. On the client this is usually an <b>ephemeral port</b> the OS picks (Linux: 32768–60999).'],
    ['Destination port', 16, 'addr', 'The port the segment is for, e.g. 443. With the two IP addresses from the IP header it forms the <b>4-tuple</b> that identifies the connection.'],
    ['Sequence number', 32, 'seq', 'The number of the <b>first data byte</b> in this segment. In a SYN it is the ISN itself. 32 bits, so it wraps after 4 GiB; the timestamp option (PAWS) keeps old wrapped segments from being accepted.'],
    ['Acknowledgment number', 32, 'seq', 'Valid when the ACK flag is set (every segment after the first SYN). It is the <b>next byte the sender of this segment expects</b> to receive, and it is cumulative: all earlier bytes are confirmed.'],
    ['Data offset', 4, 'ctl', 'Header length in 32-bit words. 5 means 20 bytes (no options); the maximum 15 means 60 bytes, so options can take at most 40 bytes.'],
    ['Reserved', 4, 'ctl', 'Must be zero. (One bit was briefly used for the experimental ECN nonce.)'],
    ['CWR', 1, 'flag', '<b>Congestion Window Reduced</b>: “I saw your ECE and already slowed down.” Part of ECN.'],
    ['ECE', 1, 'flag', '<b>ECN-Echo</b>: “a router marked one of your packets as congested.” The sender reacts as if a packet were lost, but nothing had to be dropped. In a SYN it means “I support ECN”.'],
    ['URG', 1, 'flag', '<b>Urgent</b>: the urgent pointer is valid. A leftover from telnet’s interrupt key; modern protocols don’t use it.'],
    ['ACK', 1, 'flag', '<b>Acknowledgment</b>: the acknowledgment number is valid. Set on every segment except the very first SYN.'],
    ['PSH', 1, 'flag', '<b>Push</b>: deliver to the app now instead of waiting for more. Linux sets it on the last segment of each <code>write()</code>; receivers mostly deliver promptly anyway.'],
    ['RST', 1, 'flag', '<b>Reset</b>: abort the connection immediately, no closing handshake. Apps see <code>ECONNRESET</code> (“connection reset by peer”) or <code>ECONNREFUSED</code> in reply to a SYN.'],
    ['SYN', 1, 'flag', '<b>Synchronize</b>: “my sequence numbers start here.” Only on the first segment from each side. Consumes one sequence number.'],
    ['FIN', 1, 'flag', '<b>Finish</b>: “I will send no more data.” Closes one direction only. Consumes one sequence number.'],
    ['Window', 16, 'flow', '<b>Flow control</b>: how many bytes, starting at the acknowledgment number, the sender of this segment can still accept. 16 bits means at most 65,535, unless the <b>window scale</b> option (agreed in the SYNs) multiplies it by 2<sup>shift</sup>, up to 2¹⁴, for windows near 1 GiB.'],
    ['Checksum', 16, 'ctl', 'Ones’-complement sum over the header, the data and a <b>pseudo-header</b> (both IP addresses, the protocol number, the length), so a segment delivered to the wrong host is also rejected. Weak by modern standards; the NIC usually computes it (checksum offload), and TLS adds real integrity checks.'],
    ['Urgent pointer', 16, 'ctl', 'Offset to the end of urgent data when URG is set. Effectively unused.'],
    ['Options (0–40 bytes)', 32, 'opt', 'Kind-length-value entries, padded to a 4-byte boundary:<br><b>MSS</b> (kind 2, SYN only) · <b>Window scale</b> (3, SYN only) · <b>SACK permitted</b> (4, SYN) · <b>SACK blocks</b> (5, up to 4 ranges, 3 when timestamps are also on) · <b>Timestamps</b> (8: TSval/TSecr for RTT measurement and PAWS) · <b>NOP</b> (1, padding) · <b>TCP Fast Open cookie</b> (34) · <b>Multipath TCP</b> (30).'],
    ['Data (payload)', 32, 'data', 'Your bytes, up to the MSS (often 1460, or 1448 when the 12-byte timestamp option is present). A pure ACK has no payload at all.'],
  ];

  SD.widgets['tcp-header'] = (root) => {
    const grid = h('div', { class: 'th-grid' });
    const info = h('div', { class: 'th-info' });
    grid.append(h('div', { class: 'th-off' }, 'byte'));
    for (let b = 0; b < 32; b++) grid.append(h('div', { class: 'th-bit' }, b));
    const offs = ['0', '4', '8', '12', '16', '20', '20–60'];
    const btns = [];
    let bit = 0, row = 0;
    HDR.forEach(([name, bits, grp, desc], k) => {
      if (bit % 32 === 0) grid.append(h('div', { class: 'th-off' }, offs[row++] || ''));
      const flag = grp === 'flag';
      const btn = h('button', { type: 'button', class: `th-f g-${grp}${flag ? ' flag' : ''}`, style: { gridColumn: `span ${bits}` }, onclick: () => pick(k) },
        h('span', null, name), flag ? null : h('small', null, grp === 'opt' || grp === 'data' ? 'variable' : `${bits} bits`));
      grid.append(btn);
      btns.push(btn);
      bit += bits;
    });
    function pick(k) {
      const [name, bits, grp, desc] = HDR[k];
      btns.forEach((b, j) => b.classList.toggle('on', j === k));
      info.innerHTML = `<b>${name}</b> <span class="muted small">· ${grp === 'opt' || grp === 'data' ? 'variable length' : bits + (bits === 1 ? ' bit' : ' bits')}</span><p>${desc}</p>`;
    }
    root.append(h('div', { class: 'sim-try' }, h('b', null, 'Try: '), 'click any field. The fixed part is 20 bytes; options can stretch it to 60.'),
      h('div', { class: 'th-wrap' }, grid), info);
    pick(3);
  };

  // =====================================================================
  // 3. The TCP state machine (RFC 9293), with highlightable paths
  // =====================================================================
  const SM_N = {
    CLOSED: [450, 40, 'No connection. Every socket starts and ends here.'],
    LISTEN: [450, 135, 'Server called <code>listen()</code> and waits for SYNs. One listening socket can produce any number of connections.'],
    SYN_RCVD: [190, 230, 'Got a SYN, sent SYN+ACK, waiting for the final ACK. These half-open connections live in the <b>SYN queue</b>; a SYN flood fills it.'],
    SYN_SENT: [710, 230, 'Client sent SYN and waits for SYN+ACK. If nothing comes it resends after 1, 2, 4, 8… s (Linux: 6 retries, about 127 s, then <code>connect()</code> fails with ETIMEDOUT).'],
    ESTABLISHED: [450, 325, 'The handshake is done; data flows both ways. Almost all of a connection’s life is spent here.'],
    FIN_WAIT_1: [190, 430, 'We called <code>close()</code> and sent FIN; waiting for it to be ACKed.'],
    CLOSING: [450, 430, 'Rare: both sides sent FIN at the same moment (simultaneous close). Waiting for the ACK of our FIN.'],
    CLOSE_WAIT: [710, 430, 'The peer sent FIN. The kernel is waiting for <b>our app</b> to call <code>close()</code>. Many sockets stuck here means the app leaks connections.'],
    FIN_WAIT_2: [190, 540, 'Our FIN was ACKed. We can still receive data until the peer sends its FIN. Linux times out orphaned sockets here after 60 s (<code>tcp_fin_timeout</code>).'],
    TIME_WAIT: [450, 540, 'The side that closed first waits 2×MSL (60 s on Linux) so it can re-ACK a resent FIN and so old segments expire before the 4-tuple is reused.'],
    LAST_ACK: [710, 540, 'We sent our FIN after the peer’s; waiting for the final ACK, then CLOSED.'],
    CLOSED2: [580, 640, 'Back to CLOSED: all state for the connection is freed.'],
  };
  const SM_E = [
    ['CLOSED', 'LISTEN', 'listen()'],
    ['CLOSED', 'SYN_SENT', 'connect() / send SYN'],
    ['LISTEN', 'SYN_RCVD', 'rcv SYN / send SYN+ACK'],
    ['SYN_SENT', 'SYN_RCVD', 'rcv SYN / send SYN+ACK  (simultaneous open)'],
    ['SYN_SENT', 'ESTABLISHED', 'rcv SYN+ACK / send ACK'],
    ['SYN_RCVD', 'ESTABLISHED', 'rcv ACK'],
    ['ESTABLISHED', 'FIN_WAIT_1', 'close() / send FIN'],
    ['ESTABLISHED', 'CLOSE_WAIT', 'rcv FIN / send ACK'],
    ['FIN_WAIT_1', 'FIN_WAIT_2', 'rcv ACK'],
    ['FIN_WAIT_1', 'CLOSING', 'rcv FIN / send ACK'],
    ['FIN_WAIT_1', 'TIME_WAIT', 'rcv FIN+ACK / send ACK'],
    ['FIN_WAIT_2', 'TIME_WAIT', 'rcv FIN / send ACK'],
    ['CLOSING', 'TIME_WAIT', 'rcv ACK'],
    ['CLOSE_WAIT', 'LAST_ACK', 'close() / send FIN'],
    ['LAST_ACK', 'CLOSED2', 'rcv ACK'],
    ['TIME_WAIT', 'CLOSED2', '2×MSL timer (60 s on Linux)'],
  ];
  const SM_PATHS = {
    client: ['CLOSED', 'SYN_SENT', 'ESTABLISHED', 'FIN_WAIT_1', 'FIN_WAIT_2', 'TIME_WAIT', 'CLOSED2'],
    server: ['CLOSED', 'LISTEN', 'SYN_RCVD', 'ESTABLISHED', 'CLOSE_WAIT', 'LAST_ACK', 'CLOSED2'],
    simul: ['ESTABLISHED', 'FIN_WAIT_1', 'CLOSING', 'TIME_WAIT', 'CLOSED2'],
  };

  SD.widgets['tcp-states'] = (root) => {
    const W = 900, H = 680, BW = 132, BH = 40;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sm-svg', role: 'img', 'aria-label': 'TCP state machine' });
    svg.append(s('defs', null, s('marker', { id: 'sm-h', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'sm-head' })),
      s('marker', { id: 'sm-h-on', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'sm-head on' }))));
    const gE = s('g'), gL = s('g'), gN = s('g');
    svg.append(gE, gL, gN);
    // shorten a centre-to-centre line so it starts and ends on the box edges
    const clip = (x, y, dx, dy) => {
      const t = Math.min(dx ? (BW / 2 + 3) / Math.abs(dx) : Infinity, dy ? (BH / 2 + 3) / Math.abs(dy) : Infinity);
      return [x + dx * t, y + dy * t];
    };
    const edges = SM_E.map(([a, b, label]) => {
      const [ax, ay] = SM_N[a], [bx, by] = SM_N[b];
      const [x1, y1] = clip(ax, ay, bx - ax, by - ay), [x2, y2] = clip(bx, by, ax - bx, ay - by);
      const el = s('line', { x1, y1, x2, y2, class: 'sm-edge', 'marker-end': 'url(#sm-h)' });
      gE.append(el);
      const mx = (ax + bx) / 2, my = (ay + by) / 2;
      gL.append(Math.abs(bx - ax) < 4
        ? s('text', { x: mx + 8, y: my + 4, class: 'sm-elabel start' }, label)
        : s('text', { x: mx, y: my - 6, class: 'sm-elabel' }, label));
      return { a, b, el };
    });
    const nodes = {};
    for (const id in SM_N) {
      const [x, y] = SM_N[id];
      const g = s('g', { class: 'sm-node', transform: `translate(${x},${y})`, tabindex: 0, role: 'button', onclick: () => pickNode(id) },
        s('rect', { x: -BW / 2, y: -BH / 2, width: BW, height: BH, rx: 10 }),
        s('text', { y: 4 }, id === 'CLOSED2' ? 'CLOSED' : id));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickNode(id); } });
      gN.append(g);
      nodes[id] = g;
    }
    const info = h('div', { class: 'flow-text' });
    function pickNode(id) {
      for (const k in nodes) nodes[k].classList.toggle('sel', k === id);
      info.innerHTML = `<b>${id === 'CLOSED2' ? 'CLOSED' : id}</b>: ${SM_N[id][2]}`;
    }
    function path(key) {
      const p = SM_PATHS[key] || [];
      const pairs = new Set();
      for (let j = 0; j < p.length - 1; j++) pairs.add(p[j] + '>' + p[j + 1]);
      edges.forEach((e) => {
        const on = pairs.has(e.a + '>' + e.b);
        e.el.classList.toggle('on', on);
        e.el.setAttribute('marker-end', on ? 'url(#sm-h-on)' : 'url(#sm-h)');
      });
      for (const k in nodes) nodes[k].classList.toggle('on', p.includes(k));
    }
    root.append(
      h('div', { class: 'sim-controls' }, kit.pills([['client', '💻 Client: opens & closes first'], ['server', '🖥️ Server: passive open & close'], ['simul', '🤝 Simultaneous close'], ['none', 'Clear']], 'client', path)),
      h('div', { class: 'tx-scroll' }, svg), info);
    path('client');
    pickNode('TIME_WAIT');
  };

  // =====================================================================
  // 4. ACKs and the sliding window, segment by segment
  // =====================================================================
  SD.widgets['tcp-ack'] = (root) => {
    const N = 16, LAT = 2, MSS = 1000, BASE_RTO = 8;
    const { controls, stage, footer } = kit.shell(root, 'tk-stage');
    const log = kit.log();
    let S, auto = null, win = 4, sackOn = true;

    const sBoxes = [], rBoxes = [];
    const sRow = h('div', { class: 'tk-row' }, h('div', { class: 'tk-lbl' }, 'Sender'));
    const wRow = h('div', { class: 'tk-row tk-wrow' }, h('div'));
    const bracket = h('div', { class: 'tk-win' });
    wRow.append(bracket);
    const rRow = h('div', { class: 'tk-row' }, h('div', { class: 'tk-lbl' }, 'Receiver'));
    for (let k = 0; k < N; k++) {
      sBoxes.push(h('div', { class: 'tk-seg', title: `bytes ${n0(k * MSS)}–${n0(k * MSS + MSS - 1)}` }, '#' + k));
      rBoxes.push(h('div', { class: 'tk-seg', title: `bytes ${n0(k * MSS)}–${n0(k * MSS + MSS - 1)}` }, '#' + k));
    }
    sRow.append(...sBoxes); rRow.append(...rBoxes);
    const wire = h('div', { class: 'tk-wire' }, h('span', { class: 'tk-lane d' }, 'data →'), h('span', { class: 'tk-lane a' }, '← ACKs'));
    const wireRow = h('div', { class: 'tk-row' }, h('div', { class: 'tk-lbl' }, 'Network'), wire);
    const recvNote = h('div', { class: 'tk-note' });
    stage.append(h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-inner' }, sRow, wRow, wireRow, rRow, recvNote)),
      h('div', { class: 'tk-legend' },
        h('span', null, h('i', { class: 'tk-seg acked' }), 'ACKed'), h('span', null, h('i', { class: 'tk-seg flight' }), 'in flight'),
        h('span', null, h('i', { class: 'tk-seg sacked' }), 'SACKed (receiver has it)'), h('span', null, h('i', { class: 'tk-seg ready' }), 'may send now'),
        h('span', null, h('i', { class: 'tk-seg got' }), 'delivered to app'), h('span', null, h('i', { class: 'tk-seg ooo' }), 'buffered out of order'),
        h('span', null, h('i', { class: 'tk-seg hole' }), 'hole')));
    const st = { t: kit.stat('Time (ticks)'), app: kit.stat('Delivered to app'), sent: kit.stat('Segments sent'), rtx: kit.stat('Retransmissions'), dup: kit.stat('Duplicate ACKs') };
    footer.append(h('div', { class: 'stats' }, Object.values(st)), log);

    const chips = new Map();
    function reset() {
      S = { t: 0, una: 0, nxt: 0, dup: 0, sacked: new Set(), rtxQ: [], timer: null, rto: BASE_RTO, inRec: false, recover: 0,
        rcvNxt: 0, ooo: new Set(), net: [], id: 0, dropData: false, dropAck: false, sent: 0, rtx: 0, dups: 0, done: false };
      chips.forEach((el) => el.remove()); chips.clear();
      log.clear();
      log.add('Press <b>Step</b> to move time forward one tick, or switch on <b>Auto</b>. The sender may push one segment per tick while it stays inside the window.');
      render();
    }
    const bytes = (k) => n0(k * MSS);
    const blocks = () => {
      const out = [], arr = [...S.ooo].sort((a, b) => a - b);
      arr.forEach((k) => { const last = out[out.length - 1]; if (last && last[1] === k) last[1] = k + 1; else out.push([k, k + 1]); });
      return out;
    };
    function sendOne() {
      let seg = null, rtx = false;
      while (S.rtxQ.length && seg == null) { const k = S.rtxQ.shift(); if (k >= S.una && !(sackOn && S.sacked.has(k))) { seg = k; rtx = true; } }
      if (seg == null && S.nxt < N && S.nxt < S.una + win) seg = S.nxt++;
      if (seg == null) return;
      const lost = S.dropData; S.dropData = false;
      S.net.push({ id: ++S.id, kind: 'd', seg, sentAt: S.t, at: S.t + LAT, lost, rtx });
      if (S.timer == null || rtx) S.timer = S.t; // a resend restarts the timer
      if (rtx) { S.rtx++; log.add(`↻ Sender resends <b>#${seg}</b> (bytes ${bytes(seg)}…).`, 'warn'); }
      else S.sent++;
      if (lost) log.add(`✕ The network drops <b>#${seg}</b>. Nobody tells the sender.`, 'bad');
    }
    function onData(p) {
      const k = p.seg;
      let msg;
      if (k === S.rcvNxt) {
        S.rcvNxt++;
        let pulled = 0;
        while (S.ooo.has(S.rcvNxt)) { S.ooo.delete(S.rcvNxt); S.rcvNxt++; pulled++; }
        msg = pulled ? `📥 Receiver gets <b>#${k}</b>: the hole is filled, so #${k} and ${pulled} buffered segment${pulled > 1 ? 's' : ''} go to the app at once. ACK jumps to <b>${bytes(S.rcvNxt)}</b>.`
          : `📥 Receiver gets <b>#${k}</b> in order → app can read it. Sends <b>ACK ${bytes(S.rcvNxt)}</b> (“send byte ${bytes(S.rcvNxt)} next”).`;
      } else if (k > S.rcvNxt) {
        S.ooo.add(k);
        msg = `📥 Receiver gets <b>#${k}</b> but expected #${S.rcvNxt}. It buffers #${k} and repeats <b>ACK ${bytes(S.rcvNxt)}</b>${sackOn ? ' with SACK ' + blocks().map(([a, b]) => bytes(a) + '–' + bytes(b)).join(', ') : ''}.`;
      } else msg = `📥 Receiver already had <b>#${k}</b> (an unneeded resend). It ACKs ${bytes(S.rcvNxt)} again.`;
      log.add(msg, k > S.rcvNxt - 1 && S.ooo.has(k) ? 'warn' : '');
      const lost = S.dropAck; S.dropAck = false;
      S.net.push({ id: ++S.id, kind: 'a', ack: S.rcvNxt, sack: sackOn ? blocks() : [], sentAt: S.t, at: S.t + LAT, lost });
      if (lost) log.add(`✕ The network drops the <b>ACK ${bytes(S.rcvNxt)}</b>.`, 'bad');
    }
    function onAck(p) {
      if (sackOn) p.sack.forEach(([a, b]) => { for (let k = a; k < b; k++) S.sacked.add(k); });
      if (p.ack > S.una) {
        const moved = p.ack - S.una;
        S.una = p.ack; S.dup = 0; S.rto = BASE_RTO;
        S.timer = S.una < S.nxt ? S.t : null;
        [...S.sacked].forEach((k) => { if (k < S.una) S.sacked.delete(k); });
        log.add(`✅ Sender gets <b>ACK ${bytes(p.ack)}</b>: everything before #${p.ack} is confirmed. The window slides right by ${moved}.`, 'good');
        if (S.inRec) {
          if (S.una >= S.recover) { S.inRec = false; log.add('Recovery complete: all data sent before the loss is now ACKed.', 'good'); }
          else if (!sackOn && !S.rtxQ.includes(S.una)) { S.rtxQ.push(S.una); log.add(`Partial ACK: #${S.una} is missing too. Without SACK the sender learns about one hole per round trip (NewReno).`, 'warn'); }
        }
      } else if (p.ack === S.una && S.una < S.nxt) {
        S.dup++; S.dups++;
        log.add(`🔁 Duplicate ACK #${S.dup} for ${bytes(p.ack)}.${S.dup < 3 ? ' One or two could just be reordering, so the sender waits.' : ''}`, 'warn');
        if (S.dup === 3 && !S.inRec) {
          S.inRec = true; S.recover = S.nxt;
          let holes = [S.una];
          if (sackOn) {
            const top = Math.max(S.una, ...S.sacked);
            holes = [];
            for (let k = S.una; k < top; k++) if (!S.sacked.has(k)) holes.push(k);
          }
          holes.forEach((k) => { if (!S.rtxQ.includes(k)) S.rtxQ.push(k); });
          log.add(`⚡ 3 duplicate ACKs → <b>fast retransmit</b> of ${holes.map((k) => '#' + k).join(', ')} without waiting for the timer.${sackOn ? ' SACK says exactly which segments are missing.' : ''}`, 'bad');
        }
      }
    }
    function tick() {
      if (S.done) return;
      S.t++;
      const due = S.net.filter((p) => p.at <= S.t);
      S.net = S.net.filter((p) => p.at > S.t);
      due.forEach((p) => { if (!p.lost) (p.kind === 'd' ? onData : onAck)(p); });
      if (S.una < S.nxt && S.timer != null && S.t - S.timer >= S.rto) {
        log.add(`⏰ Timeout: no ACK for #${S.una} after ${S.rto} ticks. Resend it and double the timer to ${S.rto * 2} (exponential backoff).`, 'bad');
        S.rtxQ = [S.una]; S.rto *= 2; S.timer = S.t; S.dup = 0; S.inRec = false;
      }
      sendOne();
      if (S.una >= N) {
        S.done = true;
        log.add(`🎉 All ${N} segments delivered in order and ACKed after ${S.t} ticks. ${S.rtx ? S.rtx + ' retransmission(s).' : 'No loss.'}`, 'good');
        stopAuto();
      }
      render();
    }
    function render() {
      sBoxes.forEach((b, k) => {
        b.className = 'tk-seg ' + (k < S.una ? 'acked' : k < S.nxt ? (sackOn && S.sacked.has(k) ? 'sacked' : 'flight') : k < S.una + win ? 'ready' : 'wait');
      });
      const top = Math.max(-1, ...S.ooo);
      rBoxes.forEach((b, k) => {
        b.className = 'tk-seg ' + (k < S.rcvNxt ? 'got' : S.ooo.has(k) ? 'ooo' : k < top ? 'hole' : 'wait');
      });
      if (S.una < N) {
        const span = Math.min(win, N - S.una);
        bracket.hidden = false;
        bracket.style.gridColumn = `${S.una + 2} / span ${span}`;
        const inFlight = S.nxt - S.una;
        bracket.textContent = `window = ${win}${inFlight >= win ? ' · full, wait for ACK' : ''}`;
      } else bracket.hidden = true;
      recvNote.innerHTML = `Receiver’s next expected byte: <b>${bytes(S.rcvNxt)}</b>${S.ooo.size ? ` · holding ${S.ooo.size} out-of-order segment${S.ooo.size > 1 ? 's' : ''} the app can’t read yet` : ''}`;
      // packets on the wire
      const live = new Set();
      S.net.forEach((p) => {
        live.add(p.id);
        let el = chips.get(p.id);
        const prog = Math.min((S.t - p.sentAt) / LAT, p.lost ? 0.5 : 1);
        const pos = p.kind === 'd' ? 12 + prog * 76 : 88 - prog * 76;
        if (!el) {
          el = h('span', { class: `tk-chip ${p.kind}${p.rtx ? ' rtx' : ''}` }, p.kind === 'd' ? `#${p.seg}${p.rtx ? ' ↻' : ''}` : `ACK ${bytes(p.ack)}${p.sack.length ? ' +SACK' : ''}`);
          el.style.left = pos + '%';
          wire.append(el);
          chips.set(p.id, el);
        }
        el.style.left = pos + '%';
        el.classList.toggle('lost', p.lost && prog >= 0.5);
      });
      chips.forEach((el, id) => {
        if (live.has(id)) return;
        chips.delete(id);
        if (!el.classList.contains('lost')) el.style.left = el.classList.contains('d') ? '88%' : '12%';
        el.classList.add('gone');
        setTimeout(() => el.remove(), 500);
      });
      st.t.set(S.t); st.app.set(`${S.rcvNxt} / ${N}`); st.sent.set(S.sent); st.rtx.set(S.rtx); st.dup.set(S.dups);
    }
    const autoT = kit.toggle('Auto', (v) => { if (v) auto = SD.every(tick, 650); else stopAuto(); });
    function stopAuto() { if (auto) clearInterval(auto); auto = null; autoT.input.checked = false; }
    controls.append(
      kit.btn('Step ▶', tick, 'primary'), autoT,
      kit.btn('✕ Drop next data segment', () => { S.dropData = true; log.add('The next segment the sender puts on the wire will be lost.', 'warn'); }),
      kit.btn('✕ Drop next ACK', () => { S.dropAck = true; log.add('The next ACK the receiver sends will be lost.', 'warn'); }),
      kit.slider('Window (segments)', 1, 8, 1, win, (v) => { win = v; render(); }),
      kit.toggle('SACK', (v) => { sackOn = v; render(); }, true),
      kit.btn('↺ Reset', () => { stopAuto(); reset(); }));
    reset();
  };

  // =====================================================================
  // 5. Retransmission timeout calculator (RFC 6298)
  // =====================================================================
  SD.widgets['tcp-rto'] = (root) => {
    const { controls, stage } = kit.shell(root);
    const table = h('table', { class: 'cmp-table rto-table' });
    let srtt, rttvar, back, rows;
    const ms = (x) => (x >= 10000 ? (x / 1000).toFixed(0) + ' s' : x >= 1000 ? (x / 1000).toFixed(2) + ' s' : Math.round(x) + ' ms');
    const rfc = () => (srtt == null ? 1000 : Math.max(1000, srtt + 4 * rttvar)) * back;
    const linux = () => Math.min(120000, (srtt == null ? 1000 : srtt + Math.max(4 * rttvar, 200)) * back);
    function reset() { srtt = null; rttvar = null; back = 1; rows = [['—', 'No samples yet: start at 1 s']]; draw(); }
    function sample(r) {
      if (srtt == null) { srtt = r; rttvar = r / 2; }
      else { rttvar = 0.75 * rttvar + 0.25 * Math.abs(srtt - r); srtt = 0.875 * srtt + 0.125 * r; }
      back = 1;
      rows.push([`${r} ms`, r >= 300 ? 'RTT spike (queue filled up)' : 'normal ACK']);
      draw();
    }
    function timeout() {
      back *= 2;
      rows.push(['✕', 'timeout: resend, double the RTO (Karn: no sample from the resent segment)']);
      draw();
    }
    function draw() {
      if (rows.length && rows[rows.length - 1].length === 2) rows[rows.length - 1].push(srtt, rttvar, rfc(), linux());
      table.innerHTML = '';
      table.append(h('tr', null, ['Sample R', 'What happened', 'SRTT', 'RTTVAR', 'RTO (RFC 6298, ≥ 1 s)', 'RTO (Linux, SRTT + max(4·RTTVAR, 200 ms))'].map((c) => h('th', null, c))));
      rows.slice(-8).forEach(([r, what, a, b, c, d]) => table.append(h('tr', null,
        h('td', null, r), h('td', null, what), h('td', null, a == null ? '—' : ms(a)), h('td', null, b == null ? '—' : ms(b)), h('td', null, h('b', null, ms(c))), h('td', null, h('b', null, ms(d))))));
    }
    controls.append(kit.btn('+ RTT 100 ms', () => sample(100), 'primary'), kit.btn('+ RTT 120 ms', () => sample(120)), kit.btn('+ spike 400 ms', () => sample(400)),
      kit.btn('⏰ Timeout', timeout), kit.btn('↺ Reset', reset));
    stage.append(h('div', { class: 'sim-try' }, h('b', null, 'Try: '), 'add a few 100 ms samples and watch RTTVAR shrink, so the RTO tightens. Then add one spike: RTTVAR jumps and the RTO widens. Press Timeout twice to see the backoff.'),
      h('div', { class: 'tx-scroll' }, table));
    reset();
  };

  // =====================================================================
  // 6. Congestion window over time: slow start, AIMD, CUBIC, timeouts
  // =====================================================================
  SD.widgets['tcp-cwnd'] = (root) => {
    const R = 100, RTT = 0.1, C = 0.4, BETA = 0.7, MSS = 1460;
    const { controls, stage, footer } = kit.shell(root);
    let algo = 'cubic', iw = 10, cap = 40, rand = false, timer = null, S;
    const W = 720, H = 316, ML = 46, MR = 14, MT = 32, MB = 38;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'cw-svg', role: 'img', 'aria-label': 'Congestion window over time' });
    const phase = h('div', { class: 'flow-text' });
    const st = { r: kit.stat('Round trip'), c: kit.stat('cwnd'), ss: kit.stat('ssthresh'), tp: kit.stat('≈ throughput at 100 ms RTT') };
    stage.append(h('div', { class: 'tx-scroll' }, svg));
    footer.append(phase, h('div', { class: 'stats' }, Object.values(st)));

    function reset() {
      S = { r: 0, cwnd: iw, ss: Infinity, wmax: 0, k: 0, t0: null, cE: 0, hist: [{ r: 0, c: iw, ss: Infinity }], marks: [], pend: null, phase: 'Slow start: cwnd doubles every round trip until something is lost.' };
      draw();
    }
    function loss(type) {
      const c = S.cwnd;
      if (type === 'rto') {
        S.ss = Math.max(algo === 'cubic' ? c * BETA : c / 2, 2); S.wmax = c; S.cwnd = 1; S.t0 = null;
        S.phase = 'Timeout: the worst case. cwnd falls to 1 segment and slow start begins again, up to ssthresh.';
      } else if (algo === 'tahoe') {
        S.ss = Math.max(Math.floor(c / 2), 2); S.cwnd = 1;
        S.phase = 'Tahoe (1988): any loss sends cwnd back to 1, then slow start to half the old window.';
      } else if (algo === 'reno') {
        S.ss = Math.max(Math.floor(c / 2), 2); S.cwnd = S.ss;
        S.phase = 'Reno fast recovery: halve cwnd (multiplicative decrease), then +1 segment per round trip (additive increase).';
      } else {
        S.wmax = c; S.cwnd = Math.max(c * BETA, 2); S.ss = S.cwnd; S.t0 = S.r; S.cE = S.cwnd; S.k = Math.cbrt((S.wmax - S.cE) / C);
        S.phase = 'CUBIC: remember the window where loss happened (Wmax), cut to 70%, then grow along a cubic curve.';
      }
      S.marks.push({ r: S.r, c, type });
    }
    function grow() {
      if (S.cwnd < S.ss) { S.cwnd = Math.min(S.cwnd * 2, S.ss); S.phase = 'Slow start: +1 segment per ACK, so cwnd doubles every round trip.'; return; }
      if (algo === 'cubic' && S.wmax > 0) {
        if (S.t0 == null) { S.t0 = S.r - 1; S.cE = S.cwnd; S.k = Math.cbrt(Math.max(0, S.wmax - S.cE) / C); }
        const t = (S.r - S.t0) * RTT;
        S.cwnd = Math.max(S.cwnd, C * Math.pow(t - S.k, 3) + S.wmax);
        S.phase = S.cwnd < S.wmax * 0.97 ? 'CUBIC: climbing quickly back toward the last maximum…'
          : S.cwnd <= S.wmax * 1.03 ? 'CUBIC: flat near the last maximum (careful, that is where loss happened).' : 'CUBIC: past the old maximum, probing faster for new bandwidth.';
      } else { S.cwnd += 1; S.phase = 'Congestion avoidance: +1 segment per round trip (additive increase).'; }
    }
    function round() {
      if (S.r >= R) { stop(); return; }
      S.r++;
      let ev = S.pend; S.pend = null;
      if (!ev && S.cwnd > cap) ev = 'dup';
      if (!ev && rand && Math.random() < 0.02) ev = 'dup';
      if (ev) loss(ev); else grow();
      S.hist.push({ r: S.r, c: S.cwnd, ss: S.ss });
      draw();
    }
    function draw() {
      const yMax = Math.max(20, Math.ceil(Math.max(cap * 1.35, ...S.hist.map((p) => p.c)) / 10) * 10);
      const X = (r) => ML + (r / R) * (W - ML - MR), Y = (v) => MT + (1 - v / yMax) * (H - MT - MB);
      svg.innerHTML = '';
      const step = yMax <= 60 ? 10 : 20;
      for (let v = 0; v <= yMax; v += step) svg.append(s('line', { x1: ML, x2: W - MR, y1: Y(v), y2: Y(v), class: 'cw-grid' }), s('text', { x: ML - 8, y: Y(v) + 4, class: 'cw-ax end' }, v));
      for (let r = 0; r <= R; r += 10) svg.append(s('text', { x: X(r), y: H - MB + 16, class: 'cw-ax' }, r));
      svg.append(s('text', { x: (ML + W - MR) / 2, y: H - 4, class: 'cw-ax' }, 'round trips (≈ 100 ms each)'),
        s('text', { x: 12, y: (MT + H - MB) / 2, class: 'cw-ax', transform: `rotate(-90 12 ${(MT + H - MB) / 2})` }, 'cwnd (segments)'));
      svg.append(s('line', { x1: ML, x2: W - MR, y1: Y(cap), y2: Y(cap), class: 'cw-cap' }),
        s('text', { x: W - MR - 4, y: Y(cap) - 6, class: 'cw-note end bad' }, `bottleneck + queue full at ${cap} segments`));
      let d = '';
      S.hist.forEach((p, j) => { if (p.ss !== Infinity) d += `${j && S.hist[j - 1].ss !== Infinity ? 'L' : 'M'}${X(p.r).toFixed(1)},${Y(Math.min(p.ss, yMax)).toFixed(1)}`; });
      if (d) svg.append(s('path', { d, class: 'cw-ss' }));
      svg.append(s('polyline', { points: S.hist.map((p) => `${X(p.r).toFixed(1)},${Y(p.c).toFixed(1)}`).join(' '), class: 'cw-line' }));
      S.marks.forEach((m) => svg.append(s('circle', { cx: X(m.r), cy: Y(Math.min(m.c, yMax)), r: 4.5, class: 'cw-mark ' + m.type })));
      const last = S.hist[S.hist.length - 1];
      svg.append(s('circle', { cx: X(last.r), cy: Y(last.c), r: 5, class: 'cw-end' }));
      svg.append(s('g', { class: 'cw-legend', transform: `translate(${ML + 4},12)` },
        s('line', { x1: 0, x2: 22, y1: 0, y2: 0, class: 'cw-line' }), s('text', { x: 28, y: 4, class: 'cw-note' }, 'cwnd'),
        s('line', { x1: 74, x2: 96, y1: 0, y2: 0, class: 'cw-ss' }), s('text', { x: 102, y: 4, class: 'cw-note' }, 'ssthresh'),
        s('circle', { cx: 170, cy: 0, r: 4.5, class: 'cw-mark dup' }), s('text', { x: 180, y: 4, class: 'cw-note' }, '3 dup ACKs'),
        s('circle', { cx: 262, cy: 0, r: 4.5, class: 'cw-mark rto' }), s('text', { x: 272, y: 4, class: 'cw-note' }, 'timeout')));
      phase.textContent = S.phase;
      st.r.set(`${S.r} / ${R}`);
      st.c.set(`${S.cwnd.toFixed(S.cwnd < 10 ? 1 : 0)} seg · ${n0(S.cwnd * MSS / 1024)} KB`);
      st.ss.set(S.ss === Infinity ? '∞ (not set yet)' : S.ss.toFixed(0));
      st.tp.set(`${(S.cwnd * MSS * 8 / RTT / 1e6).toFixed(1)} Mbit/s`);
    }
    const playBtn = kit.btn('▶ Run', () => (timer ? stop() : start()), 'primary');
    function start() { if (S.r >= R) reset(); timer = SD.every(round, 150); playBtn.textContent = '⏸ Pause'; }
    function stop() { if (timer) clearInterval(timer); timer = null; playBtn.textContent = '▶ Run'; }
    controls.append(playBtn, kit.btn('Step', round),
      kit.pills([['cubic', 'CUBIC'], ['reno', 'Reno'], ['tahoe', 'Tahoe']], algo, (v) => { algo = v; stop(); reset(); }),
      kit.pills([[10, 'IW 10'], [1, 'IW 1']], iw, (v) => { iw = +v; stop(); reset(); }),
      kit.btn('⚡ 3 dup ACKs', () => { S.pend = 'dup'; if (!timer) round(); }),
      kit.btn('⏰ Timeout', () => { S.pend = 'rto'; if (!timer) round(); }),
      kit.slider('Bottleneck (segments)', 16, 80, 4, cap, (v) => { cap = v; draw(); }),
      kit.toggle('Random loss', (v) => { rand = v; }),
      kit.btn('↺ Reset', () => { stop(); reset(); }));
    reset();
  };
})(window.SD);
