# Affiliate Hub — Design Spec

Tài liệu này dùng để giao cho Claude Design vẽ lại giao diện, sau đó giao cho AI code.
Database và lộ trình code nằm ở [PLAN.md](../PLAN.md) và [phases/](../phases/README.md).

## 1. App làm gì

Công cụ cá nhân cho **một người** làm affiliate TikTok Shop. Người dùng tìm sản phẩm và video tham khảo, biến chúng thành kịch bản, rồi copy kịch bản sang một công cụ AI tạo video bên ngoài.

**Mục tiêu của bản thiết kế này:**
1. Mở app là biết hôm nay cần làm gì.
2. Đi từ ý tưởng đến một kịch bản tốt với ít bước nhất.
3. Xem được nhiều dữ liệu và thao tác nhanh.

**Khối lượng dự kiến mỗi tuần:** 20 sản phẩm, 30 video, 5–7 kịch bản. Đây là giả định, sẽ chỉnh sau khi dùng thật.

**Không thiết kế ở bản này:** giao diện điện thoại, đăng nhập, tạo video trong app, tự chuyển video thành chữ, theo dõi doanh thu.

## 2. Nguyên tắc

1. **Luôn chỉ ra bước tiếp theo.** Mỗi ý tưởng có đúng một nút chính, ứng với giai đoạn hiện tại.
2. **Sửa tại chỗ.** Đổi giá, hoa hồng hay trạng thái không phải mở form đầy đủ.
3. **Không mất ngữ cảnh.** Xem chi tiết sản phẩm hoặc video thì danh sách vẫn còn bên trái.
4. **AI đề xuất, người dùng quyết định.** Nội dung AI viết đều sửa được. Không hiện "điểm viral" hay dự đoán doanh số.
5. **Dày nhưng dễ đọc.** Phân cấp bằng cỡ chữ, độ đậm và khoảng cách, hạn chế thêm khung và bóng.

## 3. Quy trình chính

```
Sản phẩm ─┐
Video ────┼─→ Ý tưởng → Brief → Kịch bản → Đã dựng → Đã đăng
Ghi nhanh ┘        (bỏ được ở bất kỳ giai đoạn nào)
```

| Giai đoạn | Nghĩa | Vào giai đoạn này khi | Nút chính |
|---|---|---|---|
| Ý tưởng | Mới ghi lại | Vừa tạo | **Tạo Brief** (chưa có sản phẩm thì là **Gắn sản phẩm**) |
| Brief | Đã rõ góc bán | Lưu Brief → tự chuyển | **Viết kịch bản** |
| Kịch bản | Đã chốt, sẵn sàng dựng | Bấm **Chốt kịch bản** → tự chuyển | **Đánh dấu đã dựng** |
| Đã dựng | Có video, chưa đăng | Bấm tay | **Đánh dấu đã đăng** |
| Đã đăng | Xong | Bấm tay; app hỏi link video, bỏ qua được | Mở video (nếu có link) |

- Kịch bản đang viết dở thì ý tưởng **vẫn ở giai đoạn Brief**, nút chính đổi thành **Viết tiếp kịch bản**.
- Sửa kịch bản sau khi chốt không làm đổi giai đoạn.
- Chuyển lùi giai đoạn không xóa nội dung nào.
- **Bỏ** là một đánh dấu riêng. Khôi phục thì ý tưởng về đúng giai đoạn cũ.

## 4. Khung app

- Chỉ dành cho máy tính. Thiết kế ở khung **1440 × 900**, vẫn dùng tốt ở chiều rộng 1280.
- **Menu trái** cố định, rộng khoảng 200px:
  - Trên cùng: tên app và nút **Thêm nhanh** (hiện phím `N`)
  - Giữa, theo thứ tự công việc: **Hôm nay · Ý tưởng · Sản phẩm · Video · Hook**
  - Dưới cùng: **Cài đặt**, nút đổi nền sáng/tối
- **Đầu trang** một dòng: tên trang, số lượng, bộ lọc, nút hành động. Không có dòng mô tả dưới tiêu đề.
- **Bảng bên phải** (sản phẩm, video): rộng 480–520px, **đẩy** danh sách sang trái chứ không che. Khi mở, danh sách ẩn bớt cột phụ. Bấm dòng khác thì bảng đổi nội dung và không đóng.

### Phím tắt

| Phím | Việc |
|---|---|
| `Ctrl K` | Tìm sản phẩm, video, ý tưởng, Hook và chuyển trang |
| `N` | Thêm nhanh |
| `↑` `↓` | Chọn dòng trong danh sách |
| `Enter` | Mở dòng đang chọn |
| `Esc` | Đóng bảng bên phải hoặc hộp thoại |

Phím `N` và mũi tên không chạy khi con trỏ đang ở ô nhập. Mọi việc đều làm được bằng chuột.

## 5. Các màn hình

### 5.1 Hôm nay (`/`)

Trả lời câu hỏi "giờ làm gì tiếp?". Ba khối theo thứ tự ưu tiên:

**A. Đã ghim hôm nay**: phần nổi bật nhất.
- Mỗi dòng: việc cần làm, tên ý tưởng/sản phẩm/video, nút đi thẳng vào bước đó, nút bỏ ghim.
- Việc chưa xong tự chuyển sang hôm sau, kèm nhãn "từ hôm qua" hoặc "3 ngày".
- Việc tự đánh dấu xong khi hoàn thành bước đó. Việc xong trong ngày vẫn hiện, mờ và gạch ngang, đến hết ngày.

**B. Đề xuất**: tối đa 7 việc, còn nữa thì có "Xem thêm". Mỗi dòng có **Ghim** và **Ẩn**. Cuối khối có "Đã ẩn (n)" để lấy lại.

| Ưu tiên | Điều kiện | Tên việc | Bấm vào thì mở |
|---|---|---|---|
| 1 | Ý tưởng ở Đã dựng | Đăng video | Ý tưởng |
| 2 | Ý tưởng ở Kịch bản | Dựng video | Tab Kịch bản |
| 3 | Ý tưởng ở Brief | Viết kịch bản | Tab Kịch bản |
| 4 | Ý tưởng ở Ý tưởng | Tạo Brief | Tab Brief |
| 5 | Sản phẩm từ 75 điểm, chưa có ý tưởng | Tạo ý tưởng | Bảng sản phẩm |
| 6 | Sản phẩm chưa chấm điểm | Chấm điểm | Bảng sản phẩm, phần chấm điểm |
| 7 | Video chưa phân tích | Phân tích | Bảng video, phần phân tích |

Cùng mức ưu tiên thì việc chờ lâu hơn đứng trước. Sản phẩm đã Loại và ý tưởng đã Bỏ không được đề xuất.

**C. Quy trình**: một dải ngang gồm 5 giai đoạn kèm số lượng. Bấm vào thì mở trang Ý tưởng đã lọc sẵn.

Không có ô số tổng và biểu đồ trang trí.

### 5.2 Ý tưởng (`/ideas`)

- Hai kiểu xem dùng chung bộ lọc: **Bảng** (mặc định) và **Kanban**. App nhớ kiểu xem gần nhất.
- Bộ lọc: tìm theo tên, giai đoạn, sản phẩm, "Hiện ý tưởng đã bỏ" (mặc định tắt).
- **Bảng**: gom nhóm theo giai đoạn, thu gọn được từng nhóm. Cột: tên, sản phẩm, số video tham khảo, thời lượng, số ngày ở giai đoạn hiện tại, nút bước tiếp theo.
- **Kanban**: 5 cột. Thẻ gọn: tên, sản phẩm, số ngày ở giai đoạn.
- **Quy tắc kéo thẻ:**

| Kéo sang | Kết quả |
|---|---|
| Brief, khi chưa có Brief | Mở trang làm việc ở tab Brief, thẻ chưa chuyển cột |
| Kịch bản, khi chưa chốt kịch bản | Mở tab Kịch bản, thẻ chưa chuyển cột |
| Đã dựng, Đã đăng | Chuyển ngay; Đã đăng thì hỏi thêm link |
| Kéo lùi | Chuyển ngay, giữ nguyên nội dung |

Mỗi thẻ có menu "Chuyển giai đoạn" để làm được việc này mà không cần kéo.

### 5.3 Trang làm việc của một ý tưởng (`/ideas/[id]`)

**Màn quan trọng nhất.** Người dùng ở đây lâu nhất.

**Phía trên:** tên ý tưởng (sửa tại chỗ), thanh 5 giai đoạn, nút chính của giai đoạn, menu phụ (Bỏ, Xóa).

**Cột trái, khoảng 320px: chất liệu**
- Sản phẩm: ảnh, tên, giá, hoa hồng ước tính, điểm. Chưa có thì hiện ô chọn.
- Video tham khảo: nhiều video. Mỗi video hiện Hook, góc bán và điều rút ra từ phân tích. Video chưa phân tích có nút **Phân tích**.
- Ghi chú: tự lưu.

**Cột phải: tab Brief và tab Kịch bản**

**Tab Brief:** đối tượng, góc bán, hướng Hook, cấu trúc, CTA. AI viết nháp, người dùng sửa rồi bấm **Lưu Brief**. Nếu không có video nào đã phân tích, hiện nhắc "Brief chỉ dựa trên thông tin sản phẩm".

**Tab Kịch bản** đi theo ba bước trên cùng một trang:

1. **Chọn Hook.** AI đưa ra 3 Hook khác loại nhau, mỗi Hook có một dòng lý do. Chọn một, sửa được, hoặc tự viết. Chọn xong thì phần này thu gọn còn một dòng.
2. **Bảng cảnh.** Sáu cột:

| Cột | Ghi chú |
|---|---|
| Vai trò | Hook, Vấn đề, Giải pháp, Bằng chứng, CTA |
| Thời lượng | Giây. Tổng hiện ở cuối bảng, so với mục tiêu: `30 / 30 giây` |
| Lời thoại | Cột rộng nhất |
| Mô tả hình ảnh | |
| Chữ trên màn hình | |
| Prompt tạo video | Mặc định thu gọn 1–2 dòng, bấm để mở |

   - Sửa trực tiếp trong ô, tự lưu. Thêm, xóa, đổi thứ tự cảnh.
   - Mỗi cảnh có **Viết lại** (nhập yêu cầu, ví dụ "ngắn hơn, bớt quảng cáo") và **Copy prompt**.
   - Nếu mô tả hình ảnh đổi sau khi có prompt, prompt hiện nhãn "Cần viết lại".
   - Dòng bảng này cao theo nội dung, không áp dụng giới hạn 36–40px.
3. **Chỗ cần sửa.** Danh sách nhận xét, mỗi mục trỏ tới một cảnh, có gợi ý sửa và nút đánh dấu đã xử lý. Các ý được soát: 3 giây đầu, lời thoại dài so với thời lượng, CTA, lời hứa quá đà, từ cần tránh. **Không chấm điểm.**

**Thanh hành động của tab Kịch bản:** **Chốt kịch bản**, Copy kịch bản (dạng chữ, để gửi sang điện thoại), Copy tất cả prompt, Phiên bản.

**Phiên bản:** danh sách có thời gian và nguồn gốc (AI viết, AI viết lại cảnh 3, Lưu tay, Khôi phục). Xem được hai bản cạnh nhau, chỗ khác được tô nền. Khôi phục bản cũ sẽ tạo một phiên bản mới.

### 5.4 Sản phẩm (`/products`)

- **Bảng:** ảnh 28px, tên và shop, danh mục, giá, % hoa hồng, hoa hồng ước tính, điểm, trạng thái, số ý tưởng, cập nhật.
- Sửa tại chỗ: giá, % hoa hồng, danh mục, trạng thái.
- Lọc: tìm theo tên, trạng thái, danh mục. Sắp xếp bằng cách bấm tiêu đề cột. Có nút xóa bộ lọc.
- Trạng thái: **Mới · Đang theo · Loại**.
- **Bảng bên phải:** tên, trạng thái, giá và hoa hồng (chỉ hiện một lần), nút **Tạo ý tưởng**, nút mở link. Bên dưới là các phần thu gọn được: Chấm điểm, Ý tưởng, Video liên quan, Lịch sử giá, Ghi chú, Thông tin khác.
- **Chấm điểm:** mỗi tiêu chí một thanh 1–10, tổng điểm đổi ngay khi kéo. Nhãn: từ 75 "Tiềm năng cao", 50–74 "Trung bình", dưới 50 "Thấp".

### 5.5 Video (`/videos`)

- **Bảng có ảnh nhỏ** dọc 24×36px: tiêu đề và người đăng, loại nội dung, danh mục, lượt xem, tỉ lệ tương tác, loại Hook, đã phân tích chưa, ngày lưu.
- Lọc: tìm, danh mục, loại nội dung, loại Hook, đã/chưa phân tích.
- **Bảng bên phải:** ảnh, người đăng, link TikTok, nút **Tạo ý tưởng**. Các phần: Phân tích, Số liệu, Sản phẩm liên quan, Hook đã lưu, Ghi chú.
- **Phân tích:** ô dán lời thoại → **Phân tích** → kết quả sửa được (Hook, các đoạn theo thời gian, góc bán, CTA, điều rút ra) → **Lưu**. Có nút **Lưu Hook**. Chừa chỗ cạnh ô dán cho tính năng tải file video sau này, nhưng **không vẽ nút chưa dùng được**.
- **Số liệu:** nhập tay lượt xem, thích, bình luận, chia sẻ, lưu. Luôn hiện "cập nhật lúc…", quá 7 ngày thì cảnh báo dữ liệu cũ.

### 5.6 Hook (`/hooks`)

- Bảng: nội dung Hook, loại, danh mục, ngữ cảnh dùng, video nguồn, yêu thích, nút Copy.
- Lọc theo loại, danh mục, yêu thích. Gom nhóm theo loại.
- Nút **Dùng cho ý tưởng mới**.

### 5.7 Cài đặt (`/settings`)

- **Chấm điểm:** bảng tiêu chí gồm tên, trọng số, đảo ngược, đang dùng, thứ tự. Tổng trọng số khác 100 thì cảnh báo nhưng vẫn cho lưu.
- **Thiết lập AI:** cách xưng hô, giọng văn, từ cần tránh, thời lượng mặc định (30 giây), tỉ lệ khung hình (9:16), độ dài tối đa mỗi cảnh (8 giây).
- **Giao diện:** Sáng, Tối, Theo hệ thống.

### 5.8 Thêm nhanh (hộp thoại, phím `N`)

Một ô nhập duy nhất, app tự nhận ra nội dung:

| Nhập vào | Kết quả |
|---|---|
| Link video TikTok | Tự điền người đăng. Nhập tiêu đề, dán hoặc chọn ảnh, chọn danh mục, loại nội dung rồi lưu |
| Link sản phẩm | Điền sẵn link. Nhập tên, giá, % hoa hồng |
| Link không nhận ra | Hỏi "Đây là sản phẩm hay video?" |
| Chữ thường | Lưu thành ý tưởng |

- Loại được nhận ra hiện ngay dưới ô nhập và đổi được bằng một cú bấm.
- Lưu xong có thông báo kèm nút **Mở**. Có lựa chọn "Lưu và thêm tiếp".
- Link đã có trong app thì báo và mở bản ghi cũ.
- Chỉ link là bắt buộc với video. Các thông tin khác bỏ trống được, bổ sung sau.

## 6. Design system

### 6.1 Ràng buộc cho mọi hướng thiết kế

- Chữ nội dung 13–14px. Chữ nhỏ nhất 12px.
- Dòng bảng cao 36–40px (trừ bảng cảnh).
- **Một màu nhấn**, chỉ dùng cho nút chính, mục đang chọn và viền focus.
- Màu trạng thái chỉ dùng cho trạng thái, không dùng để trang trí.
- Đổ bóng chỉ dùng cho thứ nổi lên trên: menu, hộp thoại, thông báo. Khối nội dung dùng viền hoặc khoảng cách.
- Font phải có đủ dấu tiếng Việt. Số trong bảng dùng chữ số đều (`tabular-nums`) và căn phải.
- Độ tương phản: chữ từ 4.5:1, viền ô nhập và viền focus từ 3:1, ở cả hai nền.
- Không truyền đạt điều gì chỉ bằng màu; luôn kèm chữ hoặc biểu tượng.

### 6.2 Token màu

Dưới đây là **bộ màu gốc để bắt đầu**, đã kiểm tra tương phản. Các hướng thiết kế được đổi giá trị, nhưng giữ tên token và ràng buộc ở 6.1. Giá trị là `oklch(L C H)`.

| Token | Nền sáng | Nền tối | Dùng cho |
|---|---|---|---|
| `background` | 0.982 0.004 262 | 0.175 0.012 265 | Nền trang |
| `card`, `popover`, `sidebar` | 1 0 0 | 0.215 0.014 265 | Khối, menu, hộp thoại |
| `foreground` | 0.21 0.035 265 | 0.94 0.008 265 | Chữ chính |
| `muted` | 0.962 0.008 265 | 0.255 0.016 265 | Nền phụ, dòng đang rê chuột |
| `muted-foreground` | 0.46 0.035 262 | 0.72 0.02 265 | Chữ phụ |
| `primary` | 0.511 0.262 277 | 0.70 0.15 277 | Màu nhấn |
| `primary-foreground` | 0.985 0 0 | 0.17 0.03 277 | Chữ trên màu nhấn |
| `accent` | 0.955 0.025 277 | 0.30 0.06 277 | Nền mục đang chọn |
| `accent-foreground` | 0.39 0.18 277 | 0.88 0.06 277 | Chữ mục đang chọn |
| `border` | 0.915 0.012 265 | 0.32 0.016 265 | Đường kẻ, viền khối |
| `input` | 0.64 0.025 265 | 0.54 0.02 265 | Viền ô nhập |
| `ring` | 0.585 0.2 277 | 0.70 0.15 277 | Viền focus |
| `destructive` | 0.54 0.22 27 | 0.70 0.17 25 | Xóa, lỗi |

**Màu trạng thái**, mỗi màu có cặp nền và chữ (`tone-*-bg`, `tone-*-fg`):

| Tone | Sáng: nền / chữ | Tối: nền / chữ |
|---|---|---|
| `neutral` | 0.955 0.006 265 / 0.42 0.03 262 | 0.29 0.014 265 / 0.82 0.015 265 |
| `info` | 0.95 0.03 240 / 0.44 0.13 245 | 0.30 0.055 245 / 0.83 0.09 240 |
| `progress` | 0.95 0.035 195 / 0.42 0.08 200 | 0.30 0.045 200 / 0.83 0.08 195 |
| `warning` | 0.955 0.05 85 / 0.45 0.1 65 | 0.31 0.05 75 / 0.86 0.11 85 |
| `success` | 0.95 0.045 160 / 0.42 0.1 160 | 0.30 0.05 160 / 0.84 0.12 160 |
| `danger` | 0.95 0.03 20 / 0.47 0.17 25 | 0.31 0.07 22 / 0.83 0.09 20 |

| Nhãn | Tone |
|---|---|
| Giai đoạn: Ý tưởng · Brief · Kịch bản · Đã dựng · Đã đăng | neutral · info · progress · warning · success |
| Ý tưởng đã Bỏ | neutral, chữ gạch ngang |
| Sản phẩm: Mới · Đang theo · Loại | info · success · neutral |
| Điểm: từ 75 · 50–74 · dưới 50 | success · warning · neutral |
| Dữ liệu cũ, cần viết lại prompt | warning |
| Lỗi | danger |

### 6.3 Chữ, khoảng cách, hình khối

| Vai trò | Cỡ / dòng | Độ đậm |
|---|---|---|
| Tiêu đề trang | 18 / 24 | 600 |
| Tiêu đề khối | 14 / 20 | 600 |
| Nội dung, ô bảng | 13 / 20 | 400 |
| Lời thoại trong bảng cảnh | 14 / 22 | 400 |
| Chữ phụ, tiêu đề cột | 12 / 16 | 500 |

- Font hiện có: Inter (nội dung), Be Vietnam Pro (tiêu đề). Đổi được nếu font mới đủ dấu tiếng Việt.
- Khoảng cách theo bội số của 4: 4, 8, 12, 16, 24, 32. Lề trang 24.
- Bo góc: 6 cho nút, ô nhập và nhãn; 8 cho khối; 12 cho hộp thoại.
- Nút và ô nhập cao 32, cỡ nhỏ trong bảng 28.
- Chuyển động 120–180ms, chỉ để báo thay đổi trạng thái. Tôn trọng cài đặt giảm chuyển động.
- Biểu tượng: Lucide, 16px.

### 6.4 Component cần có

| Component | Biến thể và trạng thái |
|---|---|
| Nút | Chính, viền, mờ, xóa; cỡ 32 và 28; đang chạy, bị khóa |
| Ô nhập, ô nhiều dòng, ô chọn | Thường, focus, lỗi, bị khóa |
| Ô sửa tại chỗ | Xem, rê chuột, đang sửa, đang lưu, lỗi |
| Bảng dữ liệu | Tiêu đề dính khi cuộn, sắp xếp, dòng rê chuột / đang chọn bằng phím / đang mở, gom nhóm |
| Nhãn trạng thái | 6 tone, kèm phiên bản bấm được để đổi |
| Nhãn điểm | 3 mức và chưa có điểm |
| Thanh giai đoạn | Đã qua, hiện tại, chưa tới, đã bỏ |
| Dòng việc | Đã ghim, đề xuất, xong, kèm nhãn số ngày |
| Thẻ Kanban và cột | Thường, đang kéo, vùng thả hợp lệ |
| Bảng bên phải | Phần đầu cố định, các phần thu gọn được |
| Dòng cảnh | Xem, sửa, AI đang viết lại, có nhận xét |
| Thẻ chọn Hook | Chưa chọn, đã chọn |
| Hộp thoại, menu, gợi ý, thông báo | Thông báo có nút hành động |
| Bảng lệnh `Ctrl K` | Kết quả gom theo loại, không có kết quả |
| Khung chờ | Theo đúng hình dạng bảng và bảng bên phải |

### 6.5 Trạng thái mọi màn phải có

- **Đang tải:** khung chờ, không dùng chữ "Đang tải…".
- **Trống lần đầu:** một câu giải thích và một nút làm được ngay.
- **Lọc không ra kết quả:** nói rõ và có nút xóa bộ lọc.
- **AI đang chạy:** nội dung cũ vẫn đọc được, hiện việc đang làm và nút **Hủy**. Có thể mất khoảng một phút.
- **AI lỗi:** nói lý do, có nút **Thử lại**, không mất chữ đã nhập.
- **Lưu tự động:** "Đang lưu" → "Đã lưu". Lưu lỗi thì giữ nội dung và cho thử lại.
- **Xóa:** hỏi lại và nói rõ sẽ mất gì. Bỏ ý tưởng, ẩn hoặc bỏ ghim thì không hỏi, nhưng có **Hoàn tác** trong thông báo.

## 7. Ngôn ngữ

Tiếng Việt toàn bộ. **Giữ nguyên: Hook, Brief, CTA, Video.** Tên riêng như TikTok, AI, Kanban, prompt cũng giữ.

| Cũ | Mới |
|---|---|
| Dashboard | Hôm nay |
| Content Ideas | Ý tưởng |
| Hook Library | Hook |
| Quick Add, Quick Save | Thêm nhanh |
| Overview / History / Notes | Tổng quan / Lịch sử / Ghi chú |
| Category | Danh mục |
| Rating | Đánh giá |
| High potential / Medium / Low | Tiềm năng cao / Trung bình / Thấp |
| Transcript | Lời thoại video |

- Nút ghi đúng việc sẽ xảy ra: "Lưu Brief", "Chốt kịch bản". Không dùng "OK" hay "Xác nhận".
- Tiền: `189.000đ`. Số lớn trong bảng: `412K`, `1,25M`, rê chuột thấy số đầy đủ. Ngày: `27/12/2026`.

## 8. Dữ liệu mẫu

Dùng đúng bộ này để mọi màn khớp nhau. Tên shop và tài khoản đều là hư cấu.

**Sản phẩm**

| Tên | Shop | Danh mục | Giá | % | Hoa hồng ước tính | Điểm | Trạng thái |
|---|---|---|---|---|---|---|---|
| Máy xay sinh tố mini cầm tay | Nhà Gọn Store | Gia dụng | 189.000đ | 12 | 22.680đ | 82 | Đang theo |
| Đèn ngủ cảm ứng để bàn | Góc Ấm Decor | Trang trí | 129.000đ | 15 | 19.350đ | 78 | Đang theo |
| Kệ gia vị xoay 360 độ | Nhà Gọn Store | Nhà bếp | 159.000đ | 10 | 15.900đ | 64 | Đang theo |
| Bình giữ nhiệt 900ml có ống hút | Uống Đủ Shop | Gia dụng | 245.000đ | 8 | 19.600đ | — | Mới |
| Túi đựng mỹ phẩm du lịch | Mây Mang Đi | Du lịch | 75.000đ | 20 | 15.000đ | 76 | Mới |
| Chổi lau kính nam châm hai mặt | Sạch Bong | Gia dụng | 99.000đ | 18 | 17.820đ | 41 | Loại |

**Video tham khảo**

| Tiêu đề | Người đăng | Lượt xem | Thích | Bình luận | Chia sẻ | Tương tác | Phân tích |
|---|---|---|---|---|---|---|---|
| Xay sinh tố 20 giây trước giờ làm | @bepnhoxinh | 412.000 | 28.900 | 512 | 1.940 | 7,61% | Rồi, Hook gây tò mò |
| Phòng trọ 12m² sau một buổi tối | @phongtrodep | 1.250.000 | 96.400 | 1.320 | 8.700 | 8,51% | Rồi, Hook trước/sau |
| Dọn bếp cùng mình | @donnhacungmai | 86.500 | 4.120 | 96 | 310 | 5,23% | Chưa |

**Ý tưởng**

| Tên | Sản phẩm | Giai đoạn |
|---|---|---|
| Phòng trọ tối om thành góc chill | Đèn ngủ cảm ứng | Đã dựng |
| Xay sinh tố ngay tại bàn làm việc | Máy xay mini | Kịch bản |
| Bếp nhỏ mà không bừa | Kệ gia vị xoay | Brief |
| Uống đủ nước mà không cần nhớ | Bình giữ nhiệt | Ý tưởng |
| Mở đầu bằng một tiếng động lạ | Chưa gắn | Ý tưởng |
| Góc đọc sách với một chiếc đèn | Đèn ngủ cảm ứng | Đã đăng |

**Hôm nay**
- Đã ghim: Đăng video "Phòng trọ tối om thành góc chill" (từ hôm qua) · Dựng video "Xay sinh tố ngay tại bàn làm việc"
- Đã xong: Chấm điểm "Đèn ngủ cảm ứng để bàn"
- Đề xuất: Viết kịch bản "Bếp nhỏ mà không bừa" · Tạo Brief "Uống đủ nước mà không cần nhớ" · Gắn sản phẩm cho "Mở đầu bằng một tiếng động lạ" · Tạo ý tưởng cho "Túi đựng mỹ phẩm du lịch" · Chấm điểm "Bình giữ nhiệt 900ml" · Phân tích "Dọn bếp cùng mình"
- Quy trình: Ý tưởng 2 · Brief 1 · Kịch bản 1 · Đã dựng 1 · Đã đăng 1

**Ba Hook cho "Xay sinh tố ngay tại bàn làm việc"**
1. Gây tò mò: "Máy xay này nhỏ hơn cả chai nước của mình." ← đã chọn
2. Nêu vấn đề: "Bạn mua máy xay to rồi có dùng được mấy lần không?"
3. Trình diễn: "Đếm cùng mình nhé, hai mươi giây là có sinh tố."

**Kịch bản** (30 / 30 giây)

| Vai trò | Giây | Lời thoại | Mô tả hình ảnh | Chữ trên màn hình |
|---|---|---|---|---|
| Hook | 4 | Máy xay này nhỏ hơn cả chai nước của mình. | Cận cảnh máy xay đặt cạnh chai nước trên bàn làm việc | Nhỏ hơn chai nước? |
| Vấn đề | 6 | Sáng nào cũng vội, muốn uống sinh tố mà ngại lôi máy to ra rồi lại phải rửa. | Bếp buổi sáng, máy xay lớn nằm trong tủ | Sáng nào cũng vội |
| Giải pháp | 8 | Mình cho trái cây vào, thêm sữa, đậy nắp rồi bấm nút. Xay xong uống luôn trong cốc này. | Tay thả dâu và chuối vào cốc, bấm nút, sinh tố xoáy lên | Cho vào, bấm, uống |
| Bằng chứng | 7 | Rửa thì chỉ cần cho nước vào, xay thêm một lượt rồi tráng lại. | Nước xoáy trong cốc, đổ ra, cốc sạch | Rửa trong một phút |
| CTA | 5 | Bạn nào cần thì xem giá trong giỏ hàng bên dưới nhé. | Máy xay trên bàn, tay chỉ xuống góc dưới | Xem ở giỏ hàng |

Prompt mẫu cho cảnh 1: `Close-up of a small portable blender standing next to a taller water bottle on a tidy office desk, soft morning window light, slow push-in, vertical 9:16, 4 seconds, no text`

**Chỗ cần sửa**
- Cảnh 3: chưa nói cốc chứa được bao nhiêu. Gợi ý: thêm dung tích vào chữ trên màn hình.
- Cảnh 4: "Rửa trong một phút" là lời hứa cụ thể. Gợi ý: đổi thành "Rửa nhanh" nếu chưa tự kiểm chứng.

## 9. Bàn giao cho Claude Design

Gửi kèm file này. Làm hai lượt để chốt phong cách trước khi vẽ hết.

**Lượt 1: chọn hướng**

> Đọc DESIGN_SPEC.md đính kèm. Vẽ 3 hướng phong cách khác nhau rõ rệt cho 2 màn: "Hôm nay" (mục 5.1) và trang làm việc của ý tưởng, tab Kịch bản (mục 5.3). Khung 1440×900, nền sáng, kèm một bản nền tối của màn "Hôm nay" cho mỗi hướng. Cả 3 hướng phải theo ràng buộc ở mục 6.1 và dùng đúng dữ liệu mẫu ở mục 8. Với mỗi hướng, nói ngắn gọn điểm mạnh và điểm đánh đổi.

**Lượt 2: vẽ đầy đủ**, sau khi đã chọn

> Theo hướng [số], cập nhật token ở mục 6.2 và 6.3, vẽ bảng component ở mục 6.4, rồi vẽ các màn còn lại: Ý tưởng (Bảng và Kanban), tab Brief, Sản phẩm (có bảng bên phải), Video (có bảng bên phải), Hook, Cài đặt, hộp thoại Thêm nhanh và bảng lệnh Ctrl K. Mỗi màn có nền sáng và tối. Thêm các trạng thái ở mục 6.5 cho Hôm nay, Ý tưởng và tab Kịch bản.

**Trước khi chuyển sang code, kiểm tra:**
- [ ] Nhìn màn Hôm nay 5 giây là biết việc cần làm đầu tiên.
- [ ] Bảng Sản phẩm hiện được ít nhất 15 dòng ở khung 1440×900.
- [ ] Mở bảng bên phải ở chiều rộng 1280 thì danh sách vẫn đọc được tên và trạng thái.
- [ ] Đọc hết lời thoại 5 cảnh mà không phải mở từng cảnh.
- [ ] Nền tối đọc rõ, các nhãn trạng thái vẫn phân biệt được.
- [ ] Token cuối cùng đã được cập nhật ngược lại vào file này.
