import { describe, expect, it } from "vitest";

import type { Todo } from "../../lib/invoke";
import { COLUMNS, itemsForColumn, movePendingIds } from "./board";

function todo(id: string, status: Todo["status"]): Todo {
  return {
    id,
    title: id,
    prompt: "p",
    projectDir: "D:/x",
    model: null,
    agent: null,
    status,
    sortOrder: 1,
    priority: 1,
    sessionId: null,
    outputSummary: null,
    error: null,
    createdAt: "2026-01-01T00:00:00Z",
    startedAt: null,
    finishedAt: null,
  };
}

describe("todo board", () => {
  it("groups statuses into columns", () => {
    const todos = [
      todo("a", "pending"),
      todo("b", "failed"),
      todo("c", "blocked"),
      todo("d", "done"),
    ];
    const failedColumn = COLUMNS.find((c) => c.id === "failed")!;
    expect(itemsForColumn(todos, failedColumn).map((t) => t.id)).toEqual(["b", "c"]);
  });

  it("moves pending items only within pending", () => {
    const todos = [todo("a", "pending"), todo("b", "pending"), todo("c", "done")];
    expect(movePendingIds(todos, "b", -1)).toEqual(["b", "a", "c"]);
    expect(movePendingIds(todos, "a", -1)).toBeNull();
    expect(movePendingIds(todos, "b", 1)).toBeNull();
  });
});
