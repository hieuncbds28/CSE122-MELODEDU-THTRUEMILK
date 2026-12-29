const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(5000);
    await page.route('**/*', route => {
      const path = new URL(route.request().url()).pathname.slice(1);
      if (!/^(?:[\w-]+\/)*[\w-]+\.(html|css|js|svg)$/.test(path) || !fs.existsSync(path))
        return route.fulfill({ status: 404 });
      return route.fulfill({ path });
    });
    const open = (name, query = '') => page.goto('http://localhost/pages/' + name + '.html' + query);

    await open('login');
    await page.click('#demoAccounts button:first-child');
    await page.click('button[type=submit]:visible');
    await page.waitForURL('**/student-dashboard.html');

    await open('student-listening-test', '?tab=keys');
    await page.waitForSelector('#keyPracticeList article');
    assert.ok(await page.locator('#keyPracticeList a[href*="practice=1"]').count() >= 2);
    console.log('Key practice entry PASS');

    await open('student-note-piano', '?tab=sample&sheet=1&practice=1');
    await page.waitForFunction(() => document.querySelector('#sMsg').textContent.includes('Bấm phím'));
    assert.equal(await page.inputValue('#sheetSel'), '1');
    await page.keyboard.press('1');
    assert.match(await page.textContent('#noteSub'), /C3/);
    await page.keyboard.press('Shift+1');
    assert.match(await page.textContent('#noteSub'), /C#3/);
    await page.keyboard.press('m');
    assert.match(await page.textContent('#noteSub'), /C8/);
    assert.ok(await page.evaluate(() => parseInt(getComputedStyle(document.querySelector('#piano')).minWidth, 10) >= 1800));
    console.log('Deep-link practice and extended keyboard PASS');

    await page.click('#addMelodyBtn');
    await page.fill('#f_title', 'Giai điệu test tự động');
    await page.fill('#f_notes', 'C4 D4 E4 F4 E4 D4 C4');
    await page.fill('#f_bpm', '100');
    await page.click('.modal [type=submit]');
    await page.waitForFunction(() => !document.querySelector('.modal-backdrop'));
    await page.waitForFunction(() => document.querySelector('#sheetSel').selectedOptions[0].textContent.includes('Giai điệu test tự động'));
    await page.click('#sPractice');
    for (const key of ['8', '9', '0', 'q', '0', '9', '8']) await page.keyboard.press(key);
    assert.match(await page.textContent('#sMsg'), /100\/100/);
    assert.match(await page.evaluate(() => localStorage.getItem('melodedu_key_scores_4')), /"best":100/);
    console.log('Custom melody and scoring PASS');

    await page.click('#tab-sing');
    await page.waitForFunction(() => document.querySelector('#pitchChart').width > 400);
    await page.evaluate(() => {
      const chart = document.querySelector('#pitchChart')._pitchChart;
      chart.start(MelodAudio.freq('C4'));
      [261.6, 266, 270, 268, 262].forEach(f => chart.add(f, 261.6));
      const stop = document.querySelector('#tStop');
      stop.disabled = false;
      stop.click();
    });
    assert.match(await page.textContent('#pNote'), /\/100/);
    assert.match(await page.textContent('#pResult'), /Nốt gần nhất/);
    assert.ok((await page.textContent('#pMsg')).length > 30);
    assert.ok(await page.evaluate(() => {
      const c = document.querySelector('#pitchChart');
      const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      for (let i = 3; i < data.length; i += 4) if (data[i]) return true;
      return false;
    }));
    console.log('Pitch chart and feedback PASS');

    const sourceFiles = ['js/audio.js', 'pages/settings.html', 'pages/student-note-piano.html'];
    sourceFiles.forEach(file => assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /flute|sáo/i));
    assert.deepEqual(errors, [], 'Lỗi Console JS: ' + errors.join(' | '));
    console.log('MUSIC PRACTICE: ALL PASS');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error('MUSIC PRACTICE: FAIL — ' + error.message);
  process.exitCode = 1;
});
