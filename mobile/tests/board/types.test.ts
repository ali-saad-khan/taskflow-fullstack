import { PRIORITIES, STATUSES } from "@/board/types";

describe("board vocabulary", () => {
  it("lists the three columns in board order", () => {
    expect(STATUSES).toEqual(["todo", "doing", "done"]);
  });

  it("lists the three priorities from low to high", () => {
    expect(PRIORITIES).toEqual(["low", "medium", "high"]);
  });
});
