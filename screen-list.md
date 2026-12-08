# Bảng kiểm kê màn hình – MelodEdu (cse122-MELODEDU-TH TRUE MILK)

> **Thiết kế Figma:** https://www.figma.com/design/maD7HqaLSugzCYIYj6i8V1/MelodEdu-%E2%80%93-CSE122-Mockup?node-id=0-1&t=KYKT2zWuMdNkLs4s-1

Quy ước CRUD: C=Tạo, R=Đọc, U=Sửa, D=Xóa (nghiệp vụ dùng Hủy / Lưu trữ / Vô hiệu hóa). Trạng thái: Tải · Rỗng · Thành công · Lỗi · Vô hiệu hóa · Đang chờ · Bị từ chối · Hoàn thành · Đã hủy/Lưu trữ.
Người phụ trách: **SV1** = <Nguyễn Công Hiếu> · **SV2** = <Vũ Đức Mạnh> · **SV3** = <Lê Quang Minh>.

## Khách (SV1)
| Mục tiêu | Nhiệm vụ | Màn hình | Tệp | CRUD / Trạng thái | Phụ trách |
|---|---|---|---|---|---|
| Hiểu khóa học | Xem giới thiệu, 3 cấp độ, thể loại | Music Overview | visitor-music-overview.html | R (tải, rỗng, lỗi) | SV1 |
| Thử trước khi đăng ký | Nghe thử 8 nốt đầu của bài công khai, xem khuông | Song Preview | visitor-song-preview.html | R (rỗng, lỗi) | SV1 |
| Đóng góp nội dung | Gửi đề xuất bài hát/tính năng/báo lỗi | Music Feedback | visitor-music-feedback.html | C/R (thành công, lỗi) | SV1 |

## Học sinh (SV1, SV2)
| Mục tiêu | Nhiệm vụ | Màn hình | Tệp | CRUD / Trạng thái | Phụ trách |
|---|---|---|---|---|---|
| Theo dõi tiến độ | Xem điểm, chuỗi ngày luyện, bài mới, việc cần làm | Dashboard | student-dashboard.html | R | SV1 |
| Luyện đọc nốt / xướng âm | Chơi bàn phím canvas, xem ký hiệu, tập theo bài mẫu, flashcard, hát thử | Note Piano | student-note-piano.html | C/R (tải, lỗi) | SV1 |
| Tra cứu bài hát | Tìm theo thể loại, độ khó; yêu thích; nghe thử | Song Library | student-song-library.html | R (rỗng, lỗi) | SV1 |
| Luyện nghe / gõ nhịp | Làm bài nghe, gõ nhịp, nộp bài, xem nhận xét | Listening Test | student-listening-test.html | C/R/U (đang chờ, hoàn thành, bị từ chối, đã hủy) | SV2 |

## Giáo viên (SV2)
| Mục tiêu | Nhiệm vụ | Màn hình | Tệp | CRUD / Trạng thái | Phụ trách |
|---|---|---|---|---|---|
| Nắm tình hình lớp | Xem số liệu lớp, bài chờ chấm, điểm TB | Dashboard | teacher-dashboard.html | R | SV2 |
| Dựng bài giảng nhạc lý | Soạn bài về nốt, quãng, nhịp kèm nốt minh họa | Theory Manage | teacher-theory-manage.html | C/R/U/D (nháp, xuất bản, lưu trữ) | SV2 |
| Quản lý thư viện bài hát | Thêm/sửa/xóa bài hát + bản nhạc | Song Manage | teacher-song-manage.html | C/R/U/D (hoạt động, vô hiệu hóa, lưu trữ) | SV2 |
| Ra đề luyện nghe | Tạo đề, sinh câu hỏi từ nốt | Exam Manage | teacher-exam-manage.html | C/R/U/D (nháp, xuất bản, lưu trữ) | SV2 |
| Chấm và phản hồi | Chấm điểm, nhận xét cao độ/nhịp, từ chối bài | Listening Grading | teacher-listening-grading.html | R/U (đang chờ, hoàn thành, bị từ chối) | SV2 |
| Đánh giá cả lớp | Xem mức đạt chuẩn cao độ/nhịp, xuất CSV | Class Analysis | teacher-class-analysis.html | R | SV2 |

## Quản trị viên (SV3)
| Mục tiêu | Nhiệm vụ | Màn hình | Tệp | CRUD / Trạng thái | Phụ trách |
|---|---|---|---|---|---|
| Giám sát hệ thống | Xem số liệu, duyệt giáo viên, xử lý góp ý | Dashboard | admin-dashboard.html | R/U | SV3 |
| Quản lý tài khoản, lớp | Tạo/sửa/vô hiệu hóa/xóa tài khoản, gán lớp | User Management | admin-user-management.html | C/R/U/D (hoạt động, chờ, vô hiệu hóa, lưu trữ) | SV3 |
| Cấu hình thư viện | Thể loại, cấp độ, tài liệu | Catalog Config | admin-catalog-config.html | R/U (+C/D thể loại, tài liệu; vô hiệu hóa) | SV3 |

## Màn hình dùng chung
| Tệp | Chức năng | Phụ trách |
|---|---|---|
| index.html | Trang chủ, thử bàn phím | SV3 |
| login.html · register.html · forgot-password.html | Xác thực (mô phỏng) | SV3 |
| profile.html · settings.html · notifications.html | Hồ sơ, cài đặt, thông báo | SV3 |
| 403.html · 404.html | Trang lỗi | SV3 |

**Thành phần chung:** css/style.css, css/responsive.css, js/main.js, api.js, audio.js, staff.js, piano.js, charts.js · dữ liệu: db.json.
