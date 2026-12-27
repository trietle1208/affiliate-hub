# Phase 09 — Hook

PLAN.md mục 3 (`hooks`). DESIGN_SPEC mục 5.6. Giao diện: [docs/DESIGN_SYSTEM.md](../docs/DESIGN_SYSTEM.md).

## Làm
- `HOOK_TYPES` trong `lib/schemas.ts`, kèm nhãn tiếng Việt: curiosity, problem, benefit, comparison, storytelling, social_proof, demonstration, shock, before_after.
- `/hooks`: bảng gom nhóm theo loại: nội dung, danh mục, dùng khi, video nguồn, yêu thích, Copy.
- Tìm, lọc theo loại, danh mục, yêu thích.
- Thêm, sửa, xóa Hook. Bảng video có phần Hook đã lưu.
- Nút "Dùng cho ý tưởng mới" làm ở phase 11.

## Xong khi
- [ ] Thêm Hook từ video → hiện trong `/hooks` với đúng video nguồn.
- [ ] Lọc, gom nhóm, Copy, yêu thích chạy đúng.
- [ ] Xóa video nguồn → Hook vẫn còn.
