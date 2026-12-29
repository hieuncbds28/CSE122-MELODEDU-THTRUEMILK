# Ghi nhận sử dụng AI – MelodEdu

## SV1 – Nguyễn Công Hiếu (MSSV 2551261024)

**Công cụ:** Qoder Desktop.

**Prompt chính:** “rà soát Mốc 3 và xác định phần thiếu”, “khôi phục `db.json` và công cụ đồng bộ seed”, “kiểm thử CRUD/filter và AI-1/AI-2”, “chuẩn bị phần Mốc 4 chỉ cho SV1”.

**Phần AI hỗ trợ/sinh:** danh sách kiểm tra rà soát, mã kiểm thử `tests/milestone3.cjs`, nội dung `docs/milestone-3-report.md`, đề xuất sửa liên kết điều hướng và kịch bản quay OBS cho 6 màn hình SV1.

**Phần tự kiểm tra/sửa:** đối chiếu `db.json` với `js/seed.js`, xác nhận trang bị thiếu trước khi bỏ liên kết, chỉnh test không báo nhầm style do JavaScript tính, chạy lại toàn bộ kiểm thử, kiểm tra từng commit chỉ chứa một tệp và giới hạn phạm vi vào SV1.

**Cách kiểm thử:** `node --check` toàn bộ JavaScript; chạy `tests/auth.cjs`, `tests/admin.cjs`, `tests/public.cjs`, `tests/sv1-pages.cjs`, `tests/milestone3.cjs` bằng Chrome headless/Playwright. Các bộ đều PASS ở thời điểm bàn giao Mốc 3. Chưa xác minh micro/loa trên thiết bị thật và chưa tự quay giọng nói OBS.

## SV3 – Lê Quang Minh (bản ghi Mốc 2)

Lê Quang Minh sử dụng ChatGPT và Codex để đọc yêu cầu, chia bước, hướng dẫn viết giao diện và kiểm tra mã. Theo yêu cầu của SV3, Codex cũng trực tiếp viết và chỉnh sửa mã giao diện, bổ sung kiểm thử, thực hiện các commit, đẩy nhánh và hỗ trợ cập nhật tiến độ trên LMS.

Các phần được kiểm tra gồm giao diện dùng chung, xác thực, tài khoản, quản trị và bố cục responsive. Xem [kết quả và phạm vi kiểm thử](milestone-2-sv3.md). Kiểm thử sử dụng dữ liệu mô phỏng và trình duyệt Chrome. Chưa xác minh gửi email thật, chất lượng âm thanh trên loa hay hoạt động trên thiết bị di động thật.

Bản ghi SV3 ở trên chỉ áp dụng cho SV3. Các thành viên khác tự ghi nhận việc sử dụng AI của mình.
