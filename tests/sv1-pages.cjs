// Kiểm thử 6 trang SV1 (Khách + Học sinh). Chạy từ thư mục gốc với Node.js, playwright-core và Chrome.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const SV1_PAGES = [
  'visitor-music-overview',
  'visitor-song-preview',
  'visitor-music-feedback',
  'student-dashboard',
  'student-note-piano',
  'student-song-library',
];

const navSource = fs.readFileSync('js/main.js', 'utf8');
for (const match of navSource.matchAll(/\{ f: '([^']+)'/g)) {
  const file = match[1];
  assert.ok(fs.existsSync(file === 'index.html' ? file : 'pages/' + file),
    'Liên kết điều hướng trỏ tới tệp không tồn tại: ' + file);
}
console.log('Navigation targets PASS');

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
    const open = (name, query = '') => page.goto('http://localhost/pages/' + name + '.html' + query);
    const checkLayout = async (name) => {
      // CSS inline tĩnh bị cấm trong HTML; giá trị động do JS tính (thanh tiến độ, vị trí kim) là hợp lệ.
      const src = fs.readFileSync('pages/' + name + '.html', 'utf8');
      assert.equal(/style="/.test(src), false, 'style=" trong HTML: ' + name);
      assert.equal(/<style/.test(src), false, 'thẻ <style> trong HTML: ' + name);
      assert.equal(await page.locator('style').count(), 0, '<style> động: ' + page.url());
      assert.ok(await page.evaluate(() =>
        document.documentElement.scrollWidth <= innerWidth), 'Tràn ngang: ' + page.url());
    };

    // 1) Trang Khách công khai, không cần đăng nhập.
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      for (const name of ['visitor-music-overview', 'visitor-song-preview', 'visitor-music-feedback']) {
        await open(name);
        await page.waitForSelector('main');
        await checkLayout(name);
      }
    }
    console.log('Visitor PASS');

    // 2) Trang Học sinh chặn quyền khi chưa đăng nhập.
    await open('student-dashboard');
    await page.waitForURL('**/login.html?next=student-dashboard.html');
    console.log('Guard PASS');

    // 3) Đăng nhập tài khoản mẫu Học sinh rồi chạy 3 trang còn lại.
    await page.click('#demoAccounts button:first-child');
    await page.click('button[type=submit]:visible');
    await page.waitForSelector('#stats .stat');
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 844 });
      for (const name of ['student-dashboard', 'student-note-piano', 'student-song-library']) {
        await open(name);
        await page.waitForSelector('main');
        await checkLayout(name);
      }
    }
    console.log('Student PASS');

    // 4) Liên kết sâu: dashboard trỏ đúng trang nộp bài và piano mở tab Flashcard.
    await open('student-dashboard');
    await page.waitForSelector('#stats .stat');
    assert.equal(await page.getAttribute('a[href*="tab=mine"]', 'href'),
      'student-listening-test.html?tab=mine');
    await open('student-note-piano', '?tab=cards');
    await page.waitForSelector('#tab-cards[aria-selected="true"]');
    console.log('Deep link PASS');

    // 5) Trạng thái Rỗng và Lỗi trên dashboard.
    await open('student-dashboard', '?simulate=error');
    await page.waitForSelector('button:has-text("Thử lại")');
    await open('student-dashboard', '?simulate=empty');
    await page.waitForSelector('main');
    await checkLayout("student-dashboard");
    console.log('States PASS');

    assert.deepEqual(errors, [], 'Lỗi Console JS: ' + errors.join(' | '));
  } finally {
    await browser.close();
  }
}

run().then(() => console.log('SV1 PAGES: ALL PASS')).catch((error) => {
  console.error('SV1 PAGES: FAIL — ' + error.message);
  process.exitCode = 1;
});
