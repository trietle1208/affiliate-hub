# Phase 09 — Content Ideas & Brief (Claude)

Tham chiếu: PLAN.md mục 3 (`content_ideas`), mục 5 (Content Brief). Dùng lại `lib/ai.ts` từ phase 08.

## Làm
- `lib/schemas.ts`: `ContentBriefSchema` — `title`, `target_audience`, `selling_angle`, `hook_direction` (2–3 phương án Hook), `structure[]` (`section`, `seconds`, `content`), `cta`.
- `app/api/brief/route.ts` (POST): nhận `product_id` (+ tuỳ chọn danh sách `video_id`). Gom dữ liệu: thông tin sản phẩm, điểm + breakdown mới nhất, ghi chú, và phân tích mới nhất của các video đã link (mặc định lấy tất cả video đã link có phân tích). Không có video nào đã phân tích → vẫn tạo được nhưng cảnh báo "brief chỉ dựa trên thông tin sản phẩm".
- Gọi Claude như phase 08, output theo `ContentBriefSchema`, trả kết quả **chưa lưu**.
- Trang `/ideas`:
  - Danh sách ý tưởng: tiêu đề, sản phẩm, trạng thái (idea / scripted / filmed / posted / dropped), ngày tạo; lọc theo trạng thái, sản phẩm.
  - Nút "Tạo brief": chọn sản phẩm → chọn video tham khảo → Tạo → xem, sửa → Lưu (insert `content_ideas`, `source_video_id` = video đầu tiên được chọn).
  - Trang/dialog xem chi tiết brief, sửa, đổi trạng thái, nút copy toàn bộ brief dạng text.
- Lối tắt: nút "Tạo Content Idea" ở `/products/[id]` và trong khối Analyzer ở `/videos/[id]` (điền sẵn sản phẩm/video).

## Xong khi
- [ ] Sản phẩm có 2 video đã phân tích → brief nhắc tới góc bán/Hook từ các video đó.
- [ ] Sửa brief rồi lưu → hiện trong `/ideas`, đổi trạng thái được.
- [ ] Copy brief ra text đọc được (dán vào Notes/Zalo vẫn rõ ràng).
