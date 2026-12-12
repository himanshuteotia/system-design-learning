// Python playgrounds (stage 4 — classes): blueprint vs instances, dunder methods, inheritance lookup,
// dataclass generator, @property guard. Every widget shows a runnable program whose expected output
// is computed here (checked against real Python in the browser).
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;
  const R = SD.pyR;

  // ------------------------------------------------------------------
  // 1. One class, many objects
  // ------------------------------------------------------------------
  const ACCOUNT = R`
class Account:
    bank = "PyBank"                 # class attribute: shared

    def __init__(self, owner, balance=0):
        self.owner = owner          # instance attributes: per object
        self.balance = balance

    def deposit(self, amount):
        self.balance += amount

    def withdraw(self, amount):
        if amount > self.balance:
            raise ValueError("not enough money")
        self.balance -= amount
`;
  W.blueprint = (root) => {
    let objs, cls, log;
    const reset = () => { objs = {}; cls = { bank: 'PyBank' }; log = []; };
    reset();
    const ACTS = [
      ['a = Account("Asha", 100)', () => { objs.a = { owner: 'Asha', balance: 100, own: {} }; return 'A new object. Python calls <code>__init__(self, "Asha", 100)</code>, and <code>self</code> is the new object.'; }],
      ['b = Account("Ben", 50)', () => { objs.b = { owner: 'Ben', balance: 50, own: {} }; return 'A second object from the same class. Its data is separate.'; }],
      ['a.deposit(25)', () => { if (!objs.a) return null; objs.a.balance += 25; return '<code>a.deposit(25)</code> is really <code>Account.deposit(a, 25)</code>: Python passes <code>a</code> as <code>self</code>. Only a changes.'; }],
      ['b.withdraw(20)', () => { if (!objs.b) return null; objs.b.balance -= 20; return 'Same method, different object → b changes.'; }],
      ['Account.bank = "NewBank"', () => { cls.bank = 'NewBank'; return 'Changing a <b>class</b> attribute: every object that has no own <code>bank</code> sees the new value.'; }],
      ['a.bank = "MyBank"', () => { if (!objs.a) return null; objs.a.own.bank = 'MyBank'; return 'Assigning on an object creates an <b>instance</b> attribute that hides the class one — for <code>a</code> only.'; }],
    ];
    const classCard = h('div', { class: 'py-classcard' });
    const insts = h('div', { class: 'py-insts' });
    const note = h('div', { class: 'w-note' });
    const codeBox = h('div');
    function program() {
      const names = Object.keys(objs);
      return ACCOUNT + '\n' + log.join('\n') + (names.length ? '\n' + names.map((n) => `print(${n}.owner, ${n}.balance, ${n}.bank)`).join('\n') : '');
    }
    function expected() { return Object.keys(objs).map((n) => `${objs[n].owner} ${objs[n].balance} ${objs[n].own.bank || cls.bank}`).join('\n'); }
    function draw(msg) {
      classCard.innerHTML = '';
      classCard.append(h('div', { class: 'py-frame-h' }, '🏛️ class Account  (the blueprint)'),
        h('div', { class: 'py-chips' }, h('span', { class: 'py-chip' }, `bank = '${cls.bank}'`), ...['__init__()', 'deposit()', 'withdraw()'].map((m) => h('span', { class: 'py-chip dim' }, m))));
      insts.innerHTML = '';
      Object.entries(objs).forEach(([n, o]) => insts.append(h('div', { class: 'py-frame top' },
        h('div', { class: 'py-frame-h' }, `📦 ${n}  (an Account object)`),
        h('div', { class: 'py-chips' }, h('span', { class: 'py-chip' }, `owner = '${o.owner}'`), h('span', { class: 'py-chip' }, `balance = ${o.balance}`),
          o.own.bank ? h('span', { class: 'py-chip on' }, `bank = '${o.own.bank}'`) : h('span', { class: 'py-chip dim' }, `bank → class: '${cls.bank}'`)))));
      if (!Object.keys(objs).length) insts.append(h('p', { class: 'muted small' }, 'No objects yet. A class alone holds no account data.'));
      if (msg) note.innerHTML = msg;
      codeBox.innerHTML = '';
      codeBox.append(SD.pyCode(program(), 'py', expected() || '(nothing printed yet)'));
    }
    const btns = h('div', { class: 'py-chips' }, ACTS.map(([c, fn]) => h('button', { type: 'button', class: 'py-chip', onclick: () => { const m = fn(); if (m == null) { note.innerHTML = 'Create that object first.'; return; } log.push(c); draw(m); } }, c)),
      h('button', { type: 'button', class: 'py-chip', onclick: () => { reset(); draw('Start again. Click the actions in any order.'); } }, '↺ reset'));
    root.append(btns, h('div', { class: 'grid grid-2', style: { marginTop: '10px', alignItems: 'start' } }, h('div', null, classCard, insts), h('div', null, h('div', { class: 'mini-title' }, 'The program so far (runnable)'), codeBox)), note);
    draw('Click the actions in order: make <b>a</b> and <b>b</b>, change them, then change the class attribute.');
  };

  // ------------------------------------------------------------------
  // 2. Dunder methods: which special method does each operation call?
  // ------------------------------------------------------------------
  const DUN = [
    ['__repr__', 'def __repr__(self):\n        return f"Money({self.amount}, {self.cur!r})"', 'for developers: the REPL, lists, debugging'],
    ['__str__', 'def __str__(self):\n        return f"{self.amount:.2f} {self.cur}"', 'for users: print() and f-strings'],
    ['__eq__', 'def __eq__(self, other):\n        return (self.amount, self.cur) == (other.amount, other.cur)', '=='],
    ['__lt__', 'def __lt__(self, other):\n        return self.amount < other.amount', '< and sorted()'],
    ['__add__', 'def __add__(self, other):\n        return Money(self.amount + other.amount, self.cur)', '+'],
    ['__bool__', 'def __bool__(self):\n        return self.amount != 0', 'if m: / bool(m)'],
  ];
  const DOPS = [
    ['print(m)', ['__str__', '__repr__']], ['print([m, n])', ['__repr__']], ['print(m == Money(10))', ['__eq__']],
    ['print(m < n)', ['__lt__']], ['print(m + n)', ['__add__']], ['print(bool(Money(0)))', ['__bool__']], ['print(sorted([m, n]))', ['__lt__', '__repr__']],
  ];
  const OBJ = '<__main__.Money object at 0x…>';
  SD.pyDunderExpect = (on, op) => {
    const rp = (a) => (on.__repr__ ? `Money(${a}, 'AED')` : OBJ);
    const sv = (a) => (on.__str__ ? `${a}.00 AED` : rp(a));
    switch (op) {
      case 'print(m)': return sv(10);
      case 'print([m, n])': return `[${rp(10)}, ${rp(5)}]`;
      case 'print(m == Money(10))': return on.__eq__ ? 'True' : 'False';
      case 'print(m < n)': return on.__lt__ ? 'False' : "TypeError: '<' not supported between instances of 'Money' and 'Money'";
      case 'print(m + n)': return on.__add__ ? sv(15) : "TypeError: unsupported operand type(s) for +: 'Money' and 'Money'";
      case 'print(bool(Money(0)))': return on.__bool__ ? 'False' : 'True';
      case 'print(sorted([m, n]))': return on.__lt__ ? `[${rp(5)}, ${rp(10)}]` : "TypeError: '<' not supported between instances of 'Money' and 'Money'";
    }
    return '';
  };
  W.dunder = (root) => {
    const on = Object.fromEntries(DUN.map(([n]) => [n, true]));
    let op = DOPS[0][0];
    const toggles = h('div', { class: 'py-w-row' }, DUN.map(([n]) => kit.toggle(n, (v) => { on[n] = v; draw(); }, true)));
    const box = h('div'), note = h('div', { class: 'w-note' });
    function draw() {
      const methods = DUN.filter(([n]) => on[n]).map(([, c]) => '    ' + c).join('\n\n');
      const code = 'class Money:\n    def __init__(self, amount, cur="AED"):\n        self.amount = amount\n        self.cur = cur\n' + (methods ? '\n' + methods + '\n' : '') + '\nm = Money(10)\nn = Money(5)\n' + op;
      box.innerHTML = '';
      box.append(SD.pyCode(code, 'py', SD.pyDunderExpect(on, op)));
      const used = DOPS.find(([o]) => o === op)[1];
      const desc = (n) => DUN.find(([x]) => x === n)[2];
      note.innerHTML = `<code>${op.replace(/^print\((.*)\)$/, '$1')}</code> makes Python call <b>${used.join('</b> then <b>')}</b> (${used.map(desc).join('; ')}). ` +
        (used.some((u) => !on[u]) ? 'It is switched off, so you see Python’s <b>default</b> behaviour: identity for <code>==</code>, truthy for <code>bool</code>, an ugly address for <code>repr</code>, or a TypeError.' : 'Switch it off to see what Python does without it.');
    }
    root.append(h('div', { class: 'mini-title' }, 'Methods in the class (switch them off)'), toggles,
      h('div', { class: 'mini-title', style: { marginTop: '8px' } }, 'Operation'), kit.pills(DOPS.map(([o]) => [o, o.replace(/^print\((.*)\)$/, '$1')]), op, (v) => { op = v; draw(); }), box, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 3. Inheritance: where does Python find the method? (MRO)
  // ------------------------------------------------------------------
  SD.pyMroExpect = (o, obj, meth) => {
    const speak = (c) => (c === 'Puppy' && o.pSpeak ? (o.pSuper ? 'Yip! ' + speak('Dog') : 'Yip') : c === 'Animal' ? '...' : o.dSpeak ? 'Woof' : '...');
    const move = (c) => (c === 'Puppy' && o.pMove ? 'tumbles' : 'walks');
    if (meth === 'speak') return speak(obj);
    if (meth === 'move') return move(obj);
    return `${obj} says ${speak(obj)} and ${move(obj)}`;
  };
  W.mro = (root) => {
    const o = { dSpeak: true, pSpeak: true, pSuper: false, pMove: false };
    let obj = 'Puppy', meth = 'speak';
    const chain = h('div', { class: 'py-mro' }), box = h('div'), note = h('div', { class: 'w-note' });
    function code() {
      const dog = o.dSpeak ? '    def speak(self):\n        return "Woof"' : '    pass';
      const pup = [o.pSpeak ? (o.pSuper ? '    def speak(self):\n        return "Yip! " + super().speak()' : '    def speak(self):\n        return "Yip"') : null, o.pMove ? '    def move(self):\n        return "tumbles"' : null].filter(Boolean).join('\n\n') || '    pass';
      return 'class Animal:\n    def speak(self):\n        return "..."\n\n    def move(self):\n        return "walks"\n\n    def describe(self):\n        return f"{type(self).__name__} says {self.speak()} and {self.move()}"\n\n' +
        `class Dog(Animal):\n${dog}\n\nclass Puppy(Dog):\n${pup}\n\nprint(${obj}().${meth}())`;
    }
    function draw() {
      const has = { Puppy: { speak: o.pSpeak, move: o.pMove, describe: false }, Dog: { speak: o.dSpeak, move: false, describe: false }, Animal: { speak: true, move: true, describe: true } };
      const path = ['Puppy', 'Dog', 'Animal'].slice(['Puppy', 'Dog', 'Animal'].indexOf(obj));
      const found = path.find((c) => has[c][meth]);
      chain.innerHTML = '';
      path.forEach((c, i) => {
        if (i) chain.append(h('span', { class: 'py-mro-arrow' }, '→'));
        const idx = path.indexOf(found);
        chain.append(h('div', { class: 'py-mro-box' + (c === found ? ' hit' : i < idx ? ' miss' : ' skip') }, h('b', null, c), h('small', null, Object.keys(has[c]).filter((m) => has[c][m]).map((m) => m + '()').join(' ') || '(nothing of its own)')));
      });
      chain.append(h('span', { class: 'py-mro-arrow' }, '→'), h('div', { class: 'py-mro-box skip' }, h('b', null, 'object'), h('small', null, '__repr__, __eq__…')));
      box.innerHTML = '';
      box.append(SD.pyCode(code(), 'py', SD.pyMroExpect(o, obj, meth)));
      note.innerHTML = `Python looks for <code>${meth}</code> on <b>${obj}</b> first, then each parent, left to right (the <b>MRO</b>: <code>${obj}.__mro__</code>). It uses the <b>first</b> one it finds: <b>${found}</b>.` +
        (meth === 'describe' ? ' <code>describe</code> lives in Animal, but inside it <code>self.speak()</code> starts the search again from the <b>real</b> object’s class — that is why a Puppy still says its own thing.' : '') +
        (o.pSuper && o.pSpeak && obj === 'Puppy' && meth !== 'move' ? ' <code>super().speak()</code> continues the search from the <b>next</b> class after Puppy.' : '');
    }
    root.append(h('div', { class: 'py-w-row' },
      kit.toggle('Dog has speak()', (v) => { o.dSpeak = v; draw(); }, true), kit.toggle('Puppy has speak()', (v) => { o.pSpeak = v; draw(); }, true),
      kit.toggle('…and calls super()', (v) => { o.pSuper = v; draw(); }), kit.toggle('Puppy has move()', (v) => { o.pMove = v; draw(); })),
    h('div', { class: 'py-w-row' }, kit.pills([['Animal', 'Animal()'], ['Dog', 'Dog()'], ['Puppy', 'Puppy()']], obj, (v) => { obj = v; draw(); }), kit.pills([['speak', '.speak()'], ['move', '.move()'], ['describe', '.describe()']], meth, (v) => { meth = v; draw(); })),
    chain, box, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 4. What does @dataclass write for you?
  // ------------------------------------------------------------------
  SD.pyDataclassExpect = (o) => {
    const args = (n, p, q) => `Item(name='${n}', price=${p}${o.qty ? `, qty=${q}` : ''}${o.tags ? ', tags=[]' : ''})`;
    const lines = [args('tea', '8.0', 1), 'True'];
    if (o.order) lines.push('False');
    if (o.frozen) lines.push("FrozenInstanceError: cannot assign to field 'price'");
    else lines.push(args('tea', '9.0', 1));
    return lines.join('\n');
  };
  W.dataclassgen = (root) => {
    const o = { order: false, frozen: false, qty: true, tags: false };
    const left = h('div'), right = h('div'), note = h('div', { class: 'w-note' }), saved = kit.stat('lines you did not write');
    function draw() {
      const deco = o.order || o.frozen ? `@dataclass(${[o.order ? 'order=True' : '', o.frozen ? 'frozen=True' : ''].filter(Boolean).join(', ')})` : '@dataclass';
      const fields = ['    name: str', '    price: float', o.qty ? '    qty: int = 1' : null, o.tags ? '    tags: list = field(default_factory=list)' : null].filter(Boolean).join('\n');
      const src = `from dataclasses import dataclass, field\n\n${deco}\nclass Item:\n${fields}\n\na = Item("tea", 8.0)\nprint(a)\nprint(a == Item("tea", 8.0))\n` +
        (o.order ? 'print(a < Item("cake", 15.0))   # compares fields in order: "tea" < "cake"?\n' : '') +
        (o.frozen ? 'try:\n    a.price = 9.0\nexcept Exception as e:\n    print(type(e).__name__ + ":", e)' : 'a.price = 9.0\nprint(a)');
      const names = ['name', 'price', ...(o.qty ? ['qty'] : []), ...(o.tags ? ['tags'] : [])];
      const initArgs = ['self', 'name: str', 'price: float', ...(o.qty ? ['qty: int = 1'] : []), ...(o.tags ? ['tags: list = None'] : [])].join(', ');
      const set = (n, v) => (o.frozen ? `        object.__setattr__(self, "${n}", ${v})` : `        self.${n} = ${v}`);
      const tuple = `(${names.map((n) => 'self.' + n).join(', ')})`, otuple = `(${names.map((n) => 'other.' + n).join(', ')})`;
      let hand = `class Item:\n    def __init__(${initArgs}):\n${names.map((n) => set(n, n === 'tags' ? '[] if tags is None else tags' : n)).join('\n')}\n\n    def __repr__(self):\n        return (f"Item(${names.map((n) => `${n}={self.${n}!r}`).join(', ')})")\n\n    def __eq__(self, other):\n        if other.__class__ is not self.__class__:\n            return NotImplemented\n        return ${tuple} == ${otuple}\n`;
      if (o.order) hand += ['lt', 'le', 'gt', 'ge'].map((x) => `\n    def __${x}__(self, other):\n        return ${tuple} ${{ lt: '<', le: '<=', gt: '>', ge: '>=' }[x]} ${otuple}\n`).join('');
      if (o.frozen) hand += `\n    def __setattr__(self, name, value):\n        raise FrozenInstanceError(f"cannot assign to field {name!r}")\n\n    def __hash__(self):\n        return hash(${tuple})\n`;
      left.innerHTML = ''; right.innerHTML = '';
      left.append(SD.pyCode(src, 'py', SD.pyDataclassExpect(o)));
      right.append(SD.pyCode(hand, 'py', null, { norun: true }));
      saved.set(hand.split('\n').filter((l) => l.trim()).length - (fields.split('\n').length + 2));
      note.innerHTML = 'You write the fields; <code>@dataclass</code> writes <code>__init__</code>, <code>__repr__</code> and <code>__eq__</code> for you.' +
        (o.order ? ' <code>order=True</code> adds <code>&lt;</code> etc., comparing fields <b>in order</b>, like tuples.' : '') +
        (o.frozen ? ' <code>frozen=True</code> blocks changes and makes objects hashable (usable as dict keys / in sets).' : '') +
        (o.tags ? ' A list default must use <code>field(default_factory=list)</code> — the same mutable-default trap as in functions.' : '');
    }
    root.append(h('div', { class: 'py-w-row' },
      kit.toggle('order=True', (v) => { o.order = v; draw(); }), kit.toggle('frozen=True', (v) => { o.frozen = v; draw(); }),
      kit.toggle('qty: int = 1', (v) => { o.qty = v; draw(); }, true), kit.toggle('tags list field', (v) => { o.tags = v; draw(); }), saved),
    h('div', { class: 'grid grid-2', style: { alignItems: 'start' } }, h('div', null, h('div', { class: 'mini-title' }, 'What you write'), left), h('div', null, h('div', { class: 'mini-title' }, 'Roughly what it writes for you'), right)), note);
    draw();
  };

  // ------------------------------------------------------------------
  // 5. @property: guard an attribute
  // ------------------------------------------------------------------
  SD.pyPropExpect = (prop, v) => (prop && v < 0 ? 'ValueError: balance cannot be negative' : String(v));
  W.propguard = (root) => {
    let prop = true, v = -50;
    const box = h('div'), note = h('div', { class: 'w-note' });
    function draw() {
      const code = prop
        ? `class Account:\n    def __init__(self, balance):\n        self.balance = balance      # uses the setter below\n\n    @property\n    def balance(self):\n        return self._balance\n\n    @balance.setter\n    def balance(self, value):\n        if value < 0:\n            raise ValueError("balance cannot be negative")\n        self._balance = value\n\nacct = Account(100)\nacct.balance = ${v}\nprint(acct.balance)`
        : `class Account:\n    def __init__(self, balance):\n        self.balance = balance\n\nacct = Account(100)\nacct.balance = ${v}\nprint(acct.balance)`;
      box.innerHTML = '';
      box.append(SD.pyCode(code, 'py', SD.pyPropExpect(prop, v)));
      note.innerHTML = prop
        ? (v < 0 ? 'The caller still writes <code>acct.balance = …</code> — but Python runs the <b>setter</b>, which refuses bad values. The object can never be in a broken state.' : 'A valid value goes through the setter into <code>_balance</code>. Reading <code>acct.balance</code> runs the getter.')
        : (v < 0 ? '⚠️ A plain attribute accepts anything. Now the account has a negative balance and nobody noticed.' : 'A plain attribute: simple, and fine until you need rules. You can add a property later <b>without changing any calling code</b>.');
    }
    root.append(h('div', { class: 'py-w-row' }, kit.toggle('use @property', (x) => { prop = x; draw(); }, true), kit.slider('new balance', -200, 300, 50, v, (x) => { v = x; draw(); })), box, note);
    draw();
  };
})(window.SD);
