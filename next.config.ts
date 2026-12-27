import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Ảnh video tối đa 5 MB (ImageInput) đi qua Server Action; mặc định chỉ nhận 1 MB
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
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
