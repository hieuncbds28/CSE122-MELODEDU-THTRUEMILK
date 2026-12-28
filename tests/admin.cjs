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
    const fill = (name, value) => page.fill('#' + name, value);
    await open('admin-dashboard');
    await page.waitForURL('**/login.html?next=admin-dashboard.html');
    await page.click('#demoAccounts button:first-child');
    await submit();
    await page.waitForFunction(
      () =>
        location.pathname.endsWith('student-dashboard.html') ||
        document.querySelector('#loginOk:not(.hidden)'),
    );
    await open('admin-user-management');
    await page.waitForURL('**/403.html');
    console.log('Permissions PASS');
    await open('login');
    await page.click('#demoAccounts button:last-child');
    await submit();
    await page.waitForSelector('#stats .stat');
    assert.equal(await page.locator('.stat').count(), 5);
    const counts = async () => (await page.locator('#stats .stat-value').allTextContents()).map(Number);
    const before = await counts();
    const teacher = await page.locator('[data-approve]').first().getAttribute('data-approve');
    const feedback = await page.locator('[data-seen]').first().getAttribute('data-seen');
    await page.click('[data-approve]');
    await page.waitForSelector('[data-approve="' + teacher + '"]', { state: 'detached' });
    await page.click('[data-seen="' + feedback + '"]');
    await page.waitForSelector('[data-seen="' + feedback + '"]', { state: 'detached' });
    await page.reload();
    await page.waitForSelector('#stats .stat');
    const after = await counts();
    assert.equal(after[0], before[0] + 1);
    assert.equal(after[2], before[2] + 1);
    assert.ok((await page.textContent('#roleLegend')).includes('Giáo viên (' + after[2] + ')'));
    assert.equal(await page.locator('[data-approve="' + teacher + '"], [data-seen="' + feedback + '"]').count(), 0);
    assert.equal(await page.evaluate(async id => (await API.get('feedbacks', id)).status, feedback), 'seen');
    await page.waitForSelector('#todo button:disabled', { state: 'hidden' });
    await page.locator('[data-done]').first().click();
    await page.waitForSelector('#feedback button:disabled', { state: 'hidden' });
    await open('admin-user-management');
    await page.waitForSelector('#userList tbody tr');
    await page.selectOption('#role', 'student');
    await fill('q', 'han.student@melodedu.vn');
    await page.waitForFunction(() => document.querySelectorAll('#userList tbody tr').length === 1);
    await page.click('#tab-classes');
    await page.waitForSelector('#classList article');
    await page.click('#addClass');
    await page.fill('form [name=name]', 'Test 7C');
    await page.click('button[form]');
    await page.waitForSelector('#classList article:has-text("Test 7C")');
    await page.click('#tab-users');
    await fill('q', '');
    await page.click('#addUser');
    await page.fill('form [name=name]', 'Test User');
    await page.fill('form [name=email]', 'student77@example.test');
    await page.fill('form [name=password]', 'demo123');
    await page.selectOption('form [name=classId]', { label: 'Test 7C' });
    await page.click('button[form]');
    const email = 'student77@example.test';
    const row = page.locator('tr').filter({ hasText: email });
    await page.waitForSelector('#userList tbody tr');
    await fill('q', email);
    await page.waitForSelector('tr:has-text("Test 7C")');
    await row.locator('[data-a=edit]').click();
    await page.fill('form [name=name]', 'Minh Test');
    await page.click('button[form]');
    await row.getByText('Minh Test').waitFor();
    const change = async (action, status) => {
      await row.locator('[data-a=' + action + ']').click();
      if (action !== 'enable') await page.click('[data-ok]');
      await row.locator('[data-a=' + (action === 'enable' ? 'disable' : 'enable') + ']').waitFor();
      await row.locator('td[data-label="Trạng thái"]').getByText(status, { exact: true }).waitFor();
    };
    await change('disable', 'Vô hiệu hóa');
    await page.selectOption('#status', 'disabled');
    await fill('q', 'Minh Test');
    await page.waitForFunction(() => document.querySelectorAll('#userList tbody tr').length === 1);
    const login = () => page.evaluate(email => Auth.login(email, 'demo123'), email);
    await assert.rejects(login(), /vô hiệu hóa/);
    await page.selectOption('#status', '');
    await fill('q', email);
    await change('enable', 'Đang hoạt động');
    await change('archive', 'Lưu trữ');
    await assert.rejects(login(), /lưu trữ/);
    await page.reload();
    await page.waitForSelector('#userList tbody tr');
    await fill('q', email);
    await row.getByText('Lưu trữ', { exact: true }).waitFor();
    await open('admin-catalog-config');
    await page.waitForSelector('#genreList article');
    await fill('catalogSearch', 'nonexistentxxx');
    assert.equal(await page.locator('#genreList article').count(), 0);
    await fill('catalogSearch', '');
    await page.click('#addGenre');
    await page.fill('form [name=name]', 'Test Genre');
    await page.click('button[form]');
    await page.click('article:has-text("Test Genre") [data-g=edit]');
    await page.fill('form [name=name]', 'Test Genre 2');
    await page.click('button[form]');
    await page.waitForSelector('article:has-text("Test Genre 2")');
    await page.reload();
    await page.waitForSelector('article:has-text("Test Genre 2")');
    await page.click('#tab-levels');
    await page.waitForSelector('#levelList article');
    await page.locator('#levelList [data-l]').first().click();
    await page.fill('form [name=name]', 'Test Level 3');
    await page.click('button[form]');
    await page.waitForSelector('article:has-text("Test Level 3")');
    await page.click('#tab-docs');
    await page.click('#addDoc');
    await page.fill('form [name=title]', 'Music ABC');
    await page.fill('form [name=url]', 'abc');
    await page.click('button[form]');
    await page.waitForSelector('form .invalid');
    await page.fill('form [name=url]', 'https://example.org/music.pdf');
    await page.click('button[form]');
    await page.waitForSelector('#docList tr:has-text("Music ABC") a');
    await page.click('tr:has-text("Music ABC") [data-d=edit]');
    await page.fill('form [name=title]', 'Music ABC 2');
    await page.click('button[form]');
    await page.click('tr:has-text("Music ABC 2") [data-d=toggle]');
    await page.waitForSelector('tr:has-text("Music ABC 2") button:has-text("Kích hoạt")');
    await page.reload();
    await page.waitForSelector('#genreList article');
    await page.click('#tab-docs');
    await page.selectOption('#catalogState', 'inactive');
    await page.waitForSelector('tr:has-text("Music ABC")');
    for (const width of [360, 390, 768, 1366]) {
      await page.setViewportSize({ width, height: 844 });
      for (const [name, ready] of [
        ['admin-dashboard', '#stats .stat'],
        ['admin-user-management', '#userList tr'],
        ['admin-catalog-config', '#genreList article'],
      ]) {
        await open(name);
        await page.waitForSelector(ready);
        const check = async () =>
          assert(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            name + width,
          );
        await check();
        if (name === 'admin-catalog-config') {
          await page.click('#tab-docs');
          await page.waitForSelector('#docList tr');
          await check();
        }
      }
    }
    console.log('Layout PASS');
    await page.goto('http://localhost/pages/admin-dashboard.html?simulate=error');
    await page.waitForSelector('[data-retry]');
    await page.goto('http://localhost/pages/admin-user-management.html?simulate=empty');
    await page.waitForSelector('#userList .state h3');
    assert.equal(await page.textContent('#userList .state h3'), 'Không tìm thấy người dùng');

    await open('login');
    await page.click('#demoAccounts button:first-child');
    await submit();
    await page.waitForURL('**/student-dashboard.html');
    await open('student-song-library');
    await page.waitForSelector('#genre option:has-text("Test Genre 2")', { state: 'attached' });
    assert.ok((await page.textContent('#level')).includes('Test Level 3'));
    assert.deepEqual(errors, []);
    console.log('Admin PASS');
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
