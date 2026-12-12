// 🩺 Error helper: common Python error messages in simple English (+ Hindi), each with broken code and the fix.
// SD.pyErrHelp(output) is shown under any ▶ Run result that ends in an error; #/errors lists them all.
// Every "bad" example raises an error that its own `re` matches, and every "fix" runs without error (checked in Python 3.12 + 3.14).
(function (SD) {
  'use strict';
  const { h } = SD;
  const R = SD.pyR;
  SD.pyErrors = [
    { id: 'name', re: /^NameError: name '(.+)' is not defined/, e: '🔤', title: "NameError: name '…' is not defined",
      means: 'Python does not know this name. Usually a <b>typo</b>, a variable used <b>before</b> it gets a value, or text without quotes.',
      hi: 'Python इस नाम को नहीं जानता — अक्सर spelling की गलती, value देने से पहले इस्तेमाल, या quotes के बिना text।',
      causes: ['A typo: <code>totl</code> instead of <code>total</code> (newer Python adds “Did you mean…?”)', 'Using a variable above the line that creates it', 'Text without quotes: <code>print(hello)</code> instead of <code>print("hello")</code>', 'Forgot the import: <code>math.sqrt</code> without <code>import math</code>'],
      bad: R`
total = 10
print(totl)`, fix: R`
total = 10
print(total)`, lesson: 'variables' },
    { id: 'concat', re: /^TypeError: can only concatenate str \(not "(\w+)"\) to str/, e: '➕', title: 'TypeError: can only concatenate str (not "int") to str',
      means: 'You used <code>+</code> to join <b>text and a number</b>. Python will not guess — turn the number into text, or better, use an f-string.',
      hi: 'आपने <code>+</code> से text और number को जोड़ने की कोशिश की। f-string इस्तेमाल करें या <code>str()</code> से number को text बनाएं।',
      causes: ['<code>"Age: " + age</code> where <code>age</code> is an int', 'Joining text with a float total'],
      bad: R`
age = 30
print("Age: " + age)`, fix: R`
age = 30
print(f"Age: {age}")`, lesson: 'strings' },
    { id: 'operand', re: /^TypeError: unsupported operand type\(s\) for (.+): '(\w+)' and '(\w+)'/, e: '🧮', title: "TypeError: unsupported operand type(s) for +: 'int' and 'str'",
      means: 'Maths between two things that do not fit, like a number and a string. Very often the “number” came from <code>input()</code> or a file, so it is really <b>text</b>.',
      hi: 'दो अलग types पर गणित — जैसे number और string। <code>input()</code> या file से आई value हमेशा text होती है: <code>int()</code> या <code>float()</code> से बदलें।',
      causes: ['A value from <code>input()</code>, a CSV file or an environment variable — always a str', '<code>None</code> in a sum: a function that forgot <code>return</code>'],
      bad: R`
count = "5"            # e.g. from input() or a CSV file
print(10 + count)`, fix: R`
count = "5"
print(10 + int(count))`, lesson: 'types' },
    { id: 'int-literal', re: /^ValueError: invalid literal for int\(\) with base 10: (.+)/, e: '🔢', title: "ValueError: invalid literal for int() with base 10: '12.5'",
      means: '<code>int()</code> got text that is not a whole number: decimals, spaces in the middle, a comma, or a word.',
      hi: '<code>int()</code> को ऐसा text मिला जो पूरा number नहीं है — decimal, comma, या कोई शब्द। Decimal के लिए <code>float()</code> लें।',
      causes: ['A decimal: <code>int("12.5")</code> — use <code>float()</code>', 'A thousands comma: <code>"1,200"</code> — remove it with <code>.replace(",", "")</code>', 'Empty text <code>""</code> from an empty CSV cell or input'],
      bad: R`
price = "12.5"
print(int(price))`, fix: R`
price = "12.5"
print(float(price))
print(int(float(price)))   # 12 — if you really need a whole number`, lesson: 'types' },
    { id: 'indent', re: /^IndentationError: (.+)/, e: '↔️', title: "IndentationError: expected an indented block after 'if' statement",
      means: 'The spaces at the start of a line are wrong. After a line ending in <code>:</code> the next lines must be <b>indented</b> (4 spaces), and lines of one block must line up.',
      hi: 'Line की शुरुआत के spaces गलत हैं। <code>:</code> वाली line के बाद अगली lines 4 spaces अंदर होनी चाहिए, और एक block की सब lines एक सीध में।',
      causes: ['Nothing indented after <code>if … :</code>, <code>for … :</code> or <code>def … :</code>', '“unexpected indent”: a line has spaces it should not have', 'Tabs and spaces mixed (set your editor to “4 spaces”)'],
      bad: R`
x = 5
if x > 3:
print("big")`, fix: R`
x = 5
if x > 3:
    print("big")`, lesson: 'ifelse' },
    { id: 'colon', re: /^SyntaxError: expected ':'/, e: '❗', title: "SyntaxError: expected ':'",
      means: 'Lines that start a block — <code>if</code>, <code>elif</code>, <code>else</code>, <code>for</code>, <code>while</code>, <code>def</code>, <code>class</code>, <code>try</code> — must end with a <b>colon</b>.',
      hi: '<code>if</code>, <code>for</code>, <code>def</code> जैसी block शुरू करने वाली line के अंत में colon <code>:</code> ज़रूरी है।',
      causes: ['Forgot the <code>:</code> at the end of <code>if</code> / <code>for</code> / <code>def</code>'],
      bad: R`
x = 5
if x > 3
    print("big")`, fix: R`
x = 5
if x > 3:
    print("big")`, lesson: 'ifelse' },
    { id: 'syntax', re: /^SyntaxError: (.+)/, e: '🧩', title: 'SyntaxError: … (other)',
      means: 'Python cannot even <b>read</b> the code, so nothing runs. Look at the line and the <code>^</code> marker in the message — the mistake is there or just <b>before</b> it.',
      hi: 'Python code को पढ़ ही नहीं पा रहा, इसलिए कुछ नहीं चला। Message में बताई line और <code>^</code> निशान देखें — गलती वहीं या ठीक पहले है।',
      causes: ['A bracket or quote that was never closed: <code>print("hi"</code>', '<code>=</code> instead of <code>==</code> in an <code>if</code>', 'A missing comma in a list or dict'],
      bad: R`
prices = [10, 20, 30
print(sum(prices))`, fix: R`
prices = [10, 20, 30]
print(sum(prices))`, lesson: 'lists' },
    { id: 'key', re: /^KeyError: (.+)/, e: '🔑', title: "KeyError: 'email'",
      means: 'You asked a dict for a <b>key it does not have</b>. Check the spelling and capitals, or use <code>.get(key, default)</code> when the key is optional.',
      hi: 'Dict में यह key नहीं है। Spelling और capital letters जाँचें, या optional key के लिए <code>.get(key, default)</code> लें।',
      causes: ['A typo or different capitals: <code>"Email"</code> vs <code>"email"</code>', 'Optional data that is missing in some rows', 'Reading <code>os.environ["NAME"]</code> when NAME is not set'],
      bad: R`
user = {"name": "Asha", "city": "Dubai"}
print(user["email"])`, fix: R`
user = {"name": "Asha", "city": "Dubai"}
print(user.get("email", "no email"))`, lesson: 'dicts' },
    { id: 'index', re: /^IndexError: (list|string|tuple) index out of range/, e: '📏', title: 'IndexError: list index out of range',
      means: 'You asked for a position that does not exist. A list of 3 items has positions <b>0, 1, 2</b> — not 3.',
      hi: 'यह position मौजूद नहीं है। 3 items वाली list में positions 0, 1, 2 होती हैं — 3 नहीं। आखिरी item के लिए <code>[-1]</code>।',
      causes: ['Counting from 1 instead of 0', '<code>items[len(items)]</code> — the last one is <code>items[-1]</code>', 'An empty list: <code>[][0]</code>'],
      bad: R`
items = ["pen", "book", "lamp"]
print(items[3])`, fix: R`
items = ["pen", "book", "lamp"]
print(items[2], items[-1])`, lesson: 'lists' },
    { id: 'none-attr', re: /^AttributeError: 'NoneType' object has no attribute '(\w+)'/, e: '🕳️', title: "AttributeError: 'NoneType' object has no attribute '…'",
      means: 'The variable is <code>None</code> — “nothing”. Usually it got the result of a method that changes things <b>in place</b> and returns None (<code>.sort()</code>, <code>.append()</code>), or of a function without <code>return</code>.',
      hi: 'Variable में <code>None</code> है। अक्सर <code>x = x.sort()</code> जैसी line से — <code>.sort()</code> list बदलता है पर None लौटाता है।',
      causes: ['<code>names = names.sort()</code> — sort() returns None', 'A function that forgot <code>return</code>', 're.search() found nothing and returned None'],
      bad: R`
names = ["Ravi", "Asha"]
names = names.sort()
names.append("Zoe")`, fix: R`
names = ["Ravi", "Asha"]
names.sort()               # changes the list, returns None
names.append("Zoe")
print(names)`, lesson: 'lists' },
    { id: 'attr', re: /^AttributeError: '(\w+)' object has no attribute '(\w+)'/, e: '🏷️', title: "AttributeError: 'list' object has no attribute 'push'",
      means: 'This type has no method or attribute with that name. Maybe it is from another language, or the value is a different type than you think.',
      hi: 'इस type में इस नाम का method नहीं है — शायद किसी दूसरी language का नाम, या value का type वह नहीं जो आप सोच रहे हैं। <code>type(x)</code> print करें।',
      causes: ['A name from JavaScript or Java: <code>push</code>, <code>length</code>, <code>toUpperCase</code>', 'The value is a str when you expected a list (or the other way)', 'A typo in the method name'],
      bad: R`
cart = ["pen"]
cart.push("book")`, fix: R`
cart = ["pen"]
cart.append("book")
print(cart, len(cart))`, lesson: 'lists' },
    { id: 'none-sub', re: /^TypeError: 'NoneType' object is not (subscriptable|iterable)/, e: '🫙', title: "TypeError: 'NoneType' object is not subscriptable",
      means: 'You used <code>[...]</code> (or a <code>for</code> loop) on <code>None</code>. Almost always a function that <b>forgot <code>return</code></b> — without it, a function returns None.',
      hi: 'आपने <code>None</code> पर <code>[...]</code> या loop लगाया। लगभग हमेशा function में <code>return</code> भूल गए हैं।',
      causes: ['The function builds a value but never returns it', '<code>return</code> is inside an <code>if</code> that did not run'],
      bad: R`
def get_user():
    user = {"name": "Asha"}

user = get_user()
print(user["name"])`, fix: R`
def get_user():
    user = {"name": "Asha"}
    return user

user = get_user()
print(user["name"])`, lesson: 'functions' },
    { id: 'dict-size', re: /^RuntimeError: dictionary changed size during iteration/, e: '🔄', title: 'RuntimeError: dictionary changed size during iteration',
      means: 'You added or deleted keys <b>while looping over the same dict</b>. Loop over a <b>copy</b> of the keys — <code>list(d)</code> — or build a new dict.',
      hi: 'आप उसी dict पर loop चलाते हुए उसमें keys जोड़/हटा रहे हैं। <code>list(d)</code> (keys की copy) पर loop करें, या नया dict बनाएं।',
      causes: ['<code>del d[k]</code> inside <code>for k in d:</code>', 'Adding new keys inside the loop'],
      bad: R`
stock = {"pen": 0, "book": 4, "lamp": 0}
for item in stock:
    if stock[item] == 0:
        del stock[item]`, fix: R`
stock = {"pen": 0, "book": 4, "lamp": 0}
stock = {item: n for item, n in stock.items() if n > 0}   # build a new dict
print(stock)`, lesson: 'dicts' },
    { id: 'str-index', re: /^TypeError: string indices must be integers/, e: '🔡', title: "TypeError: string indices must be integers, not 'str'",
      means: 'You used <code>["name"]</code> on a <b>string</b>, not on a dict. Often: looping over a dict gives its <b>keys</b> (strings), or JSON data has a different shape than you think.',
      hi: 'आपने string पर <code>["name"]</code> लगाया, dict पर नहीं। Dict पर loop keys (strings) देता है — values के लिए <code>.values()</code> या <code>.items()</code> लें।',
      causes: ['<code>for user in data:</code> where data is a dict — <code>user</code> is a key', 'JSON that is a dict of lists, not a list of dicts'],
      bad: R`
users = {"u1": {"name": "Asha"}, "u2": {"name": "Ravi"}}
for user in users:
    print(user["name"])`, fix: R`
users = {"u1": {"name": "Asha"}, "u2": {"name": "Ravi"}}
for user_id, user in users.items():
    print(user_id, user["name"])`, lesson: 'dicts' },
    { id: 'list-index', re: /^TypeError: list indices must be integers or slices, not (\w+)/, e: '🔢', title: 'TypeError: list indices must be integers or slices, not str',
      means: 'A list position must be a <b>whole number</b>. You used a string (or a float) — maybe you thought the data was a dict, or the position came from <code>input()</code>.',
      hi: 'List की position पूरा number होनी चाहिए। आपने string दी — शायद data को dict समझा, या position <code>input()</code> से आई (<code>int()</code> करें)।',
      causes: ['Treating a list of dicts like one dict: <code>rows["name"]</code>', 'A position from input() or a file: <code>items["2"]</code>', 'A float position: <code>items[len(items) / 2]</code> — use <code>//</code>'],
      bad: R`
rows = [{"name": "Asha"}, {"name": "Ravi"}]
print(rows["name"])`, fix: R`
rows = [{"name": "Asha"}, {"name": "Ravi"}]
print(rows[0]["name"])
print([r["name"] for r in rows])`, lesson: 'lists' },
    { id: 'str-assign', re: /^TypeError: '(str|tuple)' object does not support item assignment/, e: '🔒', title: "TypeError: 'str' object does not support item assignment",
      means: 'Strings (and tuples) <b>cannot be changed</b> after they are made. Build a <b>new</b> string instead — with <code>.replace()</code>, slicing or an f-string.',
      hi: 'String और tuple बनने के बाद बदले नहीं जा सकते। नई string बनाएं — <code>.replace()</code>, slicing या f-string से।',
      causes: ['<code>name[0] = "A"</code>', 'Changing an item of a tuple — use a list if it must change'],
      bad: R`
code = "inv-001"
code[0] = "I"`, fix: R`
code = "inv-001"
code = "I" + code[1:]          # a new string
print(code, code.upper())`, lesson: 'strings' },
    { id: 'no-len', re: /^TypeError: object of type '(\w+)' has no len\(\)/, e: '📐', title: "TypeError: object of type 'int' has no len()",
      means: '<code>len()</code> counts items in a str, list, dict… A number has no items. To count <b>digits</b>, turn it into text first.',
      hi: '<code>len()</code> str, list, dict के items गिनता है — number के नहीं। अंक गिनने हों तो पहले <code>str()</code> करें।',
      causes: ['<code>len(12345)</code> to count digits — use <code>len(str(12345))</code>', '<code>len(None)</code> — a function forgot to return'],
      bad: R`
phone = 501234567
print(len(phone))`, fix: R`
phone = 501234567
print(len(str(phone)))`, lesson: 'types' },
    { id: 'takes-args', re: /^TypeError: (\S+)\(\) takes (\d+) positional arguments? but (\d+) (was|were) given/, e: '🙋', title: 'TypeError: Dog.speak() takes 0 positional arguments but 1 was given',
      means: 'A function got <b>more values</b> than it accepts. In a class this almost always means you <b>forgot <code>self</code></b>: Python passes the object itself as the first argument.',
      hi: 'Function को जितनी values चाहिए उससे ज़्यादा मिलीं। Class में लगभग हमेशा <code>self</code> भूल गए — Python object खुद पहले argument के रूप में देता है।',
      causes: ['A method without <code>self</code>: <code>def speak():</code>', 'Calling a function with one argument too many'],
      bad: R`
class Dog:
    def speak():
        return "Woof"

print(Dog().speak())`, fix: R`
class Dog:
    def speak(self):
        return "Woof"

print(Dog().speak())`, lesson: 'classes' },
    { id: 'remove-missing', re: /^ValueError: list\.remove\(x\): x not in list/, e: '🗑️', title: 'ValueError: list.remove(x): x not in list',
      means: '<code>.remove()</code> could not find the item. Check with <code>in</code> first — and remember it is case-sensitive.',
      hi: '<code>.remove()</code> को item नहीं मिला। पहले <code>in</code> से जाँचें — और capital/small letters का फ़र्क याद रखें।',
      causes: ['The item is not there (or was already removed)', 'Different capitals or extra spaces: <code>"Pen"</code> vs <code>"pen "</code>'],
      bad: R`
cart = ["pen", "book"]
cart.remove("lamp")`, fix: R`
cart = ["pen", "book"]
if "lamp" in cart:
    cart.remove("lamp")
print(cart)`, lesson: 'lists' },
    { id: 'stop', re: /^(StopIteration|RuntimeError: (generator|coroutine) raised StopIteration)/, e: '🛑', title: 'StopIteration',
      means: '<code>next()</code> was called on an iterator or generator that has <b>no items left</b>. Give <code>next()</code> a default, or loop with <code>for</code> (it stops by itself).',
      hi: 'Iterator/generator में items खत्म हो गए और फिर भी <code>next()</code> बुलाया। <code>next(it, default)</code> लें, या <code>for</code> loop — वह खुद रुक जाता है।',
      causes: ['<code>next(...)</code> on an empty or used-up generator', 'Looking for the first match with <code>next(x for x in items if …)</code> when nothing matches', 'Inside a generator (and in this browser) it shows as <code>RuntimeError: generator raised StopIteration</code> — same cause'],
      bad: R`
names = ["Asha", "Ravi"]
first_z = next(n for n in names if n.startswith("Z"))`, fix: R`
names = ["Asha", "Ravi"]
first_z = next((n for n in names if n.startswith("Z")), None)
print(first_z)`, lesson: 'generators' },
    { id: 'missing-arg', re: /^TypeError: (\S+)\(\) missing (\d+) required positional argument/, e: '🧷', title: "TypeError: add() missing 1 required positional argument: 'b'",
      means: 'You called a function with <b>fewer values</b> than it needs. Give all of them, or give the parameter a default in the <code>def</code>.',
      hi: 'Function को जितनी values चाहिए, उससे कम दी गईं। सब values दें, या <code>def</code> में default value रखें।',
      causes: ['Forgot one argument in the call', 'A method called on the class instead of an object: <code>Dog.speak()</code>', 'Forgot <code>self</code> in a method definition (then the count is off by one)'],
      bad: R`
def add(a, b):
    return a + b

print(add(2))`, fix: R`
def add(a, b=0):
    return a + b

print(add(2), add(2, 3))`, lesson: 'arguments' },
    { id: 'not-iterable', re: /^TypeError: '(\w+)' object is not iterable/, e: '🔁', title: "TypeError: 'int' object is not iterable",
      means: '<code>for</code> needs something with items (a list, a str, a range). A plain number has no items — use <code>range(n)</code>.',
      hi: '<code>for</code> को items वाली चीज़ चाहिए (list, str, range)। अकेले number में items नहीं होते — <code>range(n)</code> लें।',
      causes: ['<code>for i in 5:</code> instead of <code>for i in range(5):</code>', '<code>for i in len(items):</code> — use <code>range(len(items))</code> or just <code>for item in items:</code>'],
      bad: R`
for i in 3:
    print(i)`, fix: R`
for i in range(3):
    print(i)`, lesson: 'loops' },
    { id: 'not-callable', re: /^TypeError: '(\w+)' object is not callable/, e: '📵', title: "TypeError: 'list' object is not callable",
      means: 'You put <code>()</code> after something that is not a function. Often you <b>reused a built-in name</b> like <code>list</code>, <code>str</code>, <code>sum</code> or <code>max</code> as a variable.',
      hi: 'आपने ऐसी चीज़ के बाद <code>()</code> लगाया जो function नहीं है। अक्सर <code>list</code>, <code>str</code>, <code>sum</code> जैसे built-in नाम को variable बना दिया।',
      causes: ['<code>list = [1, 2]</code> and later <code>list("abc")</code>', '<code>items(0)</code> instead of <code>items[0]</code>', 'A property used like a method: <code>obj.total()</code> vs <code>obj.total</code>'],
      bad: R`
list = ["a", "b"]
letters = list("xyz")`, fix: R`
names = ["a", "b"]         # do not name variables list, str, sum, max ...
letters = list("xyz")
print(names, letters)`, lesson: 'scope' },
    { id: 'compare', re: /^TypeError: '(<|>|<=|>=)' not supported between instances of '(\w+)' and '(\w+)'/, e: '⚖️', title: "TypeError: '<' not supported between instances of 'str' and 'int'",
      means: 'Python cannot say whether text is bigger than a number. This often happens in <code>sorted()</code> or <code>max()</code> when some values are numbers and some are <b>text</b>.',
      hi: 'Python नहीं बता सकता कि text बड़ा है या number। <code>sorted()</code>/<code>max()</code> में कुछ values text हैं — पहले सबको <code>int()</code> करें।',
      causes: ['Numbers read from a file are text, others are ints', '<code>None</code> in a list you sort'],
      bad: R`
scores = [30, "100", 75]
print(max(scores))`, fix: R`
scores = [30, "100", 75]
print(max(int(s) for s in scores))`, lesson: 'types' },
    { id: 'unpack', re: /^ValueError: (too many values to unpack|not enough values to unpack)/, e: '📦', title: 'ValueError: too many values to unpack (expected 2)',
      means: 'The number of names on the left does not match the number of items on the right in <code>a, b = …</code>.',
      hi: '<code>a, b = …</code> में बाईं ओर के नाम और दाईं ओर के items की गिनती अलग है।',
      causes: ['<code>.split(",")</code> gave more parts than you expected', 'Looping over a dict with <code>for k, v in d:</code> — use <code>d.items()</code>'],
      bad: R`
name, city = "Asha,Dubai,UAE".split(",")`, fix: R`
name, city, country = "Asha,Dubai,UAE".split(",")
name, *rest = "Asha,Dubai,UAE".split(",")      # or keep the rest in a list
print(name, city, rest)`, lesson: 'tuples' },
    { id: 'zero', re: /^ZeroDivisionError: (.+)/, e: '0️⃣', title: 'ZeroDivisionError: division by zero',
      means: 'You divided by 0. Check first — for example, an average of an <b>empty</b> list.',
      hi: 'आपने 0 से भाग दिया। पहले जाँचें — जैसे खाली list का average।',
      causes: ['<code>sum(x) / len(x)</code> with an empty list', 'A count or total that can be 0'],
      bad: R`
scores = []
print(sum(scores) / len(scores))`, fix: R`
scores = []
average = sum(scores) / len(scores) if scores else 0
print(average)`, lesson: 'numbers' },
    { id: 'unbound', re: /^UnboundLocalError: (.+)/, e: '🧱', title: "UnboundLocalError: cannot access local variable 'count'",
      means: 'Inside a function you <b>change</b> a variable from outside (<code>count += 1</code>). Assigning makes it local, so Python looks for a local value that does not exist yet. Pass it in and return it instead.',
      hi: 'Function के अंदर बाहर के variable को बदल रहे हैं (<code>count += 1</code>)। Value parameter से दें और <code>return</code> से वापस लें।',
      causes: ['<code>count += 1</code> inside a function on a global <code>count</code>'],
      bad: R`
count = 0

def add_one():
    count += 1

add_one()`, fix: R`
count = 0

def add_one(n):
    return n + 1

count = add_one(count)
print(count)`, lesson: 'scope' },
    { id: 'module', re: /^ModuleNotFoundError: No module named '([\w.]+)'/, e: '📦', title: "ModuleNotFoundError: No module named 'requests'",
      means: 'Python cannot find the module. Either the name has a <b>typo</b>, or the package is <b>not installed</b> in the Python you are running — often a different venv.',
      hi: 'Module नहीं मिला — नाम में गलती है, या package इस Python/venv में install नहीं है। <code>python -m pip install …</code> उसी venv में चलाएं।',
      causes: ['A typo in the import', 'Package not installed: <code>python -m pip install requests</code>', 'Installed in another venv — activate the right one', 'Import name differs from the pip name (<code>pip install python-dotenv</code>, <code>import dotenv</code>)'],
      bad: R`
import mathh`, fix: R`
import math
print(math.sqrt(16))`, lesson: 'venv' },
    { id: 'file', re: /^FileNotFoundError: \[Errno \d+\] No such file or directory: (.+)/, e: '📁', title: "FileNotFoundError: [Errno 2] No such file or directory: 'sales.csv'",
      means: 'The file is not where Python looks. A relative name like <code>sales.csv</code> is looked up in the folder you <b>ran the script from</b>, not the folder of the script.',
      hi: 'File वहाँ नहीं है जहाँ Python ढूँढ रहा है। <code>sales.csv</code> जैसा नाम उस folder में ढूँढा जाता है जहाँ से script चलाई — script वाले folder में नहीं।',
      causes: ['Running the script from another folder', 'A typo or a hidden extension (<code>sales.csv.txt</code>)', 'Build paths next to the script: <code>Path(__file__).parent / "sales.csv"</code>'],
      bad: R`
with open("sales_2031.csv") as f:
    print(f.read())`, fix: R`
from pathlib import Path

path = Path("sales_2031.csv")
if path.exists():
    print(path.read_text())
else:
    print(f"{path} not found in {Path.cwd()}")`, lesson: 'files' },
    { id: 'json', re: /JSONDecodeError: (.+)/, e: '🧾', title: 'JSONDecodeError: Expecting property name enclosed in double quotes',
      means: 'The text is not valid JSON. JSON needs <b>double quotes</b>, no trailing commas, and <code>true/false/null</code> (not Python’s True/False/None). An empty response gives “Expecting value”.',
      hi: 'Text सही JSON नहीं है। JSON में double quotes ज़रूरी हैं, आखिरी comma नहीं, और <code>true/false/null</code>। खाली text पर “Expecting value” आता है।',
      causes: ["Single quotes: <code>{'a': 1}</code>", 'A comma after the last item', 'The server sent HTML or an empty body, not JSON'],
      bad: R`
import json
data = json.loads("{'name': 'Asha'}")`, fix: R`
import json
data = json.loads('{"name": "Asha"}')
print(data["name"])`, lesson: 'files' },
    { id: 'unhashable', re: /^TypeError: (cannot use '\w+' as a (set element|dict key) \(unhashable type: '\w+'\)|unhashable type: '(\w+)')/, e: '🔐', title: "TypeError: unhashable type: 'list'",
      means: 'Dict keys and set items must be <b>unchangeable</b> (str, int, tuple). A list can change, so it cannot be a key — use a <b>tuple</b>.',
      hi: 'Dict की key और set के items बदल न सकने वाले होने चाहिए (str, int, tuple)। List की जगह tuple लें।',
      causes: ['A list as a dict key', 'A set of lists'],
      bad: R`
visits = {["Dubai", "2026"]: 3}`, fix: R`
visits = {("Dubai", "2026"): 3}
print(visits[("Dubai", "2026")])`, lesson: 'sets' },
    { id: 'recursion', re: /^RecursionError: maximum recursion depth exceeded/, e: '🌀', title: 'RecursionError: maximum recursion depth exceeded',
      means: 'A function calls itself again and again and <b>never stops</b>. Every recursive function needs a <b>base case</b> that returns without calling itself.',
      hi: 'Function खुद को बार-बार बुला रहा है और कभी रुकता नहीं। हर recursive function में रुकने वाला base case चाहिए।',
      causes: ['No base case, or it is never reached', 'A property or <code>__getattr__</code> that calls itself by accident'],
      bad: R`
def countdown(n):
    print(n)
    countdown(n - 1)

countdown(3)`, fix: R`
def countdown(n):
    if n == 0:             # base case: stop here
        return
    print(n)
    countdown(n - 1)

countdown(3)`, lesson: 'functions' },
  ];

  // 🐞 Spot the bug: the right error + 3 others. Errors that look alike are never offered together,
  // so there is always exactly one clearly right answer.
  const LOOKALIKE = [['colon', 'syntax', 'indent'], ['attr', 'none-attr'], ['none-sub', 'not-iterable'], ['concat', 'operand'], ['str-index', 'list-index', 'key'], ['missing-arg', 'takes-args'], ['str-assign', 'not-callable']];
  SD.pyBugQuestion = (x, rnd = Math.random) => {
    const near = new Set(LOOKALIKE.filter((g) => g.includes(x.id)).flat());
    const others = SD.pyErrors.filter((y) => y.id !== x.id && !near.has(y.id));
    const pick = [];
    while (pick.length < 3) { const y = others[Math.floor(rnd() * others.length)]; if (!pick.includes(y) && !pick.some((p) => LOOKALIKE.some((g) => g.includes(p.id) && g.includes(y.id)))) pick.push(y); }
    const opts = [x, ...pick];
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    return { opts, a: opts.indexOf(x) };
  };

  // the error line of a traceback: the last line that looks like "SomeError: message"
  SD.pyErrLine = (out) => {
    const lines = String(out || '').split('\n').map((l) => l.trim()).filter(Boolean);
    for (let i = lines.length - 1; i >= 0; i--) if (/^[A-Za-z_][\w.]*(Error|Exception|Exit|Interrupt|Iteration)\b/.test(lines[i])) return lines[i];
    return '';
  };
  SD.pyErrMatch = (out) => { const line = SD.pyErrLine(out); return line ? SD.pyErrors.find((x) => x.re.test(line)) || null : null; };

  // the small box under a ▶ Run result
  SD.pyErrHelp = (out) => {
    const x = SD.pyErrMatch(out);
    if (!x) return null;
    const L = SD.pyById()[x.lesson];
    return h('div', { class: 'py-errhelp' },
      h('div', null, h('b', null, `🩺 ${x.e} What this error means: `), h('span', { html: x.means })),
      h('div', { class: 'py-rem-hi', html: '🇮🇳 ' + x.hi }),
      h('div', { class: 'small' }, h('a', { href: '#/errors/' + x.id }, 'Example and fix →'), L ? h('span', { class: 'muted' }, ' · lesson: ', h('a', { href: '#/learn/' + L.id }, L.e + ' ' + L.title)) : null));
  };

  const card = (x, open) => {
    const L = SD.pyById()[x.lesson];
    return h('details', { class: 'card py-errcard', id: 'err-' + x.id, open: open || null },
      h('summary', null, h('span', null, x.e + ' '), h('code', null, x.title)),
      h('p', { html: x.means }, ' ', SD.pySayBtn && SD.pySayBtn(() => x.means)),
      h('p', { class: 'py-rem-hi', html: '🇮🇳 ' + x.hi }),
      h('div', { class: 'mini-title' }, 'Common causes'),
      h('ul', null, x.causes.map((c) => h('li', { html: c }))),
      h('div', { class: 'py-errpair' },
        h('div', null, h('div', { class: 'mini-title' }, '❌ Broken — press ▶ Run to see the error'), SD.pyCode(x.bad, 'py')),
        h('div', null, h('div', { class: 'mini-title' }, '✅ Fixed'), SD.pyCode(x.fix, 'py'))),
      L ? h('p', { class: 'small' }, 'Learn more: ', h('a', { href: '#/learn/' + L.id }, L.e + ' ' + L.title)) : null);
  };

  SD.pages.errors = (app, id) => {
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🩺 Error helper'),
      h('p', { class: 'lead' }, 'Errors are normal — every programmer sees them all day. Read the ', h('b', null, 'last line'), ' first: it says the error type and the reason. Paste an error below, or open one of the most common ones.')));
    const ta = h('textarea', { class: 'py-edit', rows: 4, spellcheck: 'false', placeholder: 'Paste the error message here, e.g.\nTypeError: can only concatenate str (not "int") to str' });
    const found = h('div');
    const look = () => {
      found.innerHTML = '';
      if (!ta.value.trim()) return;
      const x = SD.pyErrMatch(ta.value);
      found.append(x ? card(x, true) : h('p', { class: 'muted' }, SD.pyErrLine(ta.value) ? 'Not in this list yet. Tip: search the last line (without your file names) in the Python docs or ask a colleague — and look at the line number in the traceback.' : 'No error line found. Copy the whole message, including the last line like “TypeError: …”.'));
    };
    ta.addEventListener('input', look);
    app.append(h('div', { class: 'card' }, h('div', { class: 'mini-title' }, '🔎 What does my error mean?'), ta, found));
    app.append(h('div', { class: 'card py-errread' }, h('div', { class: 'mini-title' }, '📖 How to read a traceback'),
      SD.pyCode(R`
Traceback (most recent call last):
  File "report.py", line 7, in <module>       ← where it started
    total = add_tax(price)
  File "report.py", line 3, in add_tax        ← where it broke: read this line
    return price * 1.05
TypeError: can't multiply sequence by non-int of type 'float'   ← START HERE`, 'text'),
      h('p', { class: 'small', html: '1) Read the <b>last line</b>: type + reason. 2) Find the <b>last “File … line N”</b> that is your file — that is the line that broke. 3) Print the values on that line (<code>print(repr(price), type(price))</code>) — here <code>price</code> is the text <code>"20"</code>, not a number.' })));
    app.append(h('div', { class: 'section' }, h('div', { class: 'section-title' }, `The ${SD.pyErrors.length} most common errors`),
      ...SD.pyErrors.map((x) => card(x, x.id === id))));
    if (id) setTimeout(() => { const el = document.getElementById('err-' + id); if (el) el.scrollIntoView({ block: 'start' }); }, 50);
  };
})(window.SD);
