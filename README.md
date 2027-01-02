# MelodEdu – Hệ thống hỗ trợ giảng dạy & học tập môn Âm nhạc
Bài tập lớn CSE122 – Phát triển ứng dụng Web cơ bản · Frontend thuần HTML/CSS/JavaScript, dữ liệu qua mock API.

[Demo công khai](https://hieuncbds28.github.io/CSE122-MELODEDU-THTRUEMILK/) · [GitHub](https://github.com/hieuncbds28/CSE122-MELODEDU-THTRUEMILK) · [Figma](https://www.figma.com/design/maD7HqaLSugzCYIYj6i8V1/MelodEdu-%E2%80%93-CSE122-Mockup?node-id=0-1) · [Báo cáo AI](docs/ai-usage-report.md)

## Phân công thành viên

| Thành viên | Phần việc |
|---|---|
| SV1 · Nguyễn Công Hiếu | Trang khách và học sinh, giao diện dùng chung, responsive, luyện nhạc |
| SV2 · Vũ Đức Mạnh | Trang học sinh và giáo viên, chấm bài, Mock API và dữ liệu mẫu |
| SV3 · Lê Quang Minh | Quản trị, xác thực, điều hướng, tích hợp bố cục và kiểm thử phát hành |

Xem [bảng phân công](team-assignment.md) và [danh sách màn hình](screen-list.md).

## 1. Chạy sản phẩm

1. Mở Demo công khai, chọn **Đăng nhập** rồi dùng tài khoản ở mục 2. Bản demo mặc định dùng LocalStorage của trình duyệt.
2. Để thử Dashboard, đăng nhập bằng tài khoản quản trị, đối chiếu số người dùng với biểu đồ, duyệt một giáo viên đang chờ rồi tải lại. Số giáo viên và tổng tài khoản hoạt động đều tăng một. Dùng cửa sổ riêng tư mới để thử với dữ liệu ban đầu.
3. Để chạy trên máy, tải ZIP của nhánh main và giải nén toàn bộ. Nếu có Node.js, mở terminal tại thư mục chứa index.html, chạy `npx serve .` rồi mở địa chỉ localhost được in ra.

Mở `index.html` bằng Chrome/Edge/Firefox (nhấp đúp). Âm thanh cần một lần bấm chuột trước khi phát (quy định của trình duyệt).
Nếu muốn dùng JSON Server thật: `npx json-server db.json --port 3000` → vào **Cài đặt → Nguồn dữ liệu → JSON Server**.
Sửa `db.json` xong chạy `node tools/build-seed.js` rồi **Cài đặt → Đặt lại dữ liệu mẫu**.

## 2. Tài khoản demo
| Vai trò | Email | Mật khẩu |
|---|---|---|
| Học sinh | han.student@melodedu.vn | hs123456 |
| Giáo viên | ha.teacher@melodedu.vn | gv123456 |
| Quản trị | admin@melodedu.vn | admin123 |
Ngô Hải Đăng (dang.teacher@…) đang **chờ duyệt** – dùng để thử luồng duyệt tài khoản.

## 3. Cấu trúc
```
index.html            trang chủ (khách)
pages/                24 trang còn lại (xem screen-list.md)
css/style.css         token + component · css/responsive.css: 3 điểm ngắt 1100/900/640
js/main.js            layout theo vai trò, modal, form + validate, trạng thái tải/rỗng/lỗi, toast
js/api.js             mock API (list/get/create/update/remove) + giả lập lỗi/rỗng/chậm
js/audio.js           Web Audio: tần số, âm sắc, phát chuỗi, metronome, nhận diện cao độ
js/staff.js, piano.js, charts.js   khuông nhạc, bàn phím, biểu đồ – vẽ bằng Canvas
js/modules/*.js       mỗi trang một mô-đun
db.json, js/seed.js   dữ liệu mẫu (13 users, 10 songs, 5 đề nghe, 15 bài nộp, 27 flashcard…)
docs/ design/ tools/  tài liệu, mockup, công cụ build + kiểm thử
```

## 4. Đối chiếu yêu cầu
| Yêu cầu đề bài | Đã làm |
|---|---|
| 4 vai trò, ≥ 3 màn hình/vai trò | Khách 3, Học sinh 4, Giáo viên 6, Quản trị 3, dùng chung 9 |
| CRUD / trạng thái nghiệp vụ | lessons, songs+sheetNotes, listeningExams, submissions (pending→graded/rejected/canceled), users, classes, genres, levels, documents, feedbacks |
| Cách 1 Bàn phím canvas + ký hiệu | student-note-piano → tab *Chơi tự do* |
| Cách 2 Bài nghe cao độ có phản hồi | student-listening-test → tab *Bài nghe* |
| Cách 3 Khuông hiện nốt từng bước | student-note-piano → tab *Bài nhạc mẫu* (phát / bước tiếp / tập chơi theo) |
| Cách 4 Flashcard | student-note-piano → tab *Flashcard* |
| Cách 5 Timer gõ nhịp | student-listening-test → tab *Luyện nhịp* + câu gõ nhịp trong đề |
| AI-1 tùy chọn | tab *Hát thử*: nhận diện cao độ qua micro, báo lệch (cent); có trạng thái lỗi + Thử lại / Dùng thủ công |
| AI-2 tùy chọn (theo quy tắc) | teacher-exam-manage: sinh câu hỏi/đáp án/giải thích từ nốt nhập vào |
| Search/filter/validation | mọi trang danh sách; mọi biểu mẫu có thông báo lỗi từng ô |
| Trạng thái tải/rỗng/lỗi | `App.load` + `?simulate=error|empty|slow` hoặc *Cài đặt → Mô phỏng API* |
| Responsive, tối/sáng, a11y | sidebar trượt, bảng→thẻ, skip-link, aria, focus rõ, `prefers-reduced-motion` |

## 5. Thay đổi mẫu để luyện “làm lại được” (5–10 phút)
1. Đổi màu chủ đạo: `css/style.css` → `--primary`.
2. Thêm bộ lọc “Độ khó” cho trang quản lý bài hát: copy `<select id="genre">` ở `teacher-song-manage.html`, thêm `#level`, lọc thêm ở hàm `draw()` trong `teacher-songs.js`.
3. Đổi bảng thành thẻ: dùng `.grid.grid-cards` + `.card` như `teacher-theory.js`.
4. Thêm trường vào form: thêm một phần tử vào mảng `fields()` (kèm `required/validate`) rồi gửi trong `onSubmit`.
5. Thêm 1 nốt vào bài mẫu: sửa `sheetNotes` trong `db.json` → `node tools/build-seed.js` → *Đặt lại dữ liệu mẫu*.
6. Đổi nhịp mặc định của metronome: `value="80"` của `#bpm` trong `student-listening-test.html`.

## 6. Kiểm thử
Cần Node.js, Google Chrome và `playwright-core`; xem hướng dẫn cài trong `tests/README.md`.

```powershell
$env:NODE_PATH="$env:TEMP/melodedu-auth-tests/node_modules"
node tests/auth.cjs
node tests/admin.cjs
node tests/public.cjs
node tests/sv1-pages.cjs
node tests/music-practice.cjs
node tests/sv3-api.cjs
node tests/milestone3.cjs
```

Bộ `milestone3.cjs` kiểm tra `db.json`/seed, CRUD và lưu dữ liệu sau khi tải lại, tìm kiếm/lọc/sắp xếp, trạng thái API Rỗng/Lỗi, AI-1 chuyển tần số và AI-2 sinh/lưu đề.

## 7. Giới hạn đã biết
Đăng nhập/mật khẩu chỉ là mô phỏng (mật khẩu lưu rõ trong LocalStorage) – không dùng cho hệ thống thật. Dữ liệu LocalStorage chỉ nằm trong trình duyệt hiện tại. Âm thanh tổng hợp bằng dao động (không phải mẫu đàn thật). Nhận diện cao độ cần micro và HTTPS/localhost (mở bằng file:// một số trình duyệt có thể chặn micro).

## Thiết kế
Figma: https://www.figma.com/design/maD7HqaLSugzCYIYj6i8V1/MelodEdu-%E2%80%93-CSE122-Mockup?node-id=0-1&t=KYKT2zWuMdNkLs4s-1
