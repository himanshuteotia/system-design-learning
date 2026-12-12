// Node.js event loop: a model of Node's event loop (tested against real Node), the step-by-step
// visualiser with a program builder, and the predict-the-output puzzles.
(function (SD) {
  'use strict';
  const { h, s } = SD;
  const W = (SD.ndWidgets = SD.ndWidgets || {});

  // ==================================================================
  // The model. Programs are written in a small DSL, and the same DSL
  // generates the JavaScript you see, so code and simulation can't disagree.
  //   { k:'log', v }                        console.log(v)
  //   { k:'timeout', ms, body }             setTimeout(() => {…}, ms)
  //   { k:'interval', ms, times, body }     setInterval(…) that clears itself after `times` runs
  //   { k:'immediate', body }               setImmediate(() => {…})
  //   { k:'tick', body }                    process.nextTick(() => {…})
  //   { k:'then', body }                    Promise.resolve().then(() => {…})
  //   { k:'micro', body }                   queueMicrotask(() => {…})
  //   { k:'chain', start, links:[{k:'then'|'catch', body}] }
  //                                         Promise.resolve()/reject(…).then(…).catch(…)
  //   { k:'throw' }                         throw new Error(…)   (only inside a chain link)
  //   { k:'io', ms, body }                  fs.readFile(file, () => {…})
  //   { k:'async', before, sleep?, after }  (async () => { before; await null | sleep(ms); after })()
  // Options: esm (ES module vs CommonJS), startup (did ≥1ms pass before the loop started? 1 | 0),
  // showEmpty (also stop in phases that have nothing to do).
  // ==================================================================
  const KIND = {
    timeout: { e: '⏱', name: 'setTimeout' },
    interval: { e: '🔂', name: 'setInterval' },
    immediate: { e: '✅', name: 'setImmediate' },
    tick: { e: '⚡', name: 'nextTick' },
    then: { e: '🤝', name: '.then' },
    catch: { e: '🧯', name: '.catch' },
    micro: { e: '🧩', name: 'queueMicrotask' },
    io: { e: '📁', name: 'readFile' },
    async: { e: '⏸', name: 'resume' },
    sleep: { e: '😴', name: 'sleep' },
  };
  const OPEN = {
    timeout: 'setTimeout(() => {', immediate: 'setImmediate(() => {', tick: 'process.nextTick(() => {',
    then: 'Promise.resolve().then(() => {', micro: 'queueMicrotask(() => {',
  };

  function gen(program, opts = {}) {
    const esm = !!opts.esm;
    const lines = [];
    const count = {};
    const label = (k) => { count[k] = (count[k] || 0) + 1; return { n: count[k], label: `${KIND[k].e} ${KIND[k].name} #${count[k]}` }; };
    const flat = JSON.stringify(program);
    lines.push(esm ? '// app.mjs (an ES module)' : '// app.js (CommonJS)');
    if (flat.includes('"k":"io"')) lines.push(esm ? "import fs from 'node:fs';" : "const fs = require('node:fs');");
    if (flat.includes('"sleep":')) lines.push(esm ? "import { setTimeout as sleep } from 'node:timers/promises';" : "const { setTimeout: sleep } = require('node:timers/promises');");
    if (lines.length > 1) lines.push('');
    const file = esm ? 'import.meta.filename' : '__filename';
    const walk = (ops, ind) => {
      const pad = '  '.repeat(ind);
      ops.forEach((op) => {
        op.line = lines.length;
        switch (op.k) {
          case 'log': lines.push(`${pad}console.log('${op.v}');`); return;
          case 'throw': lines.push(`${pad}throw new Error('oops');`); return;
          case 'interval': {
            const L = label('interval');
            op.label = L.label;
            lines.push(`${pad}let runs${L.n} = 0;`);
            op.line = lines.length;
            lines.push(`${pad}const iv${L.n} = setInterval(() => {`);
            walk(op.body || [], ind + 1);
            op.clearLine = lines.length;
            lines.push(`${pad}  if (++runs${L.n} === ${op.times}) clearInterval(iv${L.n});`);
            lines.push(`${pad}}, ${op.ms});`);
            return;
          }
          case 'chain': {
            lines.push(pad + (op.start === 'reject' ? "Promise.reject(new Error('boom'))" : 'Promise.resolve()'));
            op.links.forEach((link, n) => {
              const L = label(link.k);
              link.label = L.label;
              link.line = lines.length;
              lines.push(`${pad}  .${link.k}((${link.k === 'catch' ? 'err' : ''}) => {`);
              walk(link.body || [], ind + 2);
              lines.push(`${pad}  })${n === op.links.length - 1 ? ';' : ''}`);
            });
            return;
          }
          case 'async': {
            const L = label('async');
            op.label = L.label;
            if (op.sleep != null) op.sleepLabel = `${KIND.sleep.e} sleep(${op.sleep}) #${L.n}`;
            lines.push(pad + '(async () => {');
            walk(op.before || [], ind + 1);
            op.awaitLine = lines.length;
            lines.push(pad + (op.sleep != null ? `  await sleep(${op.sleep});` : '  await null;'));
            walk(op.after || [], ind + 1);
            lines.push(pad + '})();');
            return;
          }
          case 'io':
            op.label = label('io').label;
            lines.push(`${pad}fs.readFile(${file}, () => {`);
            walk(op.body || [], ind + 1);
            lines.push(pad + '});');
            return;
          default:
            op.label = label(op.k).label;
            lines.push(pad + OPEN[op.k]);
            walk(op.body || [], ind + 1);
            lines.push(pad + (op.k === 'timeout' ? `}, ${op.ms || 0});` : '});'));
        }
      });
    };
    walk(program, 0);
    return lines.join('\n');
  }

  const CRASH = {};
  const byDue = (a, b) => a.due - b.due || a.seq - b.seq;

  function simulate(program, opts = {}) {
    gen(program, opts);
    const esm = !!opts.esm, startup = opts.startup == null ? 1 : opts.startup, showEmpty = !!opts.showEmpty;
    const S = { time: 0, phase: 'main', turn: 0, stack: [], tick: [], micro: [], timers: [], io: [], check: [], out: [], crashed: false };
    const snaps = [];
    let seq = 0, uid = 0, unhandled = null;
    const item = (o) => Object.assign(o, { uid: 'u' + uid++, seq: seq++ });
    const pub = (x) => ({ uid: x.uid, label: x.label, kind: x.kind });
    const top = () => S.stack[S.stack.length - 1];
    const snap = (note, line) => snaps.push({
      note, line, phase: S.phase, time: S.time, turn: S.turn, crashed: S.crashed,
      stack: S.stack.map(pub), tick: S.tick.map(pub), micro: S.micro.map(pub), check: S.check.map(pub),
      timers: S.timers.slice().sort(byDue).map((x) => Object.assign(pub(x), { due: x.due })),
      io: S.io.map((x) => Object.assign(pub(x), { due: x.due, ready: x.due <= S.time })),
      out: S.out.slice(),
    });

    function queueLink(chain, idx, state) {
      const link = chain.links[idx];
      S.micro.push(item({ label: link.label, kind: link.k, line: link.line, body: link.body || [], chain, idx, state }));
    }

    function exec(ops) {
      for (const op of ops) {
        switch (op.k) {
          case 'log': {
            const f = top();
            S.out.push({ v: op.v, from: f.label, kind: f.kind, uid: 'o' + S.out.length });
            snap(`<code>console.log</code> runs right away (it’s synchronous) and prints <b>${op.v}</b>.`, op.line);
            break;
          }
          case 'throw':
            snap('This callback <b>throws</b>. Inside a <code>.then</code> that doesn’t crash anything: it <b>rejects</b> the promise that <code>.then</code> returned. The rest of the callback is skipped.', op.line);
            return 'threw';
          case 'timeout': {
            const due = S.time + Math.max(1, op.ms || 0);
            S.timers.push(item({ label: op.label, kind: 'timeout', due, body: op.body || [], line: op.line }));
            snap(`<code>setTimeout</code> runs nothing now. It hands libuv a timer, <b>${op.label}</b>, due at <b>t=${due}ms</b>${(op.ms || 0) < 1 ? ' (a 0ms delay is really 1ms)' : ''}.`, op.line);
            break;
          }
          case 'interval': {
            const due = S.time + Math.max(1, op.ms);
            S.timers.push(item({ label: op.label, kind: 'interval', due, body: op.body || [], line: op.line, every: op.ms, left: op.times, clearLine: op.clearLine }));
            snap(`<code>setInterval</code> registers a repeating timer, <b>${op.label}</b>: first due at <b>t=${due}ms</b>, then every ${op.ms}ms.`, op.line);
            break;
          }
          case 'immediate':
            S.check.push(item({ label: op.label, kind: 'immediate', body: op.body || [], line: op.line }));
            snap(`<code>setImmediate</code> queues <b>${op.label}</b> for the <b>check</b> phase, which comes right after the next poll phase.`, op.line);
            break;
          case 'tick':
            S.tick.push(item({ label: op.label, kind: 'tick', body: op.body || [], line: op.line }));
            snap(`<code>process.nextTick</code> puts <b>${op.label}</b> on Node’s <b>nextTick queue</b>. It runs as soon as the current JavaScript finishes — before promise callbacks, before any timer.`, op.line);
            break;
          case 'then':
            S.micro.push(item({ label: op.label, kind: 'then', body: op.body || [], line: op.line }));
            snap(`<code>Promise.resolve()</code> is already fulfilled, so <code>.then</code> queues <b>${op.label}</b> on V8’s <b>microtask queue</b> straight away.`, op.line);
            break;
          case 'micro':
            S.micro.push(item({ label: op.label, kind: 'micro', body: op.body || [], line: op.line }));
            snap(`<code>queueMicrotask</code> puts <b>${op.label}</b> on the <b>microtask queue</b> — the same queue promise callbacks use.`, op.line);
            break;
          case 'chain': {
            const state = op.start === 'reject' ? 'rejected' : 'fulfilled';
            queueLink(op, 0, state);
            snap(`<code>Promise.${op.start === 'reject' ? 'reject' : 'resolve'}()</code> makes an already-<b>${state}</b> promise. Only the <b>first</b> link, <b>${op.links[0].label}</b>, is queued now. Each later link waits for the promise returned by the link before it.`, op.line);
            break;
          }
          case 'io': {
            const due = S.time + (op.ms || 5);
            S.io.push(item({ label: op.label, kind: 'io', due, body: op.body || [], line: op.line }));
            snap(`<code>fs.readFile</code> hands the read to a <b>libuv thread-pool</b> thread and returns at once. When the read finishes (~t=${due}ms), <b>${op.label}</b> runs in the <b>poll</b> phase.`, op.line);
            break;
          }
          case 'async': {
            S.stack.push({ uid: 'f' + uid++, label: 'async function', kind: 'async' });
            snap('Calling an <code>async</code> function runs its body <b>synchronously</b>, right now, until the first <code>await</code>.', op.line);
            exec(op.before || []);
            const resume = item({ label: op.label, kind: 'async', line: op.awaitLine, body: op.after || [] });
            if (op.sleep != null) {
              const due = S.time + Math.max(1, op.sleep);
              S.timers.push(item({ label: op.sleepLabel, kind: 'sleep', due, body: [], line: op.awaitLine, then: resume }));
              snap(`<code>await sleep(${op.sleep})</code> starts a timer (<b>${op.sleepLabel}</b>, due t=${due}ms) and <b>pauses</b> the function. The caller carries on. When the timer fires, the promise resolves and the rest of the function is queued as a microtask.`, op.awaitLine);
            } else {
              S.micro.push(resume);
              snap(`<code>await</code> <b>pauses</b> the function and returns to the caller. Even <code>await null</code> waits one microtask: the rest of the function is queued as <b>${op.label}</b>.`, op.awaitLine);
            }
            S.stack.pop();
            break;
          }
          default: break;
        }
      }
      return undefined;
    }

    function runItem(it, why) {
      if (it.chain) {
        const links = it.chain.links;
        const link = links[it.idx];
        const handles = (link.k === 'then') === (it.state === 'fulfilled');
        let state = it.state;
        if (!handles) {
          snap(`<b>${it.label}</b> is <b>skipped</b>: the promise is ${it.state}, and a <code>.${link.k}</code> only handles ${link.k === 'then' ? 'fulfilled' : 'rejected'} promises. It just passes the ${it.state === 'rejected' ? 'error' : 'value'} on — but that still costs one microtask turn.`, it.line);
        } else {
          S.stack.push(it);
          snap(why || `Run <b>${it.label}</b>${it.state === 'rejected' ? ' — it handles the rejection' : ''}.`, it.line);
          state = exec(it.body) === 'threw' ? 'rejected' : 'fulfilled';
          S.stack.pop();
        }
        if (it.idx + 1 < links.length) {
          queueLink(it.chain, it.idx + 1, state);
          snap(`The promise behind <b>${it.label}</b> is now <b>${state}</b>, so the next link, <b>${links[it.idx + 1].label}</b>, joins the <b>back</b> of the microtask queue.`, links[it.idx + 1].line);
        } else if (state === 'rejected') {
          unhandled = it.label;
          snap(`The last promise of this chain is <b>rejected</b> and nothing handles it: an <b>unhandled rejection</b>. Node checks for these once the microtask queue is empty…`, it.line);
        }
        return;
      }
      S.stack.push(it);
      snap(why || `Run <b>${it.label}</b>.`, it.line);
      exec(it.body);
      if (it.kind === 'interval') {
        if (it.left > 1) {
          S.timers.push(Object.assign({}, it, { uid: 'u' + uid++, seq: seq++, due: S.time + Math.max(1, it.every), left: it.left - 1 }));
          snap(`The interval re-arms itself: <b>${it.label}</b> is due again at <b>t=${S.time + Math.max(1, it.every)}ms</b>.`, it.line);
        } else snap('That was its last run, so <code>clearInterval</code> stops the interval.', it.clearLine);
      }
      if (it.then) {
        S.micro.push(it.then);
        snap(`The sleep timer’s (internal) callback <b>resolves</b> the promise you awaited, so <b>${it.then.label}</b> — the rest of the async function — is queued as a microtask.`, it.line);
      }
      S.stack.pop();
    }

    function drain(after) {
      if (S.tick.length || S.micro.length) {
        const prev = S.phase;
        S.phase = 'micro';
        snap(`${after} finished, so before anything else Node drains <b>every nextTick</b>, then <b>every promise microtask</b> — and repeats until both queues are empty.`);
        while (S.tick.length || S.micro.length) {
          while (S.tick.length) runItem(S.tick.shift());
          while (S.micro.length) runItem(S.micro.shift());
        }
        S.phase = prev;
      }
      if (unhandled) {
        S.crashed = true; S.phase = 'exit'; S.stack = [];
        snap(`💥 <b>The process crashes.</b> The rejection from <b>${unhandled}</b> was never handled. Since Node 15 the default (<code>--unhandled-rejections=throw</code>) turns it into an uncaught exception: nothing else runs and the exit code is 1. Add a <code>.catch</code>!`);
        throw CRASH;
      }
    }

    const busy = () => S.timers.length || S.io.length || S.check.length;
    const nextTimer = () => (S.timers.length ? Math.min(...S.timers.map((x) => x.due)) : Infinity);

    try {
      // 1. the main script
      S.stack.push({ uid: 'main', label: 'main script', kind: 'main' });
      snap(`Node loads <code>${esm ? 'app.mjs' : 'app.js'}</code> and runs it <b>top to bottom</b> on the main thread. The event loop hasn’t started yet, and nothing asynchronous can run until this finishes.`, 0);
      exec(program);
      S.stack.pop();
      snap('The main script is done and the <b>call stack is empty</b>. Only now can queued callbacks run.');
      if (esm && S.micro.length) {
        S.phase = 'micro';
        snap('ES module twist: the top-level code of an ES module itself runs inside a <b>promise job</b>, so V8 keeps draining <b>promise microtasks first</b> — Node only gets to the nextTick queue afterwards. (In CommonJS it’s the other way round.)');
        while (S.micro.length) runItem(S.micro.shift());
        S.phase = 'main';
      }
      drain('The main script');

      // 2. the event loop
      S.time = startup ? 1 : 0;
      if (busy()) {
        S.turn = 1; S.phase = 'timers';
        snap(startup ? 'Now the <b>event loop</b> starts. It goes round the phases in order — timers → pending → idle/prepare → poll → check → close — for as long as something is waiting. (Start-up took at least 1ms, so 0ms timers are already due.)'
          : 'Now the <b>event loop</b> starts — in under 1ms this time, so <b>0ms timers are not due yet</b>. That’s why <code>setTimeout(0)</code> vs <code>setImmediate</code> in the main module is a coin toss in real Node.');
      }
      while (busy() && S.turn <= 80) {
        // timers
        S.phase = 'timers';
        const due = S.timers.filter((t) => t.due <= S.time).sort(byDue);
        if (due.length) {
          snap(`Turn ${S.turn} · <b>timers</b> phase (t=${S.time}ms): run every timer that is due, earliest first.`);
          due.forEach((t) => {
            S.timers.splice(S.timers.indexOf(t), 1);
            runItem(t, t.kind === 'sleep' ? `<b>${t.label}</b> is due. Its callback is internal to Node: it just resolves the promise you awaited.`
              : `Timer <b>${t.label}</b> is due (t=${t.due}ms ≤ now), so its callback runs.`);
            drain(`Callback ${t.label}`);
            S.phase = 'timers';
          });
        } else if (showEmpty) snap(`Turn ${S.turn} · <b>timers</b>: no timer is due yet${S.timers.length ? ` (next at t=${nextTimer()}ms)` : ''}.`);
        if (showEmpty) {
          S.phase = 'pending'; snap(`Turn ${S.turn} · <b>pending callbacks</b>: runs I/O callbacks deferred from the previous turn (for example some TCP errors). Nothing here.`);
          S.phase = 'idle'; snap(`Turn ${S.turn} · <b>idle, prepare</b>: used internally by libuv and Node. Your callbacks never run here.`);
        }
        // poll
        S.phase = 'poll';
        let ready = S.io.filter((x) => x.due <= S.time);
        if (!ready.length && !S.check.length) {
          const nextIo = S.io.length ? Math.min(...S.io.map((x) => x.due)) : Infinity, nextT = nextTimer();
          if (nextIo <= nextT) {
            snap(`Turn ${S.turn} · <b>poll</b>: nothing is ready and no immediates are waiting, so Node <b>blocks here</b>, asking the OS to wake it when I/O completes…`);
            S.time = nextIo;
            ready = S.io.filter((x) => x.due <= S.time);
          } else {
            snap(`Turn ${S.turn} · <b>poll</b>: nothing to do. Node <b>sleeps here</b> — using no CPU — until the next timer is due (t=${nextT}ms), then goes round to the timers phase.`);
            S.time = nextT;
          }
        } else if (!ready.length && showEmpty) snap(`Turn ${S.turn} · <b>poll</b>: no I/O is ready, and immediates are waiting, so Node <b>doesn’t wait</b> here.`);
        if (ready.length) {
          snap(`Turn ${S.turn} · <b>poll</b> phase (t=${S.time}ms): the OS reports the file read is done — run its I/O callback.`);
          ready.forEach((x) => {
            S.io.splice(S.io.indexOf(x), 1);
            runItem(x, `I/O callback <b>${x.label}</b> runs in the poll phase.`);
            drain(`Callback ${x.label}`);
            S.phase = 'poll';
          });
        }
        // check
        S.phase = 'check';
        if (S.check.length) {
          const batch = S.check.splice(0, S.check.length);
          snap(`Turn ${S.turn} · <b>check</b> phase: run the <code>setImmediate</code> callbacks that were queued before this phase began.`);
          batch.forEach((x) => { runItem(x, `Immediate <b>${x.label}</b> runs.`); drain(`Callback ${x.label}`); S.phase = 'check'; });
          if (S.check.length) snap('Immediates queued <i>during</i> this check phase wait for the <b>next</b> turn of the loop.');
        } else if (showEmpty) snap(`Turn ${S.turn} · <b>check</b>: no immediates.`);
        // close
        S.phase = 'close';
        if (showEmpty) snap(`Turn ${S.turn} · <b>close callbacks</b>: would run things like <code>socket.on('close')</code>. Nothing here.`);
        if (busy()) S.turn++;
      }
      S.phase = 'exit'; S.stack = [];
      snap('No timers, no pending I/O, no immediates: nothing keeps the loop alive, so <b>the process exits</b> (exit code 0).');
    } catch (e) {
      if (e !== CRASH) throw e;
    }
    return snaps;
  }

  // ------------------------------------------------------------------
  // Random programs (puzzles). Racy combinations are never generated.
  // ------------------------------------------------------------------
  const L = (v) => ({ k: 'log', v });
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function randomProgram(level) {
    let n = 0;
    const name = () => (n < 26 ? String.fromCharCode(65 + n++) : 'Z' + n++);
    const leaf = () => L(name());
    // A 0ms setTimeout vs setImmediate from the main module is racy in real Node, so outside an
    // I/O callback a puzzle uses timers OR immediates, never both.
    const inIo = level === 3 && Math.random() < 0.4;
    const kinds = level === 1 ? ['tick', 'then', 'timeout', 'immediate'] : ['tick', 'then', 'timeout', 'immediate', 'micro', 'async', 'chain'];
    if (!inIo) kinds.splice(kinds.indexOf(Math.random() < 0.5 ? 'timeout' : 'immediate'), 1);
    function chain() {
      const start = level === 3 && Math.random() < 0.4 ? 'reject' : 'resolve';
      const links = [];
      let mayReject = start === 'reject';
      const len = 2 + (Math.random() < 0.4 ? 1 : 0);
      for (let j = 0; j < len; j++) {
        const k = j > 0 && mayReject && Math.random() < 0.5 ? 'catch' : 'then';
        const body = [leaf()];
        if (k === 'then' && level === 3 && Math.random() < 0.3) { body.push({ k: 'throw' }); mayReject = true; }
        if (k === 'catch') mayReject = false;
        links.push({ k, body });
      }
      if (mayReject) links.push({ k: 'catch', body: [leaf()] });
      return { k: 'chain', start, links };
    }
    // When timers and immediates are mixed (inside an I/O callback), an immediate queued from a
    // timer or immediate callback races 0ms timers in real Node, so immediates are only queued
    // from the I/O callback itself and its microtasks.
    const mk = (k, depth, inMacro) => {
      if (k === 'chain') return chain();
      if (k === 'async') return { k, before: [leaf()], after: [leaf()] };
      const macro = inMacro || k === 'timeout' || k === 'immediate';
      const ok = (x) => x !== 'async' && x !== 'chain' && !(inIo && macro && x === 'immediate');
      const body = [leaf()];
      if (level > 1 && depth < (level === 3 ? 2 : 1) && Math.random() < 0.55) body.push(mk(pick(kinds.filter(ok)), depth + 1, macro));
      return { k, ms: 0, body };
    };
    const size = level === 1 ? 4 : level === 2 ? 5 : 6;
    const top = Array.from({ length: size }, () => (Math.random() < 0.25 ? leaf() : mk(pick(kinds), 0, false)));
    return inIo ? [{ k: 'io', ms: 3, body: top }] : top;
  }
  SD.ndLoopSim = { gen, simulate, random: randomProgram };

  // ------------------------------------------------------------------
  // Preset programs
  // ------------------------------------------------------------------
  const PRESETS = {
    classic: {
      name: '🎯 The classic',
      about: 'Every kind of callback at once — watch where each one waits. Then flip <b>start-up</b> to “&lt; 1ms”: in real Node a 0ms <code>setTimeout</code> vs <code>setImmediate</code> in the main module can come out either way.',
      program: [L('1 sync'), { k: 'timeout', ms: 0, body: [L('timeout')] }, { k: 'immediate', body: [L('immediate')] },
        { k: 'then', body: [L('promise')] }, { k: 'tick', body: [L('nextTick')] }, L('2 sync')],
    },
    io: {
      name: '📁 Inside an I/O callback',
      about: 'Inside an I/O callback the order is <b>guaranteed</b>: setImmediate always beats setTimeout(0), because the check phase comes straight after poll.',
      program: [{ k: 'io', ms: 4, body: [L('read done'), { k: 'timeout', ms: 0, body: [L('timeout')] }, { k: 'immediate', body: [L('immediate')] }, { k: 'tick', body: [L('nextTick')] }] }, L('start')],
    },
    nested: {
      name: '🪆 Microtasks between callbacks',
      about: 'Microtasks are drained after <b>every single callback</b> (since Node 11), not once per phase. And a nextTick queued by a promise waits until the microtask queue is empty.',
      program: [{ k: 'timeout', ms: 0, body: [L('T1'), { k: 'then', body: [L('promise in T1')] }, { k: 'tick', body: [L('tick in T1')] }] },
        { k: 'timeout', ms: 0, body: [L('T2')] },
        { k: 'then', body: [L('P1'), { k: 'tick', body: [L('tick in P1')] }, { k: 'then', body: [L('P2')] }] }],
    },
    chains: {
      name: '⛓️ Promise chains',
      about: 'Each <code>.then</code> is queued only when the promise before it settles, so two chains <b>interleave</b>. A throw rejects the next promise, and skipped links still cost a microtask turn.',
      program: [{ k: 'chain', start: 'resolve', links: [{ k: 'then', body: [L('a1')] }, { k: 'then', body: [L('a2')] }, { k: 'then', body: [L('a3')] }] },
        { k: 'chain', start: 'resolve', links: [{ k: 'then', body: [L('b1'), { k: 'throw' }] }, { k: 'then', body: [L('b2 (skipped)')] }, { k: 'catch', body: [L('b caught')] }] },
        L('sync')],
    },
    async: {
      name: '⏸ async / await',
      about: 'An async function runs synchronously until its first <code>await</code>. Everything after the await is a microtask — and after <code>await sleep()</code> it waits for a timer first.',
      program: [L('start'), { k: 'async', before: [L('A')], after: [L('B')] }, { k: 'async', before: [L('C')], sleep: 5, after: [L('D (after sleep)')] },
        { k: 'timeout', ms: 5, body: [L('timer 5ms')] }, { k: 'then', body: [L('promise')] }, L('end')],
    },
    timers: {
      name: '🔂 Timers & intervals',
      about: 'Timers fire in order of their due time. An interval re-arms itself after each run. When there’s nothing to do, the poll phase sleeps until the next timer.',
      program: [{ k: 'interval', ms: 7, times: 3, body: [L('every 7ms')] }, { k: 'timeout', ms: 12, body: [L('12ms')] },
        { k: 'timeout', ms: 0, body: [L('0ms'), { k: 'immediate', body: [L('immediate from 0ms timer')] }] }, L('sync')],
    },
    esm: {
      name: '📦 ES module vs CommonJS',
      esm: true,
      about: 'Same idea, different file type. Switch <b>Module</b> between CommonJS and ES module and compare the console: in an ES module, promise callbacks run <b>before</b> nextTick at the top level.',
      program: [{ k: 'tick', body: [L('nextTick')] }, { k: 'chain', start: 'resolve', links: [{ k: 'then', body: [L('promise 1'), { k: 'tick', body: [L('tick from promise')] }] }, { k: 'then', body: [L('promise 2')] }] },
        { k: 'micro', body: [L('queueMicrotask')] }, L('sync')],
    },
    starve: {
      name: '🌀 nextTick starvation',
      about: 'A nextTick that schedules another nextTick runs before <i>anything</i> else — promises, timers, I/O. Do it in a loop and the event loop never gets a turn.',
      program: [{ k: 'timeout', ms: 0, body: [L('timeout (waited for every tick)')] }, { k: 'then', body: [L('promise')] },
        { k: 'tick', body: [L('tick 1'), { k: 'tick', body: [L('tick 2'), { k: 'tick', body: [L('tick 3')] }] }] }],
    },
    crash: {
      name: '💥 Unhandled rejection',
      about: 'A rejected promise nobody handles crashes the process — but only after the current microtasks finish. The timer never fires.',
      program: [L('A'), { k: 'chain', start: 'reject', links: [{ k: 'then', body: [L('never')] }] }, { k: 'timeout', ms: 0, body: [L('never runs')] }, { k: 'then', body: [L('B')] }],
    },
  };

  // ------------------------------------------------------------------
  // The visualiser
  // ------------------------------------------------------------------
  const RING = [['timers', '⏱', 'timers'], ['pending', '⏳', 'pending'], ['idle', '💤', 'idle, prepare'], ['poll', '📥', 'poll'], ['check', '✅', 'check'], ['close', '🚪', 'close']];
  const PHASE_INFO = {
    main: ['📄 Main script', 'Your file runs top to bottom first. Calls like setTimeout or readFile only <i>register</i> work; the event loop hasn’t started.'],
    micro: ['⚡🤝 Microtask checkpoint', 'Not a libuv phase. After <b>every</b> callback (and after the main script), Node runs all <code>process.nextTick</code> callbacks, then all promise / <code>queueMicrotask</code> callbacks, until both queues are empty.'],
    timers: ['⏱ timers', 'Runs <code>setTimeout</code> / <code>setInterval</code> callbacks whose time is up. libuv keeps timers in a min-heap sorted by due time.'],
    pending: ['⏳ pending callbacks', 'Runs a few I/O callbacks deferred from the previous turn, such as some TCP errors. Usually empty.'],
    idle: ['💤 idle, prepare', 'Used internally by libuv and Node (for example to prepare the poll). No user callbacks run here.'],
    poll: ['📥 poll', 'Asks the OS which I/O has finished and runs those callbacks: file reads, sockets, incoming HTTP requests. If nothing else is scheduled, Node <b>waits here</b>.'],
    check: ['✅ check', 'Runs <code>setImmediate</code> callbacks — always right after poll. That’s why setImmediate wins inside an I/O callback.'],
    close: ['🚪 close callbacks', 'Runs close handlers like <code>socket.on(\'close\')</code> after a handle is destroyed.'],
    exit: ['🏁 Finished', 'Nothing is keeping the loop alive any more (or the process crashed), so Node exits.'],
  };

  function ringSvg() {
    const cx = 160, cy = 160, R = 116;
    const svg = s('svg', { viewBox: '0 0 320 320', class: 'elr', role: 'img', 'aria-label': 'The event loop phases' });
    svg.append(s('circle', { cx, cy, r: R, class: 'elr-track' }));
    RING.forEach((_, n) => {
      const deg = -90 + n * 60 + 30, a = (deg * Math.PI) / 180;
      svg.append(s('path', { d: 'M -5 -5 L 4 0 L -5 5', class: 'elr-arrow', transform: `translate(${cx + R * Math.cos(a)} ${cy + R * Math.sin(a)}) rotate(${deg + 90})` }));
    });
    // a pointer between the centre and the active phase
    const cursor = s('g', { class: 'elr-cursor' }, s('path', { d: `M ${cx} ${cy - R + 26} l -9 14 h 18 z` }));
    const nodes = {};
    RING.forEach(([id, e, name], n) => {
      const a = ((-90 + n * 60) * Math.PI) / 180, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
      const g = s('g', { class: 'elr-node', transform: `translate(${x} ${y})` },
        s('rect', { x: -47, y: -19, width: 94, height: 38, rx: 12 }),
        s('text', { y: 5, 'text-anchor': 'middle' }, `${e} ${name}`));
      nodes[id] = g; svg.append(g);
    });
    const center = s('g', { class: 'elr-center' },
      s('circle', { cx, cy, r: 62 }),
      s('text', { x: cx, y: cy - 22, 'text-anchor': 'middle', class: 'elr-c1' }, '⚡ → 🤝'),
      s('text', { x: cx, y: cy - 3, 'text-anchor': 'middle', class: 'elr-c2' }, 'microtasks'),
      s('text', { x: cx, y: cy + 13, 'text-anchor': 'middle', class: 'elr-c3' }, 'after every callback'));
    const status = s('text', { x: cx, y: cy + 38, 'text-anchor': 'middle', class: 'elr-status' }, '');
    svg.append(center, status, cursor);
    let angle = 0;
    svg.set = (phase, turn, time) => {
      const idx = RING.findIndex(([id]) => id === phase);
      svg.classList.toggle('idle', idx < 0 && phase !== 'micro');
      Object.entries(nodes).forEach(([id, g]) => g.classList.toggle('on', id === phase));
      center.classList.toggle('on', phase === 'micro');
      if (idx >= 0) {
        let target = idx * 60;
        let d = ((target - angle) % 360 + 360) % 360;
        if (d > 180 && d !== 0) d -= 360;
        angle += d;
        cursor.style.transform = `rotate(${angle}deg)`;
      }
      status.textContent = phase === 'exit' ? 'exited' : phase === 'main' || !turn ? 'before the loop' : `turn ${turn} · t=${time}ms`;
    };
    return svg;
  }

  W['event-loop'] = (root) => {
    const st = { key: 'classic', esm: false, startup: 1, showEmpty: false, custom: null, target: null, history: [] };
    let snaps = [], i = 0, timer = null, speed = 1100, prog = null, codeLines = [];
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    root.append(h('div', { class: 'sim-try', html: '<b>Try:</b> pick a program and press <b>Step</b> (or the → key). Before each step, guess what happens next. Watch callbacks fly from your code into the queues, from the queues onto the call stack, and the cursor go round the loop. Then open <b>🛠 Build your own</b> and test your own guesses.' }));
    const tabs = SD.kit.pills([...Object.entries(PRESETS).map(([k, p]) => [k, p.name]), ['build', '🛠 Build your own']], st.key, (v) => {
      if (v === 'build' && !st.custom) { st.custom = JSON.parse(JSON.stringify(PRESETS[st.key] ? PRESETS[st.key].program : [])); st.target = null; }
      st.key = v;
      if (PRESETS[v]) { st.esm = !!PRESETS[v].esm; modPills.set(st.esm ? 'esm' : 'cjs'); }
      load();
    });
    const about = h('p', { class: 'small muted el-about' });
    const modPills = SD.kit.pills([['cjs', '📜 CommonJS'], ['esm', '📦 ES module']], 'cjs', (v) => { st.esm = v === 'esm'; load(); });
    const startPills = SD.kit.pills([['1', 'start-up ≥ 1ms'], ['0', 'start-up < 1ms']], '1', (v) => { st.startup = +v; load(); });
    const empty = SD.kit.toggle('Stop in empty phases too', (v) => { st.showEmpty = v; load(true); }, false);
    const options = h('div', { class: 'el-options' },
      h('label', null, h('span', { class: 'mini-title' }, 'Module'), modPills),
      h('label', { title: 'Only matters when a 0ms setTimeout races setImmediate from the main module' }, h('span', { class: 'mini-title' }, 'Loop start'), startPills),
      empty);
    const builder = h('div', { class: 'elb' });

    // panels
    const stage = h('div', { class: 'el-stage' });
    const codeBox = h('div', { class: 'el-code' });
    const out = h('div', { class: 'el-out' });
    const ring = ringSvg();
    const phaseCard = h('div', { class: 'el-phasecard' });
    const stack = h('div', { class: 'el-stack' });
    const qs = {};
    const qbox = (id, title, sub, cls) => { qs[id] = h('div', { class: 'el-q-items' }); return h('div', { class: 'el-q ' + (cls || '') }, h('div', { class: 'el-q-title' }, title, sub ? h('span', { class: 'muted' }, ' · ' + sub) : null), qs[id]); };
    const microWrap = h('div', { class: 'el-microwrap' }, qbox('tick', '⚡ nextTick queue', 'Node · runs 1st'), qbox('micro', '🤝 Microtask queue', 'V8 · promises · runs 2nd'));
    const pool = h('div', { class: 'el-pool' });
    stage.append(
      h('div', { class: 'el-col el-col-code' },
        h('div', { class: 'mini-title' }, '📜 Your code'), codeBox,
        h('div', { class: 'mini-title', style: { marginTop: '12px' } }, '🖥️ Console'), out),
      h('div', { class: 'el-col el-col-ring' }, h('div', { class: 'mini-title' }, '🔁 The event loop (libuv)'), ring, phaseCard),
      h('div', { class: 'el-col el-col-q' },
        h('div', { class: 'mini-title' }, '🥞 Call stack (V8)'), stack,
        microWrap,
        qbox('timers', '⏱ Timers', 'min-heap by due time', 'q-timers'),
        h('div', { class: 'el-q q-pool' }, h('div', { class: 'el-q-title' }, '🧵 Thread pool', h('span', { class: 'muted' }, ' · 4 threads · fs, dns, crypto')), pool),
        h('div', { class: 'el-qpair' }, qbox('poll', '📥 Poll queue', 'finished I/O'), qbox('check', '✅ Check queue', 'setImmediate'))));
    const note = h('div', { class: 'el-note el-bignote' });
    const first = SD.kit.btn('⏮', () => { stop(); go(0); });
    const back = SD.kit.btn('◀ Back', () => { stop(); go(i - 1); });
    const step = SD.kit.btn('Step ▶', () => { stop(); go(i + 1, true); }, 'primary');
    const last = SD.kit.btn('⏭', () => { stop(); go(snaps.length - 1); });
    const play = SD.kit.btn('▶ Play', () => toggle());
    const sp = SD.kit.slider('Speed', 1, 5, 1, 2, (v) => { speed = [0, 1800, 1100, 750, 450, 250][v]; }, (v) => ['', 'slow', 'calm', 'normal', 'quick', 'fast'][v]);
    const scrub = h('input', { type: 'range', min: 0, max: 0, value: 0, class: 'el-scrub', 'aria-label': 'Jump to step', oninput: () => { stop(); go(+scrub.value); } });
    const counter = h('span', { class: 'muted small el-counter' });
    first.title = 'First step'; last.title = 'Last step';
    root.append(h('div', { class: 'sim-controls' }, tabs), about, options, builder, stage, note,
      h('div', { class: 'sim-controls el-transport' }, first, back, step, last, play, sp, h('div', { class: 'el-scrubwrap' }, scrub, counter)));

    // ---------- builder ----------
    const countLogs = (ops) => ops.reduce((a, op) => a + (op.k === 'log' ? 1 : 0) + countLogs(op.body || []) + countLogs(op.before || []) + countLogs(op.after || []) + (op.links || []).reduce((b, l) => b + countLogs(l.body || []), 0), 0);
    const letter = () => { const n = countLogs(st.custom); return n < 26 ? String.fromCharCode(65 + n) : 'X' + n; };
    function targets() {
      const list = [{ name: '📄 Top level (main script)', arr: st.custom, link: false }];
      const walk = (ops, depth) => ops.forEach((op) => {
        const pad = '  '.repeat(depth);
        if (op.k === 'chain') op.links.forEach((l) => { list.push({ name: `${pad}↳ inside ${l.label}`, arr: l.body, link: true }); walk(l.body, depth + 1); });
        else if (op.k === 'async') {
          list.push({ name: `${pad}↳ async fn #${op.label.split('#')[1]}, before await`, arr: op.before, link: false }); walk(op.before, depth + 1);
          list.push({ name: `${pad}↳ async fn #${op.label.split('#')[1]}, after await`, arr: op.after, link: false }); walk(op.after, depth + 1);
        } else if (op.body) { list.push({ name: `${pad}↳ inside ${op.label}`, arr: op.body, link: false }); walk(op.body, depth + 1); }
      });
      walk(st.custom, 1);
      return list;
    }
    function add(make) {
      const arr = st.target || st.custom;
      arr.push(make());
      st.history.push(arr);
      load(true);
    }
    const PALETTE = [
      ['console.log', () => L(letter())],
      ['setTimeout 0', () => ({ k: 'timeout', ms: 0, body: [L(letter())] })],
      ['setTimeout 10', () => ({ k: 'timeout', ms: 10, body: [L(letter())] })],
      ['setInterval 7ms ×3', () => ({ k: 'interval', ms: 7, times: 3, body: [L(letter())] })],
      ['setImmediate', () => ({ k: 'immediate', body: [L(letter())] })],
      ['process.nextTick', () => ({ k: 'tick', body: [L(letter())] })],
      ['Promise .then', () => ({ k: 'then', body: [L(letter())] })],
      ['queueMicrotask', () => ({ k: 'micro', body: [L(letter())] })],
      ['.then().then()', () => { const a = letter(); const ch = { k: 'chain', start: 'resolve', links: [{ k: 'then', body: [L(a)] }] }; st.custom.push(ch); const b = letter(); st.custom.pop(); ch.links.push({ k: 'then', body: [L(b)] }); return ch; }],
      ['reject → .then → .catch', () => { const a = letter(); const ch = { k: 'chain', start: 'reject', links: [{ k: 'then', body: [L(a)] }] }; st.custom.push(ch); const b = letter(); st.custom.pop(); ch.links.push({ k: 'catch', body: [L(b)] }); return ch; }],
      ['fs.readFile', () => ({ k: 'io', ms: 5, body: [L(letter())] })],
      ['async / await', () => { const a = letter(); const op = { k: 'async', before: [L(a)], after: [] }; st.custom.push(op); op.after.push(L(letter())); st.custom.pop(); return op; }],
      ['await sleep(5)', () => { const a = letter(); const op = { k: 'async', before: [L(a)], sleep: 5, after: [] }; st.custom.push(op); op.after.push(L(letter())); st.custom.pop(); return op; }],
    ];
    function paintBuilder() {
      builder.innerHTML = '';
      if (st.key !== 'build') { builder.style.display = 'none'; return; }
      builder.style.display = '';
      const list = targets();
      if (!list.some((t) => t.arr === st.target)) st.target = st.custom;
      const sel = h('select', { class: 'elb-target', onchange: () => { st.target = list[+sel.value].arr; paintBuilder(); } },
        list.map((t, n) => h('option', { value: n, selected: t.arr === st.target }, t.name)));
      const cur = list.find((t) => t.arr === st.target);
      const btns = PALETTE.map(([t, make]) => h('button', { type: 'button', class: 'elb-btn', onclick: () => add(make) }, t));
      btns.push(h('button', { type: 'button', class: 'elb-btn bad', disabled: !cur.link, title: cur.link ? '' : 'Pick a .then/.catch callback as the target first', onclick: () => add(() => ({ k: 'throw' })) }, 'throw'));
      builder.append(
        h('div', { class: 'elb-row' }, h('span', { class: 'mini-title' }, 'Add to'), sel,
          SD.kit.btn('↶ Undo', () => { const arr = st.history.pop(); if (arr) arr.pop(); load(true); }),
          SD.kit.btn('🗑 Clear', () => { st.custom.length = 0; st.history = []; st.target = st.custom; load(true); }),
          SD.kit.btn('🎲 Random', () => { st.custom = SD.ndLoopSim.random(2 + (Math.random() < 0.5 ? 1 : 0)); st.history = []; st.target = st.custom; load(true); })),
        h('div', { class: 'elb-palette' }, btns),
        h('p', { class: 'small muted', style: { margin: '6px 0 0' } }, 'Every callback you add logs the next letter. Pick a callback in “Add to” to nest things inside it.'));
    }

    // ---------- rendering ----------
    function load() {
      stop();
      const P = PRESETS[st.key];
      const program = st.key === 'build' ? st.custom : JSON.parse(JSON.stringify(P.program));
      prog = program;
      const opts = { esm: st.esm, startup: st.startup, showEmpty: st.showEmpty };
      const src = gen(prog, opts);
      snaps = simulate(prog, opts);
      about.innerHTML = P ? P.about : 'Build a program from the buttons below. The visualiser re-runs the model every time you add something.';
      paintBuilder();
      codeBox.innerHTML = '';
      const html = SD.ndHighlight(src, 'js').split('\n');
      codeLines = html.map((l, n) => h('div', { class: 'el-line' }, h('span', { class: 'el-ln' }, n + 1), h('span', { html: l || ' ' })));
      codeBox.append(...codeLines);
      scrub.max = snaps.length - 1;
      go(0);
    }

    const chipEl = (x, extra, cls) => h('span', { class: 'el-chip k-' + x.kind + (cls ? ' ' + cls : ''), 'data-uid': x.uid, title: x.label }, x.label + (extra || ''));
    function fill(id, items) { qs[id].innerHTML = ''; if (!items.length) qs[id].append(h('span', { class: 'el-empty' }, 'empty')); items.forEach((t) => qs[id].append(t)); }
    function rects() {
      const m = new Map();
      const sr = stage.getBoundingClientRect();
      stage.querySelectorAll('[data-uid]').forEach((el) => { const r = el.getBoundingClientRect(); if (r.width) m.set(el.dataset.uid, { x: r.left - sr.left + r.width / 2, y: r.top - sr.top + r.height / 2 }); });
      return m;
    }
    function centerOf(el) { const sr = stage.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - sr.left + r.width / 2, y: r.top - sr.top + r.height / 2 }; }

    function go(n, animate) {
      i = Math.max(0, Math.min(snaps.length - 1, n));
      const S = snaps[i];
      stage.querySelectorAll('.packet').forEach((p) => p.remove()); // a fast click cancels flights still in the air
      const before = animate && !reduce && speed >= 250 ? rects() : null;
      const lineEl = S.line != null ? codeLines[S.line] : null;
      const lineAt = before && lineEl && lineEl.getBoundingClientRect().width ? centerOf(lineEl) : null;

      note.innerHTML = S.note;
      note.classList.toggle('bad', !!S.crashed);
      counter.textContent = `Step ${i + 1} / ${snaps.length}`;
      scrub.value = i;
      back.disabled = first.disabled = i === 0;
      step.disabled = last.disabled = i === snaps.length - 1;
      codeLines.forEach((d, k) => d.classList.toggle('on', k === S.line));
      if (lineEl) { const cb = codeBox.getBoundingClientRect(), lb = lineEl.getBoundingClientRect(); if (lb.top < cb.top || lb.bottom > cb.bottom) codeBox.scrollTop += lb.top - cb.top - cb.height / 2; }
      ring.set(S.phase, S.turn, S.time);
      const info = PHASE_INFO[S.phase] || PHASE_INFO.main;
      phaseCard.innerHTML = '';
      phaseCard.append(h('b', null, info[0]), h('p', { class: 'small', html: info[1] }));
      microWrap.classList.toggle('on', S.phase === 'micro');

      stack.innerHTML = '';
      if (!S.stack.length) stack.append(h('div', { class: 'el-empty' }, 'empty'));
      S.stack.slice().reverse().forEach((f) => stack.append(h('div', { class: 'el-frame k-' + f.kind, 'data-uid': f.uid }, f.label)));
      fill('tick', S.tick.map((x) => chipEl(x)));
      fill('micro', S.micro.map((x) => chipEl(x)));
      fill('check', S.check.map((x) => chipEl(x)));
      fill('timers', S.timers.map((x) => chipEl(x, ` · ${x.due}ms`, x.due <= S.time ? 'due' : '')));
      const working = S.io.filter((x) => !x.ready);
      fill('poll', S.io.filter((x) => x.ready).map((x) => chipEl(x, ' · done')));
      pool.innerHTML = '';
      for (let t = 0; t < 4; t++) {
        const job = working[t];
        pool.append(h('div', { class: 'el-thread' + (job ? ' busy' : '') }, h('span', { class: 'muted' }, `thread ${t + 1}`), job ? chipEl(job, ' · reading…') : h('span', { class: 'el-empty' }, 'idle')));
      }
      out.innerHTML = '';
      if (!S.out.length) out.append(h('div', { class: 'el-empty' }, '(nothing printed yet)'));
      S.out.forEach((o) => out.append(h('div', { class: 'el-out-line', 'data-uid': o.uid }, h('span', null, '> ', o.v), h('span', { class: 'el-out-from' }, o.from))));
      if (S.crashed) out.append(h('div', { class: 'el-out-line err' }, '💥 Uncaught (in promise) Error: boom — process exited with code 1'));
      out.scrollTop = out.scrollHeight;

      if (before) {
        const ms = Math.min(700, speed * 0.6);
        stage.querySelectorAll('[data-uid]').forEach((el) => {
          const was = before.get(el.dataset.uid);
          const now = centerOf(el);
          const from = was && Math.hypot(was.x - now.x, was.y - now.y) > 24 ? was : !was ? lineAt : null;
          if (!from) return;
          el.style.visibility = 'hidden';
          const lbl = el.classList.contains('el-out-line') ? el.firstChild.textContent : (el.textContent.split(' ')[0] || '•');
          SD.fly(stage, from, now, { label: lbl, ms, cls: 'el-packet' }).then(() => { el.style.visibility = ''; el.classList.add('landed'); });
        });
      }
      if (i === snaps.length - 1) stop();
    }
    function stop() { if (timer) clearTimeout(timer); timer = null; play.textContent = '▶ Play'; }
    function tickPlay() { if (i >= snaps.length - 1) { stop(); return; } go(i + 1, true); timer = setTimeout(tickPlay, speed); }
    function toggle() { if (timer) { stop(); return; } if (i >= snaps.length - 1) go(0); play.textContent = '⏸ Pause'; timer = setTimeout(tickPlay, 150); }
    const onKey = (e) => {
      if (e.target.closest && e.target.closest('input, select, textarea, button')) return;
      const r = root.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); stop(); go(i + 1, true); } else if (e.key === 'ArrowLeft') { e.preventDefault(); stop(); go(i - 1); }
    };
    document.addEventListener('keydown', onKey);
    SD.onLeave(() => { stop(); document.removeEventListener('keydown', onKey); });
    load();
  };

  // ------------------------------------------------------------------
  // Predict the output (random programs, checked by the model)
  // ------------------------------------------------------------------
  W['loop-order'] = (root) => {
    let level = 1, prog, answer, guess = [], streak = SD.store.get('nd-order-streak', 0);
    root.append(h('div', { class: 'sim-try', html: '<b>Predict the output.</b> Click the letters in the order you think they’ll print. Some letters may never print (a skipped <code>.then</code> or an unused <code>.catch</code>). Every puzzle is generated fresh and checked by the same event-loop model the visualiser uses — a model tested against real Node.' }));
    const lv = SD.kit.pills([['1', '● Warm-up'], ['2', '●● Tricky'], ['3', '●●● Evil']], '1', (v) => { level = +v; deal(); });
    const streakEl = h('span', { class: 'stat' });
    const codeBox = h('div');
    const choices = h('div', { class: 'lo-choices' });
    const yours = h('div', { class: 'lo-yours' });
    const result = h('div', { class: 'lo-result' });
    const actions = h('div', { class: 'sim-controls', style: { marginTop: '10px' } });
    root.append(h('div', { class: 'sim-controls' }, lv, streakEl), codeBox,
      h('div', { class: 'mini-title', style: { marginTop: '12px' } }, 'Click in print order:'), choices,
      h('div', { class: 'mini-title', style: { marginTop: '10px' } }, 'Your answer:'), yours, actions, result);
    function deal() {
      prog = randomProgram(level);
      const snaps = simulate(prog);
      answer = snaps[snaps.length - 1].out.map((o) => o.v);
      guess = [];
      codeBox.innerHTML = '';
      codeBox.append(SD.ndCode(gen(prog), 'js'));
      result.innerHTML = '';
      paint();
    }
    function paint() {
      streakEl.innerHTML = `🔥 Streak <b>${streak}</b>`;
      choices.innerHTML = '';
      answer.slice().sort().forEach((v) => choices.append(h('button', { type: 'button', class: 'lo-btn', disabled: guess.includes(v) || result.innerHTML !== '', onclick: () => { guess.push(v); paint(); if (guess.length === answer.length) check(); } }, v)));
      yours.innerHTML = '';
      if (!guess.length) yours.append(h('span', { class: 'muted small' }, '…'));
      guess.forEach((v, n) => yours.append(h('span', { class: 'lo-tok' + (result.innerHTML ? (answer[n] === v ? ' right' : ' wrong') : '') }, v)));
      actions.innerHTML = '';
      actions.append(SD.kit.btn('↶ Undo', () => { guess.pop(); paint(); }), SD.kit.btn('New puzzle ↻', deal, result.innerHTML ? 'primary' : ''));
    }
    function check() {
      const ok = guess.join() === answer.join();
      streak = ok ? streak + 1 : 0;
      SD.store.set('nd-order-streak', streak);
      result.innerHTML = '';
      result.append(h('div', { class: 'el-note' + (ok ? ' good' : ' bad'), html: (ok ? '✅ <b>Correct!</b> ' : '❌ <b>Not quite.</b> ') + 'Real order: <b>' + answer.join(' → ') + '</b>' }),
        h('p', { class: 'small muted', html: 'Rule of thumb: <b>sync code</b> first → <b>all nextTicks</b> → <b>all promise microtasks</b> (each <code>.then</code> link only after the one before it) → then the loop: <b>timers</b> → <b>poll</b> (I/O) → <b>check</b> (setImmediate). Both microtask queues drain again after <i>every</i> callback. Step through it in the <a href="#/lab">Event loop lab</a>.' }));
      paint();
    }
    deal();
  };
})(window.SD);
