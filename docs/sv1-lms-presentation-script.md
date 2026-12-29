# Kịch bản trình chiếu LMS Mốc 4 – SV1 Nguyễn Công Hiếu

## 1. Thông tin bàn giao

- Sinh viên: Nguyễn Công Hiếu.
- MSSV: 2551261024.
- Vai trò trong nhóm: SV1.
- Phạm vi được trình bày: 3 màn hình Khách và 3 màn hình Học sinh.
- Định dạng khuyến nghị: một video tổng 10–11 phút. Nếu giảng viên yêu cầu tách, cắt thành 6 video 60–90 giây theo mục 7.
- Repository: https://github.com/hieuncbds28/CSE122-MELODEDU-THTRUEMILK
- Figma: https://www.figma.com/design/maD7HqaLSugzCYIYj6i8V1/MelodEdu-%E2%80%93-CSE122-Mockup?node-id=0-1&t=KYKT2zWuMdNkLs4s-1

LMS yêu cầu mỗi sinh viên giới thiệu họ tên, MSSV, nhóm, trang phụ trách; xây dựng hoàn chỉnh trang từ đầu đến cuối; giải thích mã nguồn; video có mặt sinh viên và lời giới thiệu. Kịch bản dưới đây bao phủ toàn bộ các ý đó, đồng thời chỉ giới thiệu phần thực sự thuộc SV1.

## 2. Chuẩn bị trước khi quay

### 2.1. Chuẩn bị mã nguồn và dữ liệu

1. Mở repository tại nhánh `feature/sv1-milestone4` hoặc nhánh đã được tích hợp vào `dev`.
2. Mở `index.html` bằng Chrome/Edge. Nếu dùng JSON Server, chạy `npx json-server db.json --port 3000` rồi chọn JSON Server trong Cài đặt.
3. Vào Cài đặt và chọn Đặt lại dữ liệu mẫu để dashboard có dữ liệu ổn định.
4. Chuẩn bị cửa sổ đăng nhập Khách và cửa sổ đăng nhập Học sinh riêng.
5. Tài khoản Học sinh dùng để quay: `han.student@melodedu.vn`, mật khẩu `hs123456`.
6. Mở sẵn VS Code tại thư mục gốc repository.
7. Mở Figma ở chế độ xem và đặt tên vùng hiển thị trong Layers theo đúng màn hình đang nói. File hiện chỉ cung cấp liên kết gốc `node-id=0-1`; không tự đặt thêm node ID khi chưa xác nhận trên Figma.

### 2.2. Chuẩn bị OBS

- Độ phân giải: 1920×1080.
- Tốc độ: 30 fps.
- Định dạng quay: MKV để tránh mất file nếu OBS dừng đột ngột; remux sang MP4 sau khi quay.
- Âm thanh: mic thu rõ, không lẫn tiếng loa; dùng headphone nếu có thể.
- Bố cục màn hình: camera mặt nhỏ ở góc, trình duyệt chiếm vùng chính, VS Code hoặc Figma chuyển đổi theo từng phần.
- Không hiển thị email, mật khẩu hoặc thông báo cá nhân ngoài tài khoản demo.

### 2.3. Dữ liệu demo nên dùng

- Thể loại: Nhạc thiếu nhi, Dân ca, Pop, Cổ điển, Bài tập kỹ thuật.
- Cấp độ: Cơ bản, Trung cấp, Nâng cao.
- Bài hát công khai: Ngôi sao lấp lánh; Niềm vui (Ode to Joy); Cừu non của Mary; Thang âm Đô trưởng; Giai điệu ngũ cung (minh họa).
- Đề nghe: Nghe nốt đơn; Xác định quãng 2–8; Luyện nhịp 4/4; Giai điệu đi lên hay xuống?

## 3. Bố cục video tổng

| Thời gian | Nội dung | Hình ảnh chính |
|---|---|---|
| 00:00–00:45 | Giới thiệu sinh viên, nhóm, phạm vi SV1 | Mặt sinh viên + slide thông tin |
| 00:45–01:15 | Kiến trúc chung và cách chia vai trò | Sơ đồ HTML/CSS/JS/Mock API |
| 01:15–02:35 | Trang tổng quan khóa học âm nhạc | Figma + web + code |
| 02:35–03:55 | Trang nghe thử bài hát | Figma + web + Web Audio/Canvas |
| 03:55–05:05 | Trang góp ý bài hát/bản nhạc | Form + validation + API |
| 05:05–06:25 | Dashboard học sinh | Thống kê + biểu đồ + deep link |
| 06:25–08:35 | Bàn phím nốt nhạc và AI-1 | Piano + khuông nhạc + micro |
| 08:35–09:45 | Thư viện bài hát | Tìm kiếm + lọc + yêu thích |
| 09:45–10:30 | Kiểm thử, commit và kết luận | Terminal + GitHub + lời kết |

## 4. Nội dung slide cần chuẩn bị

### Slide 1 – Giới thiệu

- MelodEdu – Hệ thống hỗ trợ giảng dạy và học tập môn Âm nhạc.
- Sinh viên: Nguyễn Công Hiếu.
- MSSV: 2551261024.
- Nhóm: CSE122-MELODEDU-THTRUEMILK.
- Phần trình bày: 3 màn hình Khách và 3 màn hình Học sinh.

### Slide 2 – Kiến trúc phần mềm

- HTML: cấu trúc trang và các vùng nội dung.
- CSS: design system, biến màu, thẻ, bố cục responsive.
- JavaScript: tương tác, xử lý trạng thái, lọc dữ liệu, âm thanh và Canvas.
- Mock API: LocalStorage hoặc JSON Server.
- Dữ liệu mẫu: 13 bảng trong `db.json`, đồng bộ sang `js/seed.js`.

### Slide 3 – Phạm vi SV1

- Khách: tổng quan khóa học, nghe thử bài hát, góp ý.
- Học sinh: dashboard, bàn phím nốt nhạc, thư viện bài hát.
- Tính năng nổi bật: Canvas, Web Audio, khuông nhạc, flashcard, AI-1 nhận diện cao độ.
- Không trình bày trang Luyện nghe của SV2 và trang Giáo viên/Quản trị/Dùng chung của SV2–SV3.

### Slide 4 – Trang tổng quan khóa học

- Mục tiêu: giúp khách hiểu lộ trình 3 cấp độ trước khi đăng ký.
- Nội dung: số liệu, cấp độ, thể loại, kỹ năng sẽ học.
- Dữ liệu: `songs`, `lessons`, `listeningExams`, `levels`, `genres`.
- Trạng thái: tải, rỗng, lỗi.

### Slide 5 – Trang nghe thử bài hát

- Mục tiêu: khách nghe 8 nốt đầu và nhìn nốt trên khuông nhạc.
- Chức năng: tìm kiếm, lọc thể loại, chọn bài, phát, dừng.
- Công nghệ: Canvas, Web Audio, Mock API.
- Điểm nhấn: giới hạn 8 nốt và đồng bộ nốt đang phát.

### Slide 6 – Trang góp ý

- Mục tiêu: tiếp nhận đề xuất bài hát, đề xuất tính năng, báo lỗi.
- Chức năng: validation, đếm ký tự, tạo bản ghi, thông báo quản trị.
- CRUD: Create và Read.
- Trạng thái biên: gửi form trống, email sai, nội dung quá ngắn.

### Slide 7 – Dashboard học sinh

- Mục tiêu: theo dõi tiến độ và việc cần làm.
- Nội dung: điểm trung bình, chuỗi ngày luyện, bài chờ chấm, thông báo, biểu đồ điểm, flashcard, bài giảng mới, đề gợi ý, bài đã nộp.
- Điểm nhấn: deep link `?tab=mine` và `?tab=cards`.

### Slide 8 – Bàn phím nốt nhạc và AI-1

- Cách 1: bàn phím Canvas và khuông nhạc.
- Cách 3: bài mẫu có phát, bước tiếp, tập chơi theo.
- Cách 4: flashcard.
- AI-1: nhận diện cao độ qua micro, chuyển tần số sang nốt và cent.
- Công nghệ: Canvas 2D, Web Audio, autocorrelation, LocalStorage.

### Slide 9 – Thư viện bài hát

- Mục tiêu: tra cứu và luyện bài trong thư viện.
- Chức năng: tìm kiếm, lọc thể loại, lọc độ khó, sắp xếp, yêu thích, nghe thử, tập chơi.
- Dữ liệu: `songs`, `genres`, `levels`, `sheetNotes`.
- Trạng thái biên: không có kết quả và nút Xóa bộ lọc.

### Slide 10 – Kiểm thử và bàn giao

- Kiểm tra điều hướng và quyền truy cập.
- Kiểm tra Khách/Học sinh, deep link, trạng thái Lỗi/Rỗng.
- Kiểm tra Mốc 3: CRUD, persistence, AI-1, AI-2.
- Commit gốc của SV1 và hướng dẫn quay OBS.
- Giới hạn: dữ liệu mô phỏng, micro cần HTTPS/localhost, chưa xác minh loa/micro thiết bị thật.

## 5. Kịch bản nói chi tiết

### 5.1. Mở đầu – 00:00 đến 01:15

**Hình ảnh:** mặt sinh viên, sau đó chuyển Slide 1 và Slide 2.

**Lời nói:**

“Xin chào thầy cô và các bạn. Em là Nguyễn Công Hiếu, MSSV 2551261024, thành viên SV1 của nhóm MelodEdu. Trong phần trình bày hôm nay, em sẽ giới thiệu sáu trang do em phụ trách, gồm ba trang dành cho khách và ba trang dành cho học sinh.

Dự án được xây dựng bằng HTML, CSS và JavaScript thuần. HTML quyết định cấu trúc trang; CSS sử dụng biến màu và các component dùng chung; JavaScript xử lý tương tác, trạng thái dữ liệu, âm thanh và Canvas. Dữ liệu được truy cập qua Mock API, lưu trong LocalStorage khi mở trực tiếp hoặc qua JSON Server khi chạy máy chủ.

Em sẽ trình bày theo trình tự: mục tiêu của trang, thiết kế Figma, cấu trúc HTML, CSS, JavaScript xử lý, thao tác demo và kết quả kiểm thử.”

**Code có thể chỉ nhanh:**

- `css/style.css:9–35`: biến màu và design token.
- `js/api.js:41–52`: đọc và lưu dữ liệu LocalStorage.
- `js/main.js:276–286`: mẫu xử lý tải/rỗng/lỗi.

### 5.2. Trang tổng quan khóa học – 01:15 đến 02:35

**Slide:** Slide 4.

**Figma cần chỉ:** vùng tiêu đề Khóa Âm nhạc MelodEdu, khu vực Lộ trình 3 cấp độ, khu vực Thể loại trong thư viện và các thẻ Bạn sẽ học được gì.

**Thao tác web:** mở `pages/visitor-music-overview.html` khi chưa đăng nhập; chỉ tiêu đề; cuộn tới số liệu, 3 cấp độ và thể loại.

**Lời nói:**

“Trang đầu tiên là Giới thiệu khóa học âm nhạc dành cho khách. Mục tiêu là giúp người chưa có tài khoản hiểu lộ trình học gồm ba cấp độ: Cơ bản, Trung cấp và Nâng cao.

Ở phần HTML, em dùng thẻ main và các section để phân chia nội dung. Phần số liệu, cấp độ và thể loại là các vùng rỗng có id riêng, sau đó JavaScript sẽ đổ dữ liệu vào.

Phần CSS dùng lớp hero cho banner, grid và grid-cards cho bố cục thẻ. Các màu như tím chủ đạo và cam nhấn được khai báo bằng biến trong style.css, giúp toàn hệ thống giữ màu nhất quán và dễ đổi giao diện.

JavaScript gọi song song API.list cho bài hát, bài giảng, đề nghe, cấp độ và thể loại. Từ dữ liệu nhận được, trang tính số lượng và hiển thị thẻ. Em cũng dùng App.load để có trạng thái đang tải, rỗng và lỗi thay vì để trang trắng.

Kết quả là khách có thể nắm được cấu trúc khóa học trước khi quyết định đăng ký.”

**Code cần chỉ:**

- `pages/visitor-music-overview.html:11–22`: bố cục các section.
- `js/modules/visitor-overview.js:3–8`: lấy số liệu từ `songs`, `lessons`, `listeningExams`.
- `js/modules/visitor-overview.js:10–14`: đọc `levels`, đếm bài giảng/bài hát theo cấp độ.
- `js/modules/visitor-overview.js:16–18`: đọc `genres` và xử lý rỗng.
- `css/style.css:159–160`: `.grid` và `.grid-cards`.
- `css/style.css:272–278`: `.hero` và `.section`.

**Kết quả cần nhìn thấy:** số liệu hiển thị; đủ ba thẻ cấp độ; đủ năm thể loại; không lỗi Console.

**Trạng thái biên:** mở `?simulate=empty` để chỉ trạng thái chưa có dữ liệu; giải thích rằng `App.load` đã xử lý.

**Bằng chứng commit:** `b6dac32` – `feat(visitor): trang tổng quan âm nhạc và nghe thử bài hát công khai`.

### 5.3. Trang nghe thử bài hát – 02:35 đến 03:55

**Slide:** Slide 5.

**Figma cần chỉ:** khu vực khuông nhạc, tiêu đề bài hát, nút Nghe thử, nút Dừng và thanh tìm kiếm.

**Thao tác web:** mở `pages/visitor-song-preview.html`; chọn Ngôi sao lấp lánh; bấm Nghe thử; chỉ nốt sáng trên khuông; bấm Dừng; nhập từ khóa không tồn tại để chỉ trạng thái rỗng.

**Lời nói:**

“Trang thứ hai là Nghe thử bài hát dành cho khách. Khách không cần đăng nhập nhưng chỉ nghe tám nốt đầu của bài hát công khai.

Ở HTML, em tạo vùng khuông nhạc bằng Canvas, nút phát và dừng, ô tìm kiếm và bộ lọc thể loại. JavaScript tải ba nguồn dữ liệu: bài hát công khai, thể loại và bản nhạc.

Khi người dùng chọn bài, đoạn notes.slice(0, 8) giới hạn đúng tám nốt đầu. Hàm Staff.draw vẽ khuông nhạc, còn App.playOnStaff kết hợp Web Audio với việc tô sáng nốt đang phát.

Âm thanh không dùng tệp mp3 mà được tổng hợp bằng OscillatorNode và GainNode. Nhờ đó dự án không phụ thuộc vào tài nguyên âm thanh bên ngoài.

Nếu tìm kiếm không có kết quả, trang hiển thị thông báo Không tìm thấy bài hát thay vì để danh sách trống. Đây là một trạng thái biên em đã kiểm tra.”

**Code cần chỉ:**

- `pages/visitor-song-preview.html:13–19`: khuông nhạc, nút và bộ lọc.
- `js/modules/visitor-preview.js:8–21`: chọn bài, giới hạn 8 nốt, phát/dừng.
- `js/modules/visitor-preview.js:23–31`: tìm kiếm, lọc và trạng thái rỗng.
- `js/modules/visitor-preview.js:34–41`: nạp `songs`, `genres`, `sheetNotes`.
- `js/main.js:312–319`: `App.playOnStaff` đồng bộ nốt với khuông.
- `js/audio.js:54–83`: `playNote` dùng Oscillator/Gain.
- `js/audio.js:91–120`: `playSequence` tính thời lượng theo BPM.
- `js/staff.js:64–147`: vẽ khuông nhạc và tô nốt.
- `css/style.css:287`: `.staff-canvas`.

**Kết quả cần nhìn thấy:** bài hát được chọn; có âm thanh; nốt hiện tại đổi màu; nút Dừng hoạt động; từ khóa sai hiện trạng thái rỗng.

**Bằng chứng commit:** `b6dac32` – cùng commit gốc với trang tổng quan.

### 5.4. Trang góp ý – 03:55 đến 05:05

**Slide:** Slide 6.

**Figma cần chỉ:** form Gửi góp ý và khu vực Góp ý gần đây.

**Thao tác web:** mở `pages/visitor-music-feedback.html`; bấm Gửi góp ý khi form trống; chỉ lỗi từng ô; điền tên, email demo, chọn Đề xuất tính năng, nhập nội dung; gửi; chỉ thông báo thành công và danh sách góp ý mới.

**Lời nói:**

“Trang thứ ba là Góp ý bài hát hoặc bản nhạc. Trang thể hiện hai thao tác của CRUD là Create và Read.

Ở phía HTML, form gồm họ tên, email, loại góp ý, tên bài hát và nội dung. Mỗi ô có span field-error để hiển thị lỗi riêng. Nội dung có bộ đếm tối đa 500 ký tự.

Khi bấm Gửi, JavaScript gọi App.checkForm với các quy tắc bắt buộc, độ dài tối thiểu, tối đa và kiểm tra email. Nếu dữ liệu không hợp lệ, trình duyệt sẽ focus vào ô lỗi đầu tiên và không gọi API.

Khi dữ liệu hợp lệ, API.create tạo bản ghi feedbacks với trạng thái new, đồng thời tạo thông báo cho quản trị. Sau khi lưu, form được reset, thông báo thành công xuất hiện và danh sách góp ý gần đây được tải lại.

Em đã kiểm tra trường hợp gửi form trống và trường hợp gửi hợp lệ để chứng minh cả validation lẫn thao tác ghi dữ liệu.”

**Code cần chỉ:**

- `pages/visitor-music-feedback.html:14–22`: form và danh sách góp ý.
- `js/modules/visitor-feedback.js:11–14`: đếm ký tự, ẩn/hiện tên bài hát.
- `js/modules/visitor-feedback.js:16–24`: nhận submit và rules validation.
- `js/modules/visitor-feedback.js:25–30`: tạo feedback, thông báo quản trị, tải lại danh sách.
- `js/main.js:186–215`: `App.checkForm`.
- `js/api.js:219–235`: `API.create` tạo ID/timestamp và lưu dữ liệu.
- `css/style.css:139–144`: trạng thái lỗi và `.form-grid`.

**Kết quả cần nhìn thấy:** lỗi đỏ ở từng ô; sau khi điền đúng, có alert thành công; góp ý mới xuất hiện trong danh sách.

**Bằng chứng commit:** `3126b64` – `feat(visitor): biểu mẫu gửi góp ý và danh sách góp ý gần đây`.

### 5.5. Dashboard học sinh – 05:05 đến 06:25

**Slide:** Slide 7.

**Figma cần chỉ:** bốn thẻ thống kê, biểu đồ điểm, thẻ ôn nhanh, bài giảng mới, đề nghe gợi ý và bảng bài đã nộp.

**Thao tác web:** đăng nhập `han.student@melodedu.vn`; mở `pages/student-dashboard.html`; chỉ lời chào, điểm trung bình, chuỗi ngày, bài chờ chấm; bấm Ôn thêm để chỉ `?tab=cards`; bấm Xem tất cả ở bài đã nộp để chỉ `?tab=mine`.

**Lời nói:**

“Sau ba trang dành cho khách, em chuyển sang phần học sinh. Dashboard giúp học sinh nhìn thấy tiến độ và việc cần làm ngay trên một màn hình.

JavaScript lấy bài nộp của đúng học sinh đang đăng nhập, các đề đã đăng, bài giảng mới, flashcard và thông báo chưa đọc. Từ đó trang tính điểm trung bình, số bài chờ chấm, chuỗi ngày luyện tập và số thông báo mới.

Biểu đồ điểm được vẽ bằng Canvas, không dùng thư viện ngoài. Nếu chưa có bài được chấm, trang hiển thị thông báo Chưa có bài nào được chấm thay vì vẽ biểu đồ rỗng.

Một điểm em chú ý là deep link. Nút Ôn thêm giữ tab cards, còn nút Xem tất cả giữ tab mine. Nhờ vậy học sinh đi tới đúng nội dung cần tiếp tục thay vì phải tìm lại từ đầu.

Ở màn hình điện thoại, bảng bài đã nộp được chuyển thành thẻ bằng CSS responsive để tránh tràn ngang.”

**Code cần chỉ:**

- `pages/student-dashboard.html:11–22`: vai trò student, thống kê, biểu đồ, các khối nội dung và deep link.
- `js/modules/student-dashboard.js:2–4`: lấy user và năm nguồn dữ liệu.
- `js/modules/student-dashboard.js:6–12`: tính thống kê.
- `js/modules/student-dashboard.js:14–18`: biểu đồ và trạng thái chưa có điểm.
- `js/modules/student-dashboard.js:20–27`: flashcard, bài giảng và đề gợi ý.
- `js/modules/student-dashboard.js:28–30`: bài nộp gần đây.
- `js/charts.js:20–45`: vẽ biểu đồ cột.
- `css/responsive.css:43–49`: bảng chuyển thành thẻ ở màn hình nhỏ.

**Kết quả cần nhìn thấy:** lời chào Phạm Gia Hân hoặc Hân; dữ liệu thống kê; biểu đồ hoặc trạng thái chưa có điểm; URL deep link đúng.

**Bằng chứng commit:** `d319fd9` – `feat(student): dashboard tiến độ luyện tập và flashcard ôn nhanh`.

### 5.6. Bàn phím nốt nhạc và AI-1 – 06:25 đến 08:35

**Slide:** Slide 8.

**Figma cần chỉ:** khuông nhạc, bàn phím Canvas, thanh chọn âm sắc và bốn tab Chơi tự do, Bài nhạc mẫu, Flashcard, Hát thử.

**Thao tác web:**

1. Mở `pages/student-note-piano.html`.
2. Bấm ba hoặc bốn phím; chỉ tên nốt, tần số và nốt trên khuông.
3. Mở Bài nhạc mẫu; bấm Bước tiếp; chỉ nốt được tô sáng và thanh tiến độ.
4. Bấm Tập chơi theo; bấm đúng gợi ý để chỉ phản hồi.
5. Mở Flashcard; lật thẻ và bấm Nghe.
6. Mở Hát thử; chỉ nốt mục tiêu, nút Bắt đầu hát và vùng phản hồi. Nếu micro hoạt động, hát thử; nếu không, chỉ trạng thái lỗi, Thử lại và Dùng thủ công.

**Lời nói:**

“Đây là trang em dành nhiều thời gian nhất vì tập trung các yêu cầu tương tác âm nhạc và phần AI mở rộng.

Ở chế độ Chơi tự do, bàn phím được vẽ bằng Canvas. Khi bấm phím, PianoKeyboard nhận diện nốt từ vị trí chuột hoặc bàn phím máy tính, gọi MelodAudio.playNote để phát âm thanh, cập nhật tên nốt và tần số, rồi vẽ nốt mới lên khuông nhạc. Lịch sử giữ tối đa mười sáu nốt gần nhất.

Ở Bài nhạc mẫu, nút Bước tiếp sẽ phát một nốt, tô sáng đúng vị trí trên khuông và cập nhật thanh tiến độ. Chế độ Tập chơi theo so sánh nốt người dùng bấm với nốt yêu cầu, trả về đúng, sai và hướng cần điều chỉnh.

Phần Flashcard cho phép lật thẻ, nghe nốt và đánh dấu đã nhớ. Trạng thái đã nhớ được lưu riêng theo từng học sinh.

Phần Hát thử là AI-1. Dự án vốn đã có phần mở rộng này nên em giữ lại và đưa vào kiểm thử. JavaScript mở micro bằng getUserMedia, đọc dữ liệu âm thanh bằng AnalyserNode, dùng thuật toán tự tương quan để ước lượng tần số, sau đó chuyển tần số sang nốt và độ lệch cent.

Nếu lệch không quá 25 cent, hệ thống báo Rất chuẩn. Nếu lệch lớn hơn, hệ thống gợi ý hạ hoặc nâng giọng. Nếu trình duyệt không cho dùng micro, trang vẫn có nút Thử lại và chế độ Dùng thủ công để người học nghe nốt chuẩn và tự hát theo.

AI-1 chạy cục bộ theo quy tắc, không gửi dữ liệu micro ra dịch vụ bên ngoài.”

**Code cần chỉ theo thứ tự:**

- `pages/student-note-piano.html:14–19`: khuông nhạc và bàn phím.
- `pages/student-note-piano.html:20–35`: bốn tab và các panel.
- `js/modules/student-piano.js:21–33`: khởi tạo PianoKeyboard, phát nốt, cập nhật khuông và lịch sử.
- `js/modules/student-piano.js:35–43`: lưu giai điệu bằng `API.create('sheetNotes')`.
- `js/modules/student-piano.js:64–104`: tải bản nhạc, phát cả bài và bước tiếp.
- `js/modules/student-piano.js:107–127`: tập chơi theo và phản hồi đúng/sai.
- `js/modules/student-piano.js:129–163`: flashcard.
- `js/modules/student-piano.js:165–190`: AI-1, tính cent và xử lý lỗi micro.
- `js/piano.js:43–49`: Canvas theo độ phân giải thiết bị.
- `js/piano.js:65–95`: vẽ phím trắng/phím đen và nhãn.
- `js/piano.js:103–138`: bấm, thả, flash màu và phím tắt.
- `js/audio.js:54–83`: tổng hợp âm thanh bằng Web Audio.
- `js/audio.js:196–214`: `autoCorrelate`.
- `js/audio.js:216–239`: `freqToNote`, `listenPitch`, `getUserMedia`.
- `css/style.css:287–316`: khuông nhạc, piano, flashcard và đồng hồ cent.

**Kết quả cần nhìn thấy:** bàn phím phát âm thanh; nốt xuất hiện trên khuông; bài mẫu có tiến độ; tập chơi có phản hồi; flashcard lật được; AI-1 có trạng thái rõ ràng.

**Bằng chứng commit:** `03b2f9b` – `feat(student): bàn phím nốt nhạc, khuông nhạc và chế độ tập theo bài mẫu`.

### 5.7. Thư viện bài hát – 08:35 đến 09:45

**Slide:** Slide 9.

**Figma cần chỉ:** thanh tìm kiếm, bộ lọc thể loại, bộ lọc độ khó, nút chỉ bài yêu thích và thẻ bài hát.

**Thao tác web:** mở `pages/student-song-library.html`; tìm Ngôi sao; chọn thể loại Nhạc thiếu nhi; chọn độ khó Cơ bản; bấm yêu thích; bấm Nghe thử; nhập từ khóa không tồn tại; bấm Xóa bộ lọc.

**Lời nói:**

“Trang cuối cùng là Thư viện bài hát dành cho học sinh. Trang hỗ trợ tìm kiếm theo tên, tác giả và mô tả; lọc theo thể loại, độ khó và bài yêu thích; sắp xếp theo tên, lượt nghe hoặc độ khó.

Dữ liệu được nạp từ bốn bảng: songs, genres, levels và sheetNotes. Trang chỉ giữ bài có thể loại hợp lệ và có bản nhạc để nghe hoặc tập chơi.

Khi người dùng thay đổi bộ lọc, hàm draw lọc và sắp xếp lại danh sách, đồng thời cập nhật dòng Hiển thị bao nhiêu trên tổng số bài. Nút yêu thích lưu danh sách ID vào LocalStorage theo từng học sinh.

Khi bấm Nghe thử, JavaScript phát chuỗi nốt bằng Web Audio và cập nhật lượt nghe qua API.update. Nút Tập chơi mở trang bàn phím với tham số sheet để tải đúng bản nhạc.

Nếu không có kết quả, trang hiển thị Không có bài hát phù hợp và nút Xóa bộ lọc. Em dùng trạng thái này để kiểm tra khả năng phục hồi của giao diện.”

**Code cần chỉ:**

- `pages/student-song-library.html:14–20`: tìm kiếm, bộ lọc và vùng kết quả.
- `js/modules/student-library.js:3–7`: khóa yêu thích theo user và trạng thái phát.
- `js/modules/student-library.js:9–15`: lọc, sắp xếp, cập nhật số kết quả và trạng thái rỗng.
- `js/modules/student-library.js:16–23`: thẻ bài hát và nút yêu thích.
- `js/modules/student-library.js:24–30`: nghe thử và cập nhật lượt nghe.
- `js/modules/student-library.js:33–43`: nạp dữ liệu và gắn sự kiện.
- `css/style.css:171–178`: `.toolbar`, `.item-card`, `.actions`.

**Kết quả cần nhìn thấy:** số kết quả thay đổi; thẻ được lọc; tim yêu thích đổi trạng thái; có âm thanh; từ khóa sai hiện trạng thái rỗng; Xóa bộ lọc khôi phục danh sách.

**Bằng chứng commit:** `5c7ba50` – `feat(student): thư viện bài hát với lọc thể loại và yêu thích`.

### 5.8. Kiểm thử và kết – 09:45 đến 10:30

**Hình ảnh:** terminal, GitHub, sau đó quay lại mặt sinh viên.

**Lời nói:**

“Sau khi hoàn thành giao diện và chức năng, em đã kiểm tra các trang SV1 ở kích thước desktop và mobile, kiểm tra liên kết điều hướng, quyền truy cập, deep link và trạng thái rỗng cùng lỗi.

Bộ kiểm thử sv1-pages xác nhận các trang Khách mở được không cần đăng nhập, trang Học sinh chặn đúng quyền, liên kết tab cards và tab mine giữ đúng tham số, không có CSS inline và không tràn ngang.

Ngoài ra, bộ milestone3 kiểm tra dữ liệu mẫu, CRUD, lưu dữ liệu sau khi tải lại và AI-1 chuyển đúng A4 bằng 440 Hz. Các bộ kiểm thử đã PASS ở thời điểm bàn giao Mốc 3.

Phần còn lại cần lưu ý là dữ liệu hiện là mô phỏng, micro cần HTTPS hoặc localhost, và chất lượng âm thanh vẫn cần kiểm tra thêm trên thiết bị thật.

Em xin kết thúc phần trình bày. Em sẵn sàng trả lời câu hỏi của thầy cô và các bạn. Xin cảm ơn.”

**Code/bằng chứng có thể chỉ:**

- `tests/sv1-pages.cjs`: kiểm tra Khách/Học sinh, deep link, trạng thái và điều hướng.
- `tests/milestone3.cjs`: kiểm tra CRUD, persistence và AI.
- `docs/ai-usage-report.md`: ghi nhận sử dụng AI của SV1.
- `docs/sv1-obs-recording-guide.md`: hướng dẫn quay và bàn giao video.

## 6. Bảng tổng hợp dòng code nên mở sẵn

| Màn hình | HTML | JavaScript chính | CSS/Công nghệ |
|---|---|---|---|
| Tổng quan khóa học | `pages/visitor-music-overview.html:11–22` | `js/modules/visitor-overview.js:3–18` | `css/style.css:159–160`, `272–278` |
| Nghe thử bài hát | `pages/visitor-song-preview.html:13–19` | `js/modules/visitor-preview.js:8–41` | `js/audio.js:54–120`; `js/staff.js:64–147` |
| Góp ý | `pages/visitor-music-feedback.html:14–22` | `js/modules/visitor-feedback.js:16–30` | `js/main.js:186–215`; `css/style.css:139–144` |
| Dashboard | `pages/student-dashboard.html:11–22` | `js/modules/student-dashboard.js:2–30` | `js/charts.js:20–45`; `css/responsive.css:43–49` |
| Bàn phím và AI-1 | `pages/student-note-piano.html:14–35` | `js/modules/student-piano.js:21–190` | `js/piano.js:43–138`; `js/audio.js:54–83`, `196–239` |
| Thư viện bài hát | `pages/student-song-library.html:14–20` | `js/modules/student-library.js:9–43` | `css/style.css:171–178` |

## 7. Nếu phải tách thành 6 video

| STT | Tên file | Đoạn thời gian tương ứng | Thời lượng gợi ý |
|---|---|---|---|
| 01 | `SV1-01-visitor-music-overview.mp4` | 01:15–02:35 | 60–90 giây |
| 02 | `SV1-02-visitor-song-preview.mp4` | 02:35–03:55 | 60–90 giây |
| 03 | `SV1-03-visitor-music-feedback.mp4` | 03:55–05:05 | 60–90 giây |
| 04 | `SV1-04-student-dashboard.mp4` | 05:05–06:25 | 60–90 giây |
| 05 | `SV1-05-student-note-piano.mp4` | 06:25–08:35 | 90–150 giây |
| 06 | `SV1-06-student-song-library.mp4` | 08:35–09:45 | 60–90 giây |

Khi cắt, mỗi video cần thêm câu mở đầu: “Em là Nguyễn Công Hiếu, MSSV 2551261024. Video này giới thiệu trang...” và câu kết: “Em đã kiểm thử...; mã nguồn nằm trong repository.”

## 8. Những việc SV1 cần làm

### Bước 1 – Tạo slide

1. Tạo PowerPoint hoặc Google Slides khoảng 10 slide theo mục 4.
2. Mỗi slide chỉ giữ tối đa 5–6 dòng; dùng ảnh chụp Figma và web thay vì chữ dài.
3. Slide mã nguồn chỉ chụp 5–10 dòng đã liệt kê; dùng phông chữ lớn và tô sáng dòng trọng tâm.
4. Không đưa mật khẩu thật vào slide.

### Bước 2 – Quay video tổng

1. Quay phần giới thiệu có mặt và giọng nói.
2. Quay theo đúng thứ tự sáu màn hình.
3. Với mỗi màn hình, hiện lần lượt: Figma, web, HTML, CSS, JavaScript, kết quả.
4. Đọc lời nói trong mục 5; không cần học thuộc từng chữ, nhưng phải nhắc đúng tên hàm, bảng dữ liệu và kết quả.
5. Xem lại toàn bộ video; sửa đoạn bị cắt tiếng, mờ chữ hoặc lộ thông tin cá nhân.

### Bước 3 – Lưu và đặt tên

1. Remux MKV sang MP4.
2. Nếu quay một video tổng, đặt tên `SV1-NguyenCongHieu-M4-full-walkthrough.mp4`.
3. Nếu tách, dùng đúng sáu tên ở mục 7.
4. Không đặt tên có dấu tiếng Việt hoặc khoảng trắn.

### Bước 4 – Commit từng file

```powershell
git switch feature/sv1-milestone4
git pull origin feature/sv1-milestone4
git status
```

Ví dụ với video đầu tiên:

```powershell
git add videos/SV1-01-visitor-music-overview.mp4
git commit -m "docs(video): add SV1 visitor overview walkthrough"
git push origin feature/sv1-milestone4
```

Lặp lại cho từng video, mỗi commit chỉ chứa một video. Nếu GitHub từ chối tệp lớn:

1. Upload MP4 lên OneDrive hoặc Google Drive.
2. Đặt quyền truy cập công cho thư mục.
3. Tạo `videos/README.md` chứa sáu link công khai.
4. Commit `videos/README.md` riêng.

### Bước 5 – Tạo thư mục bàn giao

Tạo thư mục chia sẻ tên `MelodEdu-M4-SV1-NguyenCongHieu`, gồm:

- Sáu video MP4 hoặc video tổng.
- Ảnh chụp các commit chứa video.
- Tùy chọn: bản PDF của slide và tài liệu này.
- Kiểm tra link bằng cửa sổ ẩn danh trước khi nộp.

### Bước 6 – Khai báo LMS

1. Mở mục Hoàn thành và khai báo BTL.
2. Dán link Demo công khai do SV3 cung cấp vào ô Trang demo đã triển khai.
3. Dán link thư mục video SV1 vào nội dung khai báo.
4. Nội dung khai báo có thể dùng:

“Em là Nguyễn Công Hiếu, MSSV 2551261024, SV1. Em phụ trách ba màn hình Khách gồm Tổng quan khóa học, Nghe thử bài hát, Góp ý bài hát/bản nhạc và ba màn hình Học sinh gồm Dashboard, Bàn phím nốt nhạc với AI-1, Thư viện bài hát. Video trình bày và hướng dẫn mã nguồn của em nằm tại: [dán link thư mục video]. Demo công khai của nhóm nằm tại: [dán link Demo].”

5. Bấm Lưu liên kết.
6. Kiểm tra trạng thái khai báo của NGUYEN CONG HIU chuyển từ Chưa báo cáo sang Đã báo cáo.

## 9. Checklist chấm điểm cao

- [ ] Có nói rõ họ tên, MSSV và nhóm.
- [ ] Có mặt sinh viên và giọng nói rõ.
- [ ] Nói rõ trang mình phụ trách và tránh chiếm công của SV2/SV3.
- [ ] Có chỉ frame Figma tương ứng.
- [ ] Có chỉ đúng dòng HTML tạo bố cục.
- [ ] Có chỉ đúng class CSS hoặc design token.
- [ ] Có chỉ đúng hàm JavaScript và bảng dữ liệu.
- [ ] Có thao tác thật, không chỉ đọc slide.
- [ ] Có kết quả nhìn thấy được sau thao tác.
- [ ] Có ít nhất một trạng thái biên: rỗng, lỗi, không có kết quả hoặc không cấp quyền micro.
- [ ] Có giải thích vì sao dùng Canvas/Web Audio/Mock API.
- [ ] Có dẫn chứng commit và kiểm thử.
- [ ] Video đặt đúng tên, có link công khai và mở được bằng tài khoản khác.
- [ ] Đã điền cả link Demo và link video trên LMS.
- [ ] Đã kiểm tra trạng thái khai báo là Đã báo cáo.
