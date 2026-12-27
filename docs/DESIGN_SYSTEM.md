# Affiliate Hub: Design system

Phiên bản 1, 27/12/2026. Đây là nguồn chuẩn duy nhất về giao diện. Đọc file này trước khi viết hoặc sửa bất kỳ component nào.

- Luồng việc và nội dung từng màn: [DESIGN_SPEC.md](DESIGN_SPEC.md).
- Nếu hai file khác nhau về **giao diện**, làm theo file này. Khác nhau về **luồng việc**, làm theo DESIGN_SPEC.
- Cần thông số chưa có ở đây: dùng giá trị gần nhất, không tự thêm. Muốn thêm token hoặc component mới thì hỏi người dùng, rồi cập nhật file này trước khi code.

## 1. Quy tắc bắt buộc

1. Mỗi màn chỉ có **một** nút chính màu `primary`. Nút còn lại dùng kiểu viền hoặc mờ. Khi bảng bên phải đang mở hoặc danh sách trống, nút Thêm ở đầu trang chuyển sang kiểu viền. Hộp thoại đang mở được có nút chính riêng.
2. `primary`, `accent`, `ring` chỉ dành cho nút chính, mục đang chọn và viền focus.
3. Màu trạng thái (`tone-*`) luôn đi kèm chữ. Không dùng để trang trí.
4. Khối nội dung ngăn bằng đường kẻ 1px, chạy sát mép vùng nội dung. Không lồng khối trong khối, không đổ bóng cho khối.
5. Bóng chỉ dùng cho menu, hộp thoại, thông báo và thẻ đang kéo.
6. Chữ nhỏ nhất 12px. Số trong bảng căn phải và dùng `tabular-nums`.
7. Nút ghi đúng việc sẽ xảy ra: "Lưu Brief", "Chốt kịch bản". Không dùng "OK", "Xác nhận".
8. Chỉ dùng token. Không viết `bg-amber-50`, `text-slate-700` hay mã màu trực tiếp.
9. Mọi màn phải chạy đúng ở cả nền sáng và nền tối.

## 2. Token cho `app/globals.css`

Thay khối `:root` và `.dark` hiện có. Giữ các dòng `--color-*` đang có trong `@theme inline`, thêm hoặc thay những dòng dưới đây.

```css
@theme inline {
  --color-destructive-foreground: var(--destructive-foreground);
  --color-scrim: var(--scrim);
  --color-tone-neutral-bg: var(--tone-neutral-bg);
  --color-tone-neutral-fg: var(--tone-neutral-fg);
  --color-tone-info-bg: var(--tone-info-bg);
  --color-tone-info-fg: var(--tone-info-fg);
  --color-tone-progress-bg: var(--tone-progress-bg);
  --color-tone-progress-fg: var(--tone-progress-fg);
  --color-tone-warning-bg: var(--tone-warning-bg);
  --color-tone-warning-fg: var(--tone-warning-fg);
  --color-tone-success-bg: var(--tone-success-bg);
  --color-tone-success-fg: var(--tone-success-fg);
  --color-tone-danger-bg: var(--tone-danger-bg);
  --color-tone-danger-fg: var(--tone-danger-fg);

  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;
  --radius-xl: 12px;
  --shadow-float: 0 8px 24px var(--shadow);
}

@theme {
  --text-xl: 1.125rem;
  --text-xl--line-height: 1.5rem;
  --text-lg: 1rem;
  --text-lg--line-height: 1.5rem;
  --text-base: 0.875rem;
  --text-base--line-height: 1.375rem;
  --text-sm: 0.8125rem;
  --text-sm--line-height: 1.25rem;
  --text-xs: 0.75rem;
  --text-xs--line-height: 1rem;
}

:root {
  color-scheme: light;
  --background: oklch(0.982 0.004 262);
  --card: oklch(1 0 0);
  --popover: oklch(1 0 0);
  --sidebar: oklch(1 0 0);
  --foreground: oklch(0.21 0.035 265);
  --muted: oklch(0.962 0.008 265);
  --muted-foreground: oklch(0.46 0.035 262);
  --primary: oklch(0.511 0.262 277);
  --primary-foreground: oklch(0.985 0 0);
  --accent: oklch(0.955 0.025 277);
  --accent-foreground: oklch(0.39 0.18 277);
  --border: oklch(0.915 0.012 265);
  --input: oklch(0.64 0.025 265);
  --ring: oklch(0.585 0.2 277);
  --destructive: oklch(0.54 0.22 27);
  --destructive-foreground: oklch(0.985 0 0);
  --scrim: oklch(0.2 0.03 265 / 0.45);
  --shadow: oklch(0.2 0.03 265 / 0.16);
  --card-foreground: var(--foreground);
  --popover-foreground: var(--foreground);
  --secondary: var(--muted);
  --secondary-foreground: var(--foreground);
  --sidebar-foreground: var(--foreground);
  --sidebar-primary: var(--primary);
  --sidebar-primary-foreground: var(--primary-foreground);
  --sidebar-accent: var(--accent);
  --sidebar-accent-foreground: var(--accent-foreground);
  --sidebar-border: var(--border);
  --sidebar-ring: var(--ring);
  --tone-neutral-bg: oklch(0.955 0.006 265);
  --tone-neutral-fg: oklch(0.42 0.03 262);
  --tone-info-bg: oklch(0.95 0.03 240);
  --tone-info-fg: oklch(0.44 0.13 245);
  --tone-progress-bg: oklch(0.95 0.035 195);
  --tone-progress-fg: oklch(0.42 0.08 200);
  --tone-warning-bg: oklch(0.955 0.05 85);
  --tone-warning-fg: oklch(0.45 0.1 65);
  --tone-success-bg: oklch(0.95 0.045 160);
  --tone-success-fg: oklch(0.42 0.1 160);
  --tone-danger-bg: oklch(0.95 0.03 20);
  --tone-danger-fg: oklch(0.47 0.17 25);
}

.dark {
  color-scheme: dark;
  --background: oklch(0.175 0.012 265);
  --card: oklch(0.215 0.014 265);
  --popover: oklch(0.215 0.014 265);
  --sidebar: oklch(0.215 0.014 265);
  --foreground: oklch(0.94 0.008 265);
  --muted: oklch(0.255 0.016 265);
  --muted-foreground: oklch(0.72 0.02 265);
  --primary: oklch(0.70 0.15 277);
  --primary-foreground: oklch(0.17 0.03 277);
  --accent: oklch(0.30 0.06 277);
  --accent-foreground: oklch(0.88 0.06 277);
  --border: oklch(0.32 0.016 265);
  --input: oklch(0.54 0.02 265);
  --ring: oklch(0.70 0.15 277);
  --destructive: oklch(0.70 0.17 25);
  --destructive-foreground: oklch(0.17 0.03 25);
  --scrim: oklch(0.08 0.01 265 / 0.65);
  --shadow: oklch(0.05 0.01 265 / 0.6);
  --card-foreground: var(--foreground);
  --popover-foreground: var(--foreground);
  --secondary: var(--muted);
  --secondary-foreground: var(--foreground);
  --sidebar-foreground: var(--foreground);
  --sidebar-primary: var(--primary);
  --sidebar-primary-foreground: var(--primary-foreground);
  --sidebar-accent: var(--accent);
  --sidebar-accent-foreground: var(--accent-foreground);
  --sidebar-border: var(--border);
  --sidebar-ring: var(--ring);
  --tone-neutral-bg: oklch(0.29 0.014 265);
  --tone-neutral-fg: oklch(0.82 0.015 265);
  --tone-info-bg: oklch(0.30 0.055 245);
  --tone-info-fg: oklch(0.83 0.09 240);
  --tone-progress-bg: oklch(0.30 0.045 200);
  --tone-progress-fg: oklch(0.83 0.08 195);
  --tone-warning-bg: oklch(0.31 0.05 75);
  --tone-warning-fg: oklch(0.86 0.11 85);
  --tone-success-bg: oklch(0.30 0.05 160);
  --tone-success-fg: oklch(0.84 0.12 160);
  --tone-danger-bg: oklch(0.31 0.07 22);
  --tone-danger-fg: oklch(0.83 0.09 20);
}
```

Bỏ biến `--radius` và các công thức `calc(var(--radius) * …)`. Nhóm `--chart-*` giữ cho biểu đồ Lịch sử giá.

### Màu dùng ở đâu

| Token | Dùng cho |
|---|---|
| `background` | Nền trang, tiêu đề cột bảng |
| `card` | Khối nội dung, đầu trang, dòng bảng |
| `popover` | Menu, hộp thoại, thông báo |
| `sidebar` | Menu trái |
| `foreground` | Chữ chính |
| `muted` | Nền phụ, dòng đang rê chuột, đầu nhóm |
| `muted-foreground` | Chữ phụ, nút mờ, biểu tượng phụ |
| `primary` | Nút chính, gạch chân tab đang mở |
| `primary-foreground` | Chữ trên primary |
| `accent` | Nền mục đang chọn, việc ghim đầu tiên |
| `accent-foreground` | Chữ mục đang chọn |
| `border` | Đường kẻ, viền khối |
| `input` | Viền ô nhập, viền nút viền |
| `ring` | Viền focus |
| `destructive` | Nút xóa |
| `destructive-foreground` | Chữ trên nút xóa |
| `scrim` | Lớp phủ sau hộp thoại |
| `shadow` | Màu bóng của lớp nổi |

### Màu trạng thái

| Tone | Dùng cho |
|---|---|
| `tone-neutral` | Ý tưởng, Loại, điểm dưới 50, chưa có điểm |
| `tone-info` | Brief, Mới, lời nhắc |
| `tone-progress` | Kịch bản |
| `tone-warning` | Đã dựng, điểm 50–74, từ hôm qua, cần sửa |
| `tone-success` | Đã đăng, Đang theo, điểm từ 75 |
| `tone-danger` | Lỗi |

## 3. Chữ

| Class | Cỡ / dòng (px) | Đậm | Font | Dùng cho |
|---|---|---|---|---|
| `text-xl` | 18 / 24 | 600 | Be Vietnam Pro | Tên trang |
| `text-lg` | 16 / 24 | 600 | Inter | Việc đã ghim, tên trong bảng phải, số lớn |
| `text-base leading-5` | 14 / 20 | 600 | Be Vietnam Pro | Tiêu đề khối |
| `text-base` | 14 / 22 | 400 | Inter | Lời thoại, Hook |
| `text-sm` | 13 / 20 | 400 | Inter | Nội dung, ô bảng, nút (500, nút chính 600) |
| `text-xs` | 12 / 16 | 500 | Inter | Tiêu đề cột, nhãn ô nhập, nhãn trạng thái |

Đây là tên cỡ chữ của Tailwind nhưng **thông số đã đổi** ở mục 2 (ví dụ `text-sm` là 13px, `text-base` là 14px). Độ đậm thêm bằng `font-medium`, `font-semibold`.

- `text-sm` là mặc định của `body`. Be Vietnam Pro dùng class `font-heading`. Tên app ở menu trái: `text-base`, đậm 700.
- Không dùng cỡ nào khác. Không tự đặt tên cỡ mới như `text-title`: hàm `cn` hiểu nhầm là màu chữ và xóa mất.

## 4. Kích thước (px)

| Phần | Giá trị |
|---|---|
| Menu trái | 200 |
| Đầu trang | cao 52 |
| Hàng bộ lọc, hàng tab | cao 48 |
| Lề trang | 24 |
| Cột chất liệu | 320 |
| Bảng bên phải | 500 |
| Dòng bảng | 38 |
| Tiêu đề cột | 32 |
| Đầu nhóm | 36 |
| Nút, ô nhập | 32 |
| Nút trong bảng | 28 |
| Nhãn trạng thái | 20 |
| Dải thời gian | 28 |
| Ảnh sản phẩm trong bảng | 28 × 28 |
| Ảnh video trong bảng | 24 × 36 |
| Biểu tượng | 16 |

- Khoảng cách chỉ dùng 4, 8, 12, 16, 24, 32. Khoảng đệm nhỏ bên trong component theo đúng số ghi ở mục 5.
- Bo góc: 4 cho dải thời gian và ảnh nhỏ, 6 cho nút, ô nhập, nhãn, 8 cho khối và thẻ, 12 cho hộp thoại.
- Thiết kế ở khung 1440 × 900. Ở chiều rộng 1280 vẫn phải đọc được tên và trạng thái khi bảng bên phải đang mở.

## 5. Component

**Nút.** Cao 32 ở đầu trang, bảng phải và hộp thoại (đệm ngang 14). Cao 28 trong bảng và thanh công cụ (đệm ngang 10). Chữ 13px, đậm 500, nút chính 600.

| Kiểu | Nền | Viền | Chữ |
|---|---|---|---|
| Chính | `primary` | `primary` | `primary-foreground` |
| Viền | `card`, rê chuột `muted` | `input` | `foreground` |
| Mờ | trong suốt, rê chuột `muted` | không | `muted-foreground` |
| Xóa | `destructive` | `destructive` | `destructive-foreground` |
| Đang chọn | `accent` | `ring` | `accent-foreground`, kèm dấu tích |

Focus: viền ngoài 2px màu `ring`, cách 2px. Bị khóa: độ mờ 50%. Đang chạy: biểu tượng xoay và chữ nói việc đang làm. Nút chỉ có biểu tượng phải có `aria-label` và `title`.

**Nhãn.** Cao 20, đệm ngang 7, bo 6, `text-xs` đậm 500. Nhãn đổi được là `<button>` có mũi tên 12px, bấm thì mở menu. Điểm trong bảng chỉ ghi số, ở chỗ khác ghi "82 · Tiềm năng cao". Ý tưởng đã bỏ: `tone-neutral`, gạch ngang.

**Ô nhập.** Cao 32, đệm ngang 10, viền `input`, nền `card`. Nhãn `text-xs` đậm 500 phía trên, cách 4. Lỗi: viền `destructive`, câu lỗi 12px màu `tone-danger-fg` ngay dưới ô, nói cách sửa.

**Sửa tại chỗ.** Xem → rê chuột hiện nền `muted` → bấm thành ô nhập cao 28 → Enter lưu, Esc hủy. Đang lưu có biểu tượng xoay, lưu lỗi hiện nút "Thử lại" và giữ giá trị vừa nhập.

**Bảng dữ liệu.** Dòng cao 38, đệm ô 10, đệm mép ngoài 24. Tiêu đề cột cao 32, dính khi cuộn, nền `background`. Rê chuột: `muted`. Đang mở ở bảng phải: `accent`. Đang chọn bằng phím: viền trong 2px `ring`. Đầu nhóm cao 36, nền `muted`, bấm để thu gọn.

**Bảng bên phải.** Rộng 500, đẩy danh sách chứ không che, viền trái 1px. Đầu bảng cố định, bên dưới là các phần thu gọn được, mỗi đầu phần cao 40. Khi mở, danh sách chỉ giữ cột chính:
- Sản phẩm: tên, giá, điểm, trạng thái.
- Video: tên, lượt xem, tương tác, phân tích.

**Thanh giai đoạn.** `<ol>` 5 bước, mỗi bước cao 28. Đã qua: dấu tích. Hiện tại: nền `accent`, chấm đặc, `aria-current="step"`. Chưa tới: chấm rỗng.

**Dòng việc.** Tên việc `text-lg` đậm 600, tên ý tưởng bên dưới, rồi nhãn, nút rộng 124, nút bỏ ghim. Đệm 12 × 24. Việc ghim đầu tiên có nền `accent` và nút chính, các việc sau dùng nút viền. Việc xong: cao 40, `muted-foreground`, gạch ngang, có chữ "Đã xong".

**Dải thời gian.** Nằm giữa dòng Hook và bảng cảnh. Mỗi cảnh là một nút cao 28, cách nhau 3, độ rộng theo số giây (`flex: <giây> 1 0`), nền `muted`. Bấm thì cuộn tới cảnh. Cảnh đang chọn có nền `accent` và viền `ring`. Cảnh có nhận xét chưa xử lý có biểu tượng cảnh báo.

**Dòng cảnh.** Độ rộng cột: vai trò 12%, giây 6%, lời thoại 29%, mô tả hình ảnh 19%, chữ màn hình 13%, prompt 14%, thao tác 7%. Dòng cao theo nội dung, đệm dọc 10. Prompt thu gọn 2 dòng, 12px. Thao tác gồm Viết lại và Copy prompt.

**Nhận xét.** Nằm **ngay dưới lời thoại của cảnh đó**, nền và chữ `tone-warning`, bo 6, có nút dấu tích "Đánh dấu đã xử lý". Không có danh sách riêng ở cuối trang. Nút "Cần sửa: n" cạnh dải thời gian đưa tới nhận xét kế tiếp.

**Thẻ chọn Hook.** 3 cột, cách 12, đệm 12, bo 8. Gồm nhãn loại, câu Hook 14/22 đậm 600, một dòng lý do. Đang chọn: nền `accent`, viền 2px `primary`, có chữ "Đã chọn".

**Kanban.** 5 cột ngăn bằng đường kẻ. Thẻ: viền `border`, bo 8, đệm 10 × 12, gồm tên, sản phẩm, số ngày, nút "Chuyển giai đoạn". Đang kéo: viền `ring` và `shadow-float`. Vùng thả: viền đứt 2px `ring`, nền `accent`.

**Lớp nổi.** Nền `popover`, viền `border`, `shadow-float`. Menu rộng 200, dòng cao 32, bo 8. Hộp thoại bo 12, rộng 480 đến 600, nền sau `scrim`. Thông báo ở góc phải dưới, cách mép 24. Esc luôn đóng, focus quay về nút đã mở.

## 6. Khung trang

- Menu trái 200: tên app, Thêm nhanh (`N`), Hôm nay, Ý tưởng, Sản phẩm, Video, Hook. Dưới cùng: Cài đặt, đổi nền.
- Đầu trang cao 52, nền `card`: tên trang, số lượng, ô tìm `Ctrl K`, nút chính. Không có dòng mô tả.
- Hàng bộ lọc cao 48, nền `card`.
- Trang làm việc của ý tưởng: cột chất liệu 320 bên trái, phần còn lại là tab Brief và Kịch bản.
- Khi kịch bản chưa chốt và người dùng đang ở tab Kịch bản, nút góc phải là **Chốt kịch bản**. Nút này bị khóa đến khi có đủ cảnh. Ở bước chọn Hook, nút chính là "Viết kịch bản từ Hook này".

## 7. Trạng thái bắt buộc

| Trạng thái | Cách hiện |
|---|---|
| Đang tải | Khung chờ đúng hình dạng nội dung, không dùng chữ "Đang tải…" |
| Trống lần đầu | Một câu giải thích và một nút làm được ngay, căn trái |
| Lọc không ra | Nhắc lại từ đang tìm, có nút "Xóa bộ lọc" |
| AI đang chạy | Nội dung cũ vẫn đọc được, hiện yêu cầu đang làm và nút "Hủy" |
| AI lỗi | Nền `tone-danger`, nói lý do và điều được giữ lại, có nút "Thử lại" |
| Tự lưu | "Đang lưu" → "Đã lưu". Lỗi thì giữ chữ và cho thử lại |
| Bỏ, ẩn, bỏ ghim | Làm ngay, thông báo có "Hoàn tác" |
| Xóa | Hộp thoại nói rõ sẽ mất gì, nút ghi "Xóa ý tưởng" |

Chuyển động 120–180ms, chỉ khi trạng thái đổi. Tôn trọng `prefers-reduced-motion`.

## 8. Cách viết

Tiếng Việt toàn bộ. Giữ nguyên: Hook, Brief, CTA, Video, prompt, Kanban, TikTok, AI.

| Loại | Mẫu |
|---|---|
| Tiền | `189.000đ` |
| Số lớn trong bảng | `412K`, `1,25M`, rê chuột thấy số đầy đủ |
| Phần trăm | `7,61%` |
| Ngày | `27/12/2026` |
| Thời lượng | `30 / 30 giây` |

## 9. Code cũ cần sửa

Các file nền đã làm ở phase 04. Riêng `app/products/[id]/page.tsx` làm ở phase 05.

| File | Trước đây | Đổi thành |
|---|---|---|
| `app/globals.css` | `.dark` toàn màu xám, `--input` quá nhạt | Token ở mục 2 |
| `app/layout.tsx` | Menu `w-60`, nội dung `px-10 py-8`, `Toaster theme="light"` | Menu 200px, nội dung sát mép, `ThemeProvider` của `next-themes`, Toaster theo nền |
| `components/sidebar.tsx` | Hai nhóm WORKSPACE / INTELLIGENCE, vạch màu bên trái | Một danh sách theo mục 6, mục đang chọn chỉ có nền `accent` |
| `components/page-header.tsx` | Có `description` | Bỏ `description`, theo mục 6 |
| `components/ui/button.tsx` | Mặc định cao 36, `rounded-lg` | Cao 32, cỡ nhỏ 28, `rounded-md`, focus theo mục 5 |
| `components/ui/input.tsx` | Cao 36, `rounded-lg`, có bóng | Cao 32, `rounded-md`, bỏ bóng |
| `components/ui/badge.tsx` | Bo tròn hoàn toàn | `rounded-md`, thêm 6 kiểu `tone-*` |
| `components/ui/table.tsx` | Tiêu đề cột cao 44 | Theo Bảng dữ liệu ở mục 5 |
| `components/products/meta.ts` | 5 trạng thái, màu viết trực tiếp | 3 trạng thái: Mới, Đang theo, Loại, dùng `tone-*` (cần migration) |
| `app/products/[id]/page.tsx` | Trang riêng, nhãn tiếng Anh, `bg-amber-50` | Bảng bên phải của `/products` |

## 10. Trước khi báo xong một màn

- [ ] Chỉ có một nút chính.
- [ ] Không còn màu viết trực tiếp. Lệnh này phải không ra kết quả: `grep -rnE "(bg|text|border|ring)-(slate|gray|zinc|neutral|stone|red|rose|amber|yellow|orange|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|pink)-[0-9]" app components`
- [ ] Đã xem ở nền sáng và nền tối, ở 1440 và 1280.
- [ ] Đủ các trạng thái ở mục 7.
- [ ] Làm được hết bằng bàn phím, luôn thấy viền focus.
