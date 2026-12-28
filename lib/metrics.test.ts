import { describe, expect, it } from "vitest";
import { engagementRate } from "./metrics";
import { MetricsInput } from "./schemas";
import { formatCompact } from "./utils";

describe("engagementRate", () => {
  it("(thích + bình luận + chia sẻ) / lượt xem, 2 chữ số", () => {
    expect(engagementRate({ views: 412_000, likes: 28_900, comments: 512, shares: 1_940 })).toBe(7.61);
    expect(engagementRate({ views: 1_250_000, likes: 96_400, comments: 1_320, shares: 8_700 })).toBe(8.51);
    expect(engagementRate({ views: 86_500, likes: 4_120, comments: 96, shares: 310 })).toBe(5.23);
  });

  it("0 lượt xem hoặc chưa có số liệu → null", () => {
    expect(engagementRate({ views: 0, likes: 5, comments: 0, shares: 0 })).toBeNull();
    expect(engagementRate({ views: null, likes: null, comments: null, shares: null })).toBeNull();
  });
});

describe("MetricsInput", () => {
  const input = { views: "412.000", likes: "28900", comments: "0", shares: "1,940", saves: "" };

  it("nhận dấu ngăn hàng nghìn; lượt lưu được để trống", () => {
    expect(MetricsInput.parse(input)).toEqual({ views: 412_000, likes: 28_900, comments: 0, shares: 1_940, saves: null });
  });

  it("từ chối ô trống, số lẻ, số âm và chữ", () => {
    for (const views of ["", "  ", "1.5", "-1", "28.9K"]) {
      expect(MetricsInput.safeParse({ ...input, views }).success).toBe(false);
    }
  });
});

describe("formatCompact", () => {
  it("412K, 1,25M; dưới 1.000 giữ nguyên, sát 1 triệu thì lên M", () => {
    expect([0, 999, 86_500, 412_000, 999_999, 1_250_000].map(formatCompact)).toEqual([
      "0", "999", "86,5K", "412K", "1M", "1,25M",
    ]);
    expect(formatCompact(null)).toBe("—");
  });
});
