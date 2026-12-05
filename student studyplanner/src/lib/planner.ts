import type { PlannerData, Priority, StudyTask, TaskStatus } from "../types";

export const STORAGE_KEY = "studyflow-planner-v1";

export function plannerStorageKey(scope?: string) {
  return scope ? `${STORAGE_KEY}:${encodeURIComponent(scope.toLowerCase())}` : STORAGE_KEY;
}

const today = new Date();
const localDate = (offset: number) => {
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

export function createDemoData(): PlannerData {
  return {
    subjects: [
      { id: "subject-bio", name: "Biology", color: "#18a779", teacher: "Dr. Chen" },
      { id: "subject-math", name: "Mathematics", color: "#6d67e8", teacher: "Mr. Patel" },
      { id: "subject-history", name: "History", color: "#e49a32", teacher: "Ms. Rivera" },
      { id: "subject-english", name: "English Literature", color: "#e56d7a", teacher: "Mrs. Brooks" },
    ],
    tasks: [
      { id: "STUDY-101", title: "Cell biology lab report", subjectId: "subject-bio", type: "Assignment", priority: "High", status: "inprogress", dueDate: localDate(1), estimateMinutes: 90, actualMinutes: 35, description: "Write up the observations from this week's microscopy lab.", notes: "", subtasks: [{ id: "sub-101-a", title: "Organize lab observations", completed: true }, { id: "sub-101-b", title: "Add diagrams and citations", completed: false }] },
      { id: "STUDY-102", title: "Quadratic equations practice", subjectId: "subject-math", type: "Revision", priority: "Medium", status: "todo", dueDate: localDate(2), estimateMinutes: 45, actualMinutes: 0, description: "Complete practice set 6, questions 1–12.", notes: "", subtasks: [] },
      { id: "STUDY-103", title: "World War II source analysis", subjectId: "subject-history", type: "Assignment", priority: "High", status: "review", dueDate: localDate(0), estimateMinutes: 60, actualMinutes: 50, description: "Compare the perspectives in the two primary sources.", notes: "Remember to include the origin and purpose of each source.", subtasks: [] },
      { id: "STUDY-104", title: "Poetry anthology reading", subjectId: "subject-english", type: "Reading", priority: "Low", status: "todo", dueDate: localDate(4), estimateMinutes: 30, actualMinutes: 0, description: "Read poems 8–12 and annotate recurring imagery.", notes: "", subtasks: [] },
      { id: "STUDY-105", title: "Review genetics vocabulary", subjectId: "subject-bio", type: "Exam Preparation", priority: "Medium", status: "done", dueDate: localDate(-1), estimateMinutes: 40, actualMinutes: 38, description: "Use flashcards for the key terms in chapter 4.", notes: "", subtasks: [] },
      { id: "STUDY-106", title: "Functions and graphs quiz prep", subjectId: "subject-math", type: "Exam Preparation", priority: "High", status: "todo", dueDate: localDate(5), estimateMinutes: 75, actualMinutes: 0, description: "Review transformations, domain, and range.", notes: "", subtasks: [] },
      { id: "STUDY-107", title: "Industrial Revolution timeline", subjectId: "subject-history", type: "Project", priority: "Low", status: "done", dueDate: localDate(3), estimateMinutes: 90, actualMinutes: 85, description: "Build a visual timeline of key events and inventions.", notes: "", subtasks: [] },
    ],
    sessions: [
      { id: "session-1", subjectId: "subject-bio", taskId: "STUDY-101", date: localDate(0), startTime: "09:30", durationMinutes: 45, completed: false },
      { id: "session-2", subjectId: "subject-math", taskId: "STUDY-102", date: localDate(0), startTime: "14:00", durationMinutes: 30, completed: false },
      { id: "session-3", subjectId: "subject-history", taskId: "", date: localDate(1), startTime: "10:00", durationMinutes: 60, completed: false },
    ],
    settings: { displayName: "Alex Morgan", theme: "light", studyMinutes: 25, breakMinutes: 5 },
  };
}

export function loadPlannerData(storage: Pick<Storage, "getItem" | "setItem"> = localStorage, scope?: string): PlannerData {
  const key = plannerStorageKey(scope);
  const raw = storage.getItem(key);
  if (!raw) {
    const data = createDemoData();
    storage.setItem(key, JSON.stringify(data));
    return data;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isPlannerData(parsed)) return parsed;
  } catch {
    // Replace malformed local data with a usable demo workspace.
  }
  const data = createDemoData();
  storage.setItem(key, JSON.stringify(data));
  return data;
}

export function savePlannerData(data: PlannerData, storage: Pick<Storage, "setItem"> = localStorage, scope?: string) {
  storage.setItem(plannerStorageKey(scope), JSON.stringify(data));
}

function isPlannerData(value: unknown): value is PlannerData {
  if (!value || typeof value !== "object") return false;
  const data = value as Partial<PlannerData>;
  return Array.isArray(data.tasks) && Array.isArray(data.subjects) && Array.isArray(data.sessions) && Boolean(data.settings);
}

export function nextTaskId(tasks: StudyTask[]) {
  const highest = tasks.reduce((max, task) => {
    const number = Number(task.id.match(/^STUDY-(\d+)$/)?.[1] ?? 0);
    return Math.max(max, number);
  }, 100);
  return `STUDY-${highest + 1}`;
}

export function filterTasks(tasks: StudyTask[], options: { query?: string; subjectId?: string; priority?: Priority | ""; status?: TaskStatus | "" }) {
  const query = options.query?.trim().toLowerCase() ?? "";
  return tasks.filter((task) => {
    const matchesText = !query || [task.title, task.id, task.type, task.description].some((value) => value.toLowerCase().includes(query));
    return matchesText
      && (!options.subjectId || task.subjectId === options.subjectId)
      && (!options.priority || task.priority === options.priority)
      && (!options.status || task.status === options.status);
  });
}

export function formatDate(date: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) {
  if (!date) return "No date";
  return new Intl.DateTimeFormat(undefined, options).format(new Date(`${date}T12:00:00`));
}

export function isOverdue(task: StudyTask, now = new Date()) {
  return task.status !== "done" && new Date(`${task.dueDate}T23:59:59`) < now;
}

export function getStatusLabel(status: TaskStatus) {
  return { todo: "To Do", inprogress: "In Progress", review: "Review", done: "Done" }[status];
}