# Mốc 2 – Báo cáo nộp (hạn 23:59 20/12/2026)

## Đối chiếu yêu cầu LMS
| Yêu cầu | Tình trạng | Bằng chứng |
|---|---|---|
| ≥ 70% màn hình `pages/` + `css/style.css` + `css/responsive.css` | 25/25 trang (100%), không CSS inline tĩnh | `pages/*.html`, `index.html`; `grep -rn 'style="' pages/ index.html` → 0 |
| Trạng thái Rỗng / Đang tải / Thành công / Lỗi | Mọi màn hình dữ liệu có skeleton, empty, error + nút Thử lại, toast thành công; thử bằng `?simulate=empty` / `?simulate=error` | `js/main.js` (App.state/App.load), `docs/test-report.md` |
| HTML ngữ nghĩa, responsive, design system | `header/nav/main/section/article`, `aria-*`, `label for`; breakpoint 1100/900/640px (bảng → thẻ trên mobile); tokens + components + dark mode | `css/style.css`, `css/responsive.css`, `docs/screenshots/` (desktop 1280px, mobile 390px, chế độ tối) |
| Git chuẩn: nhánh `feature/...`, Conventional Commit | `feature/sv3-admin-and-shared-ui` (core + auth + shared UI), `feature/sv1-student-visitor` (trang Khách + Học sinh), commit `feat:/fix:/style:/test:/docs:` | lịch sử commit + Pull Request #2 |
| Bảng công việc LMS + link nhánh/PR | Cập nhật theo mục Link bên dưới | thẻ trên LMS |

## Link minh chứng
- PR SV1 → dev: https://github.com/hieuncbds28/CSE122-MELODEDU-THTRUEMILK/pull/2
- PR SV2 → dev: https://github.com/hieuncbds28/CSE122-MELODEDU-THTRUEMILK/pull/5
- Nhánh dev (sau khi merge PR): https://github.com/hieuncbds28/CSE122-MELODEDU-THTRUEMILK/tree/dev
- Figma: https://www.figma.com/design/maD7HqaLSugzCYIYj6i8V1/MelodEdu-%E2%80%93-CSE122-Mockup?node-id=0-1&t=KYKT2zWuMdNkLs4s-1

## Nội dung dán vào ô "Báo cáo tiến độ & kết quả đã làm"
Đã hoàn thiện 25/25 trang HTML chuẩn ngữ nghĩa (Khách, Học sinh, Giáo viên, Quản trị, xác thực, trang lỗi) dùng chung css/style.css (design system tokens + component) và css/responsive.css (3 breakpoint 1100/900/640px, bảng tự chuyển thành thẻ trên mobile, chế độ sáng/tối); không còn CSS inline tĩnh. Bốn trạng thái Rỗng/Đang tải/Thành công/Lỗi xử lý tập trung trong js/main.js (skeleton khi tải, empty, error + nút Thử lại, hỗ trợ ?simulate=empty/error). Quy trình Git chuẩn: làm việc trên nhánh feature/... theo từng thành viên (SV1: trang Khách + Học sinh; SV3: core + xác thực + shared UI), commit theo Conventional Commits (feat:/style:/test:/docs:), mở Pull Request vào dev. Đã chạy tự động 95/95 kiểm tra luồng nghiệp vụ bằng Playwright, kèm 14 ảnh chụp desktop/mobile/chế độ tối trong docs/screenshots. Đang làm: SV2 hoàn thiện nhóm trang Giáo viên, kiểm thử thêm Firefox/Safari và thiết bị thật. Khó khăn: chưa kiểm thử âm thanh và micro trên thiết bị thật.

**Tiến độ (%): 90** (trừ 10% cho thử nghiệm đa trình duyệt + video demo).

## Việc còn lại của nhóm
1. Merge PR #2 (và PR của SV2/SV3 khi sẵn sàng) vào `dev`.
2. SV2 tạo nhánh `feature/sv2-teacher-pages` từ `dev` (sau merge) với các trang Giáo viên + luyện nghe, mở PR vào dev.
3. Dán link nhánh/PR vào từng thẻ công việc LMS, chuyển Todo → Doing → Review → Done.
4. Dán đoạn báo cáo ở trên + link dev, bấm Nộp trước 23:59 20/12/2026.

## Phần cập nhật của SV2 (Vũ Đức Mạnh – MSV: 2551261052)
- **Nhánh làm việc:** `feature/sv2-teacher-pages` (tạo từ `dev`, tuân thủ Conventional Commits `feat(pages):`, `style(css):`, `test(sv2):`, `docs(report):`).
- **Màn hình đã hoàn thiện (7/7 trang SV2 theo `screen-list.md`):**
  1. `pages/teacher-dashboard.html` + `js/modules/teacher-dashboard.js`
  2. `pages/teacher-theory-manage.html` + `js/modules/teacher-theory.js`
  3. `pages/teacher-song-manage.html` + `js/modules/teacher-songs.js`
  4. `pages/teacher-exam-manage.html` + `js/modules/teacher-exams.js` (kèm AI-2 sinh câu hỏi theo quy tắc)
  5. `pages/teacher-listening-grading.html` + `js/modules/teacher-grading.js` (đủ trạng thái `pending`/`graded`/`rejected`/`canceled`, chỉnh điểm, nhận xét, từ chối)
  6. `pages/teacher-class-analysis.html` + `js/modules/teacher-analysis.js` (biểu đồ Canvas + xuất CSV)
  7. `pages/student-listening-test.html` + `js/modules/student-listening.js` (3 tab chuẩn a11y: Bài nghe, Luyện nhịp, Hát thử AI-1)
- **Kết quả kiểm thử phần SV2:**
  - `grep -rn 'style="' pages/ index.html` → **0** và `grep -rn '<style' pages/ index.html` → **0** (không còn CSS inline hay thẻ `<style>` nội tuyến).
  - Đường dẫn tương đối trên 7 trang SV2: **80/80 hợp lệ, 0 lỗi 404**.
  - Kiểm thử trực tiếp 7/7 trang trên trình duyệt Chromium (Desktop `1280×800`, Mobile `390×844`, Dark Mode, skeleton, `?simulate=empty`, `?simulate=error` + nút Thử lại, điều hướng chéo SV1/SV2 và chặn quyền vai trò sang `403.html`) với tài khoản demo Giáo viên (`ha.teacher@melodedu.vn`) và Học sinh (`han.student@melodedu.vn`): **7/7 trang đạt, 0 lỗi Console JS, 0 lỗi 404, 0 tràn ngang**, bảng `table.responsive` tự chuyển dạng thẻ trên mobile.
  - **Ghi chú Playwright CLI & Firefox:** Môi trường máy cá nhân SV2 chưa cài sẵn Node.js / Python Playwright và Mozilla Firefox (và repo trên `dev` hiện mới có `tests/auth.cjs` của SV3, chưa có `tools/e2e-test.py`), nên Playwright CLI và Firefox chờ chạy tổng hợp trên `dev` sau khi merge PR.
- **Ảnh chụp minh chứng SV2 (`docs/screenshots/sv2-*.png`):** 14 ảnh Desktop `1280px`, Mobile `390px` và Dark Mode.

