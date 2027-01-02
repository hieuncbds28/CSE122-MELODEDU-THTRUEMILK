# Ghi nhận sử dụng AI – MelodEdu

## SV1 – Nguyễn Công Hiếu (MSSV 2551261024)

**Công cụ:** Qoder Desktop.

**Prompt chính:** “rà soát Mốc 3 và xác định phần thiếu”, “khôi phục `db.json` và công cụ đồng bộ seed”, “kiểm thử CRUD/filter và AI-1/AI-2”, “chuẩn bị phần Mốc 4 chỉ cho SV1”.

**Phần AI hỗ trợ/sinh:** danh sách kiểm tra rà soát, mã kiểm thử `tests/milestone3.cjs`, nội dung `docs/milestone-3-report.md`, đề xuất sửa liên kết điều hướng và kịch bản quay OBS cho 6 màn hình SV1.

**Phần tự kiểm tra/sửa:** đối chiếu `db.json` với `js/seed.js`, xác nhận trang bị thiếu trước khi bỏ liên kết, chỉnh test không báo nhầm style do JavaScript tính, chạy lại toàn bộ kiểm thử, kiểm tra từng commit chỉ chứa một tệp và giới hạn phạm vi vào SV1.

**Cách kiểm thử:** `node --check` toàn bộ JavaScript; chạy `tests/auth.cjs`, `tests/admin.cjs`, `tests/public.cjs`, `tests/sv1-pages.cjs`, `tests/milestone3.cjs` bằng Chrome headless/Playwright. Các bộ đều PASS ở thời điểm bàn giao Mốc 3. Chưa xác minh micro/loa trên thiết bị thật và chưa tự quay giọng nói OBS.

## SV3 – Lê Quang Minh (MSSV 2551261055)

**Công cụ:** ChatGPT và Codex.

**Prompt chính:** “Hướng dẫn xây dựng giao diện quản trị và phân quyền”, “Hướng dẫn hoàn thiện Mốc 3”, “Đề xuất kịch bản OBS”, “Kiểm tra lỗi Dashboard và chỉ rõ dòng cần sửa” (tóm tắt).

**Phần AI hỗ trợ/sinh:** ChatGPT và Codex hỗ trợ lập kế hoạch, hướng dẫn viết và chỉnh sửa mã giao diện dùng chung, xác thực, quản lý tài khoản và Dashboard quản trị. Codex bổ sung kiểm thử và biên tập tài liệu. Kịch bản OBS do AI đề xuất có lời giải thích về cách lấy dữ liệu, vẽ biểu đồ và xử lý sự kiện.

**Phần tự kiểm tra/sửa:** SV3 tự gõ lại HTML và JavaScript của trang Tổng quan quản trị khi quay OBS, đối chiếu giao diện với bản demo, sửa tiêu đề thành “Tổng quan quản trị học nhạc” và tạo commit trên máy. Bản chuẩn bị phát hành giữ tiêu đề đã sửa và dùng JavaScript đã kiểm thử trên nhánh `dev`.

**Cách kiểm thử:** Dùng `node --check` để kiểm tra cú pháp JavaScript, chạy `tests/auth.cjs`, `tests/admin.cjs`, `tests/public.cjs` và `tests/sv3-api.cjs`. Kiểm tra phân quyền, đối chiếu số tài khoản sau khi duyệt giáo viên và xác minh trạng thái góp ý sau khi tải lại trang. Bộ kiểm thử quản trị hết thời gian chờ lớp Test 7C ở lần đầu và đạt khi chạy lại mà không sửa mã.

## SV2 · Vũ Đức Mạnh

[Báo cáo Mốc 3](milestone-3-report.md) ghi nhận phần Mock API, dữ liệu, nghiệp vụ giáo viên và chấm bài. Chưa có xác nhận của SV2 về việc sử dụng AI khi lập trình, prompt, phần mã được sinh và phần tự sửa.
