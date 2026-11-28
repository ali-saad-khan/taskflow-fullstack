import { PRIORITIES, STATUSES, STATUS_LABELS } from "@/board/types";

describe("board vocabulary", () => {
  it("lists the three columns in board order", () => {
    expect(STATUSES).toEqual(["todo", "doing", "done"]);
  });

  it("lists the three priorities from low to high", () => {
    expect(PRIORITIES).toEqual(["low", "medium", "high"]);
  });

  it("has a label for every column", () => {
    expect(Object.keys(STATUS_LABELS)).toEqual([...STATUSES]);
  });
});
