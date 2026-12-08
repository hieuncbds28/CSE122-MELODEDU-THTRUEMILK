# MelodEdu – Đề xuất dự án (CSE122)

**Lĩnh vực:** Giáo dục – giảng dạy Âm nhạc (nhạc lý, xướng âm, cảm thụ).
**Sản phẩm:** Web frontend nhiều trang, 4 vai trò (Khách, Học sinh, Giáo viên, Quản trị), dữ liệu mock API.

## Vấn đề → Giải pháp
| Vấn đề | Giải pháp trong MelodEdu | Màn hình |
|---|---|---|
| P1 Khó luyện đọc nốt, gõ nhịp giữa các buổi | Bàn phím canvas + khuông hiện nốt; metronome và thử thách gõ nhịp | student-note-piano, student-listening-test |
| P2 Thư viện/bản nhạc/bài nghe rải rác | Thư viện bài hát có lọc/tìm/yêu thích; GV quản lý tập trung | student-song-library, teacher-song-manage |
| P3 GV khó chấm cao độ/nhịp cả lớp đông | Tự chấm + GV chỉnh điểm, nhận xét, từ chối; báo cáo lớp | teacher-listening-grading, teacher-class-analysis |
| P4 Không có kênh tự ôn nhạc lý | Flashcard, bài nghe có giải thích | student-note-piano, student-listening-test |

## 5 cách truyền đạt kiến thức trực quan
1. Bàn phím canvas + ký hiệu trên khuông · 2. Bài nghe cao độ có phản hồi · 3. Khuông hiện nốt từng bước (phát/bước/tập theo) · 4. Flashcard · 5. Timer gõ nhịp.
Tùy chọn AI-1 (nhận diện cao độ khi hát) làm theo quy tắc, không gửi dữ liệu ra ngoài.

## Hành trình chính
Đăng nhập → (HS) luyện/làm bài → nộp (pending) → (GV) chấm: graded / rejected → HS xem điểm, nhận xét, làm lại → (Admin) quản trị tài khoản, thể loại, cấp độ → dashboard/báo cáo.
