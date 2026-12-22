# Phase 01 — Layout & điều hướng

Tham chiếu: PLAN.md mục 4 (màn hình).

## Làm
- Layout gốc: sidebar cố định bên trái + vùng nội dung. Nền sáng, font hỗ trợ tiếng Việt.
- Sidebar 2 nhóm:
  - **WORKSPACE**: Dashboard (`/`), Sản phẩm (`/products`), Video (`/videos`), Hook Library (`/hooks`)
  - **INTELLIGENCE**: Content Ideas (`/ideas`), Cài đặt (`/settings`)
- Mục đang mở được highlight.
- Mỗi route có trang trống: tiêu đề + mô tả 1 dòng.
- Toaster (sonner) gắn ở layout để các phase sau dùng báo "Đã lưu" / lỗi.
- Trang `not-found` và `error` đơn giản.

## Không làm
Chưa đọc dữ liệu từ DB. Chưa có responsive mobile (dùng trên desktop trước).

## Xong khi
- [ ] Bấm từng mục sidebar → đúng trang, mục được highlight.
- [ ] Vào URL không tồn tại → trang not-found.
- [ ] lint / tsc pass.
