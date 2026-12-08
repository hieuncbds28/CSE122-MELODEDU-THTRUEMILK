# Phân công nhóm & bảng công việc

## Thành viên
| SV | Họ tên | MSSV | GitHub | Phụ trách chính | Trách nhiệm chéo |
|---|---|---|---|---|---|
| SV1 | <Nguyễn Công Hiếu> | <2551261024> | <hieuncbds28> | Khách + Học sinh | Giao diện dùng chung, responsive |
| SV2 | <Vũ Đức Mạnh> | <2551261052> | <vumanh240707-rgb> | Học sinh + Giáo viên | JavaScript / dữ liệu / Web Audio / mock API; review PR |
| SV3 | <Lê Quang Minh> | <2551261055> | <lequangminh2715-netizen> | Quản trị viên + tích hợp bố cục, điều hướng, dashboard | Nhất quán toàn dự án, phát hành |

## Bảng công việc (mỗi thẻ: mã, màn hình, người phụ trách, hạn, nhánh)
Cột: TỒN ĐỌNG → CẦN LÀM → ĐANG LÀM → CHỜ DUYỆT → HOÀN THÀNH.

| Mã | Công việc / màn hình | Phụ trách | Hạn | Nhánh |
|---|---|---|---|---|
| TASK-00 | Tạo repo public `cse122-MELODEDU-TH TRUE MILK`, nhánh main/dev, đẩy khung tài liệu | SV1 | 06/12/2026 | main/dev |
| TASK-01a | Mockup Figma/Canva: Khách + Học sinh | SV1 | 06/12/2026 | feature/mockup-student |
| TASK-01b | Mockup Figma/Canva: Học sinh + Giáo viên | SV2 | 06/12/2026 | feature/mockup-teacher + feature/mockup-student |
| TASK-01c | Mockup Figma/Canva: Quản trị + dùng chung + design tokens | SV3 | 06/12/2026 | feature/mockup-admin |
| TASK-02 | Dán link Figma vào design/figma-link.txt; cập nhật link repo + Figma trên LMS | SV3 | 06/12/2026 | dev |
| TASK-03 | HTML + CSS dùng chung (token, layout, responsive) | SV1 | 20/12/2026 | feature/shared-ui |
| TASK-04 | JS bàn phím nốt nhạc + Web Audio | SV1 | 20/12/2026 | feature/student-piano |
| TASK-05 | Mock API + db.json | SV2 | 03/01/2027 | feature/mock-api |
| TASK-06 | (Tùy chọn) AI-1 nhận diện cao độ | SV1 | 03/01/2027 | feature/ai-pitch |
| TASK-07 | Kiểm thử đa trình duyệt | SV3 | 15/01/2027 | dev |
| TASK-08 | Video OBS + README | cả nhóm | 15/01/2027 | docs/* |

## Quy trình Git
`task → branch → code → commit → push → PR → review → merge dev → test → merge main`
Commit theo Conventional Commit (`feat:`, `fix:`, `style:`, `refactor:`, `docs:`). Không dùng “update / done / final / fix code”. SV2 review PR của SV1/SV3; SV3 review PR của SV2.
