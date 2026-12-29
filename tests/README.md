# Kiểm thử giao diện SV3 của MelodEdu

Chạy từ thư mục gốc của repo trong PowerShell với Node.js và Google Chrome đã cài đặt.

```powershell
npm.cmd install --prefix "$env:TEMP/melodedu-auth-tests" playwright-core --no-audit --no-fund
$env:NODE_PATH="$env:TEMP/melodedu-auth-tests/node_modules"
node tests/auth.cjs
node tests/admin.cjs
node tests/public.cjs
node tests/sv1-pages.cjs
node tests/music-practice.cjs
node tests/milestone3.cjs
```

Chrome dùng phiên tạm và đọc các tệp trực tiếp từ repo qua Playwright. Không cần Five Server. Tài khoản thử nghiệm chỉ tồn tại trong phiên này.

Bộ kiểm thử kiểm tra tràn ngang ở 360, 390, 768 và 1366 px cho sáu trang xác thực và tài khoản, sau đó chạy các thao tác ở 390 px. Kết quả đạt khi cả bốn nhóm in PASS và tiến trình trả mã 0.

Phần tài khoản kiểm tra tên sau khi tải lại, đổi mật khẩu với mật khẩu cũ sai và đúng, lưu chủ đề và nhạc cụ, khôi phục cài đặt, hộp thư trống, lỗi tải và trạng thái đã đọc sau khi tải lại. Kiểm tra âm thanh thực tế bằng nút Nghe thử trên thiết bị có loa.

Khi chưa có dashboard học sinh, trang đăng nhập hiển thị thông báo thành công thay cho chuyển trang. Bộ kiểm thử không kiểm tra nội dung dashboard hay dịch vụ gửi email thật.

Bộ public.cjs kiểm tra trang chủ, đàn piano, liên kết về trang chủ từ 403 và 404, chuyển giao diện tối và tải chậm trên dashboard. Chạy lại sẽ ghi đè ba ảnh sv3-*.png trong docs/screenshots. Bộ admin.cjs kiểm tra quyền truy cập, quản trị, dữ liệu trống và lỗi trên dữ liệu mô phỏng.

Bộ sv1-pages.cjs (SV1) kiểm tra ba trang Khách công khai không cần đăng nhập, chặn quyền trang Học sinh về `login.html?next=...`, không CSS inline và không tràn ngang ở 1280/390/320 px trên cả sáu trang, liên kết sâu `?tab=cards` mở đúng tab Flashcard, nút "Xem tất cả" giữ đúng tham số `?tab=mine` để trang nghe cuộn tới mục bài đã nộp, trạng thái Lỗi (nút Thử lại) cùng Rỗng qua `?simulate=`, và tất cả mục điều hướng phải trỏ tới tệp HTML tồn tại.

Bộ music-practice.cjs kiểm tra luyện phím từ “Luyện nghe & gõ nhịp”, liên kết sâu tự động bắt đầu luyện, bàn phím 36 phím trắng/25 phím đen, phím tắt phím trắng và phím đen, thêm giai điệu cá nhân, chấm điểm và lưu kỷ lục, biểu đồ Hát thử cùng góp ý, và không còn âm sắc Sáo.

Bộ milestone3.cjs kiểm tra `db.json` khớp `js/seed.js` đủ 13 bảng; CRUD, tìm kiếm, lọc, sắp xếp và dữ liệu còn nguyên sau khi tải lại; trạng thái API Rỗng/Lỗi; hàm chuyển tần số AI-1; AI-2 sinh đúng ba câu hỏi cùng đáp án/lời giải rồi lưu thành đề nghe.
