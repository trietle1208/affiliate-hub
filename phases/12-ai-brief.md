# Phase 12 — AI viết Brief

DESIGN_SPEC mục 5.3 (tab Brief). PLAN.md mục 5. Dùng lại `lib/ai.ts` từ phase 10. Giao diện: [docs/DESIGN_SYSTEM.md](../docs/DESIGN_SYSTEM.md).

## Làm
- `ContentBriefSchema`: đối tượng, góc bán, hướng Hook, cấu trúc (`phần`, `giây`, `nội dung`), CTA.
- `app/api/brief/route.ts`: gom sản phẩm, điểm mới nhất, ghi chú, phân tích của các video tham khảo, thiết lập AI. Trả kết quả **chưa lưu**.
- Tab Brief: Viết nháp, Viết lại nháp, sửa, Lưu Brief. Không có video nào đã phân tích thì hiện nhắc.

## Xong khi
- [ ] Có 2 video đã phân tích → Brief dùng góc bán và Hook từ các video đó.
- [ ] Hủy khi đang chạy hoặc AI lỗi → chữ đã nhập còn nguyên.
