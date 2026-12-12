// TCP from the ground up: one long question with a chapter-by-chapter deep dive.
(function (SD) {
  'use strict';

  // ---------- static figures (colours come from CSS tokens, so both themes work) ----------
  const head = (id, cls = '') => `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="tx-head ${cls}"/></marker>`;

  const FIG_ENCAP = `<svg viewBox="0 0 760 186" class="tx-svg" role="img" aria-label="An Ethernet frame contains an IP packet, which contains a TCP segment">
  <path class="tx-brk" d="M120 32 V24 H660 V32"/><text x="390" y="17" class="c b">IP packet · up to 1,500 bytes (the MTU)</text>
  <path class="tx-brk" d="M220 56 V48 H660 V56"/><text x="440" y="42" class="c b">TCP segment</text>
  <rect x="20" y="62" width="100" height="46" rx="6" class="tx-box"/><text x="70" y="82" class="c b">Ethernet</text><text x="70" y="99" class="c m">14 B</text>
  <rect x="120" y="62" width="100" height="46" rx="6" class="tx-ip"/><text x="170" y="82" class="c b">IP header</text><text x="170" y="99" class="c m">20 B (IPv6: 40)</text>
  <rect x="220" y="62" width="100" height="46" rx="6" class="tx-acc"/><text x="270" y="82" class="c b">TCP header</text><text x="270" y="99" class="c m">20–60 B</text>
  <rect x="320" y="62" width="340" height="46" rx="6" class="tx-good"/><text x="490" y="82" class="c b">Payload: your bytes</text><text x="490" y="99" class="c m">up to the MSS, usually 1,460 B</text>
  <rect x="660" y="62" width="80" height="46" rx="6" class="tx-box"/><text x="700" y="82" class="c b">FCS</text><text x="700" y="99" class="c m">4 B</text>
  <path class="tx-brk" d="M20 116 V124 H740 V116"/><text x="380" y="142" class="c b">Ethernet frame · up to 1,518 bytes</text>
  <text x="380" y="172" class="c m">MSS = MTU 1,500 − IP header 20 − TCP header 20 = 1,460 bytes   (boxes not to scale)</text>
</svg>`;

  const FIG_QUEUES = `<svg viewBox="0 0 820 196" class="tx-svg" role="img" aria-label="SYN queue and accept queue inside a listening server">
  <defs>${head('txq-h')}</defs>
  <rect x="10" y="62" width="110" height="56" rx="8" class="tx-box"/><text x="65" y="95" class="c b">Client</text>
  <line x1="122" y1="90" x2="196" y2="90" class="tx-line" marker-end="url(#txq-h)"/><text x="158" y="80" class="c m">SYN</text>
  <rect x="200" y="52" width="200" height="76" rx="8" class="tx-warn"/><text x="300" y="78" class="c b">SYN queue</text><text x="300" y="97" class="c m">half-open · SYN_RCVD</text><text x="300" y="114" class="c m">SYN+ACK sent, waiting</text>
  <line x1="402" y1="90" x2="476" y2="90" class="tx-line" marker-end="url(#txq-h)"/><text x="438" y="80" class="c m">final ACK</text>
  <rect x="480" y="52" width="190" height="76" rx="8" class="tx-good"/><text x="575" y="78" class="c b">Accept queue</text><text x="575" y="97" class="c m">ESTABLISHED</text><text x="575" y="114" class="c m">waiting for accept()</text>
  <line x1="672" y1="90" x2="716" y2="90" class="tx-line" marker-end="url(#txq-h)"/><text x="694" y="80" class="c m">accept()</text>
  <rect x="720" y="62" width="90" height="56" rx="8" class="tx-ip"/><text x="765" y="95" class="c b">Your app</text>
  <text x="300" y="156" class="c m">Full (SYN flood)? → SYN cookies:</text><text x="300" y="173" class="c m">no state stored, it is encoded in the ISN</text>
  <text x="575" y="156" class="c m">Full (app accepts too slowly)?</text><text x="575" y="173" class="c m">→ server ignores the ACK, retries later</text>
</svg>`;

  const FIG_SEQSPACE = `<svg viewBox="0 0 820 196" class="tx-svg" role="img" aria-label="The sender's sequence space split into four zones">
  <path class="tx-brk" d="M220 54 V44 H660 V54"/><text x="440" y="36" class="c b">send window = min(cwnd, rwnd)</text>
  <rect x="20" y="62" width="200" height="46" class="tx-good"/><text x="120" y="82" class="c b">Sent &amp; ACKed</text><text x="120" y="99" class="c m">can be freed</text>
  <rect x="220" y="62" width="260" height="46" class="tx-warn"/><text x="350" y="82" class="c b">In flight</text><text x="350" y="99" class="c m">sent, not ACKed yet</text>
  <rect x="480" y="62" width="180" height="46" class="tx-acc"/><text x="570" y="82" class="c b">Usable window</text><text x="570" y="99" class="c m">may send right now</text>
  <rect x="660" y="62" width="140" height="46" class="tx-box"/><text x="730" y="82" class="c b">Not yet</text><text x="730" y="99" class="c m">beyond the window</text>
  <line x1="220" y1="110" x2="220" y2="128" class="tx-line"/><text x="220" y="146" class="c b">SND.UNA</text><text x="220" y="163" class="c m">oldest unACKed byte</text>
  <line x1="480" y1="110" x2="480" y2="128" class="tx-line"/><text x="480" y="146" class="c b">SND.NXT</text><text x="480" y="163" class="c m">next byte to send</text>
  <line x1="660" y1="110" x2="660" y2="128" class="tx-line"/><text x="660" y="146" class="c b">SND.UNA + window</text><text x="660" y="163" class="c m">right edge</text>
  <text x="410" y="190" class="c m">byte numbers increase →</text>
</svg>`;

  const FIG_HOST = `<svg viewBox="0 0 820 300" class="tx-svg" role="img" aria-label="Where TCP's buffers live on each host">
  <defs>${head('txh-h')}${head('txh-g', 'good')}</defs>
  <text x="170" y="18" class="c b">Client host</text><text x="650" y="18" class="c b">Server host</text>
  <rect x="20" y="28" width="300" height="46" rx="8" class="tx-ip"/><text x="170" y="47" class="c b">Your app</text><text x="170" y="64" class="c m">write(fd, buf) · read(fd, buf)</text>
  <rect x="500" y="28" width="300" height="46" rx="8" class="tx-ip"/><text x="650" y="47" class="c b">Your app</text><text x="650" y="64" class="c m">write(fd, buf) · read(fd, buf)</text>
  <line x1="20" y1="88" x2="320" y2="88" class="tx-dash"/><line x1="500" y1="88" x2="800" y2="88" class="tx-dash"/>
  <text x="410" y="84" class="c m">user space</text><text x="410" y="100" class="c m">kernel</text>
  <rect x="20" y="104" width="140" height="52" rx="8" class="tx-warn"/><text x="90" y="125" class="c b">Send buffer</text><text x="90" y="142" class="c m">kept until ACKed</text>
  <rect x="180" y="104" width="140" height="52" rx="8" class="tx-good"/><text x="250" y="125" class="c b">Receive buffer</text><text x="250" y="142" class="c m">waits for read()</text>
  <rect x="500" y="104" width="140" height="52" rx="8" class="tx-warn"/><text x="570" y="125" class="c b">Send buffer</text><text x="570" y="142" class="c m">kept until ACKed</text>
  <rect x="660" y="104" width="140" height="52" rx="8" class="tx-good"/><text x="730" y="125" class="c b">Receive buffer</text><text x="730" y="142" class="c m">free space = rwnd</text>
  <rect x="20" y="170" width="300" height="46" rx="8" class="tx-acc"/><text x="170" y="189" class="c b">TCP</text><text x="170" y="206" class="c m">seq/ack · timers · cwnd · rwnd</text>
  <rect x="500" y="170" width="300" height="46" rx="8" class="tx-acc"/><text x="650" y="189" class="c b">TCP</text><text x="650" y="206" class="c m">reorders · ACKs · advertises window</text>
  <rect x="20" y="230" width="300" height="40" rx="8" class="tx-box"/><text x="170" y="255" class="c b">IP → driver → NIC</text>
  <rect x="500" y="230" width="300" height="40" rx="8" class="tx-box"/><text x="650" y="255" class="c b">NIC → driver → IP</text>
  <line x1="90" y1="74" x2="90" y2="102" class="tx-line" marker-end="url(#txh-h)"/>
  <line x1="90" y1="156" x2="90" y2="168" class="tx-line" marker-end="url(#txh-h)"/>
  <line x1="90" y1="216" x2="90" y2="228" class="tx-line" marker-end="url(#txh-h)"/>
  <line x1="322" y1="244" x2="496" y2="244" class="tx-line" marker-end="url(#txh-h)"/><text x="410" y="236" class="c m">data segments →</text>
  <line x1="498" y1="260" x2="324" y2="260" class="tx-line good" marker-end="url(#txh-g)"/><text x="410" y="282" class="c m">← ACK + window size</text>
  <line x1="730" y1="230" x2="730" y2="218" class="tx-line" marker-end="url(#txh-h)"/>
  <line x1="730" y1="170" x2="730" y2="158" class="tx-line" marker-end="url(#txh-h)"/>
  <line x1="730" y1="104" x2="730" y2="76" class="tx-line" marker-end="url(#txh-h)"/>
</svg>`;

  const FIG_TIMEWAIT = `<svg viewBox="0 0 760 292" class="tx-svg" role="img" aria-label="Why the active closer waits in TIME_WAIT">
  <defs>${head('txt-h')}${head('txt-w', 'warn')}${head('txt-g', 'good')}</defs>
  <text x="150" y="18" class="c b">Client (closes first)</text><text x="610" y="18" class="c b">Server</text>
  <line x1="150" y1="28" x2="150" y2="282" class="tx-life"/><line x1="610" y1="28" x2="610" y2="282" class="tx-life"/>
  <line x1="150" y1="44" x2="608" y2="68" class="tx-line warn" marker-end="url(#txt-w)"/><text x="380" y="48" class="c">FIN</text>
  <text x="138" y="48" class="e m">FIN_WAIT_1</text><text x="622" y="72" class="m">CLOSE_WAIT</text>
  <line x1="610" y1="82" x2="152" y2="106" class="tx-line good" marker-end="url(#txt-g)"/><text x="380" y="86" class="c">ACK</text>
  <text x="138" y="108" class="e m">FIN_WAIT_2</text>
  <line x1="610" y1="120" x2="152" y2="144" class="tx-line warn" marker-end="url(#txt-w)"/><text x="380" y="124" class="c">FIN</text>
  <text x="622" y="124" class="m">LAST_ACK</text><text x="138" y="148" class="e b">TIME_WAIT</text>
  <line x1="150" y1="158" x2="380" y2="170" class="tx-line bad"/><text x="380" y="176" class="c bad">✕</text><text x="270" y="156" class="c">last ACK, lost</text>
  <text x="622" y="196" class="m">timer fires, resend FIN</text>
  <line x1="610" y1="202" x2="152" y2="226" class="tx-line warn" marker-end="url(#txt-w)"/><text x="380" y="206" class="c">FIN (again)</text>
  <line x1="150" y1="238" x2="608" y2="262" class="tx-line good" marker-end="url(#txt-g)"/><text x="380" y="242" class="c">ACK: the client is still there to answer</text>
  <text x="622" y="266" class="m">CLOSED</text>
  <line x1="128" y1="156" x2="128" y2="280" class="tx-line warn"/><text x="118" y="214" class="e m">waits 2×MSL</text><text x="118" y="230" class="e m">(Linux: 60 s)</text>
</svg>`;

  const box = (x, y, cls, a, b) => `<rect x="${x}" y="${y}" width="80" height="42" rx="7" class="${cls}"/><text x="${x + 40}" y="${y + 18}" class="c b">${a}</text><text x="${x + 40}" y="${y + 34}" class="c m">${b}</text>`;
  const FIG_HOL = `<svg viewBox="0 0 760 206" class="tx-svg" role="img" aria-label="Head-of-line blocking in TCP compared with QUIC">
  <text x="20" y="44" class="b">TCP + HTTP/2</text><text x="20" y="61" class="m">one ordered byte stream</text>
  ${box(170, 26, 'tx-good', 'A1', 'delivered')}${box(258, 26, 'tx-good', 'B1', 'delivered')}${box(346, 26, 'tx-good', 'C1', 'delivered')}${box(434, 26, 'tx-bad', 'A2', 'lost ✕')}${box(522, 26, 'tx-warn', 'B2', 'arrived, waits')}${box(610, 26, 'tx-warn', 'C2', 'arrived, waits')}
  <text x="430" y="90" class="c m">B2 and C2 belong to other requests, but the app can’t read them until A2 is resent</text>
  <text x="20" y="136" class="b">QUIC + HTTP/3</text><text x="20" y="153" class="m">ordered per stream</text>
  ${box(170, 118, 'tx-good', 'A1', 'delivered')}${box(258, 118, 'tx-good', 'B1', 'delivered')}${box(346, 118, 'tx-good', 'C1', 'delivered')}${box(434, 118, 'tx-bad', 'A2', 'lost ✕')}${box(522, 118, 'tx-good', 'B2', 'delivered')}${box(610, 118, 'tx-good', 'C2', 'delivered')}
  <text x="430" y="182" class="c m">only stream A waits for the resend; B and C carry on</text>
</svg>`;

  const table = (head, rows) => `<div class="tx-tablewrap"><table class="cmp-table"><tr>${head.map((x) => `<th>${x}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;

  // ---------- the chapters ----------
  const DEEP = [
    { t: 'What TCP promises on top of IP', b: [`
<p>IP moves <b>packets</b> between machines on a best-effort basis. A packet can be dropped (a full router queue, radio noise), duplicated, delayed, reordered, or sent down a different path halfway through a conversation. IP tells nobody when that happens.</p>
<p>TCP (specified in RFC 9293, which replaced the original RFC 793) runs inside the operating system kernel on both machines and turns those packets into something an application can rely on:</p>
<ul>
<li><b>Reliable</b>: every byte arrives, or the app gets an error such as <code>ETIMEDOUT</code> or <code>ECONNRESET</code>. Data is never lost silently.</li>
<li><b>Ordered</b>: bytes come out of <code>read()</code> in exactly the order they went into <code>write()</code>.</li>
<li><b>A byte stream</b>: there are no message boundaries. Two writes can come out as one read, and one write can come out as three.</li>
<li><b>Full-duplex and connection-oriented</b>: both sides can send at the same time, over a connection with an explicit setup and teardown.</li>
<li><b>Flow control</b>: the sender never sends more than the receiver has room for.</li>
<li><b>Congestion control</b>: the sender backs off when the network is overloaded and shares links fairly with other connections.</li>
</ul>
<p>What TCP does <b>not</b> give you: encryption (TLS adds that on top), message framing, any upper bound on delay (it keeps retrying, so latency can grow a lot), or proof that the other <i>application</i> processed your data. An ACK means “the peer’s kernel has these bytes”, not “your order was saved”.</p>
<p>Each chunk TCP sends is called a <b>segment</b>: a TCP header plus some of your bytes. It travels inside an IP packet, which travels inside a link-layer frame such as Ethernet:</p>`,
      { type: 'svg', svg: FIG_ENCAP, cap: 'Each layer wraps the one above it. The router in the middle only reads the IP header; TCP headers are read only by the two end hosts (and by firewalls and load balancers that inspect them).' },
      `<p>The largest payload in one segment is the <b>MSS</b> (Maximum Segment Size). Each side announces the MSS it can receive in its SYN. It is 1,460 bytes on ordinary Ethernet with IPv4, 1,440 with IPv6 (its header is 40 bytes), 1,448 when the 12-byte timestamp option is on, and smaller over VPNs and tunnels that add headers of their own.</p>`] },

    { t: 'Connections, ports and the 4-tuple', b: `
<p>A TCP connection is identified by four values: <b>(source IP, source port, destination IP, destination port)</b>. The kernel matches every incoming segment to its socket using this 4-tuple.</p>
<ul>
<li>A server <b>listens</b> on one port, say 443. Each connection it accepts is a separate socket with its own 4-tuple, so one port can serve <b>millions</b> of connections: the client IP and port differ for each. The real limits are memory, file descriptors and CPU, not the 65,535 port numbers.</li>
<li>The client side gets an <b>ephemeral port</b> chosen by the OS (Linux default range 32768–60999, about 28,000 ports). One client machine talking to <i>one</i> server IP and port can therefore hold at most about 28,000 connections at once, which matters for proxies, load balancers and crawlers.</li>
<li>A <b>socket</b> is the app’s handle to one end of a connection: a file descriptor backed by kernel state (sequence numbers, timers, buffers, congestion state).</li>
<li>A <b>Layer-4 load balancer</b> forwards TCP segments and often keeps a single client-to-backend connection. A <b>Layer-7</b> load balancer or reverse proxy (NGINX, Envoy, AWS ALB) ends the client’s connection and opens a <b>second, separate</b> TCP connection to the backend. Each of the two has its own handshake, window, congestion state and timeouts.</li>
</ul>` },

    { t: 'The TCP header, field by field', b: [`
<p>Every segment starts with this header. The fixed part is 20 bytes; options can add up to 40 more. Bits are numbered left to right in each 32-bit row, and multi-byte numbers are sent big-endian (“network byte order”).</p>`,
      { type: 'widget', id: 'tcp-header' }] },

    { t: 'The three-way handshake in depth', b: [`
<p>Before any data moves, both sides must agree on two starting sequence numbers (one for each direction) and on optional features. That takes three segments and costs <b>one round trip</b>:</p>
<ol>
<li><b>SYN</b>, client → server: “My byte numbers start at ISN<sub>c</sub>, and this is what I support.” Client enters <code>SYN_SENT</code>.</li>
<li><b>SYN+ACK</b>, server → client: “I have yours (<code>ack = ISN<sub>c</sub> + 1</code>). Mine start at ISN<sub>s</sub>.” Server enters <code>SYN_RCVD</code>.</li>
<li><b>ACK</b>, client → server: “I have yours (<code>ack = ISN<sub>s</sub> + 1</code>).” Both sides are now <code>ESTABLISHED</code>.</li>
</ol>
<h4>Why three messages and not two?</h4>
<p>Each direction’s starting number has to be <i>sent and confirmed</i>. The SYN carries the client’s number; the SYN+ACK confirms it and carries the server’s; the last ACK confirms the server’s. With only two messages the server could never be sure the client received its ISN.</p>
<p>Three messages also protect against <b>old duplicate SYNs</b>. Suppose a SYN from a long-gone connection attempt finally arrives. The server answers SYN+ACK; the client knows it never asked for this connection, so it replies <b>RST</b> instead of ACK, and no ghost connection is created.</p>
<h4>Why a random ISN instead of 0?</h4>
<ul>
<li>Delayed segments from an <b>earlier connection with the same 4-tuple</b> may still be in the network. A fresh, distant starting number makes them fall outside the new connection’s valid window.</li>
<li><b>Security</b>: with predictable ISNs, an attacker who can’t see the traffic can forge segments the receiver will accept (blind spoofing; the 1994 Mitnick attack used exactly this). Modern stacks compute the ISN from a clock plus a keyed hash of the 4-tuple (RFC 6528).</li>
</ul>
<p>The SYN and the FIN each <b>consume one sequence number</b> even though they carry no data. That is why the reply is <code>ack = ISN + 1</code> and why the first data byte is numbered ISN + 1.</p>
<h4>What the SYNs negotiate (TCP options)</h4>
<ul>
<li><b>MSS</b>: the largest payload this side wants to receive.</li>
<li><b>Window scale</b>: a shift count (0–14) applied to the 16-bit window field for the whole connection. It takes effect only if both SYNs carry it.</li>
<li><b>SACK permitted</b>: “you may tell me exactly which byte ranges you have received.”</li>
<li><b>Timestamps</b>: allow an RTT measurement on every ACK, and PAWS (protection against wrapped sequence numbers on fast links).</li>
<li><b>TFO cookie</b> (optional): TCP Fast Open lets a returning client put data in its SYN.</li>
</ul>
<h4>When a handshake segment is lost</h4>
<ul>
<li><b>SYN lost</b>: the client resends after 1 s, then waits 2, 4, 8, 16 and 32 s. Linux gives up after 6 retries, about <b>127 s</b> in total. That is why connecting to a host behind a firewall that silently drops packets “hangs” for about two minutes, while a closed port fails instantly with RST (“connection refused”).</li>
<li><b>SYN+ACK lost</b>: the client resends its SYN, and the server also resends its SYN+ACK on a timer (Linux: 5 retries).</li>
<li><b>Final ACK lost</b>: the client already considers itself connected and may send data. That data segment also has the ACK flag set, so the server completes the handshake when it arrives.</li>
</ul>
<h4>Inside the server: two queues</h4>`,
      { type: 'svg', svg: FIG_QUEUES, cap: '<code>listen(fd, backlog)</code> creates both queues. On Linux, <code>ss -ltn</code> shows the current accept-queue length in <code>Recv-Q</code> and its limit in <code>Send-Q</code>.' },
      `<p>A <b>SYN flood</b> sends huge numbers of SYNs from spoofed addresses so the SYN queue fills and real clients get no answer. <b>SYN cookies</b> (on by default in Linux) defend against it: when the queue is full the server stores nothing and instead encodes the essentials (the MSS, a time counter and a keyed hash of the 4-tuple) into its own ISN. When a genuine final ACK arrives carrying <code>ack = cookie + 1</code>, the server checks the hash and rebuilds the connection from it. The cost is that some options can be lost.</p>
<p>The accept queue holds at most <code>min(backlog, net.core.somaxconn)</code> connections (somaxconn defaults to 4096 since Linux 5.4; it used to be 128). If the app calls <code>accept()</code> too slowly the queue fills and new handshakes stall.</p>
<h4>Edge cases</h4>
<ul>
<li><b>Simultaneous open</b>: both sides send SYN at the same moment. Each answers with SYN+ACK and the connection forms in four segments without anyone listening. NAT hole punching relies on this.</li>
<li><b>TCP Fast Open</b> (RFC 7413): after a first connection gives the client a cookie, later SYNs can carry request data, saving one round trip. Middleboxes often get in the way, so it is not widely used; TLS 1.3 0-RTT and QUIC address the same cost at a higher layer.</li>
<li><b>The real price</b>: TCP takes 1 RTT, then TLS 1.3 adds 1 more (TLS 1.2 adds 2). At 100 ms RTT that is 200 ms before the first request byte. Reusing connections (HTTP keep-alive, connection pools) skips all of it.</li>
</ul>`] },

    { t: 'Sequence numbers and acknowledgements', b: [`
<p>TCP numbers <b>bytes</b>, not packets. A segment with <code>seq=5001</code> and 1,460 bytes of payload carries bytes 5001–6460, and the next segment starts at 6461.</p>
<p>The <b>acknowledgment number</b> is the <b>next byte the receiver expects</b>. <code>ack=6461</code> means “I have every byte up to 6460.” It is <b>cumulative</b>: one ACK confirms everything before it, so a lost ACK usually does no harm, because the next ACK covers the same bytes.</p>
<h4>The sender’s view of the byte stream</h4>`,
      { type: 'svg', svg: FIG_SEQSPACE, cap: 'An ACK moves SND.UNA to the right; a bigger window moves the right edge to the right. The window slides along the stream, which is why this is called a <b>sliding window</b>. The receiver keeps the mirror image: RCV.NXT (next byte expected) and RCV.NXT + RCV.WND.' },
      `<h4>How ACKs behave in practice</h4>
<ul>
<li><b>Piggybacking</b>: the ACK field is in every segment, so data flowing the other way carries the acknowledgement for free.</li>
<li><b>Delayed ACK</b>: receivers don’t ACK each segment immediately. They ACK at least every second full-sized segment, or when a short timer expires (Linux: 40–200 ms; Windows: 200 ms; the standard allows up to 500 ms). This roughly halves the number of ACKs.</li>
<li><b>Immediate ACK</b>: when a segment arrives <b>out of order</b>, or fills a hole, the receiver ACKs at once so the sender hears about the problem quickly.</li>
<li><b>Duplicate ACK</b>: an ACK that repeats the previous ack number because a later segment arrived while an earlier one is still missing. Three in a row trigger <b>fast retransmit</b>.</li>
<li><b>SACK</b> (Selective Acknowledgment, RFC 2018): an option listing up to 3–4 byte ranges received <i>beyond</i> the hole, for example <code>ack=6461, SACK 7921–12301</code>. The sender then resends only what is really missing. <b>D-SACK</b> reports a segment that arrived twice, which tells the sender a retransmission was unnecessary (so the network probably reordered packets rather than losing them).</li>
<li>Out-of-order bytes wait in the receiver’s <b>out-of-order queue</b>. The app can’t read them until the hole is filled.</li>
</ul>
<h4>Worked example (the same numbers as the timeline above)</h4>
${table(['Segment', 'seq', 'len', 'Bytes carried', 'Receiver answers'], [
  ['1', '5001', '1460', '5001–6460', '<code>ack 6461</code>'],
  ['2', '6461', '1460', '6461–7920', '✕ lost, nothing'],
  ['3', '7921', '1460', '7921–9380', '<code>ack 6461</code>, SACK 7921–9381 (dup 1)'],
  ['4', '9381', '1460', '9381–10840', '<code>ack 6461</code>, SACK 7921–10841 (dup 2)'],
  ['5', '10841', '1460', '10841–12300', '<code>ack 6461</code>, SACK 7921–12301 (dup 3) → fast retransmit'],
  ['2, resent', '6461', '1460', '6461–7920', '<code>ack 12301</code>: jumps, everything is in order now'],
])}
<p>Sequence numbers are 32 bits, so they wrap after 4 GiB. At 10 Gbit/s that happens about every 3.4 seconds, faster than an old segment might linger in the network. The timestamp option’s <b>PAWS</b> check rejects segments whose timestamp is older than what the connection has already seen.</p>`] },

    { t: 'Playground: ACKs move the window', b: [`
<p>The sender may have only one <b>window</b> of unacknowledged data in flight. Each ACK slides the window to the right and lets new segments go. Below, one box is a 1,000-byte segment, data and ACKs each take 2 ticks to cross the network (so RTT = 4 ticks), and the sender can put one segment on the wire per tick.</p>
<ul>
<li>Window <b>1</b> is stop-and-wait: one segment, then idle until its ACK returns. The link is busy a quarter of the time.</li>
<li>Window <b>4</b> equals the <b>bandwidth-delay product</b> here (1 segment per tick × 4 ticks), so the pipe stays full. A bigger window doesn’t make it faster.</li>
<li>Click <b>Drop next data segment</b> and watch: the receiver buffers what comes next, sends duplicate ACKs, and the sender fast-retransmits after the third.</li>
<li>Drop an <b>ACK</b> instead: the next cumulative ACK covers it, so nothing is resent.</li>
<li>Set the window to <b>8</b> and drop two segments a couple of ticks apart, once with <b>SACK</b> on and once off. With SACK both holes are resent together; without it the sender finds the second hole one round trip later (a “partial ACK”).</li>
<li>Try the same two drops with window <b>4</b>: too few later segments arrive to produce 3 duplicate ACKs, so the timer has to fire. Small windows recover slowly, which is the case RACK and tail loss probes (next chapter) were built for.</li>
</ul>`,
      { type: 'widget', id: 'tcp-ack' }] },

    { t: 'Retransmission: timers and fast retransmit', b: [`
<p>TCP has two ways of deciding that a segment was lost.</p>
<h4>1. The retransmission timer (RTO)</h4>
<p>Every ACK gives the sender a round-trip-time sample. It keeps a smoothed average and a measure of how much the RTT varies (RFC 6298):</p>
<pre class="tx-pre">first sample R:   SRTT   = R
                  RTTVAR = R / 2
each later R:     RTTVAR = ¾ · RTTVAR + ¼ · |SRTT − R|
                  SRTT   = ⅞ · SRTT   + ⅛ · R
                  RTO    = SRTT + 4 · RTTVAR       <span class="c">RFC minimum 1 s; Linux uses SRTT + max(4·RTTVAR, 200 ms)</span></pre>
<p>If the oldest unacknowledged segment isn’t ACKed within the RTO, it is resent and the RTO <b>doubles</b> (exponential backoff: 0.2 s, 0.4 s, 0.8 s …, capped at 120 s on Linux). A timeout is the expensive path: the sender also drops its congestion window to one segment.</p>
<p><b>Karn’s algorithm</b>: never take an RTT sample from a retransmitted segment, because you can’t tell whether the ACK answers the first copy or the second. The timestamp option removes this ambiguity.</p>`,
      { type: 'widget', id: 'tcp-rto' },
      `<h4>2. Fast retransmit (duplicate ACKs)</h4>
<p>Waiting for the timer costs at least 200 ms. When later segments arrive but one is missing, the receiver sends duplicate ACKs. After <b>3 duplicate ACKs</b> (RFC 5681) the sender resends the missing segment immediately. Why three and not one? Networks reorder packets slightly, and one or two duplicates are often just reordering.</p>
<p>Then comes <b>fast recovery</b>. Since packets are still getting through, the sender halves its congestion window (Reno) or cuts it to 70% (CUBIC) instead of dropping to one segment, and keeps sending. NewReno (RFC 6582) handles several losses in one window; SACK-based recovery (RFC 6675) resends exactly the missing ranges.</p>
<h4>Modern Linux: RACK and tail loss probes</h4>
<ul>
<li><b>RACK</b> (RFC 8985) uses time instead of counting duplicates: if a segment sent <i>later</i> has already been ACKed and this one hasn’t, then after a short reordering allowance this one is declared lost. It works even when there aren’t three later segments to produce duplicate ACKs.</li>
<li><b>Tail Loss Probe</b>: if the <i>last</i> segments of a response are lost, no duplicate ACKs come back at all. After about two RTTs the sender resends the final segment as a probe, which brings back SACK information much sooner than a full RTO would.</li>
</ul>
<h4>When TCP gives up</h4>
<p>On an established connection Linux retries up to <code>tcp_retries2 = 15</code> times with backoff, which is about <b>15 minutes</b>, before the app gets <code>ETIMEDOUT</code>. A dead peer can therefore make a request hang for a very long time unless the application sets its own timeouts (or uses <code>TCP_USER_TIMEOUT</code>).</p>`] },

    { t: 'Flow control: the receive window', b: [`
<p>Incoming bytes wait in the receiver’s <b>receive buffer</b> until the app calls <code>read()</code>. If the app is slow, the buffer fills. Every segment the receiver sends carries a <b>window</b> value (<code>rwnd</code>): how many more bytes, starting at the ack number, it can accept right now. The sender must never have more than <code>rwnd</code> unacknowledged bytes outstanding.</p>`,
      { type: 'svg', svg: FIG_HOST, cap: '<code>write()</code> returns as soon as your bytes are copied into the kernel’s send buffer, long before the peer has them. The kernel keeps them there until they are ACKed, so it can resend them.' },
      `<h4>The window must cover the path</h4>
<p>To keep a link busy, the sender needs one round trip’s worth of data in flight. That amount is the <b>bandwidth-delay product</b> (BDP):</p>
<pre class="tx-pre">BDP            = bandwidth × RTT
               = 1 Gbit/s × 100 ms = 100 Mbit = 12.5 MB in flight

max throughput = window ÷ RTT
               = 65,535 B ÷ 0.1 s ≈ 5.2 Mbit/s    <span class="c">← the plain 16-bit window on a 1 Gbit/s link</span></pre>
<p>That is why <b>window scaling</b> exists: the shift count from the SYN multiplies the 16-bit field by up to 2<sup>14</sup>, allowing windows of about 1 GiB. Linux also <b>auto-tunes</b> buffer sizes between the min / default / max values in <code>net.ipv4.tcp_rmem</code> and <code>tcp_wmem</code> (commonly up to 6 MB and 4 MB). Long, fast paths such as cross-continent replication may need larger maximums.</p>
<h4>Zero window</h4>
<ul>
<li>When the receive buffer is full, the receiver advertises <code>win 0</code> and the sender stops.</li>
<li>When the app reads, the receiver sends a <b>window update</b>. A pure ACK is never retransmitted, so that update could be lost and both sides would wait forever. To prevent this the sender runs a <b>persist timer</b> and sends small <b>zero-window probes</b>, with backoff, until the window opens.</li>
<li>In tcpdump this shows up as <code>win 0</code>, and Wireshark labels it “TCP ZeroWindow”. It almost always means the receiving <b>application</b> is slow, not the network.</li>
</ul>
<h4>Silly window syndrome</h4>
<p>If a receiver announced every few freed bytes and the sender filled each gap at once, the link would carry 40 bytes of headers for every byte of data. The fixes: the receiver doesn’t announce a window increase until it is at least one MSS or half its buffer (Clark’s algorithm), and the sender holds small writes back (Nagle’s algorithm, chapter 10).</p>
<h4>Back-pressure</h4>
<p>If the send buffer is full, because the peer reads slowly or the network is slow, <code>write()</code> blocks, or returns <code>EAGAIN</code> on a non-blocking socket. That is how a slow consumer automatically slows a fast producer, end to end, without any extra protocol.</p>`] },

    { t: 'Congestion control: cwnd, slow start, CUBIC, BBR', b: [`
<p>Flow control protects the receiver. <b>Congestion control</b> protects the <b>network</b>. If every sender transmitted at full speed, router queues would overflow and most packets would be dropped; this “congestion collapse” actually happened on the early Internet in 1986, and Van Jacobson’s 1988 algorithms were the fix. The sender keeps a second limit, the <b>congestion window</b> (<code>cwnd</code>), which never appears on the wire:</p>
<pre class="tx-pre">bytes in flight ≤ min(cwnd, rwnd)</pre>
<p>TCP doesn’t know the speed of the path. It <b>probes</b>: it grows cwnd until a packet is lost (or marked), treats that as “too much”, backs off, and repeats.</p>
<h4>The phases</h4>
<ul>
<li><b>Slow start</b>: begin at the <b>initial window</b>, 10 segments (about 14.6 KB) since RFC 6928, and add one MSS for every ACK. That <b>doubles</b> cwnd every round trip. It is only “slow” compared with sending everything at once; the growth is exponential.</li>
<li><b>ssthresh</b> (slow-start threshold): once cwnd reaches it, switch to congestion avoidance.</li>
<li><b>Congestion avoidance</b>: add about one MSS per round trip (additive increase).</li>
<li><b>Loss detected by 3 duplicate ACKs</b>: multiplicative decrease. ssthresh = cwnd / 2 (Reno) or 0.7 × cwnd (CUBIC), and continue from there.</li>
<li><b>Loss detected by timeout</b>: something is badly wrong, so cwnd = 1 segment and slow start begins again.</li>
</ul>
<p>Together, additive increase and multiplicative decrease (<b>AIMD</b>) make competing connections converge toward a fair share of the bottleneck.</p>`,
      { type: 'widget', id: 'tcp-cwnd' },
      `<h4>Algorithms you will hear about</h4>
<ul>
<li><b>Reno / NewReno</b>: the classic sawtooth. Too slow for fast, long paths: going from 5,000 to 10,000 segments at +1 per RTT takes 5,000 round trips, over 8 minutes at 100 ms.</li>
<li><b>CUBIC</b> (RFC 9438): the default in Linux since 2006, and in Windows and macOS. The window follows a cubic curve of the <i>time</i> since the last loss: it climbs quickly back toward the window where loss happened, flattens out near it, then probes beyond it. It backs off to 70%, not 50%.</li>
<li><b>BBR</b> (Google, 2016): doesn’t treat loss as the main signal. It measures the bottleneck bandwidth and the minimum RTT, then paces packets at that rate with about one BDP in flight. Queues stay short, and it copes much better with random loss on long paths. Google and many CDNs use it.</li>
<li><b>ECN</b> (RFC 3168): routers can <i>mark</i> a packet (the CE bits in the IP header) instead of dropping it. The receiver echoes this with the ECE flag, the sender reduces cwnd and sets CWR. The same signal arrives without losing any data.</li>
</ul>
<h4>Why it matters in system design</h4>
<ul>
<li>A new connection sends only about 14 KB in its first round trip. A response that fits in 10 segments arrives in one RTT; a 1 MB download on a fresh connection needs several RTTs just to ramp up. Warm, reused connections skip this.</li>
<li>Linux shrinks cwnd again after a connection has been idle (<code>tcp_slow_start_after_idle = 1</code>). Long-lived HTTP/2 and RPC connections often turn this off.</li>
<li>Loss limits throughput even on huge links. The Mathis formula estimates loss-based throughput as about (MSS ÷ RTT) × 1.22 ÷ √p. With MSS 1,460 B, RTT 100 ms and 0.01% loss, that is about <b>14 Mbit/s</b>, however fast the link.</li>
<li><b>Bufferbloat</b>: oversized router buffers let loss-based algorithms fill queues, which adds hundreds of milliseconds of delay for everyone. BBR and active queue management such as fq_codel reduce it.</li>
</ul>`] },

    { t: 'Nagle, delayed ACKs and small writes', b: `
<p><b>Nagle’s algorithm</b> (RFC 896, on by default): while any data is unacknowledged, hold back small writes and merge them until either an ACK arrives or a full MSS is ready. It was designed for interactive terminals sending one keystroke per packet. It hurts request/response protocols.</p>
<p><b>The classic 40 ms stall</b> comes from Nagle combined with delayed ACK:</p>
<ol>
<li>The client writes a request in two pieces: the header (write 1) and then the body (write 2).</li>
<li>Write 1 leaves immediately, because nothing is in flight.</li>
<li>Write 2 is small and data is now in flight, so Nagle holds it until an ACK arrives.</li>
<li>The server has half a request and nothing to reply with yet, so it <b>delays its ACK</b> (up to 40 ms on Linux, 200 ms on Windows).</li>
<li>Both sides wait until the delayed-ACK timer fires. Then the ACK arrives and Nagle releases write 2. Every request is 40–200 ms slower than it should be.</li>
</ol>
<p>Fixes:</p>
<ul>
<li>Set <code>TCP_NODELAY</code> to turn Nagle off. Most RPC frameworks, database drivers and Redis or Kafka clients do this by default, and Go sets it on every TCP connection.</li>
<li>Better: build the whole message in memory and send it with <b>one</b> <code>write()</code> (or <code>writev()</code> for several buffers).</li>
<li>Linux extras: <code>TCP_CORK</code> holds everything until you uncork, which suits building one response out of pieces; <code>TCP_QUICKACK</code> turns off delayed ACK for a while.</li>
</ul>` },

    { t: 'Closing: FIN, TIME_WAIT, CLOSE_WAIT and RST', b: [`
<p>Each direction is closed separately, so a normal close takes <b>four segments</b>: FIN →, ← ACK, ← FIN, ACK →. The middle two are often combined into one FIN+ACK, making three. Pick a path below to see which states each side passes through, and click any state to read about it.</p>`,
      { type: 'widget', id: 'tcp-states' },
      `<h4>Half-close</h4>
<p>A FIN means “I will send no more”, not “go away”. After <code>shutdown(fd, SHUT_WR)</code> a side can still read everything the peer sends. The receiving app sees end-of-stream: <code>read()</code> returns 0. Some protocols use this to say “my request is complete, now send the answer”.</p>
<h4>TIME_WAIT</h4>
<p>The side that closes <b>first</b> (the active closer) waits in <code>TIME_WAIT</code> for twice the Maximum Segment Lifetime. That is often the client, but it is whichever side calls <code>close()</code> first. The standard suggests an MSL of 2 minutes; Linux hard-codes TIME_WAIT at <b>60 seconds</b>.</p>`,
      { type: 'svg', svg: FIG_TIMEWAIT, cap: 'Without TIME_WAIT the client would have forgotten the connection. It would answer the resent FIN with RST, and the server’s app would see an error instead of a clean close.' },
      `<p>So TIME_WAIT exists for two reasons:</p>
<ol>
<li>If the final ACK is lost, the peer resends its FIN, and the closer must still be around to ACK it again.</li>
<li>Delayed segments from this connection must expire before a new connection reuses the same 4-tuple; otherwise they could be accepted as that connection’s data.</li>
</ol>
<h4>TIME_WAIT problems and fixes</h4>
<ul>
<li>A client or proxy that opens and closes many short connections to <b>the same server IP and port</b> can run out of ephemeral ports: about 28,000 ports ÷ 60 s ≈ <b>470 new connections per second</b> per destination.</li>
<li>Fixes: reuse connections (HTTP keep-alive, connection pools); <code>net.ipv4.tcp_tw_reuse = 1</code>, which lets new <i>outgoing</i> connections safely reuse a TIME_WAIT port by checking timestamps; a wider <code>ip_local_port_range</code>; or more source IPs. Avoid the old <code>tcp_tw_recycle</code> setting: it broke clients behind NAT and was removed in Linux 4.12.</li>
<li>Servers that close first collect TIME_WAIT sockets too. They use little memory and don’t use up the server’s port, since each has a different client address. <code>SO_REUSEADDR</code> lets a restarted server bind its port while old connections are still in TIME_WAIT.</li>
</ul>
<h4>CLOSE_WAIT piling up is your bug</h4>
<p><code>CLOSE_WAIT</code> means the peer has closed and the kernel is waiting for <b>your app</b> to call <code>close()</code>. Thousands of them almost always mean leaked sockets: an error path that forgets to close, or a pool that never releases a connection. The kernel will not clean these up for you.</p>
<h4>RST, the abortive close</h4>
<ul>
<li>A reset ends the connection immediately: no FIN exchange, no TIME_WAIT, and any unsent data is thrown away. The peer’s app gets <code>ECONNRESET</code> (“connection reset by peer”), or <code>ECONNREFUSED</code> if it was still connecting.</li>
<li>It is sent when a segment arrives for a port with no listener; when an app closes a socket that still has unread data in its receive buffer; when <code>SO_LINGER</code> is set with a timeout of 0; when a segment arrives for a connection the host doesn’t know (for example after a reboot); or when a firewall or load balancer kills an idle connection.</li>
<li>An RST is only accepted if its sequence number falls inside the receive window (RFC 5961 tightens this further), so an attacker who can’t see the traffic can’t easily reset connections.</li>
</ul>`] },

    { t: 'A byte stream, not messages', b: `
<p>TCP has no idea where your messages start or end. The sender may merge small writes (Nagle, or simply because they sit in the send buffer together) or split a large write over many segments, and the receiver’s <code>read()</code> returns whatever is in the buffer, up to the size you asked for.</p>
<pre class="tx-pre">sender:    write("HELLO")         write("WORLD")
receiver:  read() → "HELLOWOR"    read() → "LD"        <span class="c">← perfectly legal</span></pre>
<p>So every protocol built on TCP adds its own <b>framing</b>:</p>
<ul>
<li><b>Length prefix</b>: send the size, then the body. HTTP/2 frames (a 9-byte header with a 24-bit length), gRPC messages (1 flag byte + a 4-byte length), Kafka and the PostgreSQL wire protocol all work this way.</li>
<li><b>Delimiter</b>: HTTP/1.1 headers end at <code>\\r\\n\\r\\n</code>, and then <code>Content-Length</code> or chunked encoding gives the body length; Redis’s RESP protocol separates parts with <code>\\r\\n</code>.</li>
<li><b>Fixed size</b>: every message is exactly N bytes.</li>
</ul>
<p>The reader must loop: keep reading into a buffer until it holds a complete frame, handle that frame, and keep any leftover bytes for the next one. Code that assumes one <code>read()</code> = one message usually works on localhost and fails in production, where segments split differently.</p>` },

    { t: 'Keepalive, dead peers and idle timeouts', b: `
<p>An idle TCP connection sends <b>nothing</b>. If the other machine loses power, a cable is pulled, or a NAT box forgets the mapping, no FIN or RST is ever sent. What happens next depends on who is sending:</p>
<ul>
<li><b>The side with data to send</b> retransmits with backoff and eventually gets <code>ETIMEDOUT</code> (about 15 minutes with Linux defaults).</li>
<li><b>The idle side</b> never notices. Its socket stays <code>ESTABLISHED</code> indefinitely: a <b>half-open</b> connection.</li>
</ul>
<p><b>TCP keepalive</b> probes an idle connection with an empty segment the peer must ACK. It is off unless the app sets <code>SO_KEEPALIVE</code>, and the Linux defaults are slow: the first probe after 2 hours (<code>tcp_keepalive_time = 7200</code>), then every 75 s, giving up after 9 failures. Apps usually shorten these per socket with <code>TCP_KEEPIDLE</code>, <code>TCP_KEEPINTVL</code> and <code>TCP_KEEPCNT</code>.</p>
<p><b>Middleboxes have idle timeouts.</b> NAT gateways, firewalls and load balancers drop state for quiet connections (AWS ALB defaults to 60 s and NLB to 350 s; many home routers are shorter). The next packet then gets an RST or silently disappears. Keepalives or app-level pings that are more frequent than that timeout keep the path open.</p>
<p><b>App-level heartbeats</b> (WebSocket ping/pong, HTTP/2 PING, gRPC keepalive) are often better than TCP keepalive, because they prove the <i>application</i> on the other side is responsive, not just its kernel.</p>
<p>A related trap: a connection pool holds a connection that the server has already closed for being idle, and the next request on it fails with a reset. Pools avoid this with a max-idle time shorter than the server’s, and by retrying idempotent requests once on a fresh connection.</p>` },

    { t: 'Head-of-line blocking and why HTTP/3 uses QUIC', b: [`
<p>TCP delivers bytes strictly in order. If one segment is lost, every byte after it waits in the receiver’s out-of-order queue until the retransmission arrives, which takes at least one extra round trip. This is <b>head-of-line blocking</b>.</p>
<p>HTTP/2 multiplexes many requests (streams) over one TCP connection. That removed blocking at the HTTP level, but at the TCP level one lost packet now stalls <b>every</b> stream, including streams whose data has already arrived.</p>`,
      { type: 'svg', svg: FIG_HOL },
      `<p><b>QUIC</b>, the transport under HTTP/3, runs over UDP and implements reliability, ordering and congestion control itself, <b>per stream</b>. It also merges the transport and TLS 1.3 handshakes (1 RTT, or 0-RTT when resuming), encrypts almost all of its headers so middleboxes can’t interfere, and survives a change of IP address (Wi-Fi to mobile) by using connection IDs instead of the 4-tuple.</p>
<p>Why not just fix TCP? TCP lives in operating system kernels, which update slowly, and countless middleboxes inspect and rewrite TCP headers. New TCP features break on paths whose equipment “knows” what TCP is supposed to look like (this is called protocol ossification). Building on UDP in user space avoids both problems.</p>
<p>TCP is still the default almost everywhere else: databases, message brokers, RPC inside data centres. There, loss is rare, and TCP is well understood and accelerated by hardware.</p>`] },

    { t: 'Inside the kernel and the network card', b: `
<h4>Offloads: why tcpdump shows 64 KB “segments”</h4>
<ul>
<li><b>TSO / GSO</b> (segmentation offload): the kernel hands the NIC one large chunk, up to 64 KB, and the NIC cuts it into MSS-sized segments with correct headers. A capture on the sender therefore shows lengths like <code>65160</code> even though the wire MTU is 1,500.</li>
<li><b>GRO / LRO</b> (receive offload): the receiving side merges consecutive segments back into large ones before the TCP stack sees them.</li>
<li><b>Checksum offload</b>: the NIC computes the TCP checksum, so captures taken on the sender often show harmless “bad checksum” warnings.</li>
</ul>
<h4>Path MTU discovery and black holes</h4>
<p>TCP sends IP packets with the <b>Don’t Fragment</b> bit set. If a link on the path has a smaller MTU (a VPN, a tunnel, PPPoE), the router drops the packet and returns an ICMP “fragmentation needed” message (in IPv6, “packet too big”), and the sender lowers its segment size. If a firewall blocks that ICMP you get a <b>PMTU black hole</b>: the handshake works (small packets), small requests work, but the first full-size response disappears and the connection hangs. Fixes: allow that ICMP through, clamp the MSS on the router (<code>--clamp-mss-to-pmtu</code>), or enable <code>tcp_mtu_probing</code>.</p>
<h4>What a connection costs</h4>
<p>An idle established connection costs a few KB of kernel memory plus a file descriptor. Active connections grow their send and receive buffers, up to several MB each under auto-tuning. Servers with many connections need a higher open-file limit (<code>ulimit -n</code>, <code>fs.file-max</code>); buffer memory is usually the next limit after that.</p>
<h4>Linux settings you will meet</h4>
${table(['Setting', 'Default', 'What it controls'], [
  ['<code>net.ipv4.tcp_syn_retries</code>', '6', 'SYN resends before <code>connect()</code> fails (about 127 s)'],
  ['<code>net.ipv4.tcp_synack_retries</code>', '5', 'SYN+ACK resends on the server'],
  ['<code>net.ipv4.tcp_retries2</code>', '15', 'resends before an established connection gives up (about 15 min)'],
  ['<code>net.ipv4.tcp_fin_timeout</code>', '60', 'seconds an orphaned socket may stay in FIN_WAIT_2'],
  ['<code>net.ipv4.tcp_keepalive_time / _intvl / _probes</code>', '7200 / 75 / 9', 'keepalive timing in seconds, and probes before giving up'],
  ['<code>net.core.somaxconn</code>', '4096', 'maximum accept-queue length (128 before Linux 5.4)'],
  ['<code>net.ipv4.tcp_max_syn_backlog</code>', 'scales with RAM', 'maximum SYN-queue length'],
  ['<code>net.ipv4.tcp_syncookies</code>', '1', 'use SYN cookies when the SYN queue overflows'],
  ['<code>net.ipv4.ip_local_port_range</code>', '32768 60999', 'ephemeral ports for outgoing connections'],
  ['<code>net.ipv4.tcp_tw_reuse</code>', '2', 'reuse TIME_WAIT ports for outgoing connections (2 = loopback only)'],
  ['<code>net.ipv4.tcp_congestion_control</code>', 'cubic', 'congestion control algorithm (e.g. bbr once its module is loaded)'],
  ['<code>net.ipv4.tcp_rmem</code> / <code>tcp_wmem</code>', '4096 131072 6291456 / 4096 16384 4194304', 'buffer min / default / max in bytes'],
  ['<code>net.ipv4.tcp_slow_start_after_idle</code>', '1', 'shrink cwnd after the connection has been idle'],
])}
<p>Defaults vary a little between kernel versions and distributions; check yours with <code>sysctl -a | grep tcp</code>.</p>` },

    { t: 'Seeing it for real: tcpdump and ss', b: `
<p>A real handshake and the start of an HTTPS exchange, captured with tcpdump (addresses are documentation examples):</p>
<pre class="tx-pre">$ sudo tcpdump -i any -nn 'tcp port 443 and host 203.0.113.7'
10:15:01.100000 IP 192.0.2.10.51514 > 203.0.113.7.443: Flags [S], seq 3405691582, win 64240,
                options [mss 1460,sackOK,TS val 811 ecr 0,nop,wscale 7], length 0
10:15:01.128000 IP 203.0.113.7.443 > 192.0.2.10.51514: Flags [S.], seq 1129578497, ack 3405691583,
                win 65160, options [mss 1460,sackOK,TS val 902 ecr 811,nop,wscale 7], length 0
10:15:01.128100 IP 192.0.2.10.51514 > 203.0.113.7.443: Flags [.], ack 1, win 502, length 0
10:15:01.128500 IP 192.0.2.10.51514 > 203.0.113.7.443: Flags [P.], seq 1:518, ack 1, win 502, length 517
10:15:01.156700 IP 203.0.113.7.443 > 192.0.2.10.51514: Flags [.], ack 518, win 507, length 0
10:15:01.158000 IP 203.0.113.7.443 > 192.0.2.10.51514: Flags [P.], seq 1:2897, ack 518, win 507, length 2896</pre>
<ul>
<li><b>Flags</b>: <code>[S]</code> SYN, <code>[S.]</code> SYN+ACK, <code>[.]</code> ACK only, <code>[P.]</code> PSH+ACK, <code>[F.]</code> FIN+ACK, <code>[R]</code> RST. The dot means ACK.</li>
<li><code>ack 3405691583</code> is the client’s ISN + 1: the SYN used one sequence number.</li>
<li>After the handshake tcpdump prints <b>relative</b> numbers (<code>ack 1</code>, <code>seq 1:518</code>). Add <code>-S</code> to see absolute ones. <code>seq 1:518</code> means bytes 1 to 517; the end is exclusive.</li>
<li><code>win 502</code> is the raw field. With <code>wscale 7</code> the real window is 502 × 128 = 64,256 bytes.</li>
<li>The SYN to SYN+ACK gap is about 28 ms: one round trip, and the price of the handshake.</li>
<li><code>length 2896</code> is two 1,448-byte segments merged by receive offload (GRO): 1,460 minus the 12-byte timestamp option.</li>
</ul>
<p>The kernel’s view of a live connection with <code>ss</code>:</p>
<pre class="tx-pre">$ ss -tin dst 203.0.113.7
State  Recv-Q  Send-Q   Local Address:Port    Peer Address:Port
ESTAB  0       0        192.0.2.10:51514      203.0.113.7:443
     cubic wscale:7,7 rto:232 rtt:28.4/3.1 ato:40 mss:1448 pmtu:1500 cwnd:10
     bytes_sent:1034 bytes_retrans:0 bytes_acked:1034 bytes_received:58210
     send 4.08Mbps pacing_rate 8.16Mbps delivery_rate 3.1Mbps minrtt:27.9</pre>
<ul>
<li><code>rtt:28.4/3.1</code> is SRTT / RTTVAR in ms, and <code>rto:232</code> is about 28 + 200 (the Linux minimum).</li>
<li><code>send 4.08Mbps</code> = cwnd × mss ÷ RTT = 10 × 1,448 × 8 ÷ 0.0284 s.</li>
<li>For an ESTAB socket, <code>Recv-Q</code> is bytes your app hasn’t read yet and <code>Send-Q</code> is bytes the peer hasn’t ACKed. A growing Recv-Q means your app is slow; a growing Send-Q means the network or the peer is slow.</li>
<li><code>ato:40</code> is the current delayed-ACK timeout (40 ms).</li>
</ul>
<p>More commands worth knowing:</p>
<pre class="tx-pre">ss -s                                    <span class="c"># totals per state</span>
ss -tan state time-wait | wc -l          <span class="c"># how many TIME_WAIT sockets</span>
ss -tan state close-wait                 <span class="c"># leaked sockets? (your app isn't closing)</span>
ss -ltn                                  <span class="c"># listeners: Recv-Q = accept queue now, Send-Q = its limit</span>
nstat -az | grep -E 'TcpRetransSegs|ListenOverflows|ListenDrops'
tcpdump -nn 'tcp[tcpflags] &amp; (tcp-rst) != 0'   <span class="c"># who is sending resets?</span></pre>` },
  ];

  const Q = {
    id: 'tcp-deep-dive', cat: 'fundamentals', level: 3,
    q: 'How does TCP actually work? Explain the handshake, ACKs, retransmission, flow control, congestion control and teardown.',
    short: 'TCP turns IP’s best-effort packets into a <b>reliable, ordered byte stream</b>. A <b>3-way handshake</b> (SYN, SYN-ACK, ACK) syncs random starting sequence numbers and options in 1 RTT. Every <b>byte</b> is numbered; the receiver ACKs the <b>next byte it expects</b> (cumulative), and SACK reports gaps. Lost data is resent after a <b>timeout</b> (RTO from measured RTT, doubling each time) or after <b>3 duplicate ACKs</b>. The receiver’s window (<b>flow control</b>) keeps the receiver from overflowing; the congestion window (<b>slow start, AIMD, CUBIC/BBR</b>) keeps the network from overflowing. <b>FIN</b>s close each direction, and the side that closes first waits in <b>TIME_WAIT</b>.',
    analogy: { e: '📞', t: 'Dictating a book over a crackly phone line. You number every word (sequence numbers). The listener says “got everything up to word 4,200” (cumulative ACK). If they keep saying “still need 4,201”, you read it again (retransmit). If they say “slow down, my notebook is full”, you pause (flow control). If the line gets noisy you speak more slowly for everyone’s sake (congestion control). At the end each of you says “I’m done” and the other confirms (FIN and ACK).' },
    d: { type: 'widget', id: 'tcp-ladder' },
    points: [
      '<b>What it is</b>: TCP turns IP’s best-effort packets into a <b>reliable, ordered, full-duplex byte stream</b>, identified by the 4-tuple (source IP, source port, destination IP, destination port). It runs in the OS kernel on both ends.',
      '<b>Handshake</b>: SYN → SYN+ACK → ACK exchanges random initial sequence numbers and options (MSS, window scale, SACK, timestamps). It costs 1 RTT. The server keeps a SYN queue and an accept queue; SYN cookies defend against SYN floods.',
      '<b>Sequence numbers and ACKs</b>: every byte is numbered, and the ACK is the <b>next byte expected</b>, cumulative. Receivers delay ACKs (every second segment or about 40 ms), piggyback them on data, send duplicate ACKs when there is a gap, and list received ranges with SACK.',
      '<b>Loss recovery</b>: a retransmission timer (RTO = SRTT + 4·RTTVAR, doubling on each timeout) plus fast retransmit after 3 duplicate ACKs. Modern Linux adds RACK and tail loss probes.',
      '<b>Flow control</b>: the receiver advertises a window (rwnd) of free buffer space. Window scaling lets it go past 64 KB, which is needed when bandwidth × RTT is large. A zero window makes the sender pause and probe.',
      '<b>Congestion control</b>: the sender’s own cwnd, with bytes in flight ≤ min(cwnd, rwnd). Slow start from 10 segments doubles every RTT, then additive increase, then a cut on loss. CUBIC is the Linux default; BBR models bandwidth and RTT instead.',
      '<b>Teardown</b>: a FIN closes one direction (4 segments in total, half-close possible). The side that closes first waits in TIME_WAIT for 2×MSL (60 s on Linux). RST aborts immediately.',
      '<b>System-design consequences</b>: reuse connections (the handshake and slow start are expensive), set TCP_NODELAY for RPC, frame your messages, set app timeouts and keepalives shorter than load-balancer idle timeouts, watch for TIME_WAIT port exhaustion and CLOSE_WAIT leaks, and know that HTTP/3 uses QUIC to avoid TCP’s head-of-line blocking.',
    ],
    deep: DEEP,
    compare: {
      cols: ['Flow control (rwnd)', 'Congestion control (cwnd)'],
      rows: [
        ['Protects', 'The <b>receiver</b>: its buffer', 'The <b>network</b>: router queues and shared links'],
        ['Who decides', 'The receiver, advertised in every segment', 'The sender, estimated from ACKs, loss and delay'],
        ['Where it lives', 'The Window field in the TCP header', 'Only in the sender’s kernel; never sent'],
        ['Shrinks when', 'The receiving app reads slowly', 'Packets are lost or ECN-marked'],
        ['Worst case', 'Zero window: the sender pauses and probes', 'Timeout: cwnd falls to 1 segment'],
        ['Grows when', 'The app reads data and frees buffer space', 'ACKs arrive (slow start, then about +1 MSS per RTT)'],
      ],
    },
    pick: {
      cols: ['Timeout (RTO)', 'Fast retransmit', 'Flow control', 'Congestion control'],
      items: [
        ['The receiving app is stuck in a long garbage-collection pause and its buffer fills up.', 2, 'The receiver advertises a shrinking window, then zero. The sender pauses and sends window probes until the app reads again.'],
        ['Segment 7 is lost; segments 8, 9 and 10 arrive fine.', 1, 'Three duplicate ACKs for the start of 7 make the sender resend it at once, without waiting for the timer.'],
        ['The very last segment of a response is lost and nothing is sent after it.', 0, 'No later segments means no duplicate ACKs, so only the timer (or a tail loss probe, which is also timer-driven) can find the loss.'],
        ['Fifty servers start backups over the same 10 Gbit/s uplink at midnight.', 3, 'The router queue overflows, each flow sees loss and cuts its cwnd, and AIMD makes them converge toward a fair share.'],
        ['The Wi-Fi drops out for 4 seconds in the middle of a download.', 0, 'Everything in flight is lost and no ACKs come back. The RTO fires, backs off, and cwnd falls to 1 segment.'],
      ],
    },
    followups: [
      { q: 'Why does the handshake need three messages and not two?', a: 'Each side’s ISN must be sent and confirmed: SYN carries the client’s, SYN+ACK confirms it and carries the server’s, and the final ACK confirms the server’s. The third message also lets a client reject a stale duplicate SYN with RST, so old SYNs can’t create ghost connections.' },
      { q: 'What does the ACK number actually mean?', a: 'The next byte the receiver expects. <code>ack=6461</code> means “I have every byte up to 6460.” It counts bytes, not packets, and it is cumulative.' },
      { q: 'What happens if the client’s SYN gets no answer?', a: 'It is resent after 1, 2, 4, 8, 16 and 32 s; Linux gives up after 6 retries (about 127 s) with ETIMEDOUT. A closed port answers with RST instantly (“connection refused”), so a long hang usually means a firewall is silently dropping packets.' },
      { q: 'What is the difference between flow control and congestion control?', a: 'Flow control (rwnd, set by the receiver) stops you overflowing the receiver’s buffer. Congestion control (cwnd, kept by the sender) stops you overflowing the network. The sender obeys whichever is smaller.' },
      { q: 'Why is a new connection slow at first even on a fast link?', a: 'Slow start: the initial window is 10 segments (about 14 KB), doubling every RTT. A 1 MB transfer needs several round trips to ramp up. Reusing warm connections and keeping key responses small avoids it.' },
      { q: 'Why does TIME_WAIT exist, and which side gets it?', a: 'The side that closes first. It waits 2×MSL (60 s on Linux) so it can re-ACK the peer’s FIN if the last ACK is lost, and so delayed segments expire before the 4-tuple is reused. It can exhaust ephemeral ports on clients making many short connections; reuse connections or enable tcp_tw_reuse.' },
      { q: 'Your server has thousands of sockets in CLOSE_WAIT. What is wrong?', a: 'The peers have closed, but your application never called <code>close()</code> on those sockets. It is a socket leak in your code, often in an error path or a connection pool. The kernel won’t fix it.' },
      { q: 'How can one server port handle 100,000+ connections if ports are only 16 bits?', a: 'Connections are identified by the 4-tuple. Every client IP:port pair is different, so the server’s single port can be part of millions of connections. Memory and file descriptors are the real limits. The port limit bites on the <i>client</i> side, about 28k ephemeral ports per destination.' },
      { q: 'Small requests are mysteriously 40 ms slower than expected. Why?', a: 'Nagle’s algorithm holding a second small write while the peer delays its ACK. Set TCP_NODELAY, and send each message with a single write.' },
      { q: 'What happens if someone pulls the server’s network cable?', a: 'Nothing is sent, so there is no FIN or RST. A client sending data retransmits with backoff and fails after about 15 minutes (tcp_retries2). An idle client never notices unless keepalive or an app heartbeat is on. That is why apps need their own timeouts.' },
      { q: 'What does “connection reset by peer” mean?', a: 'The other side sent RST: its app closed with unread data, it set SO_LINGER 0, it rebooted and doesn’t know the connection, or a firewall or load balancer killed an idle connection.' },
      { q: 'Once write() returns, or the data is ACKed, is it safe?', a: 'No. <code>write()</code> only copied the bytes into your kernel’s send buffer. An ACK only means the peer’s kernel has them; the peer app could still crash before processing them. Use application-level acknowledgements and idempotent retries for anything important.' },
      { q: 'How does TCP choose its retransmission timeout?', a: 'From measured RTTs: SRTT and RTTVAR are moving averages, RTO = SRTT + 4·RTTVAR (Linux: at least SRTT + 200 ms), and it doubles after each timeout. Karn’s rule skips samples from retransmitted segments.' },
      { q: 'Why wait for 3 duplicate ACKs rather than 1?', a: 'Packets can be reordered a little on the way. One or two duplicates are often just reordering; three is strong evidence of loss. RACK refines this using timing instead of a count.' },
      { q: 'How does a SYN flood work, and how do SYN cookies help?', a: 'The attacker sends huge numbers of SYNs from spoofed addresses, filling the SYN queue with half-open connections. With SYN cookies the server stores nothing; it encodes the connection details in its ISN and checks them when the final ACK returns.' },
      { q: 'How do you send separate messages over TCP?', a: 'Add framing: a length prefix (HTTP/2, gRPC, Kafka), a delimiter (HTTP/1.1 headers, Redis), or fixed-size messages. The reader loops until it has a whole frame.' },
      { q: 'Why did HTTP/3 move to QUIC over UDP?', a: 'TCP’s strict ordering means one lost packet blocks every multiplexed stream (head-of-line blocking). QUIC orders data per stream, combines the transport and TLS handshakes, and can migrate between networks. It runs in user space over UDP because changing TCP in kernels and middleboxes is very hard.' },
    ],
    mistakes: [
      'Saying the ACK number is “the number of the packet I received”. It is the <b>next byte expected</b>, and TCP counts bytes, not packets.',
      'Treating TCP as message-based. It is a byte stream; you must frame messages yourself.',
      'Assuming an ACK, or a successful <code>write()</code>, means the other application processed the data. It only means the bytes reached a kernel.',
      'Mixing up flow control (the receiver’s buffer, rwnd) with congestion control (the network, cwnd).',
      'Saying TIME_WAIT always happens on the server. It happens on whichever side closes first.',
      'Calling slow start slow. It grows exponentially; congestion avoidance is the linear part.',
      'Forgetting that SYN and FIN each use up one sequence number.',
    ],
    keywords: ['3-way handshake', 'ISN', 'SYN / SYN-ACK / ACK', 'cumulative ACK', 'delayed ACK', 'duplicate ACK', 'SACK', 'RTO + exponential backoff', 'fast retransmit / fast recovery', 'sliding window', 'rwnd + window scaling', 'bandwidth-delay product', 'cwnd / slow start / AIMD', 'CUBIC / BBR', 'ECN', 'Nagle / TCP_NODELAY', 'FIN / half-close', 'TIME_WAIT (2×MSL)', 'CLOSE_WAIT', 'RST', 'SYN cookies', 'MSS / PMTUD', 'keepalive', 'head-of-line blocking', 'QUIC'],
    related: ['tcp-vs-udp', 'what-happens-url', 'http-vs-https', 'polling-websocket-sse'],
  };

  // place it right after "TCP vs UDP" so the two read in order
  const at = SD.iq.findIndex((x) => x.id === 'tcp-vs-udp');
  if (at >= 0) SD.iq.splice(at + 1, 0, Q); else SD.iqAdd([Q]);
})(window.SD);
