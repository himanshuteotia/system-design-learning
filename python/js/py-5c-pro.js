// Stage 5 (continued) — share your code: project layout, pyproject.toml, editable installs, versions.
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'packaging', stage: 'pro', e: '📦', level: 3,
      title: 'Package your project: pyproject.toml and versions',
      one: 'When a script grows into a tool other people use, turn it into a <b>package</b>: a folder with a <code>pyproject.toml</code> that says its name, version, dependencies and commands. Then anyone can install it with one <code>pip install</code>.',
      why: '“Copy these 4 files, install requests, then run python3 main.py from that folder” breaks on every colleague’s laptop. A package installs the same way everywhere, brings its dependencies with it, adds a real command (<code>invoice-bot --help</code>), and has a version number so people know what they are running.',
      remember: 'Use the <b>src layout</b> and one <code>pyproject.toml</code>. Develop with <code>pip install -e .</code> (editable: your changes work at once). Libraries give dependency <b>ranges</b> (<code>requests&gt;=2.31,&lt;3</code>); apps <b>pin</b> exact versions. Version numbers are MAJOR.MINOR.PATCH.',
      analogy: { e: '📦', t: 'A script is a loose recipe on a sticky note. A package is the same recipe in a labelled box: the label (<code>pyproject.toml</code>) lists the name, the version, the ingredients to buy first, and the button to press. Anyone can pick up the box and use it.' },
      sections: [
        { h: 'From a script to a project folder', p: 'This is the common layout. Your code lives in <code>src/&lt;name&gt;/</code>, tests next to it in <code>tests/</code>. <code>__init__.py</code> makes the folder a package; <code>__main__.py</code> lets people run <code>python -m invoice_bot</code>. The <code>src/</code> folder makes sure tests use the <b>installed</b> package, not a random file that happens to be in the current folder.',
          code: R`
invoice-bot/
├── pyproject.toml          ← the label on the box
├── README.md
├── src/
│   └── invoice_bot/        ← import name: underscores, no dashes
│       ├── __init__.py     ← makes it a package (can be empty)
│       ├── __main__.py     ← runs on: python -m invoice_bot
│       ├── cli.py          ← main(): argparse, exit codes
│       └── core.py         ← the real work, easy to test
└── tests/
    └── test_core.py`, lang: 'text',
          tip: 'The project name may have dashes (<code>invoice-bot</code>); the import name may not (<code>import invoice_bot</code>).' },
        { h: 'pyproject.toml: the one file that describes it', p: 'It is TOML (see the settings lesson), so Python can read it like any config file. <code>[build-system]</code> says which tool builds the package; <code>[project]</code> holds the facts; <code>[project.scripts]</code> creates terminal commands.',
          code: R`
import tomllib

PYPROJECT = """
[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[project]
name = "invoice-bot"
version = "1.4.2"
description = "Send polite reminders for late invoices"
requires-python = ">=3.11"
dependencies = [
    "requests>=2.31,<3",
    "python-dateutil~=2.9",
]

[project.optional-dependencies]
dev = ["pytest>=8", "ruff"]

[project.scripts]
invoice-bot = "invoice_bot.cli:main"
"""

project = tomllib.loads(PYPROJECT)["project"]
print(project["name"], project["version"], "| needs Python", project["requires-python"])
for dep in project["dependencies"]:
    print("  depends on:", dep)
print("dev tools:", ", ".join(project["optional-dependencies"]["dev"]))
print("command:", "invoice-bot ->", project["scripts"]["invoice-bot"])`,
          out: 'invoice-bot 1.4.2 | needs Python >=3.11\n  depends on: requests>=2.31,<3\n  depends on: python-dateutil~=2.9\ndev tools: pytest>=8, ruff\ncommand: invoice-bot -> invoice_bot.cli:main',
          tip: '<code>"invoice_bot.cli:main"</code> means: import <code>invoice_bot.cli</code>, call <code>main()</code>. After installing, typing <code>invoice-bot</code> in any terminal runs it.' },
        { h: 'Install it while you work on it: pip install -e .', p: 'An <b>editable</b> install (<code>-e</code>) links the package to your folder instead of copying it, so every change you save is used at once — no reinstall. <code>.[dev]</code> also installs the optional <code>dev</code> tools.',
          code: R`
$ python3 -m venv .venv && source .venv/bin/activate
$ pip install -e ".[dev]"          # your package + pytest + ruff
$ invoice-bot --help                # the command from [project.scripts]
$ python -m invoice_bot --help      # the same, through __main__.py
$ pytest                            # tests import invoice_bot like users do

# when you want to share it:
$ pip install build
$ python -m build                   # makes dist/invoice_bot-1.4.2-py3-none-any.whl
$ pip install dist/invoice_bot-1.4.2-py3-none-any.whl   # on another machine`, lang: 'sh', norun: true,
          tip: 'A colleague can also install straight from git: <code>pip install git+https://github.com/your-team/invoice-bot</code>. Publishing to PyPI (<code>twine upload dist/*</code>) is only for code you want the whole world to use — try TestPyPI first.' },
        { h: 'Version ranges: what may pip install?', p: 'Each dependency has a <b>specifier</b>: the versions you accept. Too strict and it clashes with other packages; too loose and a new major version breaks you. Pick one and see which releases pip may install.',
          widget: { id: 'specplay', title: 'Version specifier lab', try: 'compare <code>~=2.1</code> with <code>~=2.1.3</code>. Then pick <code>&gt;=2.1</code>: which version would pip pick, and why is that risky?' } },
        { h: 'Version numbers: MAJOR.MINOR.PATCH', p: 'Most packages use <b>semantic versioning</b>. The number tells users how careful they must be when they upgrade — and it is why <code>&lt;3</code> and <code>~=</code> in the lab are safe.',
          code: R`
def bump(version, part):
    major, minor, patch = map(int, version.split("."))
    if part == "major":
        return f"{major + 1}.0.0"
    if part == "minor":
        return f"{major}.{minor + 1}.0"
    return f"{major}.{minor}.{patch + 1}"

for part, why in [("patch", "fixed a bug, nothing else changed"),
                  ("minor", "added a feature, old code still works"),
                  ("major", "changed or removed something: users must update code")]:
    print(f"1.4.2 -> {bump('1.4.2', part):6} {why}")`,
          out: '1.4.2 -> 1.4.3  fixed a bug, nothing else changed\n1.4.2 -> 1.5.0  added a feature, old code still works\n1.4.2 -> 2.0.0  changed or removed something: users must update code',
          tip: 'Versions starting with <code>0.</code> (like 0.3.1) mean “not stable yet”: any release may break things.' },
        { h: 'Apps pin, libraries use ranges', p: '<b>A library</b> (used by other code) gives <b>ranges</b> in <code>dependencies</code>, so it fits into many projects. <b>An application</b> you deploy (a web service, a scheduled job) should install <b>exactly</b> the versions you tested: keep a lock file — <code>pip freeze &gt; requirements.txt</code>, or <code>uv lock</code> / <code>pip-compile</code> — and install from it in production.',
          code: R`
# requirements.txt from pip freeze: exact versions, the whole tree
certifi==2024.8.30
charset-normalizer==3.4.0
idna==3.10
python-dateutil==2.9.0.post0
requests==2.32.3
six==1.16.0
urllib3==2.2.3`, lang: 'text' },
      ],
      gotchas: [
        'No <code>__init__.py</code>, or a dash in the folder name (<code>invoice-bot/</code>), and <code>import</code> cannot find your package. The import name uses underscores.',
        'Running tests from the project folder without installing: they may import your local files and pass, while the installed package is broken. The src layout + <code>pip install -e .</code> prevents this.',
        '<code>dependencies = ["requests"]</code> with no range accepts any future major version. Give at least <code>&lt;next major</code> for libraries.',
        'Pinning <b>exact</b> versions (<code>==</code>) inside a library’s <code>dependencies</code>: two libraries that pin different versions cannot be installed together.',
        'Forgetting to bump <code>version</code> before building: PyPI refuses to upload the same version twice.',
        'Putting secrets or big data files in the package folder: everything inside <code>src/&lt;name&gt;/</code> can end up in the wheel.',
      ],
      tryit: [
        { task: 'Write a minimal <code>pyproject.toml</code> as a string for a project <code>tidy-files</code>, version <code>0.1.0</code>, depending on <code>rich&gt;=13,&lt;14</code>, with a command <code>tidy</code> that runs <code>tidy_files.cli:main</code>. Check it with <code>tomllib.loads</code> and print the command.', hint: 'Sections <code>[project]</code> and <code>[project.scripts]</code>. Lists use <code>[ ]</code>, strings use double quotes.', sol: 'import tomllib\n\ntext = """\n[project]\nname = "tidy-files"\nversion = "0.1.0"\ndependencies = ["rich>=13,<14"]\n\n[project.scripts]\ntidy = "tidy_files.cli:main"\n"""\nproject = tomllib.loads(text)["project"]\nprint(project["scripts"]["tidy"])' },
        { task: 'Extend <code>bump()</code> so that bumping <code>"minor"</code> on <code>"0.9.7"</code> gives <code>"0.10.0"</code> (not 0.9.8 or 1.0.0). Does your version already do this? Test it.', hint: 'Numbers are compared as <b>ints</b>, not text: 9 + 1 = 10.', sol: 'def bump(version, part):\n    major, minor, patch = map(int, version.split("."))\n    if part == "major":\n        return f"{major + 1}.0.0"\n    if part == "minor":\n        return f"{major}.{minor + 1}.0"\n    return f"{major}.{minor}.{patch + 1}"\n\nprint(bump("0.9.7", "minor"))   # 0.10.0 — ints, so 9 + 1 = 10' },
        { task: 'Turn one of your own scripts into a package: make the src layout, add <code>pyproject.toml</code>, run <code>pip install -e .</code> in a venv, and call your command from a different folder.', hint: 'If the command is not found, check that the venv is active and that <code>[project.scripts]</code> points to a function that exists.', sol: '# In your terminal (not in the browser):\n# mkdir -p mytool/src/mytool && cd mytool\n# touch src/mytool/__init__.py\n# write src/mytool/cli.py with def main(): print("hello")\n# write pyproject.toml with [project.scripts] mytool = "mytool.cli:main"\n# python3 -m venv .venv && source .venv/bin/activate\n# pip install -e .\n# cd /tmp && mytool', lang: 'sh' },
      ],
      quiz: [
        { q: 'What does <code>pip install -e .</code> do?', opts: ['Installs your project as a link, so code changes work without reinstalling', 'Installs only the dependencies', 'Builds a wheel file in dist/', 'Installs the newest version from PyPI'], a: 0, why: '<code>-e</code> = editable. Perfect while you develop.' },
        { q: 'Which versions does <code>~=2.1</code> allow?', opts: ['2.1 and newer 2.x, but not 3.0', 'Only 2.1.x', 'Exactly 2.1', '2.1 and anything newer, including 3.0'], a: 0, why: '<code>~=2.1</code> means <code>&gt;=2.1, ==2.*</code>. With three parts, <code>~=2.1.3</code> would mean only 2.1.x.' },
        { q: 'You removed a function that users call. The current version is 1.4.2. The next one is…', opts: ['2.0.0', '1.5.0', '1.4.3', '1.4.2-new'], a: 0, why: 'A breaking change bumps MAJOR. Users with <code>&lt;2</code> stay safe on 1.x.' },
        { q: 'In <code>[project.scripts]</code>, <code>report = "sales.cli:main"</code> means…', opts: ['The command <code>report</code> calls <code>main()</code> in <code>sales/cli.py</code>', 'Run the file report.py', 'Import report from sales', 'Install a package called report'], a: 0, why: 'Format: <code>command = "module.path:function"</code>.' },
      ],
      keywords: ['package', 'src layout', '__init__.py', '__main__.py', 'pyproject.toml', 'build backend', 'dependencies', 'optional dependencies', 'entry point / [project.scripts]', 'editable install', 'wheel', 'version specifier', '~=', 'semantic versioning', 'lock file'],
      docs: [['Packaging Python Projects (official tutorial)', 'https://packaging.python.org/en/latest/tutorials/packaging-projects/'], ['Writing your pyproject.toml', 'https://packaging.python.org/en/latest/guides/writing-pyproject-toml/'], ['Version specifiers', 'https://packaging.python.org/en/latest/specifications/version-specifiers/'], ['Semantic Versioning', 'https://semver.org/']],
      related: ['venv', 'modules', 'cli', 'config'],
    },
  ]);
})(window.SD);
