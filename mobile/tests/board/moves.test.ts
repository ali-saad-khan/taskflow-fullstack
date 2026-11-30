import { endPosition, stepPosition } from "@/board/moves";

import { makeTask } from "../factories";

describe("moves", () => {
  const tasks = [
    makeTask({ id: 1, status: "todo", position: 0 }),
    makeTask({ id: 2, status: "todo", position: 1 }),
    makeTask({ id: 3, status: "todo", position: 2 }),
    makeTask({ id: 4, status: "doing", position: 0 }),
  ];

  it("steps within a column and stops at the edges", () => {
    expect(stepPosition(tasks, 2, -1)).toBe(0);
    expect(stepPosition(tasks, 2, 1)).toBe(2);
    expect(stepPosition(tasks, 1, -1)).toBeNull();
    expect(stepPosition(tasks, 3, 1)).toBeNull();
    expect(stepPosition(tasks, 4, 1)).toBeNull();
    expect(stepPosition(tasks, 99, 1)).toBeNull();
  });

  it("appends to the end of another column", () => {
    expect(endPosition(tasks, 1, "doing")).toBe(1);
    expect(endPosition(tasks, 1, "done")).toBe(0);
    expect(endPosition(tasks, 1, "todo")).toBe(2);
  });
});
