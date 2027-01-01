const { chromium } = require('playwright-core'),
  fs = require('fs'),
  assert = require('node:assert/strict');
const R = require('node:path').resolve(__dirname, '..') + '/';
const { fixture } = require(R + 'tools/check_office.cjs');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const { php, setup, request, person } = await fixture();
  try {
    const founder = await setup(),
      origin = 'https://engineering-tools.org';
    const p = await b.newPage({ viewport: { width: 1180, height: 850 } });
    let errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 130));
    });
    p.setDefaultTimeout(4000);
    await p.route('**/*', async (r) => {
      try {
        const req = r.request(),
          u = new URL(req.url());
        assert.equal(u.origin, origin);
        if (u.pathname === '/account.php') {
          const data =
            req.method() === 'POST' ? Object.fromEntries(new URLSearchParams(req.postData())) : null;
          if (data) {
            assert.equal(req.headers().origin, origin);
            assert.equal(data.csrf, founder.csrf);
          }
          let res = await request(founder, u.search, data, null);
          let headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' };
          if (res.dest) res = await request(founder, res.dest.slice('/account.php'.length));
          if (res.headers['content-security-policy'])
            headers['content-security-policy'] = res.headers['content-security-policy'][0];
          return r.fulfill({ status: res.status, headers, body: res.text });
        }
        return r.fulfill({ path: R + 'org' + (u.pathname === '/' ? '/index.html' : u.pathname) });
      } catch (e) {
        errors.push(e.message);
        return r.abort();
      }
    });
    const loc = (s) => p.locator(s);
    async function check(stage, screen = true) {
      await p.waitForLoadState('load');
      await p.evaluate(() => document.fonts.ready);
      assert.equal(await loc('main').count(), 1);
      assert.equal(await loc('p.alert:visible').count(), 0);
      const source = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
      await p.evaluate(source);
      let failures = await p.evaluate(async () =>
        (
          await axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } })
        ).violations.map((v) => [v.id, ...v.nodes.slice(0, 3).map((n) => n.target)]),
      );
      assert.deepEqual(failures, [], stage + ' automated accessibility checks');
      for (const w of [1180, 390, 320]) {
        await p.setViewportSize({ width: w, height: 900 });
        await p.evaluate(() => document.fonts.ready);
        assert.equal(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          true,
          stage + ' width ' + w,
        );
        if (screen && w !== 320 && process.env.OFFICE_PROOF)
          await p.screenshot({
            path: process.env.OFFICE_PROOF + '/office-' + stage + w + '.png',
            fullPage: true,
          });
      }
      await p.setViewportSize({ width: 1180, height: 850 });
    }
    await p.goto(origin + '/account.php?office=overview');
    await check('overview');
    await loc('nav a[href*="nominations"]').click();
    await check('nominate');
    const data = { ...person('fictional'), reason: 'Independent loads and supports checks' };
    for (const [key, val] of Object.entries(data)) await loc('[name="' + key + '"]').fill(val);
    await loc('[name=consent]').check();
    await loc('button:has-text("Save nomination")').click();
    await loc('summary').click();
    await loc('input[name=basis]').fill('Synthetic check only');
    await loc('[name=checked]').check();
    await loc('button:has-text("Mark ready")').click();
    await loc('[name=days]').selectOption('3');
    await loc('button:has-text("Issue one-time")').click();
    assert.equal(await loc('#oneCode').count(), 1);
    await loc('button:has-text("Revoke code")').click();
    await check('invites', false);
    for (const section of ['members', 'appointments', 'reviews', 'decisions', 'audit']) {
      await loc('nav a[href*="' + section + '"]').click();
      await check(section, false);
    }
    await loc('button:has-text("Lock office")').click();
    await loc('a[href*="office=overview"]').click();
    await check('unlock', false);
    assert.equal(await loc('input[name=passphrase]').count(), 1);
    assert.deepEqual(errors, []);
    const fake = {
      id: 'review-local',
      stage: 'Admitted',
      projectId: 'synthetic',
      name: 'Example',
      type: 'Components',
      subtitle: 'Beam',
      version: '1.0',
      summary: 'Public scope',
      limitations: 'Example limits',
      url: 'https://example.org/tool',
      evidence: 'https://example.org/checks',
    };
    await p.route('**/assets/records.json', (route) => route.fulfill({ json: [fake] }));
    await p.goto(origin + '/#finding/review-local');
    await p.waitForSelector('#page h2');
    assert.match(await loc('#page').innerText(), /Example limits/);
    assert(!/PRIVATE|TEST-|founder/.test(await loc('body').innerText()));
    console.log('Synthetic browser flow passed');
  } finally {
    php.exit();
    await b.close();
  }
})().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
