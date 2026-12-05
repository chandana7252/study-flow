export type TaskStatus = "todo" | "inprogress" | "review" | "done";
export type TaskType = "Assignment" | "Exam Preparation" | "Revision" | "Reading" | "Project";
export type Priority = "Low" | "Medium" | "High";
export type ViewName = "Dashboard" | "Study Board" | "Calendar" | "Subjects" | "Notes" | "Settings";

export interface Subject {
  id: string;
  name: string;
  color: string;
  teacher: string;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface StudyTask {
  id: string;
  title: string;
  subjectId: string;
  type: TaskType;
  priority: Priority;
  status: TaskStatus;
  dueDate: string;
  estimateMinutes: number;
  actualMinutes: number;
  description: string;
  notes: string;
  subtasks: Subtask[];
}

export interface StudySession {
  id: string;
  subjectId: string;
  taskId: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  completed: boolean;
}

export interface PlannerSettings {
  displayName: string;
  theme: "light" | "dark";
  studyMinutes: number;
  breakMinutes: number;
}

export interface PlannerData {
  tasks: StudyTask[];
  subjects: Subject[];
  sessions: StudySession[];
  settings: PlannerSettings;
}