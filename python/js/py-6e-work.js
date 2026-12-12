// Stage 6 (continued) — Python at work: settings and secrets (os.environ, .env files, tomllib).
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'config', stage: 'work', e: '🔐', level: 2,
      title: 'Settings and secrets: environment variables, .env and TOML',
      one: 'Keep things that change between places — passwords, API tokens, server names, “debug on/off” — <b>out of your code</b>. Read them from <b>environment variables</b>, a <b>.env</b> file on your laptop, or a <b>config.toml</b> file.',
      why: 'A token written in code ends up in git, in screenshots and in chat messages — and it is very hard to take back. Also, the same script must run on your laptop, on a test server and in production with different settings. With settings outside the code, you change the place, not the code.',
      remember: 'Secrets go in environment variables, never in code or git. Read them with <code>os.environ.get("NAME", default)</code>. Every env value is a <b>string</b>: convert with <code>int()</code>, and never use <code>bool("false")</code> (it is True). Open TOML files in <b>binary</b> mode for <code>tomllib.load</code>.',
      analogy: { e: '🎛️', t: 'Your code is a coffee machine. The settings are the knobs on the front: cup size, strength. You do not open the machine and rewire it for a stronger coffee — you turn a knob. Environment variables and config files are the knobs; the code stays closed.' },
      sections: [
        { h: 'Read environment variables with os.environ', p: 'An <b>environment variable</b> is a name = text pair that the shell (or the server, or Docker) gives to your program when it starts. In Python they are in <code>os.environ</code>, which works like a dict. Use <code>.get()</code> with a default for optional settings; use <code>[...]</code> for settings that <b>must</b> be there, so a missing one fails loudly.',
          code: R`
import os

os.environ["APP_ENV"] = "staging"      # normally the shell sets this, not the code
for name in ("LOG_LEVEL", "API_TOKEN"):
    os.environ.pop(name, None)         # make sure they are NOT set for this demo

print(os.environ["APP_ENV"])
print(os.environ.get("LOG_LEVEL", "INFO"))   # a default when it is missing
print(os.getenv("API_TOKEN"))                # same as .get(): None when missing
try:
    os.environ["API_TOKEN"]
except KeyError as e:
    print("KeyError:", e)`, out: "staging\nINFO\nNone\nKeyError: 'API_TOKEN'",
          tip: 'Set one in the terminal before running: macOS/Linux <code>export API_TOKEN=abc123</code>, Windows PowerShell <code>$env:API_TOKEN="abc123"</code>. Or just for one run: <code>API_TOKEN=abc123 python3 app.py</code>.' },
        { h: 'Every value is text', p: 'The environment only knows strings. <code>"4"</code> must become <code>int("4")</code>. And true/false needs care: <b>any non-empty string is truthy</b>, so <code>bool("false")</code> is <code>True</code>. Write a small helper once and use it everywhere.',
          code: R`
import os

os.environ["DEBUG"] = "false"
os.environ["WORKERS"] = "4"
os.environ.pop("MISSING", None)

print(bool(os.environ["DEBUG"]))          # surprise: a non-empty string is True

def env_bool(name, default=False):
    value = os.environ.get(name)
    if value is None:
        return default
    return value.strip().lower() in ("1", "true", "yes", "on")

print(env_bool("DEBUG"), env_bool("MISSING", True))
print(int(os.environ["WORKERS"]) * 2)`, out: 'True\nFalse True\n8' },
        { h: 'Config files with TOML (tomllib)', p: 'For settings that are not secret and have structure (sections, lists, numbers), use a <b>TOML</b> file. Since Python 3.11 the standard library can read it with <code>tomllib</code>. Values keep their types: <code>5432</code> is an int, <code>false</code> is a bool, <code>[...]</code> is a list. The same format is used by <code>pyproject.toml</code>.',
          code: R`
import tomllib
from pathlib import Path

Path("config.toml").write_text("""
[app]
name = "invoice-bot"
debug = false

[database]
host = "localhost"
port = 5432

[email]
recipients = ["finance@example.com", "boss@example.com"]
""", encoding="utf-8")

with open("config.toml", "rb") as f:      # tomllib needs BINARY mode: "rb"
    config = tomllib.load(f)

print(config["app"]["name"], config["app"]["debug"])
print(config["database"]["port"] + 1)    # already an int
print(config["email"]["recipients"][0])
print(type(config["database"]["port"]).__name__)`, out: 'invoice-bot False\n5433\nfinance@example.com\nint',
          tip: '<code>tomllib</code> can only <b>read</b>. To write TOML install <code>tomli-w</code>. To read TOML from a string use <code>tomllib.loads(text)</code> (with an s).' },
        { h: 'Which setting wins?', p: 'Real programs combine all of these: defaults in the code, a config file, environment variables, and a command-line flag. Each layer overrides the one before it — but only for the settings it actually contains.',
          widget: { id: 'cfglayers', title: 'Settings layers: defaults → file → env → flag', try: 'set <b>APP_DEBUG</b> to <code>"0"</code> while config.toml says <code>debug = true</code>: who wins? Then set <b>APP_PORT</b> to <code>"nine"</code>.' } },
        { h: '.env files: environment variables for your laptop', p: 'Typing <code>export ...</code> every morning is boring. A <b>.env</b> file holds <code>NAME=value</code> lines; your program loads them into <code>os.environ</code> at start. It is only for your machine: add <code>.env</code> to <code>.gitignore</code>, and commit a <code>.env.example</code> with the names but no real values. Here is a tiny loader, so you can see there is no magic:',
          code: R`
import os
from pathlib import Path

Path(".env").write_text("""# local secrets - never commit this file
API_TOKEN=abc123
DB_URL = postgresql://localhost/dev
EMPTY=
""", encoding="utf-8")

def load_env(path=".env"):
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip())   # a REAL env var wins

for name in ("API_TOKEN", "EMPTY"):
    os.environ.pop(name, None)
os.environ["DB_URL"] = "postgresql://prod-db/app"   # pretend the server already set this

load_env()
print(os.environ["API_TOKEN"])
print(os.environ["DB_URL"])          # not changed: the real variable wins over .env
print(repr(os.environ["EMPTY"]))`, out: "abc123\npostgresql://prod-db/app\n''",
          tip: 'In real projects use the <b>python-dotenv</b> package: <code>pip install python-dotenv</code>, then <code>from dotenv import load_dotenv</code> and <code>load_dotenv()</code> at the top of <code>main()</code>. It also handles quotes and comments at the end of a line.' },
        { h: 'All settings in one place, checked at start', p: 'Read every setting <b>once</b>, at start-up, into one object. Check that the required ones are there and fail with a clear message if not. Hide secrets when the object is printed or logged.',
          code: R`
import os
from dataclasses import dataclass

@dataclass(frozen=True)
class Settings:
    api_url: str
    api_token: str
    timeout: float = 5.0

    def __repr__(self):                     # never print a secret
        return f"Settings(api_url={self.api_url!r}, api_token='***', timeout={self.timeout})"

def load_settings():
    missing = [n for n in ("API_URL", "API_TOKEN") if not os.environ.get(n)]
    if missing:
        raise SystemExit(f"Missing settings: {', '.join(missing)}")
    timeout = float(os.environ.get("API_TIMEOUT", "5"))
    return Settings(os.environ["API_URL"], os.environ["API_TOKEN"], timeout)

os.environ.update({"API_URL": "https://api.example.com", "API_TOKEN": "s3cr3t"})
os.environ.pop("API_TIMEOUT", None)

settings = load_settings()
print(settings)
print(settings.timeout)`, out: "Settings(api_url='https://api.example.com', api_token='***', timeout=5.0)\n5.0",
          tip: 'Bigger projects use <b>pydantic-settings</b>: a class like this one that reads, converts and checks env variables for you. The idea is the same.' },
      ],
      gotchas: [
        'Committing a secret to git. Deleting it in the next commit is <b>not enough</b> — it is still in the history. Treat it as leaked: create a new token and revoke the old one.',
        '<code>bool(os.environ["DEBUG"])</code> is True for <code>"false"</code> and <code>"0"</code>. Compare the text instead.',
        '<code>tomllib.load(open("config.toml"))</code> fails: it needs binary mode, <code>open(..., "rb")</code>.',
        'Printing or logging the whole settings object or <code>os.environ</code> — secrets end up in log files. Hide them in <code>__repr__</code>.',
        'Reading <code>os.environ</code> deep inside many functions. Read settings once at start-up and pass them in: easier to test, and a missing setting fails at once, not at 3 a.m.',
        'Setting <code>os.environ[...]</code> in Python changes it only for <b>this</b> program and the programs it starts — never for your terminal.',
      ],
      tryit: [
        { task: 'Read <code>PORT</code> from the environment as an int, with <code>8000</code> as the default. Test it with and without the variable set.', hint: '<code>int(os.environ.get("PORT", "8000"))</code> — the default is text too, so <code>int()</code> works in both cases.', sol: 'import os\n\nos.environ.pop("PORT", None)\nprint(int(os.environ.get("PORT", "8000")))\n\nos.environ["PORT"] = "9090"\nprint(int(os.environ.get("PORT", "8000")))' },
        { task: 'Write <code>require(name)</code>: return the env variable, or stop with <code>SystemExit("Please set NAME")</code> when it is missing or empty.', hint: '<code>value = os.environ.get(name)</code>; <code>if not value: raise SystemExit(...)</code>.', sol: 'import os\n\ndef require(name):\n    value = os.environ.get(name)\n    if not value:\n        raise SystemExit(f"Please set {name}")\n    return value\n\nos.environ["API_URL"] = "https://api.example.com"\nprint(require("API_URL"))' },
        { task: 'Read this TOML text with <code>tomllib.loads</code> and print the total of the <code>limits</code> list: <pre>[backup]\nfolders = ["docs", "photos"]\nlimits = [100, 250]</pre>', hint: 'Use a triple-quoted string; the result is a dict: <code>data["backup"]["limits"]</code>.', sol: 'import tomllib\n\ntext = """\n[backup]\nfolders = ["docs", "photos"]\nlimits = [100, 250]\n"""\ndata = tomllib.loads(text)\nprint(sum(data["backup"]["limits"]))' },
      ],
      quiz: [
        { q: 'What is <code>bool("false")</code>?', opts: ['<code>True</code>', '<code>False</code>', 'an error', '<code>None</code>'], a: 0, why: 'Any non-empty string is truthy. Compare the text: <code>value.lower() in ("1", "true", "yes")</code>.' },
        { q: 'Where should an API token live?', opts: ['In an environment variable (or a secrets manager)', 'In a constant at the top of the script', 'In config.toml committed to git', 'In a comment, so you do not forget it'], a: 0, why: 'Secrets stay out of code and git. On your laptop a git-ignored .env file can set the variable.' },
        { q: 'Why does <code>tomllib.load(open("config.toml"))</code> fail?', opts: ['tomllib needs the file opened in binary mode: <code>"rb"</code>', 'TOML files must end in .ini', 'tomllib needs a package install', 'load() only reads JSON'], a: 0, why: 'tomllib reads bytes so it can decode UTF-8 itself. Use <code>open(path, "rb")</code>, or <code>tomllib.loads(text)</code> for a string.' },
        { q: 'Defaults say port 8000, config.toml says 8080, APP_PORT=9000, and you run with <code>--port 7000</code>. Usual result?', opts: ['7000', '9000', '8080', '8000'], a: 0, why: 'The usual order, weakest to strongest: code defaults → config file → environment → command-line flag.' },
      ],
      keywords: ['environment variable', 'os.environ', 'os.getenv', 'secret', '.env', 'python-dotenv', '.gitignore', 'TOML', 'tomllib', 'settings object', 'fail fast'],
      docs: [['os.environ', 'https://docs.python.org/3/library/os.html#os.environ'], ['tomllib — Parse TOML files', 'https://docs.python.org/3/library/tomllib.html'], ['The Twelve-Factor App: Config', 'https://12factor.net/config'], ['python-dotenv', 'https://pypi.org/project/python-dotenv/']],
      related: ['cli', 'apis', 'files', 'dataclasses'],
    },
  ]);
})(window.SD);
