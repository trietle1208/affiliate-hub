# Phase 11 — Ý tưởng

DESIGN_SPEC mục 3, 5.2, 5.3 (cột trái và tab Brief, chưa có AI). PLAN.md mục 3 ("Thay đổi cho Ý tưởng và Kịch bản"). Giao diện: [docs/DESIGN_SYSTEM.md](../docs/DESIGN_SYSTEM.md).

## Làm
- Migration theo PLAN.md mục 3: giai đoạn, đánh dấu bỏ, nhiều video tham khảo, Brief không bắt buộc.
- `lib/ideas.ts`: hàm thuần tính nút bước tiếp theo và quy tắc chuyển giai đoạn. Có test.
- `/ideas`: Bảng gom nhóm theo giai đoạn và Kanban, dùng chung bộ lọc, nhớ kiểu xem gần nhất.
- Kéo thẻ theo bảng quy tắc ở DESIGN_SPEC 5.2, dùng kéo thả của trình duyệt, không thêm thư viện. Mỗi thẻ có menu "Chuyển giai đoạn".
- `/ideas/[id]`: tên sửa tại chỗ, thanh giai đoạn, nút chính, Bỏ, Xóa, cột chất liệu, ghi chú tự lưu, tab Brief nhập tay.
- Nối các lối vào: Thêm nhanh chữ thường, nút Tạo ý tưởng ở sản phẩm và video, "Dùng cho ý tưởng mới" ở Hook. Cột số ý tưởng ở `/products`.

## Xong khi
- [ ] Lưu Brief → tự sang giai đoạn Brief. Chuyển lùi không mất nội dung.
- [ ] Kéo thẻ sang Brief khi chưa có Brief → mở tab Brief, thẻ chưa chuyển cột.
- [ ] Bỏ rồi Khôi phục → về đúng giai đoạn cũ. Thông báo có Hoàn tác.
- [ ] Đánh dấu đã đăng → hỏi link, bỏ qua được.
