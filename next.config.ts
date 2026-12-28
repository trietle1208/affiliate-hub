import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Chi tiết sản phẩm giờ là bảng bên phải của danh sách; giữ cho link cũ còn dùng được.
  redirects: async () => [{ source: "/products/:id", destination: "/products?id=:id", permanent: false }],
  // Góc trái dưới là nút đổi nền, góc phải dưới là nút Mở của thông báo. Lỗi vẫn hiện khi tắt nút này.
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
