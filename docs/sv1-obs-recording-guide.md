# Hướng dẫn quay OBS Mốc 4 – SV1 Nguyễn Công Hiếu

Phạm vi SV1: 3 màn hình Khách + 3 màn hình Học sinh. Không quay trang Luyện nghe thuộc SV2 và không quay trang Quản trị/Dùng chung thuộc SV3.

## 1. Chuẩn bị chung

- OBS Studio: 1920×1080, 30 fps, định dạng MKV khi quay; xuất/remux thành MP4 sau khi quay.
- Micro: kiểm tra mic, nói rõ, giữ khoảng cách 15–20 cm, giảm tiếng ồn.
- Chrome: đăng nhập sẵn tài khoản Học sinh `han.student@melodedu.vn` / `hs123456`; dùng cửa sổ riêng, ẩn thông báo cá nhân.
- Mỗi video 30–45 giây, có mặt hoặc chỉ tay/minh họa theo yêu cầu môn học; nếu không hiện mặt, ghi rõ lý do và bổ sung slide giới thiệu.
- Dùng dữ liệu mẫu, không ghi email/mật khẩu thật ngoài tài khoản demo.
- Figma: https://www.figma.com/design/maD7HqaLSugzCYIYj6i8V1/MelodEdu-%E2%80%93-CSE122-Mockup?node-id=0-1&t=KYKT2zWuMdNkLs4s-1

Khung giọng nói mỗi video:

1. **0–4 giây:** “Xin chào, em là Nguyễn Công Hiếu, MSSV 2551261024. Video này giới thiệu màn hình …”
2. **4–10 giây:** chỉ frame Figma và nói bố cục/chức năng chính.
3. **10–25 giây:** thao tác thật trên web, nói tên HTML/CSS/JS tham gia.
4. **25–35 giây:** chỉ kết quả/dữ liệu mô phỏng và một trạng thái biên nếu có.
5. **35–40 giây:** “Em đã kiểm thử …; mã nguồn và bản ghi AI nằm trong repository.” Hiện commit SV1 liên quan.

## 2. Danh sách video SV1

| STT | Tệp bắt buộc | Trang | Mô-đun JS |
|---|---|---|---|
| 01 | `SV1-01-visitor-music-overview.mp4` | `pages/visitor-music-overview.html` | `js/modules/visitor-overview.js` |
| 02 | `SV1-02-visitor-song-preview.mp4` | `pages/visitor-song-preview.html` | `js/modules/visitor-preview.js` |
| 03 | `SV1-03-visitor-music-feedback.mp4` | `pages/visitor-music-feedback.html` | `js/modules/visitor-feedback.js` |
| 04 | `SV1-04-student-dashboard.mp4` | `pages/student-dashboard.html` | `js/modules/student-dashboard.js` |
| 05 | `SV1-05-student-note-piano.mp4` | `pages/student-note-piano.html` | `js/modules/student-piano.js` |
| 06 | `SV1-06-student-song-library.mp4` | `pages/student-song-library.html` | `js/modules/student-library.js` |

## 3. Kịch bản chi tiết

### SV1-01 – Visitor Music Overview

- **Figma:** chỉ vùng tiêu đề, 3 cấp độ, thể loại và thẻ khóa học.
- **HTML/CSS:** `visitor-music-overview.html`, lớp `.grid`, `.card`, token màu trong `css/style.css`.
- **Demo:** mở trang Khách không đăng nhập → cuộn tới 3 cấp độ → chọn một thể loại → chỉ kết quả lọc.
- **JS/API:** `visitor-overview.js` đọc `genres`, `levels`, `songs` qua `API.list`; chỉ trạng thái tải/rỗng nếu thời gian cho phép.
- **Giọng nói:** “Trang này giúp khách hiểu cấu trúc khóa học trước khi đăng ký; dữ liệu thể loại và cấp độ đến từ Mock API.”

### SV1-02 – Visitor Song Preview

- **Figma:** chỉ khuông nhạc, thông tin bài hát và nút nghe thử.
- **HTML/CSS:** `visitor-song-preview.html`, vùng Canvas và nút điều khiển.
- **Demo:** mở bài hát công khai → bấm nghe 8 nốt đầu → chỉ nốt sáng trên khuông → bấm dừng.
- **JS/API:** `visitor-preview.js`, `js/audio.js`, `js/staff.js`; nói rõ âm thanh tổng hợp bằng Web Audio.
- **Giọng nói:** “Khách nghe thử mà không cần tài khoản; khuông nhạc đồng bộ với chuỗi nốt đang phát.”

### SV1-03 – Visitor Music Feedback

- **Figma:** chỉ form đề xuất bài hát/tính năng/báo lỗi.
- **HTML/CSS:** `visitor-music-feedback.html`, `.form-grid`, thông báo lỗi từng ô.
- **Demo:** bấm gửi khi trống để chỉ lỗi validation → điền tên, email demo, chọn loại, nhập nội dung → gửi → chỉ thông báo thành công.
- **JS/API:** `visitor-feedback.js` gọi `API.create('feedbacks', …)`; nói dữ liệu lưu trong LocalStorage.
- **Giọng nói:** “Form kiểm tra dữ liệu đầu vào trước khi tạo bản ghi góp ý; đây là thao tác Create của CRUD.”

### SV1-04 – Student Dashboard

- **Figma:** chỉ thẻ thống kê, chuỗi ngày luyện tập, việc cần làm và bài mới.
- **HTML/CSS:** `student-dashboard.html`, `.stat`, tiến độ và bố cục responsive.
- **Demo:** đăng nhập Học sinh → chỉ điểm/chuỗi ngày/bài mới → bấm “Xem tất cả” ở bài đã nộp → chỉ URL `student-listening-test.html?tab=mine`.
- **JS/API:** `student-dashboard.js` tổng hợp `submissions`, `songs`, `flashcards`; liên kết giữ deep-link.
- **Giọng nói:** “Dashboard giúp học sinh theo dõi tiến độ và quay lại đúng bài đã nộp; dữ liệu được lấy từ Mock API.”

### SV1-05 – Student Note Piano

- **Figma:** chỉ bàn phím, khuông nhạc và nhóm tab Chơi tự do/Bài mẫu/Flashcard/Hát thử.
- **HTML/CSS:** `student-note-piano.html`, Canvas và tab có `aria-selected`.
- **Demo:** bấm vài phím → chỉ nốt trên khuông → mở Bài mẫu, bấm Phát/Bước tiếp → mở Flashcard → mở Hát thử, chỉ chế độ thủ công và trạng thái lỗi/Thử lại nếu không dùng micro.
- **JS/API:** `student-piano.js`, `js/piano.js`, `js/staff.js`, `js/audio.js`; AI-1 dùng tự tương quan và `freqToNote`.
- **Giọng nói:** “Đây là tương tác âm nhạc chính của SV1: Canvas, Web Audio, khuông nhạc, flashcard và AI-1 nhận diện cao độ khi hát.”

### SV1-06 – Student Song Library

- **Figma:** chỉ thanh tìm kiếm, bộ lọc thể loại/độ khó và thẻ bài hát.
- **HTML/CSS:** `student-song-library.html`, `.toolbar`, `.grid` và nút yêu thích.
- **Demo:** tìm một bài → lọc thể loại → chọn độ khó → bấm yêu thích → nghe thử → bỏ bộ lọc để chỉ trạng thái rỗng nếu tìm từ khóa không có kết quả.
- **JS/API:** `student-library.js` lọc dữ liệu `songs`, cập nhật yêu thích/lượt nghe qua Mock API.
- **Giọng nói:** “Thư viện hỗ trợ tìm kiếm, lọc và yêu thích; kết quả cập nhật ngay trên dữ liệu mô phỏng.”

## 4. Commit và bàn giao

1. Đặt video vào `videos/` đúng tên ở bảng trên.
2. Commit từng video, ví dụ:
   ```powershell
   git add videos/SV1-01-visitor-music-overview.mp4
   git commit -m "docs(video): add SV1 visitor overview walkthrough"
   git push origin feature/sv1-milestone4
   ```
3. Không gộp 6 video vào một commit. Nếu GitHub từ chối tệp quá lớn, giữ MP4 trong OneDrive/Google Drive và commit `videos/README.md` chứa link công khai.
4. Tạo thư mục chia sẻ `MelodEdu-M4-SV1-NguyenCongHieu`, gồm 6 MP4 và ảnh chụp commit.
5. Nộp link thư mục video cùng link Demo do SV3 chuẩn bị; cập nhật trạng thái Mốc 4 trên LMS.

## 5. Checklist trước khi nộp

- [ ] Đủ 6 video, đúng quy ước `SV1-xx-screen-name.mp4`.
- [ ] Có khung mặt/minh họa và giọng nói rõ.
- [ ] Có chỉ frame Figma và nói HTML/CSS/JS tương ứng.
- [ ] Có thao tác thật, không chỉ đọc slide.
- [ ] Có kết quả/dữ liệu mô phỏng và trạng thái biên.
- [ ] Mỗi video được commit riêng hoặc có link công khai thay thế.
- [ ] Đã kiểm tra video bằng cách xem lại toàn bộ trước khi nộp.
