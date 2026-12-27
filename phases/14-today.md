# Phase 14 — Hôm nay, tìm nhanh, nghiệm thu

DESIGN_SPEC mục 4 (phím tắt), 5.1. PLAN.md mục 3 và 8. Giao diện: [docs/DESIGN_SYSTEM.md](../docs/DESIGN_SYSTEM.md).

## Làm
- Migration: `today_pins`, `hidden_suggestions` theo PLAN.md mục 3.
- `lib/today.ts`: hàm thuần xếp thứ tự đề xuất theo bảng ưu tiên. Có test.
- `/`: Đã ghim, Đề xuất, Quy trình. Việc tự xong khi hoàn thành bước đó. Việc chưa xong chuyển sang hôm sau.
- `Ctrl K`: tìm sản phẩm, video, ý tưởng, Hook và chuyển trang.
- `npm run db:backup`: `pg_dump` ra `backups/`. `npm run db:restore <file>` hỏi trước khi ghi đè.
- `README.md`: cài đặt từ đầu, backup, restore.
- Rà lại mọi màn theo DESIGN_SYSTEM mục 7 và 10.

## Xong khi
- [ ] Đi hết một vòng: thêm sản phẩm → ý tưởng → Brief → kịch bản → đã dựng → đã đăng.
- [ ] Hoàn thành một bước → việc ghim tương ứng tự đánh dấu xong.
- [ ] Ẩn đề xuất → Hoàn tác được, và lấy lại được ở "Đã ẩn".
- [ ] Backup rồi restore vào DB trống → dữ liệu còn đủ.
- [ ] Làm được mọi việc bằng chuột và bằng bàn phím.
