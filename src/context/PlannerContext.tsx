import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { PlannerData, StudySession, StudyTask, Subject } from "../types";
import { createDemoData, loadPlannerData, nextTaskId, savePlannerData } from "../lib/planner";

interface PlannerContextValue extends PlannerData {
  addTask: (task: Omit<StudyTask, "id">) => StudyTask;
  updateTask: (task: StudyTask) => void;
  deleteTask: (id: string) => void;
  addSubject: (subject: Omit<Subject, "id">) => Subject;
  updateSubject: (subject: Subject) => void;
  deleteSubject: (id: string) => void;
  addSession: (session: Omit<StudySession, "id">) => StudySession;
  updateSession: (session: StudySession) => void;
  updateSettings: (settings: PlannerData["settings"]) => void;
  resetData: () => void;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

function makeId(prefix: string) {
  return `${prefix}-${typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`;
}

export function PlannerProvider({ children, scope }: { children: ReactNode; scope: string }) {
  const [data, setData] = useState<PlannerData>(() => loadPlannerData(localStorage, scope));

  useEffect(() => {
    savePlannerData(data, localStorage, scope);
    document.documentElement.dataset.theme = data.settings.theme;
  }, [data, scope]);

  const addTask = useCallback((task: Omit<StudyTask, "id">) => {
    const created = { ...task, id: nextTaskId(data.tasks) };
    setData((current) => ({ ...current, tasks: [created, ...current.tasks] }));
    return created;
  }, [data.tasks]);
  const updateTask = useCallback((task: StudyTask) => setData((current) => ({ ...current, tasks: current.tasks.map((item) => item.id === task.id ? task : item) })), []);
  const deleteTask = useCallback((id: string) => setData((current) => ({ ...current, tasks: current.tasks.filter((task) => task.id !== id), sessions: current.sessions.map((session) => session.taskId === id ? { ...session, taskId: "" } : session) })), []);
  const addSubject = useCallback((subject: Omit<Subject, "id">) => {
    const created = { ...subject, id: makeId("subject") };
    setData((current) => ({ ...current, subjects: [...current.subjects, created] }));
    return created;
  }, []);
  const updateSubject = useCallback((subject: Subject) => setData((current) => ({ ...current, subjects: current.subjects.map((item) => item.id === subject.id ? subject : item) })), []);
  const deleteSubject = useCallback((id: string) => setData((current) => ({ ...current, subjects: current.subjects.filter((subject) => subject.id !== id), tasks: current.tasks.filter((task) => task.subjectId !== id), sessions: current.sessions.filter((session) => session.subjectId !== id) })), []);
  const addSession = useCallback((session: Omit<StudySession, "id">) => {
    const created = { ...session, id: makeId("session") };
    setData((current) => ({ ...current, sessions: [...current.sessions, created] }));
    return created;
  }, []);
  const updateSession = useCallback((session: StudySession) => setData((current) => ({ ...current, sessions: current.sessions.map((item) => item.id === session.id ? session : item) })), []);
  const updateSettings = useCallback((settings: PlannerData["settings"]) => setData((current) => ({ ...current, settings })), []);
  const resetData = useCallback(() => setData(createDemoData()), []);

  const value = useMemo(() => ({ ...data, addTask, updateTask, deleteTask, addSubject, updateSubject, deleteSubject, addSession, updateSession, updateSettings, resetData }), [data, addTask, updateTask, deleteTask, addSubject, updateSubject, deleteSubject, addSession, updateSession, updateSettings, resetData]);
  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
}

export function usePlanner() {
  const context = useContext(PlannerContext);
  if (!context) throw new Error("usePlanner must be used within PlannerProvider");
  return context;
}