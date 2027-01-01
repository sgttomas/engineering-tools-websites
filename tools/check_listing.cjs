// Isolated form-to-queue regression. Chromium loads only local files and
// PHP runs against its own temporary in-memory filesystem.
const { chromium } = require('playwright-core');
const { PHP } = require('@php-wasm/universal');
const { loadNodeRuntime } = require('@php-wasm/node');
const { randomBytes } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const base = path.resolve(__dirname, '..');
const host = 'engineering-tools.dev',
  origin = 'https://' + host;
const read = (f) => fs.readFileSync(path.join(base, f));

async function form() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
    page.setDefaultTimeout(5000);
    let payload;
    await page.route('**/*', (route) => {
      const req = route.request(),
        u = new URL(req.url());
      if (req.method() === 'POST') {
        payload = req.postDataJSON();
        return route.fulfill({ status: 201, json: { pending: true } });
      }
      if (u.pathname === '/account.php') return route.fulfill({ json: { signedIn: true, csrf: 'test' } });
      const site = u.hostname === 'engineering-tools.org' ? 'org' : 'dev';
      return route.fulfill({
        path: path.join(base, site, u.pathname === '/' ? 'index.html' : u.pathname),
        headers: { 'access-control-allow-origin': origin },
      });
    });
    await page.goto(origin + '/#list');
    await page.waitForFunction(() => document.getElementById('accountLink').textContent === 'Account');
    for (const [key, value] of Object.entries({
      name: 'Example',
      by: 'Example team',
      licence: 'MIT',
      text: 'A local test.',
      url: 'https://example.org/',
      version: '1.0',
    }))
      await page.locator('[name="' + key + '"]').fill(value);
    const checkbox = page.locator('#permission'),
      preview = page.locator('#listing button');
    assert.equal(await checkbox.isChecked(), false);
    await preview.click();
    assert.equal(await checkbox.evaluate((el) => el.validity.valueMissing), true);
    assert.equal(await page.locator('#send').count(), 0);
    await checkbox.check();
    await preview.click();
    await page.locator('#edit').click();
    assert.equal(await checkbox.isChecked(), false);
    await checkbox.check();
    await preview.click();
    await page.locator('#send').click();
    await page.getByText('Listing submitted', { exact: true }).waitFor();
    assert.match(payload.attestation, /I own this project or am authorized/);
    return payload;
  } finally {
    await browser.close();
  }
}
async function test() {
  const payload = await form();
  const php = new PHP(await loadNodeRuntime('8.3', { emscriptenOptions: { processId: 61 } }));
  try {
    for (const dir of ['/app', '/app/dev', '/app/.et-accounts', '/app/.et-accounts/dev']) php.mkdir(dir);
    php.writeFile('/app/.et-accounts/portal.php', read('registry/portal.php'));
    php.writeFile('/app/dev/account.php', read('dev/account.php'));
    let cookie = '',
      csrf = '';
    async function run(query, data, json = false) {
      const body = data
        ? json
          ? JSON.stringify(data)
          : new URLSearchParams({ ...data, csrf }).toString()
        : undefined;
      const r = await php.run({
        scriptPath: '/app/dev/account.php',
        relativeUri: '/account.php' + query,
        method: data ? 'POST' : 'GET',
        protocol: 'https',
        headers: {
          host,
          origin,
          cookie,
          'content-type': json ? 'application/json' : 'application/x-www-form-urlencoded',
          'x-csrf-token': csrf,
        },
        body: body ? Buffer.from(body) : undefined,
        server: { HTTP_HOST: host, HTTP_ORIGIN: origin, REMOTE_ADDR: '127.0.0.1' },
      });
      if (r.headers['set-cookie']) cookie = r.headers['set-cookie'].at(-1).split(';')[0];
      csrf = r.text.match(/name="csrf" value="([0-9a-f]+)"/)?.[1] ?? csrf;
      return r.httpStatusCode;
    }
    const password = randomBytes(18).toString('hex');
    assert.equal(await run('?register'), 200);
    assert.equal(await run('?register', { handle: 'test', password, confirm: password }), 303);
    assert.equal(await run(''), 200);
    const { entry } = payload;
    for (const body of [{ entry }, { entry, permission: true }, { entry, attestation: 'I can share it.' }]) {
      assert.equal(await run('?api=submit', body, true), 400);
    }
    assert.equal(await run('?api=submit', payload, true), 201);
    const db = await php.run({
      code: `<?php
   $db=new PDO('sqlite:/app/.et-accounts/dev/accounts.sqlite3');
   echo json_encode($db->query('SELECT entry,statement FROM submissions LEFT JOIN submission_attestations ON submission_id=id')->fetchAll(PDO::FETCH_ASSOC));`,
    });
    const rows = JSON.parse(db.text);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].statement, payload.attestation);
    assert.deepEqual(JSON.parse(rows[0].entry), entry);
    console.log('Listing form, edits, legacy rejection and private attestation record verified.');
  } finally {
    php.exit();
  }
}
test().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
