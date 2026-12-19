// Chạy từ thư mục gốc với Node.js, playwright-core và Chrome.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.setDefaultTimeout(4000);
    // Phục vụ tệp trong repo, cô lập dữ liệu khỏi phiên duyệt web thật.
    await page.route('**/*', (route) => {
      const path = new URL(route.request().url()).pathname.slice(1);
      if (!/^(?:[\w-]+\/)*[\w-]+\.(html|css|js|svg)$/.test(path) || !fs.existsSync(path))
        return route.fulfill({ status: 404 });
      return route.fulfill({ path });
    });
    const open = (name) => page.goto('http://localhost/pages/' + name + '.html');
    const submit = () => page.click('button[type=submit]:visible');
    const checkLayout = async () => {
      assert.equal(await page.locator('[style], style').count(), 0, page.url());
      assert.ok(await page.evaluate(() =>
        document.documentElement.scrollWidth <= innerWidth), page.url());
    };
    const capture = (name) => page.screenshot({ path: 'docs/screenshots/sv3-' + name + '.png', animations: 'disabled' });
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      for (const code of ['403', '404']) {
        await open(code);
        await page.waitForSelector('#homeBtn');
        await checkLayout();
        await page.click('#homeBtn');
        await page.waitForURL('**/index.html');
      }
      await page.waitForSelector('#homePiano');
      for (const key of 'asdfghjk') await page.keyboard.press(key);
      assert.match(await page.textContent('#homeFreq'), /C5/);
      await checkLayout();
      if (width === 390) {
        await page.locator('#tryTitle').evaluate(el => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 115));
        await capture('piano-mobile');
      }
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    await open('login');
    await page.click('#demoAccounts button:last-child');
    await submit();
    await page.waitForSelector('#stats .stat');
    await checkLayout();
    await capture('admin-desktop');
    await page.setViewportSize({ width: 390, height: 844 });
    if (await page.getAttribute('html', 'data-theme') !== 'dark')
      await page.click('[data-theme-btn]:visible');
    await page.waitForSelector('html[data-theme="dark"]');
    await checkLayout();
    await capture('admin-mobile-dark');
    await page.goto('http://localhost/pages/admin-dashboard.html?simulate=slow');
    await page.waitForSelector('.skeleton');
    await checkLayout();
    await page.waitForSelector('#stats .stat', { timeout: 15000 });
    await checkLayout();
    assert.deepEqual(errors, []);
    console.log('Home, piano, 403, 404 and dashboard PASS');
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
