import { describe, it, expect } from "vitest";
import { cn } from "../../lib/utils";

// cn() wraps clsx + tailwind-merge, giving us:
//   - conditional class handling (clsx)
//   - deduplication of conflicting Tailwind utilities (twMerge)

describe("cn — className utility", () => {
  it("returns an empty string when called with no arguments", () => {
    expect(cn()).toBe("");
  });

  it("joins multiple class strings with a space", () => {
    expect(cn("px-4", "py-2")).toBe("px-4 py-2");
  });

  it("ignores falsy values (false, undefined, null)", () => {
    expect(cn("base", false && "nope", undefined, "active")).toBe("base active");
  });

  it("deduplicates conflicting Tailwind utilities — last value wins", () => {
    // Both set padding-x; tailwind-merge keeps only the last one
    expect(cn("px-4", "px-8")).toBe("px-8");
  });

  it("merges conflicting text-size utilities — last one wins", () => {
    expect(cn("text-sm", "text-lg")).toBe("text-lg");
  });

  it("keeps non-conflicting utilities side by side", () => {
    expect(cn("text-sm", "font-bold")).toBe("text-sm font-bold");
  });

  it("handles an array of class names", () => {
    expect(cn(["text-sm", "font-bold"])).toBe("text-sm font-bold");
  });

  it("handles object syntax (clsx object form)", () => {
    expect(cn({ "bg-red-500": true, "bg-blue-500": false })).toBe("bg-red-500");
  });
});
