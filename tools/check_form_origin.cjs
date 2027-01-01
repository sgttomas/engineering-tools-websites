// Checks native browser form behaviour. Intercept every POST before it leaves
// Chromium. This test requires playwright-core and a Chromium installation.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

async function check(browser, site, query) {
  const origin = 'https://engineering-tools.' + site;
  const page = await browser.newPage({ serviceWorkers: 'block' });
  try {
    const url = origin + '/account.php' + query;
    await page.route('**/*', async route => {
      if (route.request().method() === 'GET') return route.continue();
      await route.fulfill({status:200, contentType:'text/plain', body:'Intercepted locally'});
    });
    const response = await page.goto(url);
    assert.equal(response.status(), 200);
    assert.equal(page.url(), url);
    const form = page.locator('form[method="post"]');
    await form.locator('input[name="csrf"]').waitFor({state:'attached'});
    const [post] = await Promise.all([
      page.waitForRequest(req => req.method()==='POST', {timeout:5000}),
      form.evaluate(el => el.submit()),
    ]);
    assert.equal(post.url(), url);
    assert.equal(post.headers().origin, origin, 'Browser omitted the form origin on '+url);
    console.log('OK', url);
  } finally {
    await page.close();
  }
}
async function main() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const domain of ['dev','org']) {
      for (const query of ['', '?register', '?recover']) await check(browser,domain,query);
    }
  } finally {
    await browser.close();
  }
}
main().catch(error=>{ console.error(error.message); process.exitCode=1; });
