export type Criterion = { id: string; name: string; weight: number; inverted: boolean; is_active: boolean };

/** Điểm mỗi tiêu chí theo id, số nguyên 1–10. */
export type Ratings = Record<string, number>;

/**
 * Tổng điểm 0–100, làm tròn 1 chữ số. Chỉ tính tiêu chí đang dùng, trọng số tự quy về tỉ lệ.
 * `breakdown` là ảnh chụp lưu vào product_scores, nên đổi trọng số sau này không ảnh hưởng điểm cũ.
 */
export function computeScore(criteria: Criterion[], ratings: Ratings) {
  const breakdown = criteria
    .filter((c) => c.is_active)
    .map(({ id, name, weight, inverted }) => {
      const rating = ratings[id];
      if (!Number.isInteger(rating) || rating < 1 || rating > 10) {
        throw new Error(`Tiêu chí “${name}” cần điểm nguyên từ 1 đến 10`);
      }
      return { criteria_id: id, name, weight, inverted, rating };
    });
  if (breakdown.length === 0) throw new Error("Chưa có tiêu chí nào đang dùng");

  // Trọng số có tối đa 2 số lẻ: cộng bằng số nguyên để không lệch lúc làm tròn.
  let sum = 0;
  let weights = 0;
  for (const { weight, inverted, rating } of breakdown) {
    const w = Math.round(weight * 100);
    sum += w * (inverted ? 11 - rating : rating);
    weights += w;
  }
  return { total: Math.round((sum * 100) / weights) / 10, breakdown };
}
