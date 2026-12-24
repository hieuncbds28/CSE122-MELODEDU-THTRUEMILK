// Chuyển db.json -> js/seed.js để trang chạy được khi mở trực tiếp bằng file:// (không cần server).
// Dùng:  node tools/build-seed.js
// Khi sửa db.json, hãy chạy lại lệnh này rồi vào Cài đặt > "Đặt lại dữ liệu mẫu" trên web.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const db = JSON.parse(fs.readFileSync(path.join(root, 'db.json'), 'utf8')); // kiểm tra JSON hợp lệ
const banner = '// AUTO-GENERATED từ db.json bằng tools/build-seed.js — đừng sửa tay.\n';
fs.writeFileSync(path.join(root, 'js', 'seed.js'), banner + 'window.MELODEDU_SEED = ' + JSON.stringify(db) + ';\n');
console.log('Đã tạo js/seed.js với các bảng:', Object.keys(db).join(', '));
