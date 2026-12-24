# Báo cáo Mốc 3 – MelodEdu

Hạn nộp: 23:59 03/01/2027 · Nhánh tích hợp: `dev` · PR: [#10](https://github.com/hieuncbds28/CSE122-MELODEDU-THTRUEMILK/pull/10)

## 1. Kết luận rà soát

Mốc 3 đã có đủ phần JavaScript nghiệp vụ, mock API, CRUD, bộ lọc, thời gian/trạng thái và các tương tác âm nhạc. Phần thiếu thực tế trên `dev` là `db.json` và công cụ tạo `js/seed.js`; ngoài ra menu Học sinh có một liên kết tới trang chưa tồn tại. PR #10 bổ sung dữ liệu/công cụ, sửa liên kết và thêm bộ kiểm thử Mốc 3.

Dự án **đã có AI mở rộng** nên được giữ lại và đưa vào kiểm thử: AI-1 nhận diện cao độ khi hát, AI-2 sinh câu hỏi theo quy tắc. Không thêm AI mới ngoài phạm vi.

## 2. Dữ liệu và Mock API

- `db.json`: 13 bảng – `users`, `classes`, `genres`, `levels`, `documents`, `sheetNotes`, `songs`, `lessons`, `listeningExams`, `submissions`, `flashcards`, `notifications`, `feedbacks`.
- `js/seed.js`: bản sao dữ liệu để chạy trực tiếp bằng `file://`.
- `tools/build-seed.js`: tạo lại seed từ `db.json`; đã xác nhận hai tệp khớp dữ liệu.
- `js/api.js`: hỗ trợ LocalStorage và JSON Server; `list/get/create/update/remove`, tìm kiếm, lọc, sắp xếp, ID/timestamp, xuất/nhập JSON.
- Trạng thái mô phỏng: `?simulate=error`, `?simulate=empty`, `?simulate=slow`.

Chạy JSON Server:

```powershell
npx json-server db.json --port 3000
```

Sau đó vào **Cài đặt → Nguồn dữ liệu → JSON Server**. Khi sửa `db.json`, chạy `node tools/build-seed.js` rồi **Cài đặt → Đặt lại dữ liệu mẫu**.

## 3. CRUD và chức năng theo vai trò

| Vai trò | Chức năng đã có |
|---|---|
| Khách | Xem khóa học, nghe thử bài hát, gửi góp ý (`feedbacks`). |
| Học sinh | Dashboard, bàn phím Canvas/khuông nhạc, bài mẫu từng bước, flashcard, thư viện bài hát, bài nghe, gõ nhịp, nộp/hủy bài, hát thử AI-1. |
| Giáo viên | CRUD bài giảng, bài hát + bản nhạc, đề nghe; chấm điểm/nhận xét/từ chối bài; phân tích lớp và xuất CSV; AI-2 sinh câu hỏi. |
| Quản trị | Duyệt tài khoản, xử lý góp ý, CRUD người dùng/lớp, cấu hình thể loại/cấp độ/tài liệu. |
| Dùng chung | Đăng nhập/đăng ký/quên mật khẩu mô phỏng, hồ sơ, cài đặt, thông báo, trang 403/404. |

Các trạng thái nghiệp vụ đã có: tải, rỗng, lỗi, nháp, xuất bản, lưu trữ, đang chờ, hoàn thành, bị từ chối, đã hủy, vô hiệu hóa.

## 4. Tương tác âm nhạc và AI

- Bàn phím Canvas, khuông nhạc Canvas/SVG và phát nốt bằng Web Audio.
- Bài mẫu có phát/bước tiếp/tập chơi theo; metronome và timer gõ nhịp.
- Flashcard và mini-quiz nghe cao độ/quãng/trường độ.
- **AI-1**: `MelodAudio.listenPitch` dùng micro và tự tương quan; `freqToNote` chuyển tần số sang nốt/cent; có trạng thái lỗi và chế độ thủ công.
- **AI-2**: `teacher-exams.js` sinh câu hỏi, đáp án và lời giải từ chuỗi nốt; lưu được thành đề nghe.

AI chạy cục bộ theo quy tắc, không gửi dữ liệu micro ra dịch vụ ngoài.

## 5. Kiểm thử

Đã chạy với Node.js, Chrome và `playwright-core`:

| Kiểm tra | Kết quả |
|---|---|
| `node --check` toàn bộ JavaScript | PASS |
| `node tests/auth.cjs` | PASS |
| `node tests/admin.cjs` | PASS |
| `node tests/public.cjs` | PASS |
| `node tests/sv1-pages.cjs` | PASS |
| `node tests/milestone3.cjs` | PASS |

Bộ Mốc 3 xác nhận: seed đủ 13 bảng; CRUD/filter/sort; dữ liệu còn sau khi tải lại; trạng thái API Rỗng/Lỗi; AI-1 chuyển A4 = 440 Hz; AI-2 sinh đúng 3 câu hỏi, đáp án, lời giải và lưu thành đề.

## 6. Bằng chứng Git và phân công

- Nhánh: `feature/sv1-milestone3` → `dev`.
- PR [#10](https://github.com/hieuncbds28/CSE122-MELODEDU-THTRUEMILK/pull/10), đã yêu cầu SV2 review.
- Commit Mốc 3 trước báo cáo, mỗi commit một tệp:
  - `785960c` – `db.json`
  - `a358ccc` – `tools/build-seed.js`
  - `1316293` – sửa điều hướng `js/main.js`
  - `2386153` – kiểm tra liên kết `tests/sv1-pages.cjs`
  - `8c4c6dd` – bộ kiểm thử `tests/milestone3.cjs`
  - `e9d5931` – hướng dẫn kiểm thử `README.md`
  - `541b727` – hướng dẫn bộ test `tests/README.md`

Trên `dev` trước PR, cả ba thành viên đều có commit JavaScript: SV1 8, SV2 7, SV3 19. PR #10 bổ sung thêm commit JS/test cho SV1.

### Nội dung ghi nhận LMS

- **SV1 – Nguyễn Công Hiếu:** Hoàn thành TASK-04 (bàn phím/Web Audio) và TASK-06 (AI-1); kiểm thử Khách/Học sinh, CRUD/persistence và AI-1/AI-2 qua PR #10.
- **SV2 – Vũ Đức Mạnh:** Hoàn thành TASK-05 (Mock API + `db.json`); CRUD giáo viên, chấm bài và AI-2; review PR #10.
- **SV3 – Lê Quang Minh:** Tích hợp `dev`, kiểm thử đa trình duyệt/quyền truy cập, đồng bộ dữ liệu và hướng dẫn chạy; phát hành bản Preview.

## 7. Preview và giới hạn

Preview nhanh: mở `index.html` bằng Chrome/Edge/Firefox. Micro cần localhost/HTTPS; âm thanh cần một thao tác người dùng trước khi phát.

Đăng nhập/mật khẩu chỉ là mô phỏng, dữ liệu LocalStorage chỉ nằm trong trình duyệt hiện tại. Chưa xác minh chất lượng âm thanh trên loa thật, micro thiết bị thật và dịch vụ email thật.
