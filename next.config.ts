import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Chi tiết sản phẩm giờ là bảng bên phải của danh sách; giữ cho link cũ còn dùng được.
  redirects: async () => [{ source: "/products/:id", destination: "/products?id=:id", permanent: false }],
  // Góc trái dưới là nút đổi nền
  devIndicators: { position: "bottom-right" },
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
