// Python playground (stage 6 — settings): which setting wins? defaults < config.toml < environment < --flag.
// The output is computed here in JS and checked against real Python (tomllib + os.environ).
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;
  const TOMLS = { none: ['(empty file)', ''], port: ['port = 8080', 'port = 8080\n'], both: ['port + debug', 'port = 8080\ndebug = true\n'] };
  // arrays, not objects: JS would put number-like keys such as '9000' first
  const PORTS = [['unset', 'not set'], ['9000', '"9000"'], ['nine', '"nine"']];
  const DEBUGS = [['unset', 'not set'], ['yes', '"yes"'], ['0', '"0"']];
  SD.pyCfgOptions = { toml: Object.keys(TOMLS), port: PORTS.map((p) => p[0]), debug: DEBUGS.map((d) => d[0]), cli: [false, true] };
  const envLine = (name, v) => (v === 'unset' ? `os.environ.pop("${name}", None)          # ${name} is not set` : `os.environ["${name}"] = "${v}"          # as if: export ${name}=${v}`);

  SD.pyCfgCode = (o) => `import os
import tomllib

DEFAULTS = {"port": 8000, "debug": False, "db_url": "sqlite:///dev.db"}

CONFIG_TOML = """
${TOMLS[o.toml][1]}"""                         # the text of config.toml

${envLine('APP_PORT', o.port)}
${envLine('APP_DEBUG', o.debug)}

def load_settings(cli_port=None):
    settings = dict(DEFAULTS)
    source = {key: "default" for key in settings}
    for key, value in tomllib.loads(CONFIG_TOML).items():
        settings[key], source[key] = value, "config.toml"
    if "APP_PORT" in os.environ:
        settings["port"], source["port"] = int(os.environ["APP_PORT"]), "env APP_PORT"
    if "APP_DEBUG" in os.environ:
        on = os.environ["APP_DEBUG"].lower() in ("1", "true", "yes")
        settings["debug"], source["debug"] = on, "env APP_DEBUG"
    if cli_port is not None:
        settings["port"], source["port"] = cli_port, "--port flag"
    return settings, source

settings, source = load_settings(${o.cli ? 'cli_port=7000' : ''})
for key, value in settings.items():
    print(f"{key:7} = {value!r:20} <- {source[key]}")`;

  // layers[key] = [default, toml, env, cli] (null = not set there); the last non-null wins
  SD.pyCfgLayers = (o) => {
    const L = { port: ['8000', null, null, null], debug: ['False', null, null, null], db_url: ["'sqlite:///dev.db'", null, null, null] };
    if (o.toml !== 'none') L.port[1] = '8080';
    if (o.toml === 'both') L.debug[1] = 'True';
    if (o.port !== 'unset') L.port[2] = o.port === '9000' ? '9000' : '💥 int("nine")';
    if (o.debug !== 'unset') L.debug[2] = o.debug === 'yes' ? 'True' : 'False';
    if (o.cli) L.port[3] = '7000';
    return L;
  };
  const SRC = ['default', 'config.toml', 'env', '--port flag'];
  SD.pyCfgExpect = (o) => {
    if (o.port === 'nine') return "Traceback (most recent call last):\n  ...\nValueError: invalid literal for int() with base 10: 'nine'";
    const L = SD.pyCfgLayers(o);
    return Object.entries(L).map(([k, vals]) => {
      let i = 3; while (vals[i] == null) i--;
      const src = i === 2 ? (k === 'port' ? 'env APP_PORT' : 'env APP_DEBUG') : SRC[i];
      return `${k.padEnd(7)} = ${vals[i].padEnd(20)} <- ${src}`;
    }).join('\n');
  };

  W.cfglayers = (root) => {
    const o = { toml: 'both', port: '9000', debug: 'unset', cli: false };
    const grid = h('div', { class: 'py-cfg' }), box = h('div'), note = h('div', { class: 'w-note' });
    function draw() {
      const L = SD.pyCfgLayers(o);
      grid.innerHTML = '';
      grid.append(h('b', null, 'setting'), ...['1. default (code)', '2. config.toml', '3. environment', '4. --port flag'].map((t) => h('b', { class: 'muted small' }, t)));
      Object.entries(L).forEach(([k, vals]) => {
        let win = 3; while (vals[win] == null) win--;
        grid.append(h('code', null, k), ...vals.map((v, i) => h('span', { class: 'py-cfg-cell' + (v == null ? ' empty' : '') + (i === win ? ' win' : '') + (v && v.startsWith('💥') ? ' boom' : '') }, v == null ? '·' : v)));
      });
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyCfgCode(o), 'py', SD.pyCfgExpect(o)));
      note.innerHTML = o.port === 'nine' ? 'Environment variables are always <b>text</b>. <code>int("nine")</code> fails — and it fails at start-up, which is good: a clear crash now beats a strange bug later. Real code should catch it and say <i>“APP_PORT must be a number”</i>.'
        : o.debug === '0' ? '<code>APP_DEBUG="0"</code> turns debug <b>off</b>, even though config.toml says <code>true</code>. Careful: <code>bool("0")</code> would be <b>True</b> (any non-empty string is) — that is why the code compares with <code>("1", "true", "yes")</code>.'
          : 'Each layer only overrides the settings it actually has; the <b>highlighted</b> value wins. Rule of thumb: code defaults → config file → environment → command line, from weakest to strongest.';
    }
    const row = (label, pills) => h('div', { class: 'py-w-row' }, h('span', { class: 'muted small', style: { minWidth: '92px' } }, label), pills);
    root.append(
      row('config.toml', kit.pills(Object.entries(TOMLS).map(([k, [t]]) => [k, t]), o.toml, (v) => { o.toml = v; draw(); })),
      row('APP_PORT', kit.pills(PORTS, o.port, (v) => { o.port = v; draw(); })),
      row('APP_DEBUG', kit.pills(DEBUGS, o.debug, (v) => { o.debug = v; draw(); })),
      h('div', { class: 'py-w-row' }, kit.toggle('run with --port 7000', (v) => { o.cli = v; draw(); }, o.cli)),
      grid, box, note);
    draw();
  };
})(window.SD);
