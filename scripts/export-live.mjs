// Drives exported sites whose pills the visitor's browser reads from the
// monitor: status-live.js against a fake Gatus and a fake Kuma that answer
// with src/internal/status/testdata/live, open to any origin the way an
// operator's CORS header would make them. The Go providers are held to the
// same expected.json, so a static site and a server agree about one monitor.
//
// Run it with `just test-browser`, which exports scripts/fixtures/static-live-gatus
// and static-live-kuma first.
//
// Usage: node scripts/export-live.mjs <gatus export> <kuma export>
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const [GATUS, KUMA] = process.argv.slice(2);
if (!GATUS || !KUMA) {
  console.error('usage: node scripts/export-live.mjs <gatus export> <kuma export>');
  process.exit(2);
}
const DATA = 'src/internal/status/testdata/live';
const want = JSON.parse(await readFile(join(DATA, 'expected.json'), 'utf8'));
const IDS = ['pad', 'wiki', 'notes', 'chat', 'mail'];

// The fixtures name this port: the monitor's address is baked into the export.
let failing = false;
const routes = {
  '/api/v1/endpoints/statuses': 'gatus.json',
  '/api/status-page/live': 'kuma-page.json',
  '/api/status-page/heartbeat/live': 'kuma-heartbeat.json',
};
const monitor = createServer(async (req, res) => {
  const file = routes[new URL(req.url, 'http://host').pathname];
  if (failing || !file) {
    res.writeHead(failing ? 503 : 404, { 'access-control-allow-origin': '*' });
    return res.end();
  }
  res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' });
  res.end(await readFile(join(DATA, file)));
});
await new Promise(ok => monitor.listen(8199, '127.0.0.1', ok));

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const host = dir => createServer(async (req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://host').pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = join(dir, rel);
  if (!(await stat(file).then(s => s.isFile(), () => false))) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  res.end(await readFile(file));
});
const listen = async srv => {
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  return `http://127.0.0.1:${srv.address().port}`;
};
const sites = { gatus: await listen(host(GATUS)), kuma: await listen(host(KUMA)) };

let failures = 0;
const check = async (what, fn) => {
  try {
    await fn();
    console.log(`  ok    ${what}`);
  } catch (e) {
    failures++;
    console.log(`  FAIL  ${what}\n        ${e.message}`);
  }
};

const browser = await chromium.launch();
const page = await browser.newPage();
// What each slot holds once the script has drawn: the level, or "" for no pill.
const pills = () => page.evaluate(ids => Object.fromEntries(ids.map(id => {
  const el = document.querySelector(`.status-slot[data-status="${id}"] .status-pill`);
  return [id, el ? [...el.classList].find(c => c.startsWith('status-') && c !== 'status-pill').slice(7) : ''];
})), IDS);
const settle = () => page.waitForFunction(() => document.querySelector('.status-slot .status-pill'), null, { timeout: 5000 });

for (const provider of ['gatus', 'kuma']) {
  await check(`a ${provider} export draws the verdicts the Go provider reaches`, async () => {
    await page.goto(`${sites[provider]}/en/`);
    await settle();
    const got = await pills();
    for (const id of IDS) {
      const expect = want[provider][id] ?? '';
      if (got[id] !== expect) throw new Error(`${id}: ${got[id] || 'no pill'}, want ${expect || 'no pill'}`);
    }
  });
}

await check('a linked pill names its service and leads to its own page', async () => {
  await page.goto(`${sites.gatus}/en/`);
  await settle();
  const a = await page.$eval('.status-slot[data-status="pad"] a', el => [el.getAttribute('href'), el.getAttribute('aria-label')]);
  if (a[0] !== 'http://127.0.0.1:8199/endpoints/tools_pad') throw new Error(`href ${a[0]}`);
  if (!a[1].startsWith('Pad, Online, ')) throw new Error(`aria-label ${a[1]}`);
  await page.goto(`${sites.kuma}/en/`);
  await settle();
  const k = await page.$eval('.status-slot[data-status="pad"] a', el => el.getAttribute('href'));
  if (k !== 'http://127.0.0.1:8199/status/live') throw new Error(`kuma href ${k}`);
});

await check('a monitor that refuses leaves every slot on the unknown pill', async () => {
  failing = true;
  await page.goto(`${sites.gatus}/en/`);
  await settle();
  const got = await pills();
  failing = false;
  const off = IDS.filter(id => got[id] !== 'unknown');
  if (off.length) throw new Error(`${off.join(', ')} not unknown: ${JSON.stringify(got)}`);
});

await check('without JavaScript a slot stays empty rather than claim a state', async () => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto(`${sites.gatus}/en/`);
  const n = await p.$$eval('.status-slot .status-pill', els => els.length);
  await ctx.close();
  if (n) throw new Error(`${n} pills drawn without the script`);
});

await browser.close();
monitor.close();
console.log(failures ? `${failures} failed` : 'all export live checks passed');
process.exit(failures ? 1 : 0);
