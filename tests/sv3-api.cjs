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
    const submit = () => page.click('button[type=submit]:visible');
    const fill = (name, value) => page.fill('#' + name, value);
    const jsonServer = require('json-server');
    const app = jsonServer.create();
    app.use(jsonServer.defaults({ logger: false }));
    app.use(jsonServer.router(JSON.parse(fs.readFileSync('db.json', 'utf8'))));
    const server = app.listen(0, '127.0.0.1');
    try {
      await require('node:events').once(server, 'listening');
      const apiBase = 'http://127.0.0.1:' + server.address().port;
      const open = name => page.goto(apiBase + '/pages/' + name + '.html');
      await page.route(apiBase + '/**/*', route => {
        const path = new URL(route.request().url()).pathname.slice(1);
        if (/^(?:[\w-]+\/)*[\w-]+\.(html|css|js|svg)$/.test(path) && fs.existsSync(path))
          return route.fulfill({ path });
        return route.continue();
      });
      await open('login');
      await page.evaluate(apiBase => Settings.set({ apiMode: 'server', apiBase }), apiBase);
      await page.click('#demoAccounts button:last-child');
      await submit();
      await page.waitForSelector('#stats .stat');
      await page.click('[data-approve]');
      await page.waitForSelector('#todo button:disabled', { state: 'hidden' });
      await page.reload();
      await page.waitForSelector('#stats .stat');
      assert.equal(await page.locator('[data-approve]').count(), 0);
      await open('profile');
      await page.waitForSelector('#infoForm button:enabled');
      await fill('name', 'Admin Mock');
      await page.click('#infoForm button');
      await page.waitForSelector('#infoForm .alert-success');
      await page.reload();
      await page.waitForSelector('#infoForm button:enabled');
      assert.equal(await page.inputValue('#name'), 'Admin Mock');
      await page.goto(apiBase + '/pages/admin-user-management.html?simulate=empty');
      await page.waitForSelector('#userList .state h3');
      await page.route(apiBase + '/users*', route => route.abort());
      await open('admin-dashboard');
      await page.waitForSelector('[data-retry]');
      await page.unroute(apiBase + '/users*');
      await page.click('[data-retry]');
      await page.waitForSelector('#stats .stat');
      await page.evaluate(() => API.update('users', Auth.session().id, { status: 'disabled' }));
      await page.reload();
      await page.waitForURL('**/login.html?next=admin-dashboard.html');
      assert.deepEqual(errors, []);
      console.log('SV3 Mock API PASS');
    } finally {
      server.close();
    }
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
