import { describe, expect, it } from "vitest";
import { readDays } from "./DopaSummary";

describe("DOPA summary", () => {
  const day = { day: "2026-12-31", activeMs: 123000 };
  it("accepts only this account's daily totals and preserves missing days", () => {
    expect(readDays({account:"A",days:[day]}, "A")).toEqual([day]);
    expect(readDays({account:"A",days:[]}, "A")).toEqual([]);
    expect(() => readDays({account:"A",days:[day]}, "B")).toThrow();
    const raw = { ...day, app:"private" };
    for (const row of [raw,{...day,activeMs:86400001},{...day,activeMs:0}])
      expect(() => readDays({account:"A",days:[row]}, "A")).toThrow();
  });
});
