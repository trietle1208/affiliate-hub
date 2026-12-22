# Phase 07 — Hook Library

Tham chiếu: PLAN.md mục 3 (`hooks`), mục 4 (`/hooks`).

## Làm
- Hằng số `HOOK_TYPES` trong `lib/schemas.ts`: curiosity, problem, benefit, comparison, storytelling, social_proof, demonstration, shock (kèm nhãn tiếng Việt).
- Trang `/hooks`: bảng — nội dung Hook, loại, category, video nguồn (link sang video), ngữ cảnh, sao yêu thích.
  - Tìm theo nội dung; lọc theo loại, category, chỉ yêu thích; nút gom nhóm theo loại.
  - Nút Copy (copy nội dung Hook), bật/tắt yêu thích ngay trên dòng.
- Thêm/sửa/xóa Hook thủ công (dialog): nội dung bắt buộc, loại, category, chọn video nguồn (không bắt buộc), ngữ cảnh.
- Trang `/videos/[id]`: khối nhỏ "Hooks từ video này" + nút thêm Hook với video nguồn điền sẵn.

## Xong khi
- [ ] Thêm Hook từ trang video → hiện trong `/hooks` với video nguồn đúng.
- [ ] Lọc, gom nhóm, copy, yêu thích hoạt động.
- [ ] Xóa video nguồn → Hook vẫn còn, cột video nguồn trống.
