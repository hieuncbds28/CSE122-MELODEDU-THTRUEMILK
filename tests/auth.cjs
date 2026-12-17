// Chạy từ thư mục gốc với Node.js, playwright-core và Chrome.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');

async function run() {
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    try {
        const page = await browser.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.setDefaultTimeout(4000);
        // Phục vụ tệp trong repo, cô lập dữ liệu khỏi phiên duyệt web thật.
        await page.route('**/*', route => {
            const path = new URL(route.request().url()).pathname.slice(1);
            if (!/^(?:[\w-]+\/)*[\w-]+\.(html|css|js|svg)$/.test(path) || !fs.existsSync(path))
                return route.fulfill({ status: 404 });
            return route.fulfill({ path });
        });
        const open = name => page.goto('http://localhost/pages/' + name + '.html');
        const submit = () => page.click('button[type=submit]:visible');
        const fill = (name, value) => page.fill('#' + name, value);
        for (const width of [360, 390, 768, 1366]) {
            await page.setViewportSize({ width, height: 844 });
            for (const name of ['login', 'register', 'forgot-password']) {
                await open(name);
                await page.waitForSelector('header');
                await page.waitForSelector('footer');
                assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + width);
            }
        }
        console.log('Layout PASS');
        await page.setViewportSize({ width: 390, height: 844 });
        await open('login');
        await submit();
        await page.waitForSelector('#emailError:not(:empty)');
        await page.click('#togglePw');
        assert.equal(await page.getAttribute('#password', 'type'), 'text');
        await page.click('#togglePw');
        assert.equal(await page.getAttribute('#password', 'type'), 'password');
        await page.click('main a[href="register.html"]');
        const student = 'learner@example.test';
        async function register(role, email) {
            await fill('name', 'Test User');
            await fill('email', email);
            await fill('password', 'oldpass');
            await fill('confirm', 'oldpass');
            await page.selectOption('#role', role);
            if (role === 'student') {
                await page.waitForSelector('#classId:enabled');
                await page.selectOption('#classId', { index: 1 });
            } else assert(await page.isHidden('#classField'));
            await page.check('#agree');
            await submit();
        }
        await register('student', student);
        await page.waitForSelector('#regOk');
        await open('register');
        await register('student', student);
        await page.waitForSelector('#regErr');
        await register('teacher', 'teacher@example.test');
        await page.waitForSelector('#regOk');
        await page.click('main a[href="login.html"]');
        await fill('email', 'teacher@example.test');
        await fill('password', 'oldpass');
        await submit();
        await page.waitForSelector('#loginErr');
        console.log('Register PASS');
        await page.click('a[href="forgot-password.html"]');
        await fill('email', student);
        await submit();
        await page.waitForSelector('#code');
        const code = (await page.textContent('#fpOk')).match(/\d{6}/)[0];
        await fill('code', '000000');
        await fill('newpw', 'newpass');
        await fill('newpw2', 'different');
        await submit();
        assert.equal(await page.locator('.invalid').count(), 2);
        await fill('code', code);
        await fill('newpw2', 'newpass');
        await submit();
        await page.waitForSelector('#step2', { state: 'hidden' });
        await page.click('main a[href="login.html"]');
        await fill('email', student);
        await fill('password', 'oldpass');
        await submit();
        await page.waitForSelector('#loginErr');
        await fill('password', 'newpass');
        await submit();
        await page.waitForFunction(() => location.pathname.endsWith('student-dashboard.html') ||
            document.querySelector('#loginOk:not(.hidden)'));
        assert.deepEqual(errors, []);
        console.log('Recovery and login PASS');
    } finally {
        await browser.close();
    }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
