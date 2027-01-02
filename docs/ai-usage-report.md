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

### SV3 · Mốc 3 và Mốc 4

**Công cụ.** ChatGPT và Codex hỗ trợ lập trình, kiểm tra mã, chuẩn bị lời thoại và tài liệu.

**Prompt chính đã gửi cho AI** (tóm tắt)

- Hoàn thiện các tác vụ SV3-14 đến SV3-18, kiểm tra phân quyền và dữ liệu quản trị.
- Chia kịch bản Dashboard thành sáu phần, giải thích từng đoạn HTML, CSS và JavaScript, chỉ rõ dòng sai khi tự viết lại.
- Rà soát bản phát hành, bổ sung phân công và hướng dẫn chạy, đối chiếu các đường dẫn demo.

**Phần AI thực hiện.** Codex hỗ trợ viết và sửa mã xác thực, Dashboard và kiểm thử. ChatGPT và Codex soạn lời dẫn, giải thích cách lấy dữ liệu, vẽ biểu đồ, nhận sự kiện và xử lý góp ý. Codex hỗ trợ Git, ghép video, cân âm và biên tập tài liệu.

**Phần sinh viên thực hiện.** SV3 chọn trang Tổng quan quản trị, tự gõ lại HTML và JavaScript khi quay, trình bày luồng xử lý, sửa tiêu đề thành “Tổng quan quản trị học nhạc” và tạo commit trên máy. Bản chuẩn bị phát hành giữ tiêu đề này và dùng JavaScript của dev. Bản gõ lại còn dùng phép gán trong điều kiện lọc thể loại và tên tập dữ liệu số ít ở một số lời gọi API.

**Kiểm chứng.** Kiểm tra cú pháp JavaScript bằng Node.js. Chạy các bộ kiểm thử trong [hướng dẫn](../tests/README.md) và `tests/sv3-api.cjs`. Bài quản trị đối chiếu số tài khoản sau duyệt, trạng thái góp ý khi tải lại và quyền truy cập. Lần đầu hết thời gian chờ lớp Test 7C, lần chạy lại đạt mà không thay mã. Các kiểm thử trình duyệt dùng Chrome với dữ liệu thử cô lập.

## SV2 · Vũ Đức Mạnh

[Báo cáo Mốc 3](milestone-3-report.md) ghi nhận phần Mock API, dữ liệu, nghiệp vụ giáo viên và chấm bài. Chưa có xác nhận của SV2 về việc sử dụng AI khi lập trình, prompt, phần mã được sinh và phần tự sửa.
