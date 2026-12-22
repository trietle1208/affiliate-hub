# Phase 02 — Danh sách sản phẩm

Tham chiếu: PLAN.md mục 3 (bảng `products`), mục 4 (`/products`).

## Làm
- `lib/schemas.ts`: Zod schema `ProductInput` (name bắt buộc; URL hợp lệ nếu có; giá ≥ 0; commission_rate 0–100; rating 0–5; status thuộc 5 giá trị).
- `app/products/actions.ts`: `createProduct`, `updateProduct`, `deleteProduct` (có hộp xác nhận ở UI), `setProductStatus`. Sau khi ghi thì `revalidatePath`.
- Trang `/products`:
  - Bảng: ảnh nhỏ (nếu có), tên, category, giá bán, % hoa hồng, hoa hồng ước tính, điểm, trạng thái (badge màu), ngày cập nhật.
  - Tìm theo tên; lọc theo status (tab: Tất cả / Inbox / Researching / Testing / Active / Rejected) và category; sắp xếp theo điểm, % hoa hồng, giá, ngày cập nhật.
  - Trạng thái lọc/sắp xếp nằm trên URL (`?status=...&sort=...`), lọc ở phía DB.
  - Đổi trạng thái trực tiếp trên dòng (dropdown).
- **Quick Add** (dialog): tên, link sản phẩm, giá bán, % hoa hồng, category (gõ mới hoặc chọn category đã có).
- Form sửa đầy đủ (dialog hoặc trang riêng) với mọi trường của `products` trừ `score` và `image_path`.
- Định dạng tiền VND (`179.000đ`).

## Không làm
Upload ảnh sản phẩm (để sau), trang chi tiết (phase 03), chấm điểm (phase 04).

## Xong khi
- [ ] Quick Add một sản phẩm → xuất hiện trong bảng, hoa hồng ước tính tự tính đúng.
- [ ] Nhập % hoa hồng = 150 → báo lỗi, không lưu.
- [ ] Lọc, tìm, sắp xếp hoạt động và giữ nguyên khi F5.
- [ ] Đổi trạng thái trên dòng → lưu ngay, có toast.
- [ ] Xóa có hỏi xác nhận.
