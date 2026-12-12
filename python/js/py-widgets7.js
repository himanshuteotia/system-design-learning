// Python playgrounds (stage 6 — Python at work): CSV group-by report, logging levels, FastAPI routes.
// Group-by and logging outputs are computed here and checked against real Python in the browser;
// the FastAPI responses were recorded from a real FastAPI app (TestClient).
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;

  // ------------------------------------------------------------------
  // 1. Group-by report from a CSV
  // ------------------------------------------------------------------
  const SALES = [
    ['Jan', 'north', 'pens', 120], ['Jan', 'south', 'paper', 80], ['Jan', 'north', 'paper', 50],
    ['Feb', 'east', 'pens', 200], ['Feb', 'south', 'pens', 90], ['Feb', 'north', 'ink', 60],
    ['Mar', 'east', 'paper', 70], ['Mar', 'south', 'ink', 40], ['Mar', 'north', 'pens', 110],
  ];
  const COLS = { month: 0, region: 1, product: 2 };
  SD.pySalesCsv = 'month,region,product,amount\n' + SALES.map((r) => r.join(',')).join('\n') + '\n';
  SD.pyGroupResult = (by, metric, sort) => {
    const groups = new Map();
    SALES.forEach((r) => { const k = r[COLS[by]]; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r[3]); });
    let rows = [...groups].map(([k, v]) => [k, metric === 'count' ? v.length : metric === 'sum' ? v.reduce((a, b) => a + b, 0) : v.reduce((a, b) => a + b, 0) / v.length]);
    rows = sort === 'value' ? rows.slice().sort((a, b) => b[1] - a[1]) : rows.slice().sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    return rows;
  };
  SD.pyGroupCode = (by, metric, sort) => {
    const m = { sum: 'sum(vals)', count: 'len(vals)', avg: 'sum(vals) / len(vals)' }[metric];
    const s = sort === 'value' ? 'sorted(result.items(), key=lambda kv: kv[1], reverse=True)   # biggest first' : 'sorted(result.items())    # A → Z by key';
    return `import csv, io
from collections import defaultdict

DATA = """${SD.pySalesCsv}"""

groups = defaultdict(list)
for row in csv.DictReader(io.StringIO(DATA)):      # real file: open("sales.csv", newline="")
    groups[row["${by}"]].append(float(row["amount"]))

result = {key: ${m} for key, vals in groups.items()}
rows = ${s}
for key, value in rows:
    print(f"{key:8} {value:${metric === 'count' ? '8d' : '8.2f'}}")`;
  };
  SD.pyGroupExpect = (by, metric, sort) => SD.pyGroupResult(by, metric, sort)
    .map(([k, v]) => k.padEnd(8) + ' ' + (metric === 'count' ? String(v) : v.toFixed(2)).padStart(8)).join('\n');
  W.groupby = (root) => {
    const o = { by: 'region', metric: 'sum', sort: 'value' };
    const raw = h('pre', { class: 'py-file' }), chart = h('div'), box = h('div'), note = h('div', { class: 'w-note' });
    raw.textContent = SD.pySalesCsv.trim();
    function draw() {
      const rows = SD.pyGroupResult(o.by, o.metric, o.sort);
      chart.innerHTML = '';
      chart.append(SD.chart.bars({ h: 200, cats: rows.map((r) => r[0]), series: [{ name: o.metric, values: rows.map((r) => Math.round(r[1] * 100) / 100), color: SD.chart.colors.accent }], y: { min: 0, label: `${o.metric} of amount by ${o.by}` }, valueLabels: true }));
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyGroupCode(o.by, o.metric, o.sort), 'py', SD.pyGroupExpect(o.by, o.metric, o.sort)));
      note.innerHTML = 'The pattern behind every report: <b>read rows → put each row in a group → reduce each group to one number → sort → print</b>. ' +
        (o.metric === 'avg' ? 'An average needs both the sum and the count — that is why we keep the whole list per group.' : o.metric === 'count' ? 'Count ignores the amounts: it is just <code>len()</code> of each group.' : '<code>defaultdict(list)</code> makes an empty list the first time a key is seen.');
    }
    root.append(h('div', { class: 'py-w-row' },
      kit.pills([['region', 'by region'], ['product', 'by product'], ['month', 'by month']], o.by, (v) => { o.by = v; draw(); }),
      kit.pills([['sum', 'sum'], ['count', 'count'], ['avg', 'average']], o.metric, (v) => { o.metric = v; draw(); }),
      kit.pills([['value', 'biggest first'], ['name', 'A → Z']], o.sort, (v) => { o.sort = v; draw(); })),
    h('div', { class: 'py-w-row', style: { alignItems: 'flex-start' } }, h('div', null, h('div', { class: 'mini-title' }, 'sales.csv'), raw), h('div', { style: { flex: 1, minWidth: '260px' } }, chart)), box, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 2. Logging: logger level × handler level × format
  // ------------------------------------------------------------------
  const LEVELS = ['DEBUG', 'INFO', 'WARNING', 'ERROR', 'CRITICAL'];
  const MSGS = ['price lookup for order 17', 'order 17 paid', 'card expires next month', 'payment service timed out', 'database is down'];
  const FMTS = {
    plain: ['%(levelname)s:%(name)s:%(message)s', (l, n, m) => `${l}:${n}:${m}`],
    padded: ['%(levelname)-8s %(name)s | %(message)s', (l, n, m) => `${l.padEnd(8)} ${n} | ${m}`],
    json: ['{"level": "%(levelname)s", "logger": "%(name)s", "msg": "%(message)s"}', (l, n, m) => `{"level": "${l}", "logger": "${n}", "msg": "${m}"}`],
  };
  SD.pyLogCode = (lv, hv, fmt) => `import logging, sys

log = logging.getLogger("billing")
log.setLevel(logging.${lv})              # filter 1: the logger

handler = logging.StreamHandler(sys.stdout)
handler.setLevel(logging.${hv})          # filter 2: the handler (where logs go)
handler.setFormatter(logging.Formatter(${JSON.stringify(FMTS[fmt][0]).replace(/^"|"$/g, "'").replace(/\\"/g, '"')}))
log.addHandler(handler)

log.debug("${MSGS[0]}")
log.info("${MSGS[1]}")
log.warning("${MSGS[2]}")
log.error("${MSGS[3]}")
log.critical("${MSGS[4]}")`;
  SD.pyLogExpect = (lv, hv, fmt) => {
    const min = Math.max(LEVELS.indexOf(lv), LEVELS.indexOf(hv));
    return LEVELS.map((l, i) => (i >= min ? FMTS[fmt][1](l, 'billing', MSGS[i]) : null)).filter(Boolean).join('\n');
  };
  W.loglevels = (root) => {
    const o = { lv: 'DEBUG', hv: 'WARNING', fmt: 'padded' };
    const ladder = h('div', { class: 'py-ladder' }), box = h('div'), note = h('div', { class: 'w-note' });
    const sel = (key) => { const s = h('select', { class: 'py-select', onchange: (e) => { o[key] = e.target.value; draw(); } }, LEVELS.map((l) => h('option', { value: l }, l))); s.value = o[key]; return s; };
    function draw() {
      const a = LEVELS.indexOf(o.lv), b = LEVELS.indexOf(o.hv);
      ladder.innerHTML = '';
      LEVELS.forEach((l, i) => {
        const why = i < a ? 'stopped by the logger' : i < b ? 'stopped by the handler' : 'printed';
        ladder.append(h('div', { class: 'py-rung ' + (i >= Math.max(a, b) ? 'on' : 'off') }, h('b', null, l), h('span', null, `log.${l.toLowerCase()}(…)`), h('small', null, why)));
      });
      box.innerHTML = '';
      const exp = SD.pyLogExpect(o.lv, o.hv, o.fmt);
      box.append(SD.pyCode(SD.pyLogCode(o.lv, o.hv, o.fmt), 'py', exp || '(nothing printed)'));
      note.innerHTML = 'A message must pass <b>both</b> filters: the logger’s level and then the handler’s level. In production you keep code full of <code>debug()</code> calls and turn them on only when hunting a bug — no code change, just a level.';
    }
    root.append(h('div', { class: 'py-w-row' }, h('label', null, 'logger level ', sel('lv')), h('label', null, 'handler level ', sel('hv')),
      kit.pills([['plain', 'default format'], ['padded', 'padded'], ['json', 'JSON lines']], o.fmt, (v) => { o.fmt = v; draw(); })), ladder, box, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 3. FastAPI: which route answers, and what comes back
  // ------------------------------------------------------------------
  const API_REQS = [
    ['GET', '/items', null, 200, '[{"id": 1, "name": "pen", "price": 1.5}, {"id": 2, "name": "notebook", "price": 4.0}]', 'list_items', 'No query parameter, so <code>max_price</code> is None: every item comes back. FastAPI turns the list of dicts into JSON for you.'],
    ['GET', '/items?max_price=2', null, 200, '[{"id": 1, "name": "pen", "price": 1.5}]', 'list_items', 'A function argument that is <b>not</b> in the path is a <b>query parameter</b>. The text "2" is converted to float because of the type hint.'],
    ['GET', '/items/2', null, 200, '{"id": 2, "name": "notebook", "price": 4.0}', 'get_item', '<code>{item_id}</code> in the path fills the <code>item_id</code> argument, converted to int.'],
    ['GET', '/items/9', null, 404, '{"detail": "Item not found"}', 'get_item', 'Your code raised <code>HTTPException(404)</code>. FastAPI turns it into a JSON error response.'],
    ['GET', '/items/abc', null, 422, '{"detail": [{"type": "int_parsing", "loc": ["path", "item_id"], "msg": "Input should be a valid integer, unable to parse string as an integer", "input": "abc"}]}', null, '"abc" is not an int, so your function <b>never runs</b>. FastAPI answers 422 and says exactly where (<code>loc</code>) and why (<code>msg</code>).'],
    ['POST', '/items', '{"name": "mug", "price": 6}', 201, '{"id": 3, "name": "mug", "price": 6.0}', 'create_item', 'The JSON body is checked against <code>NewItem</code> and arrives as an object. <code>status_code=201</code> means “created”.'],
    ['POST', '/items', '{"name": "", "price": -1}', 422, '{"detail": [{"type": "string_too_short", "loc": ["body", "name"], "msg": "String should have at least 1 character", "input": "", "ctx": {"min_length": 1}}, {"type": "greater_than", "loc": ["body", "price"], "msg": "Input should be greater than 0", "input": -1, "ctx": {"gt": 0.0}}]}', null, 'Both rules from <code>Field(...)</code> fail, and you get <b>both</b> errors at once. Zero validation code in your function.'],
    ['POST', '/items', '{"name": "mug"}', 422, '{"detail": [{"type": "missing", "loc": ["body", "price"], "msg": "Field required", "input": {"name": "mug"}}]}', null, '<code>price</code> has no default, so it is required.'],
    ['DELETE', '/items/1', null, 405, '{"detail": "Method Not Allowed"}', null, 'The path exists, but no function handles DELETE on it: 405.'],
    ['GET', '/users', null, 404, '{"detail": "Not Found"}', null, 'No route matches this path at all.'],
  ];
  SD.pyApiReqs = API_REQS;
  SD.pyApiCode = `from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI()

ITEMS = {
    1: {"id": 1, "name": "pen", "price": 1.5},
    2: {"id": 2, "name": "notebook", "price": 4.0},
}

class NewItem(BaseModel):
    name: str = Field(min_length=1)
    price: float = Field(gt=0)

@app.get("/items")
def list_items(max_price: float | None = None):
    items = list(ITEMS.values())
    if max_price is not None:
        items = [i for i in items if i["price"] <= max_price]
    return items

@app.get("/items/{item_id}")
def get_item(item_id: int):
    if item_id not in ITEMS:
        raise HTTPException(status_code=404, detail="Item not found")
    return ITEMS[item_id]

@app.post("/items", status_code=201)
def create_item(item: NewItem):
    new_id = max(ITEMS) + 1
    ITEMS[new_id] = {"id": new_id, **item.model_dump()}
    return ITEMS[new_id]`;
  W.apiroutes = (root) => {
    let k = 0;
    const chips = h('div', { class: 'py-chips' }), reqBox = h('pre', { class: 'py-file' }), resBox = h('pre', { class: 'py-file' }), code = h('pre', { class: 'py-lines' }), note = h('div', { class: 'w-note' });
    const FN_LINES = { list_items: [15, 20], get_item: [22, 26], create_item: [28, 32] };
    function draw() {
      const [m, url, body, st, res, fn, msg] = API_REQS[k];
      [...chips.children].forEach((c, j) => c.classList.toggle('on', j === k));
      reqBox.textContent = `${m} ${url}` + (body ? `\nContent-Type: application/json\n\n${body}` : '');
      resBox.textContent = `HTTP ${st}\n\n${JSON.stringify(JSON.parse(res), null, 2)}`;
      resBox.classList.toggle('bad', st >= 400);
      code.innerHTML = '';
      SD.pyApiCode.split('\n').forEach((line, i) => {
        const r = fn && FN_LINES[fn];
        code.append(h('div', { class: 'py-line' + (r && i + 1 >= r[0] && i + 1 <= r[1] ? ' on' : '') }, h('span', { class: 'py-ln' }, i + 1), h('code', { html: SD.pyHighlight(line || ' ', 'py') })));
      });
      note.innerHTML = (fn ? `Runs <code>${fn}()</code>. ` : '<b>No function runs.</b> ') + msg;
    }
    API_REQS.forEach(([m, url, body], j) => chips.append(h('button', { type: 'button', class: 'py-chip', onclick: () => { k = j; draw(); } }, `${m} ${url}${body ? ' ' + body : ''}`)));
    root.append(chips, h('div', { class: 'py-w-row', style: { alignItems: 'stretch' } }, h('div', { style: { flex: 1 } }, h('div', { class: 'mini-title' }, 'Request'), reqBox), h('div', { class: 'big-emoji', style: { alignSelf: 'center' } }, '→'), h('div', { style: { flex: 1 } }, h('div', { class: 'mini-title' }, 'Response'), resBox)),
      h('div', { class: 'mini-title' }, 'main.py'), code, note);
    draw();
  };
})(window.SD);
