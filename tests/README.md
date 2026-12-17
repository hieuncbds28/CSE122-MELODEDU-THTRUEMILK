# Kiểm thử xác thực MelodEdu

Chạy từ thư mục gốc của repo trong PowerShell với Node.js và Google Chrome đã cài đặt.

```powershell
npm.cmd install --prefix "$env:TEMP/melodedu-auth-tests" playwright-core --no-audit --no-fund
$env:NODE_PATH="$env:TEMP/melodedu-auth-tests/node_modules"
node tests/auth.cjs
```

Chrome dùng phiên tạm và đọc các tệp trực tiếp từ repo qua Playwright. Không cần Five Server. Tài khoản thử nghiệm chỉ tồn tại trong phiên này.

Bộ kiểm thử kiểm tra tràn ngang ở 360, 390, 768 và 1366 px, sau đó chạy luồng xác thực ở 390 px. Kết quả đạt khi cả ba nhóm in PASS và tiến trình trả mã 0.

Khi chưa có dashboard học sinh, trang đăng nhập hiển thị thông báo thành công thay cho chuyển trang. Bộ kiểm thử không kiểm tra nội dung dashboard hay dịch vụ gửi email thật.
