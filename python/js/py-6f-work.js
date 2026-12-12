// Stage 6 (continued) — Python at work: running other programs with subprocess.
(function (SD) {
  'use strict';
  const R = SD.pyR;
  const NOTE = 'The browser cannot start other programs, so ▶ Run is off here. The output shown is from real Python on a computer — copy the code into a file and try it.';
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'subprocess', stage: 'work', e: '⚙️', level: 2,
      title: 'Run other programs: subprocess',
      one: 'Your Python script can start <b>other programs</b> — <code>git</code>, <code>ffmpeg</code>, <code>zip</code>, a backup tool — wait for them, read what they printed and check if they worked. The tool is <code>subprocess.run([...])</code>.',
      why: 'At work, many jobs already have a good command-line tool. Python is the glue: it decides <i>what</i> to run, runs it for 200 files, reads the result and stops when a step fails. A bash script does this too — but Python gives you loops, dicts, error handling and tests.',
      remember: 'Use <code>subprocess.run(["prog", "arg1", "arg2"], capture_output=True, text=True, check=True, timeout=60)</code>. Pass a <b>list</b>, not one string, and avoid <code>shell=True</code>. Exit code <b>0</b> means success; <code>check=True</code> turns any other code into an exception.',
      analogy: { e: '📞', t: 'You phone a colleague (the other program) and give a clear request (the list of arguments). They answer (stdout), maybe complain (stderr), and at the end say “done” or “failed” (the exit code). <code>timeout</code> is hanging up when they put you on hold for too long.' },
      sections: [
        { h: 'Run a program and read the result', p: 'Give <code>subprocess.run</code> a <b>list</b>: the program first, then each argument as its own item. It waits until the program ends and gives back a <b>CompletedProcess</b> with three things: <code>returncode</code>, <code>stdout</code> (what it printed) and <code>stderr</code> (its error messages). <code>sys.executable</code> is the path of the Python that runs your script — handy, because it exists on every computer.',
          code: R`
import subprocess
import sys

r = subprocess.run(
    [sys.executable, "--version"],      # the program + its arguments, as a LIST
    capture_output=True,                # keep the output instead of printing it
    text=True,                          # give me str, not bytes
)
print(r.returncode)                     # 0 means "it worked"
print(r.stdout.startswith("Python 3"))
print(type(r).__name__)`, norun: true, out: '0\nTrue\nCompletedProcess',
          code2: R`
# the same shape for real tools (they must be installed on your computer):
subprocess.run(["git", "status", "--short"], capture_output=True, text=True)
subprocess.run(["zip", "-r", "backup.zip", "reports/"], check=True)
subprocess.run(["ffmpeg", "-i", "talk.mov", "talk.mp4"], check=True, timeout=600)`,
          tip: NOTE },
        { h: 'A list, not a string — and why shell=True is risky', p: 'With a list, every item reaches the program as <b>one</b> argument, even with spaces or strange characters. With one string and <code>shell=True</code>, the <b>shell</b> cuts the string and reads <code>;</code>, <code>|</code>, <code>&gt;</code> and <code>$</code> as commands. If part of the string comes from a user or a file name, that is a door for attacks (“shell injection”). <code>shlex</code> shows how a shell cuts a line — this part <b>does</b> run in the browser.',
          code: R`
import shlex

# how a shell would cut a command line into a list
print(shlex.split('convert "my photo.jpg" -resize 50% small.jpg'))

# a file name chosen by someone else
name = "report.csv; rm -rf ~"
print(f"cat {name}")                    # with shell=True, the shell sees TWO commands!
print(["cat", name])                    # as a list: one argument, a strange file name
print("cat " + shlex.quote(name))       # if you really must build a shell string`,
          out: "['convert', 'my photo.jpg', '-resize', '50%', 'small.jpg']\ncat report.csv; rm -rf ~\n['cat', 'report.csv; rm -rf ~']\ncat 'report.csv; rm -rf ~'",
          tip: 'Copying a command from the terminal? Paste it into <code>shlex.split("...")</code> once to get the list, then put the list in your code.' },
        { h: 'Exit codes: did it work?', p: 'Every program ends with a number. <b>0 = success</b>, anything else = a problem (the program decides which number means what). <code>subprocess.run</code> does <b>not</b> raise an error on its own — a failed program just gives a non-zero <code>returncode</code>, and it is easy to forget to look. Add <code>check=True</code> and a failure becomes a <b>CalledProcessError</b> you cannot miss.',
          code: R`
import subprocess
import sys

bad = [sys.executable, "-c", "import sys; sys.exit(3)"]

r = subprocess.run(bad)
print("returncode:", r.returncode)      # no error raised — easy to miss!

try:
    subprocess.run(bad, check=True)
except subprocess.CalledProcessError as e:
    print("failed with exit status", e.returncode)`, norun: true, out: 'returncode: 3\nfailed with exit status 3', tip: NOTE },
        { h: 'Playground: build the call', p: 'Choose the program and switch the options. Watch what <code>r.stdout</code> becomes, when an exception appears and what <code>timeout</code> does. Every combination here was run in real Python and gives exactly this output.',
          widget: 'procrun' },
        { h: 'Use the output: parse stdout line by line', p: 'With <code>capture_output=True, text=True</code>, <code>r.stdout</code> is a normal string. <code>.splitlines()</code> gives one string per line; from there it is the Python you know: <code>split()</code>, <code>int()</code>, a dict. The child here prints “file size” lines, like <code>du -k</code> would.',
          code: R`
import subprocess
import sys

# stands in for a command like: du -k *.csv  or  git log --oneline
CHILD = 'print("sales.csv 120"); print("users.csv 4800"); print("log.csv 35")'

r = subprocess.run([sys.executable, "-c", CHILD],
                   capture_output=True, text=True, check=True, timeout=10)

sizes = {}
for line in r.stdout.splitlines():
    name, kb = line.split()
    sizes[name] = int(kb)

print(sizes)
print("biggest:", max(sizes, key=sizes.get))
print("total:", sum(sizes.values()), "KB")`, norun: true,
          out: "{'sales.csv': 120, 'users.csv': 4800, 'log.csv': 35}\nbiggest: users.csv\ntotal: 4955 KB",
          tip: 'Many tools have a machine-friendly mode — <code>git log --format=...</code>, <code>--json</code>, <code>--porcelain</code>. Use it: the normal “human” output can change between versions.' },
        { h: 'Send input and settings to the program', p: '<code>input="..."</code> types text into the program’s keyboard (stdin) for you. <code>env=</code> gives it environment variables — copy <code>os.environ</code> first and add yours, or the program loses <code>PATH</code> and cannot find anything. <code>cwd="folder"</code> runs it inside another folder.',
          code: R`
import os
import subprocess
import sys

r = subprocess.run(
    [sys.executable, "-c", "print(input().upper())"],
    input="hello from python\n",        # sent to the program's keyboard (stdin)
    capture_output=True, text=True, check=True,
)
print(r.stdout, end="")

env = {**os.environ, "REPORT_MODE": "test"}   # copy, then add one variable
r = subprocess.run([sys.executable, "-c", "import os; print(os.environ['REPORT_MODE'])"],
                   env=env, capture_output=True, text=True, check=True)
print(r.stdout, end="")`, norun: true, out: 'HELLO FROM PYTHON\ntest', tip: NOTE },
      ],
      gotchas: [
        'Without <code>check=True</code> a failed command is <b>silent</b>: your script carries on with empty output. Use <code>check=True</code>, or test <code>r.returncode</code> yourself.',
        'Without <code>text=True</code>, <code>stdout</code> is <b>bytes</b> (<code>b\'...\'</code>): <code>"ok" in r.stdout</code> raises TypeError.',
        '<code>FileNotFoundError</code> means the <b>program</b> was not found (not installed, or not on <code>PATH</code>) — not your file. Check first with <code>shutil.which("git")</code>, which returns its path or <code>None</code>.',
        '<code>subprocess.run(["ls *.csv"])</code> fails: <code>*.csv</code> is expanded by the <b>shell</b>, not by programs. In Python use <code>[str(p) for p in Path(".").glob("*.csv")]</code>.',
        'Commands like <code>cd</code> and <code>export</code> only change the child process, not your script. Use <code>cwd=</code> and <code>env=</code> instead.',
        'In Python, prefer Python: copying files is <code>shutil.copy</code>, not <code>subprocess.run(["cp", ...])</code> — it works on Windows too.',
      ],
      tryit: [
        { task: 'Use <code>shlex.split</code> to turn <code>git commit -m "fix: totals in March report"</code> into a list. How many items does it have?', hint: 'Quotes keep the message together as one item.', sol: 'import shlex\n\nparts = shlex.split(\'git commit -m "fix: totals in March report"\')\nprint(parts)\nprint(len(parts))   # 4' },
        { task: 'Without running anything, write the <b>list</b> you would give to <code>subprocess.run</code> to make a zip of the folder <code>March reports</code> (with a space) called <code>march.zip</code>: <code>zip -r march.zip "March reports"</code>.', hint: 'One item per argument; the folder name is one item, spaces and all.', sol: 'cmd = ["zip", "-r", "march.zip", "March reports"]\nprint(cmd)\nprint(len(cmd))   # 4 — never "zip -r march.zip March reports" as one string' },
        { task: 'On your computer: write <code>git_branch()</code> that returns the current git branch name using <code>["git", "branch", "--show-current"]</code>, with <code>check=True</code> and <code>.strip()</code>. What happens outside a git folder?', hint: 'Outside a repository git exits with a non-zero code, so check=True raises CalledProcessError.', sol: 'import subprocess\n\ndef git_branch():\n    r = subprocess.run(["git", "branch", "--show-current"],\n                       capture_output=True, text=True, check=True, timeout=10)\n    return r.stdout.strip()\n\n# print(git_branch())   # run this on your computer, inside a git folder' },
      ],
      quiz: [
        { q: 'Which call is the safe, usual way?', opts: ['<code>subprocess.run(["zip", "-r", "out.zip", folder], check=True)</code>', '<code>subprocess.run(f"zip -r out.zip {folder}", shell=True)</code>', '<code>os.system("zip -r out.zip " + folder)</code>', '<code>subprocess.run("zip -r out.zip " + folder)</code>'], a: 0, why: 'A list sends each argument as it is — no shell, no injection, spaces are fine — and check=True stops on failure.' },
        { q: 'The program exits with code 1 and you did <b>not</b> pass <code>check=True</code>. What happens?', opts: ['Nothing is raised; <code>r.returncode</code> is 1', 'CalledProcessError is raised', 'Python exits too', 'r is None'], a: 0, why: 'subprocess.run only raises for a failed exit code when check=True. Otherwise you must look at returncode yourself.' },
        { q: 'With <code>capture_output=True</code> but without <code>text=True</code>, <code>r.stdout</code> is…', opts: ['bytes, like <code>b\'done\\n\'</code>', 'a str', 'a list of lines', 'None'], a: 0, why: 'Programs output bytes. text=True decodes them to str for you (or call .decode() yourself).' },
        { q: '<code>FileNotFoundError: [Errno 2] No such file or directory: \'ffmpeg\'</code> means…', opts: ['the program ffmpeg is not installed or not on PATH', 'the video file is missing', 'you need shell=True', 'the timeout was too short'], a: 0, why: 'The first item of the list is the program to start. Check with shutil.which("ffmpeg").' },
        { q: 'What does an exit code of <b>0</b> mean?', opts: ['Success', 'Failure', 'The program printed nothing', 'It timed out'], a: 0, why: 'By convention 0 = OK; any other number = some kind of problem.' },
      ],
      keywords: ['subprocess', 'subprocess.run', 'CompletedProcess', 'returncode', 'exit code', 'stdout', 'stderr', 'stdin', 'capture_output', 'text=True', 'check=True', 'CalledProcessError', 'timeout', 'TimeoutExpired', 'shell=True', 'shell injection', 'shlex', 'shutil.which', 'PATH', 'sys.executable'],
      docs: [['subprocess — Subprocess management', 'https://docs.python.org/3/library/subprocess.html'], ['shlex — Simple lexical analysis', 'https://docs.python.org/3/library/shlex.html'], ['shutil.which', 'https://docs.python.org/3/library/shutil.html#shutil.which']],
      related: ['cli', 'config', 'exceptions', 'logging'],
    },
  ]);
})(window.SD);
