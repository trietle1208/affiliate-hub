import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("gộp class và để class Tailwind sau thắng class trước", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });
});
