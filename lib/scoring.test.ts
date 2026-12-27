import { describe, expect, it } from "vitest";
import { computeScore, type Criterion } from "./scoring";

const WEIGHTS = [20, 20, 20, 15, 10, 10, 5];
const RATINGS = [8, 9, 9, 7, 8, 9, 8];
const COMPETITION = 3;

const criteria = (weights: number[], change: (i: number) => Partial<Criterion> = () => ({})): Criterion[] =>
  weights.map((weight, i) => ({ id: `c${i}`, name: `Tiêu chí ${i}`, weight, inverted: false, is_active: true, ...change(i) }));
const ratings = (values: number[]) => Object.fromEntries(values.map((v, i) => [`c${i}`, v]));

describe("computeScore", () => {
  it("trọng số mặc định, không đảo → 83.5", () => {
    expect(computeScore(criteria(WEIGHTS), ratings(RATINGS)).total).toBe(83.5);
  });

  it("đảo Cạnh tranh: 7 tính thành 4 → 79", () => {
    const r = computeScore(criteria(WEIGHTS, (i) => ({ inverted: i === COMPETITION })), ratings(RATINGS));
    expect(r.total).toBe(79);
    // Lưu điểm người dùng chấm, không lưu điểm đã đảo.
    expect(r.breakdown[COMPETITION]).toEqual({
      criteria_id: "c3",
      name: "Tiêu chí 3",
      weight: 15,
      inverted: true,
      rating: 7,
    });
  });

  it("tổng trọng số khác 100 thì quy về tỉ lệ", () => {
    expect(computeScore(criteria(WEIGHTS.map((w) => w * 2)), ratings(RATINGS)).total).toBe(83.5);
    expect(computeScore(criteria([30, 10]), ratings([10, 5])).total).toBe(87.5);
    expect(computeScore(criteria([1, 1, 1]), ratings([7, 7, 8])).total).toBe(73.3);
  });

  it("làm tròn đúng khi trọng số có số lẻ", () => {
    // (0,45 × 8 + 0,55 × 9) × 10 = 85,5; (99,5 × 8 + 0,5 × 9) / 10 = 80,05 → 80,1
    expect(computeScore(criteria([0.45, 0.55]), ratings([8, 9])).total).toBe(85.5);
    expect(computeScore(criteria([99.5, 0.5]), ratings([8, 9])).total).toBe(80.1);
  });

  it("bỏ qua tiêu chí không dùng, kể cả khi không có điểm", () => {
    const r = computeScore(criteria([50, 50, 90], (i) => ({ is_active: i !== 2 })), ratings([10, 6]));
    expect(r.total).toBe(80);
    expect(r.breakdown).toHaveLength(2);
  });

  it("thiếu điểm, điểm sai hoặc không có tiêu chí nào thì báo lỗi", () => {
    expect(() => computeScore(criteria(WEIGHTS), ratings(RATINGS.slice(0, 6)))).toThrow("Tiêu chí 6");
    for (const bad of [0, 11, 7.5, NaN]) {
      expect(() => computeScore(criteria([100]), ratings([bad]))).toThrow("1 đến 10");
    }
    expect(() => computeScore(criteria([100], () => ({ is_active: false })), {})).toThrow("Chưa có tiêu chí");
  });
});
