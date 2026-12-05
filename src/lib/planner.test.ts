import { beforeEach, describe, expect, it } from "vitest";
import { createDemoData, filterTasks, loadPlannerData, nextTaskId, savePlannerData, STORAGE_KEY } from "./planner";

let values: Map<string, string>;
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, value); },
};

describe("planner data", () => {
  beforeEach(() => { values = new Map(); });

  it("creates and persists a new task, then reloads it", () => {
    const data = createDemoData();
    const task = {
      id: nextTaskId(data.tasks),
      title: "Read chapter seven",
      subjectId: data.subjects[0].id,
      type: "Reading" as const,
      priority: "Low" as const,
      status: "todo" as const,
      dueDate: "2026-12-10",
      estimateMinutes: 30,
      actualMinutes: 0,
      description: "",
      notes: "",
      subtasks: [],
    };
    data.tasks.unshift(task);
    savePlannerData(data, storage);
    expect(loadPlannerData(storage).tasks[0]).toEqual(task);
  });

  it("edits, changes status, and deletes tasks in persisted data", () => {
    const data = createDemoData();
    const edited = { ...data.tasks[0], title: "Updated lab report", status: "done" as const };
    data.tasks = data.tasks.map((task) => task.id === edited.id ? edited : task);
    savePlannerData(data, storage);
    expect(loadPlannerData(storage).tasks.find((task) => task.id === edited.id)).toMatchObject({ title: "Updated lab report", status: "done" });

    data.tasks = data.tasks.filter((task) => task.id !== edited.id);
    savePlannerData(data, storage);
    expect(loadPlannerData(storage).tasks.some((task) => task.id === edited.id)).toBe(false);
  });

  it("filters by title or id, subject, and priority", () => {
    const tasks = createDemoData().tasks;
    expect(filterTasks(tasks, { query: "study-101" }).map((task) => task.title)).toEqual(["Cell biology lab report"]);
    expect(filterTasks(tasks, { subjectId: "subject-math", priority: "High" })).toHaveLength(1);
    expect(filterTasks(tasks, { query: "not a task" })).toHaveLength(0);
  });

  it("seeds first launch and replaces malformed stored data", () => {
    expect(loadPlannerData(storage).tasks.length).toBeGreaterThan(0);
    storage.setItem(STORAGE_KEY, "{not-json");
    expect(loadPlannerData(storage).subjects.length).toBeGreaterThan(0);
  });
});
