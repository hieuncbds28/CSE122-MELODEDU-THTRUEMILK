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
