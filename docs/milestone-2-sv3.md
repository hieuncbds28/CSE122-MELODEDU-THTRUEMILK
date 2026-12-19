# Mốc 2 – Lê Quang Minh (SV3)

[Pull request #4 vào dev](https://github.com/hieuncbds28/CSE122-MELODEDU-THTRUEMILK/pull/4) · [Thiết kế nhóm](../design/figma-link.txt) · [Cách chạy kiểm thử](../tests/README.md)

## Nội dung báo cáo cá nhân trên LMS

SV3 đã dựng 12 màn hình gồm trang chủ, đăng nhập, đăng ký, quên mật khẩu, hồ sơ, cài đặt, thông báo, hai trang lỗi 403 và 404 cùng ba trang quản trị. Đã kiểm tra bố cục máy tính và điện thoại, quyền truy cập, trạng thái đang tải, rỗng, thành công và lỗi trên dữ liệu mô phỏng. Đã chuyển CSS nội tuyến của các thành phần dùng chung sang css/style.css. Phần giao diện đang chờ review qua PR #4.

## Minh chứng kiểm thử ngày 19/12/2026

Chạy Chrome với Playwright trên bản ghép thử từ nhánh SV2 (a502d74, đã chứa dev 7dc80ae) và mã SV3 (6648ecb). Không thay đổi nhánh dev khi kiểm thử.

| Nhóm | Chiều rộng (px) | Kết quả |
| --- | --- | --- |
| Trang chủ, 403, 404 | 320, 390, 1280 | Không tràn ngang, về trang chủ được, nhấn A đến K hiển thị nốt cuối C5 |
| Xác thực, tài khoản | 360, 390, 768, 1366 | Đạt kiểm tra bố cục và các luồng trong auth.cjs |
| Quản trị | 360, 390, 768, 1366 | Đạt kiểm tra bố cục, phân quyền và thao tác trong admin.cjs |

Đăng nhập với tài khoản quản trị mẫu. Mở pages/admin-dashboard.html?simulate=slow để xem trạng thái tải chuyển sang số liệu. Dùng ?simulate=error để xem nút Thử lại. Mở pages/admin-user-management.html?simulate=empty để xem danh sách rỗng.

[Dashboard máy tính](screenshots/sv3-admin-desktop.png) · [Dashboard tối trên điện thoại](screenshots/sv3-admin-mobile-dark.png) · [Đàn piano trên điện thoại](screenshots/sv3-piano-mobile.png)

## Phạm vi tích hợp

Tại 7dc80ae, dev có 11/24 tệp HTML trong pages/. Ghép thử PR #4 với dev cho 17/24 tệp (70,8%). Ghép thử thêm [PR #5](https://github.com/hieuncbds28/CSE122-MELODEDU-THTRUEMILK/pull/5) cho 24/24 tệp. Trang chủ nằm ngoài pages/. Số tệp dùng để đối chiếu phạm vi, không đại diện kết quả kiểm thử của các thành viên khác. Nhóm cần đối chiếu lại dev trước khi báo cáo tiến độ chung.
