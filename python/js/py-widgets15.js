// Python playground (stage 6 — subprocess): build a subprocess.run(...) call and see what happens.
// The browser cannot start other programs, so the result is computed here in JS.
// Every combination was checked against real Python (python3 on macOS) — see the lesson notes.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;
  // the "other program" is a tiny Python script, so the example works on every computer
  const RUNS = [
    ['ok', '✅ works', 'print("report.csv: 3 rows", flush=True)', { out: ['report.csv: 3 rows'], err: [], code: 0 }],
    ['fail', '❌ fails (exit 2)', 'import sys; print("error: report.csv not found", file=sys.stderr, flush=True); sys.exit(2)', { out: [], err: ['error: report.csv not found'], code: 2 }],
    ['slow', '🐢 takes 2 seconds', 'import time; print("working...", flush=True); time.sleep(2); print("done", flush=True)', { out: ['working...', 'done'], err: [], code: 0, slow: true }],
  ];
  const byId = (id) => RUNS.find((r) => r[0] === id);
  SD.pyProcOptions = { run: RUNS.map((r) => r[0]), capture: [true, false], text: [true, false], check: [false, true], timeout: [false, true] };

  SD.pyProcCode = (o) => {
    const opts = [o.capture && 'capture_output=True', o.text && 'text=True', o.check && 'check=True', o.timeout && 'timeout=1'].filter(Boolean);
    return `import subprocess
import sys

# the "other program": a tiny Python script (in real life: ["git", "status"], ["ffmpeg", ...])
CHILD = '${byId(o.run)[2]}'

try:
    r = subprocess.run(
        [sys.executable, "-c", CHILD],${opts.map((x) => '\n        ' + x + ',').join('')}
    )
    print("returncode:", r.returncode)
    print("stdout:", repr(r.stdout))
    print("stderr:", repr(r.stderr))
except subprocess.CalledProcessError as e:
    print("CalledProcessError: exit status", e.returncode)
    print("stderr:", repr(e.stderr))
except subprocess.TimeoutExpired as e:
    print("TimeoutExpired: still running after", e.timeout, "s, so it was stopped")`;
  };

  // what appears on the screen (the child's own output first, if it was not captured)
  SD.pyProcExpect = (o) => {
    const S = byId(o.run)[3];
    const timedOut = S.slow && o.timeout;
    const shown = timedOut ? S.out.slice(0, 1) : S.out;
    const rep = (lines) => {
      if (!o.capture) return 'None';
      const body = lines.map((l) => l + '\\n').join('');
      return (o.text ? '' : 'b') + `'${body}'`;
    };
    const lines = o.capture ? [] : [...shown, ...S.err];
    if (timedOut) lines.push('TimeoutExpired: still running after 1 s, so it was stopped');
    else if (o.check && S.code) lines.push(`CalledProcessError: exit status ${S.code}`, 'stderr: ' + rep(S.err));
    else lines.push(`returncode: ${S.code}`, 'stdout: ' + rep(S.out), 'stderr: ' + rep(S.err));
    return lines.join('\n');
  };

  SD.pyProcNote = (o) => {
    const S = byId(o.run)[3];
    if (S.slow && o.timeout) return '⏱️ <code>timeout=1</code> stopped the program after 1 second and raised <b>TimeoutExpired</b>. Use a timeout for anything that can hang: network tools, a stuck <code>git push</code>, a program waiting for input.';
    if (S.code && o.check) return '💥 With <code>check=True</code> a non-zero exit code becomes an exception — your script cannot quietly carry on after a failed step. This is what you want in most scripts.';
    if (S.code) return '⚠️ The program <b>failed</b> (exit code 2), but without <code>check=True</code> Python does not complain. If you do not look at <code>r.returncode</code>, your script continues as if all is fine. Turn on <b>check</b>.';
    if (!o.capture) return '👀 Without <code>capture_output=True</code> the output goes <b>straight to the screen</b> and <code>r.stdout</code> is <code>None</code> — your code cannot read it. Fine for “just run it”, not for “run it and use the result”.';
    if (!o.text) return '🔢 Without <code>text=True</code> you get <b>bytes</b> (<code>b\'...\'</code>), not a string. You would need <code>.decode()</code> before <code>.split()</code> or <code>in</code> work as you expect.';
    if (S.slow) return '🐢 No timeout: Python waits the full 2 seconds. That is fine here — but a program that never ends would block your script forever. Try the <b>timeout</b> toggle.';
    return '✅ The usual recipe: <code>capture_output=True, text=True, check=True</code> (and a <code>timeout</code>). <code>r.stdout</code> is a normal string you can <code>.splitlines()</code>.';
  };

  W.procrun = (root) => {
    const o = { run: 'ok', capture: true, text: true, check: false, timeout: false };
    const box = h('div'), note = h('div', { class: 'w-note' });
    function draw() {
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyProcCode(o), 'py', SD.pyProcExpect(o), { norun: true }));
      note.innerHTML = SD.pyProcNote(o);
    }
    const set = (k) => (v) => { o[k] = v; draw(); };
    root.append(
      h('div', { class: 'py-w-row' }, h('span', { class: 'muted small', style: { minWidth: '92px' } }, 'the program'), kit.pills(RUNS.map(([k, t]) => [k, t]), o.run, set('run'))),
      h('div', { class: 'py-w-row' },
        kit.toggle('capture_output', set('capture'), o.capture), kit.toggle('text', set('text'), o.text),
        kit.toggle('check', set('check'), o.check), kit.toggle('timeout=1', set('timeout'), o.timeout)),
      box, note);
    draw();
  };
})(window.SD);
