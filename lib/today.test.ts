import { describe, expect, it } from "vitest";
import { carriedLabel, localDay, rankTasks, type TaskKind } from "./today";

const at = (task: TaskKind, day: number) => ({ task, since: new Date(2026, 11, day) });

describe("rankTasks", () => {
  it("xếp theo bảng ưu tiên, dù việc ưu tiên thấp chờ lâu hơn", () => {
    const tasks = [at("analyze", 1), at("score", 2), at("new_idea", 3), at("brief", 4), at("script", 5), at("film", 6), at("post", 7)];
    expect(rankTasks(tasks).map((t) => t.task)).toEqual(["post", "film", "script", "brief", "new_idea", "score", "analyze"]);
  });

  it("cùng mức thì việc chờ lâu hơn đứng trước; Gắn sản phẩm ngang mức Tạo Brief", () => {
    const tasks = [at("brief", 9), at("attach_product", 5), at("brief", 2)];
    expect(rankTasks(tasks)).toEqual([at("brief", 2), at("attach_product", 5), at("brief", 9)]);
  });

  it("không đổi mảng gốc", () => {
    const tasks = [at("analyze", 1), at("post", 2)];
    rankTasks(tasks);
    expect(tasks[0].task).toBe("analyze");
  });
});

describe("ngày ghim", () => {
  it("localDay theo giờ của máy, kể cả sát nửa đêm", () => {
    expect(localDay(new Date(2026, 11, 30, 0, 5))).toBe("2026-12-30");
    expect(localDay(new Date(2026, 11, 30, 23, 55))).toBe("2026-12-30");
  });

  it("nhãn của việc từ hôm trước", () => {
    expect(carriedLabel("2026-12-30", "2026-12-30")).toBeNull();
    expect(carriedLabel("2026-12-31", "2027-01-01")).toBe("Từ hôm qua");
    expect(carriedLabel("2026-12-27", "2026-12-30")).toBe("3 ngày");
  });
});
