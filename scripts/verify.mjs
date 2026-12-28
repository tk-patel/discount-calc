// @ts-check
// Runs every check, concurrently where safe, and fails if any fails.
import { spawn } from 'node:child_process';

/** @param {string} script @param {Record<string, string>} [env] */
function run(script, env) {
  return new Promise((done) => {
    const started = Date.now();
    const child = spawn('npm', ['run', script], { env: { ...process.env, ...env } });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    child.on('close', (code) => {
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      console.log(`\n===== ${script}: ${code === 0 ? 'PASS' : 'FAIL'} (${seconds}s) =====\n${output}`);
      results.push([script, code === 0 ? 'PASS' : 'FAIL']);
      done(code === 0);
    });
  });
}

/** @type {[string, string][]} */
const results = [];

// check and build both write .astro/, so they run one after the other.
async function checkThenBuild() {
  await run('check');
  if (await run('build')) {
    await Promise.all([run('size'), run('test:e2e', { E2E_SKIP_BUILD: '1' })]);
  } else {
    results.push(['size', 'SKIPPED (build failed)'], ['test:e2e', 'SKIPPED (build failed)']);
  }
}

await Promise.all([run('lint'), run('test:coverage'), checkThenBuild()]);

console.log('\n===== verify =====');
for (const [script, result] of results) console.log(`${script.padEnd(14)} ${result}`);
if (results.some(([, result]) => result !== 'PASS')) process.exitCode = 1;
