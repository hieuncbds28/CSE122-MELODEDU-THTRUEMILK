const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const TABLES = [
  'users', 'classes', 'genres', 'levels', 'documents', 'sheetNotes', 'songs',
  'lessons', 'listeningExams', 'submissions', 'flashcards', 'notifications', 'feedbacks'
];

async function run() {
  const db = JSON.parse(fs.readFileSync('db.json', 'utf8'));
  const seedSource = fs.readFileSync('js/seed.js', 'utf8');
  const seed = JSON.parse(seedSource.slice(seedSource.indexOf('{'), seedSource.lastIndexOf(';')));
  assert.deepEqual(seed, db, 'db.json và js/seed.js không khớp');
  assert.deepEqual(Object.keys(db), TABLES, 'Thiếu hoặc thừa bảng dữ liệu mẫu');
  console.log('Seed data PASS');

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage();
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
    await page.evaluate(() => {
      Settings.set({ latency: 0 });
      API.resetData();
    });
    const api = await page.evaluate(async () => {
      const songs = await API.list('songs', { q: 'sao', _sort: 'title', _order: 'asc' });
      const filtered = await API.list('songs', { genreId: 2, status: 'active' });
      const created = await API.create('feedbacks', {
        name: 'M3 Test', email: 'm3@example.test', type: 'feature',
        songTitle: '', message: 'Kiểm thử CRUD Mốc 3', status: 'new'
      });
      const updated = await API.update('feedbacks', created.id, { status: 'done' });
      const fetched = await API.get('feedbacks', created.id);
      return { songs, filtered, created, updated, fetched };
    });
    assert.ok(api.songs.length > 0, 'Tìm kiếm bài hát không trả kết quả');
    assert.deepEqual(api.songs.map(x => x.title), api.songs.map(x => x.title).slice().sort(), 'Sắp xếp bài hát sai');
    assert.ok(api.filtered.every(x => x.genreId === 2 && x.status === 'active'), 'Bộ lọc bài hát sai');
    assert.equal(api.created.id > 0, true, 'Không tạo được ID');
    assert.equal(api.updated.status, 'done', 'Cập nhật CRUD sai');
    assert.equal(api.fetched.id, api.created.id, 'Đọc CRUD sai');

    await open('login');
    const persisted = await page.evaluate(async id => (await API.list('feedbacks', { q: 'M3 Test' }))[0], api.created.id);
    assert.equal(persisted.id, api.created.id, 'Dữ liệu không tồn tại sau khi tải lại');
    const removed = await page.evaluate(async id => API.remove('feedbacks', id), api.created.id);
    assert.equal(removed, true, 'Xóa CRUD sai');
    console.log('CRUD, filter, sort and persistence PASS');

    await open('login', '?simulate=empty');
    assert.deepEqual(await page.evaluate(() => API.list('users')), [], 'Trạng thái rỗng sai');
    await open('login', '?simulate=error');
    const apiError = await page.evaluate(async () => {
      try { await API.list('users'); return ''; } catch (error) { return error.message; }
    });
    assert.match(apiError, /mô phỏng lỗi mạng/, 'Trạng thái lỗi API sai');
    console.log('API states PASS');

    await open('login', '?demo=teacher');
    await page.click('button[type=submit]:visible');
    await page.waitForURL('**/teacher-dashboard.html');
    const pitch = await page.evaluate(() => ({
      note: MelodAudio.freqToNote(440),
      frequency: MelodAudio.freq('A4'),
      solfege: MelodAudio.SOLFEGE.C
    }));
    assert.equal(pitch.note.note, 'A4', 'AI-1 chuyển tần số sang nốt sai');
    assert.ok(Math.abs(pitch.frequency - 440) < 0.001, 'AI-1 tính tần số A4 sai');
    assert.equal(pitch.solfege, 'Đô', 'Bảng solfege sai');
    console.log('AI-1 pitch helpers PASS');

    await open('teacher-exam-manage');
    await page.waitForSelector('#list tbody tr');
    await page.fill('#aiNotes', 'C4 E4 G4');
    await page.selectOption('#aiKind', 'pitch');
    await page.fill('#aiBpm', '90');
    await page.click('#aiGenBtn');
    await page.waitForFunction(() => document.querySelectorAll('#aiResult .q-card').length === 3);
    assert.equal(await page.locator('#aiResult .is-correct').count(), 3, 'AI-2 thiếu đáp án');
    assert.equal(await page.locator('#aiResult .explain').count(), 3, 'AI-2 thiếu lời giải');
    await page.click('#aiSaveExamBtn');
    await page.waitForSelector('form[id^="mf"]');
    await page.fill('form [name="title"]', 'Đề M3 AI-2');
    await page.click('button[form]');
    await page.waitForSelector('#list tr:has-text("Đề M3 AI-2")');
    const exam = await page.evaluate(async () => (await API.list('listeningExams', { q: 'Đề M3 AI-2' }))[0]);
    assert.equal(exam.questions.length, 3, 'AI-2 không lưu được câu hỏi');
    assert.equal(exam.durationMin, 8, 'Thông tin đề lưu sai');
    console.log('AI-2 generation and save PASS');

    assert.deepEqual(errors, [], 'Lỗi JavaScript: ' + errors.join(' | '));
  } finally {
    await browser.close();
  }
}

run().then(() => console.log('MILESTONE 3: ALL PASS')).catch(error => {
  console.error('MILESTONE 3: FAIL — ' + error.message);
  process.exitCode = 1;
});
